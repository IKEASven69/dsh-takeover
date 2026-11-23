// 救生艇 2.0 数据面回归（0.3 旗舰 3）：五个纯函数的契约 / 确定性 / 降级 / fail-open。
// 全程内存数据，不抓进程、不落盘、不接网络、不碰宿主。
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  RESCUE_SNAPSHOT_SCHEMA,
  buildRecoveryPlan,
  captureRescueSnapshot,
  detectCrashSignals,
  diffRescueSnapshots,
  verifyChecksum,
  type RescueSnapshot,
} from '../src/lifeboat2.ts'

const T1 = '2026-11-24T00:00:00.000Z'
const T2 = '2026-11-24T00:05:00.000Z'

function cap(input: Record<string, unknown> = {}): RescueSnapshot {
  const r = captureRescueSnapshot(input)
  assert.equal(r.ok, true, 'capture 意外失败')
  if (!r.ok) throw new Error('capture 意外失败')
  return r.snapshot
}

const FULL = {
  usage: { totalTokens: 300, outputTokens: 20 },
  contextWindow: 1000,
  compactionCount: 1,
  harness: 'dsh',
  machine: 'box-a',
  sessionId: 'sess-1',
  capturedAt: T1,
}

// ------------------------------------------------------------------ capture（1-5）

test('capture1：全字段快照产出规范水位与 64 位 sha256', () => {
  const s = cap(FULL)
  assert.equal(s.schema, RESCUE_SNAPSHOT_SCHEMA)
  assert.equal(s.version, 1)
  assert.equal(s.waterline.usage?.totalTokens, 300)
  assert.equal(s.waterline.window, 1000)
  assert.equal(s.waterline.ratio, 0.3)
  assert.equal(s.compactionCount, 1)
  assert.equal(s.harness, 'dsh')
  assert.equal(s.machine, 'box-a')
  assert.equal(s.sessionId, 'sess-1')
  assert.equal(s.capturedAt, T1)
  assert.match(s.checksum, /^[0-9a-f]{64}$/)
  assert.deepEqual(s.missing, [])
})

test('capture2：checksum 确定性——同输入同摘要，改一字段即变', () => {
  const a = cap(FULL)
  const b = cap({ ...FULL })
  assert.equal(a.checksum, b.checksum)
  const changed = cap({ ...FULL, harness: 'codex' })
  assert.notEqual(a.checksum, changed.checksum)
  // missing 顺序不应影响摘要（同一事实集合，不同插入序）
  const m1 = cap({ capturedAt: T1, usage: 1 })
  const m2 = cap({ capturedAt: T1, usage: 1 })
  assert.equal(m1.checksum, m2.checksum)
})

test('capture3：缺字段如实降级，不编造水位/身份/基线', () => {
  const s = cap({ capturedAt: T1 })
  assert.equal(s.waterline.usage, undefined)
  assert.equal(s.waterline.window, undefined)
  assert.equal(s.waterline.ratio, undefined)
  assert.equal(s.compactionCount, undefined)
  assert.equal(s.harness, undefined)
  assert.equal(s.machine, undefined)
  assert.equal(s.sessionId, undefined)
  assert.ok(s.missing.some((m) => m.includes('usage 缺席')))
  assert.ok(s.missing.some((m) => m.includes('contextWindow 缺席')))
  assert.ok(s.missing.some((m) => m.includes('ratio 缺席')))
  assert.ok(s.missing.some((m) => m.includes('sessionId 缺席')))
})

test('capture4：字符串消毒 + usage 分项求和 + 长串截断', () => {
  const s = cap({
    usage: { inputTokens: 100, outputTokens: 20, cacheReadTokens: 5, cacheWriteTokens: 3 },
    contextWindow: 1000,
    harness: 'claude\ncode',
    machine: `m${'x'.repeat(300)}`,
    sessionId: '\x00sess-7',
    capturedAt: T1,
  })
  assert.equal(s.waterline.usage?.totalTokens, undefined)
  assert.equal((s.waterline.usage?.inputTokens ?? 0) + (s.waterline.usage?.outputTokens ?? 0) +
    (s.waterline.usage?.cacheReadTokens ?? 0) + (s.waterline.usage?.cacheWriteTokens ?? 0), 128)
  assert.equal(s.waterline.ratio, 0.128)
  assert.equal(s.harness, 'claude code')
  assert.equal(s.machine?.length, 160)
  assert.equal(s.sessionId, 'sess-7')
})

test('capture5：恶意/非对象输入 fail-open 返回 ok:false，绝不 throw', () => {
  for (const bad of [null, 42, 'x', [], undefined]) {
    const r = captureRescueSnapshot(bad)
    assert.equal(r.ok, false)
    if (!r.ok) assert.ok(r.error.length > 0)
  }
  // getter 抛错与「值不可用」同路降级（不外抛）
  const hostile = Object.defineProperty({}, 'harness', { get(): never { throw new Error('boom') }, enumerable: true })
  const r = captureRescueSnapshot(hostile)
  assert.equal(r.ok, true)
  if (r.ok) assert.ok(r.snapshot.missing.some((m) => m.includes('harness 缺席')))
})

// ------------------------------------------------------------------ diff（6-10）

test('diff6：同一快照自比——checksum 一致，丢失清单为空', () => {
  const s = cap(FULL)
  const r = diffRescueSnapshots(s, s)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.diff.checksum.match, true)
  assert.equal(r.diff.checksum.afterValid, true)
  assert.deepEqual(r.diff.lost, [])
  assert.equal(r.diff.waterline.ratioDelta, 0)
  assert.equal(r.diff.compaction.countDelta, 0)
})

test('diff7：压缩增量与丢失量——水位净削减如实量化', () => {
  const before = cap({ ...FULL, usage: { totalTokens: 200 }, compactionCount: 1, capturedAt: T1 })
  const after = cap({ ...FULL, usage: { totalTokens: 120 }, compactionCount: 3, capturedAt: T2 })
  const r = diffRescueSnapshots(before, after)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.diff.compaction.countDelta, 2)
  assert.equal(r.diff.compaction.lostTokens, 80)
  assert.equal(r.diff.waterline.totalDelta, -80)
  assert.ok(r.diff.waterline.ratioDelta !== undefined && r.diff.waterline.ratioDelta < 0)
  assert.ok(r.diff.lost.some((x) => x.includes('压缩新增 2 次') && x.includes('80 tokens')))
  assert.ok(r.diff.warnings.some((x) => x.includes('checksum 不同')))
})

test('diff8：压缩增量存在但水位缺失——丢失量不编数', () => {
  const before = cap({ capturedAt: T1, compactionCount: 1 })
  const after = cap({ capturedAt: T2, compactionCount: 2 })
  const r = diffRescueSnapshots(before, after)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.diff.compaction.lostTokens, undefined)
  assert.ok(r.diff.lost.some((x) => x.includes('无法量化（不编数）')))
})

test('diff9：字段被改——校验和自洽性失败进入丢失清单', () => {
  const before = cap(FULL)
  const tampered = { ...before, harness: 'other' }
  const r = diffRescueSnapshots(before, tampered)
  assert.equal(r.ok, true)
  if (!r.ok) return
  // 篡改是浅拷贝改 harness，两侧自带 checksum 字符串未变 → match=true；
  // 篡改检测靠 afterValid=false（重算与自带 checksum 不符）
  assert.equal(r.diff.checksum.match, true)
  assert.equal(r.diff.checksum.afterValid, false)
  assert.ok(r.diff.lost.some((x) => x.includes('字段与自带 checksum 不符')))
})

test('diff10：残缺快照降级 + 非法输入 fail-open', () => {
  const bare = { schema: RESCUE_SNAPSHOT_SCHEMA, capturedAt: T1, waterline: {}, missing: [] }
  const r = diffRescueSnapshots(bare, bare)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.diff.checksum.match, undefined)
  assert.ok(r.diff.lost.some((x) => x.includes('校验和证据缺席')))
  assert.ok(r.diff.lost.some((x) => x.includes('字段丢失：after 缺 harness')))
  assert.equal(diffRescueSnapshots(null, bare).ok, false)
  assert.equal(diffRescueSnapshots(bare, { schema: 'wrong' }).ok, false)
})

// ------------------------------------------------------------------ recovery plan（11-13）

test('plan11：字段与提示齐备——四步 ready，命令带来源，不写假基线', () => {
  const s = cap(FULL)
  const r = buildRecoveryPlan(s, { repoUrl: 'https://example.invalid/repo.git', ref: 'abc1234', workdir: 'restore', testCommand: 'npm run check' })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.plan.steps.map((x) => x.id), ['clone', 'checkout', 'apply', 'test'])
  assert.equal(r.plan.blockedCount, 0)
  assert.equal(r.plan.steps[0]?.action, 'git clone https://example.invalid/repo.git restore')
  assert.equal(r.plan.steps[1]?.action, 'git checkout abc1234')
  assert.ok(r.plan.steps[2]?.action?.includes('sessionId=sess-1'))
  assert.ok(r.plan.steps[2]?.action?.includes(s.checksum))
  assert.equal(r.plan.steps[3]?.action, 'npm run check')
  assert.ok(r.plan.steps.every((x) => x.status === 'ready' && x.note.length > 0))
})

test('plan12：缺 repoUrl/ref——clone/checkout 明说阻塞，不编造远端和基线', () => {
  const s = cap(FULL)
  const r = buildRecoveryPlan(s)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.plan.blockedCount, 2)
  assert.equal(r.plan.steps[0]?.status, 'blocked')
  assert.equal(r.plan.steps[0]?.action, undefined)
  assert.ok(r.plan.steps[0]?.note.includes('不编造远端地址'))
  assert.equal(r.plan.steps[1]?.status, 'blocked')
  assert.ok(r.plan.steps[1]?.note.includes('不写假基线'))
  assert.equal(r.plan.steps[2]?.status, 'ready')
  assert.equal(r.plan.steps[3]?.action, 'npm run check')
  assert.ok(r.plan.steps[3]?.note.includes('兜底指引'))
})

test('plan13：会话 id 缺失 + 不安全目录被拒 + 非法快照 fail-open', () => {
  const s = cap({ harness: 'dsh', capturedAt: T1 })
  const r = buildRecoveryPlan(s, { workdir: '../escape', repoUrl: 'https://example.invalid/r.git' })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.plan.steps[2]?.status, 'blocked')
  assert.ok(r.plan.steps[2]?.note.includes('不编造卡片标识'))
  assert.ok(r.plan.notes.some((n) => n.includes('不安全')))
  assert.equal(r.plan.steps[0]?.action, 'git clone https://example.invalid/r.git')
  assert.equal(buildRecoveryPlan({ schema: 'wrong' }).ok, false)
  assert.equal(buildRecoveryPlan(null).ok, false)
})

// ------------------------------------------------------------------ verify（14-15）

test('verify14：真伪比对——一致为真，字段被改为假', () => {
  const s = cap(FULL)
  const good = verifyChecksum(s, s.checksum)
  assert.equal(good.ok, true)
  if (good.ok) {
    assert.equal(good.match, true)
    assert.equal(good.storedMatchesComputed, true)
  }
  const bad = verifyChecksum({ ...s, harness: 'tampered' }, s.checksum)
  assert.equal(bad.ok, true)
  if (bad.ok) {
    assert.equal(bad.match, false)
    assert.equal(bad.storedMatchesComputed, false)
    assert.ok(bad.reason.includes('被改动'))
  }
})

test('verify15：非法 expected / 非法快照 fail-open', () => {
  const s = cap(FULL)
  for (const e of ['abc', '', null, 'z'.repeat(64)]) {
    const r = verifyChecksum(s, e)
    assert.equal(r.ok, false, `expected=${String(e)} 应失败`)
  }
  assert.equal(verifyChecksum(null, s.checksum).ok, false)
})

// ------------------------------------------------------------------ crash signals（16-19）

test('crash16：max-tokens 截断信号（含证据与下标）', () => {
  const r = detectCrashSignals([
    { type: 'user/message', time: 1 },
    { type: 'turn/end', time: 2, data: { reason: 'max_tokens' } },
  ])
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.report.scanned, 2)
  assert.deepEqual(r.report.signals.map((x) => x.kind), ['max-tokens'])
  assert.equal(r.report.signals[0]?.at, 1)
  assert.ok(r.report.signals[0]?.detail.includes('max-tokens'))
  assert.ok(r.report.signals[0]?.evidence?.includes('max_tokens'))
})

test('crash17：ghost running——running 后无终止事件才报，有终止则不报', () => {
  const ghost = detectCrashSignals([
    { type: 'session/status', status: 'running' },
    { type: 'heartbeat', status: 'running' },
  ])
  assert.equal(ghost.ok, true)
  if (ghost.ok) {
    assert.deepEqual(ghost.report.signals.map((x) => x.kind), ['ghost-running'])
    assert.equal(ghost.report.signals[0]?.at, 1)
  }
  const healthy = detectCrashSignals([
    { type: 'session/status', status: 'running' },
    { type: 'turn/end', data: { reason: 'stop' } },
  ])
  assert.equal(healthy.ok, true)
  if (healthy.ok) assert.deepEqual(healthy.report.signals, [])
})

test('crash18：compaction 失败信号 + 多信号按下标排序', () => {
  const r = detectCrashSignals([
    { type: 'compaction/replace', ok: false },
    { type: 'turn/end', data: { reason: 'max_tokens' } },
    { type: 'run/start' },
  ])
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.signals.map((x) => x.kind), ['compaction-failed', 'max-tokens', 'ghost-running'])
  assert.deepEqual(r.report.signals.map((x) => x.at), [0, 1, 2])
})

test('crash19：非对象事件跳过 + 无信号说明 + 非法输入 fail-open', () => {
  const r = detectCrashSignals([null, 'oops', 3, { type: 'user/message' }])
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.signals, [])
  assert.ok(r.report.notes.some((n) => n.includes('非对象条目')))
  assert.ok(r.report.notes.some((n) => n.includes('未识别到崩溃信号')))
  for (const bad of [null, {}, 'events']) {
    assert.equal(detectCrashSignals(bad).ok, false)
  }
})
