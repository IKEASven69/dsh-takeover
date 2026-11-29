/**
 * 轻量签收状态机（0.3 PLAN §四 P1 第 3 条）：ack → submit(refs 必填) → verify/reject → close
 * 四态闭集，不能自验自己。**止步于卡生命周期**——只回答「这张卡签收到哪一步、
 * 谁签的、证据在哪」；不做任务运行时 / 派发 / slot 管理 / router-worker 编排
 * （PLAN §五既定非目标），不新增工具名、不注册路由、不读盘、不取时钟。
 *
 * 四态闭集（state）与五事件闭集（action）：
 * ```
 *   (初始空态) --ack-->    acked        （签收：谁接了这张卡）
 *   acked      --submit--> submitted    （提交：refs 必填，交出证据清单）
 *   submitted  --verify--> reviewed(outcome=verified)   （核验：换人核，不能自验）
 *   submitted  --reject--> reviewed(outcome=rejected)   （驳回：同样不能自驳）
 *   reviewed   --close-->  closed       （关闭：终态，无出边）
 * ```
 * - **非法转移拒绝**：链上没有的边一律 `TRANSITION_ILLEGAL`（close 只能从 reviewed 进，
 *   reviewed 之后不能改判、不能重提，返工走新卡）；
 * - **自验拒绝**：verify/reject 的 actor 等于 submittedBy 时 `SELF_VERIFY`——
 *   提交人对自己的产出既不能核过也不能驳回，核验权在第二人；
 * - **幂等**：同卡同人重复同一动作且不改变现状（重复 ack / 同 refs 重复 submit /
 *   同人重复 verify / 重复 close）→ `ok:true + idempotent:true` 状态不变；
 * - **跨读取器幂等去重**：台账是共享追加面（多进程/多读取器各自落行），
 *   `foldAckEvents` 在回放侧折叠重复动作、跳过坏行与非法行，同输入同输出
 *   （零依赖纯函数，不读时钟——`at` 由事件自带，缺失如实落 0）。
 *
 * 纪律（与 team-bridge / cross-device 同族）：
 * - **零依赖纯函数**：不 import 任何模块（连 node:stdlib 都不用），返回值一律
 *   `{ ok: true, ... } | { ok: false, code, error }`，绝不 throw；
 * - **fail-open**：非法输入整条拒绝并给稳定失败码（AckFailCode），不抛、不半吊子；
 * - **字符串消毒**：cardId/actor 走安全白名单（去路径分隔符/控制字符后校验），
 *   refs 单行净化 + 条数封顶；sanitize 后为空的 submit 视为无证据拒绝。
 *
 * @module dsh-takeover/ackflow
 */

// --------------------------------------------------------------------------- 闭集与常量

/** 签收状态四态闭集（PLAN-0.3 P1：ack→submit→verify/reject→close） */
export const ACK_STATES = ['acked', 'submitted', 'reviewed', 'closed'] as const

/** 驱动状态机的动作闭集（verify/reject 是 submitted 的两条出边，不是独立状态） */
export const ACK_ACTIONS = ['ack', 'submit', 'verify', 'reject', 'close'] as const

/** reviewed 态的判定闭集（verify → verified / reject → rejected） */
export const ACK_OUTCOMES = ['verified', 'rejected'] as const

export type AckState = (typeof ACK_STATES)[number]
export type AckAction = (typeof ACK_ACTIONS)[number]
export type AckOutcome = (typeof ACK_OUTCOMES)[number]

/** 稳定失败码（闭集；机器可判，人读 error 文案） */
export type AckFailCode =
  | 'EVENT_INVALID'       // 事件形态非法（cardId/actor 消毒后为空、action 出闭集、与卡不匹配等）
  | 'REFS_REQUIRED'       // submit 未携带有效 refs（PLAN：refs 必填）
  | 'TRANSITION_ILLEGAL'  // 非法转移（链上没有这条边，且不是幂等重复）
  | 'SELF_VERIFY'         // 自验拒绝：verify/reject 的 actor 就是提交人

/** cardId / actor / 短文本上限（与 cross-device MAX_ID、team-bridge TEAM_REF_MAX 同档） */
export const ACK_CARD_ID_MAX = 128
export const ACK_ACTOR_MAX = 128
export const ACK_REF_MAX = 300
/** refs 条数上限（超出只留前 N 条并如实标注，完整清单在原卡） */
export const ACK_REF_COUNT_MAX = 20

// --------------------------------------------------------------------------- 公共类型

/** 一次签收动作的不可变事实（台账单行的结构；append 侧与回放侧共用） */
export interface AckEvent {
  action: AckAction
  cardId: string
  /** 动作人（消毒后非空；自验闸与幂等折叠都以它为键） */
  actor: string
  /** 动作时刻（epoch ms，由调用方自带；纯函数不取时钟，非法如实落 0） */
  at: number
  /** submit 必填的证据清单（消毒后单行、条数封顶；其余动作不带） */
  refs?: string[]
}

/** 一张卡折叠后的签收生命周期状态（只记台账能证明的事实，绝不推断） */
export interface AckCardState {
  cardId: string
  state: AckState
  /** 谁签收的（ack 生效时记） */
  ackedBy?: string
  /** 谁提交的（submit 生效时记） */
  submittedBy?: string
  /** 提交的证据清单（submit 生效时记，消毒封顶后原样） */
  refs?: string[]
  /** 谁核验/驳回的（verify/reject 生效时记） */
  reviewedBy?: string
  /** 判定结果（reviewed 态必有；closed 态保留判定不抹历史） */
  outcome?: AckOutcome
  /** 谁关闭的（close 生效时记） */
  closedBy?: string
  /** 最后一个**生效**动作的时刻（epoch ms；幂等重复不推进） */
  updatedAt: number
  /** 生效（非重复、非坏行）动作计数 */
  eventCount: number
}

export type AckPlanResult =
  | { ok: true; event: AckEvent; from: AckState | null; to: AckState; state: AckCardState; idempotent: boolean }
  | { ok: false; code: AckFailCode; error: string }

export type AckFoldResult =
  | {
      ok: true
      /** 按台账首见顺序排列的每卡状态（绝不按时间重排——台账顺序即权威） */
      cards: AckCardState[]
      /** 结构非法被跳过的行数（坏行不遮蔽整面视图） */
      skipped: number
      /** 幂等折叠掉的重复动作数（同卡同人重复动作） */
      duplicates: number
    }
  | { ok: false; error: string }

// --------------------------------------------------------------------------- 消毒与归一（内部）

const ANSI_CSI = /\u001B\[[0-9;:?]*[ -/]*[@-~]/g
const ANSI_OSC = /\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
/** id 白名单：字母/数字开头，允许 . _ : - 与 Unicode 字母数字（与 cross-device SAFE_ID_RE 同口径） */
const SAFE_ID_RE = /^[\p{L}\p{N}][\p{L}\p{N}._:-]{0,127}$/u

/** id 消毒：trim + 去路径分隔符/控制字符 + 白名单校验；非法整体返回空串 */
function sanitizeAckId(value: unknown): string {
  if (typeof value !== 'string') return ''
  const cleaned = value.trim().replace(/[\\/\u0000-\u001F\u007F]/g, '')
  if (cleaned === '' || cleaned.length > ACK_CARD_ID_MAX || !SAFE_ID_RE.test(cleaned)) return ''
  return cleaned
}

/** 单行文本消毒：ANSI/控制字符剥离 + 换行压空格 + 空白折叠 + trim + 截断 */
function sanitizeAckText(value: unknown, max: number): string {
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

/** 时间戳归一：仅接受有限非负数（向下取整）；否则 0（纯函数确定性，不编当前时刻） */
function normalizeAckTime(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

function isAckAction(v: unknown): v is AckAction {
  return typeof v === 'string' && (ACK_ACTIONS as readonly string[]).includes(v)
}

function isAckState(v: unknown): v is AckState {
  return typeof v === 'string' && (ACK_STATES as readonly string[]).includes(v)
}

function isAckOutcome(v: unknown): v is AckOutcome {
  return typeof v === 'string' && (ACK_OUTCOMES as readonly string[]).includes(v)
}

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

/**
 * 事件结构归一（对外导出，append 闸与回放共用同一份消毒口径）：
 * action 出闭集 / cardId 或 actor 消毒后为空 → null；refs 缺省或非字符串数组 → 缺省不带
 * （submit 的 refs 必填语义在转移闸与落账闸两层把关，结构层不越权判定）。
 */
export function normalizeAckEvent(raw: unknown): AckEvent | null {
  try {
    if (!isObj(raw)) return null
    if (!isAckAction(raw['action'])) return null
    const cardId = sanitizeAckId(raw['cardId'])
    const actor = sanitizeAckId(raw['actor'])
    if (cardId === '' || actor === '') return null
    const event: AckEvent = { action: raw['action'], cardId, actor, at: normalizeAckTime(raw['at']) }
    const refs = raw['refs']
    if (refs !== undefined && refs !== null) {
      if (!Array.isArray(refs)) return null
      const clean = refs
        .slice(0, ACK_REF_COUNT_MAX)
        .map((r) => sanitizeAckText(r, ACK_REF_MAX))
        .filter((r) => r !== '')
      if (clean.length > 0) event.refs = clean
    }
    return event
  } catch {
    return null
  }
}

/** prev 状态形态闸：null/undefined = 初始空态；其余必须是合法 AckCardState（不猜、不救） */
function coerceAckState(prev: unknown): AckCardState | null | undefined {
  if (prev === null || prev === undefined) return null
  if (!isObj(prev)) return undefined
  const cardId = sanitizeAckId(prev['cardId'])
  if (cardId === '' || !isAckState(prev['state'])) return undefined
  const at = normalizeAckTime(prev['updatedAt'])
  if (at === 0 && prev['updatedAt'] !== 0) return undefined
  const count = prev['eventCount']
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return undefined
  return prev as unknown as AckCardState
}

/** refs 逐条相等（幂等重复 submit 的判定：同人 + 同清单才折叠，改了清单就是新转移） */
function sameRefs(a: string[] | undefined, b: string[] | undefined): boolean {
  const x = a ?? []
  const y = b ?? []
  return x.length === y.length && x.every((r, i) => r === y[i])
}

/**
 * 幂等重复判定：动作的全部事实已在当前状态里（同人 + 同载荷）→ true，无论卡是否已
 * 顺链走远——慢读取器重投的旧动作是 no-op，不该被当非法转移惩罚（跨读取器幂等去重
 * 的单一出处：转移闸给 idempotent:true，回放侧给 duplicates 计数，两层同源）。
 * 反例（都不是重复，落 TRANSITION_ILLEGAL）：换人 ack、改 refs 重提、换人改判、
 * verify/reject 互翻——它们携带新事实，链上没有对应出边。
 */
function duplicateAckOf(prev: AckCardState, event: AckEvent): boolean {
  if (event.action === 'ack') return prev.ackedBy === event.actor
  if (event.action === 'submit') {
    return prev.submittedBy === event.actor && sameRefs(event.refs, prev.refs)
  }
  if (event.action === 'verify') {
    return prev.reviewedBy === event.actor && prev.outcome === 'verified'
  }
  if (event.action === 'reject') {
    return prev.reviewedBy === event.actor && prev.outcome === 'rejected'
  }
  if (event.action === 'close') return prev.closedBy === event.actor
  return false
}

/** 状态对象装配（字段齐不齐看事实，绝不填推断值） */
function stateOf(base: AckCardState | null, event: AckEvent, to: AckState): AckCardState {
  const next: AckCardState = {
    cardId: event.cardId,
    state: to,
    updatedAt: event.at,
    eventCount: (base?.eventCount ?? 0) + 1,
    ...(base !== null ? { ackedBy: base.ackedBy, submittedBy: base.submittedBy, refs: base.refs, reviewedBy: base.reviewedBy, outcome: base.outcome, closedBy: base.closedBy } : {}),
  }
  if (event.action === 'ack') next.ackedBy = event.actor
  if (event.action === 'submit') {
    next.submittedBy = event.actor
    next.refs = event.refs ?? []
  }
  if (event.action === 'verify') {
    next.reviewedBy = event.actor
    next.outcome = 'verified'
  }
  if (event.action === 'reject') {
    next.reviewedBy = event.actor
    next.outcome = 'rejected'
  }
  if (event.action === 'close') next.closedBy = event.actor
  return next
}

// --------------------------------------------------------------------------- 转移闸（追加前必过）

/**
 * 状态机转移闸（纯函数）：prev（当前卡状态，null=初始空态）× 事件 → 下一状态。
 *
 * 合法边只有链上五条；非法转移 fail-open 回稳定失败码，绝不抛：
 * - `EVENT_INVALID`：事件结构非法 / 与 prev 不是同一张卡 / prev 形态不可读；
 * - `REFS_REQUIRED`：submit 未携带至少一条有效 refs（PLAN：refs 必填）；
 * - `TRANSITION_ILLEGAL`：链上没有这条边（含换人重复 ack、reviewed 后改判、closed 后任何动作）；
 * - `SELF_VERIFY`：verify/reject 的 actor 就是 submittedBy（不能自验自己）。
 *
 * 幂等重复（同卡同人、不改变现状）回 `ok:true + idempotent:true` + 状态原样——
 * 调用方可据此跳过落账，回放侧也会折叠，两层语义一致。
 */
export function planAckTransition(prev: unknown, event: unknown): AckPlanResult {
  try {
    const base = coerceAckState(prev)
    if (base === undefined) {
      return { ok: false, code: 'EVENT_INVALID', error: '签收状态机失败：prev 状态形态非法（cardId/state/updatedAt/eventCount 不合契约）' }
    }
    const ev = normalizeAckEvent(event)
    if (ev === null) {
      return { ok: false, code: 'EVENT_INVALID', error: '签收状态机失败：事件形态非法（action 须在闭集 ack|submit|verify|reject|close；cardId/actor 消毒后非空）' }
    }
    if (base !== null && base.cardId !== ev.cardId) {
      return { ok: false, code: 'EVENT_INVALID', error: `签收状态机失败：事件属于卡 ${ev.cardId}，与当前卡 ${base.cardId} 不匹配` }
    }

    // 幂等重复先行：现状即动作目标 → ok:true + idempotent:true，状态原样不推进
    if (base !== null && duplicateAckOf(base, ev)) {
      return { ok: true, event: ev, from: base.state, to: base.state, state: base, idempotent: true }
    }

    if (base === null) {
      // 初始空态：只有 ack 能进门（submit/verify/reject/close 全是链外边）
      if (ev.action === 'ack') {
        return { ok: true, event: ev, from: null, to: 'acked', state: stateOf(null, ev, 'acked'), idempotent: false }
      }
      return { ok: false, code: 'TRANSITION_ILLEGAL', error: `签收状态机失败：空态不能执行 ${ev.action}（链首是 ack）` }
    }

    if (base.state === 'acked') {
      if (ev.action === 'submit') {
        const refs = ev.refs ?? []
        if (refs.length === 0) {
          return { ok: false, code: 'REFS_REQUIRED', error: '签收状态机失败：submit 必须携带 refs（至少一条证据引用，PLAN-0.3：refs 必填）' }
        }
        return { ok: true, event: ev, from: 'acked', to: 'submitted', state: stateOf(base, ev, 'submitted'), idempotent: false }
      }
    } else if (base.state === 'submitted') {
      if (ev.action === 'verify' || ev.action === 'reject') {
        if (ev.actor === base.submittedBy) {
          return { ok: false, code: 'SELF_VERIFY', error: `签收状态机失败：不能自验自己——${ev.action} 人与提交人（${base.submittedBy}）相同，核验权在第二人` }
        }
        return {
          ok: true, event: ev, from: 'submitted', to: 'reviewed',
          state: stateOf(base, ev, 'reviewed'), idempotent: false,
        }
      }
    } else if (base.state === 'reviewed') {
      if (ev.action === 'close') {
        return { ok: true, event: ev, from: 'reviewed', to: 'closed', state: stateOf(base, ev, 'closed'), idempotent: false }
      }
    }
    // closed 态与所有链外边统一落这里（closed 是终态，无出边）
    return {
      ok: false,
      code: 'TRANSITION_ILLEGAL',
      error: `签收状态机失败：非法转移 ${base.state} --${ev.action}--> ?（合法链 ack→submit(refs)→verify/reject→close；closed 为终态）`,
    }
  } catch (e) {
    return { ok: false, code: 'EVENT_INVALID', error: `签收状态机失败（fail-open）：${errMsg(e)}` }
  }
}

// --------------------------------------------------------------------------- 台账回放（跨读取器幂等去重）

/**
 * 台账回放：把（可能来自多个读取器、含重复与坏行的）事件流折叠成每卡生命周期状态。
 *
 * - 按输入顺序逐条过 `planAckTransition`；同卡同人重复动作折叠进 `duplicates` 计数
 *   （不推进状态、不产生第二条生效记录）；结构非法 / 非法转移 / 自验拒绝的行进
 *   `skipped` 计数（坏行不遮蔽整面视图——fail-open）；
 * - 每卡状态按**台账首见顺序**排列，绝不按 at 重排（时钟可伪造，落账顺序即权威）；
 * - 输入非数组返回 ok:false；空数组 = ok:true + 空清单（如实空态，不是 error）。
 */
export function foldAckEvents(events: unknown): AckFoldResult {
  try {
    if (!Array.isArray(events)) {
      return { ok: false, error: '签收台账回放失败：events 必须是数组' }
    }
    const byCard = new Map<string, AckCardState>()
    let skipped = 0
    let duplicates = 0
    for (const raw of events) {
      const ev = normalizeAckEvent(raw)
      if (ev === null) { skipped += 1; continue }
      const base = byCard.get(ev.cardId) ?? null
      const plan = planAckTransition(base, ev)
      if (!plan.ok) {
        // 幂等重复在闸层已转成 ok:true，走到这里的失败都是真坏行/真非法
        skipped += 1
        continue
      }
      if (plan.idempotent) { duplicates += 1; continue }
      byCard.set(ev.cardId, plan.state)
    }
    return { ok: true, cards: [...byCard.values()], skipped, duplicates }
  } catch (e) {
    return { ok: false, error: `签收台账回放失败（fail-open）：${errMsg(e)}` }
  }
}
