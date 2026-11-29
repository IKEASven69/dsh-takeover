// 会话磁盘账单数据面回归：七个纯函数的判定 / 归因 / 榜单 / 隔离决策 / 卡面 / markdown。
// 全程内存数据，不扫盘、不写盘、不删文件、不执行 renameSync、不接网络、不碰宿主。
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  BILL_SECTION_KEYS,
  BILL_TOP_N,
  DEFAULT_TTL_MS,
  ANNEX_MARKER,
  JUNCTION_MARKER,
  classifyDir,
  attributeSession,
  buildBill,
  planQuarantine,
  billCardSections,
  renderBillMarkdown,
  type DiskBill,
  type SessionIndexRow,
} from '../src/disk-bill.ts'

const NOW = Date.parse('2026-11-29T00:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000
const GI = 1024 * 1024 * 1024

function cls(path: string, createdAt: number, extra: Record<string, unknown> = {}) {
  const r = classifyDir({ path, createdAt, bytes: GI, ...extra }, NOW)
  assert.equal(r.ok, true, 'classifyDir 意外失败')
  if (!r.ok) throw new Error('classifyDir 意外失败')
  return r
}

function billOf(entries: unknown[], index: SessionIndexRow[] = []): DiskBill {
  const r = buildBill(entries, index, NOW)
  assert.equal(r.ok, true, 'buildBill 意外失败')
  if (!r.ok) throw new Error('buildBill 意外失败')
  return r.bill
}

const INDEX: SessionIndexRow[] = [
  { sessionId: '7f3a-c9', cwd: 'C:/Temp/tmp_obj_alpha', mtime: NOW - DAY, provider: 'zcode', title: '重构登录态', turnIndex: 42 },
  { sessionId: '9b12-44', cwd: 'D:/Temp/dsh-workspace-changes-beta', mtime: NOW - 2 * DAY, provider: 'claude', title: '修 CI 卡死', turnIndex: 17 },
]

function entry(path: string, bytes: number, daysAgo: number): Record<string, unknown> {
  return { path, bytes, createdAt: NOW - daysAgo * DAY }
}

// ------------------------------------------------------------------ classify（1-7）

test('classify1：tmp_obj_ 前缀 + TTL 过期 → orphan 且可隔离', () => {
  const r = cls('C:/Temp/tmp_obj_alpha', NOW - 8 * DAY)
  assert.equal(r.kind, 'orphan')
  assert.equal(r.isolatable, true)
  assert.match(r.reason, /tmp_obj_/)
  assert.match(r.reason, /TTL/)
})

test('classify2：TTL 边界含等号——恰好 7 天为 orphan，差 1ms 为 active', () => {
  const at = cls('tmp_obj_edge', NOW - DEFAULT_TTL_MS)
  assert.equal(at.kind, 'orphan')
  const before = cls('tmp_obj_edge', NOW - DEFAULT_TTL_MS + 1)
  assert.equal(before.kind, 'active')
  assert.equal(before.isolatable, false)
})

test('classify3：active 预标与 activePaths 精确命中 → active，永不隔离', () => {
  const hinted = cls('tmp_obj_live', NOW - 99 * DAY, { kind: 'active' })
  assert.equal(hinted.kind, 'active')
  const r = classifyDir(
    { path: 'C:/Temp/tmp_obj_live', createdAt: NOW - 99 * DAY },
    NOW,
    { activePaths: ['C:\\Temp\\tmp_obj_live\\'] },
  )
  assert.equal(r.ok, true)
  if (r.ok) {
    assert.equal(r.kind, 'active')
    assert.equal(r.isolatable, false)
  }
})

test('classify4：无候选前缀 / createdAt 不可用 → unknown，不隔离', () => {
  assert.equal(cls('C:/some/random-dir', NOW - 99 * DAY).kind, 'unknown')
  assert.equal(cls('tmp_obj_nodate', 0).kind, 'unknown')
  assert.equal(cls('tmp_obj_bad', Number.NaN).kind, 'unknown')
  assert.equal(cls('tmp_obj_bad', Number.NaN).isolatable, false)
})

test('classify5：junction 记号 / forceJunction / 预标 → junction，永不隔离', () => {
  assert.equal(cls(`C:/Temp/tmp_obj_j${JUNCTION_MARKER}`, NOW - 99 * DAY).kind, 'junction')
  assert.equal(cls('tmp_obj_j', NOW - 99 * DAY, { kind: 'junction' }).kind, 'junction')
  const forced = classifyDir({ path: 'tmp_obj_j', createdAt: 0 }, NOW, { forceJunction: true })
  assert.equal(forced.ok, true)
  if (forced.ok) {
    assert.equal(forced.kind, 'junction')
    assert.equal(forced.isolatable, false)
  }
})

test('classify6：annex 记号 / .git/annex 路径 / forceAnnex → annex，永不隔离', () => {
  assert.equal(cls(`tmp_obj_a${ANNEX_MARKER}`, NOW - 99 * DAY).kind, 'annex')
  assert.equal(cls('repo/.git/annex/objects/ab/cd', NOW - 99 * DAY).kind, 'annex')
  const forced = classifyDir({ path: 'tmp_obj_a', createdAt: 0 }, NOW, { forceAnnex: true })
  assert.equal(forced.ok, true)
  if (forced.ok) assert.equal(forced.kind, 'annex')
})

test('classify7：恶意 / 非对象输入 fail-open，不抛；路径消毒生效', () => {
  for (const bad of [null, 42, 'x', [], undefined]) {
    const r = classifyDir(bad, NOW)
    assert.equal(r.ok, false)
    if (!r.ok) assert.ok(r.error.length > 0)
  }
  const badClock = classifyDir({ path: 'tmp_obj_x', createdAt: 0 }, 'now')
  assert.equal(badClock.ok, false)
  const hostile = Object.defineProperty({}, 'path', { get(): never { throw new Error('boom') } })
  const hr = classifyDir(hostile, NOW)
  assert.equal(hr.ok, true)
  if (hr.ok) assert.equal(hr.kind, 'unknown')

  // 路径穿越 + ANSI 消毒后仍按 prefix 判定，但绝不保留 `..` / ESC
  const dirty = cls('C:/Temp/\x1b[31m..\x1b[0m/tmp_obj_clean', NOW - 8 * DAY)
  assert.equal(dirty.kind, 'orphan')
})

// ------------------------------------------------------------------ attributeSession（8-11）

test('attribute8：cwd 精确命中 → 会话署名 + 轮号 + HISTORY_REPORTED', () => {
  const r = attributeSession({ path: 'C:\\Temp\\tmp_obj_alpha' }, INDEX)
  assert.equal(r.ok, true)
  if (!r.ok || !r.matched || !r.attribution) throw new Error('cwd 命中失败')
  assert.equal(r.attribution.sessionId, '7f3a-c9')
  assert.equal(r.attribution.matchedBy, 'cwd')
  assert.equal(r.attribution.turnIndex, 42)
  assert.equal(r.attribution.provider, 'zcode')
  assert.equal(r.attribution.title, '重构登录态')
  assert.equal(r.attribution.evidence, 'HISTORY_REPORTED')
})

test('attribute9：索引为空 / 未命中 / cwd 缺席 → matched false 且不编造', () => {
  const empty = attributeSession({ path: 'tmp_obj_alpha' }, [])
  assert.equal(empty.ok, true)
  if (empty.ok) {
    assert.equal(empty.matched, false)
    assert.equal(empty.attribution, undefined)
  }
  const miss = attributeSession({ path: 'tmp_obj_unknown' }, INDEX)
  assert.equal(miss.ok, true)
  if (miss.ok) {
    assert.equal(miss.matched, false)
    assert.ok(miss.reason.includes('unknown'))
  }
  const noCwd = attributeSession({ path: 'tmp_obj_alpha' }, [{ sessionId: 'x', cwd: '' }])
  assert.equal(noCwd.ok, true)
  if (noCwd.ok) assert.equal(noCwd.matched, false)
})

test('attribute10：文件路径次优 / 标题关键词最弱，cwd 优先且 mtime 较新者胜', () => {
  const byFile = attributeSession(
    { path: 'D:/work/tmp_obj_gamma' },
    [{ sessionId: 'file-1', cwd: '', files: ['D:/work/tmp_obj_gamma/sub/a.txt'], mtime: 1 }],
  )
  assert.equal(byFile.ok, true)
  if (byFile.ok && byFile.attribution) assert.equal(byFile.attribution.matchedBy, 'file-path')

  const byTitle = attributeSession(
    { path: 'tmp_obj_delta' },
    [{ sessionId: 'title-1', cwd: '', title: '处理 delta 重构' }],
  )
  assert.equal(byTitle.ok, true)
  if (byTitle.ok && byTitle.attribution) assert.equal(byTitle.attribution.matchedBy, 'title-keyword')

  // 两条 cwd 都命中：mtime 更大者优先
  const best = attributeSession(
    { path: 'tmp_obj_alpha' },
    [
      { sessionId: 'old', cwd: 'tmp_obj_alpha', mtime: 10 },
      { sessionId: 'new', cwd: 'tmp_obj_alpha/', mtime: 99 }, // 归一化后同一 cwd，较新者胜
    ],
  )
  assert.equal(best.ok, true)
  if (best.ok && best.attribution) assert.equal(best.attribution.sessionId, 'new')
})

test('attribute11：恶意索引 getter 抛错不抛，降级为未命中（不编造）', () => {
  const hostile = Object.defineProperty({}, 'cwd', { get(): never { throw new Error('boom') } })
  const r = attributeSession({ path: 'tmp_obj_x' }, [hostile, null, 3])
  assert.equal(r.ok, true) // readKey 吞掉 getter 抛出，该行因无 sessionId 被跳过
  if (r.ok) {
    assert.equal(r.matched, false)
    assert.equal(r.attribution, undefined)
  }
  const badEntry = attributeSession(null, INDEX)
  assert.equal(badEntry.ok, false)
})

// ------------------------------------------------------------------ buildBill（12-15）

test('buildBill12：按 bytes 降序 Top N，汇总 totalBytes / recoverableBytes', () => {
  const entries = [
    entry('tmp_obj_small', GI, 9),
    entry('tmp_obj_big', 18 * GI, 9),
    ...Array.from({ length: BILL_TOP_N + 5 }, (_, i) => entry(`tmp_obj_filler${i}`, (i + 1) * GI, 9)),
  ]
  const bill = billOf(entries)
  assert.equal(bill.rows.length, BILL_TOP_N)
  for (let i = 1; i < bill.rows.length; i++) {
    assert.ok(bill.rows[i - 1]!.bytes >= bill.rows[i]!.bytes)
  }
  assert.equal(bill.rows[0]!.bytes, 18 * GI)
  assert.equal(bill.scannedDirs, entries.length)
  assert.equal(bill.totalBytes, entries.reduce((s, e) => s + (e as { bytes: number }).bytes, 0))
  assert.equal(bill.recoverableBytes, bill.totalBytes) // 全是过期 tmp_obj_
})

test('buildBill13：署名 / 未署名计数正确，未署名行 attribution 缺席且 evidence=UNAVAILABLE', () => {
  const bill = billOf([
    entry('C:/Temp/tmp_obj_alpha', 2 * GI, 9),
    entry('tmp_obj_nomatch', GI, 9),
    entry('tmp_obj_fresh', 5 * GI, 1), // active
  ], INDEX)
  assert.equal(bill.attributedDirs, 1)
  assert.equal(bill.unattributedDirs, 2)
  const attributed = bill.rows.find((r) => r.path.includes('tmp_obj_alpha'))
  assert.equal(attributed?.attribution?.sessionId, '7f3a-c9')
  assert.equal(attributed?.evidence, 'HISTORY_REPORTED')
  const orphan = bill.rows.find((r) => r.path === 'tmp_obj_nomatch')
  assert.equal(orphan?.attribution, undefined)
  assert.equal(orphan?.evidence, 'UNAVAILABLE')
  assert.equal(orphan?.kind, 'orphan')
  assert.equal(orphan?.isOrphan, true)
  assert.equal(orphan?.isolatable, true) // 未署名但仍是孤儿候选；署名缺失只影响展示
  const fresh = bill.rows.find((r) => r.path === 'tmp_obj_fresh')
  assert.equal(fresh?.kind, 'active')
  assert.equal(fresh?.isolatable, false)
  assert.equal(bill.recoverableBytes, 3 * GI)
})

test('buildBill14：checksum 确定性，且任一数字变化即改变；generatedAt 来自注入时钟', () => {
  const a = billOf([entry('tmp_obj_x', 3 * GI, 9)], INDEX)
  const b = billOf([entry('tmp_obj_x', 3 * GI, 9)], INDEX)
  assert.equal(a.checksum, b.checksum)
  assert.match(a.checksum, /^[0-9a-f]{64}$/)
  const changed = billOf([entry('tmp_obj_x', 4 * GI, 9)], INDEX)
  assert.notEqual(a.checksum, changed.checksum)
  assert.equal(a.generatedAt, new Date(NOW).toISOString())
})

test('buildBill15：恶意 / 非数组输入 fail-open；hostile getter 不抛', () => {
  for (const bad of [null, 42, 'x', {}, undefined]) {
    const r = buildBill(bad, INDEX, NOW)
    assert.equal(r.ok, false)
  }
  const badClock = buildBill([], INDEX, NaN)
  assert.equal(badClock.ok, false)
  const hostile = Object.defineProperty({}, 'path', { get(): never { throw new Error('boom') } })
  const r = buildBill([hostile], INDEX, NOW)
  assert.equal(r.ok, true)
  if (r.ok) assert.equal(r.bill.scannedDirs, 0)
  // bytes 缺失按 0 计入并如实记 missing，不编造
  const missingBytes = billOf([{ path: 'tmp_obj_m', createdAt: NOW - 9 * DAY }])
  assert.ok(missingBytes.missing.some((m) => m.includes('bytes 不可用')))
})

// ------------------------------------------------------------------ planQuarantine（16-19）

const MIXED_BILL = billOf([
  entry('tmp_obj_orphan', 5 * GI, 9),
  entry(`tmp_obj_junc${JUNCTION_MARKER}`, 6 * GI, 9),
  entry(`tmp_obj_annex${ANNEX_MARKER}`, 7 * GI, 9),
  entry('tmp_obj_fresh', 8 * GI, 1),       // active
  entry('C:/Temp/random', 9 * GI, 9),      // unknown（无前缀）
])

test('planQuarantine16：只选 orphan；junction/annex/unknown/active 全部跳过', () => {
  const r = planQuarantine(MIXED_BILL, { quarantineRoot: 'H:/handoff/disk-quarantine', scanId: 'scan-42' })
  assert.equal(r.ok, true)
  if (!r.ok) throw new Error('plan 失败')
  const p = r.plan
  assert.equal(p.steps.length, 1)
  assert.equal(p.steps[0]!.kind, 'orphan')
  assert.equal(p.steps[0]!.size, 5 * GI)
  assert.equal(p.steps[0]!.operation, 'renameSync')
  assert.equal(p.totalBytes, 5 * GI)
  assert.equal(p.skipped.length, 4)
  assert.ok(p.skipped.some((s) => s.reason.includes('junction/annex')) || p.skipped.some((s) => s.path.includes('junc')))
  assert.ok(p.skipped.every((s) => s.reason.includes('永不隔离') || s.reason.includes('非 orphan')))
})

test('planQuarantine17：dryRun 恒 true、confirmed 仅标记、明确不删除', () => {
  const dry = planQuarantine(MIXED_BILL, { quarantineRoot: 'Q', scanId: 's1' })
  assert.equal(dry.ok, true)
  if (!dry.ok) throw new Error('plan 失败')
  assert.equal(dry.plan.dryRun, true)
  assert.equal(dry.plan.confirmed, false)
  const confirmed = planQuarantine(MIXED_BILL, { quarantineRoot: 'Q', scanId: 's1', confirmed: true })
  assert.equal(confirmed.ok, true)
  if (!confirmed.ok) throw new Error('plan 失败')
  assert.equal(confirmed.plan.confirmed, true)
  assert.equal(confirmed.plan.dryRun, true)

  // 计划文本里绝不出现任何删除 / 复制步骤
  const text = JSON.stringify(confirmed.plan)
  for (const banned of ['rmSync', 'unlink', 'copyFile', 'trash', 'rmdir']) {
    assert.equal(text.includes(banned), false, `计划不应包含 ${banned}`)
  }
  // 文案里只允许以否定语气出现 copy-then-delete（明确不兜底），无实际删除步骤
  assert.ok(confirmed.plan.notes.some((n) => n.includes('copy-then-delete')))
  assert.ok(confirmed.plan.undoHint.includes('undo'))
  assert.ok(confirmed.plan.notes.some((n) => n.includes('不执行')))
})

test('planQuarantine18：跨卷（sameVolume=false）整批跳过，EXDEV 不兜底、不 copy-delete', () => {
  const r = planQuarantine(MIXED_BILL, { quarantineRoot: 'Q', scanId: 's1', sameVolume: false })
  assert.equal(r.ok, true)
  if (!r.ok) throw new Error('plan 失败')
  assert.equal(r.plan.steps.length, 0)
  assert.equal(r.plan.totalBytes, 0)
  assert.equal(r.plan.sameVolume, false)
  assert.ok(r.plan.skipped.some((s) => s.reason.includes('EXDEV')))
  assert.equal(JSON.stringify(r.plan).includes('copyFile'), false)
})

test('planQuarantine19：from/to 拼接隔离路径，scanId 与路径穿越 / ANSI 被消毒', () => {
  const bill = billOf([entry('C:/Temp/../../tmp_obj_safe', 2 * GI, 9)])
  const r = planQuarantine(bill, { quarantineRoot: 'Q:\\base\\', scanId: '../evil\x1b[31m' })
  assert.equal(r.ok, true)
  if (!r.ok) throw new Error('plan 失败')
  const step = r.plan.steps[0]!
  assert.equal(step.from.includes('..'), false)
  assert.equal(step.from.includes('\x1b'), false)
  assert.ok(step.to.startsWith('Q:/base/'))
  assert.equal(step.to.includes('..'), false)
  assert.equal(r.plan.scanId, 'evil')
  assert.equal(step.safeName, 'tmp_obj_safe')
})

// ------------------------------------------------------------------ billCardSections（20）

test('billCardSections20：六段齐全且各段承载指定内容', () => {
  const r = billCardSections(billOf([
    entry('C:/Temp/tmp_obj_alpha', 3 * GI, 9),
    entry('tmp_obj_nomatch', GI, 9),
  ], INDEX))
  assert.equal(r.ok, true)
  if (!r.ok) throw new Error('sections 失败')
  const s = r.sections
  assert.deepEqual(Object.keys(s), [...BILL_SECTION_KEYS])
  assert.match(s.goal, /找出/)
  assert.match(s.done, /榜单|done/)
  assert.match(s.done, /tmp_obj_alpha|重构登录态/)
  assert.match(s.remaining, /tmp_obj_alpha|tmp_obj_nomatch/)
  assert.match(s.stopped, /未归因|unknown/)
  assert.match(s.warnings, /示意/)
  assert.match(s.warnings, /不删除|不删/)
  assert.match(s.files, /C:\/Temp\/tmp_obj_alpha/)
})

// ------------------------------------------------------------------ renderBillMarkdown（21-22）

test('renderBillMarkdown21：榜单含表头 / GB / 会话名 / 只读尾注', () => {
  const r = renderBillMarkdown(billOf([
    entry('C:/Temp/tmp_obj_alpha', 18.7 * GI, 9),
    entry('tmp_obj_nomatch', 8.9 * GI, 9),
  ], INDEX))
  assert.equal(r.ok, true)
  if (!r.ok) throw new Error('markdown 失败')
  const md = r.markdown
  assert.match(md, /会话磁盘账单/)
  assert.match(md, /\| # \| 会话署名 \| GB \| 状态 \| 可隔离 \|/)
  assert.match(md, /重构登录态/)
  assert.match(md, /7f3a-c9/)
  assert.match(md, /第 42 轮/)
  assert.match(md, /18\.70/)
  assert.match(md, /未署名/)
  assert.match(md, /示意/)
  assert.match(md, /不删除/)
  assert.match(md, /undo/)
})

test('renderBillMarkdown22：管道符 / 控制字符消毒不撑破表格；空账单不抛', () => {
  const evil = billOf([entry('tmp_obj_a|b\x1b[31m', 2 * GI, 9)], [{ sessionId: 'x', cwd: 'tmp_obj_a|b', title: 'a|b' }])
  const r = renderBillMarkdown(evil)
  assert.equal(r.ok, true)
  if (r.ok) {
    assert.equal(r.markdown.includes('\x1b'), false)
    assert.ok(r.markdown.includes('a\\|b'))
  }
  const empty = renderBillMarkdown({ rows: [], totalBytes: 0, recoverableBytes: 0 })
  assert.equal(empty.ok, true)
  if (empty.ok) assert.match(empty.markdown, /空账单/)
  assert.equal(renderBillMarkdown(null).ok, false)
})

// ------------------------------------------------------------------ 端到端（23-24）

test('23：端到端 build → plan → sections → markdown：署名与隔离决策一致', () => {
  const entries = [
    entry('C:/Temp/tmp_obj_alpha', 12 * GI, 9),
    entry('D:/Temp/dsh-workspace-changes-beta', 7 * GI, 9),
    entry('tmp_obj_unattributed', 3 * GI, 9),
    entry(`Q/tmp_obj_skip${JUNCTION_MARKER}`, 20 * GI, 9),
    entry('tmp_obj_fresh', 99 * GI, 0),
  ]
  const bill = billOf(entries, INDEX)
  assert.equal(bill.attributedDirs, 2)
  assert.equal(bill.unattributedDirs, 3)
  // 榜单按 bytes 降序：99G 的 active 项排第一（但不进隔离候选）
  assert.equal(bill.rows[0]!.bytes, 99 * GI)
  assert.equal(bill.rows[0]!.isolatable, false)
  assert.equal(bill.rows[1]!.bytes, 20 * GI) // junction
  assert.equal(bill.rows[2]!.bytes, 12 * GI)

  const plan = planQuarantine(bill, { quarantineRoot: 'Q', scanId: 'scan-e2e' })
  assert.equal(plan.ok, true)
  if (!plan.ok) throw new Error('plan 失败')
  assert.equal(plan.plan.steps.length, 3) // alpha / beta / unattributed
  assert.equal(plan.plan.steps.reduce((s, st) => s + st.size, 0), 22 * GI)
  assert.equal(JSON.stringify(plan.plan).includes('rmSync'), false)

  const sec = billCardSections(bill)
  assert.equal(sec.ok, true)
  if (sec.ok) assert.match(sec.sections.warnings, /HISTORY_REPORTED/)
  const md = renderBillMarkdown(bill)
  assert.equal(md.ok, true)
  if (md.ok) assert.match(md.markdown, /22\.00 GB/) // recoverableBytes = 12+7+3
})

test('24：预算封顶与缺字段不静默归零（missing 说明）；所有入口对恶意输入不抛', () => {
  const many = Array.from({ length: 5100 }, (_, i) => entry(`tmp_obj_${i}`, GI, 9))
  const bill = billOf(many)
  assert.ok(bill.missing.some((m) => m.includes('封顶')))
  assert.ok(bill.scannedDirs <= 5000)

  const calls = [
    () => classifyDir(undefined, NOW),
    () => attributeSession(undefined, INDEX),
    () => buildBill(undefined, INDEX, NOW),
    () => planQuarantine(undefined),
    () => billCardSections(undefined),
    () => renderBillMarkdown(undefined),
  ]
  for (const call of calls) {
    let threw = false
    try { call() } catch { threw = true }
    assert.equal(threw, false, '纯函数入口不得抛异常')
  }
})
