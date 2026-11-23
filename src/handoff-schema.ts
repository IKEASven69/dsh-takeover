/**
 * 开放交接卡协议 v1（Handoff Card Spec v1）数据面地基 —— 0.3 旗舰1。
 *
 * 定位：把现有六段卡升级为「版本化 / 可签名 / 可校验 / 可 diff」的开放结构，
 * 同时为 Claude Code / Codex / DSH 三套格式预留字段映射骨架。本模块**只做数据面**：
 * 不落盘、不碰工具闭集（7 名不动）、不新增网络/认证面、不解释任何卡面文本为指令。
 *
 * 硬纪律：
 * - **fail-open**：所有导出函数在入口 isRecord 闸与最外层 try/catch 之间兜底，
 *   任何失败只返回 `{ ok:false, error }`，绝不 throw 中断主流程（对照 receipt.ts）。
 * - **不伪造**：解析遇到老卡 / 缺字段，逐字段降级为空串或空对象并在 notes 如实标注；
 *   未知版本直接 ok:false 并带回原版本标记，绝不悄悄改写成 1.0；时间戳绝不填 new Date()。
 * - **字符串消毒**：控制字符 / ANSI 转义 / 危险 URI 前缀 / 路径穿越片段一律剥离并标注，
 *   超长按上限截断；自由文本保留换行，标量压成单行（见 sanitizeScalar / sanitizeSection）。
 * - **确定性序列化**：canonicalJson 递归按 key 排序、丢弃 undefined、数组保序，
 *   产出的 JSON 可直接喂 sha256；字段插入顺序不影响结果。
 * - **适配器是桩**：fromClaudeCode / fromCodex / fromDsh / toDsh 只做结构性字段映射，
 *   返回值一律 `verified:false` + notes「未实机验证」；没有实机样本就不冒充完整适配。
 *
 * 集成面（本模块不改任何现有文件；主代理负责接线）：
 * ```
 * const parsed = parseHandoffCard(raw)
 * if (parsed.ok) {
 *   const conformance = validateHandoffCard(parsed.card)
 *   const canonical = serializeHandoffCard(parsed.card, { omitSignature: true })
 * }
 * ```
 *
 * @module dsh-takeover/handoff-schema
 */

// --------------------------------------------------------------------------- 常量 / 闭集

/** 协议规范版本；老卡降级时用字符串 'legacy' 标记，不冒充 1.0 */
export const HANDOFF_CARD_VERSION = '1.0'
export type HandoffCardVersion = typeof HANDOFF_CARD_VERSION

/** harness 来源闭集（conformance 检查项；未知来源应显式写 'unknown'） */
export const HARNESS_KINDS = ['claude-code', 'codex', 'dsh', 'opencode', 'unknown'] as const
export type HarnessKind = (typeof HARNESS_KINDS)[number]

/** 锚点种类闭集（跨 harness 无法归类时用 'other'） */
export const ANCHOR_KINDS = ['file', 'commit', 'event', 'message', 'other'] as const
export type AnchorKind = (typeof ANCHOR_KINDS)[number]

/** 签名算法闭集（0.3 数据面只登记算法与值，不做验签） */
export const SIGNATURE_ALGORITHMS = ['sha256'] as const
export type SignatureAlgorithm = (typeof SIGNATURE_ALGORITHMS)[number]

/** 六段卡段名（顺序固定，diff / 序列化 / 适配器共用） */
export const SECTION_KEYS = ['goal', 'files', 'done', 'remaining', 'stopped', 'warnings'] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

/** 各字段长度 / 数量上限（conformance 与消毒共用单一出处） */
export const HANDOFF_LIMITS = {
  id: 128,
  createdAt: 64,
  harness: 64,
  sessionId: 160,
  machine: 128,
  section: 4000,
  anchorKind: 32,
  anchorRef: 512,
  anchorNote: 300,
  anchors: 50,
  signatureValue: 256,
  signatureAlgorithm: 32,
  structured: 8000,
  structuredString: 2000,
  structuredKey: 64,
  structuredEntries: 100,
  structuredDepth: 6,
} as const

// --------------------------------------------------------------------------- 数据结构（结构型，不强依赖其他模块）

/** 六段卡面（与 @agent-handoff/core 的 CardSections 同形，本地定义避免新依赖） */
export interface HandoffSectionsV1 {
  goal: string
  files: string
  done: string
  remaining: string
  stopped: string
  warnings: string
}

export interface HandoffSourceV1 {
  /** 闭集见 HARNESS_KINDS；字符串类型便于老卡/未知来源诚实承载，由 conformance 判闭集 */
  harness: string
  sessionId: string
  machine: string
}

export interface HandoffAnchorV1 {
  /** 闭集见 ANCHOR_KINDS */
  kind: string
  ref: string
  note?: string
}

export interface HandoffSignatureV1 {
  /** 闭集见 SIGNATURE_ALGORITHMS */
  algorithm: string
  value: string
  signedAt?: string
}

/** 开放交接卡 v1。version 规范值为 '1.0'；老卡降级时为 'legacy'（见 parseHandoffCard）。 */
export interface HandoffCardV1 {
  version: string
  id: string
  createdAt: string
  source: HandoffSourceV1
  sections: HandoffSectionsV1
  anchors?: HandoffAnchorV1[]
  payload?: Record<string, unknown>
  extras: Record<string, unknown>
  signature?: HandoffSignatureV1
}

/** conformance 违规条目（path 用点号/方括号定位到字段） */
export interface HandoffViolation {
  path: string
  rule: 'required' | 'type' | 'maxLength' | 'closedSet' | 'format' | 'traversal' | 'limit'
  message: string
}

/** 字段级差异条目（供旗舰4记忆漂移审计；对象/数组以规范化 JSON 字符串给出） */
export interface HandoffDiffEntry {
  path: string
  area: 'identity' | 'source' | 'sections' | 'anchors' | 'payload' | 'extras' | 'signature'
  kind: 'added' | 'removed' | 'changed'
  before: unknown
  after: unknown
}

// --------------------------------------------------------------------------- 返回值契约

export interface HandoffParseOk {
  ok: true
  card: HandoffCardV1
  /** 识别到的原始版本标记：'1.0' | 'v1' | '1' | 'legacy' 等 */
  version: string
  legacy: boolean
  /** 降级 / 消毒 / 截断的逐项说明（诚实标注，不伪造内容） */
  notes: string[]
}
export type HandoffParseResult = HandoffParseOk | { ok: false; error: string }

export interface HandoffValidationOk {
  ok: true
  valid: boolean
  violations: HandoffViolation[]
  checked: number
}
export type HandoffValidationResult = HandoffValidationOk | { ok: false; error: string }

export interface HandoffSerializeOk {
  ok: true
  /** 规范化 JSON（递归 key 排序，可直接 sha256） */
  json: string
  bytes: number
  warnings: string[]
}
export type HandoffSerializeResult = HandoffSerializeOk | { ok: false; error: string }

export interface HandoffDiffOk {
  ok: true
  changes: HandoffDiffEntry[]
  changedPaths: string[]
}
export type HandoffDiffResult = HandoffDiffOk | { ok: false; error: string }

export type HandoffAdapterName = 'claude-code' | 'codex' | 'dsh'

export interface HandoffAdapterOk extends HandoffParseOk {
  adapter: HandoffAdapterName
  /** 恒为 false：桩只做字段映射，未实机验证 */
  verified: false
}
export type HandoffAdapterResult = HandoffAdapterOk | { ok: false; error: string }

/** DSH 原生卡结构桩（六段 + extras；title/to 等由主代理接线时按需补） */
export interface DshNativeCardStub {
  goal: string
  files: string
  done: string
  remaining: string
  stopped: string
  warnings: string
  extras: Record<string, unknown>
}

export interface ToDshOk {
  ok: true
  card: DshNativeCardStub
  verified: false
  notes: string[]
}
export type ToDshResult = ToDshOk | { ok: false; error: string }

// --------------------------------------------------------------------------- 消毒 / 规范化（内部）

const ANSI_PATTERN = /\u001B\[[0-9;:?]*[ -/]*[@-~]|\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
const CTRL_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/g
const ANSI_TEST = /\u001B\[|\u001B\]/
const CTRL_TEST = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/
const TRAVERSAL_PATTERN = /(?:^|[\\/])\.\.(?=[\\/]|$)|%2e%2e/gi
const TRAVERSAL_TEST = /(?:^|[\\/])\.\.(?=[\\/]|$)|%2e%2e/i
const URI_INJECTION_PATTERN = /(?:javascript|vbscript|data)\s*:/gi
const URI_INJECTION_TEST = /(?:javascript|vbscript|data)\s*:/i
const NOTE_MAX = 24

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function addNote(notes: string[], message: string): void {
  if (notes.length < NOTE_MAX) {
    notes.push(message)
    return
  }
  if (notes.length === NOTE_MAX) notes.push(`降级说明超过 ${NOTE_MAX} 条，其余省略`)
}

function safeLabel(value: unknown): string {
  try {
    if (typeof value === 'string') return value
    const json = JSON.stringify(value)
    return json === undefined ? String(value) : json
  } catch {
    return String(value)
  }
}

/** 标量消毒：换行压空格 + 剥 ANSI/控制字符/危险 URI/路径穿越 + 截断 */
function sanitizeScalar(raw: unknown, max: number, notes: string[], label: string): string {
  if (typeof raw !== 'string') {
    addNote(notes, `字段 ${label} 缺失或非字符串，已按空串降级（未伪造）`)
    return ''
  }
  const hadAnsi = ANSI_TEST.test(raw)
  const hadCtrl = CTRL_TEST.test(raw)
  const hadUri = URI_INJECTION_TEST.test(raw)
  const hadTraversal = TRAVERSAL_TEST.test(raw)
  let out = raw
    .replace(/\r\n?|\n/g, ' ')
    .replace(ANSI_PATTERN, '')
    .replace(CTRL_PATTERN, '')
    .replace(URI_INJECTION_PATTERN, '')
    .replace(TRAVERSAL_PATTERN, '')
    .trim()
  if (hadAnsi || hadCtrl || hadUri) addNote(notes, `字段 ${label} 含控制字符/ANSI/危险 URI，已剥离（注入防护）`)
  if (hadTraversal) addNote(notes, `字段 ${label} 含路径穿越片段，已剥离（未伪造）`)
  if (out.length > max) {
    out = out.slice(0, max)
    addNote(notes, `字段 ${label} 超过 ${max} 字符，已截断`)
  }
  return out
}

/** 自由文本消毒：保留换行，剥 ANSI/控制字符 + 截断 */
function sanitizeSection(raw: unknown, max: number, notes: string[], label: string): string {
  if (typeof raw !== 'string') {
    addNote(notes, `字段 ${label} 缺失或非字符串，已按空串降级（未伪造）`)
    return ''
  }
  const hadAnsi = ANSI_TEST.test(raw)
  const hadCtrl = CTRL_TEST.test(raw)
  let out = raw.replace(/\r\n?/g, '\n').replace(ANSI_PATTERN, '').replace(CTRL_PATTERN, '')
  if (hadAnsi || hadCtrl) addNote(notes, `字段 ${label} 含控制字符/ANSI，已剥离（注入防护）`)
  if (out.length > max) {
    out = out.slice(0, max)
    addNote(notes, `字段 ${label} 超过 ${max} 字符，已截断`)
  }
  return out
}

/** payload / extras 的有界递归消毒（深度与条目数双封顶，防巨包与原型污染面） */
function sanitizeUnknown(
  value: unknown,
  notes: string[],
  label: string,
  depth = 0,
  budget: { n: number } = { n: 0 },
): unknown {
  if (depth > HANDOFF_LIMITS.structuredDepth || budget.n > HANDOFF_LIMITS.structuredEntries * 5) {
    addNote(notes, `${label} 结构过深/过大，已截断`)
    return null
  }
  budget.n += 1
  if (typeof value === 'string') return sanitizeScalar(value, HANDOFF_LIMITS.structuredString, notes, label)
  if (value === null || typeof value === 'boolean') return value
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      addNote(notes, `${label} 含非有限数值，已置空`)
      return null
    }
    return value
  }
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) {
    if (value.length > HANDOFF_LIMITS.structuredEntries) addNote(notes, `${label} 数组超过 ${HANDOFF_LIMITS.structuredEntries} 项，已截断`)
    return value.slice(0, HANDOFF_LIMITS.structuredEntries).map((item, i) => sanitizeUnknown(item, notes, `${label}[${i}]`, depth + 1, budget))
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {}
    const entries = Object.entries(value).slice(0, HANDOFF_LIMITS.structuredEntries)
    if (Object.keys(value).length > entries.length) addNote(notes, `${label} 对象键超过 ${HANDOFF_LIMITS.structuredEntries} 个，已截断`)
    for (const [key, item] of entries) {
      const cleanKey = sanitizeScalar(key, HANDOFF_LIMITS.structuredKey, notes, `${label} 键`) || '_'
      out[cleanKey] = sanitizeUnknown(item, notes, `${label}.${cleanKey}`, depth + 1, budget)
    }
    return out
  }
  addNote(notes, `${label} 含不可序列化值（${typeof value}），已置空`)
  return null
}

/** 规范化 JSON：递归 key 排序 + 丢 undefined + 数组保序；循环引用/不支持类型直接抛（由导出函数兜成 ok:false） */
function canonicalJson(value: unknown, seen: WeakSet<object> = new WeakSet()): string {
  if (value === null) return 'null'
  const type = typeof value
  if (type === 'string') return JSON.stringify(value)
  if (type === 'boolean') return value ? 'true' : 'false'
  if (type === 'number') return Number.isFinite(value as number) ? JSON.stringify(value) : 'null'
  if (type === 'undefined') return 'null'
  if (value instanceof Date) return JSON.stringify(value.toISOString())
  if (type === 'object') {
    const obj = value as object
    if (seen.has(obj)) throw new Error('规范化 JSON 遇到循环引用')
    seen.add(obj)
    try {
      if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item, seen)).join(',')}]`
      const record = value as Record<string, unknown>
      const keys = Object.keys(record).filter((key) => record[key] !== undefined).sort()
      return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key], seen)}`).join(',')}}`
    } finally {
      seen.delete(obj)
    }
  }
  throw new Error(`规范化 JSON 不支持类型 ${type}`)
}

/** 精确取路径上的值（区分缺失与 undefined：两者在 diff 里都当「不存在」） */
function getPath(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.')
  let cur: unknown = obj
  for (const part of parts) {
    if (!isRecord(cur)) return undefined
    cur = cur[part]
  }
  return cur
}

function firstString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    let cur: unknown = obj
    for (const part of key.split('.')) {
      if (!isRecord(cur)) {
        cur = undefined
        break
      }
      cur = cur[part]
    }
    if (typeof cur === 'string' && cur.trim() !== '') return cur
    if (typeof cur === 'number' && Number.isFinite(cur)) return String(cur)
  }
  return ''
}

// --------------------------------------------------------------------------- 解析（版本识别 + 老卡降级）

const V1_LABELS = new Set(['1', '1.0', 'v1'])

/**
 * 解析任意 unknown 为 v1 结构。老卡/缺字段逐项降级并写 notes；未知版本 ok:false。
 * 任何失败 ok:false，不抛（fail-open）。
 */
export function parseHandoffCard(raw: unknown): HandoffParseResult {
  const notes: string[] = []
  try {
    if (!isRecord(raw)) return { ok: false, error: '开放交接卡解析失败：输入不是对象（未伪造卡面）' }

    // 版本识别：缺/空 = 老卡降级；已知别名归一为 1.0；其余一律拒绝并带回原标记
    let version = HANDOFF_CARD_VERSION
    let detected = '1.0'
    let legacy = false
    const rawVersion = raw.version
    if (rawVersion === undefined || rawVersion === null || rawVersion === '') {
      legacy = true
      version = 'legacy'
      detected = 'legacy'
      addNote(notes, '老卡无 version 字段：按 v1 结构承载，version 标记为 legacy（未伪造 1.0）')
    } else {
      const numeric = typeof rawVersion === 'number' && Number.isInteger(rawVersion) ? String(rawVersion) : ''
      const label = typeof rawVersion === 'string' ? rawVersion.trim().toLowerCase() : numeric
      if (!V1_LABELS.has(label)) {
        return { ok: false, error: `开放交接卡解析失败：未知版本 ${safeLabel(rawVersion)}（不降级、不伪造为 ${HANDOFF_CARD_VERSION}）` }
      }
      detected = label
      if (label !== HANDOFF_CARD_VERSION) addNote(notes, `版本标记 ${safeLabel(rawVersion)} 非规范 ${HANDOFF_CARD_VERSION}，已按 ${HANDOFF_CARD_VERSION} 归一`)
    }

    const sourceRaw: Record<string, unknown> = isRecord(raw.source) ? raw.source : {}
    if (!isRecord(raw.source)) addNote(notes, '字段 source 缺失或非对象，三字段按空串降级（未伪造）')

    let createdAt: string
    if (raw.createdAt instanceof Date) {
      createdAt = raw.createdAt.toISOString()
      addNote(notes, '字段 createdAt 为 Date 实例，已转 ISO 字符串')
    } else {
      createdAt = sanitizeScalar(raw.createdAt, HANDOFF_LIMITS.createdAt, notes, 'createdAt')
    }

    // 六段：优先 sections 对象；老卡平铺在顶层时按顶层读取并标注
    const flatSections = SECTION_KEYS.some((key) => typeof raw[key] === 'string')
    const sectionRaw: Record<string, unknown> = isRecord(raw.sections) ? raw.sections : flatSections ? raw : {}
    if (!isRecord(raw.sections)) addNote(notes, '字段 sections 缺失或非对象，按顶层六段/空串降级（未伪造）')
    const sections = {} as HandoffSectionsV1
    for (const key of SECTION_KEYS) {
      sections[key] = sanitizeSection(sectionRaw[key], HANDOFF_LIMITS.section, notes, `sections.${key}`)
    }

    // anchors：条目逐个消毒；非数组直接忽略（不伪造）
    let anchors: HandoffAnchorV1[] | undefined
    if (raw.anchors !== undefined) {
      if (Array.isArray(raw.anchors)) {
        const list = raw.anchors
        if (list.length > HANDOFF_LIMITS.anchors) addNote(notes, `anchors 超过 ${HANDOFF_LIMITS.anchors} 条，已截断`)
        anchors = list.slice(0, HANDOFF_LIMITS.anchors).map((item, i) => {
          if (!isRecord(item)) {
            addNote(notes, `anchors[${i}] 非对象，已按空锚点降级（未伪造）`)
            return { kind: 'other', ref: '' }
          }
          const anchor: HandoffAnchorV1 = {
            kind: sanitizeScalar(item.kind, HANDOFF_LIMITS.anchorKind, notes, `anchors[${i}].kind`),
            ref: sanitizeScalar(item.ref ?? item.path, HANDOFF_LIMITS.anchorRef, notes, `anchors[${i}].ref`),
          }
          if (item.note !== undefined || item.notes !== undefined) {
            anchor.note = sanitizeScalar(item.note ?? item.notes, HANDOFF_LIMITS.anchorNote, notes, `anchors[${i}].note`)
          }
          return anchor
        })
      } else {
        addNote(notes, '字段 anchors 非数组，已忽略（未伪造）')
      }
    }

    let payload: Record<string, unknown> | undefined
    if (isRecord(raw.payload)) payload = sanitizeUnknown(raw.payload, notes, 'payload') as Record<string, unknown>
    else if (raw.payload !== undefined) addNote(notes, '字段 payload 非对象，已忽略（未伪造）')

    const extrasRaw: Record<string, unknown> = isRecord(raw.extras) ? raw.extras : {}
    if (!isRecord(raw.extras)) addNote(notes, '字段 extras 缺失或非对象，已按空对象降级（未伪造内容）')
    const extras = sanitizeUnknown(extrasRaw, notes, 'extras') as Record<string, unknown>

    let signature: HandoffSignatureV1 | undefined
    if (isRecord(raw.signature)) {
      signature = {
        algorithm: sanitizeScalar(raw.signature.algorithm, HANDOFF_LIMITS.signatureAlgorithm, notes, 'signature.algorithm'),
        value: sanitizeScalar(raw.signature.value, HANDOFF_LIMITS.signatureValue, notes, 'signature.value'),
      }
      if (raw.signature.signedAt !== undefined || raw.signature.signed_at !== undefined) {
        signature.signedAt = sanitizeScalar(raw.signature.signedAt ?? raw.signature.signed_at, HANDOFF_LIMITS.createdAt, notes, 'signature.signedAt')
      }
    } else if (raw.signature !== undefined) {
      addNote(notes, '字段 signature 非对象，已忽略（未伪造）')
    }

    const card: HandoffCardV1 = {
      version,
      id: sanitizeScalar(raw.id ?? raw.cardId, HANDOFF_LIMITS.id, notes, 'id'),
      createdAt,
      source: {
        harness: sanitizeScalar(sourceRaw.harness ?? sourceRaw.harness_name, HANDOFF_LIMITS.harness, notes, 'source.harness'),
        sessionId: sanitizeScalar(sourceRaw.sessionId ?? sourceRaw.session_id, HANDOFF_LIMITS.sessionId, notes, 'source.sessionId'),
        machine: sanitizeScalar(sourceRaw.machine ?? sourceRaw.hostname, HANDOFF_LIMITS.machine, notes, 'source.machine'),
      },
      sections,
      ...(anchors !== undefined ? { anchors } : {}),
      ...(payload !== undefined ? { payload } : {}),
      extras,
      ...(signature !== undefined ? { signature } : {}),
    }
    return { ok: true, card, version: detected, legacy, notes }
  } catch (e) {
    return { ok: false, error: `开放交接卡解析失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

// --------------------------------------------------------------------------- conformance 校验

const ISO8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/

/** conformance 检查：必填 / 类型 / 长度上限 / 闭集 / 格式 / 路径穿越。不修改输入。 */
export function validateHandoffCard(card: HandoffCardV1): HandoffValidationResult {
  const violations: HandoffViolation[] = []
  let checked = 0
  const flag = (path: string, rule: HandoffViolation['rule'], message: string): void => {
    violations.push({ path, rule, message })
  }
  const checkString = (
    path: string,
    value: unknown,
    max: number,
    required: boolean,
    nonEmpty: boolean,
  ): void => {
    checked += 1
    if (value === undefined || value === null) {
      if (required) flag(path, 'required', '必填字段缺失')
      return
    }
    if (typeof value !== 'string') {
      flag(path, 'type', '必须是字符串')
      return
    }
    if (nonEmpty && value.trim() === '') flag(path, 'required', '不得为空串')
    if (value.length > max) flag(path, 'maxLength', `超过 ${max} 字符上限（当前 ${value.length}）`)
  }
  const checkTraversal = (path: string, value: unknown): void => {
    checked += 1
    if (typeof value === 'string' && TRAVERSAL_TEST.test(value)) flag(path, 'traversal', '含路径穿越片段（../ 或 ..\\ 或 %2e%2e）')
  }
  const checkClosedSet = (path: string, value: unknown, set: readonly string[]): void => {
    checked += 1
    if (typeof value !== 'string' || !set.includes(value)) flag(path, 'closedSet', `必须是闭集值之一：${set.join(' | ')}`)
  }

  try {
    if (!isRecord(card)) return { ok: false, error: 'conformance 检查失败：输入不是对象' }

    checkString('version', card.version, 32, true, true)
    checkClosedSet('version', card.version, [HANDOFF_CARD_VERSION])
    checkString('id', card.id, HANDOFF_LIMITS.id, true, true)
    checked += 1
    if (typeof card.id === 'string' && card.id !== '' && !SAFE_ID.test(card.id)) flag('id', 'format', 'id 仅允许字母数字与 . _ : -，且首字符为字母数字')
    checkTraversal('id', card.id)

    checkString('createdAt', card.createdAt, HANDOFF_LIMITS.createdAt, true, true)
    checked += 1
    if (typeof card.createdAt === 'string' && card.createdAt !== '') {
      if (!ISO8601.test(card.createdAt) || !Number.isFinite(Date.parse(card.createdAt))) {
        flag('createdAt', 'format', '必须是 ISO8601 时间戳（如 2026-11-24T00:00:00.000Z）')
      }
    }

    checked += 1
    if (!isRecord(card.source)) flag('source', 'required', '必填对象缺失')
    else {
      checkString('source.harness', card.source.harness, HANDOFF_LIMITS.harness, true, true)
      checkClosedSet('source.harness', card.source.harness, HARNESS_KINDS)
      checkString('source.sessionId', card.source.sessionId, HANDOFF_LIMITS.sessionId, true, false)
      checkTraversal('source.sessionId', card.source.sessionId)
      checkString('source.machine', card.source.machine, HANDOFF_LIMITS.machine, true, false)
      checkTraversal('source.machine', card.source.machine)
    }

    checked += 1
    if (!isRecord(card.sections)) flag('sections', 'required', '必填对象缺失')
    else {
      for (const key of SECTION_KEYS) checkString(`sections.${key}`, card.sections[key], HANDOFF_LIMITS.section, true, false)
    }

    checked += 1
    if (!isRecord(card.extras)) flag('extras', 'required', '必填对象缺失（可为空对象）')
    else {
      checked += 1
      try {
        const n = canonicalJson(card.extras).length
        if (n > HANDOFF_LIMITS.structured) flag('extras', 'limit', `规范化后超过 ${HANDOFF_LIMITS.structured} 字节（当前 ${n}）`)
      } catch (e) {
        flag('extras', 'type', `不可规范化：${e instanceof Error ? e.message : String(e)}`)
      }
    }

    if (card.anchors !== undefined) {
      checked += 1
      if (!Array.isArray(card.anchors)) flag('anchors', 'type', '必须是数组')
      else {
        if (card.anchors.length > HANDOFF_LIMITS.anchors) flag('anchors', 'limit', `超过 ${HANDOFF_LIMITS.anchors} 条上限`)
        card.anchors.slice(0, HANDOFF_LIMITS.anchors).forEach((anchor, i) => {
          checked += 1
          if (!isRecord(anchor)) {
            flag(`anchors[${i}]`, 'type', '必须是对象')
            return
          }
          checkString(`anchors[${i}].kind`, anchor.kind, HANDOFF_LIMITS.anchorKind, true, true)
          checkClosedSet(`anchors[${i}].kind`, anchor.kind, ANCHOR_KINDS)
          checkString(`anchors[${i}].ref`, anchor.ref, HANDOFF_LIMITS.anchorRef, true, true)
          checkTraversal(`anchors[${i}].ref`, anchor.ref)
          if (anchor.note !== undefined) checkString(`anchors[${i}].note`, anchor.note, HANDOFF_LIMITS.anchorNote, true, false)
        })
      }
    }

    if (card.payload !== undefined) {
      checked += 1
      if (!isRecord(card.payload)) flag('payload', 'type', '必须是对象')
      else {
        checked += 1
        try {
          const n = canonicalJson(card.payload).length
          if (n > HANDOFF_LIMITS.structured) flag('payload', 'limit', `规范化后超过 ${HANDOFF_LIMITS.structured} 字节（当前 ${n}）`)
        } catch (e) {
          flag('payload', 'type', `不可规范化：${e instanceof Error ? e.message : String(e)}`)
        }
      }
    }

    if (card.signature !== undefined) {
      checked += 1
      if (!isRecord(card.signature)) flag('signature', 'type', '必须是对象')
      else {
        checkString('signature.algorithm', card.signature.algorithm, HANDOFF_LIMITS.signatureAlgorithm, true, true)
        checkClosedSet('signature.algorithm', card.signature.algorithm, SIGNATURE_ALGORITHMS)
        checkString('signature.value', card.signature.value, HANDOFF_LIMITS.signatureValue, true, true)
        checked += 1
        if (typeof card.signature.value === 'string' && card.signature.value !== '' && !/^[0-9a-fA-F]{64}$/.test(card.signature.value)) {
          flag('signature.value', 'format', 'sha256 签名值必须是 64 位十六进制字符串')
        }
        if (card.signature.signedAt !== undefined) {
          checkString('signature.signedAt', card.signature.signedAt, HANDOFF_LIMITS.createdAt, true, true)
          checked += 1
          if (typeof card.signature.signedAt === 'string' && card.signature.signedAt !== '' && !ISO8601.test(card.signature.signedAt)) {
            flag('signature.signedAt', 'format', '必须是 ISO8601 时间戳')
          }
        }
      }
    }

    return { ok: true, valid: violations.length === 0, violations, checked }
  } catch (e) {
    return { ok: false, error: `conformance 检查失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

// --------------------------------------------------------------------------- 确定性序列化

/**
 * 规范化序列化：字段顺序稳定（递归 key 排序），供 sha256 校验。
 * 签名场景下先传 `{ omitSignature: true }` 序列化无签名卡再算哈希，避免自引用。
 */
export function serializeHandoffCard(
  card: HandoffCardV1,
  opts?: { omitSignature?: boolean },
): HandoffSerializeResult {
  const warnings: string[] = []
  try {
    if (!isRecord(card)) return { ok: false, error: '序列化失败：输入不是对象' }
    const source: Record<string, unknown> = isRecord(card.source) ? card.source : {}
    const sections: Record<string, unknown> = isRecord(card.sections) ? card.sections : {}
    const ordered: Record<string, unknown> = {
      version: card.version,
      id: card.id,
      createdAt: card.createdAt,
      source: {
        harness: source.harness,
        sessionId: source.sessionId,
        machine: source.machine,
      },
      sections: {
        goal: sections.goal,
        files: sections.files,
        done: sections.done,
        remaining: sections.remaining,
        stopped: sections.stopped,
        warnings: sections.warnings,
      },
      ...(card.anchors !== undefined ? { anchors: card.anchors } : {}),
      ...(card.payload !== undefined ? { payload: card.payload } : {}),
      extras: isRecord(card.extras) ? card.extras : {},
      ...(!opts?.omitSignature && card.signature !== undefined ? { signature: card.signature } : {}),
    }
    const json = canonicalJson(ordered)
    if (opts?.omitSignature && card.signature !== undefined) warnings.push('已按 omitSignature 剔除签名字段后再序列化')
    return { ok: true, json, bytes: Buffer.byteLength(json, 'utf8'), warnings }
  } catch (e) {
    return { ok: false, error: `序列化失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

// --------------------------------------------------------------------------- 字段级差异（旗舰4 记忆漂移审计地基）

const DIFF_FIELDS: Array<{ path: string; area: HandoffDiffEntry['area'] }> = [
  { path: 'version', area: 'identity' },
  { path: 'id', area: 'identity' },
  { path: 'createdAt', area: 'identity' },
  { path: 'source.harness', area: 'source' },
  { path: 'source.sessionId', area: 'source' },
  { path: 'source.machine', area: 'source' },
  ...SECTION_KEYS.map((key) => ({ path: `sections.${key}`, area: 'sections' as const })),
  { path: 'anchors', area: 'anchors' },
  { path: 'payload', area: 'payload' },
  { path: 'extras', area: 'extras' },
  { path: 'signature', area: 'signature' },
]

/** 字段级 diff；对象/数组用规范化 JSON 比较与回显，缺失=undefined。ok:false 不抛。 */
export function diffHandoffCards(a: HandoffCardV1, b: HandoffCardV1): HandoffDiffResult {
  try {
    if (!isRecord(a) || !isRecord(b)) return { ok: false, error: '字段级 diff 失败：两侧都必须是对象' }
    const changes: HandoffDiffEntry[] = []
    for (const { path, area } of DIFF_FIELDS) {
      const rawBefore = getPath(a, path)
      const rawAfter = getPath(b, path)
      // 对象/数组按规范化 JSON 比较（key 顺序不影响判定）
      const before = rawBefore !== null && typeof rawBefore === 'object' ? canonicalJson(rawBefore) : rawBefore
      const after = rawAfter !== null && typeof rawAfter === 'object' ? canonicalJson(rawAfter) : rawAfter
      if (before === after) continue
      changes.push({
        path,
        area,
        kind: before === undefined || before === null ? 'added' : after === undefined || after === null ? 'removed' : 'changed',
        before,
        after,
      })
    }
    return { ok: true, changes, changedPaths: changes.map((c) => c.path) }
  } catch (e) {
    return { ok: false, error: `字段级 diff 失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

// --------------------------------------------------------------------------- 格式适配骨架（未实机验证）

interface AdapterMapping {
  id: string[]
  sessionId: string[]
  machine: string[]
  createdAt: string[]
  sections: Record<SectionKey, string[]>
}

const CLAUDE_CODE_MAP: AdapterMapping = {
  id: ['id', 'cardId'],
  sessionId: ['session_id', 'sessionId', 'session.id'],
  machine: ['machine', 'hostname', 'host'],
  createdAt: ['createdAt', 'created_at', 'timestamp'],
  sections: {
    goal: ['goal', 'summary', 'objective', 'task'],
    files: ['files', 'filesModified', 'files_modified'],
    done: ['done', 'outcome', 'result', 'completed'],
    remaining: ['remaining', 'nextSteps', 'next_steps', 'todo'],
    stopped: ['stopped', 'blocker', 'blocked', 'stoppedAt'],
    warnings: ['warnings', 'risks', 'warningsList'],
  },
}

const CODEX_MAP: AdapterMapping = {
  id: ['id', 'threadId'],
  sessionId: ['session_id', 'sessionId', 'thread.id', 'rollout_id'],
  machine: ['machine', 'hostname', 'host'],
  createdAt: ['createdAt', 'created_at', 'timestamp'],
  sections: {
    goal: ['goal', 'task', 'prompt', 'objective'],
    files: ['files', 'changedFiles', 'changed_files'],
    done: ['done', 'result', 'finalAnswer', 'completed'],
    remaining: ['remaining', 'nextSteps', 'next_steps'],
    stopped: ['stopped', 'blocker', 'blocked', 'interrupted'],
    warnings: ['warnings', 'errors', 'risks'],
  },
}

const DSH_MAP: AdapterMapping = {
  // extras.handoffCard.* 是 toDsh 的寄存位（v1 全量字段随卡旅行），回读时优先兜底
  id: ['id', 'cardId', 'extras.handoffCard.id'],
  sessionId: ['sessionId', 'session_id', 'session', 'extras.handoffCard.source.sessionId'],
  machine: ['machine', 'hostname', 'host', 'extras.handoffCard.source.machine'],
  createdAt: ['createdAt', 'created_at', 'at', 'extras.handoffCard.createdAt'],
  sections: {
    goal: ['goal', 'title', 'objective'],
    files: ['files'],
    done: ['done'],
    remaining: ['remaining'],
    stopped: ['stopped'],
    warnings: ['warnings'],
  },
}

/** 结构性字段映射：只映射字段，不猜内容、不补时间戳；随后复用 parse 的消毒与降级纪律。 */
function mapForeign(raw: unknown, harness: string, map: AdapterMapping): HandoffParseResult {
  if (!isRecord(raw)) return { ok: false, error: `格式适配失败：输入不是对象（harness=${harness}）` }
  const sectionSource = isRecord(raw.sections) ? raw.sections : raw
  const sections = {} as HandoffSectionsV1
  for (const key of SECTION_KEYS) sections[key] = firstString(sectionSource, map.sections[key])
  return parseHandoffCard({
    version: HANDOFF_CARD_VERSION,
    id: firstString(raw, map.id),
    createdAt: firstString(raw, map.createdAt),
    source: {
      harness,
      sessionId: firstString(raw, map.sessionId),
      machine: firstString(raw, map.machine),
    },
    sections,
    ...(isRecord(raw.extras) ? { extras: raw.extras } : {}),
  })
}

function adapterResult(parsed: HandoffParseResult, adapter: HandoffAdapterName): HandoffAdapterResult {
  if (!parsed.ok) return parsed
  return {
    ...parsed,
    adapter,
    verified: false,
    notes: [`适配器桩（${adapter}）：字段映射未实机验证，真实格式以实机样本为准`, ...parsed.notes],
  }
}

/** Claude Code → v1（桩：未实机验证；仅字段映射） */
export function fromClaudeCode(raw: unknown): HandoffAdapterResult {
  try {
    return adapterResult(mapForeign(raw, 'claude-code', CLAUDE_CODE_MAP), 'claude-code')
  } catch (e) {
    return { ok: false, error: `Claude Code 适配失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

/** Codex → v1（桩：未实机验证；仅字段映射） */
export function fromCodex(raw: unknown): HandoffAdapterResult {
  try {
    return adapterResult(mapForeign(raw, 'codex', CODEX_MAP), 'codex')
  } catch (e) {
    return { ok: false, error: `Codex 适配失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

/** DSH 原生六段卡 → v1（桩：未实机验证；仅字段映射） */
export function fromDsh(raw: unknown): HandoffAdapterResult {
  try {
    return adapterResult(mapForeign(raw, 'dsh', DSH_MAP), 'dsh')
  } catch (e) {
    return { ok: false, error: `DSH 适配失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}

/** v1 → DSH 原生六段卡（桩：未实机验证；v1 全量字段寄存 extras.handoffCard） */
export function toDsh(card: HandoffCardV1): ToDshResult {
  const notes = ['适配器桩（toDsh）：映射未实机验证；v1 全量字段寄存 extras.handoffCard']
  try {
    if (!isRecord(card)) return { ok: false, error: 'toDsh 失败：输入不是对象' }
    const sections: Record<string, unknown> = isRecord(card.sections) ? card.sections : {}
    const native: DshNativeCardStub = {
      goal: sanitizeSection(sections.goal, HANDOFF_LIMITS.section, notes, 'goal'),
      files: sanitizeSection(sections.files, HANDOFF_LIMITS.section, notes, 'files'),
      done: sanitizeSection(sections.done, HANDOFF_LIMITS.section, notes, 'done'),
      remaining: sanitizeSection(sections.remaining, HANDOFF_LIMITS.section, notes, 'remaining'),
      stopped: sanitizeSection(sections.stopped, HANDOFF_LIMITS.section, notes, 'stopped'),
      warnings: sanitizeSection(sections.warnings, HANDOFF_LIMITS.section, notes, 'warnings'),
      extras: {
        ...(isRecord(card.extras) ? (sanitizeUnknown(card.extras, notes, 'extras') as Record<string, unknown>) : {}),
        handoffCard: {
          version: card.version,
          id: card.id,
          createdAt: card.createdAt,
          source: isRecord(card.source) ? card.source : { harness: 'unknown', sessionId: '', machine: '' },
          ...(card.anchors !== undefined ? { anchors: card.anchors } : {}),
          ...(card.payload !== undefined ? { payload: card.payload } : {}),
          ...(card.signature !== undefined ? { signature: card.signature } : {}),
        },
      },
    }
    return { ok: true, card: native, verified: false, notes }
  } catch (e) {
    return { ok: false, error: `toDsh 失败（fail-open）：${e instanceof Error ? e.message : String(e)}` }
  }
}
