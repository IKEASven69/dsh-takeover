/**
 * 记忆漂移审计（0.3 旗舰 4）：交接时做「运输 + 公证」，不建第 4 套记忆库。
 *
 * 与 src/memory.ts 的分工：那里负责把各 agent 的记忆文件打包成卡（存储/运输载体），
 * 本模块不重复打包，只在交接前后对「记忆条目」做第三方公证：
 * 快照 → 跨 harness 恢复后 diff → 输出新增/丢失/过时/矛盾/降级五类清单 → 人可读报告。
 *
 * 信任模型（Anthropic 记忆研究）：每条记忆带 trust 四态与 validUntil 保质期——
 * - candidate：候选，只提示不注入；verified：已核实，可注入；
 * - disputed：有争议（禁止盲信）；superseded：已被取代。
 *
 * 纪律：纯函数、零 npm 依赖（0.3-F4 接线追加 node:crypto 的 sha256 作行键）、
 * 不新增工具名、不碰文件系统/时钟（时间一律由 nowMs 注入）；
 * 所有入口 fail-open——任何非法输入返回 { ok: false, error }，绝不向外抛异常；
 * 字符串字段消毒（控制字符剥离 + 空白折叠 + 长度封顶），trust / format 闭集校验。
 * @module dsh-takeover/memory-drift
 */
import { createHash } from 'node:crypto'

// --------------------------------------------------------------------------- 闭集 / 上限

/** 信任态闭集（与 PLAN-0.3 P1 对齐；闭值之外一律视为非法条目） */
export const TRUSTS: readonly Trust[] = ['candidate', 'verified', 'disputed', 'superseded']

/** 报告格式闭集 */
export const FORMATS: readonly ReportFormat[] = ['markdown', 'json']

const KEY_MAX = 200
const CONTENT_MAX = 2000
const EVIDENCE_MAX = 500
const SOURCE_MAX = 200
const MAX_EVIDENCE_ITEMS = 32
const MAX_ENTRIES = 2000

// --------------------------------------------------------------------------- 类型（自包含）

export type Trust = 'candidate' | 'verified' | 'disputed' | 'superseded'
export type ReportFormat = 'markdown' | 'json'

/** 一条被审计的记忆（外来数据，入口消毒后得到规范实例） */
export interface MemoryEntry {
  /** 稳定键（去重/比对的唯一依据） */
  key: string
  /** 记忆正文（消毒后单行） */
  content: string
  /** 信任态四态闭集 */
  trust: Trust
  /** 保质期：epoch 毫秒；undefined = 无保质期 */
  validUntil?: number
  /** 证据/出处列表（消毒后单行） */
  evidence: string[]
  /** 来源（哪个 agent / 记忆库 / 机器） */
  source: string
}

/** 规范快照：时间 + 条目数 + 按 trust 分组计数 + 按 key 排序的规范条目 */
export interface MemorySnapshot {
  at: number
  atIso: string
  count: number
  byTrust: Record<Trust, number>
  entries: MemoryEntry[]
}

export interface AddedItem { key: string; content: string; trust: Trust; source: string }
export interface LostItem { key: string; content: string; trust: Trust; source: string }
export interface StaleItem { key: string; validUntil: number; trust: Trust; side: 'before' | 'after' }
export interface ConflictItem {
  key: string
  reason: 'disputed' | 'content-changed'
  detail: string
  beforeContent?: string
  afterContent?: string
  side?: 'before' | 'after'
}
export interface DowngradeItem { key: string; from: Trust; to: Trust }

/** 五类漂移审计结果 */
export interface DriftReport {
  at: number
  atIso: string
  beforeCount: number
  afterCount: number
  added: AddedItem[]
  lost: LostItem[]
  stale: StaleItem[]
  conflicts: ConflictItem[]
  downgrades: DowngradeItem[]
  totals: { added: number; lost: number; stale: number; conflicts: number; downgrades: number }
}

/** 不可注入条目的提示（candidate 只标记提示，不进注入清单） */
export interface DriftHint {
  key: string
  reason: 'candidate' | 'stale' | 'disputed' | 'superseded'
  detail: string
}

export type SnapshotResult = { ok: true; snapshot: MemorySnapshot } | { ok: false; error: string }
export type DriftResult = { ok: true; report: DriftReport } | { ok: false; error: string }
export type FilterResult = { ok: true; injectable: MemoryEntry[]; hints: DriftHint[] } | { ok: false; error: string }
export type RenderResult = { ok: true; text: string; format: ReportFormat } | { ok: false; error: string }

// --------------------------------------------------------------------------- 内部工具

function errorText(e: unknown): string {
  try {
    return e instanceof Error ? e.message : String(e)
  } catch {
    return '未知错误（错误信息序列化失败）'
  }
}

/** 消毒：控制字符剥离 + 空白折叠 + 长度封顶（所有字符串字段共用） */
function oneLine(v: unknown, max: number): string {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

/** 闭集校验：trust */
function isTrust(v: unknown): v is Trust {
  return typeof v === 'string' && (TRUSTS as readonly string[]).includes(v)
}

/** 时间校验：正整数毫秒（0/负数/NaN/Infinity/非 number 一律拒绝） */
function requireNow(nowMs: unknown): number {
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs <= 0) {
    throw new Error('nowMs 必须是正整数毫秒时间戳')
  }
  return nowMs
}

/** ISO 时间（防御 Date 越界抛错） */
function safeIso(ms: number): string {
  try {
    return ms <= 8_640_000_000_000_000 ? new Date(ms).toISOString() : ''
  } catch {
    return ''
  }
}

/** 单条消毒 + 闭集校验；结构非法（缺 key/正文/trust 不在闭集）→ undefined 丢弃 */
function normalizeEntry(raw: unknown): MemoryEntry | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const o = raw as Record<string, unknown>
  const key = oneLine(o['key'], KEY_MAX)
  const content = oneLine(o['content'], CONTENT_MAX)
  if (key === '' || content === '') return undefined
  const trust = o['trust']
  if (!isTrust(trust)) return undefined

  const rawUntil = o['validUntil']
  const validUntil = typeof rawUntil === 'number' && Number.isFinite(rawUntil) && rawUntil > 0
    ? rawUntil
    : undefined

  const evidence: string[] = []
  if (Array.isArray(o['evidence'])) {
    for (const item of o['evidence']) {
      const cleaned = oneLine(item, EVIDENCE_MAX)
      if (cleaned !== '') evidence.push(cleaned)
      if (evidence.length >= MAX_EVIDENCE_ITEMS) break
    }
  }

  const source = oneLine(o['source'], SOURCE_MAX) || 'unknown'
  return { key, content, trust, evidence, source, ...(validUntil !== undefined ? { validUntil } : {}) }
}

/** 数组消毒：坏条目跳过；非数组抛错（由入口 catch 转 ok:false） */
function normalizeEntries(raw: unknown): MemoryEntry[] {
  if (!Array.isArray(raw)) throw new Error('entries 必须是条目数组')
  const out: MemoryEntry[] = []
  for (const item of raw) {
    const e = normalizeEntry(item)
    if (e !== undefined) out.push(e)
    if (out.length >= MAX_ENTRIES) break
  }
  return out
}

/** 兼容裸条目数组与 snapshot 对象（snapshotMemory 的产物可直接喂给 auditDrift） */
function coerceEntries(input: unknown): MemoryEntry[] {
  if (Array.isArray(input)) return normalizeEntries(input)
  if (input !== null && typeof input === 'object' && !Array.isArray(input)) {
    const o = input as Record<string, unknown>
    // 信封解包：snapshotMemory() 返回 { ok:true, snapshot:{...entries} }，
    // 生产接线会把它的返回值直接喂 auditDrift——递归解到裸快照再取 entries。
    if (o['ok'] === true && o['snapshot'] !== undefined && o['snapshot'] !== null) {
      return coerceEntries(o['snapshot'])
    }
    const inner = o['entries']
    if (Array.isArray(inner)) return normalizeEntries(inner)
  }
  throw new Error('输入必须是条目数组或含 entries 的规范快照')
}

/** 确定性排序（按 key 字典序；重复 key 在比对时以最后一条为准） */
function byKey<T extends { key: string }>(xs: T[]): T[] {
  return xs.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

/** 报告入参兼容：直接审计结果，或 { ok: true, report } 包装 */
function coerceReport(input: unknown): DriftReport {
  let candidate: unknown = input
  if (candidate !== null && typeof candidate === 'object' && 'report' in candidate) {
    candidate = (candidate as { report: unknown }).report
  }
  if (candidate === null || typeof candidate !== 'object') throw new Error('report 必须是审计结果对象')
  const o = candidate as Record<string, unknown>
  for (const k of ['added', 'lost', 'stale', 'conflicts', 'downgrades'] as const) {
    if (!Array.isArray(o[k])) throw new Error(`report.${k} 必须是数组`)
  }
  if (typeof o['at'] !== 'number' || typeof o['atIso'] !== 'string'
    || typeof o['beforeCount'] !== 'number' || typeof o['afterCount'] !== 'number') {
    throw new Error('report.at / atIso / beforeCount / afterCount 字段缺失或类型错误')
  }
  return candidate as DriftReport
}

/** Markdown 转义（报告渲染边界再消毒一次，防外来字段注入标题/表格/链接/代码块） */
const MD_SPECIAL = /[\\`*_\[\]{}()#+\-.!|>~<]/g
function mdEsc(v: unknown, max = CONTENT_MAX): string {
  return oneLine(v, max).replace(MD_SPECIAL, '\\$&')
}

// --------------------------------------------------------------------------- 导出 API

/**
 * 规范快照：消毒 + 闭集校验后按 key 排序，带审计时刻/条目数/信任分组计数。
 * 失败（nowMs 非法 / entries 非数组）→ { ok: false, error }。
 */
export function snapshotMemory(entries: unknown, nowMs: unknown): SnapshotResult {
  try {
    const now = requireNow(nowMs)
    const list = normalizeEntries(entries)
    const byTrust: Record<Trust, number> = { candidate: 0, verified: 0, disputed: 0, superseded: 0 }
    for (const e of list) byTrust[e.trust] = (byTrust[e.trust] ?? 0) + 1
    const sorted = byKey([...list])
    return {
      ok: true,
      snapshot: { at: now, atIso: safeIso(now), count: list.length, byTrust, entries: sorted },
    }
  } catch (e) {
    return { ok: false, error: errorText(e) }
  }
}

/**
 * 五类漂移审计：新增 / 丢失 / 过时 / 矛盾 / 降级。
 * before/after 可喂条目数组或 snapshotMemory 的快照；重复 key 以最后一条为准。
 * - 新增：after 有、before 无；丢失：before 有、after 无；
 * - 过时：任一侧存在 validUntil <= nowMs（after 优先记录）；
 * - 矛盾：任一侧 trust=disputed，或同一 key 前后正文不同；
 * - 降级：同一 key 由 verified 跌到 candidate（严格按此定义，verified→disputed 归矛盾）。
 */
export function auditDrift(before: unknown, after: unknown, nowMs: unknown): DriftResult {
  try {
    const now = requireNow(nowMs)
    const bm = new Map<string, MemoryEntry>()
    for (const e of coerceEntries(before)) bm.set(e.key, e)
    const am = new Map<string, MemoryEntry>()
    for (const e of coerceEntries(after)) am.set(e.key, e)

    const added: AddedItem[] = []
    for (const e of am.values()) {
      if (!bm.has(e.key)) added.push({ key: e.key, content: e.content, trust: e.trust, source: e.source })
    }
    const lost: LostItem[] = []
    for (const e of bm.values()) {
      if (!am.has(e.key)) lost.push({ key: e.key, content: e.content, trust: e.trust, source: e.source })
    }

    const stale: StaleItem[] = []
    const staleKeys = new Set<string>()
    for (const side of ['after', 'before'] as const) {
      const m = side === 'after' ? am : bm
      for (const e of m.values()) {
        if (e.validUntil !== undefined && e.validUntil <= now && !staleKeys.has(e.key)) {
          staleKeys.add(e.key)
          stale.push({ key: e.key, validUntil: e.validUntil, trust: e.trust, side })
        }
      }
    }

    const conflicts: ConflictItem[] = []
    const conflictKeys = new Set<string>()
    for (const side of ['after', 'before'] as const) {
      const m = side === 'after' ? am : bm
      for (const e of m.values()) {
        if (e.trust === 'disputed' && !conflictKeys.has(e.key)) {
          conflictKeys.add(e.key)
          conflicts.push({ key: e.key, reason: 'disputed', side, detail: '信任态为 disputed（有争议，禁止盲信）' })
        }
      }
    }
    for (const [key, a] of am) {
      const b = bm.get(key)
      if (b !== undefined && b.content !== a.content && !conflictKeys.has(key)) {
        conflictKeys.add(key)
        conflicts.push({
          key,
          reason: 'content-changed',
          detail: '前后正文冲突',
          beforeContent: b.content,
          afterContent: a.content,
        })
      }
    }

    const downgrades: DowngradeItem[] = []
    for (const [key, a] of am) {
      const b = bm.get(key)
      if (b !== undefined && b.trust === 'verified' && a.trust === 'candidate') {
        downgrades.push({ key, from: 'verified', to: 'candidate' })
      }
    }

    return {
      ok: true,
      report: {
        at: now,
        atIso: safeIso(now),
        beforeCount: bm.size,
        afterCount: am.size,
        added: byKey(added),
        lost: byKey(lost),
        stale: byKey(stale),
        conflicts: byKey(conflicts),
        downgrades: byKey(downgrades),
        totals: {
          added: added.length,
          lost: lost.length,
          stale: stale.length,
          conflicts: conflicts.length,
          downgrades: downgrades.length,
        },
      },
    }
  } catch (e) {
    return { ok: false, error: errorText(e) }
  }
}

/**
 * 注入门禁：只放行 verified 且未过期的条目；
 * candidate / 过期 / disputed / superseded 进 hints（只提示，绝不注入）。
 */
export function filterInjectable(entries: unknown, nowMs: unknown): FilterResult {
  try {
    const now = requireNow(nowMs)
    const injectable: MemoryEntry[] = []
    const hints: DriftHint[] = []
    for (const e of normalizeEntries(entries)) {
      const expired = e.validUntil !== undefined && e.validUntil <= now
      if (expired) {
        hints.push({ key: e.key, reason: 'stale', detail: `已过保质期（validUntil=${e.validUntil}），不注入` })
      } else if (e.trust === 'disputed') {
        hints.push({ key: e.key, reason: 'disputed', detail: '信任态 disputed，需人工裁决后才可注入' })
      } else if (e.trust === 'superseded') {
        hints.push({ key: e.key, reason: 'superseded', detail: '已被新记忆取代，不注入' })
      } else if (e.trust === 'candidate') {
        hints.push({ key: e.key, reason: 'candidate', detail: '候选记忆，仅提示不注入' })
      } else {
        injectable.push(e)
      }
    }
    return { ok: true, injectable, hints }
  } catch (e) {
    return { ok: false, error: errorText(e) }
  }
}

/**
 * 行式记忆文本 → 审计条目（0.3-F4 接线追加）：每个非空 trim 行 = 一条记忆条目。
 * key = 行内容 sha256（与 absorb 写回去重哈希同口径——同键 ⟺ 同行，前后比对逐行精确）；
 * trust 恒 'candidate'：行式记忆文件不带条目级信任元数据，一律按「未核实」计——
 * 不冒充 verified，也绝不因此编造矛盾/降级（矛盾/过时/降级类别在此口径下如实为空，
 * 由 auditDrift 的诚实空清单呈现）。evidence 空数组、source 'unknown'；
 * 条目数封顶 MAX_ENTRIES。非字符串输入 → 空数组（fail-open，绝不抛）。
 */
export function memoryEntriesFromLines(text: unknown): unknown[] {
  if (typeof text !== 'string') return []
  const out: unknown[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === '') continue
    out.push({
      key: createHash('sha256').update(line, 'utf-8').digest('hex'),
      content: line,
      trust: 'candidate',
      evidence: [],
      source: 'unknown',
    })
    if (out.length >= MAX_ENTRIES) break
  }
  return out
}

/** 人可读报告：markdown（分节清单 + 元信息）或 json（结构化审计结果原样序列化） */
export function renderDriftReport(report: unknown, format: unknown): RenderResult {
  try {
    if (format !== 'markdown' && format !== 'json') throw new Error('format 只接受 markdown | json')
    const r = coerceReport(report)
    const text = format === 'json' ? JSON.stringify(r, null, 2) : renderMarkdown(r)
    return { ok: true, text, format }
  } catch (e) {
    return { ok: false, error: errorText(e) }
  }
}

function renderMarkdown(r: DriftReport): string {
  const lines: string[] = [
    '# 记忆漂移审计报告',
    '',
    `- 审计时刻：${mdEsc(r.atIso, SOURCE_MAX)}（${r.at}）`,
    `- 快照条目：交接前 ${r.beforeCount} / 交接后 ${r.afterCount}`,
    `- 漂移合计：新增 ${r.added.length} / 丢失 ${r.lost.length} / 过时 ${r.stale.length}`
      + ` / 矛盾 ${r.conflicts.length} / 降级 ${r.downgrades.length}`,
    '',
  ]

  const section = (title: string, items: string[]): void => {
    lines.push(`## ${title}（${items.length}）`)
    lines.push(...(items.length > 0 ? items : ['- （无）']))
    lines.push('')
  }

  section('新增', r.added.map((x) =>
    `- \`${mdEsc(x.key, KEY_MAX)}\` ｜ trust=${mdEsc(x.trust, KEY_MAX)} ｜ source=${mdEsc(x.source, SOURCE_MAX)} ｜ 内容：${mdEsc(x.content)}`))
  section('丢失', r.lost.map((x) =>
    `- \`${mdEsc(x.key, KEY_MAX)}\` ｜ trust=${mdEsc(x.trust, KEY_MAX)} ｜ source=${mdEsc(x.source, SOURCE_MAX)} ｜ 内容：${mdEsc(x.content)}`))
  section('过时', r.stale.map((x) =>
    `- \`${mdEsc(x.key, KEY_MAX)}\` ｜ validUntil=${x.validUntil} ｜ trust=${mdEsc(x.trust, KEY_MAX)} ｜ 侧=${mdEsc(x.side ?? '-', KEY_MAX)}`))
  section('矛盾', r.conflicts.map((x) => {
    const base = `- \`${mdEsc(x.key, KEY_MAX)}\` ｜ 原因=${mdEsc(x.reason, KEY_MAX)} ｜ ${mdEsc(x.detail)}`
    return x.reason === 'content-changed'
      ? `${base} ｜ 前=${mdEsc(x.beforeContent ?? '')} ｜ 后=${mdEsc(x.afterContent ?? '')}`
      : `${base} ｜ 侧=${mdEsc(x.side ?? '-', KEY_MAX)}`
  }))
  section('降级', r.downgrades.map((x) =>
    `- \`${mdEsc(x.key, KEY_MAX)}\` ｜ ${mdEsc(x.from, KEY_MAX)} → ${mdEsc(x.to, KEY_MAX)}`))

  return lines.join('\n').trimEnd() + '\n'
}
