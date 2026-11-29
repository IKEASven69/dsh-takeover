// 0.3-F4 旗舰4 记忆漂移接线回归：absorb（=记忆「恢复」动作）后调 memory-drift 的
// auditDrift 出「新增/丢失/过时/矛盾/降级」五类 diff 清单，renderDriftReport 渲染随回执带出。
// 钉死的不变量：
// - before = 卡内「建议加载」段条目（交接时快照随卡旅行——卡就是快照载体，不建任何新存储）；
// - after = 吸收后目标记忆文件条目（行式映射：key=行内容 sha256，与 absorb 去重哈希同口径）；
// - 全新目标：快照与恢复后逐行一致 → 五类全零（运输公证的干净回执）；
// - 既有目标：目标卡外条目如实在「新增」列出（如实披露，不藏）；
// - 超限截断：卡里有、目标没有的条目在「丢失」逐条现身（「丢了什么」公证）；
// - 行式记忆无条目级信任/时效元数据 → 矛盾/过时/降级结构性为空（如实空，绝不编）；
// - fail-open：审计失败缺省，绝不拦吸收结果；未执行（confirm 拒绝）不出审计；
// - hippo-db 目标走引擎入库，drift 如实缺省（类型层无此字段）。
// 全部走临时 home（源机与目标机分开）+ 临时 HANDOFF_HOME，不碰真实用户目录、不写外部 harness 会话存储。
import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generateId, writeCard, type Card } from '@agent-handoff/core'

import { absorbCard, driftAuditOf, parseSuggestedEntries, renderAbsorb, type AbsorbEntry } from '../src/absorb.ts'
import { memoryEntriesFromLines } from '../src/memory-drift.ts'
import { pushMemoryCard, scanMemorySources, type MemorySourceRow } from '../src/memory.ts'
import { inboxLoad } from '../src/tools.ts'

function rmRf(p: string): void {
  rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}

function tmpDir(label: string): string {
  return mkdtempSync(join(tmpdir(), `dsh-drift-${label}-`))
}

/** 源机出一张真 memory 轴卡并取件归档（writeback.spec 同款形态），返回卡 id */
function makeArchivedMemoryCard(handoff: string, sourceHome: string, memoryLines: string[]): string {
  mkdirSync(join(sourceHome, '.claude'), { recursive: true })
  writeFileSync(join(sourceHome, '.claude', 'CLAUDE.md'), `${memoryLines.join('\n')}\n`, 'utf-8')
  const scan = (): MemorySourceRow[] => scanMemorySources({ home: sourceHome })
  const r = pushMemoryCard({ keys: ['claude-user'] }, { dir: handoff, scan })
  if (!r.ok) throw new Error(`记忆卡出卡失败：${r.error}`)
  const load = inboxLoad(r.id, { dir: handoff })
  if (!load.ok) throw new Error(`记忆卡取件失败：${load.error}`)
  return r.id
}

/** 手写一张 archived memory 卡（控制建议段原文——截断场景需要超限条目，绕开出卡段闸） */
function writeArchivedMemoryCard(handoff: string, lines: string[], source = '/fake/src/CLAUDE.md'): string {
  mkdirSync(join(handoff, 'pending'), { recursive: true })
  const card: Card = {
    handoff: 1,
    id: generateId(),
    from: { agent: 'claude', session: 'sess-drift', title: '记忆快照交接（drift 测试）' },
    to: 'any',
    project: '',
    cwd: tmpdir(),
    pushed_at: '2026-11-28T00:00:00.000Z',
    git: { branch: '', changed: [] },
    tasks: [],
    sections: {
      goal: '记忆快照交接（drift 测试）',
      files: '',
      done: '',
      remaining: '',
      stopped: '',
      warnings: '',
      suggested: `## ${source}\n\n${lines.join('\n')}`,
    },
    extras: { axis: 'memory', payload: 'files' },
  }
  writeCard(card, handoff)
  mkdirSync(join(handoff, 'archived'), { recursive: true })
  renameSync(join(handoff, 'pending', `${card.id}.md`), join(handoff, 'archived', `${card.id}.md`))
  return card.id
}

// ---------------------------------------------------------------- ① memoryEntriesFromLines（行式映射口径）

test('memoryEntriesFromLines：行→条目（key=行 sha256、trust 恒 candidate）；空行跳过；非串回空', () => {
  const text = '  偏好 bun。  \n\n测试用例先写。\n'
  const out = memoryEntriesFromLines(text)
  assert.equal(out.length, 2, '空行跳过、首尾空白 trim 后成条目')
  const first = out[0] as Record<string, unknown>
  assert.equal(first['key'], createHash('sha256').update('偏好 bun。', 'utf-8').digest('hex'), 'key = trim 后行内容的 sha256')
  assert.equal(first['content'], '偏好 bun。')
  assert.equal(first['trust'], 'candidate', '行式记忆无信任元数据——一律按未核实计，不冒充 verified')
  assert.deepEqual(first['evidence'], [])
  assert.equal(first['source'], 'unknown')
  assert.equal(memoryEntriesFromLines(undefined).length, 0, '非字符串 → 空数组（fail-open）')
  assert.equal(memoryEntriesFromLines(42).length, 0)
  assert.equal(memoryEntriesFromLines('').length, 0)
})

test('memoryEntriesFromLines：key 与 absorb 去重哈希同口径（同键 ⟺ 同行，前后比对逐行精确）', () => {
  const line = '吸收后仍在目标里的一条。'
  const mapped = memoryEntriesFromLines(line)[0] as Record<string, unknown>
  const parsed: AbsorbEntry[] = parseSuggestedEntries(line)
  assert.equal(parsed.length, 1)
  assert.equal(mapped['key'], parsed[0]?.sha256, '两套解析对同一行产出同一键——漂移比对的精确性契约')
})

// ---------------------------------------------------------------- ② driftAuditOf（组合层纯函数）

test('driftAuditOf：卡有目标无 → 丢失逐条现身；目标有卡无 → 新增如实列出；矛盾/过时/降级结构性为空', () => {
  const entry = (line: string): AbsorbEntry => ({ line, sha256: createHash('sha256').update(line, 'utf-8').digest('hex'), source: '/fake/CLAUDE.md' })
  const before = [entry('卡里的一条。'), entry('卡里有但没落盘的一条。')]
  const afterText = '卡里的一条。\n目标既有约定。\n'
  const r = driftAuditOf(before, afterText, 1_700_000_000_000)
  assert.ok(r !== undefined, '正常输入必出审计')
  assert.equal(r!.report.totals.lost, 1, '卡有目标无 → 丢失')
  assert.equal(r!.report.lost[0]?.content, '卡里有但没落盘的一条。')
  assert.equal(r!.report.totals.added, 1, '目标有卡无 → 新增（如实披露目标卡外内容）')
  assert.equal(r!.report.added[0]?.content, '目标既有约定。')
  assert.equal(r!.report.totals.conflicts, 0, '行式记忆无信任元数据——矛盾结构性为空，不编')
  assert.equal(r!.report.totals.stale, 0, '无 validUntil 元数据——过时如实为空')
  assert.equal(r!.report.totals.downgrades, 0, '降级如实为空')
  assert.match(r!.markdown, /# 记忆漂移审计报告/)
  assert.match(r!.markdown, /丢失（1）/)
  assert.match(r!.markdown, /新增（1）/)
  assert.match(r!.markdown, /矛盾（0）/)
})

test('driftAuditOf：markdown 超 16K 截断显示并打标（结构化 report 恒完整）；敌意输入不抛（fail-open）', () => {
  const big = (i: number): string => `超长条目-${i}-${'A'.repeat(1200)}`
  const before = Array.from({ length: 16 }, (_, i) => ({ line: big(i), sha256: createHash('sha256').update(big(i), 'utf-8').digest('hex'), source: 's' }))
  const r = driftAuditOf(before, '', 1_700_000_000_000) // after 空 → 16 条全丢失 → markdown 必超限
  assert.ok(r !== undefined)
  assert.equal(r!.report.totals.lost, 16, '结构化 report 完整（16 条全在）')
  assert.equal(r!.truncated, true, '超 16K 如实打标')
  assert.ok(r!.markdown.length < 16_600, `显示有界：${r!.markdown.length}`)
  assert.match(r!.markdown, /清单过长，显示已截断/)
  // 敌意输入（控制字符/超长行/非串）：不抛，出清单或诚实缺省
  const hostile = (): void => {
    const e = (line: string): AbsorbEntry => ({ line, sha256: createHash('sha256').update(line, 'utf-8').digest('hex'), source: '\u0001坏来源' })
    const out = driftAuditOf([e('\u0000带控制字符'), e('x'.repeat(5000))], '正常吸收后行\n', 1_700_000_000_000)
    assert.ok(out === undefined || typeof out.markdown === 'string')
  }
  assert.doesNotThrow(hostile, '审计组合层绝不外抛（fail-open）')
})

// ---------------------------------------------------------------- ③ absorbCard 接线（文件型目标）

test('absorb：全新目标吸收——drift 五类全零（快照与恢复后逐行一致），markdown 随结果带出', () => {
  const sourceHome = tmpDir('fresh-src')
  const home = tmpDir('fresh-dst')
  const handoff = tmpDir('fresh-handoff')
  try {
    const id = makeArchivedMemoryCard(handoff, sourceHome, ['偏好 bun。', '测试用例先写。'])
    const r = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
    assert.equal(r.ok, true, r.ok ? '' : r.error)
    if (!r.ok || 'sidecar' in r) return
    assert.ok(r.drift !== undefined, '吸收成功必带漂移审计')
    if (r.drift === undefined) return
    assert.equal(r.drift.report.totals.added, 0, '全新目标：目标无卡外内容 → 新增 0')
    assert.equal(r.drift.report.totals.lost, 0, '卡内条目全部落地 → 丢失 0（运输公证干净回执）')
    assert.equal(r.drift.report.totals.stale, 0)
    assert.equal(r.drift.report.totals.conflicts, 0)
    assert.equal(r.drift.report.totals.downgrades, 0)
    assert.equal(r.drift.report.beforeCount, 2, '快照条目数（卡内去重后）')
    assert.equal(r.drift.report.afterCount, 2, '吸收后目标条目数')
    assert.match(r.drift.markdown, /# 记忆漂移审计报告/)
    assert.match(r.drift.markdown, /快照条目：交接前 2 \/ 交接后 2/)
    assert.match(r.detail, /记忆漂移审计已随结果带出/)
    // 回执渲染：审计清单随回执呈现（renderDriftReport 产物原样在文本里）
    const text = renderAbsorb({}, r).map((x) => x.text).join('\n')
    assert.match(text, /📋 记忆漂移审计（交接快照 vs 吸收后目标）/)
    assert.match(text, /新增 0 \/ 丢失 0/)
    assert.match(text, /# 记忆漂移审计报告/)
  } finally {
    rmRf(sourceHome); rmRf(home); rmRf(handoff)
  }
})

test('absorb：既有目标——目标卡外条目进「新增」（如实披露）；卡条目落地「丢失 0」', () => {
  const sourceHome = tmpDir('exist-src')
  const home = tmpDir('exist-dst')
  const handoff = tmpDir('exist-handoff')
  try {
    const id = makeArchivedMemoryCard(handoff, sourceHome, ['新吸收的一条。'])
    mkdirSync(join(home, '.claude'), { recursive: true })
    writeFileSync(join(home, '.claude', 'CLAUDE.md'), '目标既有约定。\n', 'utf-8')
    const r = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
    assert.equal(r.ok, true, r.ok ? '' : r.error)
    if (!r.ok || 'sidecar' in r) return
    assert.ok(r.drift !== undefined)
    if (r.drift === undefined) return
    assert.equal(r.drift.report.totals.added, 1, '目标既有行如实进新增（卡外披露，不藏）')
    assert.equal(r.drift.report.added[0]?.content, '目标既有约定。')
    assert.equal(r.drift.report.totals.lost, 0, '卡条目已落地')
    assert.equal(r.drift.report.beforeCount, 1, '快照条目（卡内）')
    assert.equal(r.drift.report.afterCount, 2, '吸收后目标 = 既有 1 + 吸收 1')
  } finally {
    rmRf(sourceHome); rmRf(home); rmRf(handoff)
  }
})

test('absorb：超限截断——卡里有、目标没有的条目在「丢失」逐条现身（丢了什么公证）；markdown 有界截断', () => {
  const home = tmpDir('trunc-dst')
  const handoff = tmpDir('trunc-handoff')
  try {
    // 130 条 × 恰 1200 字符 = 156K > ABSORB_TOTAL_MAX(120K)：99×1201=118,899 ≤ 120K < 100×1201
    // → 落盘 99 条、截断 31 条（确定性算术，逐字符等长）
    const lines = Array.from({ length: 130 }, (_, i) => `截断测试条目-${String(i).padStart(3, '0')}-${'B'.repeat(1189)}`)
    const id = writeArchivedMemoryCard(handoff, lines)
    const r = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
    assert.equal(r.ok, true, r.ok ? '' : r.error)
    if (!r.ok || 'sidecar' in r) return
    assert.equal(r.appended, 99)
    assert.ok(r.drift !== undefined)
    if (r.drift === undefined) return
    assert.equal(r.drift.report.totals.lost, 31, '截断丢弃的 31 条逐条进丢失清单')
    assert.ok(
      r.drift.report.lost.some((x) => x.content.startsWith('截断测试条目-099-')) &&
      r.drift.report.lost.some((x) => x.content.startsWith('截断测试条目-129-')),
      '丢失清单覆盖第一条与最后一条没落地的条目（清单按 key 排序，可逐条核对）',
    )
    assert.equal(r.drift.report.totals.added, 0, '全新目标无卡外内容')
    assert.equal(r.drift.truncated, true, '31×1200 字符清单超 16K → 显示截断如实打标')
    assert.match(r.detail, /超 120000 字符部分截断/)
  } finally {
    rmRf(home); rmRf(handoff)
  }
})

test('absorb：幂等重吸（0 追加）——drift 五类全零（重吸后快照与目标仍一致）', () => {
  const sourceHome = tmpDir('repeat-src')
  const home = tmpDir('repeat-dst')
  const handoff = tmpDir('repeat-handoff')
  try {
    const id = makeArchivedMemoryCard(handoff, sourceHome, ['偏好 bun。', '测试用例先写。'])
    absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
    const r2 = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
    assert.equal(r2.ok, true)
    if (!r2.ok || 'sidecar' in r2) return
    assert.equal(r2.appended, 0)
    assert.ok(r2.drift !== undefined)
    if (r2.drift === undefined) return
    assert.equal(r2.drift.report.totals.added, 0)
    assert.equal(r2.drift.report.totals.lost, 0)
    assert.equal(r2.drift.report.afterCount, 2, '重吸后目标不变')
  } finally {
    rmRf(sourceHome); rmRf(home); rmRf(handoff)
  }
})

test('absorb：未执行（confirm 缺省拒绝）不出审计、零写盘；审计失败路径 fail-open 缺省不拦吸收', () => {
  const sourceHome = tmpDir('refuse-src')
  const home = tmpDir('refuse-dst')
  const handoff = tmpDir('refuse-handoff')
  try {
    const id = makeArchivedMemoryCard(handoff, sourceHome, ['未确认的一条。'])
    const r = absorbCard({ id, target: 'claude-user' }, { dir: handoff, home })
    assert.equal(r.ok, false, 'confirm 缺省拒绝')
    if (r.ok) return
    assert.match(r.error, /两步确认/)
    const text = renderAbsorb({}, r).map((x) => x.text).join('\n')
    assert.doesNotMatch(text, /📋 记忆漂移审计/, '未执行不出审计')
    // fail-open：审计组合层任何异常都不得让吸收失败——用敌意行内容真跑一次 absorb 佐证
    const id2 = writeArchivedMemoryCard(handoff, ['\u0000带控制字符的一条。', '正常的一条。'])
    const r2 = absorbCard({ id: id2, target: 'claude-user', confirm: true }, { dir: handoff, home })
    assert.equal(r2.ok, true, `敌意内容不拦吸收：${r2.ok ? '' : r2.error}`)
    if (!r2.ok || 'sidecar' in r2) return
    assert.ok(r2.drift !== undefined, '敌意内容照常出审计（消毒口径内）')
  } finally {
    rmRf(sourceHome); rmRf(home); rmRf(handoff)
  }
})

// ---------------------------------------------------------------- ④ 回执渲染面

test('renderAbsorb：drift 缺席零渲染、截断标注如实、结构化字段缺失防御不抛', () => {
  const okNoDrift = renderAbsorb({}, { ok: true, id: 'x', target: 'claude-user', agent: 'Claude Code', path: '/p', appended: 1, deduped: 0, detail: 'd' })
  assert.doesNotMatch(okNoDrift.map((x) => x.text).join('\n'), /📋 记忆漂移审计/, '无审计零渲染')
  const truncated = renderAbsorb({}, {
    ok: true, id: 'x', target: 'claude-user', agent: 'Claude Code', path: '/p', appended: 1, deduped: 0,
    drift: { report: { totals: { added: 3, lost: 2, stale: 0, conflicts: 0, downgrades: 0 } }, markdown: '# 记忆漂移审计报告\n……', truncated: true },
  }).map((x) => x.text).join('\n')
  assert.match(truncated, /新增 3 \/ 丢失 2/)
  assert.match(truncated, /显示已截断；结构化 report 完整未截/)
  // 敌意 value：drift 字段形态残缺不抛（渲染面 fail-open）
  const hostile = renderAbsorb({}, { ok: true, target: 'claude-user', drift: { markdown: 42 } })
  assert.doesNotMatch(hostile.map((x) => x.text).join('\n'), /📋 记忆漂移审计/)
  assert.doesNotThrow(() => renderAbsorb({}, { ok: true, target: 'claude-user', drift: null }))
})

// ---------------------------------------------------------------- ⑤ 不建新存储（负向断言）

test('absorb 全程零新增存储：HANDOFF_HOME 只有既有面（archived 快照是 0.2.x 既有回滚面，非漂移存储）', () => {
  const sourceHome = tmpDir('nostore-src')
  const home = tmpDir('nostore-dst')
  const handoff = tmpDir('nostore-handoff')
  try {
    const id = makeArchivedMemoryCard(handoff, sourceHome, ['不落新存储的一条。'])
    const r = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
    assert.equal(r.ok, true)
    if (!r.ok || 'sidecar' in r) return
    assert.ok(r.drift !== undefined)
    // HANDOFF_HOME 树里不出现任何漂移台账/清单文件——审计即算即弃，只在结果与回执里
    const files = walk('')
    assert.ok(files.every((f) => !/drift|audit/i.test(f)), `不得新增漂移存储文件：${files.join('、')}`)
    // JSONL 只允许既有台账（lifecycle 死亡地图 + v3/receipts 审计回执 + v3/undo 撤销台账
    // ——取件/撤销既有落账，非漂移存储）
    assert.ok(
      files.every((f) => !f.endsWith('.jsonl') || /lifecycle|v3\/(receipts|undo)\.jsonl$/.test(f.split('\\').join('/'))),
      `JSONL 只允许既有台账：${files.filter((f) => f.endsWith('.jsonl')).join('、')}`,
    )
    function walk(rel: string): string[] {
      let entries: string[]
      try { entries = readdirSync(join(handoff, rel)) } catch { return [] }
      return entries.flatMap((e) => {
        const child = rel === '' ? e : `${rel}/${e}`
        try { return statSync(join(handoff, child)).isDirectory() ? walk(child) : [child] } catch { return [] }
      })
    }
  } finally {
    rmRf(sourceHome); rmRf(home); rmRf(handoff)
  }
})
