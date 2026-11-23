/**
 * 跨设备签收面（0.3 战略 §2.2）：把「单机同步盘」升级为「多设备接管平面」的
 * 只读状态视图——手机 / 平板 / 另一台机看到同一张交接卡，只读签收、点「我来接」
 * 后回灌。本模块**只做状态视图与幂等入口**，明确不做远程控制内核 / 设备授权 /
 * 推送网关（dsh-mobile 红海 + 新安全边界），不新增工具名、不新增网络监听。
 *
 * 纪律（与仓库既有模块一致）：
 * - **纯函数**：不读盘、不取当前时刻、不掷随机。需要「现在」的调用方显式传
 *   nowMs；缺省时沿用 card.updatedAt，保证同输入同输出；
 * - **fail-open**：任何非法输入返回 { ok:false, error }，绝不 throw；
 * - **闭集**：状态六态、事件六态，闭集外一律拒绝（archived 是终态，不可回 taken）；
 * - **自包含**：只定义本模块的结构类型，不 import @agent-handoff/core 或任何依赖；
 * - **字符串消毒**：id 走安全白名单（去路径分隔符/控制字符后校验），title/source/
 *   label 走单行净化（ANSI/控制字符剥离 + 换行压空格 + 截断）。
 *
 * 返回值统一 { ok:true, ... } | { ok:false, error }；isStale 也遵循此规范，
 * 布尔结论在 ok 分支的 `stale` 字段里（不直接返回 boolean，避免误用真值）。
 *
 * @module dsh-takeover/cross-device
 */

// --------------------------------------------------------------------------- 闭集与常量

/** 跨设备状态六态闭集（与 PLAN-0.3.md §2.2 六态逐字对齐） */
export const DEVICE_STATES = ['delivered', 'acknowledged', 'taken', 'replied', 'archived', 'stale'] as const
/** 驱动状态机的事件闭集（闭集外的事件一律 fail-open 拒绝） */
export const DEVICE_EVENTS = ['deliver', 'acknowledge', 'take', 'reply', 'archive', 'expire'] as const

export type DeviceState = (typeof DEVICE_STATES)[number]
export type DeviceEvent = (typeof DEVICE_EVENTS)[number]
export type DeviceKind = 'phone' | 'tablet' | 'desktop' | 'other'

/** 设备引用：id 必填（消毒后非空），kind/label 可选。也允许直接传字符串 id */
export interface DeviceRef {
  id: string
  kind?: DeviceKind
  label?: string
}
export type DeviceInput = DeviceRef | string

/**
 * 卡片自包含结构（只取签收面需要的事实：身份 / 标题 / 来源 / 更新时间 / 状态 / 归属）。
 * 输入允许是任意形态，内部防御式归一；缺字段给空串 / 0，不推断、不编造。
 */
export interface CrossDeviceCard {
  id: string
  title: string
  source: string
  state: DeviceState
  /** 最后活动时间（epoch ms）；stale 判定与确定性排序都以此为准 */
  updatedAt: number
  /** 接管方设备 id（state=taken/replied 时标识归属） */
  takenBy?: string
  /** 签收方设备 id */
  acknowledgedBy?: string
}

/** 一次接管的不可变事实（幂等键 = cardId；deviceId 决定归属） */
export interface ClaimReceipt {
  cardId: string
  deviceId: string
  at: number
}

/** 签收面单卡条目（只读：id / title / source / 更新时间 / 状态，五字段不多不少） */
export interface DeviceInboxItem {
  id: string
  title: string
  source: string
  updatedAt: number
  state: DeviceState
}

/** 签收面四分组 */
export interface DeviceInboxGroups {
  /** 需要我接的：delivered / acknowledged（无人接管），或 taken/replied 但归属未知 */
  needsMe: DeviceInboxItem[]
  /** 我已接的：taken / replied 且 takenBy === 本设备 */
  mine: DeviceInboxItem[]
  /** 已归档 */
  archived: DeviceInboxItem[]
  /** 已失效 */
  stale: DeviceInboxItem[]
}

/** 签收面视图（四分组 + 诚实计数：坏卡跳过数、他设备持有的卡数） */
export interface DeviceInboxView {
  device: DeviceRef
  groups: DeviceInboxGroups
  /** 通过消毒与形态校验的有效卡数 */
  total: number
  /** 形态非法被跳过的卡数（坏卡不破坏整屏） */
  skipped: number
  /** taken/replied 且明确归属他设备的卡数：不属于「我」的任何分组，单独计数不隐藏 */
  otherDevices: number
}

// --------------------------------------------------------------------------- 返回值规范

export type TransitionResult =
  | { ok: true; card: CrossDeviceCard; from: DeviceState; to: DeviceState; event: DeviceEvent }
  | { ok: false; error: string }

export type InboxResult = ({ ok: true } & DeviceInboxView) | { ok: false; error: string }

export type ClaimResult =
  | { ok: true; card: CrossDeviceCard; receipt: ClaimReceipt; idempotent: boolean; created: boolean }
  | { ok: false; error: string }

export type StaleResult =
  | { ok: true; stale: boolean; state: DeviceState; ageMs: number; ttlMs: number }
  | { ok: false; error: string }

// --------------------------------------------------------------------------- 合法迁移表

/**
 * 状态机迁移表（行=当前状态，列=事件，值=目标状态）。
 * - archived 为终态：没有出边（除 self no-op），不可回 taken；
 * - taken 没有 take 出边：重复接管必须走 claimCard 的幂等/冲突判定，不在这里静默吞掉；
 * - 同态事件（deliver/acknowledge/reply/archive/expire 落在同态）为幂等 no-op。
 */
export const DEVICE_TRANSITIONS: Readonly<Record<DeviceState, Readonly<Partial<Record<DeviceEvent, DeviceState>>>>> = {
  delivered: { deliver: 'delivered', acknowledge: 'acknowledged', take: 'taken', expire: 'stale', archive: 'archived' },
  acknowledged: { acknowledge: 'acknowledged', take: 'taken', expire: 'stale', archive: 'archived' },
  taken: { reply: 'replied', expire: 'stale', archive: 'archived' },
  replied: { reply: 'replied', archive: 'archived', expire: 'stale' },
  stale: { expire: 'stale', archive: 'archived' },
  archived: { archive: 'archived' },
}

// --------------------------------------------------------------------------- 消毒与归一（内部）

const MAX_ID = 128
const MAX_TITLE = 200
const MAX_SOURCE = 120
const MAX_LABEL = 80
const MAX_ERROR = 300

const SAFE_ID_RE = /^[\p{L}\p{N}][\p{L}\p{N}._:-]{0,127}$/u
const ANSI_CSI = /\u001B\[[0-9;:?]*[ -/]*[@-~]/g
const ANSI_OSC = /\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

/** id 消毒：trim + 去路径分隔符/控制字符 + 白名单校验；非法整体返回空串 */
function sanitizeId(value: unknown): string {
  if (typeof value !== 'string') return ''
  const cleaned = value.trim().replace(/[\\/\u0000-\u001F\u007F]/g, '')
  if (cleaned.length > MAX_ID || !SAFE_ID_RE.test(cleaned)) return ''
  return cleaned
}

/** 文本消毒：ANSI/控制字符剥离 + 换行压空格 + 空白折叠 + trim + 截断 */
function sanitizeText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/\r\n?|\n/g, ' ')
    .replace(ANSI_CSI, '')
    .replace(ANSI_OSC, '')
    .replace(CTRL, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** 时间戳归一：仅接受有限非负数（向下取整）；否则 0（如实缺省，不编造当前时刻） */
function normalizeTime(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

/** 可选 nowMs 归一：给了就用给的值，没给/非法则沿用 fallback（纯函数确定性） */
function normalizeNow(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback
}

function fail(error: string): { ok: false; error: string } {
  const msg = sanitizeText(error, MAX_ERROR)
  return { ok: false, error: msg === '' ? '跨设备操作失败' : msg }
}

function isDeviceState(value: unknown): value is DeviceState {
  return typeof value === 'string' && (DEVICE_STATES as readonly string[]).includes(value)
}

function isDeviceEvent(value: unknown): value is DeviceEvent {
  return typeof value === 'string' && (DEVICE_EVENTS as readonly string[]).includes(value)
}

function normalizeDevice(input: DeviceInput): DeviceRef | null {
  let raw: Record<string, unknown>
  if (typeof input === 'string') raw = { id: input }
  else if (input !== null && typeof input === 'object' && !Array.isArray(input)) raw = input as unknown as Record<string, unknown>
  else return null

  const id = sanitizeId(raw['id'])
  if (id === '') return null
  const kindRaw = raw['kind']
  const kind: DeviceKind =
    kindRaw === 'phone' || kindRaw === 'tablet' || kindRaw === 'desktop' || kindRaw === 'other' ? kindRaw : 'other'
  const label = sanitizeText(raw['label'], MAX_LABEL)
  return label === '' ? { id, kind } : { id, kind, label }
}

function normalizeCard(input: unknown): CrossDeviceCard | null {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return null
  const m = input as Record<string, unknown>
  const id = sanitizeId(m['id'])
  if (id === '') return null
  const state = m['state']
  if (!isDeviceState(state)) return null

  const card: CrossDeviceCard = {
    id,
    title: sanitizeText(m['title'], MAX_TITLE),
    source: sanitizeText(m['source'], MAX_SOURCE),
    state,
    updatedAt: normalizeTime(m['updatedAt']),
  }
  const takenBy = sanitizeId(m['takenBy'])
  if (takenBy !== '') card.takenBy = takenBy
  const acknowledgedBy = sanitizeId(m['acknowledgedBy'])
  if (acknowledgedBy !== '') card.acknowledgedBy = acknowledgedBy
  return card
}

function normalizeReceipt(input: unknown): ClaimReceipt | null {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return null
  const m = input as Record<string, unknown>
  const cardId = sanitizeId(m['cardId'])
  const deviceId = sanitizeId(m['deviceId'])
  const at = m['at']
  if (cardId === '' || deviceId === '') return null
  if (typeof at !== 'number' || !Number.isFinite(at) || at < 0) return null
  return { cardId, deviceId, at: Math.floor(at) }
}

// --------------------------------------------------------------------------- ① 状态机

/**
 * 状态机迁移：按 DEVICE_TRANSITIONS 校验合法性，非法迁移 fail-open 返回 { ok:false, error }。
 * `take` 事件写入 takenBy=本设备，`acknowledge` 写入 acknowledgedBy=本设备；
 * 其余字段原样保留，updatedAt 取可选 nowMs（缺省沿用卡片原值，保持纯函数确定性）。
 */
export function transitionState(
  card: unknown,
  event: unknown,
  device: DeviceInput,
  nowMs?: number,
): TransitionResult {
  try {
    const c = normalizeCard(card)
    if (c === null) return fail('卡片形态非法：id 消毒后为空或 state 不在闭集')
    if (!isDeviceEvent(event)) return fail(`非法事件：${String(event)}`)
    const dev = normalizeDevice(device)
    if (dev === null) return fail('设备标识非法：id 消毒后为空')
    const to = DEVICE_TRANSITIONS[c.state][event]
    if (to === undefined) {
      return fail(`非法迁移：${c.state} --${event}--> ?（archived 为终态，不可回到 taken）`)
    }
    const next: CrossDeviceCard = { ...c, state: to, updatedAt: normalizeNow(nowMs, c.updatedAt) }
    if (event === 'take') next.takenBy = dev.id
    if (event === 'acknowledge') next.acknowledgedBy = dev.id
    return { ok: true, card: next, from: c.state, to, event }
  } catch (e) {
    return fail(`状态迁移失败：${e instanceof Error ? e.message : String(e)}`)
  }
}

// --------------------------------------------------------------------------- ② 只读签收面

/**
 * 渲染只读签收面，四分组：需要我接的 / 我已接的 / 已归档 / 已失效。
 * - delivered/acknowledged（无人接管）→ needsMe；taken/replied 归属未知 → needsMe；
 * - taken/replied 且 takenBy===本设备 → mine；明确归属他设备 → 不进四组，计入 otherDevices；
 * - archived → archived；stale → stale。
 * 坏卡跳过不破坏整屏（skipped 计数）；排序确定性：updatedAt 降序、id 升序。
 */
export function renderDeviceInbox(cards: unknown, device: DeviceInput): InboxResult {
  try {
    const dev = normalizeDevice(device)
    if (dev === null) return fail('设备标识非法：id 消毒后为空')
    if (!Array.isArray(cards)) return fail('cards 必须是数组')

    const groups: DeviceInboxGroups = { needsMe: [], mine: [], archived: [], stale: [] }
    let skipped = 0
    let otherDevices = 0
    let total = 0
    for (const raw of cards) {
      const c = normalizeCard(raw)
      if (c === null) {
        skipped += 1
        continue
      }
      total += 1
      const item: DeviceInboxItem = {
        id: c.id, title: c.title, source: c.source, updatedAt: c.updatedAt, state: c.state,
      }
      switch (c.state) {
        case 'archived': groups.archived.push(item); break
        case 'stale': groups.stale.push(item); break
        case 'delivered':
        case 'acknowledged': groups.needsMe.push(item); break
        case 'taken':
        case 'replied':
          if (c.takenBy === dev.id) groups.mine.push(item)
          else if (c.takenBy === undefined) groups.needsMe.push(item)
          else otherDevices += 1
          break
      }
    }
    const byTime = (a: DeviceInboxItem, b: DeviceInboxItem): number =>
      b.updatedAt - a.updatedAt || a.id.localeCompare(b.id)
    groups.needsMe.sort(byTime)
    groups.mine.sort(byTime)
    groups.archived.sort(byTime)
    groups.stale.sort(byTime)
    return { ok: true, device: dev, groups, total, skipped, otherDevices }
  } catch (e) {
    return fail(`签收面渲染失败：${e instanceof Error ? e.message : String(e)}`)
  }
}

// --------------------------------------------------------------------------- ③ 幂等接管

/**
 * 幂等接管（防两设备同时接同一棒）。判定顺序：
 * 1) receipts 中已有他设备回执 → 拒绝（冲突）；
 * 2) receipts 中已有本设备回执 → 成功且 idempotent=true / created=false（返回原回执）；
 * 3) 卡片已 taken 但归属他设备（或未知）且无回执 → 拒绝；
 * 4) 卡片已 taken 且归属本设备（回执未同步）→ 成功且 idempotent=true（at 沿用 updatedAt）；
 * 5) 其余交给状态机：delivered/acknowledged → taken，生成新回执（created=true）。
 * receipts 非数组（且非 null/undefined）→ fail-open 拒绝。
 */
export function claimCard(
  card: unknown,
  device: DeviceInput,
  receipts: unknown,
  nowMs?: number,
): ClaimResult {
  try {
    const c = normalizeCard(card)
    if (c === null) return fail('卡片形态非法')
    const dev = normalizeDevice(device)
    if (dev === null) return fail('设备标识非法')
    if (receipts !== null && receipts !== undefined && !Array.isArray(receipts)) {
      return fail('receipts 必须是数组')
    }
    const at = normalizeNow(nowMs, c.updatedAt)

    const list: ClaimReceipt[] = []
    if (Array.isArray(receipts)) {
      for (const raw of receipts) {
        const r = normalizeReceipt(raw)
        if (r !== null && r.cardId === c.id) list.push(r)
      }
    }
    const others = list.filter((r) => r.deviceId !== dev.id)
    if (others.length > 0) {
      return fail(`卡片已被设备 ${others[0]?.deviceId ?? '未知'} 接管，拒绝重复接管`)
    }
    if (list.length > 0) {
      const first = [...list].sort((a, b) => a.at - b.at || a.deviceId.localeCompare(b.deviceId))[0]!
      return { ok: true, card: c, receipt: first, idempotent: true, created: false }
    }
    if (c.state === 'taken') {
      if (c.takenBy === dev.id) {
        return {
          ok: true,
          card: c,
          receipt: { cardId: c.id, deviceId: dev.id, at: c.updatedAt },
          idempotent: true,
          created: false,
        }
      }
      return fail(`卡片已被设备 ${c.takenBy ?? '未知'} 接管，拒绝重复接管`)
    }

    const tr = transitionState(c, 'take', dev, at)
    if (!tr.ok) return fail(`接管失败：${tr.error}`)
    return {
      ok: true,
      card: tr.card,
      receipt: { cardId: c.id, deviceId: dev.id, at },
      idempotent: false,
      created: true,
    }
  } catch (e) {
    return fail(`接管失败：${e instanceof Error ? e.message : String(e)}`)
  }
}

// --------------------------------------------------------------------------- ④ 陈旧判定

/**
 * 陈旧判定：ageMs = nowMs - card.updatedAt（负值按 0 处理，未来时间戳不误判）。
 * - state=stale → 恒 true；
 * - state=archived → 恒 false（已归档是终态，不复活成 stale）；
 * - 其余 → ageMs >= ttlMs 即陈旧（边界含等号）。
 * nowMs/ttlMs 非法与坏卡一律 fail-open 返回 { ok:false, error }。
 */
export function isStale(card: unknown, nowMs: number, ttlMs: number): StaleResult {
  try {
    const c = normalizeCard(card)
    if (c === null) return fail('卡片形态非法')
    if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) return fail('nowMs 必须是有限非负数')
    if (typeof ttlMs !== 'number' || !Number.isFinite(ttlMs) || ttlMs <= 0) return fail('ttlMs 必须是有限正数')
    const now = Math.floor(nowMs)
    const ttl = Math.floor(ttlMs)
    const ageMs = Math.max(0, now - c.updatedAt)
    const stale = c.state === 'stale' ? true : c.state === 'archived' ? false : ageMs >= ttl
    return { ok: true, stale, state: c.state, ageMs, ttlMs: ttl }
  } catch (e) {
    return fail(`陈旧判定失败：${e instanceof Error ? e.message : String(e)}`)
  }
}
