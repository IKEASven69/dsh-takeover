/**
 * 回灌平面（0.3 旗舰2 结项 F2a）：不止读取——人在任意读取器里对交接卡给出回应，
 * 经宿主 `dsh-api-session-controller` 的 `@Remote('prompt')` RPC 投回**源会话**
 * （可行性结论：docs/迭代计划-0.5.0.md §1.2——网页输入框发消息走的同一条通道）。
 *
 * 纪律（与仓库既有模块一致）：
 * - **纯函数**：本模块不读盘、不写盘、不取当前时刻、不掷随机——时钟 / id /
 *   会话对象全部由调用方注入；IO 编排在 tools.ts（inboxReply）与 server.ts
 *   （POST /dsh-takeover/reply）里做；
 * - **T8 红线**：投递只走宿主 prompt RPC，本模块绝不直接写任何会话存储
 *   （外部 harness 的会话文件只读不写；宿主会话流只经控制器投递）；
 * - **绝不自动触发 / fail-closed**：目标会话被用户手动停止（或任何显式停止标记）
 *   时拒绝投递并如实回报，等待显式 `confirm: true` 动作；状态/日志读不出一律
 *   不投递（用户 stop 优先，对齐 auto-continue v0.21.1 的让位语义，
 *   2026-11-27 调研确认）；
 * - **失败三态**：每条失败归入且只归入 gate（本地闸拒绝，零投递）/
 *   channel（宿主控制器不可达）/ reject（宿主 RPC 拒绝或异常）之一；
 * - **幂等去重**：回复指纹 = sha256(cardId + 正文) 截 16 hex，同时作为审计回执
 *   id（receipt-bus action='reply' 闭集）——同文重投（跨读取器 / 重复点击）
 *   命中已投递回执即跳过，不二次投递、不重复落账；
 * - **状态闭集**：统一状态字段复用 cross-device 的 DEVICE_STATES 六态闭集
 *   （PLAN-0.3 §2.2 状态机），先走返回值 `extras`，不改 handoff: 1 卡面语义；
 * - **失败码闭集**：本模块只引用 src/tools.ts FAIL_CODES 已注册或本轮扩码的
 *   名字，注册关系由 tests/reply.spec.ts 钉死；零裸字符串散落；
 * - **自包含**：不 import tools.ts / server.ts（控制器最小面从 server.ts 迁来，
 *   server.ts 改为 re-export 兼容旧导入路径）。
 *
 * @module dsh-takeover/reply
 */
import { createHash } from 'node:crypto'
import { DEVICE_STATES, type DeviceState } from './cross-device.ts'
import { probeSessionEvents } from './collect.ts'
import { makeReceipt, type MakeReceiptResult } from './receipt-bus.ts'

// --------------------------------------------------------------------------- 闭集与上限

/** 回复正文上限（chars）：payload 经 prompt RPC 投递，无需 MB 级；超限截断前先校验拒收 */
export const REPLY_TEXT_MAX = 8000
/** 标量字段（cardId / 标题 / who / session id）单行上限 */
export const REPLY_LINE_MAX = 200

/**
 * 回灌失败码闭集：全部 ∈ src/tools.ts 的 FAIL_CODES（0.27-5 码表；REPLY_* 两码
 * 为本轮扩码，注册关系由 tests/reply.spec.ts 断言钉死）。
 */
export const REPLY_FAIL_CODES = [
  'ID_MISSING',               // 缺卡 id / 正文为空 / 卡无源会话指针
  'ID_INVALID',               // 卡 id 形态不合法
  'CARD_NOT_FOUND',           // pending/ 与 archived/ 均无此卡
  'SESSION_NOT_FOUND',        // 目标会话不在场（注册表查无此 id——fail-closed 不投递）
  'REPLY_STOPPED',            // 目标会话已被停止（用户手动停止优先）：缺显式 confirm 拒投
  'REPLY_STATUS_UNREADABLE',  // 目标会话状态/日志读不出：fail-closed 不投递
  'CONTROLLER_UNAVAILABLE',   // 宿主缺会话控制器：通道不可达
  'UNKNOWN',                  // 宿主 RPC 拒绝/异常（error 原文随行=上下文）
] as const

export type ReplyFailCode = (typeof REPLY_FAIL_CODES)[number]

const REPLY_CODE_SET: ReadonlySet<string> = new Set<string>(REPLY_FAIL_CODES)

/** 闭集闸：闭集外码归 UNKNOWN（与 tools.ts normalizeFailCode 同款纪律，本地自持） */
export function normalizeReplyFailCode(code: unknown): ReplyFailCode {
  return typeof code === 'string' && REPLY_CODE_SET.has(code) ? (code as ReplyFailCode) : 'UNKNOWN'
}

/** 失败三态闭集：gate=本地闸拒绝（输入/停止闸/状态读不出，零投递）；
 * channel=宿主控制器不可达；reject=宿主 RPC 拒绝或异常。 */
export const REPLY_FAILURE_KINDS = ['gate', 'channel', 'reject'] as const
export type ReplyFailureKind = (typeof REPLY_FAILURE_KINDS)[number]

// --------------------------------------------------------------------------- 消毒

const ANSI_CSI = /\u001B\[[0-9;:?]*[ -/]*[@-~]/g
const ANSI_OSC = /\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
/** C0/C1 控制字符（保留 \n \r \t——正文是投给 agent 的 prompt，换行是语义的一部分） */
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

/** 回复正文消毒：剥 ANSI 与控制字符、掐首尾空白；超长由调用方按 REPLY_TEXT_MAX 拒收 */
export function sanitizeReplyText(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(ANSI_CSI, '').replace(ANSI_OSC, '').replace(CTRL, '').trim()
}

/** 单行消毒（标题 / who / session id 等标量）：换行压空格 + 截断 */
export function sanitizeReplyLine(raw: unknown, max = REPLY_LINE_MAX): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(ANSI_CSI, '').replace(ANSI_OSC, '').replace(CTRL, '').replace(/\s+/g, ' ').trim().slice(0, max)
}

// --------------------------------------------------------------------------- ① 载荷构造（纯）

export interface ReplyPayloadParams {
  /** 卡 id（必填非空；指纹的一半） */
  cardId: string
  /** 回复正文（必填非空；消毒后仍空即拒收） */
  text: string
  /** 卡标题（可选，payload 头部括注） */
  cardTitle?: string
  /** 源 agent 名（可选，头部括注「来自 …」） */
  sourceAgent?: string
  /** 回复人（可选，缺省不写人行） */
  who?: string
  /** 投递时刻 ISO 串（可选，注入保持确定性；缺省不写时刻行） */
  at?: string
  /** 载荷语言（缺省 zh；目标会话语言未知，双语同构仅切换固定话术） */
  lang?: 'zh' | 'en'
}

export type ReplyPayloadResult =
  | { ok: true; text: string; chars: number; fingerprint: string }
  | { ok: false; code: ReplyFailCode; error: string }

/**
 * 回灌载荷构造（确定性纯函数）：同参逐字同输出。正文整段原样携带（只消毒不改写），
 * 头部标明来源与幂等键、尾部立约「以本回复为准、勿转发」——目标会话的 agent
 * 读到的是自描述的人工回应，不是指令注入。
 */
export function buildReplyPayload(params: ReplyPayloadParams): ReplyPayloadResult {
  const cardId = sanitizeReplyLine(params?.cardId)
  if (cardId === '') return { ok: false, code: 'ID_MISSING', error: '缺卡 id：回灌载荷必须标明回应的是哪张卡' }
  const text = sanitizeReplyText(params?.text)
  if (text === '') return { ok: false, code: 'ID_MISSING', error: '回复正文为空：text 必填（空串拒投）' }
  if (text.length > REPLY_TEXT_MAX) {
    return { ok: false, code: 'ID_INVALID', error: `回复正文超限：${text.length} > ${REPLY_TEXT_MAX} chars——请精简后重试` }
  }
  const lang = params?.lang === 'en' ? 'en' : 'zh'
  const zh = lang === 'zh'
  const title = sanitizeReplyLine(params?.cardTitle)
  const source = sanitizeReplyLine(params?.sourceAgent)
  const who = sanitizeReplyLine(params?.who)
  const at = sanitizeReplyLine(params?.at, 40)
  const fingerprint = replyFingerprint(cardId, text)

  const head = zh
    ? [`【回灌 · 人工回复（dsh-takeover）】`, `关于交接卡 ${cardId}${title !== '' ? `「${title}」` : ''}${source !== '' ? `（来自 ${source}）` : ''}：`]
    : ['[Reply · human response via dsh-takeover]', `Regarding handoff card ${cardId}${title !== '' ? ` "${title}"` : ''}${source !== '' ? ` (from ${source})` : ''}:`]
  const meta: string[] = []
  if (who !== '') meta.push(zh ? `回复人：${who}` : `Replier: ${who}`)
  if (at !== '') meta.push(zh ? `投递时刻：${at}` : `Delivered at: ${at}`)
  const tail = zh
    ? `---\n以上是对交接卡 ${cardId} 的人工回应。请把它当作该卡事项的继续指令处理；与卡内陈述冲突时以本回复为准。本消息由接管面投递（幂等键 ${fingerprint}），请勿转发或重复投递。`
    : `---\nThe above is a human response to handoff card ${cardId}. Treat it as the continuation instruction for that card; where it conflicts with the card, this reply wins. Delivered via the takeover panel (idempotency key ${fingerprint}) — do not forward or re-deliver.`
  const out = [...head, ...(meta.length > 0 ? ['', ...meta] : []), '', text, '', tail].join('\n')
  return { ok: true, text: out, chars: out.length, fingerprint }
}

// --------------------------------------------------------------------------- ② 幂等去重（纯）

/** 回复指纹：sha256(`${cardId}\n${text}`) 截 16 hex——确定性，可复现可审计 */
export function replyFingerprint(cardId: string, text: string): string {
  const id = sanitizeReplyLine(cardId)
  const body = sanitizeReplyText(text)
  return createHash('sha256').update(`${id}\n${body}`, 'utf-8').digest('hex').slice(0, 16)
}

/** 幂等去重的最小台账行（Receipt 的结构子集；冗余字段原样携带不丢） */
export interface ReplyLedgerRow {
  id: string
  cardId: string
  action: string
  delivered: boolean
  when: string
  resultRef?: string
}

/**
 * 幂等去重查找：同指纹且已投递的 reply 回执在场 = 已投过。
 * 只认 action='reply' && delivered===true && id===fingerprint——其余形态一概不算命中
 * （宁可信账本没记，也不把「没投过」错判成「投过」漏投）。
 */
export function findDeliveredReply(rows: ReadonlyArray<ReplyLedgerRow>, fingerprint: string): ReplyLedgerRow | null {
  if (typeof fingerprint !== 'string' || fingerprint === '') return null
  for (const r of rows ?? []) {
    if (r === null || typeof r !== 'object') continue
    if (r.action === 'reply' && r.delivered === true && r.id === fingerprint) return r
  }
  return null
}

// --------------------------------------------------------------------------- ③ 失败三态 + 投递闸（纯）

export type ReplyGateVerdict =
  | { ok: true; kind: 'live'; note?: string }
  | { ok: false; kind: 'stopped'; reason: string }
  | { ok: false; kind: 'unreadable'; reason: string }

/** 显式停止标记闭集（小写比较）——命中即闸：用户 stop 优先，绝不自动投递 */
const STOP_STATUS = new Set([
  'stopped', 'user_stopped', 'user-stopped', 'stopped_by_user', 'aborted', 'cancelled', 'canceled',
  'terminated', 'killed', 'interrupted', 'closed', 'ended', 'dead', 'paused',
])

/** 显式存活标记闭集（小写比较）——命中即放行（无停止证据的活会话） */
const LIVE_STATUS = new Set([
  'running', 'active', 'live', 'open', 'idle', 'waiting', 'queued', 'streaming', 'busy', 'working', 'ready', 'resumed',
])

/**
 * 投递闸裁决（fail-closed 核心）：
 * - 显式停止标记（stopped=true / stopReason 非空 / status|state 落停止闭集）→ stopped：
 *   用户 stop 优先，调用方必须拿到显式 confirm 才可投；
 * - 显式存活标记 → live；
 * - 其余：日志兜底——事件流读得出（probeSessionEvents 成功）= 会话在场且无停止证据 → live；
 *   读不出 → unreadable：**不投递**（「日志/状态读不出就不投递」的字面执行）。
 * 未知状态词不瞎猜，落到日志兜底。
 */
export function assessReplyGate(session: unknown): ReplyGateVerdict {
  if (session === null || typeof session !== 'object') {
    return { ok: false, kind: 'unreadable', reason: '目标会话状态不可读（会话不在场）' }
  }
  const o = session as Record<string, unknown>
  if (o['stopped'] === true) return { ok: false, kind: 'stopped', reason: 'stopped=true' }
  const stopReason = sanitizeReplyLine(o['stopReason'], 80)
  if (stopReason !== '') return { ok: false, kind: 'stopped', reason: `stopReason=${stopReason}` }
  for (const key of ['status', 'state'] as const) {
    const v = sanitizeReplyLine(o[key], 40).toLowerCase()
    if (v === '') continue
    if (STOP_STATUS.has(v)) return { ok: false, kind: 'stopped', reason: `${key}=${v}` }
    if (LIVE_STATUS.has(v)) return { ok: true, kind: 'live', note: `${key}=${v}` }
  }
  const probe = probeSessionEvents(session)
  if (!probe.skipped) return { ok: true, kind: 'live', note: `events=${probe.events.length}` }
  return { ok: false, kind: 'unreadable', reason: `目标会话状态不可读（${probe.note || '事件流不可读'}）——fail-closed 不投递` }
}

// --------------------------------------------------------------------------- ④ 统一状态字段（纯，走 extras）

/** 统一状态 → zh/en 标签（键复用 cross-device DEVICE_STATES 六态闭集；zh 对齐任务口径） */
export const CARD_STATUS_LABELS: Record<DeviceState, { zh: string; en: string }> = {
  delivered: { zh: '已投递', en: 'Delivered' },
  acknowledged: { zh: '已读', en: 'Read' },
  taken: { zh: '已接管', en: 'Taken' },
  replied: { zh: '已回复', en: 'Replied' },
  archived: { zh: '已归档', en: 'Archived' },
  stale: { zh: '已失效', en: 'Expired' },
}

export interface CardStatusInput {
  /** 卡 id（回执/claim 按此匹配） */
  cardId: string
  /** 卡位置：pending / archived / missing（其它值按 missing 处理——不编状态） */
  location?: string
  /** extras.validUntil（ISO 串或 epoch 数字；解析不出 = 无时效，不判失效） */
  validUntil?: unknown
  /** receipts.jsonl 行（结构子集即可；Receipt 兼容） */
  receipts?: ReadonlyArray<ReplyLedgerRow>
  /** devices.jsonl 的接管/签收 claim（cardId 匹配即认已读/已签收） */
  claims?: ReadonlyArray<{ cardId?: unknown }>
  /** 现在（epoch ms）：不传则跳过时效判定（纯函数不偷取时钟） */
  nowMs?: number
}

export type CardStatusResult =
  | { ok: true; status: DeviceState }
  | { ok: false; error: string }

/**
 * 统一状态推导（优先级从高到低，逐条短路）：
 * 1. stale（已失效）：validUntil 可解析且已过（nowMs 在场才判）；
 * 2. replied（已回复）：delivered 的 reply 回执在场；
 * 3. taken（已接管）：take 回执在场（取件即接管）；
 * 4. acknowledged（已读）：devices 台账 claim 在场（签收）；
 * 5. archived（已归档）：卡文件在 archived/；
 * 6. delivered（已投递）：卡在 pending/ 待取件。
 * location=missing → ok:false（卡不在场时不推断状态）。
 */
export function deriveCardStatus(input: CardStatusInput): CardStatusResult {
  const cardId = sanitizeReplyLine(input?.cardId)
  if (cardId === '') return { ok: false, error: '缺卡 id：无法推导状态' }
  const location = sanitizeReplyLine(input?.location, 20).toLowerCase()
  if (location !== 'pending' && location !== 'archived') return { ok: false, error: `卡不在场（location=${location || 'missing'}）：不推断状态` }
  if (input?.nowMs !== undefined && input.nowMs !== null) {
    const n = input.nowMs
    const until = parseTimeMs(input?.validUntil)
    if (until !== null && Number.isFinite(n) && n >= until) return { ok: true, status: 'stale' }
  }
  const receipts = Array.isArray(input?.receipts) ? input.receipts : []
  let taken = false
  let replied = false
  for (const r of receipts) {
    if (r === null || typeof r !== 'object') continue
    if (sanitizeReplyLine(r.cardId) !== cardId) continue
    if (r.action === 'reply' && r.delivered === true) replied = true
    if (r.action === 'take') taken = true
  }
  if (replied) return { ok: true, status: 'replied' }
  if (taken) return { ok: true, status: 'taken' }
  const claims = Array.isArray(input?.claims) ? input.claims : []
  for (const c of claims) {
    if (c === null || typeof c !== 'object') continue
    if (sanitizeReplyLine(c.cardId) === cardId) return { ok: true, status: 'acknowledged' }
  }
  return { ok: true, status: location === 'archived' ? 'archived' : 'delivered' }
}

/** validUntil 解析：ISO 串（Date.parse）或 epoch 数字；解析不出回 null（不瞎判） */
function parseTimeMs(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Date.parse(v)
    return Number.isFinite(n) ? n : null
  }
  return null
}

// --------------------------------------------------------------------------- ⑤ 审计回执（receipt-bus 包装，纯）

export interface ReplyReceiptParams {
  cardId: string
  /** 回执 id = 回复指纹（幂等键，调用方先算好传入） */
  fingerprint: string
  who?: string
  machine?: string
  /** 投递面：handoff_inbox（工具）/ panel（面板端点）等 */
  reader?: string
  /** 目标会话 id 落 resultRef（结果回传引用） */
  targetSession: string
  /** 投递时刻（ISO / Date / epoch；缺省由 makeReceipt 的 clock 决定） */
  at?: string | number | Date
  /** 显式 confirm 覆盖「已停止」闸的留痕标记（进 dropped[]，台账可审计） */
  confirmOverride?: boolean
}

/** 生成一条 action='reply' 的审计回执（id=指纹，经 idgen 注入；delivered/confirmed=true）。非法输入返回 ok:false。 */
export function buildReplyReceipt(params: ReplyReceiptParams): MakeReceiptResult {
  const cardId = sanitizeReplyLine(params?.cardId)
  const fingerprint = sanitizeReplyLine(params?.fingerprint, 120)
  if (cardId === '') return { ok: false, error: 'receipt 生成失败：缺卡 id' }
  if (fingerprint === '') return { ok: false, error: 'receipt 生成失败：缺回复指纹' }
  const target = sanitizeReplyLine(params?.targetSession)
  if (target === '') return { ok: false, error: 'receipt 生成失败：缺目标会话 id' }
  return makeReceipt({
    cardId,
    who: sanitizeReplyLine(params?.who) || 'unknown',
    machine: sanitizeReplyLine(params?.machine) || 'unknown',
    reader: sanitizeReplyLine(params?.reader) || 'handoff_inbox',
    action: 'reply',
    delivered: true,
    confirmed: true,
    resultRef: target,
    ...(params?.at !== undefined ? { when: params.at } : {}),
    dropped: params?.confirmOverride === true ? ['confirm-override:stopped'] : [],
  }, { idgen: () => fingerprint })
}

// --------------------------------------------------------------------------- ⑥ 宿主会话控制器最小面（自 server.ts 迁入）

/**
 * 会话控制器最小面（对齐 dsh-api-session-controller 0.2.0-rc.2 的 Remote 形状；
 * docs/迭代计划-0.5.0.md §1.2 可行性结论：网页输入框发消息走的就是 prompt RPC
 * 这条通道，设置卡同源同 token 可直达）。server.ts re-export 本定义兼容旧导入。
 */
export interface SessionControllerLike {
  create(request?: { cwd?: string; workspaceId?: string }): Promise<{ sessionId: string }>
  rename(request: { sessionId: string; title: string }): Promise<unknown>
  prompt(request: {
    requestId: string
    sessionId: string
    mode: 'queue' | 'steer'
    content: Array<{ type: 'text'; text: string }>
    clientTimeZone?: string
  }, signal?: AbortSignal): Promise<{ accepted: true }>
}

/**
 * 防御式取宿主会话控制器：服务挂在根 ctx（本插件 ctx 未 inject 该服务名，
 * 直接取会 throw「cannot get property without inject」——root 层即可达）。
 * 缺席/形态不符回 undefined（规范降级），绝不抛出。
 */
export function sessionControllerOf(ctx: unknown): SessionControllerLike | undefined {
  const layers: unknown[] = []
  try { layers.push((ctx as { root?: unknown }).root) } catch { /* root 不可达就试本层 */ }
  layers.push(ctx)
  for (const layer of layers) {
    if (layer === null || typeof layer !== 'object') continue
    try {
      const sc: unknown = (layer as { sessionController?: unknown }).sessionController
      if (sc === null || typeof sc !== 'object') continue
      const o = sc as Record<string, unknown>
      if (typeof o['create'] !== 'function' || typeof o['rename'] !== 'function' || typeof o['prompt'] !== 'function') {
        continue
      }
      return sc as SessionControllerLike
    } catch { /* 该层未注入（without inject），试下一层 */ }
  }
  return undefined
}
