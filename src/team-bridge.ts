/**
 * 团队接管桥（0.3 战略 §2.1）：「团队状态 → 人接管卡」的翻译层。
 *
 * 定位（与 PLAN-0.3.md §2.1 / §五「明确不做」对齐）：
 * - 官方 superagent 把 Router→Ticket→Worker→Executor 编排做成一等架构，我们**不造编排内核**：
 *   不建任务运行时、不做派发、不做 slot 管理、不碰 router/worker/任务面板；
 * - 只做两件事：把 worker 自报状态翻译成人在 23 读取器里能看到的六段交接卡草稿
 *   （workerStateToCardDraft），以及把人的回答消毒成可回灌原团队上下文的载荷
 *   （humanAnswerToPayload）；聚合面只暴露需要人的 worker（mergeTeamStates / needsHumanAttention）。
 *
 * 纪律：
 * - **零依赖纯函数**：不 import 任何模块（连 node:stdlib 都不用），不读时钟、不落盘、
 *   不注册任何工具名；返回值一律 `{ ok: true, ... } | { ok: false, error }`；
 * - **fail-open 硬纪律**：任何非法输入/异常只返回 `{ ok: false, error }`，绝不 throw、
 *   绝不拦调用方主流程（对照 receipt.ts / contexthealth.ts 同款降级纪律）；
 * - **闭集值校验**：status 严格属于 `ready|blocked|failed|Attention`（大小写敏感，
 *   `Attention` 首字母大写），非法值整条拒绝；非 Attention 状态也如实标注在卡面，
 *   不伪造紧急感；
 * - **字符串消毒**：question / refs / answer 一律剥 ANSI 与控制字符、换行压空格、
 *   中和协议注入形态（`##` 段标记 / `---` frontmatter 界标 / 行首引用标记），
 *   再按字段上限截断并如实标注截断发生。六段正文内每个字段都是单行数据，
 *   无法借换行伪造 `## 段名`——这是本卡协议的主要注入面。
 *
 * 与卡协议的关系（handoff: 1，只加字段不改语义）：
 * - `CardDraft.sections` 六段结构兼容 @agent-handoff/core 的 `CardSections`，接线方可直接展开进 pushHandoff；
 * - `CardDraft.team` 是新增的 team 载荷轴（团队 id / worker 角色 / 卡死点 / 需人判定），纯数据；
 * - `humanAnswerToPayload` 产出的 `supersedes` 与 `cardId` 同值，沿用接力链语义，
 *   cardId 须为协议 SAFE_ID 形态（`ho-<段>-<4位小写字母数字>`），与 core 的 assertSafeId 同口径。
 *
 * @module dsh-takeover/team-bridge
 */

// --------------------------------------------------------------------------- 闭集与常量

/** worker 状态闭集（大小写敏感：`Attention` 首字母大写，与 superagent 原型语义对齐） */
export const TEAM_WORKER_STATUSES = ['ready', 'blocked', 'failed', 'Attention'] as const

/** worker 状态类型（闭集，由 TEAM_WORKER_STATUSES 派生，单一出处） */
export type TeamWorkerStatus = (typeof TEAM_WORKER_STATUSES)[number]

/** 单个团队/worker/角色/id 字段上限 */
export const TEAM_ID_MAX = 120
/** worker 问题字段上限 */
export const TEAM_QUESTION_MAX = 500
/** 人的回答上限 */
export const TEAM_ANSWER_MAX = 1200
/** 单条 ref 上限 */
export const TEAM_REF_MAX = 300
/** refs 条数上限（超出只留前 N 条并标注，完整清单仍在原团队上下文） */
export const TEAM_REF_COUNT_MAX = 20

/** 协议卡 id 形态（与 @agent-handoff/core SAFE_ID 同口径，本地实现以保持本模块零依赖） */
const CARD_ID_RE = /^ho-[a-z0-9]+-[a-z0-9]{4}$/

/** 非法 worker 状态的统一错误说明（闭集校验失败路径复用） */
const INVALID_STATE_ERROR =
  '团队 worker 状态转卡失败：字段非法（teamId/workerId/role/updatedAt 必填且消毒后非空；' +
  'status 必须属于闭集 ready|blocked|failed|Attention（大小写敏感）；question 为字符串；refs 为字符串数组）'

// --------------------------------------------------------------------------- 公共类型

/** 团队 worker 状态快照（翻译层的输入契约；字段全部来自官方团队状态，本模块不生产状态） */
export interface TeamWorkerState {
  teamId: string
  workerId: string
  role: string
  status: TeamWorkerStatus
  /** worker 需要人回答/决策的问题（可选，消毒后单行） */
  question?: string
  /** 相关文件引用（可选，消毒后单行、条数封顶） */
  refs?: string[]
  /** 快照时间（ISO8601 字符串；由上游提供，本模块不改时钟） */
  updatedAt: string
}

/** 六段交接卡草稿正文（结构兼容 core 的 CardSections 六段，不含 suggested） */
export interface TeamCardSections {
  goal: string
  files: string
  done: string
  remaining: string
  stopped: string
  warnings: string
}

/** 卡面新增的 team 载荷轴（纯数据，不改 handoff: 1 语义） */
export interface TeamCardMeta {
  teamId: string
  workerId: string
  role: string
  status: TeamWorkerStatus
  updatedAt: string
  /** 该状态是否属于需人介入集合（Attention/blocked/failed） */
  needsHuman: boolean
}

/** workerStateToCardDraft 成功产物 */
export interface CardDraft {
  sections: TeamCardSections
  team: TeamCardMeta
}

export type WorkerCardDraftResult =
  | { ok: true; draft: CardDraft }
  | { ok: false; error: string }

/** 单个团队的聚合结果：ready 只留计数，明细只在 actionable 暴露需人项 */
export interface MergedTeamGroup {
  teamId: string
  /** 需人介入的 worker（Attention/blocked/failed），按紧急度降序；不含 ready 明细 */
  actionable: TeamWorkerState[]
  /** ready 折叠计数（不暴露 ready worker 明细） */
  readyCount: number
  /** 四态分布（含 ready 计数，只做计数披露，不含明细） */
  byStatus: Record<TeamWorkerStatus, number>
}

export type TeamMergeResult =
  | {
      ok: true
      /** 按 teamId 分组，组顺序 = 输入首次出现顺序 */
      teams: MergedTeamGroup[]
      /** 跨团队汇总：全部需人 worker，按紧急度降序 */
      actionable: TeamWorkerState[]
      readyCount: number
      /** 非法/坏数据被跳过的条数（fail-open：个别坏 worker 不遮蔽整面团队面板） */
      skipped: number
    }
  | { ok: false; error: string }

export type NeedsHumanResult =
  | {
      ok: true
      /** 是否存在需人介入的 worker */
      needed: boolean
      /** 最紧急的 worker（无需人项时为 null）；返回消毒后的副本，不把原始脏数据透传出去 */
      urgent: TeamWorkerState | null
      /** 最紧急项在输入数组中的下标（-1 = 无） */
      urgentSourceIndex: number
      actionableCount: number
      readyCount: number
      skipped: number
    }
  | { ok: false; error: string }

/** 人的回答回灌载荷（supersedes 沿用接力链语义；纯数据，不新增工具名） */
export interface HumanAnswerPayload {
  cardId: string
  /** 与 cardId 同值：本载荷取代/回应源卡 */
  supersedes: string
  /** 消毒 + 截断后的人的回答 */
  answer: string
  /** 回答是否被截断（如实标注，不悄悄丢内容） */
  answerTruncated: boolean
}

export type HumanAnswerResult =
  | { ok: true; payload: HumanAnswerPayload }
  | { ok: false; error: string }

// --------------------------------------------------------------------------- 消毒与校验（内部）

const ANSI = /\u001B\[[0-9;:?]*[ -/]*[@-~]|\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
const LEAD_MARKUP = /^#{1,6}\s*|^>{1,3}\s*|^---+\s*/

/** 消毒到单行短串（不截断）：剥 ANSI/控制字符、换行压空格、中和协议注入形态 */
function clean(s: unknown): string {
  if (typeof s !== 'string') return ''
  return s
    .replace(/\r\n?|\n/g, ' ')
    .replace(ANSI, '')
    .replace(CTRL, '')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .replace(LEAD_MARKUP, '')
    // 段标记与 frontmatter 界标即使出现在句中也中和——六段卡按 `## 标题` 解析，
    // 所有外来文本必须只是数据，不得携带协议形态
    .replace(/#{2,}/g, (m) => '＃'.repeat(m.length))
    .replace(/---+/g, (m) => '—'.repeat(m.length))
    .trim()
}

function clampMax(max: number): number {
  return typeof max === 'number' && Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 200
}

/** 对外可用的消毒函数（消毒 + 截断到 max） */
export function sanitizeTeamText(s: unknown, max: number): string {
  return clean(s).slice(0, clampMax(max))
}

/** 消毒 + 截断，并返回是否发生截断（供 payload 如实标注） */
function clip(s: unknown, max: number): { text: string; truncated: boolean } {
  const full = clean(s)
  const limit = clampMax(max)
  return { text: full.slice(0, limit), truncated: full.length > limit }
}

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** 闭集守卫（大小写敏感，供接线方复用） */
export function isTeamWorkerStatus(v: unknown): v is TeamWorkerStatus {
  return typeof v === 'string' && (TEAM_WORKER_STATUSES as readonly string[]).indexOf(v) >= 0
}

/** 该状态是否需要人介入（闭集内除 ready 外都需要） */
export function needsHumanStatus(status: TeamWorkerStatus): boolean {
  return status === 'Attention' || status === 'blocked' || status === 'failed'
}

/** 紧急度：Attention（人显式请求）> failed（worker 出错）> blocked（在等）> ready */
const URGENCY: Record<TeamWorkerStatus, number> = { Attention: 3, failed: 2, blocked: 1, ready: 0 }

/** 校验后的内部形态（带截断标记，不直接外泄） */
interface ValidatedWorker {
  teamId: string
  workerId: string
  role: string
  status: TeamWorkerStatus
  question?: string
  refs?: string[]
  updatedAt: string
  questionTruncated: boolean
  refsTruncated: boolean
}

/** 整条校验 + 消毒；任何字段非法返回 null（整条拒绝，不做半吊子翻译） */
function validateWorker(raw: unknown): ValidatedWorker | null {
  try {
    if (!isObj(raw)) return null
    const teamId = sanitizeTeamText(raw.teamId, TEAM_ID_MAX)
    const workerId = sanitizeTeamText(raw.workerId, TEAM_ID_MAX)
    const role = sanitizeTeamText(raw.role, TEAM_ID_MAX)
    const updatedAt = sanitizeTeamText(raw.updatedAt, TEAM_ID_MAX)
    if (teamId === '' || workerId === '' || role === '' || updatedAt === '') return null
    if (!isTeamWorkerStatus(raw.status)) return null

    const v: ValidatedWorker = {
      teamId, workerId, role, status: raw.status, updatedAt,
      questionTruncated: false, refsTruncated: false,
    }

    if (raw.question !== undefined && raw.question !== null) {
      if (typeof raw.question !== 'string') return null
      const q = clip(raw.question, TEAM_QUESTION_MAX)
      v.question = q.text
      v.questionTruncated = q.truncated
    }

    if (raw.refs !== undefined && raw.refs !== null) {
      if (!Array.isArray(raw.refs)) return null
      const refs: string[] = []
      for (const r of raw.refs.slice(0, TEAM_REF_COUNT_MAX)) {
        if (typeof r !== 'string') return null
        const c = clip(r, TEAM_REF_MAX)
        if (c.text !== '') refs.push(c.text)
        if (c.truncated) v.refsTruncated = true
      }
      v.refs = refs
      if (raw.refs.length > TEAM_REF_COUNT_MAX) v.refsTruncated = true
    }

    return v
  } catch {
    return null
  }
}

/** 内部形态 → 对外 TeamWorkerState（只带公共字段，截断标记用于卡面说明不外泄为状态字段） */
function toPublic(v: ValidatedWorker): TeamWorkerState {
  return {
    teamId: v.teamId,
    workerId: v.workerId,
    role: v.role,
    status: v.status,
    updatedAt: v.updatedAt,
    ...(v.question !== undefined ? { question: v.question } : {}),
    ...(v.refs !== undefined ? { refs: v.refs } : {}),
  }
}

/** 紧急度比较（降序；同级按快照时间早者优先、再按 teamId/workerId 定序保证确定性） */
function compareUrgency(a: ValidatedWorker, b: ValidatedWorker): number {
  const d = URGENCY[b.status] - URGENCY[a.status]
  if (d !== 0) return d
  if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? -1 : 1
  if (a.teamId !== b.teamId) return a.teamId < b.teamId ? -1 : 1
  if (a.workerId !== b.workerId) return a.workerId < b.workerId ? -1 : 1
  return 0
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

// --------------------------------------------------------------------------- 导出 API

/**
 * worker 状态 → 六段交接卡草稿（fail-open：非法状态返回 ok:false，不抛）。
 *
 * 六段映射（人能接手的语义，不编造进度数据）：
 * - goal：人接手谁（团队/worker/角色），以及 worker 留下的问题；
 * - files：refs 逐条列出（未做存在性核验），空则如实缺省；
 * - done：只写状态快照事实，明确「未收到产出细目」——绝不编造做到哪；
 * - remaining：需人项=回答/决策以脱离当前状态；ready=无需立即介入；
 * - stopped：卡在哪个状态 + worker 自述卡点 + 最安全的第一步；
 * - warnings：永远如实标注真实 status（非 Attention 也一样）、快照时效与翻译层边界。
 */
export function workerStateToCardDraft(state: unknown): WorkerCardDraftResult {
  try {
    const v = validateWorker(state)
    if (v === null) return { ok: false, error: INVALID_STATE_ERROR }

    const q = v.question !== undefined ? v.question.trim() : ''
    const refs = v.refs !== undefined ? v.refs : []
    const needs = needsHumanStatus(v.status)
    const who = `团队「${v.teamId}」worker「${v.workerId}」（角色：${v.role}）`
    const statusLine = `worker 自报状态：${v.status}${needs ? '（需人介入集合 Attention/blocked/failed）' : '（ready，暂不需人立即介入）'}`

    const goal = [
      `人接管目标：接手 ${who} 当前交接点，把 worker 未完成的判断与决策落到人手里。`,
      q !== '' ? `worker 留下的问题：${q}` : '',
      v.questionTruncated ? '（问题原文超长已截断，完整内容在原团队上下文）' : '',
    ].filter((l) => l !== '').join('\n')

    const files = refs.length > 0
      ? [
          '相关文件（refs，来自 worker 状态快照，未做存在性核验）：',
          ...refs.map((r) => `- ${r}`),
          v.refsTruncated ? '（refs 条数或单条超长已截断，完整清单在原团队上下文）' : '',
        ].filter((l) => l !== '').join('\n')
      : '未提供相关文件（refs 为空）——以原团队上下文为准，本翻译层不补造路径。'

    const done = [
      `进度快照（${v.updatedAt}）：${who} 报告 status=${v.status}。`,
      '本桥只做状态翻译，未收到 worker 的产出/进度细目——做到哪一步以原团队上下文为准，绝不编造。',
    ].join('\n')

    const remaining = needs
      ? [
          `还差：人对 worker 的问题给出决策/回答，使其脱离 ${v.status} 状态。`,
          q !== '' ? `待人回答：${q}` : 'worker 未附具体问题——需人先到原团队上下文确认卡死点。',
        ].join('\n')
      : [
          '还差：无需人立即介入——worker 状态为 ready（就绪）。',
          '如人主动要接手，请先到官方团队面板确认该 worker 的最新状态，再决定是否使用本卡。',
        ].join('\n')

    const stopped = needs
      ? [
          `卡在 ${v.status} 状态（快照 ${v.updatedAt}）。`,
          q !== '' ? `卡住点（worker 自述）：${q}` : '卡住点未随状态提供。',
          '最安全的第一步：先只读核对 refs 列出的文件与官方团队面板当前状态，再回答上面的问题；未在核实前不改动代码。',
        ].join('\n')
      : `未卡住：worker 状态 ready（快照 ${v.updatedAt}）。本卡仅为状态快照，不触发任何接管动作。`

    const warnings = [
      statusLine,
      needs
        ? '该状态属于需人介入集合——但本桥未验证卡死点真实性，仅为 worker 自报快照（HISTORY_REPORTED）。'
        : '状态非 Attention 且非需人集合（ready）——如实标注，不伪造「需要人」的紧急感。',
      `快照时间 ${v.updatedAt}：信息可能已过时，动手前以原团队上下文为准。`,
      '本卡由翻译层生成，不含任务运行时/派发/slot 管理；回答请走 humanAnswerToPayload 载荷，不直接改团队状态。',
    ].join('\n')

    return {
      ok: true,
      draft: {
        sections: { goal, files, done, remaining, stopped, warnings },
        team: {
          teamId: v.teamId, workerId: v.workerId, role: v.role, status: v.status,
          updatedAt: v.updatedAt, needsHuman: needs,
        },
      },
    }
  } catch (e) {
    return { ok: false, error: `团队 worker 状态转卡失败（fail-open）：${errMsg(e)}` }
  }
}

/**
 * 人的回答 → 回灌载荷（supersedes=cardId；answer 消毒截断；fail-open）。
 *
 * cardId 必须是协议 SAFE_ID 形态（`ho-<段>-<4位小写字母数字>`），与 core 的
 * assertSafeId 同口径——否则接力链无法挂接，直接拒绝。空的/消毒后无内容的回答同样拒绝。
 */
export function humanAnswerToPayload(answer: unknown, cardId: unknown): HumanAnswerResult {
  try {
    const id = typeof cardId === 'string' ? cardId.trim() : ''
    if (!CARD_ID_RE.test(id)) {
      return { ok: false, error: `人的回答回灌失败：cardId 非法（须为 ho-<段>-<4位小写字母数字> 形态）：${sanitizeTeamText(id, 64)}` }
    }
    const clipped = clip(answer, TEAM_ANSWER_MAX)
    if (clipped.text === '') {
      return { ok: false, error: '人的回答回灌失败：answer 为空或消毒后无有效内容' }
    }
    return {
      ok: true,
      payload: { cardId: id, supersedes: id, answer: clipped.text, answerTruncated: clipped.truncated },
    }
  } catch (e) {
    return { ok: false, error: `人的回答回灌失败（fail-open）：${errMsg(e)}` }
  }
}

/**
 * 团队状态聚合：按 teamId 分组，只暴露需人项（Attention/blocked/failed），
 * ready 折叠为计数；个别坏状态跳过并计数（fail-open，不遮蔽整面团队面板）。
 * 输入非数组返回 ok:false。
 */
export function mergeTeamStates(states: unknown): TeamMergeResult {
  try {
    if (!Array.isArray(states)) {
      return { ok: false, error: '团队状态聚合失败：states 必须是数组' }
    }
    const byTeam = new Map<string, { actionable: ValidatedWorker[]; readyCount: number; byStatus: Record<TeamWorkerStatus, number> }>()
    const allActionable: ValidatedWorker[] = []
    let readyCount = 0
    let skipped = 0

    for (const raw of states) {
      const v = validateWorker(raw)
      if (v === null) { skipped += 1; continue }
      let group = byTeam.get(v.teamId)
      if (group === undefined) {
        group = { actionable: [], readyCount: 0, byStatus: { ready: 0, blocked: 0, failed: 0, Attention: 0 } }
        byTeam.set(v.teamId, group)
      }
      group.byStatus[v.status] += 1
      if (needsHumanStatus(v.status)) {
        group.actionable.push(v)
        allActionable.push(v)
      } else {
        group.readyCount += 1
        readyCount += 1
      }
    }

    const teams: MergedTeamGroup[] = Array.from(byTeam.entries(), ([teamId, g]) => ({
      teamId,
      actionable: g.actionable.slice().sort(compareUrgency).map(toPublic),
      readyCount: g.readyCount,
      byStatus: g.byStatus,
    }))

    return {
      ok: true,
      teams,
      actionable: allActionable.slice().sort(compareUrgency).map(toPublic),
      readyCount,
      skipped,
    }
  } catch (e) {
    return { ok: false, error: `团队状态聚合失败（fail-open）：${errMsg(e)}` }
  }
}

/**
 * 布尔判定 + 最紧急项：紧急度 Attention > failed > blocked；同级按快照时间更早者优先。
 * 输入非数组返回 ok:false；个别坏状态跳过计数，不影响其余 worker 的判定。
 */
export function needsHumanAttention(states: unknown): NeedsHumanResult {
  try {
    if (!Array.isArray(states)) {
      return { ok: false, error: '需人判定失败：states 必须是数组' }
    }
    let urgent: ValidatedWorker | null = null
    let urgentSourceIndex = -1
    let actionableCount = 0
    let readyCount = 0
    let skipped = 0

    for (let i = 0; i < states.length; i += 1) {
      const v = validateWorker(states[i])
      if (v === null) { skipped += 1; continue }
      if (needsHumanStatus(v.status)) {
        actionableCount += 1
        if (urgent === null || compareUrgency(v, urgent) < 0) {
          urgent = v
          urgentSourceIndex = i
        }
      } else {
        readyCount += 1
      }
    }

    return {
      ok: true,
      needed: actionableCount > 0,
      urgent: urgent === null ? null : toPublic(urgent),
      urgentSourceIndex,
      actionableCount,
      readyCount,
      skipped,
    }
  } catch (e) {
    return { ok: false, error: `需人判定失败（fail-open）：${errMsg(e)}` }
  }
}
