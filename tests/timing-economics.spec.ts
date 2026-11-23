// 0.3 P0「择时经济学」回归：压缩次数分级 / 继续背 vs 现在交接保守分档 /
// CJK 保守系数文案 / 交接线告警 / 决策依据汇总 / 缺数据降级 / 禁估算词 / fail-open。
// 纯函数模块，不碰宿主、不调模型、不写文件。
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  CJK_LOWER_FACTOR,
  CJK_UPPER_FACTOR,
  ESTIMATION_WORDS,
  buildDecisionBasis,
  classifyCompression,
  cjkBudget,
  crossLineWarning,
  estimateCarryVsRestart,
  hasEstimationWord,
} from '../src/timing-economics.ts'

type Okish = { ok: boolean }

/** 成功出参收窄（避免每处手写 if (!r.ok)） */
function unwrap<T extends Okish>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error(`期望 ok:true，实际 ${JSON.stringify(r)}`)
  return r as Extract<T, { ok: true }>
}

/** 递归收集结果里的全部字符串，供禁词断言统一扫描 */
function stringsOf(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v)
  else if (Array.isArray(v)) for (const item of v) stringsOf(item, out)
  else if (v !== null && typeof v === 'object') {
    for (const item of Object.values(v as Record<string, unknown>)) stringsOf(item, out)
  }
  return out
}

// --------------------------------------------------------------------------- 1. 压缩次数分级（三档）

test('classifyCompression：0 次 → 不推，且语文明说继续背', () => {
  const r = unwrap(classifyCompression(0))
  assert.equal(r.count, 0)
  assert.equal(r.grade, 'none')
  assert.match(r.reason, /压缩 0 次/)
  assert.match(r.suggestion, /不推交接/)
})

test('classifyCompression：1-2 次 → 推（落卡寄存）', () => {
  for (const n of [1, 2]) {
    const r = unwrap(classifyCompression(n))
    assert.equal(r.count, n)
    assert.equal(r.grade, 'recommend')
    assert.match(r.suggestion, /先落卡寄存/)
  }
})

test('classifyCompression：≥3 次 → 升级（现在交接）', () => {
  for (const n of [3, 9]) {
    const r = unwrap(classifyCompression(n))
    assert.equal(r.grade, 'escalate')
    assert.match(r.reason, /反复重组/)
    assert.match(r.suggestion, /现在交接/)
  }
})

test('classifyCompression：缺数据/非法口径 → unknown，不编 0', () => {
  const cases: unknown[] = [undefined, null, Number.NaN, -1, 1.5, Infinity, '2', {}]
  for (const c of cases) {
    const r = unwrap(classifyCompression(c as number | null | undefined))
    assert.equal(r.grade, 'unknown')
    assert.equal(r.count, null)
    assert.match(r.reason, /不可用/)
  }
})

// --------------------------------------------------------------------------- 2. 继续背 vs 现在交接（分档）

test('estimateCarryVsRestart：0 次压缩 + 余量充足 → 费（继续背更省）', () => {
  const r = unwrap(estimateCarryVsRestart(1_000, 100_000, 0))
  assert.equal(r.tier, 'cost')
  assert.equal(r.label, '费')
  assert.equal(r.compressionGrade, 'none')
  assert.match(r.suggestion, /继续背/)
})

test('estimateCarryVsRestart：0 次压缩 + 中间占用 → 持平', () => {
  const r = unwrap(estimateCarryVsRestart(75_000, 100_000, 0))
  assert.equal(r.tier, 'even')
  assert.equal(r.label, '持平')
  assert.match(r.reason, /保守判持平/)
})

test('estimateCarryVsRestart：0 次压缩 + 高位占用 → 省（现在交接更省）', () => {
  const r = unwrap(estimateCarryVsRestart(90_000, 100_000, 0))
  assert.equal(r.tier, 'save')
  assert.equal(r.label, '省')
  assert.match(r.reason, /占用已处高位/)
})

test('estimateCarryVsRestart：1-2 次压缩 → 持平；≥3 次压缩 → 省', () => {
  assert.equal(unwrap(estimateCarryVsRestart(1_000, 100_000, 2)).tier, 'even')
  const r = unwrap(estimateCarryVsRestart(1_000, 100_000, 3))
  assert.equal(r.tier, 'save')
  assert.equal(r.compressionGrade, 'escalate')
  assert.match(r.reason, /压缩已达升级档/)
})

test('estimateCarryVsRestart：缺数据降级 unknown，不编账单数字', () => {
  const cases: Array<[unknown, unknown, unknown]> = [
    [undefined, 100_000, 0],
    [1_000, undefined, 0],
    [1_000, 100_000, undefined],
    [1_000, 0, 0],
    [-1, 100_000, 0],
    [1_000, 100_000, -2],
  ]
  for (const [u, w, c] of cases) {
    const r = unwrap(estimateCarryVsRestart(u as number, w as number, c as number))
    assert.equal(r.tier, 'unknown')
    assert.equal(r.label, '无法判定')
    assert.match(r.reason, /不编账单数字/)
  }
})

// --------------------------------------------------------------------------- 3. CJK 保守系数文案

test('cjkBudget：带来源与字符数 → 3-4 倍口径 + 原始计数 + 非精确值声明', () => {
  const r = unwrap(cjkBudget('最后请求 usage ÷ 广告窗口', 240))
  assert.equal(r.lowerFactor, CJK_LOWER_FACTOR)
  assert.equal(r.upperFactor, CJK_UPPER_FACTOR)
  assert.equal(r.basisAvailable, true)
  assert.equal(r.hasCharCount, true)
  assert.match(r.text, /3-4 倍/)
  assert.match(r.text, /CJK 字符数 240/)
  assert.match(r.text, /未换算成 token/)
  assert.match(r.text, /非精确值/)
  assert.match(r.text, /来源口径：最后请求 usage/)
})

test('cjkBudget：无参 → 来源不可用，只给通用保守提示，不编字符数', () => {
  const r = unwrap(cjkBudget())
  assert.equal(r.basisAvailable, false)
  assert.equal(r.hasCharCount, false)
  assert.match(r.text, /来源口径不可用/)
  assert.match(r.text, /通用保守提示/)
  assert.doesNotMatch(r.text, /CJK 字符数/)
})

test('cjkBudget：来源含禁词 → 整段剔除并留痕', () => {
  const r = unwrap(cjkBudget('预计 约 耗时 token 金额', 12))
  assert.equal(r.basisAvailable, true)
  assert.match(r.text, /来源口径含非合规措辞，未纳入/)
  assert.doesNotMatch(r.text, /预计|约|耗时|token 金额/)
  assert.equal(r.hasCharCount, true)
})

// --------------------------------------------------------------------------- 4. 交接线告警

test('crossLineWarning：交接线晚于原生压缩线 → 已晚告警', () => {
  const r = unwrap(crossLineWarning(80, 90))
  assert.equal(r.status, 'late')
  assert.equal(r.warn, true)
  assert.equal(r.nativeCompactLine, 80)
  assert.equal(r.handoffLine, 90)
  assert.match(r.message, /交接线已晚/)
  assert.match(r.message, /原生压缩会先发生/)
})

test('crossLineWarning：重合或提前 → 未越线，不告警', () => {
  for (const handoff of [80, 70]) {
    const r = unwrap(crossLineWarning(80, handoff))
    assert.equal(r.status, 'ok')
    assert.equal(r.warn, false)
    assert.match(r.message, /未越过原生压缩线/)
  }
})

test('crossLineWarning：任一交接线缺失/非法 → unknown，不做判定', () => {
  for (const [native, handoff] of [[undefined, 90], [80, undefined], [-1, 90], [80, '90']] as const) {
    const r = unwrap(
      crossLineWarning(native as unknown as number | null | undefined, handoff as unknown as number | null | undefined),
    )
    assert.equal(r.status, 'unknown')
    assert.equal(r.warn, false)
    assert.match(r.message, /不做判定/)
  }
})

// --------------------------------------------------------------------------- 5. 决策依据汇总

test('buildDecisionBasis：全信号齐 + 交接线已晚 → critical，含触发器与依据', () => {
  const r = unwrap(
    buildDecisionBasis({
      usage: 90_000,
      contextWindow: 100_000,
      compressionCount: 4,
      cjkChars: 240,
      nativeCompactLine: 80,
      handoffLine: 90,
      triggers: ['turn/end reason=max-tokens ×2'],
      basis: '最后请求 usage ÷ 广告窗口',
    }),
  )
  assert.equal(r.color, 'critical')
  assert.equal(r.recommendHandoff, true)
  assert.match(r.basis, /决策依据（critical）/)
  assert.match(r.basis, /交接线已晚/)
  assert.match(r.basis, /触发器：turn\/end reason=max-tokens/)
  assert.match(r.basis, /依据：最后请求 usage/)
  assert.equal(r.signals.length, 6)
})

test('buildDecisionBasis：低风险干净数据 → ok，不推交接', () => {
  const r = unwrap(
    buildDecisionBasis({
      usage: 1_000,
      contextWindow: 100_000,
      compressionCount: 0,
      nativeCompactLine: 80,
      handoffLine: 70,
    }),
  )
  assert.equal(r.color, 'ok')
  assert.equal(r.recommendHandoff, false)
  assert.match(r.basis, /决策依据（ok）/)
  assert.match(r.basis, /压缩分级 0 次不推/)
  assert.match(r.basis, /上游依据不可用/)
})

test('buildDecisionBasis：压缩 1-2 次 → warn（不直接升级）', () => {
  const r = unwrap(
    buildDecisionBasis({
      usage: 1_000,
      contextWindow: 100_000,
      compressionCount: 1,
      nativeCompactLine: 80,
      handoffLine: 70,
    }),
  )
  assert.equal(r.color, 'warn')
  assert.equal(r.recommendHandoff, false)
  assert.match(r.basis, /压缩分级 1-2 次推/)
})

test('buildDecisionBasis：空输入 → warn 且如实写缺失，不降到 ok、不编数', () => {
  const r = unwrap(buildDecisionBasis({}))
  assert.equal(r.color, 'warn')
  assert.match(r.basis, /压缩分级 压缩次数不可用/)
  assert.match(r.basis, /无法判定/)
  assert.match(r.basis, /来源口径不可用/)
  assert.equal(r.recommendHandoff, false)
})

test('buildDecisionBasis：输入非对象 → 失败面 { ok:false, error }，不 throw', () => {
  for (const bad of [null, undefined, 'x', 42, []]) {
    const r = buildDecisionBasis(bad as never)
    assert.equal(r.ok, false)
    if (!r.ok) assert.match(r.error, /无法汇总信号/)
  }
})

// --------------------------------------------------------------------------- 6. 禁估算词断言（全函数全字段）

test('全部文案字段禁含估算词（含 hostile 来源与触发器）', () => {
  const hostileBasis = '预计 约 耗时 token 金额 美元 ￥'
  const results: unknown[] = [
    classifyCompression(0),
    classifyCompression(2),
    classifyCompression(5),
    classifyCompression(undefined),
    estimateCarryVsRestart(1_000, 100_000, 0),
    estimateCarryVsRestart(75_000, 100_000, 0),
    estimateCarryVsRestart(90_000, 100_000, 0),
    estimateCarryVsRestart(1_000, 100_000, 3),
    estimateCarryVsRestart(undefined, 100_000, 0),
    cjkBudget(hostileBasis, 12),
    cjkBudget(),
    crossLineWarning(80, 90),
    crossLineWarning(80, 70),
    crossLineWarning(undefined, 90),
    buildDecisionBasis({
      usage: 90_000,
      contextWindow: 100_000,
      compressionCount: 4,
      cjkChars: 12,
      nativeCompactLine: 80,
      handoffLine: 90,
      basis: hostileBasis,
      triggers: [hostileBasis, 'max-tokens'],
    }),
    buildDecisionBasis({}),
  ]

  const texts = results.flatMap((r) => stringsOf(r))
  assert.ok(texts.length > 0)
  for (const text of texts) {
    for (const word of ESTIMATION_WORDS) {
      assert.equal(text.includes(word), false, `文案出现禁词「${word}」：${text}`)
    }
    assert.equal(hasEstimationWord(text), false, `禁词检测未生效：${text}`)
  }
})

// --------------------------------------------------------------------------- 7. fail-open：绝不 throw

test('hostile 输入（getter 抛错 / symbol / 数组）全程不 throw', () => {
  const explosive: unknown = new Proxy(
    {},
    {
      get() {
        throw new Error('boom')
      },
    },
  )
  const inputs: unknown[] = [explosive, Symbol('s'), Object.create(null), 0, [], ['x']]
  for (const bad of inputs) {
    assert.doesNotThrow(() => {
      const r = buildDecisionBasis(bad as never)
      assert.equal(typeof r.ok, 'boolean')
      if (!r.ok) assert.equal(typeof r.error, 'string')
    })
  }
  assert.doesNotThrow(() => classifyCompression(Symbol('s') as unknown as number))
  assert.doesNotThrow(() => estimateCarryVsRestart(Symbol('s') as unknown as number, 100, 0))
  assert.doesNotThrow(() => cjkBudget(Symbol('s') as unknown as string, Symbol('s') as unknown as number))
  assert.doesNotThrow(() => crossLineWarning(Symbol('s') as unknown as number, 90))
})
