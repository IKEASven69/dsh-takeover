/**
 * 交接回执总线（0.3 旗舰5）：可审计 / 可导出的**交付证据层**。
 *
 * 与 src/receipt.ts（0.26「延续回执卡」）的边界：那是取件端点挂接力链的一张卡
 * （extras.receipt.for/picked_at/...，随卡消费即弃）；这里是更高一层的审计台账——
 * 每次交接产出一条结构化 Receipt，四种格式导出（json / markdown / otlp / mcp-event），
 * 跨交接聚合出卡死告警，可幂等合并、可 JSONL 落账。两者不互相调用、不重复语义。
 *
 * 补的空白：#9922 / #6444 的「交付不可见」——结果是否回到请求者、是否重复投递、
 * goal 是否卡死。本模块只做**数据与证据**，不做 transport、不做编排、不新增工具名。
 *
 * 纪律：
 * - **fail-open**：任何失败返回 `{ ok:false, error }`，绝不 throw、绝不拦主流程；
 * - 纯函数：时间 / id / 时钟 / 阈值全部可注入，零新 npm 依赖，零 IO（读写由接线方做）；
 * - 输入结构性类型自包含：不 import 仓内其它模块，避免拖进出卡管线；
 * - 字符串消毒：控制字符 / ANSI / 换行注入剥离 + 截断 + 路径穿越段剔除（resultRef /
 *   cardId / dropped 可能带路径语义）；导出侧再按格式做 markdown 转义；
 * - 闭集：action = take|reply|archive，format = json|markdown|otlp|mcp-event。
 *
 * 集成面接线立约（本模块不改 tools.ts / client.ts / server.ts / index.ts）：
 * ```
 * const made = makeReceipt({ cardId, who, machine, reader, action, delivered, confirmed },
 *                          { clock: () => new Date(), idgen: randomUUID })
 * if (made.ok) {
 *   const out = renderReceipt(made.receipt, 'otlp')            // 推 OTel
 *   const line = appendLedgerLine(made.receipt)                // 接线方 writeFileSync(line.line)
 * }
 * const alerts = detectStalls(cards, parseLedger(text).receipts ?? [])
 * ```
 *
 * @module dsh-takeover/receipt-bus
 */

import { randomUUID } from 'node:crypto'

/** 交接动作闭集 */
export const RECEIPT_ACTIONS = ['take', 'reply', 'archive'] as const
export type ReceiptAction = (typeof RECEIPT_ACTIONS)[number]

/** 导出格式闭集 */
export const RECEIPT_FORMATS = ['json', 'markdown', 'otlp', 'mcp-event'] as const
export type ReceiptFormat = (typeof RECEIPT_FORMATS)[number]

/** 告警类型闭集（三类卡死场景，见 detectStalls） */
export const STALL_CODES = ['goal_stalled', 'duplicate_delivery', 'confirm_timeout'] as const
export type StallCode = (typeof STALL_CODES)[number]

/** 消毒上限（结构字段短而固定，避免台账被超长串撑爆） */
export const RECEIPT_ID_MAX = 120
export const RECEIPT_TEXT_MAX = 160
export const RECEIPT_REF_MAX = 240
export const RECEIPT_DROPPED_MAX = 20
export const RECEIPT_DROPPED_ITEM_MAX = 200
/** JSONL 单行上限（超限拒收，不截断——截断会产出坏卡/坏账） */
export const LEDGER_LINE_MAX = 8192
/** 默认超期阈值 7 天 / confirm 超时阈值 24 小时 */
export const DEFAULT_STALE_MS = 7 * 24 * 60 * 60 * 1000
export const DEFAULT_CONFIRM_TIMEOUT_MS = 24 * 60 * 60 * 1000

/**
 * 一条交接回执。字段立约：
 * - `id` 回执自身 id（可注入 idgen）；`cardId` 被交接的卡；
 * - `who` 谁交的 / `when` 何时（ISO8601）/ `machine` 哪台机 / `reader` 哪个读取器；
 * - `action` 交接动作；`delivered` 是否已投递；`confirmed` 对方是否确认；
 * - `resultRef?` 结果回传引用（可为空）；`dropped[]` 丢了什么（逐条净化去重）。
 */
export interface Receipt {
  id: string
  cardId: string
  who: string
  when: string
  machine: string
  reader: string
  action: ReceiptAction
  delivered: boolean
  confirmed: boolean
  resultRef?: string
  dropped: string[]
}

/** 可注入依赖：时钟与时间 id 生成器（测试确定性，默认取真实时间 / randomUUID） */
export interface ReceiptDeps {
  clock?: () => Date
  idgen?: () => string
}

/** makeReceipt 入参（结构性自包含；cardId 必填，其余缺省走合理默认） */
export interface MakeReceiptParams {
  cardId: string
  who?: string
  when?: Date | string | number
  machine?: string
  reader?: string
  action?: ReceiptAction | string
  delivered?: boolean
  confirmed?: boolean
  resultRef?: string
  dropped?: string[]
}

/** detectStalls 的卡面结构（宽松结构：roundsStarted 可在卡顶或 goal 对象内） */
export interface StallCard {
  id: string
  goal?: unknown
  roundsStarted?: number
  createdAt?: Date | string | number
  deadlineAt?: Date | string | number
}

/** detectStalls 可选配置（时钟 / 超期阈值 / confirm 超时阈值均可注入） */
export interface StallOptions {
  now?: () => Date
  staleMs?: number
  confirmTimeoutMs?: number
}

/** 卡死告警：code 闭集 + 涉及卡 + 人读细节 + 证据回执 id（+ 重复次数） */
export interface StallWarning {
  code: StallCode
  cardId: string
  detail: string
  receiptIds: string[]
  count?: number
}

export type MakeReceiptResult = { ok: true; receipt: Receipt } | { ok: false; error: string }
export type RenderReceiptResult = { ok: true; format: ReceiptFormat; text: string } | { ok: false; error: string }
export type StallResult = { ok: true; warnings: StallWarning[] } | { ok: false; error: string }
export type MergeResult = { ok: true; receipts: Receipt[] } | { ok: false; error: string }
export type AppendResult = { ok: true; line: string } | { ok: false; error: string }
export type ParseResult = { ok: true; receipts: Receipt[]; skipped: number } | { ok: false; error: string }

// --------------------------------------------------------------------------- 内部工具（全部不抛到外部）

const ANSI_CSI = /\u001B\[[0-9;:?]*[ -/]*[@-~]/g
const ANSI_OSC = /\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

/** 错误文案兜底：连异常对象的 toString 都炸时也不许 throw（fail-open 硬纪律） */
function errText(e: unknown): string {
  try {
    return e instanceof Error ? e.message : String(e)
  } catch {
    return '未知错误'
  }
}

function fail(e: unknown, prefix: string): { ok: false; error: string } {
  return { ok: false, error: `${prefix}：${errText(e)}` }
}

/** 净化成单行短串：换行压空格 + ANSI/控制字符剥离 + 空白归一 + 截断 */
function sanitizeText(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/\r\n?|\n|\u2028|\u2029/g, ' ')
    .replace(ANSI_CSI, '')
    .replace(ANSI_OSC, '')
    .replace(CTRL, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** 净化路径型引用：统一分隔符、去盘符、剔除 `.`/`..`/空段——杜绝路径穿越 */
function sanitizeRef(raw: unknown, max: number): string {
  const parts = sanitizeText(raw, max * 2)
    .replace(/\\/g, '/')
    .replace(/^[A-Za-z]:/, '')
    .split('/')
    .filter((p) => p !== '' && p !== '.' && p !== '..')
  return parts.join('/').slice(0, max)
}

/** markdown 单元格转义（导出侧防表格/代码注入；净化阶段已无换行） */
function escapeMd(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\|/g, '\\|').replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'))
}

function parseTime(v: unknown): number | null {
  if (v instanceof Date) {
    const n = v.getTime()
    return Number.isFinite(n) ? n : null
  }
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string') {
    const n = Date.parse(v)
    return Number.isFinite(n) ? n : null
  }
  return null
}

function positiveOr(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback
}

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * 规范化 + 校验一条 receipt（内部函数：非法即 throw，所有公开入口包 try/catch）。
 * 幂等：normalizeReceipt(normalizeReceipt(x)) 逐字等于 normalizeReceipt(x)。
 */
function normalizeReceipt(raw: unknown): Receipt {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('receipt 须为对象')
  const o = raw as Record<string, unknown>
  const id = sanitizeRef(o['id'], RECEIPT_ID_MAX)
  const cardId = sanitizeRef(o['cardId'], RECEIPT_REF_MAX)
  if (id === '') throw new Error('receipt.id 缺失或非法')
  if (cardId === '') throw new Error('receipt.cardId 缺失或非法')
  const whenMs = parseTime(o['when'])
  if (whenMs === null) throw new Error('receipt.when 非法')
  const action = o['action']
  if (typeof action !== 'string' || !(RECEIPT_ACTIONS as readonly string[]).includes(action)) {
    throw new Error(`receipt.action 非法（闭集 take|reply|archive）：${sanitizeText(action, 40)}`)
  }
  const dropped: string[] = []
  const seen = new Set<string>()
  const rawDropped = Array.isArray(o['dropped']) ? o['dropped'] : []
  for (const item of rawDropped) {
    const d = sanitizeRef(item, RECEIPT_DROPPED_ITEM_MAX)
    if (d === '' || seen.has(d)) continue
    seen.add(d)
    dropped.push(d)
    if (dropped.length >= RECEIPT_DROPPED_MAX) break
  }
  const resultRef = sanitizeRef(o['resultRef'], RECEIPT_REF_MAX)
  const receipt: Receipt = {
    id,
    cardId,
    who: sanitizeText(o['who'], RECEIPT_TEXT_MAX) || 'unknown',
    when: new Date(whenMs).toISOString(),
    machine: sanitizeText(o['machine'], RECEIPT_TEXT_MAX) || 'unknown',
    reader: sanitizeText(o['reader'], RECEIPT_TEXT_MAX) || 'unknown',
    action: action as ReceiptAction,
    delivered: o['delivered'] === true,
    confirmed: o['confirmed'] === true,
    dropped,
  }
  if (resultRef !== '') receipt.resultRef = resultRef
  return receipt
}

/** 确定性 hex（FNV-1a 变体，无随机）：OTLP traceId/spanId 用，长度 = bytes*2 */
function hexOf(input: string, bytes: number): string {
  let out = ''
  for (let i = 0; i < bytes; i++) {
    let h = (2166136261 ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0
    for (let j = 0; j < input.length; j++) {
      h ^= input.charCodeAt(j) + i
      h = Math.imul(h, 16777619)
    }
    out += (h >>> 0).toString(16).padStart(8, '0')
  }
  return out.slice(0, bytes * 2)
}

// --------------------------------------------------------------------------- 公开 API

/** 生成一条规范回执；时钟/id 可注入 → 同参同依赖逐字可复现 */
export function makeReceipt(params: MakeReceiptParams, deps: ReceiptDeps = {}): MakeReceiptResult {
  try {
    if (params === null || typeof params !== 'object' || Array.isArray(params)) throw new Error('params 须为对象')
    const whenMs = params.when !== undefined ? parseTime(params.when) : parseTime((deps.clock ?? (() => new Date()))())
    if (whenMs === null) throw new Error('when / clock 产出非法时间')
    const idgen = deps.idgen ?? randomUUID
    const id = idgen()
    if (typeof id !== 'string') throw new Error('idgen 须返回字符串')
    const receipt = normalizeReceipt({
      id,
      cardId: params.cardId,
      who: params.who ?? 'unknown',
      when: new Date(whenMs),
      machine: params.machine ?? 'unknown',
      reader: params.reader ?? 'unknown',
      action: params.action ?? 'take',
      delivered: params.delivered === true,
      confirmed: params.confirmed === true,
      ...(params.resultRef !== undefined ? { resultRef: params.resultRef } : {}),
      dropped: Array.isArray(params.dropped) ? params.dropped : [],
    })
    return { ok: true, receipt }
  } catch (e) {
    return fail(e, 'receipt 生成失败')
  }
}

/** 导出成 json / markdown / otlp / mcp-event 四格式之一（文本末尾带换行） */
export function renderReceipt(receipt: unknown, format: ReceiptFormat | string): RenderReceiptResult {
  try {
    if (typeof format !== 'string' || !(RECEIPT_FORMATS as readonly string[]).includes(format)) {
      throw new Error(`导出格式非法（闭集 json|markdown|otlp|mcp-event）：${sanitizeText(format, 40)}`)
    }
    const r = normalizeReceipt(receipt)
    let text: string
    switch (format) {
      case 'json': text = toJson(r); break
      case 'markdown': text = toMarkdown(r); break
      case 'otlp': text = toOtlp(r); break
      case 'mcp-event': text = toMcpEvent(r); break
      default: throw new Error('导出格式不可达分支')
    }
    return { ok: true, format: format as ReceiptFormat, text: `${text}\n` }
  } catch (e) {
    return fail(e, 'receipt 导出失败')
  }
}

function toJson(r: Receipt): string {
  return JSON.stringify(r, null, 2)
}

function toMarkdown(r: Receipt): string {
  const line = (k: string, v: string): string => `| ${k} | ${escapeMd(v)} |`
  return [
    `### 交接回执 · ${escapeMd(r.id)}`,
    '',
    '| 字段 | 值 |',
    '| --- | --- |',
    line('卡', r.cardId),
    line('动作', r.action),
    line('谁', r.who),
    line('时间', r.when),
    line('机器', r.machine),
    line('读取器', r.reader),
    line('投递 / 确认', `${r.delivered ? '是' : '否'} / ${r.confirmed ? '是' : '否'}`),
    line('结果引用', r.resultRef ?? '（无）'),
    line('丢弃项', r.dropped.length > 0 ? r.dropped.join('、') : '（无）'),
  ].join('\n')
}

function otlpAttr(key: string, value: string | boolean): Record<string, unknown> {
  return typeof value === 'boolean'
    ? { key, value: { boolValue: value } }
    : { key, value: { stringValue: value } }
}

/** OTLP/JSON resourceLogs 结构（OTel 事件形态：属性闭集 + 纳秒时间 + trace/span id） */
function toOtlp(r: Receipt): string {
  // BigInt 保精度：毫秒 * 1e6 会越过 Number.MAX_SAFE_INTEGER，浮点会吞尾数
  const nano = String(BigInt(Date.parse(r.when)) * 1_000_000n)
  return JSON.stringify({
    resourceLogs: [{
      resource: {
        attributes: [otlpAttr('service.name', 'dsh-takeover'), otlpAttr('service.version', '0.3.0')],
      },
      scopeLogs: [{
        scope: { name: 'dsh-takeover/receipt-bus' },
        logRecords: [{
          timeUnixNano: nano,
          observedTimeUnixNano: nano,
          severityNumber: 9,
          severityText: 'INFO',
          body: { stringValue: `handoff.receipt ${r.id}` },
          traceId: hexOf(`${r.id}|${r.when}`, 16),
          spanId: hexOf(`${r.cardId}|${r.id}`, 8),
          attributes: [
            otlpAttr('receipt.id', r.id),
            otlpAttr('receipt.card_id', r.cardId),
            otlpAttr('receipt.who', r.who),
            otlpAttr('receipt.when', r.when),
            otlpAttr('receipt.machine', r.machine),
            otlpAttr('receipt.reader', r.reader),
            otlpAttr('receipt.action', r.action),
            otlpAttr('receipt.delivered', r.delivered),
            otlpAttr('receipt.confirmed', r.confirmed),
            otlpAttr('receipt.result_ref', r.resultRef ?? ''),
            otlpAttr('receipt.dropped', r.dropped.join(',')),
          ],
        }],
      }],
    }],
  }, null, 2)
}

/** MCP 通知事件（JSON-RPC 2.0 notifications/… envelope） */
function toMcpEvent(r: Receipt): string {
  return JSON.stringify({
    jsonrpc: '2.0',
    method: 'notifications/handoff/receipt',
    params: {
      event: 'handoff.receipt',
      data: r,
      _meta: { source: 'dsh-takeover/receipt-bus', timestamp: r.when },
    },
  }, null, 2)
}

/**
 * 卡死检测：三类告警——
 * 1. `goal_stalled`：卡有 goal 且 roundsStarted=0，超过阈值（deadlineAt 或 createdAt+staleMs）；
 * 2. `duplicate_delivery`：同一 cardId 出现多次 delivered=true（#6444 重复投递）；
 * 3. `confirm_timeout`：delivered=true 且 confirmed=false，距 when 超过阈值。
 * 坏卡/坏时间如实跳过（不编造告警）；告警按 cardId + code 排序，结果可复现。
 */
export function detectStalls(cards: unknown, receipts: unknown, options: StallOptions = {}): StallResult {
  try {
    if (!Array.isArray(cards) || !Array.isArray(receipts)) throw new Error('cards / receipts 须为数组')
    const nowMs = parseTime((options.now ?? (() => new Date()))())
    if (nowMs === null) throw new Error('now 产出非法时间')
    const staleMs = positiveOr(options.staleMs, DEFAULT_STALE_MS)
    const confirmMs = positiveOr(options.confirmTimeoutMs, DEFAULT_CONFIRM_TIMEOUT_MS)
    const all = receipts.map((r) => normalizeReceipt(r))
    const warnings: StallWarning[] = []

    for (const card of cards) {
      if (card === null || typeof card !== 'object' || Array.isArray(card)) continue
      const c = card as StallCard
      const cardId = sanitizeRef(c.id, RECEIPT_REF_MAX)
      if (cardId === '') continue
      const goalObj = c.goal !== null && typeof c.goal === 'object' && !Array.isArray(c.goal)
        ? (c.goal as Record<string, unknown>)
        : undefined
      const hasGoal = (typeof c.goal === 'string' && c.goal.trim() !== '') || goalObj !== undefined
      if (!hasGoal) continue
      const rounds = typeof c.roundsStarted === 'number'
        ? c.roundsStarted
        : (goalObj !== undefined && typeof goalObj['roundsStarted'] === 'number' ? goalObj['roundsStarted'] : undefined)
      if (rounds !== 0) continue
      const deadlineMs = parseTime(c.deadlineAt)
      const createdMs = parseTime(c.createdAt)
      const baseMs = deadlineMs !== null ? deadlineMs : (createdMs !== null ? createdMs + staleMs : null)
      if (baseMs === null || nowMs <= baseMs) continue
      const overMs = nowMs - baseMs
      const days = Math.max(1, Math.ceil(overMs / (24 * 60 * 60 * 1000)))
      warnings.push({
        code: 'goal_stalled',
        cardId,
        detail: `goal roundsStarted=0 已卡住约 ${days} 天（阈值 ${staleMs}ms，超时 ${overMs}ms）`,
        receiptIds: [],
      })
    }

    const deliveredByCard = new Map<string, Receipt[]>()
    for (const r of all) {
      if (!r.delivered) continue
      const list = deliveredByCard.get(r.cardId)
      if (list === undefined) deliveredByCard.set(r.cardId, [r])
      else list.push(r)
    }
    for (const [cardId, list] of deliveredByCard) {
      if (list.length <= 1) continue
      warnings.push({
        code: 'duplicate_delivery',
        cardId,
        detail: `同一卡交付 ${list.length} 次（重复投递，#6444）`,
        receiptIds: list.map((r) => r.id),
        count: list.length,
      })
    }

    for (const r of all) {
      if (!r.delivered || r.confirmed) continue
      const t = Date.parse(r.when)
      if (!Number.isFinite(t) || nowMs - t <= confirmMs) continue
      warnings.push({
        code: 'confirm_timeout',
        cardId: r.cardId,
        detail: `交付后 ${nowMs - t}ms 未确认（阈值 ${confirmMs}ms）`,
        receiptIds: [r.id],
      })
    }

    warnings.sort((a, b) => cmp(a.cardId, b.cardId) || cmp(a.code, b.code) || cmp(a.detail, b.detail))
    return { ok: true, warnings }
  } catch (e) {
    return fail(e, '卡死检测失败')
  }
}

/** 幂等合并：按 id 去重；同 id 冲突保留 when 最新的一条（when 相同则后输入者胜） */
export function mergeReceipts(a: unknown, b: unknown): MergeResult {
  try {
    if (!Array.isArray(a) || !Array.isArray(b)) throw new Error('a / b 须为数组')
    const byId = new Map<string, Receipt>()
    for (const raw of [...a, ...b]) {
      const r = normalizeReceipt(raw)
      const prev = byId.get(r.id)
      if (prev === undefined) {
        byId.set(r.id, r)
        continue
      }
      if (Date.parse(r.when) >= Date.parse(prev.when)) byId.set(r.id, r)
    }
    const receipts = [...byId.values()].sort((x, y) => cmp(x.id, y.id))
    return { ok: true, receipts }
  } catch (e) {
    return fail(e, '回执合并失败')
  }
}

/**
 * 生成待追加的 JSONL 单行（末尾带 \n；读写由接线方负责，本函数不碰 IO）。
 * 入参可为回执对象或单行 JSON 字符串；拒收换行注入 / 超长行 / 坏 JSON。
 */
export function appendLedgerLine(line: unknown): AppendResult {
  try {
    let raw: unknown = line
    if (typeof line === 'string') {
      if (/[\r\n]/.test(line)) throw new Error('ledger 单行不得含换行')
      if (line.length > LEDGER_LINE_MAX) throw new Error('ledger 行超长')
      try {
        raw = JSON.parse(line)
      } catch {
        throw new Error('ledger 行非合法 JSON')
      }
    }
    const text = JSON.stringify(normalizeReceipt(raw))
    if (text.length > LEDGER_LINE_MAX) throw new Error('ledger 行超长')
    return { ok: true, line: `${text}\n` }
  } catch (e) {
    return fail(e, '台账追加失败')
  }
}

/** 解析 JSONL 台账（字符串或多行数组）；坏行跳过并计数，空行忽略，绝不 throw */
export function parseLedger(lines: unknown): ParseResult {
  try {
    const arr = typeof lines === 'string' ? lines.split(/\r?\n/) : lines
    if (!Array.isArray(arr)) throw new Error('lines 须为字符串或字符串数组')
    const receipts: Receipt[] = []
    let skipped = 0
    for (const line of arr) {
      if (typeof line !== 'string') { skipped++; continue }
      if (line.trim() === '') continue
      if (line.length > LEDGER_LINE_MAX) { skipped++; continue }
      try {
        receipts.push(normalizeReceipt(JSON.parse(line)))
      } catch {
        skipped++
      }
    }
    return { ok: true, receipts, skipped }
  } catch (e) {
    return fail(e, '台账解析失败')
  }
}
