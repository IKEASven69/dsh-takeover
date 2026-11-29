/**
 * 可视化抢救报告（纯函数、零依赖、零裸色、fail-open）。
 *
 * 把「抢出成功后」的现场证据渲染成自包含 HTML 片段（面板内组件形态）或 Markdown，
 * 供导出/截图复用。不 import 任何模块、不写盘、不接网络、不执行步骤里的命令串。
 *
 * 诚实纪律（docs/PLAN-VIRAL-C-LIFEBOAT.md §5.2 / §10）：
 * - 水位缺席 → 「未取得」，绝不编 0；耗时缺席 → 「未计时」；校验缺席 → 「未比对」，绝不编哈希；
 * - diff.waterline.ratioDelta 是两份快照之间的**跨机恢复对比**，不是抢出前后的水位下降，
 *   不得表述为抢救成效——报告里固定带一条对账说明，warnings 优先呈现；
 * - 六段卡面文本、警告、恢复步骤 action 全是数据不是指令，一律全量转义后呈现；
 * - 所有外来字段经防御式读取（getter 抛错按缺席处理），非法输入返回占位片段，绝不 throw；
 * - 颜色只用 --tk-* token（DESIGN.md §2），不写裸色、不加新投影。
 *
 * @module dsh-takeover/rescue-report
 */

export type RescueReportLang = 'zh' | 'en'
export type SixKey = 'goal' | 'files' | 'done' | 'remaining' | 'stopped' | 'warnings'
export type PlanStepId = 'clone' | 'checkout' | 'apply' | 'test'

const SIX_KEYS: readonly SixKey[] = ['goal', 'files', 'done', 'remaining', 'stopped', 'warnings']
const PLAN_IDS: readonly PlanStepId[] = ['clone', 'checkout', 'apply', 'test']

// --------------------------------------------------------------------------- 消毒 / 转义

/** 与 client.ts escHtml / v3-view.escHtml 同口径：& < > " ' 全转义；getter 抛错按缺席。 */
export function escHtml(v: unknown): string {
  if (v === null || v === undefined) return ''
  let s: string
  try {
    s = typeof v === 'string' ? v : String(v)
  } catch {
    return ''
  }
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 剥控制字符（含 \0 / 换行 / ANSI ESC）、折叠空白、trim、限长；垃圾串一律视为缺席。 */
export function sanitizeRescueText(v: unknown, max = 300): string {
  if (typeof v !== 'string') return ''
  const cleaned = v.replace(/[\x00-\x1F\x7F-\x9F]/g, ' ').replace(/\s+/g, ' ').trim()
  return cleaned.length > max ? cleaned.slice(0, max) : cleaned
}

// --------------------------------------------------------------------------- 基础防御

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** getter 抛错与「值不可用」同路降级（照 lifeboat2.readKey 口径）。 */
function readKey(o: Record<string, unknown>, key: string): unknown {
  try {
    return o[key]
  } catch {
    return undefined
  }
}

function finiteNonNeg(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined
}

/** 只认 64 位 hex；不合法即不展示，绝不把任意字符串当「哈希」呈现。 */
function isHex64(v: unknown): string | undefined {
  const s = sanitizeRescueText(v, 64)
  return /^[0-9a-f]{64}$/i.test(s) ? s : undefined
}

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return ''
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

function fmtPercent(r: number): string {
  const p = r * 100
  if (!Number.isFinite(p)) return ''
  return `${p.toFixed(1).replace(/\.0$/, '')}%`
}

function shortHash(s: string): string {
  return `${s.slice(0, 12)}…`
}

// --------------------------------------------------------------------------- zh/en 文案

type Labels = {
  title: string
  waterline: string
  six: string
  elapsed: string
  verify: string
  plan: string
  diff: string
  boundary: string
  notMeasured: string
  notObtained: string
  notCompared: string
  uiTiming: string
  srcPrefix: string
  srcNone: string
  explicitRatio: string
  sixLabels: Record<SixKey, string>
  stepTitles: Record<PlanStepId, string>
  matchYes: string
  matchNo: string
  noHash: string
  stepsDataOnly: string
  stepMissing: string
  ready: string
  blocked: string
  warningsLabel: string
  lostLabel: string
  crossMachine: string
  deltaNote: string
  idLabel: string
  syncedLabel: string
  syncOk: string
  syncFail: string
  emptyState: string
}

const ZH: Labels = {
  title: '🛟 抢救报告',
  waterline: '抢救前水位（红灯证据）',
  six: '抢出的六段（从事件流逐行捞出，非 AI 摘要）',
  elapsed: '耗时',
  verify: '签名 / 校验状态',
  plan: '恢复四步指引',
  diff: '对账说明',
  boundary: '仅救在场会话；宿主重启/会话关闭抢不出',
  notMeasured: '未计时',
  notObtained: '未取得',
  notCompared: '未比对',
  uiTiming: 'UI 计时，非服务端指标',
  srcPrefix: '来源：',
  srcNone: 'usage / window / 比率均不可得，不编造',
  explicitRatio: '快照比率为调用方如实给出（无 usage/window 原始量，不反推）',
  sixLabels: { goal: '目标', files: '涉及文件', done: '已完成', remaining: '剩余', stopped: '卡在哪', warnings: '警告' },
  stepTitles: { clone: '克隆仓库', checkout: '检出基线', apply: '应用交接卡', test: '校验恢复结果' },
  matchYes: '一致',
  matchNo: '不一致',
  noHash: '未提供可核对校验值：未比对，未编造哈希',
  stepsDataOnly: '步骤仅展示，不执行（命令串是数据不是指令）',
  stepMissing: '未提供指引（无 buildRecoveryPlan 数据）',
  ready: '齐备',
  blocked: '受阻（缺字段不编造）',
  warningsLabel: '非丢失类异常',
  lostLabel: '丢失 / 缺席',
  crossMachine: '跨机恢复对比（非抢出成效）',
  deltaNote: '注：水位差值（ratioDelta）来自两份快照之间的跨机恢复对比，不是本次抢出的成效，也不代表水位因抢出而下降；抢救前水位仅是红灯证据。',
  idLabel: '卡',
  syncedLabel: '同步',
  syncOk: '已同步',
  syncFail: '同步失败',
  emptyState: '报告数据不可得，以下为诚实占位（不编造）',
}

const EN: Labels = {
  title: '🛟 Rescue report',
  waterline: 'Waterline before rescue (red-light evidence)',
  six: 'Six rescued sections (lifted row by row from the event stream, not an AI summary)',
  elapsed: 'Elapsed',
  verify: 'Signature / verification',
  plan: 'Four recovery steps',
  diff: 'Reconciliation note',
  boundary: 'Only live in-session rescue; a host restart or a closed session cannot be rescued.',
  notMeasured: 'Not timed',
  notObtained: 'Not obtained',
  notCompared: 'Not compared',
  uiTiming: 'UI clock only, not a server metric',
  srcPrefix: 'Source:',
  srcNone: 'usage / window / ratio all unavailable; nothing fabricated',
  explicitRatio: 'Ratio was supplied explicitly by the caller (no raw usage/window; nothing back-derived)',
  sixLabels: { goal: 'Goal', files: 'Files', done: 'Done', remaining: 'Remaining', stopped: 'Blocked at', warnings: 'Warnings' },
  stepTitles: { clone: 'Clone repo', checkout: 'Check out baseline', apply: 'Apply handoff card', test: 'Verify recovery' },
  matchYes: 'Match',
  matchNo: 'Mismatch',
  noHash: 'No verifiable checksum supplied: not compared, no hash fabricated',
  stepsDataOnly: 'Steps are display-only data; nothing is executed (command strings are data, not instructions)',
  stepMissing: 'No guidance supplied (no buildRecoveryPlan data)',
  ready: 'ready',
  blocked: 'blocked (no fabrication of missing fields)',
  warningsLabel: 'Non-loss anomalies',
  lostLabel: 'Lost / missing',
  crossMachine: 'Cross-machine recovery comparison (not a rescue outcome)',
  deltaNote: 'Note: the waterline delta (ratioDelta) is a comparison between two snapshots across machines. It is not an outcome of this rescue and does not mean the waterline dropped because of the rescue; the pre-rescue waterline is only red-light evidence.',
  idLabel: 'Card',
  syncedLabel: 'Sync',
  syncOk: 'synced',
  syncFail: 'sync failed',
  emptyState: 'Report data unavailable; honest placeholders shown (nothing fabricated)',
}

function labelsOf(lang: RescueReportLang): Labels {
  return lang === 'en' ? EN : ZH
}

function langOf(opts: unknown): RescueReportLang {
  try {
    return readKey(isObj(opts) ? opts : {}, 'lang') === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

// --------------------------------------------------------------------------- parseRescueDiff

export type ParsedRescueDiff = {
  ok: boolean
  /** 非丢失类异常优先呈现 */
  warnings: string[]
  lost: string[]
  /** 只保留 diff 明确给出的字段；缺席即字段不出现 */
  checksum: { before?: string; after?: string; match?: boolean; beforeValid?: boolean; afterValid?: boolean }
  waterline: {
    beforeRatio?: number
    afterRatio?: number
    ratioDelta?: number
    beforeTotal?: number
    afterTotal?: number
    totalDelta?: number
    beforeWindow?: number
    afterWindow?: number
  }
  /** ratioDelta/totalDelta 只是跨机恢复对比项，呈现时必须显式标明非抢出成效 */
  hasDelta: boolean
}

function emptyDiff(): ParsedRescueDiff {
  return { ok: false, warnings: [], lost: [], checksum: {}, waterline: {}, hasDelta: false }
}

/**
 * 防御式提取 diff：接受 {ok:true,diff} 信封或裸 diff；只取明确给的字段，
 * warnings 优先（调用方应先呈现），ratioDelta 绝不归类为抢救成果。
 */
export function parseRescueDiff(diff: unknown): ParsedRescueDiff {
  try {
    let src: unknown = diff
    if (isObj(src)) {
      const ok = readKey(src, 'ok')
      if (ok === false) return emptyDiff()
      const inner = readKey(src, 'diff')
      if (isObj(inner)) src = inner
      else if (ok === true) return emptyDiff()
    }
    if (!isObj(src)) return emptyDiff()

    const stringsOf = (v: unknown): string[] =>
      Array.isArray(v) ? v.map((x) => sanitizeRescueText(x)).filter((s) => s !== '') : []

    const warnings = stringsOf(readKey(src, 'warnings'))
    const lost = stringsOf(readKey(src, 'lost'))

    const c0 = readKey(src, 'checksum')
    const c = isObj(c0) ? c0 : {}
    const checksum: ParsedRescueDiff['checksum'] = {}
    const before = isHex64(readKey(c, 'before'))
    const after = isHex64(readKey(c, 'after'))
    if (before !== undefined) checksum.before = before
    if (after !== undefined) checksum.after = after
    const match = readKey(c, 'match')
    if (typeof match === 'boolean') checksum.match = match
    const beforeValid = readKey(c, 'beforeValid')
    if (typeof beforeValid === 'boolean') checksum.beforeValid = beforeValid
    const afterValid = readKey(c, 'afterValid')
    if (typeof afterValid === 'boolean') checksum.afterValid = afterValid

    const w0 = readKey(src, 'waterline')
    const w = isObj(w0) ? w0 : {}
    const waterline: ParsedRescueDiff['waterline'] = {}
    for (const key of ['beforeRatio', 'afterRatio', 'ratioDelta', 'beforeTotal', 'afterTotal', 'totalDelta', 'beforeWindow', 'afterWindow'] as const) {
      const n = finiteNonNeg(readKey(w, key))
      if (n !== undefined) waterline[key] = n
    }
    // ratioDelta 可能为负（水位下降），单独放宽容差读取，仅作跨机对账项
    const rawDelta = readKey(w, 'ratioDelta')
    if (waterline.ratioDelta === undefined && typeof rawDelta === 'number' && Number.isFinite(rawDelta)) {
      waterline.ratioDelta = rawDelta
    }
    const rawTotalDelta = readKey(w, 'totalDelta')
    if (waterline.totalDelta === undefined && typeof rawTotalDelta === 'number' && Number.isFinite(rawTotalDelta)) {
      waterline.totalDelta = rawTotalDelta
    }

    return {
      ok: true,
      warnings,
      lost,
      checksum,
      waterline,
      hasDelta: waterline.ratioDelta !== undefined || waterline.totalDelta !== undefined,
    }
  } catch {
    return emptyDiff()
  }
}

// --------------------------------------------------------------------------- snapshot 读取

type WaterlineInfo = {
  kind: 'derived' | 'explicit' | 'missing'
  total?: number
  window?: number
  ratio?: number
  missing: string[]
}

/** 水位：usage/window 在场则派生；否则采信显式 ratio；两者皆缺席 → missing（不编 0）。 */
function readWaterline(snapshot: unknown): WaterlineInfo {
  const s = isObj(snapshot) ? snapshot : {}
  const w0 = readKey(s, 'waterline')
  const w = isObj(w0) ? w0 : {}
  const u0 = readKey(w, 'usage')
  const u = isObj(u0) ? u0 : {}
  let total = finiteNonNeg(readKey(u, 'totalTokens'))
  if (total === undefined) {
    const parts = ['inputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'outputTokens']
      .map((k) => finiteNonNeg(readKey(u, k)))
      .filter((n): n is number => n !== undefined)
    if (parts.length > 0) total = parts.reduce((a, b) => a + b, 0)
  }
  const window = finiteNonNeg(readKey(w, 'window'))
  const ratio = finiteNonNeg(readKey(w, 'ratio'))
  const rawMissing = readKey(s, 'missing')
  const missing = Array.isArray(rawMissing)
    ? rawMissing.map((x) => sanitizeRescueText(x)).filter((x) => x !== '').slice(0, 6)
    : []
  if (total !== undefined && window !== undefined && window > 0) {
    return { kind: 'derived', total, window, ratio: total / window, missing }
  }
  if (ratio !== undefined) return { kind: 'explicit', ratio, missing }
  return { kind: 'missing', missing }
}

function waterlineView(info: WaterlineInfo, t: Labels): { value: string; source: string } {
  if (info.kind === 'derived' && info.ratio !== undefined && info.total !== undefined && info.window !== undefined) {
    return {
      value: fmtPercent(info.ratio),
      source: `${t.srcPrefix} usage ${fmtNum(info.total)} ÷ window ${fmtNum(info.window)}`,
    }
  }
  if (info.kind === 'explicit' && info.ratio !== undefined) {
    return { value: fmtPercent(info.ratio), source: `${t.srcPrefix} ${t.explicitRatio}` }
  }
  return { value: t.notObtained, source: `${t.srcPrefix} ${t.srcNone}` }
}

// --------------------------------------------------------------------------- 六段 / 计划

function readSix(opts: Record<string, unknown>): Record<SixKey, string> {
  const out: Record<SixKey, string> = { goal: '', files: '', done: '', remaining: '', stopped: '', warnings: '' }
  let src: unknown = readKey(opts, 'sections')
  if (!isObj(src) && !Array.isArray(src)) {
    const preview = readKey(opts, 'preview')
    if (isObj(preview)) {
      src = readKey(preview, 'sections')
      if (!isObj(src) && !Array.isArray(src)) src = preview
    }
  }
  if (!isObj(src) && !Array.isArray(src)) src = opts
  if (Array.isArray(src)) {
    for (const entry of src) {
      const e = isObj(entry) ? entry : {}
      const key = sanitizeRescueText(readKey(e, 'key') ?? readKey(e, 'id') ?? readKey(e, 'field'), 40)
      const val = sanitizeRescueText(readKey(e, 'value') ?? readKey(e, 'text') ?? readKey(e, 'content'))
      if ((SIX_KEYS as readonly string[]).includes(key) && val !== '') {
        out[key as SixKey] = val
      }
    }
    return out
  }
  if (isObj(src)) {
    for (const k of SIX_KEYS) out[k] = sanitizeRescueText(readKey(src, k))
  }
  return out
}

type StepView = { id: PlanStepId; title: string; status: 'ready' | 'blocked' | 'none'; action?: string; note: string }

/** 解析 buildRecoveryPlan 的 {ok:true,plan:{steps}} 信封或裸 plan；缺席留空位不编命令。 */
function readPlan(raw: unknown, t: Labels): StepView[] {
  let src: unknown = raw
  if (isObj(src)) {
    if (readKey(src, 'ok') === false) src = undefined
    else {
      const inner = readKey(src, 'plan')
      if (isObj(inner)) src = inner
    }
  }
  const found = new Map<PlanStepId, StepView>()
  if (isObj(src)) {
    const steps = readKey(src, 'steps')
    if (Array.isArray(steps)) {
      for (const item of steps) {
        const s = isObj(item) ? item : {}
        const id = sanitizeRescueText(readKey(s, 'id'), 20) as PlanStepId
        if (!(PLAN_IDS as readonly string[]).includes(id)) continue
        const rawStatus = readKey(s, 'status')
        const status: StepView['status'] = rawStatus === 'ready' ? 'ready' : rawStatus === 'blocked' ? 'blocked' : 'none'
        const action = sanitizeRescueText(readKey(s, 'action'), 300)
        const title = sanitizeRescueText(readKey(s, 'title'), 80) || t.stepTitles[id]
        found.set(id, {
          id,
          title,
          status,
          note: sanitizeRescueText(readKey(s, 'note'), 300),
          ...(status === 'ready' && action !== '' ? { action } : {}),
        })
      }
    }
  }
  return PLAN_IDS.map((id) =>
    found.get(id) ?? { id, title: t.stepTitles[id], status: 'none' as const, note: t.stepMissing },
  )
}

// --------------------------------------------------------------------------- HTML 渲染

/** 只含 --tk-* token 与 transform/opacity 动效，无裸色、无新投影。 */
const STYLE =
  '<style class="rescue-report-style">' +
  '.rescue-report{font-variant-numeric:tabular-nums}' +
  '.rescue-report .rescue-six-row{opacity:0;transform:translateY(4px);' +
  'animation:rescue-land .16s cubic-bezier(.4,0,.2,1) forwards;animation-delay:calc(var(--rescue-i,0)*55ms)}' +
  '@keyframes rescue-land{to{opacity:1;transform:none}}' +
  '.rescue-report .rescue-boundary{color:var(--tk-dim);border-top:1px solid var(--tk-line)}' +
  '.rescue-report .rescue-warn{color:var(--tk-warn)}' +
  '.rescue-report .rescue-err{color:var(--tk-err)}' +
  '.rescue-report .rescue-ok{color:var(--tk-ok)}' +
  '</style>'

function section(key: string, title: string, inner: string): string {
  return `<section class="v3-group rescue-section" data-section="${escHtml(key)}"><h4>${escHtml(title)}</h4>${inner}</section>`
}

function listHtml(items: string[], cls: string): string {
  if (items.length === 0) return ''
  return `<ul class="${escHtml(cls)}">${items.map((s) => `<li>${escHtml(s)}</li>`).join('')}</ul>`
}

function placeholderHtml(lang: RescueReportLang): string {
  const t = labelsOf(lang)
  return `<div class="v3-panel rescue-report" data-bt-rescue-report="1" data-v3="rescue-report-fallback" data-lang="${lang}">` +
    `<div class="v3-empty">${escHtml(t.emptyState)}</div>` +
    `<div class="rescue-waterline">${escHtml(t.notObtained)}</div>` +
    `<div>${escHtml(t.notMeasured)}</div>` +
    `<div>${escHtml(t.notCompared)}</div>` +
    `<div class="rescue-boundary">${escHtml(t.boundary)}</div>` +
    `</div>`
}

/** 自包含 HTML 片段（面板内组件形态）；任何异常 → 诚实占位片段，绝不 throw。 */
export function renderRescueReport(snapshot: unknown, diff: unknown, opts?: unknown): string {
  const lang = langOf(opts)
  const t = labelsOf(lang)
  // 三路输入全非结构性对象 = 明显非法输入 → 直接回诚实占位片段（fail-open）
  if (!isObj(snapshot) && !isObj(diff) && !isObj(opts)) return placeholderHtml(lang)
  try {
    const o = isObj(opts) ? opts : {}
    const parsed = parseRescueDiff(diff)
    const wl = readWaterline(snapshot)
    const wv = waterlineView(wl, t)
    const six = readSix(o)
    const steps = readPlan(readKey(o, 'plan'), t)
    const elapsed = finiteNonNeg(readKey(o, 'elapsedMs'))
    const id = sanitizeRescueText(readKey(o, 'id'), 60)
    const synced = readKey(o, 'synced')
    const syncError = sanitizeRescueText(readKey(o, 'syncError'), 160)

    const parts: string[] = []
    parts.push(STYLE)
    parts.push(
      `<div class="v3-panel rescue-report" data-bt-rescue-report="1" data-v3="rescue-report" data-lang="${lang}">`,
    )
    parts.push(`<div class="rescue-report-head"><strong>${escHtml(t.title)}</strong>${id !== '' ? ` · ${escHtml(t.idLabel)} ${escHtml(id)}` : ''}</div>`)

    // ① 抢救前水位（红灯证据，不是「被治好的指标」）
    const waterMissing = wl.missing.length > 0 ? `<div class="v3-meta">${wl.missing.map((m) => escHtml(m)).join('；')}</div>` : ''
    parts.push(section(
      'waterline',
      t.waterline,
      `<div class="rescue-waterline" data-ratio>${escHtml(wv.value)}</div>` +
      `<div class="v3-meta">${escHtml(wv.source)}</div>${waterMissing}`,
    ))

    // ② 逐行落定（动效=呈现，不是 AI 在生成）
    parts.push(section(
      'six',
      t.six,
      `<ol class="rescue-six">${SIX_KEYS.map((k, i) =>
        `<li class="rescue-six-row" data-key="${k}" style="--rescue-i:${i}">` +
        `<span class="rescue-six-label">${escHtml(t.sixLabels[k])}</span>` +
        `<span class="rescue-six-val">${escHtml(six[k])}</span></li>`,
      ).join('')}</ol>`,
    ))

    // ③ 耗时（UI 计时，缺席不编）
    parts.push(section(
      'elapsed',
      t.elapsed,
      `<div class="rescue-elapsed">${elapsed !== undefined ? `${escHtml(fmtNum(elapsed))} ms` : escHtml(t.notMeasured)}` +
      ` · ${escHtml(t.uiTiming)}</div>`,
    ))

    // ④ 签名 / 校验：缺席一律「未比对」，绝不显示占位假哈希
    const snapHash = isHex64(readKey(isObj(snapshot) ? snapshot : {}, 'checksum'))
    const hashes: string[] = []
    if (snapHash !== undefined) hashes.push(`snapshot ${shortHash(snapHash)}`)
    if (parsed.checksum.before !== undefined) hashes.push(`before ${shortHash(parsed.checksum.before)}`)
    if (parsed.checksum.after !== undefined) hashes.push(`after ${shortHash(parsed.checksum.after)}`)
    const match = parsed.checksum.match
    const verifyStatus = match === true ? t.matchYes : match === false ? t.matchNo : t.notCompared
    const verifyCls = match === true ? 'rescue-ok' : match === false ? 'rescue-err' : ''
    const syncLine = typeof synced === 'boolean'
      ? `<div class="v3-meta">${escHtml(t.syncedLabel)}：${synced ? escHtml(t.syncOk) : `${escHtml(t.syncFail)}${syncError !== '' ? ` ${escHtml(syncError)}` : ''}`}</div>`
      : ''
    parts.push(section(
      'verify',
      t.verify,
      `<div class="rescue-verify ${verifyCls}" data-verify>${escHtml(verifyStatus)}</div>` +
      `<div class="v3-meta">${escHtml(hashes.length > 0 ? hashes.join(' · ') : t.noHash)}</div>${syncLine}`,
    ))

    // ⑤ 四步指引：仅展示，不执行；缺字段的 blocked 步骤无 action
    const stepsHtml = steps.map((st) => {
      const statusText = st.status === 'ready' ? t.ready : st.status === 'blocked' ? t.blocked : t.stepMissing
      const cls = st.status === 'blocked' ? 'rescue-warn' : st.status === 'none' ? '' : 'rescue-ok'
      return `<li class="rescue-step" data-step="${st.id}" data-status="${st.status}">` +
        `<strong>${escHtml(st.title)}</strong> <span class="${cls}">${escHtml(statusText)}</span>` +
        `<div class="v3-meta">${escHtml(st.note)}</div>` +
        (st.action !== undefined ? `<code class="rescue-action">${escHtml(st.action)}</code>` : '') +
        `</li>`
    }).join('')
    parts.push(section(
      'plan',
      t.plan,
      `<ul class="rescue-steps">${stepsHtml}</ul><div class="v3-meta">${escHtml(t.stepsDataOnly)}</div>`,
    ))

    // ⑥ 对账：warnings 优先；ratioDelta 固定标明跨机恢复对比，绝不表述为抢出成效
    const deltaBits: string[] = []
    if (parsed.waterline.ratioDelta !== undefined) deltaBits.push(`ratioDelta ${fmtNum(parsed.waterline.ratioDelta)}`)
    if (parsed.waterline.totalDelta !== undefined) deltaBits.push(`totalDelta ${fmtNum(parsed.waterline.totalDelta)}`)
    const deltaHtml = parsed.hasDelta
      ? `<div class="rescue-delta"><span class="rescue-warn">${escHtml(t.crossMachine)}</span>：${escHtml(deltaBits.join(' · '))}</div>`
      : ''
    parts.push(section(
      'diff',
      t.diff,
      listHtml(parsed.warnings, 'rescue-warn-list') +
      listHtml(parsed.lost, 'rescue-lost-list') +
      deltaHtml +
      `<div class="rescue-delta-note">${escHtml(t.deltaNote)}</div>`,
    ))

    parts.push(`<div class="rescue-boundary">${escHtml(t.boundary)}</div>`)
    parts.push('</div>')
    return parts.join('')
  } catch {
    return placeholderHtml(lang)
  }
}

// --------------------------------------------------------------------------- Markdown 渲染

function mdText(v: unknown): string {
  return sanitizeRescueText(v, 600).replace(/([\\`*_\[\]<>|])/g, '\\$1').replace(/^#/, '\\#')
}

/** 同内容 Markdown（可导出/可截图）；异常 → 诚实占位，绝不 throw。 */
export function rescueReportMarkdown(snapshot: unknown, diff: unknown, opts?: unknown): string {
  const lang = langOf(opts)
  const t = labelsOf(lang)
  try {
    const o = isObj(opts) ? opts : {}
    const parsed = parseRescueDiff(diff)
    const wv = waterlineView(readWaterline(snapshot), t)
    const six = readSix(o)
    const steps = readPlan(readKey(o, 'plan'), t)
    const elapsed = finiteNonNeg(readKey(o, 'elapsedMs'))
    const id = sanitizeRescueText(readKey(o, 'id'), 60)
    const synced = readKey(o, 'synced')
    const lines: string[] = []

    lines.push(`## ${mdText(t.title)}${id !== '' ? ` · ${mdText(t.idLabel)} ${mdText(id)}` : ''}`, '')
    lines.push(`### ${mdText(t.waterline)}`, `- ${mdText(wv.value)}（${mdText(wv.source)}）`, '')
    lines.push(`### ${mdText(t.six)}`)
    for (const k of SIX_KEYS) lines.push(`- ${mdText(t.sixLabels[k])}：${mdText(six[k])}`)
    lines.push('')
    lines.push(
      `### ${mdText(t.elapsed)}`,
      `- ${elapsed !== undefined ? `${mdText(fmtNum(elapsed))} ms` : mdText(t.notMeasured)}（${mdText(t.uiTiming)}）`,
      '',
    )
    const snapHash = isHex64(readKey(isObj(snapshot) ? snapshot : {}, 'checksum'))
    const hashes: string[] = []
    if (snapHash !== undefined) hashes.push(`snapshot ${shortHash(snapHash)}`)
    if (parsed.checksum.before !== undefined) hashes.push(`before ${shortHash(parsed.checksum.before)}`)
    if (parsed.checksum.after !== undefined) hashes.push(`after ${shortHash(parsed.checksum.after)}`)
    const match = parsed.checksum.match
    const verifyStatus = match === true ? t.matchYes : match === false ? t.matchNo : t.notCompared
    const syncLine = typeof synced === 'boolean' ? ` (${mdText(t.syncedLabel)}: ${mdText(synced ? t.syncOk : t.syncFail)})` : ''
    lines.push(
      `### ${mdText(t.verify)}`,
      `- ${mdText(verifyStatus)}${syncLine}`,
      `- ${mdText(hashes.length > 0 ? hashes.join(' · ') : t.noHash)}`,
      '',
    )
    lines.push(`### ${mdText(t.plan)}`, `- ${mdText(t.stepsDataOnly)}`)
    for (const st of steps) {
      const statusText = st.status === 'ready' ? t.ready : st.status === 'blocked' ? t.blocked : t.stepMissing
      lines.push(`${PLAN_IDS.indexOf(st.id) + 1}. ${mdText(st.title)} — ${mdText(statusText)}：${mdText(st.note)}`)
      if (st.action !== undefined) lines.push(`   - \`${mdText(st.action)}\``)
    }
    lines.push('')
    lines.push(`### ${mdText(t.diff)}`)
    for (const w of parsed.warnings) lines.push(`- ${mdText(t.warningsLabel)}：${mdText(w)}`)
    for (const l of parsed.lost) lines.push(`- ${mdText(t.lostLabel)}：${mdText(l)}`)
    if (parsed.hasDelta) {
      const bits: string[] = []
      if (parsed.waterline.ratioDelta !== undefined) bits.push(`ratioDelta ${fmtNum(parsed.waterline.ratioDelta)}`)
      if (parsed.waterline.totalDelta !== undefined) bits.push(`totalDelta ${fmtNum(parsed.waterline.totalDelta)}`)
      lines.push(`- ${mdText(t.crossMachine)}：${mdText(bits.join(' · '))}`)
    }
    lines.push(`- ${mdText(t.deltaNote)}`, '')
    lines.push(`> ${mdText(t.boundary)}`, '')
    return lines.join('\n')
  } catch {
    return `## ${mdText(t.title)}\n\n- ${mdText(t.notObtained)}\n- ${mdText(t.notMeasured)}\n- ${mdText(t.notCompared)}\n\n> ${mdText(t.boundary)}\n`
  }
}
