// 可视化抢救报告纯函数渲染回归（新增文件，不触碰既有源码）。
// 覆盖：六段逐行落定 / 诚实占位（水位·耗时·签名）/ 四步指引解析 / 边界小字 /
// zh/en / 全量转义与注入防御 / Markdown 导出 / ratioDelta 不冒充抢救成效 /
// warnings 优先 / fail-open / 恶意 Proxy 不抛。
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  escHtml, sanitizeRescueText, parseRescueDiff, renderRescueReport, rescueReportMarkdown,
} from '../src/rescue-report.ts'
import { buildRecoveryPlan } from '../src/lifeboat2.ts'

const T = '2026-11-29T00:00:00.000Z'
const HASH = 'c'.repeat(64)
const SIX_KEYS = ['goal', 'files', 'done', 'remaining', 'stopped', 'warnings'] as const
const PLAN_IDS = ['clone', 'checkout', 'apply', 'test'] as const

function snapWithSession(checksum?: string): unknown {
  return {
    schema: 'lifeboat2/rescue-snapshot',
    version: 1,
    waterline: {},
    capturedAt: T,
    missing: ['usage 缺席'],
    sessionId: 'ho-lb-0002',
    ...(checksum !== undefined ? { checksum } : {}),
  }
}

test('报告1：escHtml / sanitizeRescueText 同款全量转义与消毒', () => {
  assert.equal(escHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;')
  assert.equal(escHtml(null), '')
  assert.equal(escHtml(undefined), '')
  assert.equal(escHtml(42), '42')
  assert.equal(sanitizeRescueText('  a\x00\n\tb\u001b[31m  '), 'a b [31m')
  assert.equal(sanitizeRescueText('x'.repeat(400), 5), 'xxxxx')
  assert.equal(sanitizeRescueText(42), '')
})

test('报告2：六段逐行落定（六行齐全、顺序固定、stagger 索引）', () => {
  const sections = {
    goal: '把登录修好', files: 'src/a.ts', done: '读过上下文', remaining: '补测试', stopped: 'max-tokens ×2', warnings: '水位 91%',
  }
  const html = renderRescueReport({}, {}, { sections })
  for (const k of SIX_KEYS) assert.match(html, new RegExp(`data-key="${k}"`))
  assert.match(html, /--rescue-i:0/)
  assert.match(html, /--rescue-i:5/)
  assert.ok(html.indexOf('data-key="goal"') < html.indexOf('data-key="warnings"'), '六行按固定顺序落定')
  assert.match(html, /把登录修好/)
  assert.match(html, /从事件流逐行捞出，非 AI 摘要/)
})

test('报告3：签名缺席 → 未比对，绝不编哈希', () => {
  const html = renderRescueReport(snapWithSession(), {}, {})
  assert.match(html, /data-verify>未比对/)
  assert.match(html, /未提供可核对校验值/)
  assert.doesNotMatch(html, /[0-9a-f]{32,}/, '不得出现任何占位假哈希')
})

test('报告4：耗时缺席 → 未计时；在场显示 ms 且标明 UI 计时', () => {
  const absent = renderRescueReport({}, {}, {})
  assert.match(absent, /未计时/)
  assert.match(absent, /UI 计时，非服务端指标/)
  const present = renderRescueReport({}, {}, { elapsedMs: 1234 })
  assert.match(present, /1234 ms/)
  assert.doesNotMatch(present, /未计时/)
})

test('报告5：水位缺席 → 未取得不编 0；usage/window 在场派生百分比', () => {
  const derived = renderRescueReport({ waterline: { usage: { totalTokens: 91 }, window: 100 }, missing: [] }, {}, {})
  assert.match(derived, /data-ratio>91%/)
  assert.match(derived, /usage 91 ÷ window 100/)
  const absent = renderRescueReport({ waterline: {}, missing: ['usage 缺席', 'contextWindow 缺席'] }, {}, {})
  assert.match(absent, /data-ratio>未取得/)
  assert.doesNotMatch(absent, /data-ratio>0%/, '不编 0')
  assert.match(absent, /usage 缺席/)
})

test('报告6：四步指引来自 buildRecoveryPlan 解析（clone/checkout/apply/test）', () => {
  const made = buildRecoveryPlan(snapWithSession(HASH), {})
  assert.equal(made.ok, true)
  if (!made.ok) throw new Error('buildRecoveryPlan 意外失败')
  const html = renderRescueReport({}, {}, { plan: made })
  for (const id of PLAN_IDS) assert.match(html, new RegExp(`data-step="${id}"`))
  assert.match(html, /data-step="clone" data-status="blocked"/)
  assert.match(html, /data-step="apply" data-status="ready"/)
  assert.match(html, /ho-lb-0002/)
  assert.doesNotMatch(html, /git clone/, 'blocked 步骤不编造远端命令')
  assert.match(html, /步骤仅展示，不执行/)

  const ready = buildRecoveryPlan(snapWithSession(HASH), { repoUrl: 'https://example.invalid/repo', ref: 'main' })
  assert.equal(ready.ok, true)
  if (!ready.ok) throw new Error('buildRecoveryPlan 意外失败')
  const full = renderRescueReport({}, {}, { plan: ready.plan })
  assert.match(full, /git clone https:\/\/example.invalid\/repo/)
  assert.match(full, /git checkout main/)
})

test('报告7：zh/en 切换标题与边界小字（常驻边界小字在场）', () => {
  const zh = renderRescueReport({}, {}, { lang: 'zh' })
  assert.match(zh, /🛟 抢救报告/)
  assert.match(zh, /仅救在场会话；宿主重启\/会话关闭抢不出/)
  assert.doesNotMatch(zh, /Only live in-session/)
  const en = renderRescueReport({}, {}, { lang: 'en' })
  assert.match(en, /Rescue report/)
  assert.match(en, /Only live in-session rescue; a host restart or a closed session cannot be rescued/)
  assert.doesNotMatch(en, /仅救在场会话/)
  assert.match(rescueReportMarkdown({}, {}, { lang: 'en' }), /> Only live in-session/)
})

test('报告8：HTML 转义 / 注入防御（卡面文本与步骤 action 全转义）', () => {
  const evil = `<img src=x onerror="alert(1)">'&`
  const html = renderRescueReport({}, {}, {
    sections: { goal: evil },
    plan: { steps: [{ id: 'clone', title: '<script>alert(2)</script>', status: 'ready', action: `git clone ${evil}`, note: 'x' }] },
  })
  assert.doesNotMatch(html, /<img/)
  assert.doesNotMatch(html, /<script/)
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;&#39;&amp;/)
  assert.match(html, /&lt;script&gt;alert\(2\)&lt;\/script&gt;/)
  assert.match(html, /git clone &lt;img/)
})

test('报告9：Markdown 导出同内容（六段/耗时/未比对/边界）', () => {
  const md = rescueReportMarkdown(
    { waterline: { usage: { totalTokens: 7 }, window: 10 }, missing: [] },
    {},
    { sections: { goal: '目标A' }, elapsedMs: 12, id: 'ho-lb-0002' },
  )
  assert.match(md, /^## /)
  assert.match(md, /### 抢出的六段/)
  assert.match(md, /- 目标：目标A/)
  assert.match(md, /12 ms/)
  assert.match(md, /未比对/)
  assert.match(md, /ho-lb-0002/)
  assert.match(md, /> 仅救在场会话/)
})

test('报告10：ratioDelta 只作跨机对账，不表述为抢出成效；warnings 优先', () => {
  const diff = {
    schema: 'lifeboat2/rescue-diff',
    checksum: { match: true, before: HASH, after: HASH },
    waterline: { beforeRatio: 0.9, afterRatio: 0.7, ratioDelta: -0.2, totalDelta: -100 },
    lost: ['水位回落 0.2（上下文被削减/释放）'],
    warnings: ['sessionId 变化：两份快照来自不同会话，不可当同一会话的前后态'],
  }
  const html = renderRescueReport({}, diff, {})
  assert.match(html, /跨机恢复对比（非抢出成效）/)
  assert.match(html, /不是本次抢出的成效/)
  assert.match(html, /不代表水位因抢出而下降/)
  assert.doesNotMatch(html, /抢救成功/)
  assert.doesNotMatch(html, /抢救成果/)
  assert.match(html, /两份快照来自不同会话/)
  const iWarn = html.indexOf('rescue-warn-list')
  const iLost = html.indexOf('rescue-lost-list')
  const iDelta = html.indexOf('class="rescue-delta"')
  assert.ok(iWarn >= 0 && iWarn < iLost && iLost < iDelta, 'warnings 先于 lost 与 delta 说明')
})

test('报告11：parseRescueDiff 防御式提取（信封/裸值/失败/垃圾），只取明确字段', () => {
  const raw = {
    schema: 'lifeboat2/rescue-diff',
    checksum: { before: HASH, match: false },
    waterline: { ratioDelta: -0.1 },
    warnings: ['w1'], lost: ['l1'], extra: 'ignore',
  }
  const parsed = parseRescueDiff({ ok: true, diff: raw })
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.warnings, ['w1'])
  assert.deepEqual(parsed.lost, ['l1'])
  assert.equal(parsed.checksum.match, false)
  assert.equal(parsed.checksum.before, HASH)
  assert.equal(parsed.waterline.ratioDelta, -0.1)
  assert.equal(parsed.hasDelta, true)
  assert.equal('extra' in parsed, false)
  assert.deepEqual(parseRescueDiff(raw).warnings, ['w1'], '裸 diff 也接受')
  assert.equal(parseRescueDiff({ ok: false, error: 'x' }).ok, false)
  assert.equal(parseRescueDiff(null).ok, false)
  assert.equal(parseRescueDiff(42).ok, false)
  const junk = parseRescueDiff({ checksum: { before: 'not-a-hash' }, waterline: { ratioDelta: 'x' } })
  assert.equal('before' in junk.checksum, false, '非 hex 不当哈希呈现')
  assert.equal(junk.hasDelta, false)
})

test('报告12：fail-open——非法输入返回诚实占位 HTML/MD，不抛', () => {
  for (const bad of [null, undefined, 42, 'x', [], true]) {
    const html = renderRescueReport(bad, bad, bad)
    assert.match(html, /rescue-report-fallback/)
    assert.match(html, /未取得/)
    assert.match(html, /未计时/)
    assert.match(html, /未比对/)
    assert.match(html, /仅救在场会话/)
    const md = rescueReportMarkdown(bad, bad, bad)
    assert.match(md, /未取得/)
    assert.match(md, /> 仅救在场会话/)
  }
})

test('报告13：恶意 Proxy（getter 全抛）不外抛，仍出诚实占位与边界', () => {
  const boom = new Proxy({}, { get() { throw new Error('boom') } })
  const calls: Array<() => unknown> = [
    () => renderRescueReport(boom, boom, boom),
    () => renderRescueReport(boom, boom, { sections: boom, plan: boom, lang: 'en' }),
    () => rescueReportMarkdown(boom, boom, boom),
  ]
  for (const call of calls) assert.equal(typeof call(), 'string')
  assert.equal(typeof parseRescueDiff(boom), 'object')
  assert.match(renderRescueReport(boom, boom, { lang: 'en' }), /Only live in-session/)
})

test('报告14：同步状态如实呈现（true / false+error / 缺席不编）', () => {
  const ok = renderRescueReport({}, {}, { synced: true })
  assert.match(ok, /已同步/)
  const bad = renderRescueReport({}, {}, { synced: false, syncError: 'SESSION_NOT_FOUND：会话已关闭' })
  assert.match(bad, /同步失败/)
  assert.match(bad, /SESSION_NOT_FOUND：会话已关闭/)
  const none = renderRescueReport({}, {}, {})
  assert.doesNotMatch(none, /已同步/)
  assert.doesNotMatch(none, /同步失败/)
})

test('报告15：Markdown 注入防御（反引号/星号/方括号转义）', () => {
  const md = rescueReportMarkdown({}, {}, { sections: { goal: '`drop table` *x* [link](evil)' } })
  assert.ok(md.includes('\\`drop table\\`'), '反引号转义')
  assert.ok(md.includes('\\*x\\*'), '星号转义')
  assert.ok(md.includes('\\[link\\]'), '方括号转义')
})

test('报告16：校验在场时如实呈现一致/不一致与短串，不展示完整哈希', () => {
  const ok = renderRescueReport({ checksum: HASH }, { checksum: { match: true } }, {})
  assert.match(ok, /data-verify>一致/)
  assert.match(ok, /cccccccccccc…/)
  assert.doesNotMatch(ok, new RegExp(HASH), '只展示短串')
  const bad = renderRescueReport({}, { checksum: { match: false } }, {})
  assert.match(bad, /data-verify>不一致/)
})
