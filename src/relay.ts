/**
 * 额度接力（PLAN-VIRAL-A-RELAY · 🅰️「AI 断气了，换个模型接着跑」）契约与文案纯函数模块。
 *
 * 只做「数据契约 + 确定性文案 + 分档判定 + 只读一致性检查」，不碰 I/O：
 * - **零新依赖 / 自包含**：不 import browser-view.ts / providers.ts / tools.ts，也不引任何
 *   npm 包；pickupCommand 的语义（CLI 一行 vs 输入框句子）在本模块内等价重写，
 *   输出逐字可复现，调用方无需为文案耦合浏览器视图；
 * - **只加 extras 字段**：接力元数据只挂 `extras.relay`，六段卡面语义零变化；老卡无该
 *   字段时 `parseRelayMeta` / `conformanceRelay` 一律放行（缺字段 = 合法），不破坏存量；
 * - **fail-open**：所有导出入口包 try/catch，只返回 `{ ok:true, ... } | { ok:false, error }`，
 *   绝不 throw 到调用方；畸形输入 / 恶意 Proxy 一律给可解释的 error；
 * - **纯函数**：不读盘、不写盘、不取当前时刻、不掷随机。需要「现在」与 id 时由调用方
 *   注入 `now` / `idgen`（注入失败不影响元数据本身）；未注入 `at` 即拒收，绝不 `new Date()`
 *   兜底——生产端填时刻，是方案 §4.1 的硬纪律；
 * - **T8 红线**：本模块不写任何外部会话存储，也不 spawn CLI；W3 只是「待补」判定文案，
 *   真正的写回由 CAPTURE 阶段调用方注入目标后另行编排；
 * - **闭集**：schema 精确值、reason 三值、writeback 四档、target 闭集、六段段名闭集；
 * - **消毒**：ANSI CSI/OSC 剥离、C0/C1 控制字符剥离、路径穿越中和（`..` / 路径分隔符）、
 *   空白折叠与超长截断；句子消毒保留 `~/.handoff/pending/<id>.md` 的取卡语义；
 * - **文案 zh/en 双口径**：同一函数两语言固定话术，确定性拼接，无运行时语言探测。
 *
 * @module dsh-takeover/relay
 */

// --------------------------------------------------------------------------- 闭集与上限

/** 接力元数据 schema 精确值（闭集校验，不接受近似/版本模糊匹配） */
export const RELAY_SCHEMA = 'handoff.relay.v1' as const

/** extras 中接力字段的唯一键名（生产端 / 解析端 / conformance 共用单一出处） */
export const RELAY_EXTRA_KEY = 'relay' as const

/** 接力成因闭集：额度耗尽 / 上下文炸窗 / 主动换模型 */
export const RELAY_REASONS = ['quota', 'context', 'manual'] as const
export type RelayReason = (typeof RELAY_REASONS)[number]

/**
 * 写回四档闭集（对齐方案 §3.2 的 W1-W4）：
 * W1=DSH 宿主自接续（已通）；W2=CLI 一行文案（手动复制）；
 * W3=CLI 自动 spawn（待补，失败降级 W2）；W4=输入框引导（明标非自动）。
 */
export const WRITEBACK_TIERS = ['W1', 'W2', 'W3', 'W4'] as const
export type WritebackTier = (typeof WRITEBACK_TIERS)[number]

/**
 * 接力目标闭集（本地自持，不 import providers.ts）：any 不指定；dsh 宿主自接续；
 * 四家 CLI 一行形态；其余为输入框引导型。闭集外目标由 classifyWriteback 降级 W4，
 * 由 makeRelayMeta 拒收（生产端必须先归一化）。
 */
export const RELAY_TARGETS = [
  'any', 'dsh', 'claude', 'codex', 'opencode', 'grok',
  'zcode', 'pi', 'workbuddy', 'cursor', 'gemini', 'kimi',
] as const
export type RelayTarget = (typeof RELAY_TARGETS)[number]

/** 有 CLI 一行形态的目标（与 browser-view.ts pickupCommand 的四家 switch 分支一致） */
export const CLI_RELAY_TARGETS = ['claude', 'codex', 'opencode', 'grok'] as const
export type CliRelayTarget = (typeof CLI_RELAY_TARGETS)[number]

/** 六段卡段名闭集（与 handoff-schema.ts SECTION_KEYS 逐字一致，本地自持） */
export const RELAY_SECTION_KEYS = ['goal', 'files', 'done', 'remaining', 'stopped', 'warnings'] as const
export type RelaySectionKey = (typeof RELAY_SECTION_KEYS)[number]

/** 字段上限（chars）：single source of truth，conformance 与消毒共用 */
export const RELAY_LIMITS = {
  schema: 64,
  harness: 64,
  sessionId: 160,
  machine: 128,
  target: 64,
  targetHint: 2000,
  at: 64,
} as const

export type Lang = 'zh' | 'en'

// --------------------------------------------------------------------------- 结构类型

export interface RelayFrom {
  harness: string
  sessionId: string
  machine: string
}

/** to.sessionId 可选：DSH 自接续建新会话时由调用方注入；`any` 目标不需要 */
export interface RelayTo {
  target: RelayTarget
  sessionId?: string
}

/** 规范化后的 relay 元数据（所有字段已消毒 / 闭集校验 / 默认值填齐） */
export interface RelayMeta {
  schema: typeof RELAY_SCHEMA
  from: RelayFrom
  to: RelayTo
  reason: RelayReason
  rescue: boolean
  targetHint: string
  at: string
  writeback: WritebackTier
}

/** 生产端输入：字段允许任意形态，内部防御式归一；now/idgen 仅注入用，不进元数据 */
export interface RelayMetaInput {
  schema?: unknown
  from?: unknown
  to?: unknown
  reason?: unknown
  rescue?: unknown
  targetHint?: unknown
  at?: unknown
  writeback?: unknown
  /** 推断默认 writeback 时是否把 CLI 视为可用（仅 W2/W3 分档用） */
  cliAvailable?: unknown
  /** 注入时钟：at 缺席时用其 toISOString()，保持确定性 */
  now?: () => Date
  /** 注入 id 生成器：仅生成结果里的回执 id，不写任何外部存储 */
  idgen?: () => string
}

export type MakeRelayMetaResult =
  | { ok: true; meta: RelayMeta; receiptId?: string }
  | { ok: false; error: string }

export type ParseRelayMetaResult =
  | { ok: true; meta: RelayMeta | undefined }
  | { ok: false; error: string }

export type BuildRelayInstructionResult =
  | { ok: true; text: string; tier: WritebackTier; auto: boolean }
  | { ok: false; error: string }

export interface WritebackClass {
  ok: true
  tier: WritebackTier
  target: string
  /** 是否自动写回：只有 W3 为 true，且明确标注「待补」 */
  auto: boolean
  /** 是否产出 CLI 一行命令形态 */
  cliOneLine: boolean
  labelZh: string
  labelEn: string
  noteZh: string
  noteEn: string
}

export type ClassifyWritebackResult = WritebackClass | { ok: false; error: string }

export type RelayCardSectionsResult =
  | { ok: true; sections: Record<string, unknown>; extras: Record<string, unknown>; hint: string }
  | { ok: false; error: string }

export type ConformanceRelayResult =
  | { ok: true; present: boolean; legal: boolean; errors: string[] }
  | { ok: false; error: string }

// --------------------------------------------------------------------------- 消毒（本地自持，零依赖）

const ANSI_CSI = /\u001B\[[0-9;:?]*[ -/]*[@-~]/g
const ANSI_OSC = /\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
/** C0 + C1 控制字符（\n \r \t 也剥——本模块所有字段均为单行标量 / 单句） */
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g
/** ISO8601 时刻串（Z 或 ±HH:MM / ±HHMM 偏移均可） */
const ISO_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/

function stripAnsi(s: string): string {
  return s.replace(ANSI_CSI, '').replace(ANSI_OSC, '')
}

function errMessage(err: unknown): string {
  try {
    return err instanceof Error ? err.message : String(err)
  } catch {
    return '未知异常'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 闭集判定（不抛：非字符串一律 false） */
function inSet<T extends string>(set: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (set as readonly string[]).includes(value)
}

/**
 * 标量消毒（harness / sessionId / machine / target）：ANSI+控制字符剥离、空白折叠、
 * 路径穿越中和（`..` 折叠、路径分隔符改 `_`、掐前导点）、超长截断。
 */
function sanitizeRelayId(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return stripAnsi(raw)
    .replace(CTRL, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.\.+/g, '.')
    .replace(/[\\/]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, max)
}

/**
 * 单句消毒（targetHint）：ANSI+控制字符剥离、空白折叠、只中和 `..` 穿越；
 * 保留 `~/.handoff/pending/<id>.md` 的取卡路径语义（不能把 `/` 改成 `_`）。
 */
function sanitizeRelaySentence(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return stripAnsi(raw)
    .replace(CTRL, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.\.+/g, '_')
    .slice(0, max)
}

/** 时刻归一：缺席时用注入时钟；两者都没有或形态非法一律空串（conformance/make 共用） */
function normalizeAt(raw: unknown, now?: () => Date): string {
  let s = sanitizeRelayId(raw, RELAY_LIMITS.at)
  if (s === '' && typeof now === 'function') {
    try {
      const d = now()
      if (d instanceof Date && !Number.isNaN(d.getTime())) s = d.toISOString()
    } catch {
      return ''
    }
  }
  return ISO_AT.test(s) ? s : ''
}

// --------------------------------------------------------------------------- W1-W4 判定

const WRITEBACK_TEXTS: Record<WritebackTier, {
  labelZh: string
  labelEn: string
  noteZh: string
  noteEn: string
}> = {
  W1: {
    labelZh: 'W1 · DSH 自接续（已通）',
    labelEn: 'W1 · DSH in-session continuation (ready)',
    noteZh: 'DSH 宿主经 inbox 取件建新会话，已通；写回目标由调用方在 CAPTURE 阶段注入。',
    noteEn: 'The DSH host opens a new session via inbox pickup (ready); the writeback target is injected by the caller during CAPTURE.',
  },
  W2: {
    labelZh: 'W2 · CLI 一行文案（手动复制）',
    labelEn: 'W2 · CLI one-liner (manual copy)',
    noteZh: '已能生成 <cli> "读卡接手" 一行命令，由用户手动复制执行；非自动注入。',
    noteEn: 'A <cli> "read-card-and-continue" one-liner is generated for the user to copy and run; not automatic.',
  },
  W3: {
    labelZh: 'W3 · CLI 自动 spawn（待补）',
    labelEn: 'W3 · CLI automatic spawn (pending)',
    noteZh: '自动启动 CLI 新会话的能力待补；失败一律降级为 W2 复制一行，绝不写外部会话文件。',
    noteEn: 'Automatic CLI spawn is not implemented yet; on failure degrade to W2 (copy one line). Never write external session files.',
  },
  W4: {
    labelZh: 'W4 · 输入框引导（非自动）',
    labelEn: 'W4 · input-box guidance (not automatic)',
    noteZh: '只提供可复制句子，由用户在目标输入框粘贴；不做 OS 级自动聚焦/粘贴。',
    noteEn: 'Only a copyable sentence is offered for the user to paste into the target input box; no OS-level auto-focus/paste.',
  },
}

/**
 * 写回分档（纯判定，不执行写回）：
 * - target=dsh → W1（已通）；
 * - 四家 CLI 目标 + cliAvailable=true → W3（自动 spawn 待补，诚实降级 W2）；
 * - 四家 CLI 目标 + 无 CLI → W2（一行文案，手动复制）；
 * - 其余 / any / 闭集外目标 → W4（输入框引导，明标非自动）。
 * 闭集外目标不抛、不拒，降级 W4（fail-open）；fail-open 返回 `{ok:false,error}`。
 */
export function classifyWriteback(
  target: unknown,
  cliAvailable: unknown = false,
): ClassifyWritebackResult {
  try {
    const t = sanitizeRelayId(target, RELAY_LIMITS.target)
    const tier: WritebackTier = t === 'dsh'
      ? 'W1'
      : inSet(CLI_RELAY_TARGETS, t)
        ? (cliAvailable === true ? 'W3' : 'W2')
        : 'W4'
    const text = WRITEBACK_TEXTS[tier] ?? WRITEBACK_TEXTS.W4
    return {
      ok: true,
      tier,
      target: t,
      auto: tier === 'W3',
      cliOneLine: tier === 'W2' || tier === 'W3',
      ...text,
    }
  } catch (err) {
    return { ok: false, error: errMessage(err) }
  }
}

// --------------------------------------------------------------------------- 内部归一

/** 失败信息统一走 error 字段；meta=null 表示失败（不抛） */
function normalizeRelayMeta(input: unknown, now?: () => Date): { meta: RelayMeta | null; error: string } {
  try {
    if (!isRecord(input)) return { meta: null, error: 'relay 元数据必须是对象' }

    const schema = input.schema === undefined ? RELAY_SCHEMA : input.schema
    if (schema !== RELAY_SCHEMA) return { meta: null, error: `schema 必须是精确值 ${RELAY_SCHEMA}` }

    const from = input.from
    if (!isRecord(from)) return { meta: null, error: 'from 必须是对象（harness/sessionId/machine）' }
    const harness = sanitizeRelayId(from.harness, RELAY_LIMITS.harness)
    if (harness === '') return { meta: null, error: 'from.harness 消毒后为空' }
    const sessionId = sanitizeRelayId(from.sessionId, RELAY_LIMITS.sessionId)
    if (sessionId === '') return { meta: null, error: 'from.sessionId 消毒后为空' }
    const machine = sanitizeRelayId(from.machine, RELAY_LIMITS.machine)

    const to = input.to
    if (!isRecord(to)) return { meta: null, error: 'to 必须是对象（target/sessionId?）' }
    const target = sanitizeRelayId(to.target, RELAY_LIMITS.target)
    if (!inSet(RELAY_TARGETS, target)) return { meta: null, error: `to.target 不在闭集：${target || '(空)'}` }
    const toSessionId = to.sessionId === undefined || to.sessionId === null
      ? undefined
      : sanitizeRelayId(to.sessionId, RELAY_LIMITS.sessionId)

    const reason = input.reason === undefined || input.reason === null ? 'manual' : input.reason
    if (!inSet(RELAY_REASONS, reason)) return { meta: null, error: 'reason 不在 quota/context/manual 闭集' }

    let rescue = false
    if (input.rescue !== undefined && input.rescue !== null) {
      if (typeof input.rescue !== 'boolean') return { meta: null, error: 'rescue 必须是 boolean' }
      rescue = input.rescue
    }

    const targetHint = sanitizeRelaySentence(input.targetHint, RELAY_LIMITS.targetHint)
    if (targetHint === '') return { meta: null, error: 'targetHint 消毒后为空' }

    const at = normalizeAt(input.at, now)
    if (at === '') return { meta: null, error: 'at 必须是 ISO 时刻串（或注入 now 时钟）' }

    let writeback: WritebackTier
    if (input.writeback === undefined || input.writeback === null) {
      const inferred = classifyWriteback(target, input.cliAvailable === true)
      writeback = inferred.ok ? inferred.tier : 'W4'
    } else {
      if (!inSet(WRITEBACK_TIERS, input.writeback)) return { meta: null, error: 'writeback 不在 W1-W4 闭集' }
      writeback = input.writeback
    }

    const meta: RelayMeta = {
      schema: RELAY_SCHEMA,
      from: { harness, sessionId, machine },
      to: { target, sessionId: toSessionId },
      reason,
      rescue,
      targetHint,
      at,
      writeback,
    }
    return { meta, error: '' }
  } catch (err) {
    return { meta: null, error: errMessage(err) }
  }
}

// --------------------------------------------------------------------------- ① 生产端规范构造

/** 规范 relay 元数据：消毒 + 闭集校验 + 默认值；不写盘、不取真实时刻、不掷随机。 */
export function makeRelayMeta(input: unknown): MakeRelayMetaResult {
  try {
    const opts = isRecord(input) ? input : {}
    const now = typeof opts.now === 'function' ? (opts.now as () => Date) : undefined
    const normalized = normalizeRelayMeta(input, now)
    if (normalized.meta === null) return { ok: false, error: normalized.error }

    let receiptId: string | undefined
    if (typeof opts.idgen === 'function') {
      try {
        const generated = (opts.idgen as () => unknown)()
        const cleaned = sanitizeRelayId(generated, RELAY_LIMITS.sessionId)
        if (cleaned !== '') receiptId = cleaned
      } catch {
        // 注入 idgen 失败不影响元数据本身：无 receiptId 而已，绝不连累 ok
      }
    }
    return receiptId === undefined
      ? { ok: true, meta: normalized.meta }
      : { ok: true, meta: normalized.meta, receiptId }
  } catch (err) {
    return { ok: false, error: errMessage(err) }
  }
}

// --------------------------------------------------------------------------- ② 读侧防御式提取

/**
 * 从卡的 extras 里防御式提取 relay：老卡无该字段 → `{ok:true, meta:undefined}`（零破坏）；
 * 字段在场但形态非法 → `{ok:false,error}`；extras 本身畸形（含恶意 Proxy getter 抛异常）
 * → `{ok:false,error}`。任何情况下不 throw。
 */
export function parseRelayMeta(extras: unknown): ParseRelayMetaResult {
  try {
    if (!isRecord(extras)) return { ok: true, meta: undefined }
    const relay = extras[RELAY_EXTRA_KEY]
    if (relay === undefined || relay === null) return { ok: true, meta: undefined }
    const normalized = normalizeRelayMeta(relay)
    if (normalized.meta === null) return { ok: false, error: normalized.error }
    return { ok: true, meta: normalized.meta }
  } catch (err) {
    return { ok: false, error: errMessage(err) }
  }
}

// --------------------------------------------------------------------------- ③ 确定性文案

const CAPTURE_NOTE: Record<Lang, string> = {
  zh: '写回目标由调用方在 CAPTURE 阶段注入。',
  en: 'The writeback target is injected by the caller during CAPTURE.',
}
const BOUNDARY_NOTE: Record<Lang, string> = {
  zh: '边界：只救在场会话；不写外部会话存储。',
  en: 'Boundary: only live sessions are rescued; never write external session stores.',
}

/**
 * 接力指令文本（确定性，零依赖）：在 targetHint 上按 writeback 档位套用
 * pickupCommand 等价语义——CLI 档给 `<cli> "<sentence>"` 一行命令；输入框档给原句；
 * DSH 档标注已通；W3 标注「自动 spawn 待补」并提示降级。
 * 固定尾行标明写回目标由调用方在 CAPTURE 阶段注入 + 诚实边界。
 */
export function buildRelayInstruction(meta: unknown, lang: Lang = 'zh'): BuildRelayInstructionResult {
  try {
    const normalized = normalizeRelayMeta(meta)
    if (normalized.meta === null) return { ok: false, error: normalized.error }
    const m = normalized.meta
    const tier = m.writeback
    const cls = classifyWriteback(m.to.target, tier === 'W3')
    const label = cls.ok
      ? (lang === 'en' ? cls.labelEn : cls.labelZh)
      : tier
    const target = m.to.target

    // CLI 档只在四家 CLI 目标上套命令行；其余档 / 其余目标保留原句（不篡改 targetHint）
    let pickup = m.targetHint
    if (tier === 'W2' || tier === 'W3') {
      if (inSet(CLI_RELAY_TARGETS, target)) {
        const prefix = `${target} "`
        if (!pickup.toLowerCase().startsWith(prefix.toLowerCase())) pickup = `${target} "${pickup}"`
      }
    }

    const en = lang === 'en'
    const lines: string[] = []
    lines.push(en
      ? `[Relay] target: ${target} | writeback: ${label} | reason: ${m.reason}`
      : `[接力] 目标：${target}｜写回：${label}｜原因：${m.reason}`)
    lines.push(pickup)
    if (tier === 'W1') {
      lines.push(en
        ? 'DSH host continuation is ready (inbox pickup).'
        : 'DSH 宿主自接续已通（inbox 取件）。')
    } else if (tier === 'W3') {
      lines.push(en
        ? 'Automatic CLI spawn is pending; on failure degrade to W2 (copy the line above).'
        : 'CLI 自动 spawn 待补；失败降级为 W2（复制上面一行）。')
    } else if (tier === 'W4') {
      lines.push(en
        ? 'NOT automatic: paste the sentence above into the target input box yourself.'
        : '非自动写回：请自己在目标输入框粘贴上面这句。')
    } else {
      lines.push(en
        ? 'Copy the line above and run it manually; no automatic injection.'
        : '复制上面一行手动执行；非自动注入。')
    }
    lines.push(CAPTURE_NOTE[lang] ?? CAPTURE_NOTE.zh)
    lines.push(BOUNDARY_NOTE[lang] ?? BOUNDARY_NOTE.zh)

    return { ok: true, text: lines.join('\n'), tier, auto: tier === 'W3' }
  } catch (err) {
    return { ok: false, error: errMessage(err) }
  }
}

// --------------------------------------------------------------------------- ④ 卡面追加（只 extras）

/**
 * 在六段卡基础上追加 relay 提示：六段值逐字保留、不重排、不消毒、不改写；
 * relay 只写进 extras（已有 extras 键全部保留，relay 键被规范化元数据覆盖）。
 * 兼容两种入参：裸六段 record，或 `{ sections, extras }` 卡形对象。
 */
export function relayCardSections(
  meta: unknown,
  sections: unknown,
  lang: Lang = 'zh',
): RelayCardSectionsResult {
  try {
    const normalized = normalizeRelayMeta(meta)
    if (normalized.meta === null) return { ok: false, error: normalized.error }

    const card = isRecord(sections) ? sections : {}
    const base = isRecord(card.sections) ? card.sections : card
    const extrasBase = isRecord(card.extras) ? card.extras : {}

    const out: Record<string, unknown> = {}
    for (const key of RELAY_SECTION_KEYS) {
      if (Object.prototype.hasOwnProperty.call(base, key)) out[key] = base[key]
    }
    const extras: Record<string, unknown> = { ...extrasBase, [RELAY_EXTRA_KEY]: normalized.meta }

    const instruction = buildRelayInstruction(normalized.meta, lang)
    if (!instruction.ok) return { ok: false, error: instruction.error }
    return { ok: true, sections: out, extras, hint: instruction.text }
  } catch (err) {
    return { ok: false, error: errMessage(err) }
  }
}

// --------------------------------------------------------------------------- ⑤ 一致性检查（只查在场字段）

/**
 * conformance：只在 `extras.relay` 在场时检查其合法性；字段缺席（老卡）= 合法且
 * `present:false`，绝不新增违规。返回报告而非布尔，便于逐条给出人读原因。
 * 外层畸形 / getter 抛异常 → `{ok:false,error}`，不 throw。
 */
export function conformanceRelay(extras: unknown): ConformanceRelayResult {
  try {
    if (!isRecord(extras)) return { ok: true, present: false, legal: true, errors: [] }
    const relay = extras[RELAY_EXTRA_KEY]
    if (relay === undefined || relay === null) {
      return { ok: true, present: false, legal: true, errors: [] }
    }
    const errors: string[] = []
    if (!isRecord(relay)) {
      return { ok: true, present: true, legal: false, errors: ['relay 必须是对象'] }
    }

    if (relay.schema !== undefined && relay.schema !== null && relay.schema !== RELAY_SCHEMA) {
      errors.push(`schema 必须是精确值 ${RELAY_SCHEMA}`)
    }
    const from = relay.from
    if (!isRecord(from)) {
      errors.push('from 必须是对象')
    } else {
      if (sanitizeRelayId(from.harness, RELAY_LIMITS.harness) === '') errors.push('from.harness 消毒后为空')
      if (sanitizeRelayId(from.sessionId, RELAY_LIMITS.sessionId) === '') errors.push('from.sessionId 消毒后为空')
    }
    const to = relay.to
    if (!isRecord(to)) {
      errors.push('to 必须是对象')
    } else if (!inSet(RELAY_TARGETS, sanitizeRelayId(to.target, RELAY_LIMITS.target))) {
      errors.push('to.target 不在闭集')
    }
    if (relay.reason !== undefined && relay.reason !== null && !inSet(RELAY_REASONS, relay.reason)) {
      errors.push('reason 不在 quota/context/manual 闭集')
    }
    if (relay.rescue !== undefined && relay.rescue !== null && typeof relay.rescue !== 'boolean') {
      errors.push('rescue 必须是 boolean')
    }
    if (sanitizeRelaySentence(relay.targetHint, RELAY_LIMITS.targetHint) === '') {
      errors.push('targetHint 消毒后为空')
    }
    if (relay.at !== undefined && relay.at !== null && normalizeAt(relay.at) === '') {
      errors.push('at 不是合法 ISO 时刻串')
    }
    if (relay.writeback !== undefined && relay.writeback !== null && !inSet(WRITEBACK_TIERS, relay.writeback)) {
      errors.push('writeback 不在 W1-W4 闭集')
    }

    return { ok: true, present: true, legal: errors.length === 0, errors }
  } catch (err) {
    return { ok: false, error: errMessage(err) }
  }
}
