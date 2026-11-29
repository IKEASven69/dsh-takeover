/**
 * 会话磁盘账单（爆款点 B）的**只读数据面**：目录扫描结果 → 归因 → 榜单 → 隔离候选决策。
 *
 * 边界（硬性，违反即事故）：
 * - **不扫盘、不 import fs、不删任何东西、不落盘、不执行 renameSync**。唯一的写动作
 *   （同卷 `renameSync` 改名）只由 `planQuarantine` 以字符串**描述**在计划里（dryRun
 *   恒为 true）；执行 / undo 由调用方在用户逐字确认后接线（AGENTS.md：对外动作须批准，
 *   破坏性操作 fail-safe）。本模块绝不生成 copy-delete / rm 步骤。
 * - **纯函数 + 零新依赖**：仅用 node:crypto 的 sha256；时钟 `nowMs` 全部注入，本模块
 *   不取当前时刻、不掷随机、不读环境；每个入口 typeof 防御 + try/catch，失败一律
 *   `{ ok:false, error }`，绝不 throw；输入结构性类型自包含（不 import foreign.ts）。
 * - **诚实**：字节 / 路径来自调用方扫描输入（用户实测 / IO 扫描），本模块不编造数字；
 *   「示意」标注由文案层做。cwd 缺席、索引无匹配即 UNAVAILABLE，字段缺席 + 说明，不猜。
 * - **安全闭集**：`junction` / `annex` / `unknown` / `active` 永不进隔离候选；跨卷
 *   （EXDEV）不兜底、不做 copy-then-delete；隔离 = 同卷原子改名，原目录原样保留。
 * - **字符串消毒**：路径穿越片段、ANSI/C0/C1 控制字符、超长串一律剥离 / 截断。
 *
 * @module dsh-takeover/disk-bill
 */
import { createHash } from 'node:crypto'

// --------------------------------------------------------------------------- 统一契约与闭集

/** fail-open 返回契约：成功 `{ok:true, ...}`，失败 `{ok:false, error}`，绝不抛 */
export type BillResult<T> = ({ ok: true } & T) | { ok: false; error: string }

/** 目录三态 + 两类特殊标记（闭集；只有 orphan 可进隔离候选） */
export const DIR_KINDS = ['orphan', 'active', 'unknown', 'junction', 'annex'] as const
export type DirKind = (typeof DIR_KINDS)[number]

const DIR_KIND_SET: ReadonlySet<string> = new Set<string>(DIR_KINDS)

/** 证据四态：bytes/mtime=CURRENT_OBSERVED，会话元数据=HISTORY_REPORTED，
 * 未归因=UNAVAILABLE；MISMATCH 由 IO 层 ledger 核对产出，本纯函数层不生成。 */
export const EVIDENCE_STATES = ['CURRENT_OBSERVED', 'HISTORY_REPORTED', 'MISMATCH', 'UNAVAILABLE'] as const
export type EvidenceState = (typeof EVIDENCE_STATES)[number]

/** 四态标记来源：src/tools.ts COVERAGE_MARKERS（本模块零依赖，只声明同构值） */
export const COVERAGE_MARKERS = {
  CURRENT_OBSERVED: 'CURRENT_OBSERVED',
  HISTORY_REPORTED: 'HISTORY_REPORTED',
  MISMATCH: 'MISMATCH',
  UNAVAILABLE: 'UNAVAILABLE',
} as const

/** 六段闭集（照 src/handoff-schema.ts SECTION_KEYS；本模块零依赖，值同构） */
export const BILL_SECTION_KEYS = ['goal', 'done', 'remaining', 'stopped', 'warnings', 'files'] as const
export type BillSectionKey = (typeof BILL_SECTION_KEYS)[number]

/** 隔离计划 schema 标识（dry 描述，不是执行回执） */
export const QUARANTINE_PLAN_SCHEMA = 'diskbill/quarantine-plan' as const
/** 账单 schema 标识 */
export const BILL_SCHEMA = 'diskbill/v1' as const

// --------------------------------------------------------------------------- 常量与上限

/** 孤儿 TTL 默认值：7 天（ms）；createdAt 早于 nowMs - ttlMs 才算过期 */
export const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000
/** 吃盘榜默认 Top N */
export const BILL_TOP_N = 10
/** 路径记号：扫描器在 lstat 探测后写入路径尾部；本模块只读记号、绝不探测文件系统 */
export const JUNCTION_MARKER = '[junction]'
export const ANNEX_MARKER = '[annex]'
/** 候选前缀（方案 §3.1）：命中且 TTL 过期才可能是孤儿 */
export const ORPHAN_PREFIXES = ['tmp_obj_', 'dsh-workspace-changes-'] as const

const MAX_PATH = 260
const MAX_TEXT = 200
const MAX_ID = 80
const MAX_ENTRIES = 5000
const MAX_INDEX = 5000
const MAX_NOTES = 60
const GI_B = 1024 * 1024 * 1024

// --------------------------------------------------------------------------- 结构性输入类型（零 import）

/** 会话署名：结构等价 src/foreign.ts 的 SessionRef 最小面 + turnView 锚点，本模块零依赖 */
export type SessionSignature = {
  provider?: string
  sessionId: string
  title?: string
  cwd?: string
  turnIndex?: number
  ts?: string
  toolName?: string
  matchedBy: 'cwd' | 'file-path' | 'title-keyword'
  evidence: EvidenceState
}

/** 扫描器产出的目录条目（kind 可由扫描器预标，classifyDir 给出权威判定） */
export type DirEntry = {
  path: string
  bytes: number
  createdAt: number
  kind: DirKind
  sessionRef?: SessionSignature
}

/** classifyDir / attributeSession 的输入：kind / sessionRef 可缺席 */
export type DirEntryInput = Omit<DirEntry, 'kind' | 'sessionRef'> & {
  kind?: DirKind
  sessionRef?: SessionSignature
}

/** 会话索引行：核心三字段 sessionId/cwd/mtime，其余为可选增强证据（缺席不编造） */
export type SessionIndexRow = {
  sessionId: string
  cwd: string
  mtime?: number
  provider?: string
  title?: string
  turnIndex?: number
  ts?: string
  toolName?: string
  files?: readonly string[]
}

export type ClassifyOpts = {
  /** TTL 阈值（ms），缺省 DEFAULT_TTL_MS */
  ttlMs?: number
  /** 额外视为 active 的精确路径（活进程 cwd / HANDOFF_HOME 内；本模块不探测） */
  activePaths?: readonly string[]
  /** 调用方已 lstat 确认为 junction（本模块不探测，只采信标记） */
  forceJunction?: boolean
  /** 调用方已确认为 git-annex（本模块不探测，只采信标记） */
  forceAnnex?: boolean
}

export type ClassifyResult = BillResult<{ kind: DirKind; reason: string; isolatable: boolean }>

export type AttributeResult = BillResult<{
  matched: boolean
  /** 未命中即字段缺席（诚实：不编造会话名 / 轮号） */
  attribution?: SessionSignature
  reason: string
}>

/** 账单行：Top N 榜单的一项 */
export type BillRow = {
  /** 路径 sha256 前 12 位：checksum 只吃 id 不吃本地路径（隐私） */
  id: string
  path: string
  bytes: number
  kind: DirKind
  isOrphan: boolean
  /** 仅 kind=orphan 且非 junction/annex 才为 true */
  isolatable: boolean
  /** 未署名时字段缺席 */
  attribution?: SessionSignature
  /** 行级主证据：署名成功=HISTORY_REPORTED，未署名=UNAVAILABLE（bytes 本身是 CURRENT_OBSERVED） */
  evidence: EvidenceState
  reason: string
}

export type DiskBill = {
  schema: typeof BILL_SCHEMA
  version: 1
  /** 由注入的 nowMs 派生，确定性 */
  generatedAt: string
  nowMs: number
  /** 按 bytes 降序的 Top N */
  rows: BillRow[]
  topN: number
  /** 全量扫描合计（不只 Top N） */
  totalBytes: number
  /** 全量可隔离合计（不只 Top N） */
  recoverableBytes: number
  scannedDirs: number
  attributedDirs: number
  unattributedDirs: number
  /** 缺席 / 降级说明（排序后参与 checksum） */
  missing: string[]
  checksum: string
}

export type QuarantineOpts = {
  /** 隔离根（HANDOFF_HOME/disk-quarantine）；本模块只拼字符串，不创建目录 */
  quarantineRoot?: string
  /** 扫描批次 id，隔离子目录名；消毒后使用 */
  scanId?: string
  /** 调用方已核实的同卷标记；false/unknown → 整批跳过（EXDEV 不兜底） */
  sameVolume?: boolean
  /** 仅影响计划里的文案状态标记；本函数永远不执行写 */
  confirmed?: boolean
}

export type QuarantineStep = {
  from: string
  to: string
  size: number
  safeName: string
  kind: 'orphan'
  /** 描述性操作名——本模块绝不执行它 */
  operation: 'renameSync'
  note: string
}

export type QuarantinePlan = {
  schema: typeof QUARANTINE_PLAN_SCHEMA
  version: 1
  /** 恒为 true：本模块只生成计划，不执行 */
  dryRun: true
  /** 来自 opts，仅状态标记，不触发任何写 */
  confirmed: boolean
  sameVolume: boolean
  scanId: string
  steps: QuarantineStep[]
  skipped: Array<{ path: string; reason: string }>
  totalBytes: number
  undoHint: string
  notes: string[]
}

export type BillSections = Record<BillSectionKey, string>

// --------------------------------------------------------------------------- 基础防御与消毒

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** getter 抛错与「值不可用」同路降级（照 lifeboat2.ts readKey 口径） */
function readKey(obj: Record<string, unknown>, key: string): unknown {
  try {
    return obj[key]
  } catch {
    return undefined
  }
}

function finiteNonNeg(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined
}

const ANSI_PATTERN = /\u001B\[[0-9;:?]*[ -/]*[@-~]|\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)/g
const CTRL_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/g
/** 路径穿越片段（照 handoff-schema.ts TRAVERSAL_PATTERN） */
const TRAVERSAL_PATTERN = /(?:^|[\\/])\.\.(?=[\\/]|$)/g

/** 标量消毒：剥 ANSI/控制字符、压空白、限长；消毒后为空视为缺席 */
function sanitizeText(raw: unknown, max = MAX_TEXT): string {
  if (typeof raw !== 'string') return ''
  const out = raw.replace(ANSI_PATTERN, '').replace(CTRL_PATTERN, ' ').replace(/\s+/g, ' ').trim()
  return out.length > max ? out.slice(0, max) : out
}

/** 路径消毒：剥 ANSI/控制字符 + 去 `..` 段 + 统一分隔符 + 限长（不探测文件系统） */
function sanitizePath(raw: unknown, max = MAX_PATH): string {
  if (typeof raw !== 'string') return ''
  let out = raw
    .replace(ANSI_PATTERN, '')
    .replace(CTRL_PATTERN, ' ')
    .replace(TRAVERSAL_PATTERN, '')
    .replace(/[\\/]+/g, '/')
    .replace(/\s+/g, ' ')
    .trim()
  if (out.length > max) out = out.slice(0, max)
  return out
}

/** 路径归一化（cwd 精确匹配用）：统一分隔符 + 去尾斜杠 + 小写（win32 盘符大小写不敏感） */
function pathKey(raw: unknown): string {
  const p = sanitizePath(raw)
  return p.replace(/\/+$/, '').toLowerCase()
}

/** 安全单段名：用于 safeName / scanId，剥路径分隔符与 Windows 保留字符，禁纯 `..` */
function safeSegment(raw: unknown, fallback: string): string {
  let s = sanitizeText(raw, MAX_TEXT)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/^\.+/, '')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (s === '') s = fallback
  return s.slice(0, 80)
}

function baseName(path: string): string {
  const parts = path.split('/')
  return parts.at(-1) ?? path
}

function normalizeKind(v: unknown): DirKind | undefined {
  return typeof v === 'string' && DIR_KIND_SET.has(v) ? (v as DirKind) : undefined
}

function readEntry(raw: unknown): DirEntryInput | null {
  if (!isObj(raw)) return null
  const kind = normalizeKind(readKey(raw, 'kind'))
  const base: DirEntryInput = {
    path: sanitizePath(readKey(raw, 'path')),
    bytes: finiteNonNeg(readKey(raw, 'bytes')) ?? 0,
    createdAt: finiteNonNeg(readKey(raw, 'createdAt')) ?? 0,
  }
  if (kind !== undefined) base.kind = kind
  const ref = readKey(raw, 'sessionRef')
  if (isObj(ref)) base.sessionRef = ref as unknown as SessionSignature
  return base
}

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error: sanitizeText(error, 300) || '未知错误' }
}

function ok<T extends object>(value: T): BillResult<T> {
  return { ok: true, ...value } as BillResult<T>
}

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

function addNote(notes: string[], note: string): void {
  if (notes.length < MAX_NOTES && !notes.includes(note)) notes.push(note)
}

/** 只有 orphan 可隔离：闭集硬闸（junction/annex/unknown/active 恒 false） */
export function isIsolatableKind(kind: unknown): boolean {
  return kind === 'orphan'
}

// --------------------------------------------------------------------------- ① classifyDir

/**
 * 孤儿判定（TTL + 命名规则）与 junction/annex 标记识别。
 * 只认调用方 lstat 后的 `kind` 预标 / `force*` 标记 / 路径记号，**本函数不探测文件系统**。
 */
export function classifyDir(entry: unknown, nowMs: unknown, opts: ClassifyOpts = {}): ClassifyResult {
  try {
    if (!isObj(entry)) return fail('classifyDir 需要目录对象')
    const now = finiteNonNeg(nowMs)
    if (now === undefined) return fail('nowMs 必须是注入的有限非负数（保持确定性）')

    const path = sanitizePath(readKey(entry, 'path'))
    if (path === '') return ok({ kind: 'unknown', reason: '路径消毒后为空，按 unknown，不参与隔离', isolatable: false })

    const o = isObj(opts) ? opts : {}
    const hint = normalizeKind(readKey(entry, 'kind'))
    const createdAt = finiteNonNeg(readKey(entry, 'createdAt'))

    // junction / annex：先于其他判定 —— 永不进隔离候选
    if (o.forceJunction === true || hint === 'junction' || path.includes(JUNCTION_MARKER)) {
      return ok({ kind: 'junction', reason: 'junction 标记命中（重解析点，本模块不探测/不下钻），永不隔离', isolatable: false })
    }
    if (
      o.forceAnnex === true || hint === 'annex' || path.includes(ANNEX_MARKER) ||
      /\.git\/annex(?:\/objects)?/.test(path)
    ) {
      return ok({ kind: 'annex', reason: 'git-annex 标记命中（annex 内容不打开），永不隔离', isolatable: false })
    }

    // active：扫描器预标 / 注入的活跃路径精确命中（活进程 cwd / HANDOFF_HOME 内）
    const activeRaw = o.activePaths
    const activePaths = Array.isArray(activeRaw) ? activeRaw : []
    const key = pathKey(path)
    if (hint === 'active' || activePaths.some((p) => pathKey(p) === key)) {
      return ok({ kind: 'active', reason: '命中活跃路径/预标 active，在用，永不隔离', isolatable: false })
    }

    if (hint === 'unknown') {
      return ok({ kind: 'unknown', reason: '扫描器预标 unknown（不可判定），只列账单，不隔离', isolatable: false })
    }

    // 命名规则：路径任一段以候选前缀开头（tmp_obj_* / dsh-workspace-changes-*）
    const name = baseName(path)
    const prefix = ORPHAN_PREFIXES.find((p) => name.startsWith(p) || path.includes(`/${p}`))
    if (prefix === undefined) {
      return ok({ kind: 'unknown', reason: '路径不含 tmp_obj_*/dsh-workspace-changes-* 候选前缀，不判孤儿', isolatable: false })
    }

    if (createdAt === undefined || createdAt <= 0) {
      return ok({ kind: 'unknown', reason: 'createdAt 不可用（不编造时间），按 unknown，不隔离', isolatable: false })
    }

    const ttl = finiteNonNeg(o.ttlMs) ?? DEFAULT_TTL_MS
    const age = now - createdAt
    if (age < ttl) {
      // 未过 TTL：可能是正在写的活目录，保守归 active
      return ok({ kind: 'active', reason: `创建未超过 TTL（${age}ms < ${ttl}ms），视为近期目录，不隔离`, isolatable: false })
    }

    return ok({
      kind: 'orphan',
      reason: `前缀 ${prefix} 命中且 age ${age}ms ≥ TTL ${ttl}ms，无活跃引用，孤儿候选`,
      isolatable: true,
    })
  } catch (err) {
    return fail(`classifyDir 失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- ② attributeSession

/**
 * 会话署名：用 sessionIndex 把目录映射到「哪家会话、哪一轮」。
 * 优先级 cwd 精确 > 文件路径 > 标题关键词；无匹配一律 UNAVAILABLE，不编造。
 */
export function attributeSession(entry: unknown, sessionIndex: unknown): AttributeResult {
  try {
    if (!isObj(entry)) return fail('attributeSession 需要目录对象')
    const path = sanitizePath(readKey(entry, 'path'))
    if (path === '') return ok({ matched: false, reason: '路径消毒后为空，无法署名' })

    const index = Array.isArray(sessionIndex) ? sessionIndex.slice(0, MAX_INDEX) : []
    if (index.length === 0) return ok({ matched: false, reason: '会话索引为空，标 unknown，不编造' })

    const target = pathKey(path)
    const name = baseName(path)
    type Hit = { row: Record<string, unknown>; matchedBy: SessionSignature['matchedBy']; score: number; mtime: number }
    let best: Hit | null = null

    for (const raw of index) {
      if (!isObj(raw)) continue
      const sessionId = sanitizeText(readKey(raw, 'sessionId'), MAX_ID)
      if (sessionId === '') continue // 无 sessionId 的行不可署名
      const cwd = sanitizePath(readKey(raw, 'cwd'))
      const mtime = finiteNonNeg(readKey(raw, 'mtime')) ?? 0

      let matchedBy: SessionSignature['matchedBy'] | undefined
      let score = 0
      if (cwd !== '' && pathKey(cwd) === target) {
        matchedBy = 'cwd'
        score = 3
      } else {
        const filesRaw = readKey(raw, 'files')
        const files = Array.isArray(filesRaw) ? filesRaw : []
        if (files.some((f) => {
          const fp = pathKey(f)
          return fp !== '' && (fp === target || fp.startsWith(`${target}/`))
        })) {
          matchedBy = 'file-path'
          score = 2
        } else {
          const title = sanitizeText(readKey(raw, 'title'), MAX_TEXT).toLowerCase()
          const token = name.replace(/^(?:tmp_obj_|dsh-workspace-changes-)/, '').slice(0, 12).toLowerCase()
          if (token.length >= 4 && title.includes(token)) {
            matchedBy = 'title-keyword'
            score = 1 // 弱证据：只展示，不作隔离依据
          }
        }
      }
      if (matchedBy === undefined) continue
      if (best === null || score > best.score || (score === best.score && mtime > best.mtime)) {
        best = { row: raw, matchedBy, score, mtime }
      }
    }

    if (best === null) {
      return ok({ matched: false, reason: 'cwd / 文件 / 标题均未命中，标 unknown，不编造会话名与轮号' })
    }

    const src = best.row
    const sig: SessionSignature = {
      sessionId: sanitizeText(readKey(src, 'sessionId'), MAX_ID),
      matchedBy: best.matchedBy,
      // 会话元数据来自历史索引，按 HISTORY_REPORTED 处理
      evidence: 'HISTORY_REPORTED',
    }
    for (const key of ['provider', 'title', 'cwd', 'ts', 'toolName'] as const) {
      const v = sanitizeText(readKey(src, key))
      if (v !== '') sig[key] = v
    }
    const turnIndex = finiteNonNeg(readKey(src, 'turnIndex'))
    if (turnIndex !== undefined) sig.turnIndex = Math.floor(turnIndex)

    const weak = best.matchedBy === 'title-keyword' ? '（关键词匹配，未证实，不作隔离依据）' : ''
    return ok({ matched: true, attribution: sig, reason: `命中 ${best.matchedBy}${weak}` })
  } catch (err) {
    return fail(`attributeSession 失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- ③ buildBill

type BillCore = {
  schema: typeof BILL_SCHEMA
  version: 1
  generatedAt: string
  totalBytes: number
  recoverableBytes: number
  scannedDirs: number
  attributedDirs: number
  unattributedDirs: number
  rows: Array<{
    id: string
    bytes: number
    kind: DirKind
    isolatable: boolean
    attribution?: {
      sessionId: string
      matchedBy: SessionSignature['matchedBy']
      turnIndex: number | null
      evidence: EvidenceState
    }
    evidence: EvidenceState
  }>
  missing: string[]
}

function canonicalOf(core: BillCore): string {
  return JSON.stringify({
    schema: core.schema,
    version: core.version,
    generatedAt: core.generatedAt,
    totalBytes: core.totalBytes,
    recoverableBytes: core.recoverableBytes,
    scannedDirs: core.scannedDirs,
    attributedDirs: core.attributedDirs,
    unattributedDirs: core.unattributedDirs,
    rows: core.rows.map((r) => ({
      id: r.id,
      bytes: r.bytes,
      kind: r.kind,
      isolatable: r.isolatable,
      attribution: r.attribution
        ? {
            sessionId: r.attribution.sessionId,
            matchedBy: r.attribution.matchedBy,
            turnIndex: r.attribution.turnIndex,
            evidence: r.attribution.evidence,
          }
        : null,
      evidence: r.evidence,
    })),
    missing: [...core.missing].sort(),
  })
}

/** 按 bytes 降序（同字节按 id 升序，确定性）整理行 */
function sortRows(rows: BillRow[]): BillRow[] {
  return [...rows].sort((a, b) => (b.bytes - a.bytes) || a.id.localeCompare(b.id))
}

function readBillRows(bill: Record<string, unknown>): BillRow[] {
  const raw = readKey(bill, 'rows')
  if (!Array.isArray(raw)) return []
  const out: BillRow[] = []
  for (const item of raw) {
    const e = readEntry(item)
    if (e === null) continue
    const kind = normalizeKind(readKey(item as Record<string, unknown>, 'kind')) ?? 'unknown'
    const isolatable = readKey(item as Record<string, unknown>, 'isolatable') === true && isIsolatableKind(kind)
    const bytes = finiteNonNeg(readKey(item as Record<string, unknown>, 'bytes')) ?? 0
    const id = sanitizeText(readKey(item as Record<string, unknown>, 'id'), 16) || sha256(e.path).slice(0, 12)
    const row: BillRow = {
      id,
      path: e.path,
      bytes,
      kind,
      isOrphan: kind === 'orphan',
      isolatable,
      evidence: EVIDENCE_STATES.includes(readKey(item as Record<string, unknown>, 'evidence') as EvidenceState)
        ? (readKey(item as Record<string, unknown>, 'evidence') as EvidenceState)
        : 'UNAVAILABLE',
      reason: sanitizeText(readKey(item as Record<string, unknown>, 'reason')),
    }
    const rec = item as Record<string, unknown>
    // 账单行带 attribution；原始条目带 sessionRef——两者都认（读失败按缺席降级）
    const ref = readKey(rec, 'attribution') ?? readKey(rec, 'sessionRef')
    if (isObj(ref) && typeof readKey(ref, 'sessionId') === 'string' && readKey(ref, 'sessionId') !== '') {
      row.attribution = ref as unknown as SessionSignature
    }
    out.push(row)
  }
  return sortRows(out)
}

/** 构造吃盘榜（Top N）+ 全量汇总；数字全部来自输入，不编造。 */
export function buildBill(entries: unknown, sessionIndex: unknown, nowMs: unknown): BillResult<{ bill: DiskBill }> {
  try {
    const now = finiteNonNeg(nowMs)
    if (now === undefined) return fail('buildBill 需要注入的有限非负 nowMs')
    if (!Array.isArray(entries)) return fail('buildBill 需要目录数组')

    const missing: string[] = []
    const all: BillRow[] = []
    let attributed = 0
    let unattributed = 0

    for (const raw of entries.slice(0, MAX_ENTRIES)) {
      const cls = classifyDir(raw, now)
      if (!cls.ok) {
        addNote(missing, '部分目录不可读，已跳过（未编造）')
        continue
      }
      const e = readEntry(raw)
      if (e === null) continue
      const path = e.path
      if (path === '') {
        addNote(missing, '部分路径消毒后为空，已跳过（未编造）')
        continue
      }
      const bytes = finiteNonNeg((raw as Record<string, unknown>)?.['bytes']) ?? 0
      if (bytes === 0 && finiteNonNeg((raw as Record<string, unknown>)?.['bytes']) === undefined) {
        addNote(missing, '部分目录 bytes 不可用，按 0 计入（未编造）')
      }

      const attr = attributeSession(raw, sessionIndex)
      let attribution: SessionSignature | undefined
      if (attr.ok && attr.matched && attr.attribution !== undefined) {
        attribution = attr.attribution
        attributed += 1
      } else {
        unattributed += 1
      }

      all.push({
        id: sha256(path).slice(0, 12),
        path,
        bytes,
        kind: cls.kind,
        isOrphan: cls.kind === 'orphan',
        isolatable: isIsolatableKind(cls.kind) && cls.isolatable,
        ...(attribution !== undefined ? { attribution } : {}),
        evidence: attribution !== undefined ? 'HISTORY_REPORTED' : 'UNAVAILABLE',
        reason: cls.reason,
      })
    }

    if (entries.length > MAX_ENTRIES) {
      addNote(missing, `目录数超过 ${MAX_ENTRIES}，已封顶（未静默当作 0 命中）`)
    }

    const sorted = sortRows(all)
    const totalBytes = sorted.reduce((sum, r) => sum + r.bytes, 0)
    const recoverableBytes = sorted.filter((r) => r.isolatable).reduce((sum, r) => sum + r.bytes, 0)

    let generatedAt = ''
    try {
      generatedAt = new Date(now).toISOString()
    } catch {
      addNote(missing, 'nowMs 超出 Date 可表示范围，generatedAt 缺席')
    }

    const core: BillCore = {
      schema: BILL_SCHEMA,
      version: 1,
      generatedAt,
      totalBytes,
      recoverableBytes,
      scannedDirs: sorted.length,
      attributedDirs: attributed,
      unattributedDirs: unattributed,
      rows: sorted.map((r) => ({
        id: r.id,
        bytes: r.bytes,
        kind: r.kind,
        isolatable: r.isolatable,
        ...(r.attribution !== undefined
          ? {
              attribution: {
                sessionId: r.attribution.sessionId,
                matchedBy: r.attribution.matchedBy,
                turnIndex: r.attribution.turnIndex ?? null,
                evidence: r.attribution.evidence,
              },
            }
          : {}),
        evidence: r.evidence,
      })),
      missing: [...missing].sort(),
    }

    const bill: DiskBill = {
      schema: BILL_SCHEMA,
      version: 1,
      generatedAt,
      nowMs: now,
      rows: sorted.slice(0, BILL_TOP_N),
      topN: BILL_TOP_N,
      totalBytes,
      recoverableBytes,
      scannedDirs: sorted.length,
      attributedDirs: attributed,
      unattributedDirs: unattributed,
      missing: core.missing,
      checksum: sha256(canonicalOf(core)),
    }
    return ok({ bill })
  } catch (err) {
    return fail(`buildBill 失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- ④ planQuarantine

/**
 * 隔离候选决策：只对 `kind=orphan` 且非 junction/annex 的项生成**同卷 renameSync 步骤**。
 * 恒为 dryRun：只描述、不执行、不写盘、不删除；跨卷（EXDEV）整批跳过，不做 copy-delete。
 */
export function planQuarantine(bill: unknown, opts: QuarantineOpts = {}): BillResult<{ plan: QuarantinePlan }> {
  try {
    if (!isObj(bill)) return fail('planQuarantine 需要账单对象')
    const o = isObj(opts) ? opts : {}
    const root = sanitizePath(o['quarantineRoot']) || 'disk-quarantine'
    const scanId = safeSegment(o['scanId'], 'scan')
    const sameVolume = o['sameVolume'] !== false
    const confirmed = o['confirmed'] === true
    const rows = readBillRows(bill)

    const steps: QuarantineStep[] = []
    const skipped: Array<{ path: string; reason: string }> = []
    let totalBytes = 0

    for (const row of rows) {
      const from = sanitizePath(row.path)
      const display = from || '<路径不可读>'
      if (!isIsolatableKind(row.kind) || !row.isolatable) {
        skipped.push({ path: display, reason: `kind=${row.kind}（非 orphan / 不可隔离），永不隔离` })
        continue
      }
      // 纵深防御：即便误标 orphan，记号命中也立刻剔除
      if (from.includes(JUNCTION_MARKER) || from.includes(ANNEX_MARKER) || /\.git\/annex/.test(from)) {
        skipped.push({ path: display, reason: 'junction/annex 记号命中，永不隔离' })
        continue
      }
      if (from === '') {
        skipped.push({ path: display, reason: '路径消毒后为空，不生成隔离步骤' })
        continue
      }
      if (!sameVolume) {
        skipped.push({ path: display, reason: '跨卷 EXDEV：不兜底，不做 copy-then-delete' })
        continue
      }

      const safeName = safeSegment(baseName(from), row.id)
      const to = `${root.replace(/\/+$/, '')}/${scanId}/${safeName}`
      steps.push({
        from,
        to,
        size: row.bytes,
        safeName,
        kind: 'orphan',
        operation: 'renameSync',
        note: '同卷原子改名，原目录原样保留；不删除、不复制',
      })
      totalBytes += row.bytes
    }

    const notes = [
      'dryRun 恒为 true：本计划只描述 renameSync，不执行、不写盘、不删除。',
      '跨卷 rename 遇 EXDEV 即中止，不做 copy-then-delete 兜底。',
      confirmed
        ? 'confirmed 仅为用户确认的状态标记；执行仍由调用方接线，本模块不写盘。'
        : '缺省 dry：须用户逐字确认后才可由调用方执行隔离。',
    ]

    return ok({
      plan: {
        schema: QUARANTINE_PLAN_SCHEMA,
        version: 1,
        dryRun: true,
        confirmed,
        sameVolume,
        scanId,
        steps,
        skipped,
        totalBytes,
        undoHint: 'dry → confirm → undo：确认后由调用方执行 renameSync；需要还原时按 scanId/safeName 逆序改名回去，永不删除。',
        notes,
      },
    })
  } catch (err) {
    return fail(`planQuarantine 失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- ⑤ billCardSections

function sessionLabel(row: BillRow): string {
  const a = row.attribution
  if (a === undefined) return '未署名（UNAVAILABLE，不猜）'
  const parts: string[] = []
  if (a.provider !== undefined) parts.push(a.provider)
  if (a.title !== undefined) parts.push(`「${a.title}」`)
  parts.push(a.sessionId.slice(0, 8))
  if (a.turnIndex !== undefined) parts.push(`第 ${a.turnIndex} 轮`)
  return parts.join(' ')
}

/** 六段卡草稿：goal=找出凶手 / done=榜单 / remaining=可隔离清单 / stopped=未归因项 /
 * warnings=示意标注 / files=目录路径。全部值级来自账单，不调 LLM 改写。 */
export function billCardSections(bill: unknown): BillResult<{ sections: BillSections }> {
  try {
    if (!isObj(bill)) return fail('billCardSections 需要账单对象')
    const all = readBillRows(bill)
    const top = all.slice(0, BILL_TOP_N)

    const goal = '🎯 goal：找出吃掉磁盘的那次会话——只读扫描、逐项署名，不删任何东西。'
    const done = top.length === 0
      ? '（空账单，无榜单可列）'
      : [
          '✅ done：只读扫描完成，吃盘榜（Top ' + top.length + '，数字来自扫描输入）：',
          ...top.map((r, i) => `${i + 1}. ${sessionLabel(r)}｜${gb(r.bytes)} GB｜${r.kind}｜${r.evidence}`),
        ].join('\n')

    const isolatable = all.filter((r) => r.isolatable && isIsolatableKind(r.kind))
    const remaining = isolatable.length === 0
      ? '（无可隔离候选；默认不隔离任何项）'
      : [
          '⏳ remaining：可隔离清单（默认 none，需人工逐项勾选；仅改名、可撤销）：',
          ...isolatable.map((r) => `- ${safeSegment(baseName(r.path), r.id)}｜${gb(r.bytes)} GB｜${sessionLabel(r)}`),
        ].join('\n')

    const unattributed = all.filter((r) => r.attribution === undefined || r.evidence === 'UNAVAILABLE')
    const stopped = unattributed.length === 0
      ? '（无未归因项）'
      : [
          '🛑 stopped：未归因项（cwd 缺席 / 索引无匹配，标 unknown，不编造）：',
          ...unattributed.map((r) => `- ${safeSegment(baseName(r.path), r.id)}｜${gb(r.bytes)} GB`),
        ].join('\n')

    const warnings = [
      '⚠ warnings：示意标注——数字来自扫描输入，本模块未复现、不编造；对外发布须先给用户逐字批准。',
      '会话标题 / cwd / 轮号为 HISTORY_REPORTED（历史快照），不作隔离依据；bytes 为 CURRENT_OBSERVED。',
      '🛑 只读账单：隔离 = 同卷 renameSync（改名），不删除，可 undo（dry → confirm → undo）。',
    ].join('\n')

    const files = top.length === 0
      ? '（无目录路径）'
      : top.map((r) => `- ${r.path}`).join('\n')

    return ok({ sections: { goal, done, remaining, stopped, warnings, files } })
  } catch (err) {
    return fail(`billCardSections 失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- ⑥ renderBillMarkdown

function gb(bytes: number): string {
  return (bytes / GI_B).toFixed(2)
}

/** markdown 表格单元格消毒：剥管道符与换行，避免撑破表格 / 注入 */
function mdCell(raw: string): string {
  return sanitizeText(raw, MAX_TEXT).replace(/\|/g, '\\|').replace(/`/g, "'")
}

/** 可截图的榜单 markdown：Top N + GB 数字 + 会话名；首尾固定只读/不删除声明。 */
export function renderBillMarkdown(bill: unknown): BillResult<{ markdown: string }> {
  try {
    if (!isObj(bill)) return fail('renderBillMarkdown 需要账单对象')
    const rows = readBillRows(bill).slice(0, BILL_TOP_N)
    const total = finiteNonNeg(readKey(bill, 'totalBytes')) ?? rows.reduce((s, r) => s + r.bytes, 0)
    const recoverable = finiteNonNeg(readKey(bill, 'recoverableBytes')) ?? 0

    const lines: string[] = [
      '## 🅱️ 会话磁盘账单（只读 · 隔离不删除 · 可撤销）',
      '',
      '> 示意：数字来自扫描输入，本模块未复现、不编造；会话元数据为 HISTORY_REPORTED。',
      '',
      '| # | 会话署名 | GB | 状态 | 可隔离 |',
      '|---:|---|---:|---|---|',
    ]
    rows.forEach((r, i) => {
      const status = `${r.kind} / ${r.evidence}`
      lines.push(
        `| ${i + 1} | ${mdCell(sessionLabel(r))} | ${gb(r.bytes)} | ${mdCell(status)} | ${r.isolatable ? '✅' : '—'} |`,
      )
    })
    if (rows.length === 0) lines.push('| — | （空账单） | 0.00 | — | — |')
    lines.push(
      '',
      `**合计：${gb(total)} GB**　**可隔离：${gb(recoverable)} GB**`,
      '',
      '🛑 只读账单，不删除；隔离 = 同卷 renameSync（改名），可 undo（dry → confirm → undo）。',
    )
    return ok({ markdown: lines.join('\n') })
  } catch (err) {
    return fail(`renderBillMarkdown 失败：${err instanceof Error ? err.message : String(err)}`)
  }
}
