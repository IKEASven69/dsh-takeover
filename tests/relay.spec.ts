/**
 * 额度接力（PLAN-VIRAL-A-RELAY · 🅰️）定向回归：
 * ① makeRelayMeta——规范化 / 默认值 / 消毒（ANSI·控制字符·路径穿越·超长）/ 闭集拒绝 /
 *    注入 clock+idgen 的确定性 / 恶意 Proxy 不抛；
 * ② parseRelayMeta——老卡字段缺席零破坏 / extras 畸形 fail-open / 在场合法往返；
 * ③ buildRelayInstruction——W1-W4 各档 zh/en 文案、CLI 一行 vs 输入框句子、不双重包裹、
 *    写回目标注入说明常驻；
 * ④ classifyWriteback——四档 + 闭集外目标降级 W4；
 * ⑤ relayCardSections——六段逐字不破坏、只写 extras、兼容两种入参、不修改入参；
 * ⑥ conformanceRelay——老卡缺席合法 / 在场合法性报告 / 恶意 Proxy 不抛。
 *
 * T8 红线：全程不写任何外部会话存储、不 spawn CLI，本套件只验证纯函数面。
 * @module dsh-takeover/relay
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildRelayInstruction,
  classifyWriteback,
  conformanceRelay,
  makeRelayMeta,
  parseRelayMeta,
  relayCardSections,
  RELAY_LIMITS,
  RELAY_SCHEMA,
  RELAY_SECTION_KEYS,
} from '../src/relay.ts'
import type { RelayMeta } from '../src/relay.ts'

// --------------------------------------------------------------------------- 夹具（时钟/id 全注入）

const AT = '2026-11-29T10:00:00.000Z'
const CLOCK = (): Date => new Date(AT)
const IDGEN_FIXED = (): string => 'receipt-fixed-001'
const HINT = '读 ~/.handoff/pending/card-demo-001.md，按卡接手。'

function base(): Record<string, unknown> {
  return {
    schema: RELAY_SCHEMA,
    from: { harness: 'claude-code', sessionId: 'sess-src-1', machine: 'box-a' },
    to: { target: 'codex' },
    reason: 'quota',
    rescue: true,
    targetHint: HINT,
    at: AT,
    writeback: 'W2',
  }
}

function metaOf(overrides: Record<string, unknown> = {}): RelayMeta {
  const result = makeRelayMeta({ ...base(), ...overrides })
  assert.equal(result.ok, true, 'metaOf 意外失败')
  if (!result.ok) throw new Error('metaOf 意外失败')
  return result.meta
}
function instrText(meta: RelayMeta, lang: Parameters<typeof buildRelayInstruction>[1]): string {
  const r = buildRelayInstruction(meta, lang)
  assert.equal(r.ok, true, 'buildRelayInstruction 意外失败')
  if (!r.ok) return ''
  return r.text
}

function throwingProxy(): Record<string, unknown> {
  return new Proxy<Record<string, unknown>>({}, {
    get(): never { throw new Error('hostile getter') },
  })
}

// --------------------------------------------------------------------------- ① makeRelayMeta

describe('makeRelayMeta：规范构造', () => {
  test('正常输入产出规范元数据（六字段 + 闭集值）', () => {
    const result = makeRelayMeta(base())
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.meta.schema, RELAY_SCHEMA)
    assert.equal(result.meta.reason, 'quota')
    assert.equal(result.meta.rescue, true)
    assert.equal(result.meta.writeback, 'W2')
    assert.deepEqual(result.meta.from, { harness: 'claude-code', sessionId: 'sess-src-1', machine: 'box-a' })
    assert.equal(result.meta.to.target, 'codex')
    assert.equal(result.meta.to.sessionId, undefined)
    assert.equal(result.meta.targetHint, HINT)
    assert.equal(result.meta.at, AT)
  })

  test('默认值：schema / reason=manual / rescue=false / writeback 按目标推断', () => {
    const input = base()
    delete input.schema
    delete input.reason
    delete input.rescue
    delete input.writeback
    const result = makeRelayMeta(input)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.meta.schema, RELAY_SCHEMA)
    assert.equal(result.meta.reason, 'manual')
    assert.equal(result.meta.rescue, false)
    assert.equal(result.meta.writeback, 'W2')
  })

  test('注入 now/idgen 时确定性：at 走时钟、receiptId 走 idgen，同参同输出', () => {
    const input = base()
    delete input.at
    input.now = CLOCK
    input.idgen = IDGEN_FIXED
    const a = makeRelayMeta(input)
    const b = makeRelayMeta(input)
    assert.equal(a.ok, true)
    assert.equal(b.ok, true)
    if (!a.ok || !b.ok) return
    assert.equal(a.meta.at, AT)
    assert.equal(b.meta.at, AT)
    assert.equal(a.receiptId, 'receipt-fixed-001')
    assert.deepEqual(a, b)
    assert.equal(instrText(a.meta, 'zh'), instrText(b.meta, 'zh'))
  })

  test('未注入 now 且缺 at：拒收，绝不用 new Date() 兜底', () => {
    const input = base()
    delete input.at
    const result = makeRelayMeta(input)
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /ISO/)
  })

  test('消毒：ANSI / 控制字符 / 路径穿越 / 超长', () => {
    const input = base()
    input.from = {
      harness: '  \u001b[31mclaude\u001b[0m-code\u0000 ../../evil  ',
      sessionId: 'sess\u0007-1/../../etc',
      machine: 'm' + 'x'.repeat(300),
    }
    input.targetHint = HINT + '\u001b[31m\u0000' + 'y'.repeat(5000)
    const result = makeRelayMeta(input)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.ok(result.meta.from.harness.startsWith('claude-code'))
    assert.ok(!result.meta.from.harness.includes('\u001b'))
    assert.ok(!result.meta.from.harness.includes('\u0000'))
    assert.ok(!result.meta.from.harness.includes('..'))
    assert.ok(!result.meta.from.harness.includes('/'))
    assert.ok(!result.meta.from.sessionId.includes('..'))
    assert.equal(result.meta.from.machine.length, RELAY_LIMITS.machine)
    assert.equal(result.meta.targetHint.length, RELAY_LIMITS.targetHint)
    assert.ok(result.meta.targetHint.startsWith(HINT))
  })

  test('闭集非法 reason → ok:false', () => {
    const result = makeRelayMeta({ ...base(), reason: 'switch' })
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /reason/)
  })

  test('闭集非法 writeback → ok:false', () => {
    const result = makeRelayMeta({ ...base(), writeback: 'W5' })
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /W1-W4/)
  })

  test('闭集非法 target（路径穿越串）→ ok:false', () => {
    const result = makeRelayMeta({ ...base(), to: { target: '../../etc/passwd' } })
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /闭集/)
  })

  test('schema 非精确值 → ok:false', () => {
    const result = makeRelayMeta({ ...base(), schema: 'handoff.relay.v2' })
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /schema/)
  })

  test('rescue 非 boolean → ok:false', () => {
    const result = makeRelayMeta({ ...base(), rescue: 'yes' })
    assert.equal(result.ok, false)
  })

  test('恶意 Proxy getter 抛异常 → 不抛、ok:false', () => {
    assert.doesNotThrow(() => {
      const result = makeRelayMeta(throwingProxy())
      assert.equal(result.ok, false)
      if (result.ok) return
      assert.match(result.error, /hostile getter/)
    })
  })
})

// --------------------------------------------------------------------------- ② parseRelayMeta

describe('parseRelayMeta：防御式提取', () => {
  test('老卡无 extras.relay → ok:true / meta:undefined（零破坏）', () => {
    const result = parseRelayMeta({})
    assert.deepEqual(result, { ok: true, meta: undefined })
  })

  test('老卡 extras 为其它语义字段 → 仍然 meta:undefined', () => {
    const result = parseRelayMeta({ trust: 'verified', validUntil: AT, evidence: ['x'] })
    assert.deepEqual(result, { ok: true, meta: undefined })
  })

  test('extras 非对象 / undefined → 不崩，按缺席处理', () => {
    assert.deepEqual(parseRelayMeta(undefined), { ok: true, meta: undefined })
    assert.deepEqual(parseRelayMeta('nope'), { ok: true, meta: undefined })
  })

  test('relay 在场且合法 → 规范化往返', () => {
    const result = parseRelayMeta({ relay: base() })
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.meta?.writeback, 'W2')
    assert.equal(result.meta?.from.sessionId, 'sess-src-1')
    assert.equal(result.meta?.targetHint, HINT)
    assert.equal(result.meta?.at, AT)
  })

  test('relay 在场但 reason 闭集非法 → ok:false，不抛', () => {
    const result = parseRelayMeta({ relay: { ...base(), reason: 'switch' } })
    assert.equal(result.ok, false)
    if (result.ok) return
    assert.match(result.error, /reason/)
  })

  test('恶意 Proxy extras → ok:false，不抛', () => {
    assert.doesNotThrow(() => {
      const result = parseRelayMeta(throwingProxy())
      assert.equal(result.ok, false)
    })
  })
})

// --------------------------------------------------------------------------- ③ buildRelayInstruction

describe('buildRelayInstruction：确定性文案', () => {
  test('W1：DSH 自接续已通 + 写回目标注入说明（zh）', () => {
    const result = buildRelayInstruction(metaOf({ to: { target: 'dsh', sessionId: 'sess-new' }, writeback: 'W1' }), 'zh')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.tier, 'W1')
    assert.equal(result.auto, false)
    assert.ok(result.text.includes('W1 · DSH 自接续（已通）'))
    assert.ok(result.text.includes('DSH 宿主自接续已通'))
    assert.ok(result.text.includes('写回目标由调用方在 CAPTURE 阶段注入。'))
    assert.ok(result.text.includes('不写外部会话存储'))
  })

  test('W2：CLI 一行命令（zh），且注入说明常驻', () => {
    const result = buildRelayInstruction(metaOf({ to: { target: 'claude' }, writeback: 'W2' }), 'zh')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.ok(result.text.includes(`claude "${HINT}"`))
    assert.ok(result.text.includes('复制上面一行手动执行；非自动注入。'))
    assert.ok(result.text.includes('写回目标由调用方在 CAPTURE 阶段注入。'))
    assert.equal((result.text.match(/claude "/g) ?? []).length, 1)
  })

  test('W2 英文口径：反馈均走 en 固定话术', () => {
    const result = buildRelayInstruction(metaOf(), 'en')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.ok(result.text.includes('[Relay] target: codex'))
    assert.ok(result.text.includes('The writeback target is injected by the caller during CAPTURE.'))
    assert.ok(result.text.includes('never write external session stores.'))
    assert.ok(result.text.includes(`codex "${HINT}"`))
  })

  test('W3：CLI 自动 spawn 待补，附降级 W2 提示', () => {
    const result = buildRelayInstruction(metaOf({ to: { target: 'codex' }, writeback: 'W3' }), 'zh')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.auto, true)
    assert.ok(result.text.includes(`codex "${HINT}"`))
    assert.ok(result.text.includes('CLI 自动 spawn 待补'))
    assert.ok(result.text.includes('失败降级为 W2'))
  })

  test('W4：输入框句子、明标非自动、不做 CLI 包裹', () => {
    const result = buildRelayInstruction(metaOf({ to: { target: 'zcode' }, writeback: 'W4' }), 'zh')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.auto, false)
    assert.ok(result.text.includes(HINT))
    assert.ok(result.text.includes('W4 · 输入框引导（非自动）'))
    assert.ok(result.text.includes('非自动写回：请自己在目标输入框粘贴上面这句。'))
    assert.ok(!result.text.includes(`claude "${HINT}"`))
  })

  test('W4 即使目标是 CLI 家也不冒充命令行', () => {
    const result = buildRelayInstruction(metaOf({ to: { target: 'claude' }, writeback: 'W4' }), 'zh')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.ok(!result.text.includes(`claude "${HINT}"`))
    assert.ok(result.text.includes(HINT))
  })

  test('targetHint 已是 CLI 一行命令时不双重包裹', () => {
    const already = 'codex "Read ~/.handoff/pending/card-demo-001.md and continue per the card."'
    const result = buildRelayInstruction(metaOf({ targetHint: already, writeback: 'W2' }), 'en')
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal((result.text.match(/codex "/g) ?? []).length, 1)
    assert.ok(result.text.includes(already))
  })

  test('畸形 meta → ok:false，不抛', () => {
    assert.doesNotThrow(() => {
      const result = buildRelayInstruction({ reason: 'switch' }, 'zh')
      assert.equal(result.ok, false)
    })
  })

  test('同 meta 同 lang 两次调用逐字一致（确定性）', () => {
    const m = metaOf({ writeback: 'W4', rescue: false })
    assert.equal(instrText(m, 'zh'), instrText(m, 'zh'))
  })
})

// --------------------------------------------------------------------------- ④ classifyWriteback

describe('classifyWriteback：四档判定', () => {
  test('W1：dsh 目标 → 已通、非自动、人读说明', () => {
    const result = classifyWriteback('dsh', true)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.tier, 'W1')
    assert.equal(result.auto, false)
    assert.equal(result.cliOneLine, false)
    assert.ok(result.labelZh.includes('已通'))
    assert.ok(result.noteEn.includes('CAPTURE'))
  })

  test('W2：CLI 目标无 CLI → 一行文案手动复制', () => {
    const result = classifyWriteback('claude', false)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.tier, 'W2')
    assert.equal(result.cliOneLine, true)
    assert.ok(result.noteZh.includes('手动复制'))
  })

  test('W3：CLI 目标 + cliAvailable → 自动 spawn 待补', () => {
    const result = classifyWriteback('codex', true)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.tier, 'W3')
    assert.equal(result.auto, true)
    assert.ok(result.noteZh.includes('待补'))
    assert.ok(result.noteEn.includes('not implemented yet'))
  })

  test('W4：输入框目标 → 非自动，明标不聚焦/粘贴', () => {
    const result = classifyWriteback('kimi', true)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.tier, 'W4')
    assert.equal(result.auto, false)
    assert.equal(result.cliOneLine, false)
    assert.ok(result.labelZh.includes('非自动'))
    assert.ok(result.noteZh.includes('不做 OS 级自动聚焦/粘贴'))
  })

  test('闭集外 / any 目标 fail-open 降级 W4，不抛', () => {
    const evil = classifyWriteback('../../etc/passwd', true)
    const any = classifyWriteback('any', true)
    assert.equal(evil.ok, true)
    assert.equal(any.ok, true)
    if (evil.ok) assert.equal(evil.tier, 'W4')
    if (any.ok) assert.equal(any.tier, 'W4')
  })
})

// --------------------------------------------------------------------------- ⑤ relayCardSections

describe('relayCardSections：只追加 extras', () => {
  const SIX = {
    goal: '目标原文',
    files: '文件原文',
    done: '做到哪原文',
    remaining: '还差什么原文',
    stopped: '停在哪原文',
    warnings: '警告原文',
  }

  test('裸六段入参：六段逐字不变、relay 只进 extras', () => {
    const result = relayCardSections(metaOf(), SIX)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.deepEqual(Object.keys(result.sections), [...RELAY_SECTION_KEYS])
    assert.deepEqual(result.sections, SIX)
    assert.ok(!('relay' in result.sections))
    assert.deepEqual(result.extras.relay, metaOf())
    assert.ok(result.hint.includes('写回目标由调用方在 CAPTURE 阶段注入。'))
  })

  test('卡形入参：原有 extras 键保留，relay 覆盖追加', () => {
    const card = { sections: SIX, extras: { trust: 'verified', validUntil: AT } }
    const result = relayCardSections(metaOf({ writeback: 'W4' }), card)
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.deepEqual(result.sections, SIX)
    assert.equal(result.extras.trust, 'verified')
    assert.equal(result.extras.validUntil, AT)
    assert.equal(typeof result.extras.relay, 'object')
  })

  test('不修改入参（六段与 extras 均原样）', () => {
    const card = { sections: SIX, extras: { trust: 'verified' } }
    const before = JSON.stringify(card)
    relayCardSections(metaOf(), card)
    assert.equal(JSON.stringify(card), before)
  })

  test('meta 非法 → ok:false，不抛', () => {
    assert.doesNotThrow(() => {
      const result = relayCardSections({ reason: 'switch' }, SIX)
      assert.equal(result.ok, false)
    })
  })
})

// --------------------------------------------------------------------------- ⑥ conformanceRelay

describe('conformanceRelay：只查在场字段', () => {
  test('老卡无 relay → 合法（present:false / errors 空）', () => {
    assert.deepEqual(conformanceRelay({}), { ok: true, present: false, legal: true, errors: [] })
    assert.deepEqual(conformanceRelay(undefined), { ok: true, present: false, legal: true, errors: [] })
  })

  test('relay 在场且合法 → present:true / legal:true', () => {
    const result = conformanceRelay({ relay: base() })
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.present, true)
    assert.equal(result.legal, true)
    assert.deepEqual(result.errors, [])
  })

  test('relay 在场但多字段非法 → legal:false + 逐条原因', () => {
    const result = conformanceRelay({
      relay: { ...base(), reason: 'switch', writeback: 'W9', to: { target: '../../etc' } },
    })
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.present, true)
    assert.equal(result.legal, false)
    assert.ok(result.errors.some((e) => e.includes('reason')))
    assert.ok(result.errors.some((e) => e.includes('writeback')))
    assert.ok(result.errors.some((e) => e.includes('to.target')))
  })

  test('relay 非对象 → legal:false，不抛', () => {
    const result = conformanceRelay({ relay: 'not-an-object' })
    assert.equal(result.ok, true)
    if (!result.ok) return
    assert.equal(result.legal, false)
    assert.deepEqual(result.errors, ['relay 必须是对象'])
  })

  test('恶意 Proxy getter → ok:false，不抛', () => {
    assert.doesNotThrow(() => {
      const result = conformanceRelay(throwingProxy())
      assert.equal(result.ok, false)
    })
  })
})
