// 0.27 支柱③功能12「概念渐进披露」：
// 首屏（默认可见 DOM）不得出现 tombstone / 三态裁决 / T8 / 四轴术语；这些概念藏进二级
// 「为什么这么标」入口（设置卡「开关语义」页签 details、HelpCard qa9 / guide 视图），解释
// 口径与 README 逐句一致。断言对象是「可见首屏」：视图壳与设置卡页签都用 hidden 属性藏
// 非当前视图/页签（client.ts section()/pane()），hidden 子树随用例克隆后剔除再扫——这也与
// 计划自身一致（二级解释就放在常驻挂载的 pane('sem') 里）。
import './ui-dom-setup.ts'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { cloneElement, createElement, type ReactElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import * as client from '../src/client.ts'
import { DICTS, interpolate } from '../src/locales.ts'
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'
import type { TakeoverState, PendingRow, ProviderRow } from '../src/settings.ts'

const t = ((key: string, params?: Record<string, unknown>) =>
  interpolate(DICTS.zh[String(key)] ?? String(key), params)) as unknown as Translate

// ---------------------------------------------------------------- fixtures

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

// ---------------------------------------------------------------- fetch 桩

const { testWindow } = await import('./ui-dom-setup.ts')
const doc = testWindow.document
const g = globalThis as unknown as Record<string, unknown>
;(g as { fetch: unknown }).fetch = (async () => ({ ok: true, status: 200, json: async () => stateFixture() })) as unknown as typeof fetch

// ---------------------------------------------------------------- 渲染工具

let root: Root | null = null
const container = doc.createElement('div')
doc.body.appendChild(container)
async function render(el: ReactElement): Promise<void> {
  if (root === null) root = createRoot(container as never)
  const keyed = cloneElement(el, { key: `pd-${Math.random().toString(36).slice(2)}` })
  await act(async () => { root!.render(keyed) })
  await act(async () => { await new Promise((r) => setTimeout(r, 40)) })
}

function text(): string {
  let s = container.textContent ?? ''
  for (const st of [...container.querySelectorAll('style')]) s = s.split(st.textContent ?? '§§never§§').join('')
  return s
}

/** 可见首屏 DOM：克隆后剔除 hidden 子树（视图壳/设置卡页签的藏呈现机制），连属性一起扫
 * （title 悬浮提示也属 DOM——0.26 的「四态」正是从 coverage 瓦片 title 上清出去的） */
function visibleHtml(): string {
  // happy-dom 与 lib.dom 的 DOM 类型互不相认——克隆走 unknown 通道（同 client-ui.spec 惯例）
  const clone = container.cloneNode(true) as unknown as Element
  for (const el of [...clone.querySelectorAll('[hidden]')]) el.remove()
  let s = clone.innerHTML
  for (const st of [...clone.querySelectorAll('style')]) s = s.split(st.textContent ?? '§§never§§').join('')
  return s
}

// ---------------------------------------------------------------- 首屏术语守卫

/** 首屏禁词闭集（0.27 功能12 验收原文的四族概念 + 四态协议词 + 英文对应）：只拦这组词，
 * 不拦「历史汇报/当下事实」等 README 本身使用的白话表述 */
const BANNED: readonly string[] = [
  'tombstone', '墓碑',
  '三态裁决', 'tampered', 'no-key',
  'T8',
  '四态', '四轴', 'CURRENT_OBSERVED', 'HISTORY_REPORTED', 'MISMATCH', 'UNAVAILABLE',
]

function assertFirstScreenClean(surface: string): void {
  const html = visibleHtml()
  for (const term of BANNED) {
    assert.ok(!html.includes(term), `${surface} 可见首屏不得出现禁词「${term}」`)
  }
}

test('工作台首屏（收件箱默认视图）：无 tombstone/三态裁决/T8/四态术语；主动作词汇在场', async () => {
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate: (s: string) => s.length > 0, chrome: false }))
  assertFirstScreenClean('WorkspaceBody')
  // 不删能力只藏呈现：首屏主词汇（收件箱/交接出去/待取件）必须还在
  for (const keep of ['收件箱', '交接出去', '待取件']) {
    assert.ok(text().includes(keep), `首屏应保留主词汇「${keep}」`)
  }
})

test('设置卡首屏（默认命令速览页签，slim 两种挂载）：无禁词', async () => {
  await render(createElement(client.Panel, { t, locale: undefined, navigate: (s: string) => s.length > 0, slim: true }))
  assertFirstScreenClean('Panel(slim)')
  assert.ok(text().includes('命令速览'), '默认页签应为命令速览')
  await render(createElement(client.Panel, { t, locale: undefined, navigate: (s: string) => s.length > 0, slim: false }))
  assertFirstScreenClean('Panel(内嵌)')
})

// ---------------------------------------------------------------- 二级「为什么这么标」入口

async function openSemPane(): Promise<HTMLElement> {
  await render(createElement(client.Panel, { t, locale: undefined, navigate: (s: string) => s.length > 0, slim: true }))
  const tabBtn = [...container.querySelectorAll('button[role="tab"]')]
    .find((b) => (b.textContent ?? '').includes('开关语义'))
  assert.ok(tabBtn, '「开关语义」页签不存在')
  await act(async () => { (tabBtn as unknown as { dispatchEvent: (e: unknown) => boolean }).dispatchEvent(new window.MouseEvent('click', { bubbles: true })) })
  await act(async () => { await new Promise((r) => setTimeout(r, 20)) })
  const pane = container.querySelector('[id$="pane-sem"]') as HTMLElement | null
  assert.ok(pane !== null, 'sem 页签面板不存在')
  return pane
}

test('二级入口①：设置卡「开关语义」页签的「为什么这么标」details——四族解释齐且 README 口径锚点在', async () => {
  const pane = await openSemPane()
  const body = pane.textContent ?? ''
  assert.ok(body.includes('为什么这么标'), '入口标题缺失')
  // README.md:49 口径：四态证据账本（四个协议词逐一在）+ 历史陈述不冒充当下事实
  assert.ok(body.includes('四态证据账本'), '四态解释缺失')
  for (const w of ['CURRENT_OBSERVED', 'HISTORY_REPORTED', 'MISMATCH', 'UNAVAILABLE']) {
    assert.ok(body.includes(w), `四态协议词 ${w} 缺失`)
  }
  assert.ok(body.includes('历史陈述不冒充当下事实'), '四态解释口径句缺失')
  // README.md:51 口径：取件侧三态裁决 ok / tampered / no-key
  assert.ok(body.includes('三态裁决') && body.includes('ok / tampered / no-key'), '三态裁决解释缺失')
  // README.md:87 口径：archived tombstone 不跨机重放
  assert.ok(body.includes('tombstone') && body.includes('不在另一台机器重放'), 'tombstone 解释缺失')
  // README.md:53/65 口径：外部 harness 会话存储永不写（T8）
  assert.ok(body.includes('T8') && body.includes('会话存储永不写'), 'T8 解释缺失')
  // 解释收在 details（默认收起的渐进披露）里，不在页签直挂文本层
  const details = pane.querySelector('details')
  assert.ok(details !== null, '「为什么这么标」应为 details 折叠块')
  assert.equal(details.hasAttribute('open'), false, 'details 默认应收起（渐进披露）')
})

test('二级入口②：HelpCard（guide 视图同体）qa9——术语问答与 README 口径一致', async () => {
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate: (s: string) => s.length > 0, chrome: false, showHelp: true }))
  const body = text()
  assert.ok(body.includes('标记术语'), 'qa9 问题缺失')
  for (const anchor of ['CURRENT_OBSERVED', 'HISTORY_REPORTED', 'MISMATCH', 'UNAVAILABLE', 'ok / tampered / no-key', 'tombstone', 'T8']) {
    assert.ok(body.includes(anchor), `qa9 应含 README 口径锚点「${anchor}」`)
  }
})

// ---------------------------------------------------------------- zh/en 词典面

test('en 词典同键齐备且口径一致；首屏改写键不再含术语', () => {
  for (const k of ['semWhyTitle', 'semWhyStates', 'semWhyVerdict', 'semWhyTombstone', 'semWhyT8', 'qa9q', 'qa9a']) {
    assert.ok(String(DICTS.zh[k] ?? '').length > 0, `zh ${k} 缺失`)
    assert.ok(String(DICTS.en[k] ?? '').length > 0, `en ${k} 缺失`)
  }
  // en 解释同口径（协议词逐一在）
  const enSem = ['semWhyStates', 'semWhyVerdict', 'semWhyTombstone', 'semWhyT8'].map((k) => String(DICTS.en[k])).join('\n')
  for (const anchor of ['CURRENT_OBSERVED', 'HISTORY_REPORTED', 'MISMATCH', 'UNAVAILABLE', 'ok / tampered / no-key', 'tombstone', 'T8']) {
    assert.ok(enSem.includes(anchor), `en 解释应含「${anchor}」`)
  }
  // 首屏改写后的覆盖瓦片悬浮提示：zh/en 都不再带术语族词
  const zhTitle = String(DICTS.zh['coverageBadgeTitle'])
  const enTitle = String(DICTS.en['coverageBadgeTitle'])
  for (const term of ['四态', 'CURRENT_OBSERVED', 'HISTORY_REPORTED', 'MISMATCH', 'UNAVAILABLE', 'Four states']) {
    assert.ok(!zhTitle.includes(term), `zh coverageBadgeTitle 不得含「${term}」`)
    assert.ok(!enTitle.includes(term), `en coverageBadgeTitle 不得含「${term}」`)
  }
  assert.ok(zhTitle.includes('x/y') && enTitle.includes('x/y'), '改写后仍应说明占比口径')
})

after(() => { try { root?.unmount() } catch { /* 已卸载 */ } })
