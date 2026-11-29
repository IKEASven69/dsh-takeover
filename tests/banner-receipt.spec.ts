// 0.27 功能13「操作回执统一横幅」：接管/寄存/救生艇/批量/签收/续接一处回执，
// 三色闭集（成功绿 / 失败红 / 待确认黄，--tk-* token 落类），8s 消失策略不变，
// 失败文案消费失败码人话映射（复用 locales failcode 节，zh/en 同取）。
// 纯函数段直测；横幅 DOM 经 happy-dom 渲染可断言（与 client-ui.spec.ts 同一套模式）。
import './ui-dom-setup.ts'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cloneElement, createElement, type ReactElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import * as client from '../src/client.ts'
import { DICTS, interpolate } from '../src/locales.ts'
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'
import type { TakeoverState, PendingRow, ProviderRow } from '../src/settings.ts'

// ---------------------------------------------------------------- fixtures

const t = ((key: string, params?: Record<string, unknown>) =>
  interpolate(DICTS.zh[String(key)] ?? String(key), params)) as unknown as Translate

const provider = (name: string, over: Partial<ProviderRow> = {}): ProviderRow => ({
  name: name as ProviderRow['name'], supported: true, sessions: 3, enabled: true, note: '', exports: 0, ...over,
})

const pendingRow = (over: Partial<PendingRow> = {}): PendingRow => ({
  id: 'ho-test-0001', agent: 'dsh', title: '交接卡 A', project: 'demo',
  pushedAt: '2026-10-11T10:00:00+08:00', preview: '目标：把收件箱功能做完', lowInfo: false,
  ...over,
})

const stateFixture = (): TakeoverState => ({
  home: 'C:/Users/demo/.handoff',
  pending: [pendingRow()],
  pendingSkipped: 0,
  pendingDuplicates: 0,
  archivedCount: 5,
  coverage: { statements: 12, marked: 10, unmarked: 2 },
  envelopeChars: 7426,
  providers: [provider('zcode', { sessions: 3 })],
})

// ---------------------------------------------------------------- fetch 桩（与 client-ui.spec.ts 同构，自包含）

const { testWindow } = await import('./ui-dom-setup.ts')
const doc = testWindow.document
const g = globalThis as unknown as Record<string, unknown>

type Call = { url: string; method: string; body: string }
const calls: Call[] = []
let stateOnce: TakeoverState = stateFixture()
const stubPlan: Record<string, Stub> = {}
type Stub = { status?: number; body?: unknown }
;(g as { fetch: unknown }).fetch = (async (url: unknown, init?: { method?: string; body?: string }) => {
  const urlStr = String(url)
  calls.push({ url: urlStr, method: init?.method ?? 'GET', body: init?.body ?? '' })
  const key = urlStr.split('?')[0] ?? ''
  const plan = stubPlan[key]
  const status = plan?.status ?? 200
  const body = plan?.body
    ?? (key === '/dsh-takeover/state'
      ? stateOnce
      : init?.method === 'POST'
        ? { ok: true, sessionId: 'sess_new', title: '新会话' }
        : { ok: true })
  return { ok: status < 400, status, json: async () => body }
}) as unknown as typeof fetch

function resetCalls(): void { calls.length = 0 }
function lastCall(url: string): Call | undefined {
  return [...calls].reverse().find((c) => c.url === url)
}

// ---------------------------------------------------------------- 渲染工具

let root: Root | null = null
const container = doc.createElement('div')
doc.body.appendChild(container)

let renderSeq = 0
async function render(el: ReactElement): Promise<void> {
  if (root === null) root = createRoot(container as never)
  const keyed = cloneElement(el, { key: `render-${++renderSeq}` })
  await act(async () => { root!.render(keyed) })
  await act(async () => { await new Promise((r) => setTimeout(r, 30)) })
}

function text(): string {
  let s = container.textContent ?? ''
  for (const st of [...container.querySelectorAll('style')]) s = s.split(st.textContent ?? '§§never§§').join('')
  return s
}
function has(s: string): boolean { return text().includes(s) }
function fireClick(el: unknown): void { (el as { dispatchEvent: (e: unknown) => boolean }).dispatchEvent(new window.MouseEvent('click', { bubbles: true })) }
async function clickButton(match: string | RegExp): Promise<void> {
  const btn = [...container.querySelectorAll('button')]
    .find((b) => typeof match === 'string' ? (b.textContent ?? '').includes(match) : match.test(b.textContent ?? ''))
  assert.ok(btn, `按钮不存在: ${String(match)}`)
  await act(async () => { fireClick(btn) })
  await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
}
async function flush(ms = 20): Promise<void> { await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }
async function waitText(s: string, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    if (has(s)) return
    if (Date.now() > deadline) return
    await flush(50)
  }
}
const navigate = (sessionId: string): boolean => sessionId.length > 0

/** 统一回执横幅锚点：role=status 是回执横幅独有标记（旧错误横幅无 role，可区分断言） */
function receipt(): { cls: string; text: string } | null {
  const el = container.querySelector('[role="status"]')
  if (el === null) return null
  return { cls: el.className, text: el.textContent ?? '' }
}

// ---------------------------------------------------------------- 纯函数：三色闭集 / 失败码人话

test('NOTICE_TTL_MS 恒等 8000：8s 自动消失策略不变（唯一常量，防顺手改掉）', () => {
  assert.equal(client.NOTICE_TTL_MS, 8000)
})

test('failBannerText：code 在场 → failcode_<CODE> 人话 + 原始 code 括注（zh/en 同取）', () => {
  const zh = client.failBannerText('CONTROLLER_UNAVAILABLE', '宿主缺会话控制器，一键接管不可用', 'zh')
  assert.ok(zh.includes('宿主缺会话控制器'), `人话应随行：${zh}`)
  assert.ok(zh.includes('已退回复制指令路径'), `应取 failcode 词典节文案：${zh}`)
  assert.ok(zh.endsWith('（CONTROLLER_UNAVAILABLE）'), `原始 code 应括注（可对账）：${zh}`)
  const en = client.failBannerText('SESSION_NOT_FOUND', 'session gone', 'en')
  assert.ok(en.includes('not present') || en.toLowerCase().includes('session'), `en 应取 en 词典节：${en}`)
  assert.ok(en.endsWith('（SESSION_NOT_FOUND）'))
  // zh/en 文案不同源（确实切了词典）
  assert.notEqual(
    client.failBannerText('SESSION_NOT_FOUND', 'x', 'zh'),
    client.failBannerText('SESSION_NOT_FOUND', 'x', 'en'),
  )
})

test('failBannerText：闭集外 code 归 UNKNOWN 口径、无 code 原文原样（不编口径）', () => {
  // 闭集外：failCodeText 回退 failcode_UNKNOWN 人话，括注仍带真实 code
  const outlier = client.failBannerText('NOT_A_REAL_CODE', 'boom', 'zh')
  assert.ok(outlier.includes('失败原因未归类'), `闭集外应落 UNKNOWN 人话：${outlier}`)
  assert.ok(outlier.endsWith('（NOT_A_REAL_CODE）'))
  // 无 code（undefined/null/空串）：原文原样随行——「无 code 的失败带上下文」
  assert.equal(client.failBannerText(undefined, '裸错误原文', 'zh'), '裸错误原文')
  assert.equal(client.failBannerText(null, '裸错误原文', 'zh'), '裸错误原文')
  assert.equal(client.failBannerText('', '裸错误原文', 'en'), '裸错误原文')
})

test('codedError / failCodeOf / errorMessage：code 随 Error 走，非 Error 不编码', () => {
  const e = client.codedError('SESSION_NOT_FOUND', '会话不在场')
  assert.ok(e instanceof Error)
  assert.equal(e.message, '会话不在场')
  assert.equal(client.failCodeOf(e), 'SESSION_NOT_FOUND')
  // 空 code 挂不上（按无 code 处理）
  assert.equal(client.failCodeOf(client.codedError('', 'x')), undefined)
  assert.equal(client.failCodeOf(client.codedError(null, 'x')), undefined)
  // 裸 Error / 非 Error：undefined，不硬猜
  assert.equal(client.failCodeOf(new Error('plain')), undefined)
  assert.equal(client.failCodeOf('string error'), undefined)
  assert.equal(client.failCodeOf(undefined), undefined)
  assert.equal(client.errorMessage(new Error('m')), 'm')
  assert.equal(client.errorMessage(42), '42')
})

test('词典：clearedNotice / fallbackCopyFail zh-en 同键齐备（新文案两语同加）', () => {
  for (const lang of ['zh', 'en'] as const) {
    assert.ok(String(DICTS[lang]['clearedNotice'] ?? '').includes('{n}'), `${lang} clearedNotice 缺失或无 {n}`)
    assert.ok(String(DICTS[lang]['fallbackCopyFail'] ?? '').length > 0, `${lang} fallbackCopyFail 缺失`)
  }
  // restoreFailed 已被统一失败横幅取代，两语一起退场（不留孤儿键）
  assert.equal(DICTS.zh['restoreFailed'], undefined)
  assert.equal(DICTS.en['restoreFailed'], undefined)
})

// ---------------------------------------------------------------- DOM：三色闭集横幅

test('DOM：救生艇成功 → 统一回执横幅成功绿（bt-banner-ok + role=status），文本可断言', async () => {
  stubPlan['/dsh-takeover/lifeboat'] = { body: { ok: true, id: 'ho-lb-0009', detail: '', state: stateFixture() } }
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false, sessionId: 'sess-cur-9' }))
  await waitText('待取件 1')
  await clickButton('🛟 救生艇')
  await waitText('已抢出')
  const r = receipt()
  assert.ok(r !== null, '回执横幅应出现')
  assert.ok(r.cls.includes('bt-banner-ok'), `成功应为绿：${r.cls}`)
  assert.ok(r.cls.includes('bt-banner-err') === false && r.cls.includes('bt-banner-warn') === false, '三色闭集不叠加')
  assert.ok(r.text.includes('ho-lb-0009'), `成功回执应带卡 id：${r.text}`)
  delete stubPlan['/dsh-takeover/lifeboat']
})

test('DOM：救生艇失败（带 code）→ 失败红 + 失败码人话（复用 failcode 节）', async () => {
  stubPlan['/dsh-takeover/lifeboat'] = { body: { ok: false, code: 'SESSION_NOT_FOUND', error: '会话 sess-gone 不在场' } }
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false, sessionId: 'sess-gone' }))
  await waitText('待取件 1')
  await clickButton('🛟 救生艇')
  await waitText('SESSION_NOT_FOUND')
  const r = receipt()
  assert.ok(r !== null, '失败回执横幅应出现')
  assert.ok(r.cls.includes('bt-banner-err'), `失败应为红：${r.cls}`)
  assert.ok(r.cls.includes('bt-banner-ok') === false, '失败不得冒充成功绿')
  assert.ok(r.text.includes('本动作需要活的目标'), `应取 failcode 人话：${r.text}`)
  assert.ok(r.text.includes('（SESSION_NOT_FOUND）'), `原始 code 应括注：${r.text}`)
  delete stubPlan['/dsh-takeover/lifeboat']
})

test('DOM：批量清空成功 → 补上此前缺失的成功回执（绿，报实际清掉张数）', async () => {
  stubPlan['/dsh-takeover/clear-archived'] = { body: { ok: true, cleared: 5 } }
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 1')
  await clickButton('清空已消费')
  await clickButton('确认清空')
  await waitText('已清空')
  const r = receipt()
  assert.ok(r !== null, '清空后应有成功回执（此前静默无回执）')
  assert.ok(r.cls.includes('bt-banner-ok'), `批量成功应为绿：${r.cls}`)
  assert.ok(r.text.includes('5'), `应报实际清掉张数：${r.text}`)
  delete stubPlan['/dsh-takeover/clear-archived']
})

test('DOM：签收（一键取件）失败带 code → 失败红 + 失败码人话；成功回执保持绿', async () => {
  stubPlan['/dsh-takeover/takeover'] = { body: { ok: false, code: 'CONTROLLER_UNAVAILABLE', error: '宿主缺会话控制器，一键接管不可用' } }
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 1')
  const title = [...container.querySelectorAll('.bt-pending-title')]
    .find((e) => (e.textContent ?? '').includes('交接卡 A'))
  assert.ok(title, '目标行标题不存在')
  await act(async () => { fireClick(title) })
  await flush()
  await clickButton('一键取件')
  await waitText('CONTROLLER_UNAVAILABLE')
  let r = receipt()
  assert.ok(r !== null, '失败回执横幅应出现')
  assert.ok(r.cls.includes('bt-banner-err'), `签收失败应为红：${r.cls}`)
  assert.ok(r.text.includes('已退回复制指令路径'), `应取 failcode 人话：${r.text}`)
  delete stubPlan['/dsh-takeover/takeover']
  // 成功路径：默认桩回 {ok:true,...} → 成功绿（既有一行为不变，色调落闭集）
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 1')
  const title2 = [...container.querySelectorAll('.bt-pending-title')]
    .find((e) => (e.textContent ?? '').includes('交接卡 A'))
  await act(async () => { fireClick(title2) })
  await flush()
  await clickButton('一键取件')
  await waitText('已创建会话')
  r = receipt()
  assert.ok(r !== null && r.cls.includes('bt-banner-ok'), `签收成功应为绿：${r?.cls ?? '无横幅'}`)
})

// ---------------------------------------------------------------- DOM：接管降级 / 拦停两态（走工作台真实横幅）

test('DOM：一键接管失败退回复制 → 待确认黄（有产出但要接手，不冒充全绿），失败码人话随行', async () => {
  stubPlan['/dsh-takeover/preflight'] = { body: { ok: false, error: '预检缺席' } }
  stubPlan['/dsh-takeover/takeover'] = { body: { ok: false, code: 'CONTROLLER_UNAVAILABLE', error: '宿主缺会话控制器，一键接管不可用' } }
  stubPlan['/dsh-takeover/sessions'] = { body: { ok: true, provider: 'zcode', total: 1, sessions: [
    { id: 'sess_fb_0001', title: '样例会话', cwd: 'D:/demo', updatedAt: '2026-10-11T09:00:00Z', kind: 'uuid' },
  ] } }
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 1')
  await clickButton('会话浏览器')
  await waitText('样例会话')
  await clickButton('接管')
  await waitText('指令已复制到剪贴板')
  const r = receipt()
  assert.ok(r !== null, '降级回执横幅应出现')
  assert.ok(r.cls.includes('bt-banner-warn'), `降级应为待确认黄：${r.cls}`)
  assert.ok(r.cls.includes('bt-banner-ok') === false, '降级不得冒充成功绿')
  assert.ok(r.text.includes('已退回复制指令路径'), `降级回执应消费失败码人话：${r.text}`)
  assert.ok(r.text.includes('（CONTROLLER_UNAVAILABLE）'), `原始 code 应括注：${r.text}`)
  delete stubPlan['/dsh-takeover/preflight']
  delete stubPlan['/dsh-takeover/takeover']
  delete stubPlan['/dsh-takeover/sessions']
})

test('DOM：预检 decline 拦停 → 失败红，且不发起 takeover POST', async () => {
  stubPlan['/dsh-takeover/preflight'] = { body: { ok: true, card: { verdict: 'decline', basis: '闸判定：来源会话已损坏' } } }
  stubPlan['/dsh-takeover/sessions'] = { body: { ok: true, provider: 'zcode', total: 1, sessions: [
    { id: 'sess_dc_0002', title: '样例会话', cwd: 'D:/demo', updatedAt: '2026-10-11T09:00:00Z', kind: 'uuid' },
  ] } }
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 1')
  await clickButton('会话浏览器')
  await waitText('样例会话')
  resetCalls()
  await clickButton('接管')
  await waitText('建议放弃接管')
  const r = receipt()
  assert.ok(r !== null, '拦停回执横幅应出现')
  assert.ok(r.cls.includes('bt-banner-err'), `拦停应为失败红：${r.cls}`)
  assert.ok(r.text.includes('闸判定：来源会话已损坏'), `依据应随行：${r.text}`)
  assert.equal(lastCall('/dsh-takeover/takeover'), undefined, '拦停不得发起 takeover POST')
  delete stubPlan['/dsh-takeover/preflight']
  delete stubPlan['/dsh-takeover/sessions']
})

// ---------------------------------------------------------------- 真机轮钉桩

test('源码钉桩：带伤接管待确认门与预警条 warn 档走三色闭集黄（真机轮发现误用 info 当场归位）', () => {
  const src = readFileSync(new URL('../src/client.ts', import.meta.url), 'utf8')
  const gateLine = src.split('\n').find((l) => l.includes("key: 'pf-gate'"))
  assert.ok(gateLine !== undefined && gateLine.includes('bt-banner-warn'), `带伤待确认门应为黄（bt-banner-warn）：${String(gateLine)}`)
  const stripLine = src.split('\n').find((l) => l.includes('ctxHealth.level') && l.includes('bt-banner'))
  assert.ok(stripLine !== undefined && stripLine.includes('bt-banner-warn') && stripLine.includes('bt-banner-err'), `预警条 warn/critical 应为黄/红：${String(stripLine)}`)
})

// 卸载根：清掉 WorkspaceBody 的 30s 轮询 interval——happy-dom 计时器不随用例结束自清，
// 不卸载会把事件循环吊住（node --test 等到天荒地老）
after(() => { try { root?.unmount() } catch { /* 已卸载 */ } })
