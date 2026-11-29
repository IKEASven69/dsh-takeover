// 0.3 旗舰3 救生艇 2.0 接线回归：可操作恢复卡（recovery-card）组合层 + 两个挂点。
// 覆盖面：
// - 纯函数 buildRecoveryCard：触发闸（预警态/取件异常/both/未触发）、崩溃信号（显式
//   unknown 绝不编）、快照捕获（显式 ratio、缺口 missing）、校验和比对（对/错/拒/篡改）、
//   四步恢复指引（缺 repoUrl/ref 即 blocked）、fail-open（非法输入不抛）；
// - lifeboat2.captureRescueSnapshot 显式 ratio 入参（派生优先、非法忽略、不反推 usage）；
// - contexthealth.sessionEventsOf 只读事件视图（同一四路径探针）；
// - v3-view.recoveryCardView 面板规整（steps/blocked/checksum/unknowns，非法输入 null）；
// - 路由面：GET state?recovery=1 展开（未触发/无参字段缺省、无参零变化）、
//   GET v3/decision 附 recovery（含 expect= 坏值如实降级）。
// 全程内存数据 + 临时 HANDOFF_HOME；假 session 不碰真实宿主、不调模型、不写外部 harness 存储。
import assert from 'node:assert/strict'
import test from 'node:test'
import { EventEmitter } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildRecoveryCard, PICKUP_ANOMALY_REASONS } from '../src/recovery-card.ts'
import { captureRescueSnapshot } from '../src/lifeboat2.ts'
import { sessionEventsOf } from '../src/contexthealth.ts'
import { recoveryCardView } from '../src/v3-view.ts'
import { registerTakeoverRoutes, pickupAnomaliesOf } from '../src/server.ts'
import { recordLifecycleEvent } from '../src/lifecycle.ts'

const T1 = '2026-11-24T00:00:00.000Z'

// ---------------------------------------------------------------- ① buildRecoveryCard 纯函数

test('恢复卡1：未触发（非预警且无取件异常）→ card:null，按需不出卡', () => {
  const idle = buildRecoveryCard({ health: { level: 'ok', ratio: 0.1, basis: '占用低', triggers: [] }, events: [] })
  assert.equal(idle.ok, true)
  assert.ok(idle.ok && idle.card === null)
  assert.ok(idle.ok && typeof idle.note === 'string' && idle.note.includes('未触发'))
  const unknownLevel = buildRecoveryCard({ health: { level: 'unknown', basis: '分子缺失' } })
  assert.ok(unknownLevel.ok && unknownLevel.card === null)
  const noHealth = buildRecoveryCard({})
  assert.ok(noHealth.ok && noHealth.card === null, '健康报告缺席且无异常也不出卡')
})

test('恢复卡2：warn 预警态 → context-warning；快照只收显式 ratio，缺口显式 missing，不编 usage/window', () => {
  const r = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.72, basis: '最后请求 usage ÷ 广告窗口 = 720/1000≈0.72', triggers: [] },
    sessionId: 'sess-fix-1',
    capturedAt: T1,
  })
  assert.equal(r.ok, true)
  if (!r.ok || r.card === null) throw new Error('warn 态应出卡')
  const c = r.card
  assert.equal(c.trigger, 'context-warning')
  assert.equal(c.level, 'warn')
  assert.equal(c.schema, 'lifeboat2/recovery-card')
  if (c.snapshot === undefined) throw new Error('正常路径快照必须在场')
  assert.equal(c.snapshot.waterline.ratio, 0.72, '显式比率如实进快照')
  assert.equal(c.snapshot.waterline.usage, undefined, '绝不反推 usage（造数）')
  assert.equal(c.snapshot.waterline.window, undefined, '绝不反推 contextWindow（造数）')
  assert.ok(c.snapshot.missing.some((m) => m.includes('usage 缺席')))
  assert.ok(c.snapshot.missing.some((m) => m.includes('contextWindow 缺席')))
  assert.ok(!c.snapshot.missing.some((m) => m.includes('ratio 缺席')), '显式 ratio 在场时不该有 ratio 缺席注记')
  // 指引：clone/checkout blocked（不编远端/基线）；apply ready（sessionId 在手）；test ready
  assert.ok(c.plan !== undefined)
  if (c.plan !== undefined) {
    const byId = new Map(c.plan.steps.map((s) => [s.id, s]))
    assert.equal(byId.get('clone')?.status, 'blocked')
    assert.equal(byId.get('checkout')?.status, 'blocked')
    assert.equal(byId.get('apply')?.status, 'ready')
    assert.ok(String(byId.get('apply')?.action).includes('sess-fix-1'))
    assert.equal(byId.get('test')?.status, 'ready')
    assert.equal(c.plan.blockedCount, 2)
  }
  // 缺口面：事件流缺席 + 校验和未比对，全部显式注明
  assert.ok(c.unknowns.some((u) => u.includes('事件流缺席：崩溃信号扫描未执行')))
  assert.ok(c.unknowns.some((u) => u.includes('校验和未比对')))
  assert.ok(c.basis.includes('预警态') && c.basis.includes('0.72'))
  assert.match(c.snapshot!.checksum, /^[0-9a-f]{64}$/)
})

test('恢复卡3：critical + 取件异常 → trigger=both；仅取件异常 → pickup-anomaly 且健康缺席记 unknown', () => {
  const both = buildRecoveryCard({
    health: { level: 'critical', ratio: 0.91, basis: 'x', triggers: [] },
    pickupAnomalies: ['sig_tampered：card-a.md（信封 HMAC 验签失败）'],
    capturedAt: T1,
  })
  assert.ok(both.ok && both.card !== null)
  assert.ok(both.ok && both.card.trigger === 'both')
  assert.ok(both.ok && both.card.basis.includes('取件核验异常 1 条'))
  const pickupOnly = buildRecoveryCard({
    pickupAnomalies: ['git_unavailable：card-b.md（非仓/无 git）', 'git_unavailable：card-b.md（非仓/无 git）'],
    capturedAt: T1,
  })
  assert.ok(pickupOnly.ok && pickupOnly.card !== null)
  assert.ok(pickupOnly.ok && pickupOnly.card.trigger === 'pickup-anomaly')
  assert.ok(pickupOnly.ok && pickupOnly.card.level === 'unknown')
  assert.ok(pickupOnly.ok && pickupOnly.card.basis.includes('取件核验异常 1 条'), '重复证据去重计数')
})

test('恢复卡4：事件流扫描（detectCrashSignals 接线）——max-tokens / ghost-running 信号如实在卡', () => {
  const events = [
    { type: 'turn/end', reason: 'max_tokens', seq: 3 },
    { type: 'session/status', status: 'running' },
    { type: 'user/message', data: { text: '还在吗' } },
  ]
  const r = buildRecoveryCard({
    health: { level: 'critical', ratio: 0.9, basis: '', triggers: ['turn/end reason=max-tokens ×1（输出撞顶）'] },
    events,
    capturedAt: T1,
  })
  assert.ok(r.ok && r.card !== null)
  if (!r.ok || r.card === null) throw new Error('critical 应出卡')
  const kinds = r.card.signals.map((s) => s.kind)
  assert.ok(kinds.includes('max-tokens'), 'max-tokens 截断信号应被识别')
  assert.ok(kinds.includes('ghost-running'), '尾 running 无终止事件应识别幽灵运行')
  assert.ok(!r.card.unknowns.some((u) => u.includes('未识别到崩溃信号')), '有信号时不应有无命中注记')
  // 非数组事件流：扫描未执行显式注明，绝不编信号
  const bad = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    events: 'not-an-array',
    capturedAt: T1,
  })
  assert.ok(bad.ok && bad.card !== null)
  assert.ok(bad.ok && bad.card.signals.length === 0)
  assert.ok(bad.ok && bad.card.unknowns.some((u) => u.includes('崩溃信号扫描未执行')))
})

test('恢复卡5：verifyChecksum 接线——对/错/拒收/篡改四态如实呈现', () => {
  const snap = captureRescueSnapshot({ sessionId: 'sess-ck', capturedAt: T1 })
  assert.ok(snap.ok)
  if (!snap.ok) throw new Error('快照捕获意外失败')
  const good = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: snap.snapshot,
    expectedChecksum: snap.snapshot.checksum,
    capturedAt: T1,
  })
  assert.ok(good.ok && good.card !== null && good.card.checksumVerify !== undefined)
  assert.ok(good.ok && good.card.checksumVerify!.match === true)
  const wrong = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: snap.snapshot,
    expectedChecksum: 'f'.repeat(64),
    capturedAt: T1,
  })
  assert.ok(wrong.ok && wrong.card !== null && wrong.card.checksumVerify!.match === false)
  assert.ok(wrong.ok && wrong.card.unknowns.some((u) => u.includes('校验和比对未执行') === false), '执行了比对就不该有未执行注记')
  // 非 64 位 hex 期望值：拒绝比对（如实缺口），不静默装比对过
  const junk = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: snap.snapshot,
    expectedChecksum: 'zz-not-hex',
    capturedAt: T1,
  })
  assert.ok(junk.ok && junk.card !== null && junk.card.checksumVerify === undefined)
  assert.ok(junk.ok && junk.card.unknowns.some((u) => u.includes('校验和比对未执行')))
  // 篡改检测：字段改了、checksum 串没改 → storedMatchesComputed=false（最隐蔽形态必须报）
  const tampered = { ...snap.snapshot, sessionId: 'sess-ELSEWHERE' }
  const t = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: tampered,
    expectedChecksum: snap.snapshot.checksum,
    capturedAt: T1,
  })
  assert.ok(t.ok && t.card !== null && t.card.checksumVerify !== undefined)
  assert.ok(t.ok && t.card.checksumVerify!.storedMatchesComputed === false)
  assert.ok(t.ok && t.card.checksumVerify!.reason.includes('可能被改动'))
})

test('恢复卡6：既有快照合法 schema 原样透传（不重捕获）；坏 schema 弃用改现场捕获并注明', () => {
  const snap = captureRescueSnapshot({ sessionId: 'sess-keep', capturedAt: T1 })
  assert.ok(snap.ok)
  if (!snap.ok) throw new Error('快照捕获意外失败')
  const keep = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: snap.snapshot,
    capturedAt: '2026-11-24T09:00:00.000Z',
  })
  assert.ok(keep.ok && keep.card !== null)
  assert.ok(keep.ok && keep.card.snapshot !== undefined && keep.card.snapshot.capturedAt === T1, '既有快照 capturedAt 不被覆盖（透传不重捕获）')
  const junk = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: { schema: 'other/thing', junk: true },
    capturedAt: T1,
  })
  assert.ok(junk.ok && junk.card !== null)
  assert.ok(junk.ok && junk.card.snapshot!.schema === 'lifeboat2/rescue-snapshot', '坏 schema 不透传')
  assert.ok(junk.ok && junk.card.unknowns.some((u) => u.includes('既有快照形态不可识别')))
})

test('恢复卡7：fail-open——非法输入规范失败值；getter 抛错的健康报告不外抛', () => {
  assert.equal(buildRecoveryCard(null).ok, false)
  assert.equal(buildRecoveryCard('str').ok, false)
  assert.equal(buildRecoveryCard(42).ok, false)
  const hostile = buildRecoveryCard({
    health: new Proxy({}, { get() { throw new Error('boom') } }),
    events: [{ type: 'x' }],
    capturedAt: T1,
  })
  // health 取字段抛错 → 按不可识别处理（不猜级别），events 可扫 → 有异常证据才出卡；
  // 此处无异常证据 → 未触发，也绝不 throw
  assert.equal(hostile.ok, true)
  assert.ok(hostile.ok && hostile.card === null)
  const hostileWarn = buildRecoveryCard({
    health: new Proxy({ level: 'warn', ratio: 0.8, basis: 'b' } as Record<string, unknown>, {
      get(target, key) { if (key === 'basis') throw new Error('boom'); return (target as Record<string, unknown>)[key as string] },
    }),
    capturedAt: T1,
  })
  assert.ok(hostileWarn.ok && hostileWarn.card !== null, '取 basis 抛错不外抛，卡照常按 level 出')
  assert.ok(hostileWarn.ok && hostileWarn.card.healthBasis === undefined, 'basis 不可得即缺席（不编依据）')
})

test('恢复卡8：PICKUP_ANOMALY_REASONS 闭集与 lifecycle 取侧落账理由同源', () => {
  assert.deepEqual([...PICKUP_ANOMALY_REASONS].sort(), ['drift_mismatch', 'git_unavailable', 'sig_tampered'])
})

// ---------------------------------------------------------------- ② lifeboat2 显式 ratio

test('capture 显式 ratio：派生不可得时采信显式值；派生可得时派生优先；非法值忽略不编', () => {
  const explicit = captureRescueSnapshot({ ratio: 0.66, capturedAt: T1 })
  assert.ok(explicit.ok)
  assert.ok(explicit.ok && explicit.snapshot.waterline.ratio === 0.66)
  assert.ok(explicit.ok && explicit.snapshot.waterline.usage === undefined && explicit.snapshot.waterline.window === undefined)
  const derived = captureRescueSnapshot({ usage: 300, contextWindow: 1000, ratio: 0.99, capturedAt: T1 })
  assert.ok(derived.ok && derived.snapshot.waterline.ratio === 0.3, '派生比率优先于显式值')
  const invalid = captureRescueSnapshot({ ratio: '0.9', capturedAt: T1 })
  assert.ok(invalid.ok && invalid.snapshot.waterline.ratio === undefined)
  assert.ok(invalid.ok && invalid.snapshot.missing.some((m) => m.includes('ratio 缺席')))
})

// ---------------------------------------------------------------- ③ contexthealth.sessionEventsOf

test('sessionEventsOf：与探针同一降级链——合成 snapshotEvents 读到事件；全链不可读回空数组', () => {
  const events = [{ type: 'user/message', data: {} }, { type: 'assistant/message', data: {} }]
  assert.deepEqual(sessionEventsOf({ snapshotEvents: () => events }), events)
  assert.deepEqual(sessionEventsOf({ snapshotEvents: () => { throw new Error('reading seq') } }), [], '解绑抛错且无兜底 → 空数组')
  assert.deepEqual(sessionEventsOf('not-a-session'), [])
  assert.deepEqual(sessionEventsOf(null), [])
  assert.deepEqual(sessionEventsOf(undefined), [])
})

// ---------------------------------------------------------------- ④ v3-view.recoveryCardView

test('recoveryCardView：规整 steps/blocked/action/checksum/unknowns；非法输入与 ok:false 信封 → null', () => {
  const snap = captureRescueSnapshot({ sessionId: 'sess-view', capturedAt: T1 })
  assert.ok(snap.ok)
  if (!snap.ok) throw new Error('快照捕获意外失败')
  const made = buildRecoveryCard({
    health: { level: 'warn', ratio: 0.7, basis: '', triggers: [] },
    snapshot: snap.snapshot,
    capturedAt: T1,
  })
  assert.ok(made.ok && made.card !== null)
  const view = recoveryCardView(made.card)
  assert.ok(view !== null)
  assert.ok(view && view.trigger === 'context-warning')
  assert.ok(view && view.steps.length === 4)
  assert.ok(view && view.steps.filter((s) => s.blocked).length === 2)
  assert.ok(view && view.checksum === snap.snapshot.checksum)
  assert.ok(view && view.unknowns.length > 0)
  assert.equal(recoveryCardView(null), null)
  assert.equal(recoveryCardView('str'), null)
  assert.equal(recoveryCardView({ ok: false, error: 'x' }), null)
  assert.equal(recoveryCardView({ noTrigger: true }), null)
  // steps 缺 plan 的卡也能规整（极端失败面），steps 空、blockedCount 回 0
  const bare = recoveryCardView({ trigger: 'pickup-anomaly', level: 'unknown', basis: 'x', unknowns: ['无指引'] })
  assert.ok(bare !== null && bare.steps.length === 0 && bare.blockedCount === 0)
})

// ---------------------------------------------------------------- ⑤ 路由面（两个既有展开位）

/** 路由测试架（lifeboat.spec / reviewable-0.27.spec 同款形态）；ctxExtra 注入假会话库 */
function routeHandler(ctxExtra?: Record<string, unknown>): (req: IncomingMessage, res: ServerResponse) => void {
  let handler: ((req: IncomingMessage, res: ServerResponse) => void) | undefined
  const host = {
    effect: (fn: () => void): void => fn(),
    webServer: { register: (reg: { handler: typeof handler }): void => { handler = reg.handler } },
  }
  const ctx = { inject: (_deps: string[], cb: (h: typeof host) => void): void => cb(host), ...ctxExtra }
  registerTakeoverRoutes(ctx as never)
  if (handler === undefined) throw new Error('路由未注册')
  return handler
}

async function call(
  handler: ReturnType<typeof routeHandler>,
  url: string,
  o: { headers?: Record<string, string>; body?: string; method?: string } = {},
): Promise<{ status: number; body: string }> {
  return await new Promise((resolve) => {
    const req = Object.assign(new EventEmitter(), {
      method: o.method ?? 'GET',
      url,
      headers: o.headers ?? { host: 'localhost:3080' },
      socket: { remoteAddress: '127.0.0.1' },
    })
    let settle: ((r: { status: number; body: string }) => void) | undefined
    const res = {
      statusCode: 0,
      writeHead(code: number): unknown { this.statusCode = code; return this },
      end(b?: string): void { if (settle !== undefined) settle({ status: this.statusCode, body: b ?? '' }) },
    }
    settle = (r) => resolve(r)
    handler(req as unknown as IncomingMessage, res as unknown as ServerResponse)
    if (o.body !== undefined) req.emit('data', Buffer.from(o.body))
    req.emit('end')
  })
}

/** 假 session：事件流带 usage + requestContext 广告窗口 → probeContexthealth 出 critical */
const WARN_EVENTS = [
  { type: 'request/context', seq: 0, data: { contextWindow: 100 } },
  { type: 'user/message', seq: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '把登录修好' }] } },
  { type: 'assistant/message', seq: 2, data: { usage: { totalTokens: 90 } } },
]
function warnSession(id: string): unknown {
  return { id, header: { cwd: tmpdir() }, snapshotEvents: () => WARN_EVENTS, requestContext: () => ({ contextWindow: 100 }) }
}

test('路由：GET state?sessionId&recovery=1 预警态出 state.recoveryCard；无参响应零变化', async () => {
  const home = mkdtempSync(join(tmpdir(), 'recovery-route-'))
  const prev = process.env.HANDOFF_HOME
  process.env.HANDOFF_HOME = home
  try {
    recordLifecycleEvent({ stage: 'pickup', reason: 'sig_tampered', target: 'card-a.md', detail: '信封 HMAC 验签失败' }, home)
    const handler = routeHandler({ root: { sessions: { get: (id: string) => (id === 'sess-fix-1' ? warnSession('sess-fix-1') : undefined) } } })
    const plain = JSON.parse((await call(handler, '/dsh-takeover/state')).body) as Record<string, unknown>
    assert.equal('recoveryCard' in plain, false, '无 recovery=1 参数 → 字段缺省（无参零变化）')
    const armed = JSON.parse((await call(handler, `/dsh-takeover/state?sessionId=${encodeURIComponent('sess-fix-1')}&recovery=1`)).body) as Record<string, unknown>
    const card = armed['recoveryCard'] as Record<string, unknown> | undefined
    assert.ok(card !== undefined, '预警态 + 取件异常 → 出恢复卡')
    assert.equal(card['trigger'], 'both')
    assert.equal(card['level'], 'critical')
    const plan = card['plan'] as Record<string, unknown> | undefined
    assert.ok(plan !== undefined && Array.isArray(plan['steps']) && (plan['steps'] as unknown[]).length === 4)
    assert.ok((armed['contextHealth'] as Record<string, unknown>)['level'] === 'critical', 'contextHealth 展开不受影响')
    const snapshot = card['snapshot'] as Record<string, unknown>
    assert.match(String(snapshot['checksum']), /^[0-9a-f]{64}$/)
    assert.ok((snapshot['waterline'] as Record<string, unknown>)['ratio'] === 0.9, '水位占比来自探针报告（不反推 usage）')
    // 未触发的 recovery=1 请求（无 sessionId 且清空异常台账）→ 字段缺省
    const emptyHome = mkdtempSync(join(tmpdir(), 'recovery-route-idle-'))
    process.env.HANDOFF_HOME = emptyHome
    try {
      const idle = JSON.parse((await call(handler, '/dsh-takeover/state?recovery=1')).body) as Record<string, unknown>
      assert.equal('recoveryCard' in idle, false, '未触发 → 不出卡（字段缺省）')
    } finally {
      process.env.HANDOFF_HOME = home
      rmSync(emptyHome, { recursive: true, force: true })
    }
  } finally {
    if (prev === undefined) delete process.env.HANDOFF_HOME
    else process.env.HANDOFF_HOME = prev
    rmSync(home, { recursive: true, force: true })
  }
})

test('路由：GET v3/decision 附 recovery 恢复卡（decision 展开位）；expect 坏值如实降级不装比对', async () => {
  const home = mkdtempSync(join(tmpdir(), 'recovery-decision-'))
  const prev = process.env.HANDOFF_HOME
  process.env.HANDOFF_HOME = home
  try {
    const handler = routeHandler({ root: { sessions: { get: (id: string) => (id === 'sess-fix-1' ? warnSession('sess-fix-1') : undefined) } } })
    const body = JSON.parse(
      (await call(handler, `/dsh-takeover/v3/decision?sessionId=${encodeURIComponent('sess-fix-1')}`)).body,
    ) as Record<string, unknown>
    assert.equal(body['ok'], true)
    // 择时色：核心口径（usage/压缩次数）未带 → unknown 核心如实 warn（决策色 ≠ 上下文预警级别）
    assert.equal(body['color'], 'warn')
    const card = body['recovery'] as Record<string, unknown> | undefined
    assert.ok(card !== undefined, '预警态 → decision 响应附 recovery 卡')
    assert.equal(card['trigger'], 'context-warning')
    const unknowns = (card['unknowns'] as string[]) ?? []
    assert.ok(unknowns.some((u) => u.includes('校验和未比对')), '未给期望值 → 如实注明未比对')
    // expect= 非 hex：verifyChecksum 拒收 → 不带 checksumVerify，缺口注明（不静默装比对）
    const junk = JSON.parse(
      (await call(handler, `/dsh-takeover/v3/decision?sessionId=${encodeURIComponent('sess-fix-1')}&expect=zzz`)).body,
    ) as Record<string, unknown>
    const junkCard = junk['recovery'] as Record<string, unknown> | undefined
    assert.ok(junkCard !== undefined && junkCard['checksumVerify'] === undefined)
    assert.ok(((junkCard['unknowns'] as string[]) ?? []).some((u) => u.includes('校验和比对未执行')))
    // 无座位 → 决策规范失败值（照旧），无 recovery 字段
    const none = JSON.parse((await call(handler, '/dsh-takeover/v3/decision')).body) as Record<string, unknown>
    assert.equal(none['ok'], false)
    assert.equal('recovery' in none, false)
  } finally {
    if (prev === undefined) delete process.env.HANDOFF_HOME
    else process.env.HANDOFF_HOME = prev
    rmSync(home, { recursive: true, force: true })
  }
})

test('路由：pickupAnomaliesOf 只读 lifecycle 台账——取件核验异常三理由出证据；读失败回空不编', async () => {
  const home = mkdtempSync(join(tmpdir(), 'recovery-anom-'))
  const prev = process.env.HANDOFF_HOME
  process.env.HANDOFF_HOME = home
  try {
    assert.deepEqual(pickupAnomaliesOf(), [], '空台账 = 无证据（诚实空）')
    recordLifecycleEvent({ stage: 'pickup', reason: 'drift_mismatch', target: 'card-c.md', detail: '2 处核验冲突' }, home)
    recordLifecycleEvent({ stage: 'write', reason: 'secret_gate', target: 'card-d.md', detail: '写侧事件不该混入' }, home)
    recordLifecycleEvent({ stage: 'pickup', reason: 'continued', target: 'card-e.md', detail: '正向回执不是异常' }, home)
    const out = pickupAnomaliesOf()
    assert.equal(out.length, 1, '只取 stage=pickup 的核验异常（写侧/正向回执不混入）')
    assert.ok(out[0]?.includes('drift_mismatch') && out[0]?.includes('card-c.md'))
  } finally {
    if (prev === undefined) delete process.env.HANDOFF_HOME
    else process.env.HANDOFF_HOME = prev
    rmSync(home, { recursive: true, force: true })
  }
})
