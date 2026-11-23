/**
 * 开放交接卡协议 v1 数据面回归（0.3 旗舰1 地基）。
 * 纯函数测试：不落盘、不碰宿主、不调模型、不依赖其他新模块。
 * 覆盖：round-trip / 确定性序列化 / 老卡降级 / 缺字段 / 非法版本 / 消毒 /
 * conformance / 字段级 diff / 四个适配器桩 / fail-open 兜底。
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  ANCHOR_KINDS,
  HARNESS_KINDS,
  HANDOFF_CARD_VERSION,
  HANDOFF_LIMITS,
  SIGNATURE_ALGORITHMS,
  diffHandoffCards,
  fromClaudeCode,
  fromCodex,
  fromDsh,
  parseHandoffCard,
  serializeHandoffCard,
  toDsh,
  validateHandoffCard,
  type HandoffCardV1,
  type HandoffViolation,
} from '../src/handoff-schema.ts'

function makeCard(overrides: Partial<HandoffCardV1> = {}): HandoffCardV1 {
  return {
    version: HANDOFF_CARD_VERSION,
    id: 'card-001',
    createdAt: '2026-11-24T09:00:00.000Z',
    source: { harness: 'dsh', sessionId: 'sess-001', machine: 'box-a' },
    sections: {
      goal: '修好登录',
      files: 'src/login.ts',
      done: '已复现',
      remaining: '跑测试',
      stopped: '停在测试前。最安全的第一步：npm test',
      warnings: '无',
    },
    extras: { tenant: 'team-a' },
    ...overrides,
  }
}

function rulesAt(violations: HandoffViolation[], path: string): string[] {
  return violations.filter((v) => v.path === path).map((v) => v.rule)
}

// =========================================================================== 解析 / 序列化

describe('解析与确定性序列化', () => {
  test('正常 round-trip：序列化 → JSON.parse → 解析，卡面逐字段相等', () => {
    const card = makeCard()
    const serialized = serializeHandoffCard(card)
    assert.equal(serialized.ok, true)
    if (!serialized.ok) return
    const parsed = parseHandoffCard(JSON.parse(serialized.json))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.deepEqual(parsed.card, card)
    assert.equal(parsed.legacy, false)
    assert.deepEqual(parsed.notes, [])
  })

  test('确定性：字段插入顺序不同的同构卡产出完全一致的 JSON（key 递归排序）', () => {
    const a = makeCard({ extras: { z: 1, a: 2, nested: { y: 1, x: 2 } } })
    const b = makeCard({ extras: { nested: { x: 2, y: 1 }, a: 2, z: 1 } })
    const sa = serializeHandoffCard(a)
    const sb = serializeHandoffCard(b)
    assert.equal(sa.ok, true)
    assert.equal(sb.ok, true)
    if (!sa.ok || !sb.ok) return
    assert.equal(sa.json, sb.json)
    assert.ok(sa.json.indexOf('"a"') < sa.json.indexOf('"z"'), 'extras 内部 key 已排序')
    assert.ok(sa.bytes > 0)
  })

  test('omitSignature：签名前序列化可剔除 signature 并留下警告', () => {
    const card = makeCard({ signature: { algorithm: 'sha256', value: 'a'.repeat(64) } })
    const full = serializeHandoffCard(card)
    const unsigned = serializeHandoffCard(card, { omitSignature: true })
    assert.equal(full.ok, true)
    assert.equal(unsigned.ok, true)
    if (!full.ok || !unsigned.ok) return
    assert.match(full.json, /"signature"/)
    assert.doesNotMatch(unsigned.json, /"signature"/)
    assert.ok(unsigned.warnings.some((w) => w.includes('omitSignature')))
  })

  test('老卡降级：无 version、六段平铺在顶层 → legacy 标记 + notes，不伪造来源/时间', () => {
    const parsed = parseHandoffCard({ goal: '老卡目标', files: '', done: '', remaining: '', stopped: '', warnings: '' })
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.legacy, true)
    assert.equal(parsed.version, 'legacy')
    assert.equal(parsed.card.version, 'legacy')
    assert.equal(parsed.card.sections.goal, '老卡目标')
    assert.equal(parsed.card.source.harness, '')
    assert.equal(parsed.card.createdAt, '')
    assert.ok(parsed.notes.some((n) => n.includes('老卡')))
    assert.ok(parsed.notes.some((n) => n.includes('未伪造')))
    const conformance = validateHandoffCard(parsed.card)
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.equal(conformance.valid, false)
    assert.ok(conformance.violations.some((v) => v.path === 'version' && v.rule === 'closedSet'))
  })

  test('缺字段：仅 version=1.0 → 逐字段空串/空对象降级并标注，不抛不编', () => {
    const parsed = parseHandoffCard({ version: '1.0' })
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.legacy, false)
    assert.equal(parsed.card.id, '')
    assert.equal(parsed.card.createdAt, '')
    assert.equal(parsed.card.sections.goal, '')
    assert.deepEqual(parsed.card.extras, {})
    assert.ok(parsed.notes.length >= 8)
    const conformance = validateHandoffCard(parsed.card)
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.ok(rulesAt(conformance.violations, 'id').includes('required'))
    assert.ok(rulesAt(conformance.violations, 'createdAt').includes('required'))
    assert.ok(rulesAt(conformance.violations, 'source.harness').includes('closedSet'))
  })

  test('非法/未知版本：字符串 2.0、数字 99、对象版本一律 ok:false 且带回原标记', () => {
    for (const version of ['2.0', 99, { major: 2 }]) {
      const parsed = parseHandoffCard({ ...makeCard(), version })
      assert.equal(parsed.ok, false, `版本 ${String(version)} 必须被拒`)
      if (parsed.ok) continue
      assert.match(parsed.error, /未知版本/)
      assert.match(parsed.error, /不降级/)
    }
  })

  test('版本别名 v1 / 1 / 1（数字）归一为 1.0 并在 notes 留痕', () => {
    for (const version of ['v1', '1', 1]) {
      const parsed = parseHandoffCard({ ...makeCard(), version })
      assert.equal(parsed.ok, true)
      if (!parsed.ok) continue
      assert.equal(parsed.card.version, HANDOFF_CARD_VERSION)
      assert.equal(parsed.legacy, false)
      assert.ok(parsed.notes.some((n) => n.includes('非规范')))
    }
  })

  test('字符串消毒：路径穿越 / ANSI / 控制字符 / javascript: 注入全部剥离并标注', () => {
    const parsed = parseHandoffCard(makeCard({
      id: '../../evil',
      createdAt: 'javascript:alert(1)',
      source: { harness: 'dsh', sessionId: '..\\..\\secret', machine: 'box\u0000a' },
    }))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.ok(!parsed.card.id.includes('..'), 'id 穿越片段被剥离')
    assert.ok(!parsed.card.createdAt.includes('javascript:'), '危险 URI 被剥离')
    assert.ok(!parsed.card.source.sessionId.includes('..'), 'sessionId 穿越片段被剥离')
    assert.ok(!parsed.card.source.machine.includes('\u0000'), '控制字符被剥离')
    assert.ok(parsed.notes.some((n) => n.includes('路径穿越')))
    assert.ok(parsed.notes.some((n) => n.includes('注入防护')))
  })

  test('超长输入：六段与 id 按上限截断，notes 如实标注', () => {
    const base = makeCard()
    const parsed = parseHandoffCard(makeCard({
      id: 'c'.repeat(300),
      sections: { ...base.sections, goal: '长'.repeat(5000) },
    }))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.card.id.length, HANDOFF_LIMITS.id)
    assert.equal(parsed.card.sections.goal.length, HANDOFF_LIMITS.section)
    assert.equal(parsed.notes.filter((n) => n.includes('截断')).length, 2)
  })
})

// =========================================================================== conformance

describe('conformance 检查', () => {
  test('健康卡：valid=true、violations 为空、checked 覆盖足量规则', () => {
    const conformance = validateHandoffCard(makeCard({
      anchors: [{ kind: 'file', ref: 'src/login.ts', note: '改动点' }],
      payload: { axis: 'session' },
      signature: { algorithm: 'sha256', value: 'a'.repeat(64) },
    }))
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.equal(conformance.valid, true)
    assert.deepEqual(conformance.violations, [])
    assert.ok(conformance.checked > 10)
  })

  test('违规卡：闭集 / 格式 / 长度 / 穿越逐项列出，valid=false', () => {
    const conformance = validateHandoffCard(makeCard({
      id: '../bad',
      createdAt: 'yesterday',
      source: { harness: 'emacs', sessionId: 's', machine: 'm' },
      anchors: [{ kind: 'weird', ref: '../../secret' }],
      signature: { algorithm: 'md5', value: 'xyz' },
    }))
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.equal(conformance.valid, false)
    assert.ok(rulesAt(conformance.violations, 'id').includes('traversal'))
    assert.ok(rulesAt(conformance.violations, 'id').includes('format'))
    assert.ok(rulesAt(conformance.violations, 'createdAt').includes('format'))
    assert.ok(rulesAt(conformance.violations, 'source.harness').includes('closedSet'))
    assert.ok(rulesAt(conformance.violations, 'anchors[0].kind').includes('closedSet'))
    assert.ok(rulesAt(conformance.violations, 'anchors[0].ref').includes('traversal'))
    assert.ok(rulesAt(conformance.violations, 'signature.algorithm').includes('closedSet'))
    assert.ok(rulesAt(conformance.violations, 'signature.value').includes('format'))
  })

  test('闭集常量：harness / anchor kind / signature algorithm 均含预期值', () => {
    assert.ok(HARNESS_KINDS.includes('unknown'))
    assert.ok(HARNESS_KINDS.includes('claude-code'))
    assert.ok(ANCHOR_KINDS.includes('other'))
    assert.deepEqual([...SIGNATURE_ALGORITHMS], ['sha256'])
  })
})

// =========================================================================== 字段级 diff

describe('字段级 diff（旗舰4 记忆漂移审计地基）', () => {
  test('六段字段：仅变动段进 changes，path/area/kind/before/after 齐全', () => {
    const a = makeCard()
    const b = makeCard({ sections: { ...a.sections, goal: '新目标' } })
    const diff = diffHandoffCards(a, b)
    assert.equal(diff.ok, true)
    if (!diff.ok) return
    assert.deepEqual(diff.changedPaths, ['sections.goal'])
    assert.equal(diff.changes[0]?.area, 'sections')
    assert.equal(diff.changes[0]?.kind, 'changed')
    assert.equal(diff.changes[0]?.before, '修好登录')
    assert.equal(diff.changes[0]?.after, '新目标')
  })

  test('身份与来源字段：id / source.machine 分别归入 identity / source', () => {
    const a = makeCard()
    const b = makeCard({ id: 'card-002', source: { ...a.source, machine: 'box-b' } })
    const diff = diffHandoffCards(a, b)
    assert.equal(diff.ok, true)
    if (!diff.ok) return
    assert.deepEqual(diff.changedPaths, ['id', 'source.machine'])
    assert.equal(diff.changes[0]?.area, 'identity')
    assert.equal(diff.changes[1]?.area, 'source')
  })

  test('可选字段：新增 anchors/payload 为 added，反向为 removed', () => {
    const a = makeCard()
    const b = makeCard({ anchors: [{ kind: 'file', ref: 'a.ts' }], payload: { x: 1 } })
    const forward = diffHandoffCards(a, b)
    const backward = diffHandoffCards(b, a)
    assert.equal(forward.ok, true)
    assert.equal(backward.ok, true)
    if (!forward.ok || !backward.ok) return
    assert.ok(forward.changes.some((c) => c.path === 'anchors' && c.kind === 'added'))
    assert.ok(forward.changes.some((c) => c.path === 'payload' && c.kind === 'added'))
    assert.ok(backward.changes.some((c) => c.path === 'anchors' && c.kind === 'removed'))
    assert.ok(backward.changes.some((c) => c.path === 'payload' && c.kind === 'removed'))
  })

  test('对象字段按规范化 JSON 比较：key 顺序不同不算漂移', () => {
    const a = makeCard({ extras: { x: 1, y: { p: 2, q: 3 } } })
    const b = makeCard({ extras: { y: { q: 3, p: 2 }, x: 1 } })
    const diff = diffHandoffCards(a, b)
    assert.equal(diff.ok, true)
    if (!diff.ok) return
    assert.deepEqual(diff.changes, [])
  })
})

// =========================================================================== 适配器桩

describe('格式适配骨架（未实机验证）', () => {
  test('fromClaudeCode：session_id / files_modified / outcome / next_steps 映射并标注桩', () => {
    const result = fromClaudeCode({
      session_id: 'sess-claude',
      goal: '修登录',
      files_modified: 'src/login.ts',
      outcome: '已定位',
      next_steps: '写测试',
      blocked: '等 review',
      risks: '时间紧',
      machine: 'mbp',
      created_at: '2026-11-24T10:00:00Z',
    })
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.adapter, 'claude-code')
    assert.equal(result.verified, false)
    assert.equal(result.card.source.harness, 'claude-code')
    assert.equal(result.card.source.sessionId, 'sess-claude')
    assert.equal(result.card.sections.goal, '修登录')
    assert.equal(result.card.sections.files, 'src/login.ts')
    assert.equal(result.card.sections.done, '已定位')
    assert.equal(result.card.sections.remaining, '写测试')
    assert.ok(result.notes.some((n) => n.includes('未实机验证')))
  })

  test('fromCodex：嵌套 thread.id / changed_files / finalAnswer 映射', () => {
    const result = fromCodex({
      thread: { id: 'th-7' },
      goal: '重构',
      changed_files: 'src/a.ts',
      finalAnswer: '完成',
      next_steps: '发布',
      interrupted: '无',
      warnings: 'W',
    })
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.adapter, 'codex')
    assert.equal(result.verified, false)
    assert.equal(result.card.source.sessionId, 'th-7')
    assert.equal(result.card.sections.files, 'src/a.ts')
    assert.equal(result.card.sections.done, '完成')
    assert.ok(result.notes.some((n) => n.includes('未实机验证')))
  })

  test('toDsh → fromDsh 往返：六段保留，v1 全量字段寄存 extras.handoffCard', () => {
    const card = makeCard({ signature: { algorithm: 'sha256', value: 'a'.repeat(64) } })
    const native = toDsh(card)
    assert.equal(native.ok, true)
    if (!native.ok) return
    assert.equal(native.verified, false)
    assert.equal(native.card.goal, card.sections.goal)
    assert.equal(native.card.stopped, card.sections.stopped)
    const stored = native.card.extras.handoffCard as Record<string, unknown>
    assert.equal(stored.version, '1.0')
    assert.equal(stored.id, 'card-001')
    assert.ok(native.notes.some((n) => n.includes('未实机验证')))
    const back = fromDsh(native.card)
    assert.equal(back.ok, true)
    if (!back.ok) return
    assert.equal(back.adapter, 'dsh')
    assert.equal(back.card.id, 'card-001')
    assert.equal(back.card.source.harness, 'dsh')
    assert.equal(back.card.sections.goal, card.sections.goal)
  })
})

// =========================================================================== fail-open

test('fail-open：所有入口对 null / 非对象 / 循环引用返回 ok:false，绝不 throw', () => {
  assert.equal(parseHandoffCard(null).ok, false)
  assert.equal(serializeHandoffCard(null as never).ok, false)
  assert.equal(validateHandoffCard(null as never).ok, false)
  assert.equal(diffHandoffCards(null as never, makeCard()).ok, false)
  assert.equal(fromClaudeCode(42).ok, false)
  assert.equal(fromCodex('x').ok, false)
  assert.equal(fromDsh([]).ok, false)
  assert.equal(toDsh(null as never).ok, false)
  const circular: Record<string, unknown> = {}
  circular.self = circular
  assert.equal(serializeHandoffCard(makeCard({ extras: circular })).ok, false)
})
