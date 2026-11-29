/**
 * 开放交接卡协议 v1 · conformance 兼容性套件（0.3 旗舰1 / D4 结项 F1c）。
 *
 * 范围：src/handoff-schema.ts 数据面的协议级回归——
 * ① 六段卡 v1 解析 / 序列化 / 校验 / diff 的 roundtrip 矩阵（含 legacy 与版本别名）；
 * ② golden 样例卡字节冻结（tests/golden/handoff/，内容全部中性虚构，零真实数据）；
 * ③ 四向适配器（fromClaudeCode / fromCodex / fromDsh / toDsh）跨格式 roundtrip 与失真清单；
 * ④ 越界值闭集（HANDOFF_LIMITS 单一出处逐项贴边）；
 * ⑤ 敌意输入闭集（非对象 / 怪对象 / 注入串 / 循环引用 / 原型污染，fail-open 不抛）。
 *
 * 纯函数测试：不落盘、不碰宿主、不调模型、不依赖其他模块；只读 golden 目录。
 * 与 tests/handoff-schema.spec.ts（行为回归）互补：本套件冻结协议契约，
 * 行为变化在这里现形，改对了才允许同步更新 golden 并说明原因。
 * @module dsh-takeover/handoff-schema-conformance
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  HARNESS_KINDS,
  HANDOFF_CARD_VERSION,
  HANDOFF_LIMITS,
  SECTION_KEYS,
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
  type HandoffDiffEntry,
  type HandoffSectionsV1,
  type HandoffSourceV1,
  type HandoffViolation,
} from '../src/handoff-schema.ts'

const GOLDEN_DIR = join(import.meta.dirname ?? '.', 'golden', 'handoff')

function readGolden(name: string): string {
  return readFileSync(join(GOLDEN_DIR, name), 'utf-8')
}

function rulesAt(violations: HandoffViolation[], path: string): string[] {
  return violations.filter((v) => v.path === path).map((v) => v.rule)
}

// --------------------------------------------------------------------------- 中性虚构样例（与 tests/golden/handoff/ 冻结对齐）

/** 全字段 v1 卡：内容全部虚构（demo-* / src/demo/*），与 golden 全文件逐字节一致 */
const FULL_CARD: HandoffCardV1 = {
  version: '1.0',
  id: 'demo-card-full-001',
  createdAt: '2026-01-01T00:00:00.000Z',
  source: { harness: 'dsh', sessionId: 'demo-session-a1', machine: 'demo-machine-01' },
  sections: {
    goal: '示例目标：把 demo 模块的回归测试修绿。',
    files: 'src/demo/widget.ts\nsrc/demo/widget.spec.ts',
    done: '已定位示例失败用例：demo 时间戳边界。',
    remaining: '重跑 demo 套件并核对示例快照。',
    stopped: '停在示例快照核对前，等待样例数据确认。',
    warnings: '示例警告：本卡数据仅用于协议样例，全部虚构。',
  },
  anchors: [
    { kind: 'file', ref: 'src/demo/widget.ts', note: '示例改动点' },
    { kind: 'commit', ref: 'demo-commit-00000001', note: '示例提交（虚构哈希占位）' },
    { kind: 'event', ref: 'demo-event-2026-01-01', note: '示例事件' },
  ],
  payload: { axis: 'demo', tenant: 'demo-team' },
  extras: { demoMarker: 'handoff-conformance', flags: { urgent: false, retries: 2 } },
  signature: { algorithm: 'sha256', value: 'ab'.repeat(32), signedAt: '2026-01-01T00:05:00.000Z' },
}

/** 最小合规 v1 卡：六段可全空串，仅身份/来源/版本必填 */
const MINIMAL_CARD: HandoffCardV1 = {
  version: '1.0',
  id: 'demo-card-min-002',
  createdAt: '2026-01-02T08:30:00.000Z',
  source: { harness: 'unknown', sessionId: 'demo-session-b2', machine: 'demo-machine-02' },
  sections: {
    goal: '示例最小卡：六段字段齐全即可流转。',
    files: '',
    done: '',
    remaining: '',
    stopped: '',
    warnings: '',
  },
  extras: {},
}

/** 外部格式输入样例（结构参照，非实机样本） */
const CLAUDE_FOREIGN = {
  id: 'demo-card-cc-004',
  session_id: 'demo-session-cc-4',
  machine: 'demo-machine-04',
  created_at: '2026-01-03T10:00:00.000Z',
  goal: '示例 Claude Code 交接：修好 demo 搜索。',
  files_modified: 'src/demo/search.ts',
  outcome: 'demo 复现并定位。',
  next_steps: '补 demo 用例。',
  blocked: '等待示例评审。',
  risks: '示例风险：样例数据偏差。',
  custom_field: '示例：协议未映射字段应被丢弃',
}

const CODEX_FOREIGN = {
  thread: { id: 'demo-thread-codex-5' },
  rollout_id: 424242,
  machine: 'demo-machine-05',
  created_at: '2026-01-04T12:00:00.000Z',
  task: '示例 Codex 交接：重构 demo 解析器。',
  changed_files: 'src/demo/parser.ts',
  finalAnswer: 'demo 重构完成。',
  next_steps: '示例：发布 demo 版本。',
  interrupted: '示例中断点：无。',
  errors: '示例错误：无。',
}

/** 老卡输入样例：无 version、六段平铺顶层、id/source 用别名键（cardId / harness_name / session_id / hostname） */
const LEGACY_FLAT = {
  cardId: 'demo-card-legacy-003',
  source: {
    harness_name: 'dsh',
    session_id: 'demo-session-c3',
    hostname: 'demo-machine-03',
  },
  goal: '老卡示例：六段平铺在顶层，无 version 字段。',
  files: 'src/demo/legacy.ts',
  done: '示例已完成事项。',
  remaining: '示例待办事项。',
  stopped: '示例停止点。',
  warnings: '示例警告。',
}

/** 干净的最小 raw 输入（供注入 / 越界矩阵克隆） */
function baseRaw(): Record<string, unknown> {
  return {
    version: '1.0',
    id: 'demo-card-matrix',
    createdAt: '2026-01-01T00:00:00.000Z',
    source: { harness: 'dsh', sessionId: 'demo-session-m1', machine: 'demo-machine-m1' },
    sections: { goal: '示例目标', files: '', done: '', remaining: '', stopped: '', warnings: '' },
    anchors: [{ kind: 'file', ref: 'src/demo/base.ts', note: '示例锚点' }],
    signature: { algorithm: 'sha256', value: 'cd'.repeat(32) },
    extras: {},
  }
}

/** golden 目录字节冻结比对：serializeHandoffCard 输出必须与文件逐字节一致 */
function expectCanonicalGolden(name: string, card: HandoffCardV1): void {
  const text = readGolden(name)
  const s = serializeHandoffCard(card)
  assert.equal(s.ok, true, `${name} 序列化必须成功`)
  if (!s.ok) return
  assert.equal(s.json, text, `${name} 与 serializeHandoffCard 规范化输出不一致（golden 漂移：解析/序列化行为变了，若是预期改进请同步再生 golden 并说明原因）`)
  assert.equal(s.bytes, Buffer.byteLength(text, 'utf8'), 'bytes 必须与 UTF-8 字节数一致')
}

// =========================================================================== ① golden 样例卡

describe('golden 样例卡（tests/golden/handoff/，全部中性虚构）', () => {
  test('隐私自检：golden 目录零真实数据（无盘符路径 / /Users/ 家目录特征）', () => {
    const LEAK = /[A-Za-z]:[\\/][^\s'"]{3,80}|\/Users\/[^\s'"//]+/
    const bad: string[] = []
    for (const f of readdirSync(GOLDEN_DIR)) {
      const text = readFileSync(join(GOLDEN_DIR, f), 'utf-8')
      if (LEAK.test(text)) bad.push(f)
    }
    assert.deepEqual(bad, [], `golden 泄漏真实路径特征：${bad.join('、')}`)
  })

  test('handoff-v1-full.json：字节冻结 + 语义 roundtrip + conformance 全绿', () => {
    const text = readGolden('handoff-v1-full.json')
    expectCanonicalGolden('handoff-v1-full.json', FULL_CARD)

    const parsed = parseHandoffCard(JSON.parse(text))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.legacy, false)
    assert.equal(parsed.version, HANDOFF_CARD_VERSION)
    assert.deepEqual(parsed.notes, [], '干净 golden 卡解析零降级说明')
    assert.deepEqual(parsed.card, FULL_CARD)

    const s2 = serializeHandoffCard(parsed.card)
    assert.equal(s2.ok, true)
    if (!s2.ok) return
    assert.equal(s2.json, text, '解析 → 再序列化必须回到原字节')

    const v = validateHandoffCard(parsed.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.equal(v.valid, true, '全字段 golden 卡必须通过 conformance')
    assert.deepEqual(v.violations, [])
  })

  test('handoff-v1-minimal.json：字节冻结 + 六段空串仍合规', () => {
    const text = readGolden('handoff-v1-minimal.json')
    expectCanonicalGolden('handoff-v1-minimal.json', MINIMAL_CARD)

    const parsed = parseHandoffCard(JSON.parse(text))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.deepEqual(parsed.card, MINIMAL_CARD)
    assert.deepEqual(parsed.notes, [])

    const v = validateHandoffCard(parsed.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.equal(v.valid, true, '六段空串是最小合规形态（required 只查存在性）')
    for (const key of SECTION_KEYS) {
      assert.ok(!v.violations.some((x) => x.path === `sections.${key}`), `sections.${key} 空串不得违规`)
    }
  })

  test('handoff-legacy-flat.json：别名解析 + legacy 降级如实标注 + 序列化一次性语义', () => {
    const raw = JSON.parse(readGolden('handoff-legacy-flat.json'))
    const parsed = parseHandoffCard(raw)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.legacy, true)
    assert.equal(parsed.version, 'legacy')
    assert.equal(parsed.card.version, 'legacy')
    assert.equal(parsed.card.id, 'demo-card-legacy-003', 'cardId 别名解析')
    assert.deepEqual(parsed.card.source, { harness: 'dsh', sessionId: 'demo-session-c3', machine: 'demo-machine-03' }, 'harness_name/session_id/hostname 别名解析')
    assert.equal(parsed.card.createdAt, '', '老卡无时间戳按空串降级，不伪造')
    assert.equal(parsed.card.sections.goal, '老卡示例：六段平铺在顶层，无 version 字段。')
    assert.ok(parsed.notes.some((n) => n.includes('老卡')))
    assert.ok(parsed.notes.some((n) => n.includes('sections 缺失或非对象')))
    assert.ok(parsed.notes.some((n) => n.includes('未伪造')))

    const v = validateHandoffCard(parsed.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.equal(v.valid, false, 'legacy 卡过 conformance 必须显式违规，不冒充 1.0')
    assert.ok(rulesAt(v.violations, 'version').includes('closedSet'))
    assert.ok(rulesAt(v.violations, 'createdAt').includes('required'))

    const s = serializeHandoffCard(parsed.card)
    assert.equal(s.ok, true)
    if (!s.ok) return
    assert.match(s.json, /"version":"legacy"/)
    const rep = parseHandoffCard(JSON.parse(s.json))
    assert.equal(rep.ok, false, 'legacy 序列化产物不可再解析（version=legacy 非合法标签，一次性语义是已知契约）')
    if (rep.ok) return
    assert.match(rep.error, /未知版本/)
    assert.match(rep.error, /legacy/)
    assert.match(rep.error, /不降级/)
  })

  test('handoff-foreign-claude-code.json：别名字段映射 + 未映射字段丢弃 + 桩标注', () => {
    const raw = JSON.parse(readGolden('handoff-foreign-claude-code.json'))
    const r = fromClaudeCode(raw)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.adapter, 'claude-code')
    assert.equal(r.verified, false, '适配器桩恒为未实机验证')
    assert.ok(r.notes.some((n) => n.includes('未实机验证')))
    assert.equal(r.card.source.harness, 'claude-code')
    assert.equal(r.card.id, 'demo-card-cc-004')
    assert.equal(r.card.createdAt, '2026-01-03T10:00:00.000Z')
    assert.equal(r.card.source.sessionId, 'demo-session-cc-4')
    assert.equal(r.card.source.machine, 'demo-machine-04')
    assert.equal(r.card.sections.goal, '示例 Claude Code 交接：修好 demo 搜索。')
    assert.equal(r.card.sections.files, 'src/demo/search.ts')
    assert.equal(r.card.sections.done, 'demo 复现并定位。')
    assert.equal(r.card.sections.remaining, '补 demo 用例。')
    assert.equal(r.card.sections.stopped, '等待示例评审。')
    assert.equal(r.card.sections.warnings, '示例风险：样例数据偏差。')
    assert.equal(r.card.anchors, undefined, '外部 anchors 不映射（失真清单 D1）')
    assert.equal(r.card.payload, undefined)
    assert.equal(r.card.signature, undefined)
    assert.deepEqual(r.card.extras, {}, '样例无 extras，custom_field 等未映射顶层键整体丢弃')
    const v = validateHandoffCard(r.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.equal(v.valid, true, '适配产物必须是合规 v1 卡')
  })

  test('handoff-foreign-codex.json：嵌套 thread.id / 键别名映射 + 桩标注', () => {
    const raw = JSON.parse(readGolden('handoff-foreign-codex.json'))
    const r = fromCodex(raw)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.adapter, 'codex')
    assert.equal(r.verified, false)
    assert.ok(r.notes.some((n) => n.includes('未实机验证')))
    assert.equal(r.card.source.harness, 'codex')
    assert.equal(r.card.source.sessionId, 'demo-thread-codex-5', '嵌套 thread.id 命中 sessionId')
    assert.equal(r.card.source.machine, 'demo-machine-05')
    assert.equal(r.card.sections.goal, '示例 Codex 交接：重构 demo 解析器。', 'task 别名 → goal')
    assert.equal(r.card.sections.files, 'src/demo/parser.ts', 'changed_files → files')
    assert.equal(r.card.sections.done, 'demo 重构完成。', 'finalAnswer → done')
    assert.equal(r.card.sections.remaining, '示例：发布 demo 版本。')
    assert.equal(r.card.sections.stopped, '示例中断点：无。', 'interrupted → stopped')
    assert.equal(r.card.sections.warnings, '示例错误：无。', 'errors → warnings')
    assert.equal(r.card.anchors, undefined)
    assert.equal(r.card.payload, undefined)
    assert.equal(r.card.signature, undefined)
  })

  test('handoff-dsh-native.json：fromDsh 回读 + extras.handoffCard 寄存完整性', () => {
    const raw = JSON.parse(readGolden('handoff-dsh-native.json'))
    const back = fromDsh(raw)
    assert.equal(back.ok, true)
    if (!back.ok) return
    assert.equal(back.adapter, 'dsh')
    assert.equal(back.verified, false)
    assert.ok(back.notes.some((n) => n.includes('未实机验证')))
    assert.deepEqual(back.card.sections, FULL_CARD.sections, '六段经 DSH 原生形态无损往返')
    assert.equal(back.card.id, FULL_CARD.id, 'id 从 extras.handoffCard 兜底')
    assert.equal(back.card.createdAt, FULL_CARD.createdAt)
    assert.equal(back.card.source.sessionId, 'demo-session-a1')
    assert.equal(back.card.source.machine, 'demo-machine-01')

    const registry = back.card.extras.handoffCard as Record<string, unknown>
    assert.equal(registry.version, '1.0')
    assert.deepEqual(registry.source, FULL_CARD.source)
    assert.deepEqual(registry.anchors, FULL_CARD.anchors, 'anchors 全量寄存在 extras.handoffCard')
    assert.deepEqual(registry.payload, FULL_CARD.payload)
    assert.deepEqual(registry.signature, FULL_CARD.signature)

    assert.equal(back.card.anchors, undefined, '顶层 anchors 不复位（失真清单 D3）')
    assert.equal(back.card.payload, undefined)
    assert.equal(back.card.signature, undefined)

    const v = validateHandoffCard(back.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.equal(v.valid, true, '回读卡必须仍是合规 v1 卡')
    const s = serializeHandoffCard(back.card)
    assert.equal(s.ok, true)
    if (!s.ok) return
    const p2 = parseHandoffCard(JSON.parse(s.json))
    assert.equal(p2.ok, true)
    if (!p2.ok) return
    assert.deepEqual(p2.card, back.card, '回读卡序列化 → 解析零漂移')
  })
})

// =========================================================================== ② roundtrip 矩阵（解析 / 序列化 / 校验 / diff）

describe('六段卡 v1 roundtrip 矩阵（解析 → 序列化 → 解析 → 序列化 → diff/校验）', () => {
  const matrix: Array<{ name: string; raw: unknown; reparse: 'ok' | 'rejected' }> = [
    { name: 'v1 全字段卡', raw: FULL_CARD, reparse: 'ok' },
    { name: 'v1 最小卡', raw: MINIMAL_CARD, reparse: 'ok' },
    { name: '版本别名 v1', raw: { ...FULL_CARD, version: 'v1' }, reparse: 'ok' },
    { name: '数字版本 1', raw: { ...FULL_CARD, version: 1 }, reparse: 'ok' },
    { name: '仅 anchors 可选段', raw: { ...MINIMAL_CARD, anchors: FULL_CARD.anchors }, reparse: 'ok' },
    { name: '仅 payload 可选段', raw: { ...MINIMAL_CARD, payload: FULL_CARD.payload }, reparse: 'ok' },
    { name: '仅 signature 可选段', raw: { ...MINIMAL_CARD, signature: FULL_CARD.signature }, reparse: 'ok' },
  ]

  for (const row of matrix) {
    test(`矩阵 · ${row.name}：两次解析逐字段相等，序列化字节稳定，diff 零漂移`, () => {
      const p1 = parseHandoffCard(row.raw)
      assert.equal(p1.ok, true, `${row.name} 首次解析必须成功`)
      if (!p1.ok) return
      const p1again = parseHandoffCard(row.raw)
      assert.equal(p1again.ok, true)
      if (!p1again.ok) return
      assert.deepEqual(p1again.card, p1.card, '同一输入两次解析结果确定一致')
      assert.deepEqual(p1again.notes, p1.notes)

      const s1 = serializeHandoffCard(p1.card)
      assert.equal(s1.ok, true)
      if (!s1.ok) return
      assert.equal(s1.bytes, Buffer.byteLength(s1.json, 'utf8'))
      const s1again = serializeHandoffCard(p1.card)
      assert.equal(s1again.ok, true)
      if (!s1again.ok) return
      assert.equal(s1again.json, s1.json, '同一卡两次序列化字节一致')

      const p2 = parseHandoffCard(JSON.parse(s1.json))
      if (row.reparse === 'ok') {
        assert.equal(p2.ok, true, '序列化产物必须可再解析')
        if (!p2.ok) return
        assert.deepEqual(p2.card, p1.card, 'roundtrip 后卡面逐字段相等')
        const s2 = serializeHandoffCard(p2.card)
        assert.equal(s2.ok, true)
        if (!s2.ok) return
        assert.equal(s2.json, s1.json, 'roundtrip 后序列化字节不变')
        const d = diffHandoffCards(p1.card, p2.card)
        assert.equal(d.ok, true)
        if (!d.ok) return
        assert.deepEqual(d.changes, [], 'roundtrip 前后字段级 diff 必须为零漂移')
        const v1 = validateHandoffCard(p1.card)
        const v2 = validateHandoffCard(p2.card)
        assert.equal(v1.ok, true)
        assert.equal(v2.ok, true)
        if (!v1.ok || !v2.ok) return
        assert.deepEqual(v1.violations, v2.violations, 'roundtrip 前后 conformance 结论一致')
      } else {
        assert.equal(p2.ok, false, '不可再解析形态必须显式拒绝')
        if (p2.ok) return
        assert.match(p2.error, /未知版本/)
        assert.match(p2.error, /不降级/)
      }
    })
  }

  test('矩阵 · legacy 老卡：解析/序列化确定，序列化产物被拒绝（见 golden 用例）', () => {
    const p1 = parseHandoffCard(LEGACY_FLAT)
    assert.equal(p1.ok, true)
    if (!p1.ok) return
    const p1again = parseHandoffCard(LEGACY_FLAT)
    assert.equal(p1again.ok, true)
    if (!p1again.ok) return
    assert.deepEqual(p1again.card, p1.card)
    const s1 = serializeHandoffCard(p1.card)
    assert.equal(s1.ok, true)
    if (!s1.ok) return
    const s1again = serializeHandoffCard(p1.card)
    assert.equal(s1again.ok, true)
    if (!s1again.ok) return
    assert.equal(s1again.json, s1.json)
    const p2 = parseHandoffCard(JSON.parse(s1.json))
    assert.equal(p2.ok, false, 'legacy 序列化产物（version=legacy）按未知版本拒绝')
  })

  test('矩阵 · 适配器产出卡再入解析管线零漂移', () => {
    const adapted = fromClaudeCode(CLAUDE_FOREIGN)
    assert.equal(adapted.ok, true)
    if (!adapted.ok) return
    const p1 = parseHandoffCard(adapted.card)
    assert.equal(p1.ok, true, '适配产物（已是 v1 结构）必须可再解析')
    if (!p1.ok) return
    assert.deepEqual(p1.card, adapted.card)
    assert.deepEqual(p1.notes, [])
    const s1 = serializeHandoffCard(p1.card)
    assert.equal(s1.ok, true)
    if (!s1.ok) return
    const p2 = parseHandoffCard(JSON.parse(s1.json))
    assert.equal(p2.ok, true)
    if (!p2.ok) return
    assert.deepEqual(p2.card, p1.card)
    const d = diffHandoffCards(p1.card, p2.card)
    assert.equal(d.ok, true)
    if (!d.ok) return
    assert.deepEqual(d.changes, [])
  })

  test('矩阵 · 宽容输入：版本空白/大小写别名归一，Date 时间戳转 ISO，均留痕', () => {
    // ' 1.0 ' trim 后即规范标记：接受且不留归一说明；'V1'/'1' 为非规范别名：接受且必须留痕
    const spaced = parseHandoffCard({ ...FULL_CARD, version: ' 1.0 ' })
    assert.equal(spaced.ok, true, '带空白的规范版本标记必须被接受')
    if (!spaced.ok) return
    assert.equal(spaced.version, '1.0')
    assert.equal(spaced.card.version, HANDOFF_CARD_VERSION)
    assert.equal(spaced.notes.some((n) => n.includes('非规范')), false, '规范标记不得误报归一说明')
    for (const [version, detected] of [['V1', 'v1'], ['1', '1'], [1, '1']] as const) {
      const parsed = parseHandoffCard({ ...FULL_CARD, version })
      assert.equal(parsed.ok, true, `别名 ${String(version)} 必须被接受`)
      if (!parsed.ok) continue
      assert.equal(parsed.version, detected)
      assert.equal(parsed.card.version, HANDOFF_CARD_VERSION)
      assert.ok(parsed.notes.some((n) => n.includes('非规范')), '别名归一必须在 notes 留痕')
    }
    const dated = parseHandoffCard({ ...FULL_CARD, createdAt: new Date('2026-03-04T05:06:07.000Z') })
    assert.equal(dated.ok, true)
    if (!dated.ok) return
    assert.equal(dated.card.createdAt, '2026-03-04T05:06:07.000Z')
    assert.ok(dated.notes.some((n) => n.includes('Date 实例')))
  })
})

// =========================================================================== ③ 字段级 diff 矩阵

describe('字段级 diff 矩阵（逐字段变异 → changedPaths / area / kind 精确断言）', () => {
  interface DiffRow {
    name: string
    mutate: (a: HandoffCardV1) => HandoffCardV1
    paths: string[]
    area?: HandoffDiffEntry['area']
    kind?: HandoffDiffEntry['kind']
    /** 变异基卡；缺省用 FULL_CARD（可选段「从无到有」用 MINIMAL_CARD） */
    base?: HandoffCardV1
  }

  const rows: DiffRow[] = [
    ...SECTION_KEYS.map((key) => ({
      name: `六段 sections.${key}`,
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({
        ...a,
        sections: { ...a.sections, [key]: `${a.sections[key]}（已变动）` } as HandoffSectionsV1,
      }),
      paths: [`sections.${key}`],
      area: 'sections' as const,
      kind: 'changed' as const,
    })),
    { name: 'identity.version', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, version: 'legacy' }), paths: ['version'], area: 'identity', kind: 'changed' },
    { name: 'identity.id', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, id: 'demo-card-other' }), paths: ['id'], area: 'identity', kind: 'changed' },
    { name: 'identity.createdAt', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, createdAt: '2026-06-01T00:00:00.000Z' }), paths: ['createdAt'], area: 'identity', kind: 'changed' },
    ...(['harness', 'sessionId', 'machine'] as const).map((f) => ({
      name: `source.source.${f}`,
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, source: { ...a.source, [f]: `${a.source[f]}-x` } as HandoffSourceV1 }),
      paths: [`source.${f}`],
      area: 'source' as const,
      kind: 'changed' as const,
    })),
    {
      name: 'anchors 新增',
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, anchors: [...(a.anchors ?? []), { kind: 'message', ref: 'demo-msg-9' }] }),
      paths: ['anchors'],
      area: 'anchors',
      kind: 'changed',
    },
    { name: 'anchors 移除', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, anchors: undefined }), paths: ['anchors'], area: 'anchors', kind: 'removed' },
    {
      name: 'anchors 锚点 note 变动',
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({
        ...a,
        anchors: (a.anchors ?? []).map((x, i) => (i === 0 ? { ...x, note: `${x.note ?? ''}（变动）` } : x)),
      }),
      paths: ['anchors'],
      area: 'anchors',
      kind: 'changed',
    },
    { name: 'payload 新增', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, payload: { axis: 'demo' } }), paths: ['payload'], area: 'payload', kind: 'changed' },
    { name: 'payload 从无到有', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, payload: { axis: 'demo' } }), paths: ['payload'], area: 'payload', kind: 'added', base: MINIMAL_CARD },
    { name: 'payload 移除', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, payload: undefined }), paths: ['payload'], area: 'payload', kind: 'removed' },
    {
      name: 'payload 嵌套值变动',
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, payload: { axis: 'demo-2', tenant: 'demo-team' } }),
      paths: ['payload'],
      area: 'payload',
      kind: 'changed',
    },
    { name: 'signature 新增', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, signature: { algorithm: 'sha256', value: 'ef'.repeat(32) } }), paths: ['signature'], area: 'signature', kind: 'changed' },
    { name: 'signature 从无到有', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, signature: { algorithm: 'sha256', value: 'ef'.repeat(32) } }), paths: ['signature'], area: 'signature', kind: 'added', base: MINIMAL_CARD },
    { name: 'signature 移除', mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, signature: undefined }), paths: ['signature'], area: 'signature', kind: 'removed' },
    {
      name: 'signature 值变动',
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, signature: { ...a.signature!, value: '99'.repeat(32) } }),
      paths: ['signature'],
      area: 'signature',
      kind: 'changed',
    },
    {
      name: 'extras 键变动',
      mutate: (a: HandoffCardV1): HandoffCardV1 => ({ ...a, extras: { ...a.extras, newKey: 1 } }),
      paths: ['extras'],
      area: 'extras',
      kind: 'changed',
    },
  ]

  for (const row of rows) {
    test(`diff · ${row.name}`, () => {
      const baseCard = row.base ?? FULL_CARD
      const b = row.mutate(baseCard)
      const d = diffHandoffCards(baseCard, b)
      assert.equal(d.ok, true)
      if (!d.ok) return
      assert.deepEqual(d.changedPaths, row.paths, 'changedPaths 必须精确等于变异字段')
      for (const change of d.changes) {
        if (row.area !== undefined) assert.equal(change.area, row.area)
        if (row.kind !== undefined) assert.equal(change.kind, row.kind)
      }
      const reverse = diffHandoffCards(b, baseCard)
      assert.equal(reverse.ok, true)
      if (!reverse.ok) return
      assert.deepEqual(reverse.changedPaths, row.paths, '反向 diff 命中同一组字段')
    })
  }

  test('diff · anchors 乱序：数组保序语义，乱序算 changed（元素相同）', () => {
    const anchors = FULL_CARD.anchors ?? []
    assert.ok(anchors.length >= 2)
    const b: HandoffCardV1 = { ...FULL_CARD, anchors: [anchors[1]!, anchors[0]!, ...anchors.slice(2)] }
    const d = diffHandoffCards(FULL_CARD, b)
    assert.equal(d.ok, true)
    if (!d.ok) return
    assert.deepEqual(d.changedPaths, ['anchors'])
    const entry = d.changes[0]
    assert.equal(entry?.kind, 'changed')
    assert.equal(typeof entry?.before, 'string', '数组差异以规范化 JSON 字符串回显')
    assert.equal(typeof entry?.after, 'string')
  })

  test('diff · 对象键顺序不同不算漂移；相同卡零变化；非对象 fail-open', () => {
    const a: HandoffCardV1 = { ...MINIMAL_CARD, extras: { x: 1, y: { p: 2, q: 3 } } }
    const b: HandoffCardV1 = { ...MINIMAL_CARD, extras: { y: { q: 3, p: 2 }, x: 1 } }
    const d = diffHandoffCards(a, b)
    assert.equal(d.ok, true)
    if (!d.ok) return
    assert.deepEqual(d.changes, [])
    const same = diffHandoffCards(FULL_CARD, FULL_CARD)
    assert.equal(same.ok, true)
    if (!same.ok) return
    assert.deepEqual(same.changes, [])
    assert.deepEqual(same.changedPaths, [])
    assert.equal(diffHandoffCards(null as never, FULL_CARD).ok, false)
    assert.equal(diffHandoffCards(FULL_CARD, 'x' as never).ok, false)
  })
})

// =========================================================================== ④ 四向适配器跨格式 roundtrip 与失真清单

describe('四向适配器：跨格式 roundtrip 与失真清单（全部为桩，verified 恒 false）', () => {
  test('D1 · fromClaudeCode/fromCodex 丢弃外部 anchors/payload/signature 与未映射顶层键', () => {
    const foreign = {
      ...CLAUDE_FOREIGN,
      anchors: [{ kind: 'file', ref: 'src/demo/foreign.ts' }],
      payload: { axis: 'foreign' },
      signature: { algorithm: 'sha256', value: 'ab'.repeat(32) },
    }
    const r = fromClaudeCode(foreign)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.card.anchors, undefined)
    assert.equal(r.card.payload, undefined)
    assert.equal(r.card.signature, undefined)
    const r2 = fromCodex({ ...CODEX_FOREIGN, anchors: [{ kind: 'file', ref: 'x' }], payload: { p: 1 }, signature: { algorithm: 'sha256', value: 'ab'.repeat(32) } })
    assert.equal(r2.ok, true)
    if (!r2.ok) return
    assert.equal(r2.card.anchors, undefined)
    assert.equal(r2.card.payload, undefined)
    assert.equal(r2.card.signature, undefined)
  })

  test('D2 · fromDsh 强制 source.harness=dsh，寄存区里的原 harness 身份不回填顶层', () => {
    const native = {
      goal: '示例目标',
      files: '',
      done: '',
      remaining: '',
      stopped: '',
      warnings: '',
      extras: {
        handoffCard: {
          version: '1.0',
          id: 'demo-card-cc-004',
          createdAt: '2026-01-03T10:00:00.000Z',
          source: { harness: 'claude-code', sessionId: 'demo-session-cc-4', machine: 'demo-machine-04' },
        },
      },
    }
    const r = fromDsh(native)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.card.source.harness, 'dsh', 'fromDsh 恒标 dsh（失真：原 claude-code 身份只留在寄存区）')
    assert.equal(r.card.source.sessionId, 'demo-session-cc-4', 'sessionId/machine 从寄存区兜底回填')
    assert.equal(r.card.source.machine, 'demo-machine-04')
    assert.equal(r.card.id, 'demo-card-cc-004')
  })

  test('D3 · toDsh→fromDsh：顶层 anchors/payload/signature 降级进寄存区，六段与身份无损', () => {
    const native = toDsh(FULL_CARD)
    assert.equal(native.ok, true)
    if (!native.ok) return
    assert.equal(native.verified, false)
    assert.ok(native.notes.some((n) => n.includes('未实机验证')))
    const back = fromDsh(native.card)
    assert.equal(back.ok, true)
    if (!back.ok) return
    assert.deepEqual(back.card.sections, FULL_CARD.sections)
    assert.equal(back.card.id, FULL_CARD.id)
    assert.equal(back.card.createdAt, FULL_CARD.createdAt)
    assert.equal(back.card.source.sessionId, FULL_CARD.source.sessionId)
    assert.equal(back.card.source.machine, FULL_CARD.source.machine)
    assert.equal(back.card.source.harness, 'dsh', 'FULL_CARD 原本就是 dsh，身份不变')
    assert.equal(back.card.anchors, undefined, '顶层 anchors 不复位（寄存区承载）')
    assert.equal(back.card.payload, undefined)
    assert.equal(back.card.signature, undefined)
    const registry = back.card.extras.handoffCard as Record<string, unknown>
    assert.deepEqual(registry.anchors, FULL_CARD.anchors, 'anchors 完整寄存')
    assert.deepEqual(registry.payload, FULL_CARD.payload)
    assert.deepEqual(registry.signature, FULL_CARD.signature)
  })

  test('D4 · toDsh→fromDsh→toDsh 二次转换：寄存区收窄为身份四件套（已知收敛失真）', () => {
    const native1 = toDsh(FULL_CARD)
    assert.equal(native1.ok, true)
    if (!native1.ok) return
    const back = fromDsh(native1.card)
    assert.equal(back.ok, true)
    if (!back.ok) return
    const native2 = toDsh(back.card)
    assert.equal(native2.ok, true)
    if (!native2.ok) return
    const registry2 = native2.card.extras.handoffCard as Record<string, unknown>
    assert.deepEqual(Object.keys(registry2), ['version', 'id', 'createdAt', 'source'], '二次寄存只保留身份字段')
    assert.equal(registry2.anchors, undefined, 'anchors 在二次 toDsh 中从寄存区脱落（已知失真，如实断言）')
    assert.equal(registry2.payload, undefined)
    assert.equal(registry2.signature, undefined)
  })

  test('D5 · 适配器对非字符串外部段值静默降级为空串（不编造、不标注该字段）', () => {
    const r = fromClaudeCode({ session_id: 'demo-s', files_modified: ['a.ts', 'b.ts'], goal: '示例目标' })
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.card.sections.files, '', '数组型外部段值静默映射为空串')
    assert.equal(r.notes.some((n) => n.includes('files')), false, '该降级发生在适配层，parse 层无 per-field 标注（已知失真）')
    assert.equal(r.card.sections.goal, '示例目标')
  })

  test('D6 · 四向适配器对空输入不崩：恒 verified:false + 桩说明', () => {
    for (const [name, r] of [
      ['fromClaudeCode', fromClaudeCode({})],
      ['fromCodex', fromCodex({})],
      ['fromDsh', fromDsh({})],
    ] as const) {
      assert.equal(r.ok, true, `${name} 空对象应产出降级卡而非失败`)
      if (!r.ok) continue
      assert.equal(r.verified, false)
      assert.ok(r.notes.some((n) => n.includes('未实机验证')))
    }
    const t = toDsh({} as never)
    assert.equal(t.ok, true)
    if (!t.ok) return
    assert.equal(t.verified, false)
    assert.ok(t.notes.some((n) => n.includes('未实机验证')))
    assert.deepEqual(t.card, { goal: '', files: '', done: '', remaining: '', stopped: '', warnings: '', extras: { handoffCard: { version: undefined, id: undefined, createdAt: undefined, source: { harness: 'unknown', sessionId: '', machine: '' } } } }, '空卡 toDsh 产出去识别来源占位（不伪造 harness；缺失身份为 undefined 键）')
  })

  test('D7 · 跨格式链路 claude→v1→dsh→v1：六段与身份存活，harness 身份留在寄存区', () => {
    const cc = fromClaudeCode(CLAUDE_FOREIGN)
    assert.equal(cc.ok, true)
    if (!cc.ok) return
    const native = toDsh(cc.card)
    assert.equal(native.ok, true)
    if (!native.ok) return
    const back = fromDsh(native.card)
    assert.equal(back.ok, true)
    if (!back.ok) return
    const s = serializeHandoffCard(back.card)
    assert.equal(s.ok, true)
    if (!s.ok) return
    const p = parseHandoffCard(JSON.parse(s.json))
    assert.equal(p.ok, true)
    if (!p.ok) return
    assert.deepEqual(p.card.sections, cc.card.sections, '六段跨三格式无损')
    assert.equal(p.card.id, cc.card.id)
    assert.equal(p.card.createdAt, cc.card.createdAt)
    assert.equal(p.card.source.harness, 'dsh', '链路终点的顶层 harness 已被 fromDsh 改写（失真清单 D2）')
    const registry = p.card.extras.handoffCard as Record<string, unknown>
    const regSource = registry.source as Record<string, unknown>
    assert.equal(regSource.harness, 'claude-code', '原 harness 身份只存活在 extras.handoffCard 寄存区')
    const v = validateHandoffCard(p.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.equal(v.valid, true)
  })

  test('补充 · fromCodex 数字 rollout_id 与 extras 透传', () => {
    const r = fromCodex({ rollout_id: 424242, task: '示例目标', extras: { demoExtra: 1 } })
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.card.source.sessionId, '424242', '有限数字 id 按 String 收编')
    assert.deepEqual(r.card.extras, { demoExtra: 1 }, 'extras 对象透传（经消毒）')
    const r2 = fromClaudeCode({ session_id: 'demo-s', goal: 'g', extras: { demoExtra: 'x' } })
    assert.equal(r2.ok, true)
    if (!r2.ok) return
    assert.deepEqual(r2.card.extras, { demoExtra: 'x' })
  })
})

// =========================================================================== ⑤ 越界值闭集（HANDOFF_LIMITS 单一出处逐项贴边）

describe('越界值闭集：各上限贴边不截断，超限截断/违规并如实标注', () => {
  test('id：128 贴边合规；129 截断至 128 + 标注；原始卡直检 maxLength 违规', () => {
    const atLimit = parseHandoffCard({ ...baseRaw(), id: 'd'.repeat(HANDOFF_LIMITS.id) })
    assert.equal(atLimit.ok, true)
    if (!atLimit.ok) return
    assert.equal(atLimit.card.id.length, HANDOFF_LIMITS.id)
    assert.equal(atLimit.notes.filter((n) => n.includes('截断')).length, 0)
    assert.equal(validateHandoffCard(atLimit.card).ok && true, true)
    const vAt = validateHandoffCard(atLimit.card)
    assert.equal(vAt.ok, true)
    if (!vAt.ok) return
    assert.deepEqual(vAt.violations.filter((x) => x.path === 'id'), [])

    const over = parseHandoffCard({ ...baseRaw(), id: 'd'.repeat(HANDOFF_LIMITS.id + 1) })
    assert.equal(over.ok, true)
    if (!over.ok) return
    assert.equal(over.card.id.length, HANDOFF_LIMITS.id)
    assert.ok(over.notes.some((n) => n.includes(`超过 ${HANDOFF_LIMITS.id} 字符`)))

    const rawCard: HandoffCardV1 = { ...FULL_CARD, id: 'd'.repeat(HANDOFF_LIMITS.id + 1) }
    const v = validateHandoffCard(rawCard)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'id').includes('maxLength'), `超过 ${HANDOFF_LIMITS.id} 字符上限（当前 ${HANDOFF_LIMITS.id + 1}）`)
  })

  test('六段：4000 贴边保留；4001 逐段截断至 4000 + 标注', () => {
    const atLimitRaw = baseRaw() as Record<string, unknown>
    atLimitRaw['sections'] = Object.fromEntries(SECTION_KEYS.map((k) => [k, '段'.repeat(HANDOFF_LIMITS.section)]))
    const atLimit = parseHandoffCard(atLimitRaw)
    assert.equal(atLimit.ok, true)
    if (!atLimit.ok) return
    for (const key of SECTION_KEYS) assert.equal(atLimit.card.sections[key].length, HANDOFF_LIMITS.section)
    assert.equal(atLimit.notes.filter((n) => n.includes('截断')).length, 0)

    const overRaw = baseRaw() as Record<string, unknown>
    overRaw['sections'] = Object.fromEntries(SECTION_KEYS.map((k) => [k, '段'.repeat(HANDOFF_LIMITS.section + 1)]))
    const over = parseHandoffCard(overRaw)
    assert.equal(over.ok, true)
    if (!over.ok) return
    for (const key of SECTION_KEYS) assert.equal(over.card.sections[key].length, HANDOFF_LIMITS.section)
    assert.equal(over.notes.filter((n) => n.includes('截断')).length, SECTION_KEYS.length, '六段各记一条截断')

    const v = validateHandoffCard({ ...FULL_CARD, sections: { ...FULL_CARD.sections, goal: '长'.repeat(HANDOFF_LIMITS.section + 1) } })
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'sections.goal').includes('maxLength'))
  })

  test('anchors：50 条贴边保留；51 条截断 + 标注；直检 limit 违规', () => {
    const anchor = { kind: 'file', ref: 'src/demo/x.ts' }
    const atLimit = parseHandoffCard({ ...baseRaw(), anchors: Array.from({ length: HANDOFF_LIMITS.anchors }, () => ({ ...anchor })) })
    assert.equal(atLimit.ok, true)
    if (!atLimit.ok) return
    assert.equal(atLimit.card.anchors?.length, HANDOFF_LIMITS.anchors)
    assert.equal(atLimit.notes.filter((n) => n.includes('anchors')).filter((n) => n.includes('截断') || n.includes('上限')).length, 0)

    const over = parseHandoffCard({ ...baseRaw(), anchors: Array.from({ length: HANDOFF_LIMITS.anchors + 1 }, () => ({ ...anchor })) })
    assert.equal(over.ok, true)
    if (!over.ok) return
    assert.equal(over.card.anchors?.length, HANDOFF_LIMITS.anchors)
    assert.ok(over.notes.some((n) => n.includes(`anchors 超过 ${HANDOFF_LIMITS.anchors} 条`)))

    const v = validateHandoffCard({ ...FULL_CARD, anchors: Array.from({ length: HANDOFF_LIMITS.anchors + 1 }, () => ({ ...anchor })) })
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'anchors').includes('limit'))
  })

  test('anchors[].ref：512 贴边保留；513 截断 + 标注', () => {
    const at = parseHandoffCard({ ...baseRaw(), anchors: [{ kind: 'file', ref: 'r'.repeat(HANDOFF_LIMITS.anchorRef) }] })
    assert.equal(at.ok, true)
    if (!at.ok) return
    assert.equal(at.card.anchors?.[0]?.ref.length, HANDOFF_LIMITS.anchorRef)
    const over = parseHandoffCard({ ...baseRaw(), anchors: [{ kind: 'file', ref: 'r'.repeat(HANDOFF_LIMITS.anchorRef + 1) }] })
    assert.equal(over.ok, true)
    if (!over.ok) return
    assert.equal(over.card.anchors?.[0]?.ref.length, HANDOFF_LIMITS.anchorRef)
    assert.ok(over.notes.some((n) => n.includes(`超过 ${HANDOFF_LIMITS.anchorRef} 字符`)))
  })

  test('signature.value：超 256 截断 + 标注；非 64 位十六进制直检 format 违规', () => {
    const over = parseHandoffCard({ ...baseRaw(), signature: { algorithm: 'sha256', value: 'a'.repeat(HANDOFF_LIMITS.signatureValue + 1) } })
    assert.equal(over.ok, true)
    if (!over.ok) return
    assert.equal(over.card.signature?.value.length, HANDOFF_LIMITS.signatureValue)
    assert.ok(over.notes.some((n) => n.includes(`超过 ${HANDOFF_LIMITS.signatureValue} 字符`)))
    const v = validateHandoffCard(over.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'signature.value').includes('format'), '截断后的非 64 位十六进制值必须被 conformance 抓住')
  })

  test('payload/extras 结构：字符串 2000 / 数组 100 / 深度 6 / 规范化 8000 逐项封顶', () => {
    const longStr = parseHandoffCard({ ...baseRaw(), payload: { s: 'x'.repeat(HANDOFF_LIMITS.structuredString + 1) } })
    assert.equal(longStr.ok, true)
    if (!longStr.ok) return
    const payloadStr = longStr.card.payload as Record<string, unknown>
    assert.equal((payloadStr['s'] as string).length, HANDOFF_LIMITS.structuredString)
    assert.ok(longStr.notes.some((n) => n.includes(`超过 ${HANDOFF_LIMITS.structuredString} 字符`)))

    const wide = parseHandoffCard({ ...baseRaw(), payload: { items: Array.from({ length: HANDOFF_LIMITS.structuredEntries + 20 }, (_, i) => i) } })
    assert.equal(wide.ok, true)
    if (!wide.ok) return
    const items = (wide.card.payload as Record<string, unknown>)['items'] as unknown[]
    assert.equal(items.length, HANDOFF_LIMITS.structuredEntries)
    assert.ok(wide.notes.some((n) => n.includes(`数组超过 ${HANDOFF_LIMITS.structuredEntries} 项`)))

    const deep = { l1: { l2: { l3: { l4: { l5: { l6: { l7: { l8: 'demo-bottom' } } } } } } } }
    const deepParsed = parseHandoffCard({ ...baseRaw(), payload: deep })
    assert.equal(deepParsed.ok, true)
    if (!deepParsed.ok) return
    const cursor = (deepParsed.card.payload as Record<string, unknown>)['l1'] as Record<string, unknown>
    const l7 = ((((((cursor['l2'] as Record<string, unknown>)['l3'] as Record<string, unknown>)['l4'] as Record<string, unknown>)['l5'] as Record<string, unknown>)['l6'] as Record<string, unknown>)['l7'])
    assert.equal(l7, null, `超过深度 ${HANDOFF_LIMITS.structuredDepth} 的子树置 null`)
    assert.ok(deepParsed.notes.some((n) => n.includes('结构过深/过大')))

    const bigExtras: HandoffCardV1 = { ...FULL_CARD, extras: { big: 'x'.repeat(9000) } }
    const v = validateHandoffCard(bigExtras)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'extras').includes('limit'), `规范化后超过 ${HANDOFF_LIMITS.structured} 字节必须违规`)
    const bigParsed = parseHandoffCard({ ...FULL_CARD, extras: { big: 'x'.repeat(9000) } })
    assert.equal(bigParsed.ok, true)
    if (!bigParsed.ok) return
    assert.equal(((bigParsed.card.extras as Record<string, unknown>)['big'] as string).length, HANDOFF_LIMITS.structuredString, '解析侧先按结构化字符串上限截断')
    const v2 = validateHandoffCard(bigParsed.card)
    assert.equal(v2.ok, true)
    if (!v2.ok) return
    assert.equal(v2.violations.filter((x) => x.path === 'extras').length, 0, '截断后的卡回到合规区间')
  })

  test('notes 上限：超量降级说明封顶 25 条，第 25 条为省略声明（如实标注不膨胀）', () => {
    const noisyAnchors = Array.from({ length: 30 }, (_, i) => ({ kind: 'file', ref: `\u001B[31mref-${i}` }))
    const parsed = parseHandoffCard({ ...baseRaw(), anchors: noisyAnchors })
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.ok(parsed.notes.length <= 25, `notes 必须封顶：实际 ${parsed.notes.length}`)
    assert.equal(parsed.notes.at(-1), '降级说明超过 24 条，其余省略')
    assert.ok(parsed.card.anchors?.length === 30, '锚点本体不因 notes 封顶而丢弃')
  })

  test('version 直检：32 字符贴边仅 closedSet 违规；33 字符追加 maxLength', () => {
    const v = validateHandoffCard({ ...FULL_CARD, version: 'x'.repeat(32) })
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'version').includes('closedSet'))
    assert.ok(!rulesAt(v.violations, 'version').includes('maxLength'))
    const v2 = validateHandoffCard({ ...FULL_CARD, version: 'x'.repeat(33) })
    assert.equal(v2.ok, true)
    if (!v2.ok) return
    assert.ok(rulesAt(v2.violations, 'version').includes('maxLength'))
    assert.ok(rulesAt(v2.violations, 'version').includes('closedSet'))
  })

  test('闭集常量出口稳定（协议契约冻结）', () => {
    assert.deepEqual([...HARNESS_KINDS], ['claude-code', 'codex', 'dsh', 'opencode', 'unknown'])
    assert.deepEqual([...SIGNATURE_ALGORITHMS], ['sha256'])
    assert.equal(HANDOFF_CARD_VERSION, '1.0')
  })
})

// =========================================================================== ⑥ 敌意输入闭集

describe('敌意输入闭集：全部入口 fail-open，消毒留痕，零原型污染', () => {
  test('非对象闭集 × 八个入口：一律 ok:false，绝不抛', () => {
    const values: unknown[] = [null, undefined, 0, -1, 3.14, NaN, Infinity, '', 'x', true, false, [], [{}], Symbol('demo'), () => 1]
    for (const v of values) {
      assert.equal(parseHandoffCard(v).ok, false, `parse(${String(typeof v)}:${String(v).slice(0, 10)}) 必须 ok:false`)
      assert.equal(serializeHandoffCard(v as never).ok, false)
      assert.equal(validateHandoffCard(v as never).ok, false)
      assert.equal(diffHandoffCards(v as never, FULL_CARD).ok, false)
      assert.equal(diffHandoffCards(FULL_CARD, v as never).ok, false)
      assert.equal(fromClaudeCode(v).ok, false)
      assert.equal(fromCodex(v).ok, false)
      assert.equal(fromDsh(v).ok, false)
      assert.equal(toDsh(v as never).ok, false)
    }
  })

  test('怪对象闭集 × 八个入口：不抛、返回带布尔 ok 的结果', () => {
    const weird: unknown[] = [new Date(), new Map(), new Set(), /demo/g, Buffer.alloc(4), Object.create(null), new Error('demo'), { version: '1.0' }]
    const entries = (v: unknown): Array<() => unknown> => [
      () => parseHandoffCard(v),
      () => serializeHandoffCard(v as never),
      () => validateHandoffCard(v as never),
      () => diffHandoffCards(v as never, v as never),
      () => fromClaudeCode(v),
      () => fromCodex(v),
      () => fromDsh(v),
      () => toDsh(v as never),
    ]
    for (const w of weird) {
      for (const fn of entries(w)) {
        let r: unknown
        try {
          r = fn()
        } catch (e) {
          throw new Error(`入口抛异常（fail-open 被破坏）：${e instanceof Error ? e.message : String(e)}`)
        }
        assert.equal(typeof (r as { ok?: unknown })?.ok, 'boolean', '返回值必须带布尔 ok')
      }
    }
  })

  const POISON: string[] = [
    '../../etc/demo-passwd',
    '..\\..\\demo-win',
    '%2e%2e%2fdemo',
    'a/../../demo-b',
    '\u001B[31mdemo-red\u001B[0m',
    '\u001B]0;demo-title\u0007',
    'demo\u0000\u0007\u001F\u007F',
    'demo行\u2028分割\u2029尾',
    'javascript:demo-alert(1)',
    'vbscript:demo-run',
    'data:text/demo;base64,AAAA',
    'demo\nmulti\r\nline',
    'X'.repeat(9999),
  ]

  function assertClean(label: string, v: string): void {
    assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/.test(v), `${label} 残留控制字符`)
    assert.ok(!v.includes('\u001B'), `${label} 残留 ANSI 转义`)
    assert.ok(!v.includes('..'), `${label} 残留路径穿越片段`)
    assert.ok(!/%2e%2e/i.test(v), `${label} 残留 %2e%2e`)
    assert.ok(!/^(javascript|vbscript|data)\s*:/i.test(v), `${label} 残留危险 URI 前缀`)
  }

  test('注入串闭集 × 七个标量字段：消毒干净、serialize 可用、conformance 零 traversal', () => {
    const targets: Array<{ path: string; set: (raw: Record<string, unknown>, v: string) => void; get: (card: HandoffCardV1) => string }> = [
      { path: 'id', set: (r, v) => { r['id'] = v }, get: (c) => c.id },
      { path: 'createdAt', set: (r, v) => { r['createdAt'] = v }, get: (c) => c.createdAt },
      { path: 'source.sessionId', set: (r, v) => { (r['source'] as Record<string, unknown>)['sessionId'] = v }, get: (c) => c.source.sessionId },
      { path: 'source.machine', set: (r, v) => { (r['source'] as Record<string, unknown>)['machine'] = v }, get: (c) => c.source.machine },
      { path: 'anchors[0].ref', set: (r, v) => { (r['anchors'] as Array<Record<string, unknown>>)[0]!['ref'] = v }, get: (c) => c.anchors?.[0]?.ref ?? '' },
      { path: 'anchors[0].note', set: (r, v) => { (r['anchors'] as Array<Record<string, unknown>>)[0]!['note'] = v }, get: (c) => c.anchors?.[0]?.note ?? '' },
      { path: 'signature.value', set: (r, v) => { (r['signature'] as Record<string, unknown>)['value'] = v }, get: (c) => c.signature?.value ?? '' },
    ]
    for (const poison of POISON) {
      for (const target of targets) {
        const raw = baseRaw()
        target.set(raw, poison)
        const parsed = parseHandoffCard(raw)
        assert.equal(parsed.ok, true, `注入 ${JSON.stringify(poison.slice(0, 20))} → ${target.path} 必须消毒而非失败`)
        if (!parsed.ok) continue
        assertClean(`${target.path} ← ${JSON.stringify(poison.slice(0, 20))}`, target.get(parsed.card))
        const s = serializeHandoffCard(parsed.card)
        assert.equal(s.ok, true, `消毒后必须可序列化（${target.path}）`)
        if (!s.ok) continue
        const v = validateHandoffCard(parsed.card)
        assert.equal(v.ok, true)
        if (!v.ok) continue
        assert.equal(v.violations.filter((x) => x.rule === 'traversal').length, 0, `消毒后不得残留 traversal 违规（${target.path}）`)
        if (target.path === 'createdAt') {
          const createdAtRules = rulesAt(v.violations, 'createdAt')
          if (parsed.card.createdAt === '') {
            assert.ok(createdAtRules.includes('required'), '注入被剥成空串时必须留下非空违规')
          } else {
            assert.ok(createdAtRules.includes('format'), '被注入的 createdAt 消毒后（非空）必须被 ISO8601 格式检查抓住')
          }
        }
      }
    }
  })

  test('循环引用：parse 深度封顶不抛且留痕；serialize 原始自引用显式拒绝', () => {
    const circular: Record<string, unknown> = { a: 1 }
    circular['self'] = circular
    const parsed = parseHandoffCard({ ...baseRaw(), payload: circular })
    assert.equal(parsed.ok, true, '循环引用 parse 必须按深度封顶降级而非失败')
    if (!parsed.ok) return
    assert.ok(parsed.notes.some((n) => n.includes('结构过深/过大')))
    const s = serializeHandoffCard(parsed.card)
    assert.equal(s.ok, true, '降级后的卡必须可序列化')
    assert.equal(serializeHandoffCard({ ...FULL_CARD, extras: circular } as never).ok, false, '原始循环引用序列化必须显式 ok:false')
    const selfAnchors: unknown[] = [{ kind: 'file', ref: 'src/demo/a.ts' }]
    selfAnchors.push(selfAnchors)
    assert.equal(serializeHandoffCard({ ...FULL_CARD, anchors: selfAnchors } as never).ok, false, '自引用 anchors 序列化必须显式 ok:false')
    const degraded = parseHandoffCard({ ...baseRaw(), anchors: selfAnchors })
    assert.equal(degraded.ok, true)
    if (!degraded.ok) return
    assert.deepEqual(degraded.card.anchors?.[1], { kind: 'other', ref: '' }, '自引用锚点条目按空锚点降级')
    assert.ok(degraded.notes.some((n) => n.includes('anchors[1] 非对象')))
  })

  test('原型污染：payload 的 __proto__ 键不入产物、不污染 Object.prototype、不进序列化字节', () => {
    const dirty = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1},"normal":2}') as Record<string, unknown>
    const parsed = parseHandoffCard({ ...baseRaw(), payload: dirty })
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    const payload = parsed.card.payload as Record<string, unknown>
    assert.equal(Object.keys(payload).includes('__proto__'), false, '__proto__ 不得成为自有键')
    assert.equal((payload['constructor'] as Record<string, unknown> | undefined)?.['x'], 1, 'constructor 键作为普通键保留（无害）')
    const s = serializeHandoffCard(parsed.card)
    assert.equal(s.ok, true)
    if (!s.ok) return
    assert.doesNotMatch(s.json, /__proto__/)
    assert.equal(({} as Record<string, unknown>)['polluted'], undefined, '全局对象原型不得被污染')
  })

  test('敌意 anchors 条目：非对象降级为空锚点并标注；空对象产生 conformance 违规', () => {
    const entries: unknown[] = [null, 42, 'str', true, [], {}]
    const parsed = parseHandoffCard({ ...baseRaw(), anchors: entries })
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.card.anchors?.length, entries.length)
    for (const i of [0, 1, 2, 3, 4]) {
      assert.deepEqual(parsed.card.anchors?.[i], { kind: 'other', ref: '' }, `非对象条目[${i}]按空锚点降级`)
      assert.ok(parsed.notes.some((n) => n.includes(`anchors[${i}] 非对象`)))
    }
    assert.deepEqual(parsed.card.anchors?.[5], { kind: '', ref: '' }, '空对象条目按空串字段降级（不伪造 kind）')
    const v = validateHandoffCard(parsed.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'anchors[5].kind').includes('closedSet'), '空串 kind 必须被闭集检查抓住')
    assert.ok(rulesAt(v.violations, 'anchors[5].ref').includes('required'))
  })

  test('敌意 version 闭集：非法形态显式拒绝带回原标记；空串走 legacy 降级', () => {
    for (const version of ['2.0', 99, 1.5, true, {}, 'legacy']) {
      const parsed = parseHandoffCard({ ...baseRaw(), version })
      assert.equal(parsed.ok, false, `version=${String(JSON.stringify(version))} 必须被拒`)
      if (parsed.ok) continue
      assert.match(parsed.error, /未知版本/)
      assert.match(parsed.error, /不降级/)
    }
    const empty = parseHandoffCard({ ...baseRaw(), version: '' })
    assert.equal(empty.ok, true)
    if (!empty.ok) return
    assert.equal(empty.legacy, true)
    assert.equal(empty.card.version, 'legacy')
    const v = validateHandoffCard(empty.card)
    assert.equal(v.ok, true)
    if (!v.ok) return
    assert.ok(rulesAt(v.violations, 'version').includes('closedSet'))
  })
})
