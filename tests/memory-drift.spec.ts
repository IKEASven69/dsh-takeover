// 0.3 旗舰 4「记忆漂移审计」回归：第三方公证（快照 / 五类漂移 / 注入门禁 / 双格式报告）。
// 全程纯函数、假时间戳，不碰文件系统、不调时钟、不新增工具名、不依赖任何宿主。
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  auditDrift,
  filterInjectable,
  renderDriftReport,
  snapshotMemory,
  type MemoryEntry,
} from '../src/memory-drift.ts'

const NOW = 1_700_000_000_000

function entry(over: Partial<MemoryEntry> & { key: string }): MemoryEntry {
  return {
    key: over.key,
    content: over.content ?? `内容-${over.key}`,
    trust: over.trust ?? 'verified',
    evidence: over.evidence ?? [`ev-${over.key}`],
    source: over.source ?? 'test-agent',
    ...(over.validUntil !== undefined ? { validUntil: over.validUntil } : {}),
  }
}

// =========================================================================== 快照

test('snapshotMemory：条目数 + 信任分组计数 + 时刻 + 按 key 排序', () => {
  const r = snapshotMemory([
    entry({ key: 'b', trust: 'verified' }),
    entry({ key: 'a', trust: 'candidate' }),
    entry({ key: 'c', trust: 'disputed' }),
    entry({ key: 'd', trust: 'superseded' }),
    entry({ key: 'e', trust: 'verified' }),
  ], NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.snapshot.count, 5)
  assert.deepEqual(r.snapshot.byTrust, { candidate: 1, verified: 2, disputed: 1, superseded: 1 })
  assert.equal(r.snapshot.at, NOW)
  assert.ok(r.snapshot.atIso.includes('T'))
  assert.deepEqual(r.snapshot.entries.map((e) => e.key), ['a', 'b', 'c', 'd', 'e'])
})

test('snapshotMemory：字符串消毒（控制字符/换行/超长/evidence）+ trust 闭集剔除', () => {
  const r = snapshotMemory([
    {
      key: '  key\u0001x  ',
      content: 'a\u0000b  c\r\n' + 'z'.repeat(5000),
      trust: 'verified',
      evidence: [' e\u00021 ', '', 'f'.repeat(1000)],
      source: 's\nrc',
    },
    { key: 'bad', content: 'x', trust: 'hacker', evidence: [], source: 's' },
  ], NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.snapshot.count, 1, 'trust 不在闭集的条目整条丢弃')
  const e = r.snapshot.entries[0]!
  assert.equal(e.key, 'key x')
  assert.equal(e.content.length, 2000)
  assert.ok(e.content.startsWith('a b c '))
  assert.ok(!/[\u0000-\u001f\u007f]/.test(e.content))
  assert.deepEqual(e.evidence.slice(0, 1), ['e 1'])
  assert.equal(e.evidence[1]!.length, 500)
  assert.equal(e.source, 's rc')
})

test('snapshotMemory：非法 nowMs 返回 ok:false 不抛', () => {
  for (const bad of [0, -1, NaN, Infinity, '1700000000000', null, undefined]) {
    const r = snapshotMemory([], bad)
    assert.equal(r.ok, false)
    if (!r.ok) assert.ok(r.error.length > 0)
  }
})

test('snapshotMemory：非数组 entries 返回 ok:false 不抛', () => {
  const r = snapshotMemory({ not: 'array' }, NOW)
  assert.equal(r.ok, false)
  if (!r.ok) assert.match(r.error, /数组/)
})

// =========================================================================== 五类漂移

test('auditDrift①新增：after 独有的 key 进 added', () => {
  const r = auditDrift(
    [entry({ key: 'keep' })],
    [entry({ key: 'keep' }), entry({ key: 'fresh', trust: 'candidate' })],
    NOW,
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.added.map((x) => x.key), ['fresh'])
  assert.equal(r.report.added[0]!.trust, 'candidate')
  assert.deepEqual(r.report.lost, [])
  assert.equal(r.report.totals.added, 1)
})

test('auditDrift②丢失：before 独有的 key 进 lost', () => {
  const r = auditDrift(
    [entry({ key: 'old-a' }), entry({ key: 'old-b' })],
    [entry({ key: 'old-b' })],
    NOW,
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.lost.map((x) => x.key), ['old-a'])
  assert.deepEqual(r.report.added, [])
  assert.equal(r.report.totals.lost, 1)
})

test('auditDrift③过时：validUntil <= nowMs 进 stale（含未过期的反向边界）', () => {
  const r = auditDrift(
    [entry({ key: 'expired', validUntil: NOW - 1 })],
    [entry({ key: 'expired', validUntil: NOW - 1 }), entry({ key: 'fresh', validUntil: NOW + 1000 })],
    NOW,
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.stale.map((x) => x.key), ['expired'])
  assert.equal(r.report.stale[0]!.side, 'after')
  assert.equal(r.report.stale[0]!.validUntil, NOW - 1)
  assert.equal(r.report.totals.stale, 1)
})

test('auditDrift④矛盾-disputed：信任态争议进 conflicts', () => {
  const r = auditDrift(
    [entry({ key: 'd' })],
    [entry({ key: 'd', trust: 'disputed' })],
    NOW,
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.report.conflicts.length, 1)
  assert.equal(r.report.conflicts[0]!.reason, 'disputed')
  assert.equal(r.report.conflicts[0]!.side, 'after')
  assert.deepEqual(r.report.downgrades, [], 'verified→disputed 不算降级')
})

test('auditDrift④矛盾-content：同一 key 前后正文不同进 conflicts', () => {
  const r = auditDrift(
    [entry({ key: 'c', content: 'old-value' })],
    [entry({ key: 'c', content: 'new-value' })],
    NOW,
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.report.conflicts.length, 1)
  assert.equal(r.report.conflicts[0]!.reason, 'content-changed')
  assert.equal(r.report.conflicts[0]!.beforeContent, 'old-value')
  assert.equal(r.report.conflicts[0]!.afterContent, 'new-value')
})

test('auditDrift⑤降级：verified → candidate 进 downgrades', () => {
  const r = auditDrift(
    [entry({ key: 'down', trust: 'verified' })],
    [entry({ key: 'down', trust: 'candidate' })],
    NOW,
  )
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.downgrades, [{ key: 'down', from: 'verified', to: 'candidate' }])
  assert.equal(r.report.totals.downgrades, 1)
})

test('auditDrift：完全一致的快照零漂移', () => {
  const list = [entry({ key: 'x' }), entry({ key: 'y', trust: 'candidate' })]
  const r = auditDrift(list, list, NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.totals, { added: 0, lost: 0, stale: 0, conflicts: 0, downgrades: 0 })
  assert.equal(r.report.beforeCount, 2)
  assert.equal(r.report.afterCount, 2)
})

test('auditDrift：可直接吃 snapshotMemory 的规范快照', () => {
  const b = snapshotMemory([entry({ key: 'k', content: 'before' })], NOW)
  const a = snapshotMemory([entry({ key: 'k', content: 'after' })], NOW)
  assert.equal(b.ok, true)
  assert.equal(a.ok, true)
  if (!b.ok || !a.ok) return
  const r = auditDrift(b, a, NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.report.conflicts.map((x) => x.key), ['k'])
})

test('auditDrift：非法输入（nowMs/前后置）返回 ok:false 不抛', () => {
  for (const bad of [NaN, 0, 'now']) {
    assert.equal(auditDrift([], [], bad).ok, false)
  }
  assert.equal(auditDrift(null, [], NOW).ok, false)
  assert.equal(auditDrift([], 42, NOW).ok, false)
})

// =========================================================================== 注入门禁

test('filterInjectable：verified 未过期放行', () => {
  const r = filterInjectable([entry({ key: 'ok' }), entry({ key: 'future', validUntil: NOW + 1 })], NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.injectable.map((e) => e.key), ['ok', 'future'])
  assert.deepEqual(r.hints, [])
})

test('filterInjectable：过期条目（含 verified）只提示不注入', () => {
  const r = filterInjectable([
    entry({ key: 'expired', validUntil: NOW }),
    entry({ key: 'expired-c', trust: 'candidate', validUntil: NOW - 10 }),
  ], NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.injectable, [])
  assert.deepEqual(r.hints.map((h) => h.key), ['expired', 'expired-c'])
  assert.ok(r.hints.every((h) => h.reason === 'stale'))
})

test('filterInjectable：candidate 只标记提示', () => {
  const r = filterInjectable([entry({ key: 'cand', trust: 'candidate' })], NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.injectable, [])
  assert.equal(r.hints[0]!.reason, 'candidate')
  assert.match(r.hints[0]!.detail, /仅提示不注入/)
})

test('filterInjectable：disputed / superseded 均不注入', () => {
  const r = filterInjectable([
    entry({ key: 'dis', trust: 'disputed' }),
    entry({ key: 'sup', trust: 'superseded' }),
  ], NOW)
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.deepEqual(r.injectable, [])
  assert.deepEqual(r.hints.map((h) => h.reason), ['disputed', 'superseded'])
})

test('filterInjectable：非数组输入返回 ok:false 不抛', () => {
  const r = filterInjectable('not-an-array', NOW)
  assert.equal(r.ok, false)
  if (!r.ok) assert.ok(r.error.length > 0)
})

// =========================================================================== 报告

function sampleReport(): ReturnType<typeof auditDrift> {
  return auditDrift(
    [entry({ key: 'c', content: 'old' }), entry({ key: 'd', trust: 'disputed' }), entry({ key: 'lost' }), entry({ key: 'down', trust: 'verified', content: 'old' })],
    [
      entry({ key: 'c', content: 'new' }),
      entry({ key: 'd', trust: 'disputed' }),
      entry({ key: 'fresh' }),
      entry({ key: 'stale', validUntil: NOW - 1 }),
      entry({ key: 'down', trust: 'candidate' }),
    ],
    NOW,
  )
}

test('renderDriftReport：markdown 含五节标题与条目细节', () => {
  const audit = sampleReport()
  assert.equal(audit.ok, true)
  if (!audit.ok) return
  const r = renderDriftReport(audit.report, 'markdown')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.format, 'markdown')
  assert.match(r.text, /^# 记忆漂移审计报告/m)
  for (const heading of ['## 新增（', '## 丢失（', '## 过时（', '## 矛盾（', '## 降级（']) {
    assert.ok(r.text.includes(heading), `缺章节 ${heading}`)
  }
  assert.ok(r.text.includes('fresh'))
  assert.ok(r.text.includes('verified → candidate'))
  assert.ok(r.text.includes('前=old'))
})

test('renderDriftReport：json 可被解析且结构等价于报告', () => {
  const audit = sampleReport()
  assert.equal(audit.ok, true)
  if (!audit.ok) return
  const r = renderDriftReport(audit.report, 'json')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.format, 'json')
  assert.deepEqual(JSON.parse(r.text), audit.report)
})

test('renderDriftReport：format 闭集校验（非法值返回 ok:false）', () => {
  const audit = sampleReport()
  assert.equal(audit.ok, true)
  if (!audit.ok) return
  for (const bad of ['yaml', 'MD', 42, null, undefined]) {
    const r = renderDriftReport(audit.report, bad)
    assert.equal(r.ok, false)
    if (!r.ok) assert.match(r.error, /markdown/)
  }
})

test('renderDriftReport：非法 report 返回 ok:false；兼容 { ok, report } 包装', () => {
  assert.equal(renderDriftReport({ added: [] }, 'json').ok, false)
  assert.equal(renderDriftReport(null, 'markdown').ok, false)
  const audit = sampleReport()
  assert.equal(audit.ok, true)
  if (!audit.ok) return
  const r = renderDriftReport(audit, 'json') // 包装对象直接喂入
  assert.equal(r.ok, true)
})

// =========================================================================== 消毒 / fail-open

test('报告渲染对外来字段做二次消毒（markdown 特殊字符转义、控制字符剥离）', () => {
  const audit = sampleReport()
  assert.equal(audit.ok, true)
  if (!audit.ok) return
  const hostile = {
    ...audit.report,
    added: [{ key: 'k|1', content: '# [click](x) `code`\u0001', trust: 'verified', source: 's' }],
  }
  const r = renderDriftReport(hostile, 'markdown')
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.ok(r.text.includes('k\\|1'))
  assert.ok(r.text.includes('\\# \\[click\\]'))
  assert.ok(!/[\u0000-\u001f\u007f]/.test(r.text.replace(/\n/g, '')))
})

test('fail-open：恶意 Proxy 输入不抛异常，一律 ok:false', () => {
  const hostile = new Proxy({}, { get() { throw new Error('boom') } })
  assert.equal(snapshotMemory(hostile, NOW).ok, false)
  assert.equal(auditDrift(hostile, [], NOW).ok, false)
  assert.equal(filterInjectable(hostile, NOW).ok, false)
})
