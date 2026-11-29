/**
 * 可操作恢复卡（0.3 旗舰 3 救生艇 2.0 接线）：把 lifeboat2 数据面接到预警链的
 * **组合层**——contextHealth 预警态（warn/critical）或取件核验异常（lifecycle
 * stage=pickup 闭集理由）时，按需产出一张可操作恢复卡：崩溃信号（detectCrashSignals）
 * + 规范快照（captureRescueSnapshot，含确定性 checksum）+ 校验（verifyChecksum）
 * + 四步恢复指引（buildRecoveryPlan）。
 *
 * 挂点（docs/PLAN-0.3.md 旗舰 3 + 集成裁定）：不新增端点名，卡挂在既有
 * state / decision 两个展开位——GET /dsh-takeover/state?sessionId=…&recovery=1
 * 展开 state.recoveryCard；GET /dsh-takeover/v3/decision 响应附 recovery 字段。
 * 面板决策条 / 设置卡消费端零新端点。
 *
 * 一等约束（与 lifeboat2 / contexthealth 同纪律）：
 * 1. **fail-open**：纯函数、零 IO、全程 typeof 防御 + 顶层 try/catch，绝不 throw；
 *    辅助面异常绝不拦真实动作——本模块只被读侧展开位调用，任何失败都变成
 *    「字段缺省 / unknowns 注明」，不拦截取件、不拦截接管。
 * 2. **数据缺席显式 unknown，绝不编信号**：事件流缺席 → 信号扫描未执行；
 *    校验和未比对 → 缺席注明；repoUrl / ref / workdir 缺席 → buildRecoveryPlan
 *    原生 blocked 步骤（不编造远端与基线）。快照侧缺口由 captureRescueSnapshot
 *    的 missing[] 承载，本模块不重复、不改写。
 * 3. **触发闸闭集**：预警 = level ∈ {warn, critical}；取件异常 = 消毒后非空的
 *    异常证据 ≥1 条（证据由调用方从 lifecycle 台账读出，本模块不碰盘）。
 *    两者都不成立 → { ok: true, card: null }（按需 = 未触发不出卡，字段缺省即
 *    响应零变化）。健康报告形态不可识别按「非预警」处理，不猜级别。
 * 4. **输入结构性自包含**：只 import lifeboat2（组合目标本身）；health /
 *    events / pickupAnomalies 全部 unknown 防御解析，与 contexthealth 的
 *    ContexthealthReport 形态松耦合（多退少补）。
 *
 * @module dsh-takeover/recovery-card
 */
import {
  buildRecoveryPlan,
  captureRescueSnapshot,
  detectCrashSignals,
  verifyChecksum,
  type RescueSnapshot,
} from './lifeboat2.ts'

/** 统一返回契约（lifeboat2 同款）：ok:true 携带实体，ok:false 只带中文 error */
export type RecoveryCardResult =
  | { ok: true; card: RecoveryCardValue | null; note?: string }
  | { ok: false; error: string }

/** 恢复卡触发原因闭集 */
export type RecoveryCardTrigger = 'context-warning' | 'pickup-anomaly' | 'both'

/** 快照水印占比可核对的最短形态（透传 captureRescueSnapshot 的规范快照） */
export type RecoveryCardValue = {
  schema: 'lifeboat2/recovery-card'
  version: 1
  /** 触发原因（闭集）：预警态 / 取件异常 / 两者 */
  trigger: RecoveryCardTrigger
  /** 预警级别透传（contexthealth 四态闭集；健康报告缺席/不可识别 = unknown） */
  level: 'ok' | 'warn' | 'critical' | 'unknown'
  /** 触发依据（中文一句话：级别 / 比率 / 异常证据计数） */
  basis: string
  /** 上游预警依据原文透传（contexthealth basis；消毒截断，缺席不带字段） */
  healthBasis?: string
  /** 崩溃信号（lifeboat2.detectCrashSignals 输出；未执行/失败 = 空数组 + unknowns 注明） */
  signals: Array<{ kind: string; at: number; detail: string; evidence?: string }>
  /** 规范救援快照（现场捕获或透传既有快照；含确定性 checksum 与 missing[]）。
   * 仅快照捕获极端失败才缺席（unknowns 注明——不编造假快照） */
  snapshot?: RescueSnapshot
  /** 校验和比对结果：仅当调用方给出期望值时在场（verifyChecksum 结果去 ok 信封） */
  checksumVerify?: {
    match: boolean
    computed: string
    provided: string
    storedMatchesComputed?: boolean
    reason: string
  }
  /** 四步恢复指引（buildRecoveryPlan 透传；无快照的极端失败缺席 + unknowns 注明） */
  plan?: {
    schema: 'lifeboat2/recovery-plan'
    steps: Array<{
      id: 'clone' | 'checkout' | 'apply' | 'test'
      title: string
      status: 'ready' | 'blocked'
      action?: string
      note: string
    }>
    blockedCount: number
    context: { harness?: string; machine?: string; sessionId?: string; capturedAt: string; checksum?: string }
    notes: string[]
  }
  /** 数据缺口与降级说明（中文，显式 unknown——缺席的原因，绝不编信号） */
  unknowns: string[]
}

/** 取件核验异常闭集理由（lifecycle.jsonl stage=pickup 的三类核验脱节；与 tools.ts 取侧落账同源） */
export const PICKUP_ANOMALY_REASONS = ['drift_mismatch', 'git_unavailable', 'sig_tampered'] as const

/** 输入形态（全部字段可缺省 unknown 防御解析；capturedAt 可注入保证确定性） */
export type RecoveryCardInput = {
  /** contexthealth 探针报告（level/basis/triggers/ratio；结构松耦合多退少补） */
  health?: unknown
  /** 会话事件流（contexthealth.sessionEventsOf 的只读视图；detectCrashSignals 消费） */
  events?: unknown
  /** 取件核验异常证据清单（string[]，调用方从 lifecycle 台账读出并消毒） */
  pickupAnomalies?: unknown
  /** 既有规范快照（透传复用；缺省现场捕获） */
  snapshot?: unknown
  /** 期望校验和（verifyChecksum 用；64 位 hex 才受理，缺席不比对） */
  expectedChecksum?: unknown
  /** 恢复提示（repoUrl/ref/workdir/testCommand，原样透传 buildRecoveryPlan） */
  hints?: unknown
  sessionId?: unknown
  machine?: unknown
  harness?: unknown
  capturedAt?: unknown
}

// --------------------------------------------------------------------------- 基础防御（contexthealth 同口径）

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** getter 抛错与「值不可用」同路降级 */
function readKey(obj: Record<string, unknown>, key: string): unknown {
  try {
    return obj[key]
  } catch {
    return undefined
  }
}

/** 字符串消毒：剥控制字符、折叠空白、trim、限长；空串视为缺席 */
function sanitize(v: unknown, max = 200): string | undefined {
  if (typeof v !== 'string') return undefined
  const cleaned = v.replace(/[\x00-\x1F\x7F-\x9F]/g, ' ').replace(/\s+/g, ' ').trim()
  if (cleaned === '') return undefined
  return cleaned.length > max ? cleaned.slice(0, max) : cleaned
}

function fail(error: string): RecoveryCardResult {
  return { ok: false, error: sanitize(error, 300) ?? '未知错误' }
}

/** 预警级别闭集判定：contexthealth 四态之外的形态一律 unknown（不猜级别） */
function levelOf(health: Record<string, unknown> | null): 'ok' | 'warn' | 'critical' | 'unknown' {
  if (health === null) return 'unknown'
  const lv = readKey(health, 'level')
  return lv === 'ok' || lv === 'warn' || lv === 'critical' || lv === 'unknown' ? lv : 'unknown'
}

/** 取件异常证据清单：消毒逐条、滤空、封顶 20 条（长尾不放大卡面） */
function anomaliesOf(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  const seen = new Set<string>()
  for (const item of raw.slice(0, 50)) {
    const s = sanitize(item, 200)
    if (s === undefined || seen.has(s)) continue
    seen.add(s)
    out.push(s)
    if (out.length >= 20) break
  }
  return out
}

// --------------------------------------------------------------------------- 主入口

/**
 * 组装可操作恢复卡（纯函数，绝不 throw）。
 * 未触发（非预警且无取件异常）→ { ok: true, card: null }（按需不出卡）。
 */
export function buildRecoveryCard(input: unknown): RecoveryCardResult {
  try {
    if (!isObj(input)) return fail('buildRecoveryCard 需要结构性对象输入')

    // ① 触发闸（闭集）：预警态或取件异常二者其一，否则按需不出卡
    const healthRaw = readKey(input, 'health')
    const health = isObj(healthRaw) ? healthRaw : null
    const level = levelOf(health)
    const warning = level === 'warn' || level === 'critical'
    const anomalies = anomaliesOf(readKey(input, 'pickupAnomalies'))
    const pickupHit = anomalies.length > 0
    if (!warning && !pickupHit) {
      return {
        ok: true,
        card: null,
        note:
          level === 'unknown' && health !== null
            ? '未触发恢复卡：健康报告形态不可识别（不猜级别），且无取件核验异常证据'
            : '未触发恢复卡：contextHealth 非预警态且无取件核验异常证据',
      }
    }
    const trigger: RecoveryCardTrigger = warning && pickupHit ? 'both' : warning ? 'context-warning' : 'pickup-anomaly'

    // ② 崩溃信号（lifeboat2.detectCrashSignals）：事件流缺席/不可识别显式注明，不编信号
    const signals: RecoveryCardValue['signals'] = []
    const unknowns: string[] = []
    const eventsRaw = readKey(input, 'events')
    if (eventsRaw === undefined) {
      unknowns.push('事件流缺席：崩溃信号扫描未执行（不编造信号）')
    } else {
      const detected = detectCrashSignals(eventsRaw)
      if (detected.ok) {
        for (const s of detected.report.signals) {
          const item: RecoveryCardValue['signals'][number] = { kind: s.kind, at: s.at, detail: s.detail }
          if (s.evidence !== undefined) item.evidence = s.evidence
          signals.push(item)
        }
        // 识别层的数据质量说明（跳过的非对象条目 / 规则未命中声明）如实带入缺口面
        for (const n of detected.report.notes) {
          const clean = sanitize(n, 200)
          if (clean !== undefined) unknowns.push(clean)
        }
      } else {
        unknowns.push(`崩溃信号扫描未执行：${detected.error}`)
      }
    }

    // ③ 规范快照：透传既有快照（schema 识别由 capture/verify 同一读取层把关），否则现场捕获
    const snapshotRaw = readKey(input, 'snapshot')
    let snapshot: RescueSnapshot | undefined
    if (isObj(snapshotRaw) && snapshotRaw['schema'] === 'lifeboat2/rescue-snapshot') {
      // 既有快照只在形态正确时透传；checksum 合法性留给 verifyChecksum（调用方给期望值时）
      snapshot = snapshotRaw as unknown as RescueSnapshot
    } else {
      if (snapshotRaw !== undefined) {
        unknowns.push('既有快照形态不可识别（schema 不匹配）：改用现场捕获，不透传未知结构')
      }
      const captured = captureRescueSnapshot({
        // 预警链只有派生比率（report.ratio）——反推 usage/window 即造数，故只收显式比率
        ratio: health === null ? undefined : readKey(health, 'ratio'),
        harness: readKey(input, 'harness'),
        machine: readKey(input, 'machine'),
        sessionId: readKey(input, 'sessionId'),
        capturedAt: readKey(input, 'capturedAt'),
      })
      if (captured.ok) snapshot = captured.snapshot
      else unknowns.push(`快照捕获失败：${captured.error}`)
    }

    // ④ 校验和比对：仅当调用方给出期望值时执行；拒绝比对也是如实缺口，不静默
    let checksumVerify: RecoveryCardValue['checksumVerify']
    const expected = readKey(input, 'expectedChecksum')
    if (expected === undefined) {
      unknowns.push('校验和未比对：未提供期望值（跨机核对时以 expectedChecksum 提供写侧摘要）')
    } else if (snapshot !== undefined) {
      const verified = verifyChecksum(snapshot, expected)
      if (verified.ok) {
        checksumVerify = {
          match: verified.match,
          computed: verified.computed,
          provided: verified.provided,
          reason: verified.reason,
          ...(verified.storedMatchesComputed !== undefined ? { storedMatchesComputed: verified.storedMatchesComputed } : {}),
        }
      } else {
        unknowns.push(`校验和比对未执行：${verified.error}`)
      }
    } else {
      unknowns.push('校验和比对未执行：无规范快照可用（不编造摘要）')
    }

    // ⑤ 四步恢复指引（lifeboat2.buildRecoveryPlan）：hints 原样透传，缺 repoUrl/ref 即 blocked
    let plan: RecoveryCardValue['plan']
    if (snapshot !== undefined) {
      const planned = buildRecoveryPlan(snapshot, readKey(input, 'hints'))
      if (planned.ok) plan = planned.plan
      else unknowns.push(`恢复指引生成失败：${planned.error}`)
    } else {
      unknowns.push('恢复指引未生成：无规范快照可用（不编造基线）')
    }

    // ⑥ 卡面 basis：触发依据一句话（级别/比率/异常计数，全部来自在场事实）
    const basisParts: string[] = []
    if (warning) {
      const ratio = health === null ? undefined : readKey(health, 'ratio')
      basisParts.push(
        typeof ratio === 'number' && Number.isFinite(ratio)
          ? `contextHealth 预警态（level=${level}，水位占比 ${ratio.toFixed(2)}）`
          : `contextHealth 预警态（level=${level}，比率不可用）`,
      )
    }
    if (pickupHit) basisParts.push(`取件核验异常 ${anomalies.length} 条`)
    const healthBasisRaw = health === null ? undefined : sanitize(readKey(health, 'basis'), 300)
    const basis = `${basisParts.join('；')}——按需生成恢复卡（信号/快照/校验/指引见下，缺口见 unknowns）`

    const card: RecoveryCardValue = {
      schema: 'lifeboat2/recovery-card',
      version: 1,
      trigger,
      level,
      basis,
      signals,
      ...(snapshot !== undefined ? { snapshot } : {}),
      ...(plan !== undefined ? { plan } : {}),
      ...(healthBasisRaw !== undefined ? { healthBasis: healthBasisRaw } : {}),
      ...(checksumVerify !== undefined ? { checksumVerify } : {}),
      unknowns,
    }
    return { ok: true, card }
  } catch (err) {
    return fail(`恢复卡组装失败：${err instanceof Error ? err.message : String(err)}`)
  }
}
