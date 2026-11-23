/**
 * 择时经济学（0.3 P0，数据面升级）：把 contexthealth 的「占用率预警」
 * 升级为「继续背 vs 现在交接」的可执行决策依据。
 *
 * 定位（与 src/contexthealth.ts 的关系）：
 * - contexthealth 已实现事件计数代理（最后请求 usage ÷ 广告 contextWindow +
 *   max-tokens / replace 兜底触发器）。本模块**不重复**那套探针、不新增工具名、
 *   不读会话对象——只在它给出的数值面上做「经济学分档」这一层包装/升级；
 * - 竞品已验证机制落地：session-watcher 的 EOQ 账单模型 → 省/持平/费保守分档；
 *   session-matrix 的压缩次数分级 → 0 次不推 / 1-2 次推 / ≥3 次升级。
 *
 * 一等约束（PLAN-0.3 §四 P0 + context #240 前车之鉴）：
 * 1. **不做精确账单数字**：只出分档与理由，一律不写「预计 / 约 / 耗时 / token 金额」
 *    等暗示精算的措辞；数值只透传原始观测量（压缩次数、CJK 字符数、交接线序号、
 *    CJK 保守系数 3-4 倍），不派生任何货币/时间/token 估算值。
 * 2. **缺数据一律 unknown**：三路入参任一缺失/口径非法即降级，按保守口径处理，
 *    绝不编数、不拿部分数据硬判完整结论。
 * 3. **fail-open**：纯函数、零依赖、全程 typeof 防御 + 顶层 try/catch，绝不 throw；
 *    成功返回 `{ ok: true, ... }`，失败返回 `{ ok: false, error }`。
 *
 * 口径与阈值：本模块的 PRESSURE_RATIO / SATURATION_RATIO 与 contexthealth 的
 * WARN_RATIO / CRITICAL_RATIO 取值对齐，但本模块只把它们用于「分档」，不重算比率
 * 画像、不接管预警动作（lifeboat / deposit 仍归 contexthealth 与集成面）。
 *
 * @module dsh-takeover/timing-economics
 */

/** 统一返回契约：成功带 ok:true 与数据；失败带 ok:false 与 error（绝不 throw） */
export type TimingResult<T> = ({ ok: true } & T) | { ok: false; error: string }

/** 压缩次数分级：0 次不推 / 1-2 次推 / ≥3 次升级；unknown=次数不可用 */
export type CompressionGrade = 'none' | 'recommend' | 'escalate' | 'unknown'

/** 现在交接相对继续背的成本档：省（更省）/ 持平 / 费（更费）/ 无法判定 */
export type CarryRestartTier = 'save' | 'even' | 'cost' | 'unknown'

/** 交接线判定：late=交接线已晚 / ok=未越线 / unknown=两线缺失 */
export type CrossLineStatus = 'late' | 'ok' | 'unknown'

/** 给人看的颜色档：critical（建议现在交接）/ warn（保守预警）/ ok（继续背） */
export type DecisionColor = 'ok' | 'warn' | 'critical'

export type ClassifyCompressionResult = TimingResult<{
  /** 原始压缩次数；不可用为 null（不编 0） */
  count: number | null
  grade: CompressionGrade
  reason: string
  suggestion: string
}>

export type CarryVsRestartResult = TimingResult<{
  tier: CarryRestartTier
  /** 档位文案：省 / 持平 / 费 / 无法判定 */
  label: string
  reason: string
  suggestion: string
  compressionGrade: CompressionGrade
}>

export type CjkBudgetResult = TimingResult<{
  /** CJK 保守系数显示文案（含口径声明） */
  text: string
  lowerFactor: number
  upperFactor: number
  basisAvailable: boolean
  hasCharCount: boolean
}>

export type CrossLineWarningResult = TimingResult<{
  status: CrossLineStatus
  warn: boolean
  message: string
  nativeCompactLine: number | null
  handoffLine: number | null
}>

export type DecisionBasisInput = {
  /** 最后请求 usage（token 计数，原始观测量） */
  usage?: number | null
  /** 广告的 contextWindow（原始观测量，须为正数） */
  contextWindow?: number | null
  /** 压缩次数（原始观测量，须为非负整数） */
  compressionCount?: number | null
  /** 原文 CJK 字符数（原始计数，不换算成 token） */
  cjkChars?: number | null
  /** 宿主原生压缩触发线（序号，越大越晚） */
  nativeCompactLine?: number | null
  /** 我方交接触发线（序号，越大越晚） */
  handoffLine?: number | null
  /** 上游依据文本（如 contexthealth 的 basis）；含非合规措辞会被剔除 */
  basis?: string | null
  /** 上游触发器清单（如 max-tokens / replace）；含非合规措辞的条目会被剔除 */
  triggers?: readonly string[] | null
}

export type DecisionBasisResult = TimingResult<{
  color: DecisionColor
  /** 一句话 basis：含触发器与依据，并以（color）标注颜色档 */
  basis: string
  /** 各路信号的中文短语（人读） */
  signals: string[]
  recommendHandoff: boolean
}>

/** 文案禁词（context #240 前车之鉴）：命中即剔除该段来源文本，不进人读文案 */
export const ESTIMATION_WORDS: readonly string[] = [
  '预计',
  '估算',
  '约',
  '耗时',
  'token 金额',
  'token金额',
  '美元',
  '￥',
  '$',
]

/** CJK 公开实测口径：中文会话 token 常被低估 3-4 倍（仅作显示系数，不换算） */
export const CJK_LOWER_FACTOR = 3
export const CJK_UPPER_FACTOR = 4

/** 分档阈值：与 contexthealth 的 WARN_RATIO / CRITICAL_RATIO 对齐 */
export const PRESSURE_RATIO = 0.7
export const SATURATION_RATIO = 0.85

const GRADE_LABEL: Record<CompressionGrade, string> = {
  none: '0 次不推',
  recommend: '1-2 次推',
  escalate: '≥3 次升级',
  unknown: '压缩次数不可用',
}

const TIER_LABEL: Record<CarryRestartTier, string> = {
  save: '省',
  even: '持平',
  cost: '费',
  unknown: '无法判定',
}

// --------------------------------------------------------------------------- 基础闸（防御，与 contexthealth 同口径）

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

function isNonNegNum(v: unknown): v is number {
  return isFiniteNum(v) && v >= 0
}

function isCount(v: unknown): v is number {
  return isNonNegNum(v) && Number.isInteger(v)
}

/** 属性访问本身可能抛（getter 抛错是合法形态），与「值不可用」同路降级 */
function readKey(obj: Record<string, unknown>, key: string): unknown {
  try {
    return obj[key]
  } catch {
    return undefined
  }
}

function countOrNull(v: unknown): number | null {
  return isCount(v) ? v : null
}

function nonNegOrNull(v: unknown): number | null {
  return isNonNegNum(v) ? v : null
}

function usageOrNull(v: unknown): number | null {
  return isNonNegNum(v) ? v : null
}

function windowOrNull(v: unknown): number | null {
  return isFiniteNum(v) && v > 0 ? v : null
}

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

/** 禁词判定：供调用方复用做输出侧回归（测试也用同一口径） */
export function hasEstimationWord(text: string): boolean {
  return ESTIMATION_WORDS.some((word) => text.includes(word))
}

/** 来源文本净化：单行化 + 禁词命中即整段剔除；净化后为空即视为不可用 */
function safeNote(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const oneLine = raw.replace(/\s+/g, ' ').trim()
  return oneLine && !hasEstimationWord(oneLine) ? oneLine : ''
}

/** 拼进「；」分隔的一句话时去掉尾句号，避免出现「。。」 */
function clause(s: string): string {
  return s.trim().replace(/[。；]+$/, '')
}

// --------------------------------------------------------------------------- 1. 压缩次数分级

/**
 * 压缩次数分级（session-matrix 已验证机制）：
 * 0 次不推 / 1-2 次推 / ≥3 次升级。次数缺失或口径非法 → unknown（不编 0）。
 * 任何路径都不 throw。
 */
export function classifyCompression(count?: number | null): ClassifyCompressionResult {
  try {
    if (!isCount(count)) {
      return {
        ok: true,
        count: null,
        grade: 'unknown',
        reason: '压缩次数不可用（缺失或口径非法），不做分级，按保守口径处理。',
        suggestion: '按保守口径先落卡，再决定是否继续背。',
      }
    }
    if (count === 0) {
      return {
        ok: true,
        count,
        grade: 'none',
        reason: '压缩 0 次，历史保持连续单段，没有反复重组的迹象。',
        suggestion: '不推交接，让会话继续背。',
      }
    }
    if (count <= 2) {
      return {
        ok: true,
        count,
        grade: 'recommend',
        reason: `压缩 ${count} 次，历史已被重新组织，交接窗口已经出现。`,
        suggestion: '建议先落卡寄存，再决定是否现在交接。',
      }
    }
    return {
      ok: true,
      count,
      grade: 'escalate',
      reason: `压缩 ${count} 次，历史被反复重组，交接优先级上调。`,
      suggestion: '建议现在交接，不再继续背。',
    }
  } catch {
    return fail('压缩分级内部异常（fail-open 降级），不做分级')
  }
}

// --------------------------------------------------------------------------- 2. 继续背 vs 现在交接（保守分档）

/**
 * 继续背 vs 现在交接的保守分档（session-watcher EOQ 账单模型的保守落地）。
 *
 * tier 语义固定为「现在交接（restart）相对继续背（carry）」：
 * - save：现在交接更省 → 建议交接；
 * - even：两者各有代价，保守判持平；
 * - cost：现在交接更费 → 建议继续背；
 * - unknown：入参任一缺失/口径非法 → 不编数。
 *
 * 分档规则（只判档，不派生账单数字）：
 * - ≥3 次压缩 → save（反复重组已发生，继续背会再压缩）；
 * - 1-2 次压缩 → even；
 * - 0 次压缩 → 占用达高位（>= SATURATION_RATIO）判 save；
 *   余量充足（< PRESSURE_RATIO）判 cost；中间段判 even。
 */
export function estimateCarryVsRestart(
  usage?: number | null,
  contextWindow?: number | null,
  compressionCount?: number | null,
): CarryVsRestartResult {
  try {
    const u = usageOrNull(usage)
    const w = windowOrNull(contextWindow)
    const c = countOrNull(compressionCount)
    const classified = classifyCompression(c ?? undefined)
    const grade: CompressionGrade = classified.ok ? classified.grade : 'unknown'

    if (u === null || w === null || c === null || grade === 'unknown') {
      return {
        ok: true,
        tier: 'unknown',
        label: TIER_LABEL.unknown,
        reason: 'usage、contextWindow、压缩次数三者任一缺失或口径非法，无法分档，不编账单数字。',
        suggestion: '按保守口径先落卡，再决定是否继续背。',
        compressionGrade: grade,
      }
    }

    const ratio = u / w
    let tier: CarryRestartTier
    if (grade === 'escalate') tier = 'save'
    else if (grade === 'recommend') tier = 'even'
    else if (ratio >= SATURATION_RATIO) tier = 'save'
    else if (ratio < PRESSURE_RATIO) tier = 'cost'
    else tier = 'even'

    let reason: string
    if (tier === 'save') {
      reason =
        grade === 'escalate'
          ? '压缩已达升级档，历史被反复重组；继续背会再压缩，现在交接更省。'
          : '占用已处高位，继续背将逼近上限；现在交接更省。'
    } else if (tier === 'even') {
      reason =
        grade === 'none'
          ? '压缩 0 次且占用未达高位，继续背与现在交接各有代价，保守判持平。'
          : '压缩已进入推进档，继续背与现在交接各有代价，保守判持平。'
    } else {
      reason = '占用余量充足且压缩 0 次，继续背更省；现在交接要重建上下文，判更费。'
    }

    const suggestion =
      tier === 'save'
        ? '建议现在交接并先落卡。'
        : tier === 'even'
          ? '建议先落卡寄存，保持可交接态。'
          : '建议继续背，暂不推交接。'

    return { ok: true, tier, label: TIER_LABEL[tier], reason, suggestion, compressionGrade: grade }
  } catch {
    return fail('占用分档内部异常（fail-open 降级），不做分档，不编账单数字')
  }
}

// --------------------------------------------------------------------------- 3. CJK 保守系数显示

/**
 * CJK 保守系数显示文案（中文会话 token 常被低估 3-4 倍的公开实测口径）。
 * 明示口径、不宣称精确值；只展示原始 CJK 字符数与保守系数，不换算 token 数。
 * basis 缺失 → 文案如实写「来源口径不可用」；basis 含禁词 → 整段剔除。
 */
export function cjkBudget(basis?: string | null, cjkChars?: number | null): CjkBudgetResult {
  try {
    const rawBasis = typeof basis === 'string' ? basis.trim() : ''
    const basisAvailable = rawBasis.length > 0
    const chars = countOrNull(cjkChars)
    const parts: string[] = []

    if (basisAvailable) {
      const safe = safeNote(rawBasis)
      parts.push(safe ? `来源口径：${safe}` : '来源口径含非合规措辞，未纳入')
    } else {
      parts.push('来源口径不可用，仅给通用保守提示')
    }
    if (chars !== null) parts.push(`原文 CJK 字符数 ${chars}（原始计数，未换算成 token）`)
    parts.push(
      `中文会话 token 常被低估 ${CJK_LOWER_FACTOR}-${CJK_UPPER_FACTOR} 倍（公开实测口径）；` +
        '按保守系数显示，非精确值，实际占用以宿主上报为准',
    )

    return {
      ok: true,
      text: `CJK 预算口径：${parts.join('；')}。`,
      lowerFactor: CJK_LOWER_FACTOR,
      upperFactor: CJK_UPPER_FACTOR,
      basisAvailable,
      hasCharCount: chars !== null,
    }
  } catch {
    return fail('CJK 口径文案内部异常（fail-open 降级），不显示系数')
  }
}

// --------------------------------------------------------------------------- 4. 交接线判定

/**
 * 交接线判定：handoffLine > nativeCompactLine 即「交接线已晚」——
 * 我方交接提示排在宿主原生压缩之后，原生压缩会先发生，交接窗口被吞掉。
 * 两线任一缺失/口径非法 → unknown，不做判定、不编数。
 */
export function crossLineWarning(
  nativeCompactLine?: number | null,
  handoffLine?: number | null,
): CrossLineWarningResult {
  try {
    const native = nonNegOrNull(nativeCompactLine)
    const handoff = nonNegOrNull(handoffLine)
    if (native === null || handoff === null) {
      return {
        ok: true,
        status: 'unknown',
        warn: false,
        message: '交接线判定不可用：原生压缩线或交接触发线缺失/口径非法，不做判定。',
        nativeCompactLine: native,
        handoffLine: handoff,
      }
    }
    if (handoff > native) {
      return {
        ok: true,
        status: 'late',
        warn: true,
        message:
          `交接线已晚：交接触发线（${handoff}）在原生压缩线（${native}）之后，` +
          '原生压缩会先发生；建议把交接触发线提前到压缩线之前。',
        nativeCompactLine: native,
        handoffLine: handoff,
      }
    }
    return {
      ok: true,
      status: 'ok',
      warn: false,
      message: `交接线未越过原生压缩线：交接触发线（${handoff}）不晚于原生压缩线（${native}）。`,
      nativeCompactLine: native,
      handoffLine: handoff,
    }
  } catch {
    return fail('交接线判定内部异常（fail-open 降级），不做判定')
  }
}

// --------------------------------------------------------------------------- 5. 决策依据汇总

/**
 * 汇总四路信号为一句给人看的 basis，并给出颜色档（warn / critical / ok）。
 * 颜色规则（保守，缺数据不降到 ok）：
 * - critical：交接线已晚 / 压缩 ≥3 次升级 / 现在交接更省；
 * - warn：任一核心口径 unknown / 压缩 1-2 次 / 上游触发器命中 / 带 CJK 风险口径；
 * - ok：压缩 0 次 + 现在交接更费或持平 + 交接线未越线 + 无触发器 + 数据齐全。
 * 输入非对象 → `{ ok: false, error }`（失败面），其余缺数据一律 unknown 信号 + warn 色。
 */
export function buildDecisionBasis(input: DecisionBasisInput | null | undefined): DecisionBasisResult {
  try {
    if (!isObj(input)) return fail('决策依据输入为空或非对象，无法汇总信号')

    const usage = usageOrNull(readKey(input, 'usage'))
    const contextWindow = windowOrNull(readKey(input, 'contextWindow'))
    const compressionCount = countOrNull(readKey(input, 'compressionCount'))
    const cjkChars = countOrNull(readKey(input, 'cjkChars'))
    const nativeCompactLine = nonNegOrNull(readKey(input, 'nativeCompactLine'))
    const handoffLine = nonNegOrNull(readKey(input, 'handoffLine'))
    const rawBasis = readKey(input, 'basis')
    const rawTriggers = readKey(input, 'triggers')

    const comp = classifyCompression(compressionCount ?? undefined)
    const carry = estimateCarryVsRestart(usage ?? undefined, contextWindow ?? undefined, compressionCount ?? undefined)
    const cjk = cjkBudget(undefined, cjkChars ?? undefined)
    const cross = crossLineWarning(nativeCompactLine ?? undefined, handoffLine ?? undefined)

    const grade: CompressionGrade = comp.ok ? comp.grade : 'unknown'
    const tier: CarryRestartTier = carry.ok ? carry.tier : 'unknown'
    const crossStatus: CrossLineStatus = cross.ok ? cross.status : 'unknown'
    const compReason = comp.ok ? comp.reason : '压缩分级内部降级，口径不可用'
    const carryReason = carry.ok ? carry.reason : '占用分档内部降级，口径不可用'
    const cjkText = cjk.ok ? cjk.text : 'CJK 口径内部降级，不显示系数'
    const crossMsg = cross.ok ? cross.message : '交接线判定内部降级，不做判定'

    const signals: string[] = [
      `压缩分级 ${GRADE_LABEL[grade]}：${clause(compReason)}`,
      `继续背 vs 现在交接 ${TIER_LABEL[tier]}：${clause(carryReason)}`,
      `交接线 ${crossStatus === 'late' ? '已晚' : crossStatus === 'ok' ? '未越线' : '无法判定'}：${clause(crossMsg)}`,
      `CJK 口径：${clause(cjkText.replace(/^CJK 预算口径：/, ''))}`,
    ]

    const triggers: string[] = []
    if (Array.isArray(rawTriggers)) {
      for (const t of rawTriggers) {
        const safe = safeNote(t)
        if (safe) triggers.push(safe)
      }
      if (triggers.length === 0 && rawTriggers.length > 0) {
        signals.push('触发器：上游触发器含非合规措辞，未纳入')
      }
    }
    if (triggers.length > 0) signals.push(`触发器：${triggers.join('、')}`)

    const src = safeNote(rawBasis)
    signals.push(src ? `依据：${src}` : '依据：上游依据不可用或含非合规措辞，按上述口径判定')

    let color: DecisionColor = 'ok'
    const unknownCore = grade === 'unknown' || tier === 'unknown' || crossStatus === 'unknown'
    if (unknownCore || grade === 'recommend' || triggers.length > 0 || cjkChars !== null) color = 'warn'
    if (crossStatus === 'late' || grade === 'escalate' || tier === 'save') color = 'critical'

    return {
      ok: true,
      color,
      basis: `决策依据（${color}）：${signals.join('；')}。`,
      signals,
      recommendHandoff: color === 'critical',
    }
  } catch {
    return fail('决策依据汇总内部异常（fail-open 降级），不输出结论')
  }
}
