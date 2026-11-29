/**
 * 救生艇 2.0（0.3 旗舰 3）：跨 harness / 跨机器崩溃恢复的**可观测数据面**。
 *
 * 边界（硬性）：本模块只产出快照 / diff / 恢复指引 / 校验 / 崩溃信号这五份数据，
 * **不做实际进程抓取、不注册任何工具名、不落盘、不接网络**——那是 server.ts 接线层的事。
 * 五个入口全是纯函数：零新依赖（仅 node:crypto 的 sha256）、全程 typeof 防御、
 * fail-open（任何失败返回 { ok: false, error }，绝不 throw）、输入结构性类型自包含。
 *
 * 诚实纪律（docs/PLAN-0.3.md 旗舰 3）：水位/压缩数/harness/machine/sessionId
 * 任一拿不到就**字段缺席 + missing 说明**，绝不写假基线、绝不编比率。
 * checksum 只对确定性内容（固定键序 + 排序后的 missing）sha256，故同输入同摘要，
 * 跨机比的就是这串摘要，不比本地路径、不比时间戳以外的环境噪声。
 *
 * @module dsh-takeover/lifeboat2
 */
import { createHash } from 'node:crypto'

/** 统一返回契约：ok:true 携带实体，ok:false 只带中文 error（fail-open，绝不抛） */
export type LifeboatOk<T> = { ok: true } & T
export type LifeboatErr = { ok: false; error: string }
export type LifeboatResult<T> = LifeboatOk<T> | LifeboatErr

export const RESCUE_SNAPSHOT_SCHEMA = 'lifeboat2/rescue-snapshot' as const

/** token 用量：只保留调用方确实给出的有限非负数；缺席即字段不出现 */
export type RescueUsage = {
  totalTokens?: number
  inputTokens?: number
  outputTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
}

/** 水位：usage（分子）/ window（广告窗口，分母）/ ratio（派生比率，三者可各自缺席） */
export type RescueWaterline = {
  usage?: RescueUsage
  window?: number
  ratio?: number
}

type SnapshotCore = {
  schema: typeof RESCUE_SNAPSHOT_SCHEMA
  version: 1
  waterline: RescueWaterline
  compactionCount?: number
  harness?: string
  machine?: string
  sessionId?: string
  capturedAt: string
  /** 缺席/降级的数据说明（中文，排序后参与 checksum） */
  missing: string[]
}

/** 规范救援快照：checksum 是对 core 的确定性 sha256，不含自身 */
export type RescueSnapshot = SnapshotCore & { checksum: string }

/** 读快照时的宽松视图：缺 checksum 也允许读，由调用方如实降级 */
type SnapshotView = SnapshotCore & { checksum?: string }

// --------------------------------------------------------------------------- 基础防御

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** getter 抛错与「值不可用」同路降级（照 contexthealth.ts:readKey 口径） */
function readKey(obj: Record<string, unknown>, key: string): unknown {
  try {
    return obj[key]
  } catch {
    return undefined
  }
}

/**
 * 字符串消毒：剥控制字符（含 \0/\n/ANSI ESC）、折叠空白、trim、限长。
 * 消毒后为空一律视为缺席——绝不把垃圾串写进快照或恢复命令。
 */
function sanitize(v: unknown, max = 160): string | undefined {
  if (typeof v !== 'string') return undefined
  const cleaned = v.replace(/[\x00-\x1F\x7F-\x9F]/g, ' ').replace(/\s+/g, ' ').trim()
  if (cleaned === '') return undefined
  return cleaned.length > max ? cleaned.slice(0, max) : cleaned
}

function finiteNonNeg(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined
}

function readUsage(v: unknown): RescueUsage | undefined {
  if (typeof v === 'number') {
    const n = finiteNonNeg(v)
    return n === undefined ? undefined : { totalTokens: n }
  }
  if (!isObj(v)) return undefined
  const out: RescueUsage = {}
  for (const key of ['totalTokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'] as const) {
    const n = finiteNonNeg(readKey(v, key))
    if (n !== undefined) out[key] = n
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/** totalTokens 在场优先；否则按 disjoint 口径求和（cacheRead/Write 与 output 不重叠） */
function tokensOf(u: RescueUsage | undefined): number | undefined {
  if (!u) return undefined
  if (u.totalTokens !== undefined) return u.totalTokens
  const parts = [u.inputTokens, u.cacheReadTokens, u.cacheWriteTokens, u.outputTokens]
  const present = parts.filter((n): n is number => n !== undefined)
  return present.length > 0 ? present.reduce((a, b) => a + b, 0) : undefined
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
}

function fail(error: string): LifeboatErr {
  return { ok: false, error: sanitize(error, 300) ?? '未知错误' }
}

// --------------------------------------------------------------------------- checksum

/**
 * 确定性载荷：固定键序 + usage 固定键序 + missing 排序；缺席字段统一 null。
 * 不放入任何环境噪声（进程、路径、随机量），故同输入跨机同摘要。
 */
function canonicalOf(core: SnapshotCore): string {
  const u = core.waterline.usage
  return JSON.stringify({
    schema: core.schema,
    version: core.version,
    usage: u
      ? {
          totalTokens: u.totalTokens ?? null,
          inputTokens: u.inputTokens ?? null,
          outputTokens: u.outputTokens ?? null,
          cacheReadTokens: u.cacheReadTokens ?? null,
          cacheWriteTokens: u.cacheWriteTokens ?? null,
        }
      : null,
    window: core.waterline.window ?? null,
    ratio: core.waterline.ratio ?? null,
    compactionCount: core.compactionCount ?? null,
    harness: core.harness ?? null,
    machine: core.machine ?? null,
    sessionId: core.sessionId ?? null,
    capturedAt: core.capturedAt,
    missing: [...core.missing].sort(),
  })
}

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

// --------------------------------------------------------------------------- 读快照（供 diff / plan / verify）

function readSnapshot(v: unknown): SnapshotView | null {
  if (!isObj(v) || v['schema'] !== RESCUE_SNAPSHOT_SCHEMA) return null
  const waterlineRaw = v['waterline']
  const waterline: RescueWaterline = {}
  if (isObj(waterlineRaw)) {
    const usage = readUsage(readKey(waterlineRaw, 'usage'))
    if (usage) waterline.usage = usage
    const window = finiteNonNeg(readKey(waterlineRaw, 'window'))
    if (window !== undefined) waterline.window = window
    const ratio = finiteNonNeg(readKey(waterlineRaw, 'ratio'))
    if (ratio !== undefined) waterline.ratio = ratio
  }
  const core: SnapshotCore = {
    schema: RESCUE_SNAPSHOT_SCHEMA,
    version: 1,
    waterline,
    capturedAt: sanitize(v['capturedAt'], 40) ?? '',
    missing: Array.isArray(v['missing'])
      ? v['missing'].filter((m): m is string => typeof m === 'string').map((m) => sanitize(m, 200) ?? '').filter(Boolean)
      : [],
  }
  const compactionCount = finiteNonNeg(v['compactionCount'])
  if (compactionCount !== undefined) core.compactionCount = compactionCount
  const harness = sanitize(v['harness'])
  if (harness !== undefined) core.harness = harness
  const machine = sanitize(v['machine'])
  if (machine !== undefined) core.machine = machine
  const sessionId = sanitize(v['sessionId'])
  if (sessionId !== undefined) core.sessionId = sessionId

  const out: SnapshotView = core
  const checksum = sanitize(v['checksum'], 64)
  if (checksum !== undefined) out.checksum = checksum
  return out
}

// --------------------------------------------------------------------------- 1. capture

/** capture 输入：全部 unknown，强制防御解析；capturedAt 可注入以保证确定性 */
export type CaptureRescueInput = {
  usage?: unknown
  contextWindow?: unknown
  compactionCount?: unknown
  harness?: unknown
  machine?: unknown
  sessionId?: unknown
  capturedAt?: unknown
  /**
   * 显式水位占比（0.3-F3 接线扩展）：预警链（contexthealth 探针报告）手里只有
   * **派生比率**（ratio），没有 usage/window 原始量——由比率反推 usage/window 即造数，
   * 故本入参只收调用方如实给出的比率本身：派生比率（usage÷window）可得时**派生优先**，
   * 派生不可得且本值是有限非负数时才采信入参写进 waterline.ratio；两者都缺照样缺席
   * + missing 注明。绝不因本入参在场就回填 usage / contextWindow。
   */
  ratio?: unknown
}

function readCapturedAt(raw: unknown, missing: string[]): string {
  let parsed: number | undefined
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) parsed = raw
  else if (typeof raw === 'string') {
    const s = sanitize(raw, 40)
    if (s !== undefined) {
      const t = Date.parse(s)
      if (Number.isFinite(t)) parsed = t
    }
  }
  if (parsed !== undefined) {
    try {
      return new Date(parsed).toISOString()
    } catch {
      // 落到当前时间分支
    }
  }
  missing.push(
    raw === undefined
      ? 'capturedAt 未提供：以当前时间代替（非快照事实，校验和含该时间戳）'
      : 'capturedAt 无法解析：以当前时间代替（非快照事实）',
  )
  return new Date().toISOString()
}

/** 捕获规范救援快照（纯函数，不抓进程、不读文件） */
export function captureRescueSnapshot(input: unknown): LifeboatResult<{ snapshot: RescueSnapshot }> {
  try {
    if (!isObj(input)) return fail('captureRescueSnapshot 需要结构性对象输入')

    const missing: string[] = []
    const usage = readUsage(readKey(input, 'usage'))
    if (!usage) missing.push('usage 缺席：无可信 token 计数，不编造水位分子')
    const window = finiteNonNeg(readKey(input, 'contextWindow'))
    if (window === undefined) missing.push('contextWindow 缺席：无广告窗口，不编造分母')
    const total = tokensOf(usage)
    // 显式 ratio（0.3-F3）：派生优先；派生不可得时采信调用方如实给的比率，不反推分子分母
    const explicitRatio = finiteNonNeg(readKey(input, 'ratio'))
    const ratio = total !== undefined && window !== undefined && window > 0 ? total / window : explicitRatio
    if (ratio === undefined) missing.push('ratio 缺席：usage 或窗口不可用，不编造比率')

    const compactionCount = finiteNonNeg(readKey(input, 'compactionCount'))
    if (compactionCount === undefined) missing.push('compactionCount 缺席：未提供压缩次数')

    const harness = sanitize(readKey(input, 'harness'))
    if (harness === undefined) missing.push('harness 缺席：未提供 harness 标识')
    const machine = sanitize(readKey(input, 'machine'))
    if (machine === undefined) missing.push('machine 缺席：未提供机器标识')
    const sessionId = sanitize(readKey(input, 'sessionId'))
    if (sessionId === undefined) missing.push('sessionId 缺席：未提供会话标识')

    const capturedAt = readCapturedAt(readKey(input, 'capturedAt'), missing)

    const waterline: RescueWaterline = {}
    if (usage) waterline.usage = usage
    if (window !== undefined) waterline.window = window
    if (ratio !== undefined) waterline.ratio = ratio

    const core: SnapshotCore = {
      schema: RESCUE_SNAPSHOT_SCHEMA,
      version: 1,
      waterline,
      capturedAt,
      missing: missing.sort(),
    }
    if (compactionCount !== undefined) core.compactionCount = compactionCount
    if (harness !== undefined) core.harness = harness
    if (machine !== undefined) core.machine = machine
    if (sessionId !== undefined) core.sessionId = sessionId

    return { ok: true, snapshot: { ...core, checksum: sha256(canonicalOf(core)) } }
  } catch (err) {
    return fail(`捕获救援快照失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- 2. diff

export type RescueDiff = {
  schema: 'lifeboat2/rescue-diff'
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
  compaction: {
    before?: number
    after?: number
    countDelta?: number
    /** 压缩次数增加且两测水位都在场且下降时的净削减 token 数 */
    lostTokens?: number
  }
  /** 「丢了什么」清单：完整性、水位、压缩、字段缺席，全部中文可读 */
  lost: string[]
  /** 非丢失类异常（跨 harness / 跨机器等） */
  warnings: string[]
}

/** 恢复前后 diff：水位变化 / 压缩丢了多少 / 校验和是否一致 */
export function diffRescueSnapshots(before: unknown, after: unknown): LifeboatResult<{ diff: RescueDiff }> {
  try {
    const b = readSnapshot(before)
    const a = readSnapshot(after)
    if (!b) return fail('before 不是可识别的救生艇快照（schema 不匹配）')
    if (!a) return fail('after 不是可识别的救生艇快照（schema 不匹配）')

    const lost: string[] = []
    const warnings: string[] = []
    const checksum: RescueDiff['checksum'] = {}
    if (b.checksum !== undefined) checksum.before = b.checksum
    if (a.checksum !== undefined) checksum.after = a.checksum
    // 自洽性：按字段重算与自带 checksum 比对（判断内容是否被改过）
    if (b.checksum !== undefined) checksum.beforeValid = sha256(canonicalOf(b)) === b.checksum.toLowerCase()
    if (a.checksum !== undefined) checksum.afterValid = sha256(canonicalOf(a)) === a.checksum.toLowerCase()
    // 篡改检测独立于 match：浅拷贝改字段时两侧自带 checksum 字符串相同（match=true），
    // 但被改那侧重算必不符——这种「字符串没变、内容已变」恰恰是最隐蔽的篡改，必须报。
    if (checksum.beforeValid === false || checksum.afterValid === false) {
      lost.push('校验和不一致：至少一侧字段与自带 checksum 不符，内容可能被改动')
    }
    if (b.checksum !== undefined && a.checksum !== undefined) {
      checksum.match = b.checksum.toLowerCase() === a.checksum.toLowerCase()
      if (!checksum.match && checksum.beforeValid !== false && checksum.afterValid !== false) {
        warnings.push('前后 checksum 不同（两侧各自自洽；时间戳/水位变化属预期）')
      }
    } else {
      warnings.push('至少一侧缺 checksum，完整性无法比对')
      lost.push('校验和证据缺席：无法证明恢复前后内容一致')
    }

    const waterline: RescueDiff['waterline'] = {}
    const bTotal = tokensOf(b.waterline.usage)
    const aTotal = tokensOf(a.waterline.usage)
    if (b.waterline.ratio !== undefined) waterline.beforeRatio = b.waterline.ratio
    if (a.waterline.ratio !== undefined) waterline.afterRatio = a.waterline.ratio
    if (bTotal !== undefined) waterline.beforeTotal = bTotal
    if (aTotal !== undefined) waterline.afterTotal = aTotal
    if (b.waterline.window !== undefined) waterline.beforeWindow = b.waterline.window
    if (a.waterline.window !== undefined) waterline.afterWindow = a.waterline.window
    if (b.waterline.ratio !== undefined && a.waterline.ratio !== undefined) {
      waterline.ratioDelta = a.waterline.ratio - b.waterline.ratio
      if (waterline.ratioDelta < 0) lost.push(`水位回落 ${fmt(-waterline.ratioDelta)}（上下文被削减/释放）`)
    }
    if (bTotal !== undefined && aTotal !== undefined) {
      waterline.totalDelta = aTotal - bTotal
    } else {
      warnings.push('至少一侧缺 usage，token 净变化无法量化')
    }

    const compaction: RescueDiff['compaction'] = {}
    if (b.compactionCount !== undefined) compaction.before = b.compactionCount
    if (a.compactionCount !== undefined) compaction.after = a.compactionCount
    if (b.compactionCount !== undefined && a.compactionCount !== undefined) {
      compaction.countDelta = a.compactionCount - b.compactionCount
      if (compaction.countDelta > 0) {
        const shed = bTotal !== undefined && aTotal !== undefined ? bTotal - aTotal : undefined
        if (shed !== undefined && shed > 0) {
          compaction.lostTokens = shed
          lost.push(`压缩新增 ${compaction.countDelta} 次，水位净削减 ${shed} tokens（压缩丢失量）`)
        } else if (shed !== undefined) {
          lost.push(`压缩新增 ${compaction.countDelta} 次，但水位未下降，未观测到净丢失`)
        } else {
          lost.push(`压缩新增 ${compaction.countDelta} 次，但水位数据不足，压缩丢失量无法量化（不编数）`)
          warnings.push('压缩增量存在，但 before/after 缺 usage，丢失量无法量化')
        }
      } else if (compaction.countDelta < 0) {
        warnings.push('after 压缩次数少于 before（可能换了会话基线），请人工核对')
      }
    } else {
      warnings.push('至少一侧缺 compactionCount，压缩增量无法比对')
    }

    // 「丢了什么」也要点名缺席字段（after 相对 before 的事实缺失）
    for (const [label, present] of [
      ['harness', a.harness !== undefined],
      ['machine', a.machine !== undefined],
      ['sessionId', a.sessionId !== undefined],
    ] as const) {
      if (present === false) lost.push(`字段丢失：after 缺 ${label}`)
    }
    if (b.harness !== undefined && a.harness !== undefined && b.harness !== a.harness) {
      warnings.push(`harness 变化：${b.harness} → ${a.harness}（跨 harness 恢复需复核语义）`)
    }
    if (b.machine !== undefined && a.machine !== undefined && b.machine !== a.machine) {
      warnings.push(`machine 变化：${b.machine} → ${a.machine}（跨机器恢复需复核环境）`)
    }
    if (b.sessionId !== undefined && a.sessionId !== undefined && b.sessionId !== a.sessionId) {
      warnings.push('sessionId 变化：两份快照来自不同会话，不可当同一会话的前后态')
    }

    return {
      ok: true,
      diff: {
        schema: 'lifeboat2/rescue-diff',
        checksum,
        waterline,
        compaction,
        lost,
        warnings,
      },
    }
  } catch (err) {
    return fail(`比对救援快照失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- 3. recovery plan

/** 恢复提示：repoUrl / 基线 ref 只能来自用户或交接卡，本模块绝不猜 */
export type RecoveryHints = {
  repoUrl?: unknown
  ref?: unknown
  workdir?: unknown
  testCommand?: unknown
}

export type RecoveryStep = {
  id: 'clone' | 'checkout' | 'apply' | 'test'
  title: string
  status: 'ready' | 'blocked'
  /** 可执行命令/动作，仅在数据齐备时给出；blocked 步骤一律无 action */
  action?: string
  /** 中文说明：齐备说依据，缺字段说为何不编 */
  note: string
}

/** 安全相对目录：拒绝绝对路径 / 盘符 / .. 穿越（照 envbackup.ts:validateRelPath） */
function safeWorkdir(v: unknown): string | undefined {
  const s = sanitize(v, 200)
  if (s === undefined) return undefined
  const norm = s.split('\\').join('/')
  if (norm.startsWith('/') || /^[a-zA-Z]:/.test(norm)) return undefined
  if (norm.split('/').some((seg) => seg === '..')) return undefined
  return norm
}

/** 四步确定性恢复指引：clone → checkout → apply → test */
export function buildRecoveryPlan(snapshot: unknown, hints?: unknown): LifeboatResult<{
  plan: {
    schema: 'lifeboat2/recovery-plan'
    steps: RecoveryStep[]
    blockedCount: number
    context: { harness?: string; machine?: string; sessionId?: string; capturedAt: string; checksum?: string }
    notes: string[]
  }
}> {
  try {
    const s = readSnapshot(snapshot)
    if (!s) return fail('buildRecoveryPlan 需要可识别的救生艇快照')
    const h = isObj(hints) ? hints : {}
    const notes: string[] = []

    const repoUrl = sanitize(readKey(h, 'repoUrl'), 300)
    const ref = sanitize(readKey(h, 'ref'), 160)
    const workdir = safeWorkdir(readKey(h, 'workdir'))
    if (readKey(h, 'workdir') !== undefined && workdir === undefined) {
      notes.push('workdir 未提供或不安全（绝对路径/盘符/.. 穿越），已忽略，不写入 clone 命令')
    }
    const testCommand = sanitize(readKey(h, 'testCommand'), 160) ?? 'npm run check'

    const steps: RecoveryStep[] = []

    if (repoUrl !== undefined) {
      steps.push({
        id: 'clone',
        title: '克隆仓库',
        status: 'ready',
        action: `git clone ${repoUrl}${workdir !== undefined ? ` ${workdir}` : ''}`,
        note: '远端地址与目录来自用户/交接提示，未编造',
      })
    } else {
      steps.push({
        id: 'clone',
        title: '克隆仓库',
        status: 'blocked',
        note: '缺 repoUrl（快照与提示均未提供）：不编造远端地址，请从交接卡或用户补齐后再 clone',
      })
    }

    if (ref !== undefined) {
      steps.push({
        id: 'checkout',
        title: '检出基线',
        status: 'ready',
        action: `git checkout ${ref}`,
        note: '基线 ref 来自交接卡/提示，未编造 commit 或分支',
      })
    } else {
      steps.push({
        id: 'checkout',
        title: '检出基线',
        status: 'blocked',
        note: '缺基线 ref（commit/分支/tag）：不写假基线，请补齐后 checkout',
      })
    }

    if (s.sessionId !== undefined) {
      steps.push({
        id: 'apply',
        title: '应用交接卡',
        status: 'ready',
        action: `以 sessionId=${s.sessionId} 定位交接卡并落地${s.checksum !== undefined ? `（核对 checksum=${s.checksum}）` : ''}`,
        note: s.checksum !== undefined
          ? 'sessionId 与 checksum 均来自快照；落地动作由集成面执行，本模块不抓进程'
          : 'sessionId 来自快照；checksum 缺席，落地后需人工核对内容',
      })
    } else {
      steps.push({
        id: 'apply',
        title: '应用交接卡',
        status: 'blocked',
        note: '快照缺 sessionId：无法定位交接卡，不编造卡片标识',
      })
    }

    steps.push({
      id: 'test',
      title: '校验恢复结果',
      status: 'ready',
      action: testCommand,
      note: testCommand === 'npm run check'
        ? '使用本仓约定的校验命令作为兜底指引；目标项目命令不同请自行替换（本模块不探测环境）'
        : '校验命令来自调用方提示，未编造',
    })

    const context: {
      harness?: string
      machine?: string
      sessionId?: string
      capturedAt: string
      checksum?: string
    } = { capturedAt: s.capturedAt }
    if (s.harness !== undefined) context.harness = s.harness
    if (s.machine !== undefined) context.machine = s.machine
    if (s.sessionId !== undefined) context.sessionId = s.sessionId
    if (s.checksum !== undefined) context.checksum = s.checksum

    return {
      ok: true,
      plan: {
        schema: 'lifeboat2/recovery-plan',
        steps,
        blockedCount: steps.filter((st) => st.status === 'blocked').length,
        context,
        notes,
      },
    }
  } catch (err) {
    return fail(`生成恢复指引失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- 4. verify

/** 校验和比对：从快照字段重算摘要，再与给定期望值比对（不盲信快照自带 checksum） */
export function verifyChecksum(snapshot: unknown, expected: unknown): LifeboatResult<{
  match: boolean
  computed: string
  provided: string
  /** 快照自带 checksum 是否与按字段重算一致（false = 字段被改过） */
  storedMatchesComputed?: boolean
  reason: string
}> {
  try {
    const s = readSnapshot(snapshot)
    if (!s) return fail('verifyChecksum 需要可识别的救生艇快照')
    const provided = sanitize(expected, 64)
    if (provided === undefined || !/^[0-9a-f]{64}$/i.test(provided)) {
      return fail('expected 不是 64 位 hex 校验和，拒绝比对')
    }
    const computed = sha256(canonicalOf(s))
    const out: {
      match: boolean
      computed: string
      provided: string
      storedMatchesComputed?: boolean
      reason: string
    } = {
      match: provided.toLowerCase() === computed,
      computed,
      provided,
      reason: '',
    }
    if (s.checksum !== undefined) {
      out.storedMatchesComputed = s.checksum.toLowerCase() === computed
    }
    out.reason = out.match
      ? '校验和一致：快照内容与期望相符'
      : out.storedMatchesComputed === false
        ? '校验和不一致：快照字段与自带 checksum 已不匹配，内容可能被改动'
        : '校验和不一致：期望值与快照内容不符'
    return { ok: true, ...out }
  } catch (err) {
    return fail(`校验和比对失败：${err instanceof Error ? err.message : String(err)}`)
  }
}

// --------------------------------------------------------------------------- 5. crash signals

export type CrashSignalKind = 'max-tokens' | 'ghost-running' | 'compaction-failed'

export type CrashSignal = {
  kind: CrashSignalKind
  /** 事件在流中的下标（证据定位，非会话 seq，不编造） */
  at: number
  detail: string
  /** 消毒并截断的事件摘录（可能不存在） */
  evidence?: string
}

function firstString(values: unknown[]): string | undefined {
  for (const v of values) {
    const s = sanitize(v, 120)
    if (s !== undefined) return s
  }
  return undefined
}

function evidenceOf(e: Record<string, unknown>): string | undefined {
  try {
    const raw = JSON.stringify(e)
    if (typeof raw !== 'string') return undefined
    const clean = raw.replace(/[\x00-\x1F\x7F-\x9F]/g, ' ')
    return clean.length > 160 ? `${clean.slice(0, 160)}…` : clean
  } catch {
    return undefined
  }
}

function pushSignal(signals: CrashSignal[], kind: CrashSignalKind, at: number, detail: string, ev: Record<string, unknown>): void {
  const signal: CrashSignal = { kind, at, detail }
  const evidence = evidenceOf(ev)
  if (evidence !== undefined) signal.evidence = evidence
  signals.push(signal)
}

/** 从事件流识别崩溃信号：max-tokens 截断 / ghost running / compaction 失败 */
export function detectCrashSignals(events: unknown): LifeboatResult<{
  report: { schema: 'lifeboat2/crash-signals'; scanned: number; signals: CrashSignal[]; notes: string[] }
}> {
  try {
    if (!Array.isArray(events)) return fail('detectCrashSignals 需要事件数组')

    const signals: CrashSignal[] = []
    const notes: string[] = []
    let skipped = 0
    let lastRunning = -1

    for (let i = 0; i < events.length; i++) {
      const raw = events[i]
      if (!isObj(raw)) {
        skipped++
        continue
      }
      const type = sanitize(readKey(raw, 'type'), 120) ?? ''
      const dataRaw = readKey(raw, 'data')
      const data = isObj(dataRaw) ? dataRaw : undefined
      const reason = firstString([
        readKey(raw, 'reason'), readKey(raw, 'stopReason'), readKey(raw, 'finishReason'),
        data ? readKey(data, 'reason') : undefined,
        data ? readKey(data, 'stopReason') : undefined,
        data ? readKey(data, 'finishReason') : undefined,
      ])

      // ① max-tokens 截断：显式 reason，或事件类型自带 max_tokens/turn/end 语义
      const truncated = reason !== undefined && /max[\s_-]*tokens|max[\s_-]*output|token\s*limit|length/i.test(reason)
      if (truncated) {
        pushSignal(signals, 'max-tokens', i, `输出被 max-tokens 截断（reason=${reason}）`, raw)
      }

      // ② compaction 失败：compact/replace/summarize 语义 + 失败标记
      const compactish = /compact|replace|summari/i.test(type) ||
        (data !== undefined && /compact|replace|summari/i.test(firstString([readKey(data, 'action'), readKey(data, 'op')]) ?? ''))
      const failed =
        raw['ok'] === false || (data !== undefined && data['ok'] === false) ||
        /fail|error|abort/i.test(
          `${firstString([readKey(raw, 'status'), readKey(raw, 'state')]) ?? ''} ` +
          (data ? `${firstString([readKey(data, 'status'), readKey(data, 'state')]) ?? ''}` : ''),
        ) ||
        isObj(readKey(raw, 'error')) || (data !== undefined && isObj(readKey(data, 'error'))) ||
        /fail|error/i.test(type)
      if (compactish && failed) {
        pushSignal(signals, 'compaction-failed', i, `压缩/替换事件失败（type=${type || '未标注'}）`, raw)
      }

      // ③ ghost running：running 之后直到流尾没有终止事件
      const status = firstString([
        readKey(raw, 'status'), readKey(raw, 'state'),
        data ? readKey(data, 'status') : undefined,
        data ? readKey(data, 'state') : undefined,
      ])
      if (/^(running|active|in_progress|streaming)$/i.test(status ?? '') || /\/(start|running)$/.test(type)) {
        lastRunning = i
      } else if (lastRunning >= 0) {
        const terminal = /^(idle|done|complete|completed|end|ended|finished|error|failed|aborted|stopped)$/i.test(status ?? '') ||
          /(^|\/)(end|done|complete|error|abort|stop)($|\/)/i.test(type)
        if (terminal) lastRunning = -1
      }
    }

    if (lastRunning >= 0) {
      pushSignal(signals, 'ghost-running', lastRunning, `事件 #${lastRunning} 标记 running 后至流尾无终止事件（幽灵运行中）`,
        isObj(events[lastRunning]) ? events[lastRunning] as Record<string, unknown> : {})
    }
    if (skipped > 0) notes.push(`事件流含 ${skipped} 条非对象条目，已跳过（fail-open）`)
    if (signals.length === 0) notes.push('未识别到崩溃信号（不代表会话健康，仅表示本组规则未命中）')

    signals.sort((x, y) => x.at - y.at || x.kind.localeCompare(y.kind))
    return {
      ok: true,
      report: { schema: 'lifeboat2/crash-signals', scanned: events.length, signals, notes },
    }
  } catch (err) {
    return fail(`崩溃信号识别失败：${err instanceof Error ? err.message : String(err)}`)
  }
}
