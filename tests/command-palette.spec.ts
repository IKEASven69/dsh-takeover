// 0.27 支柱③功能9「命令面板当前门」：Ctrl/⌘+K 从「只聚焦过滤框」扩成上下文命令面板。
// 验收：开→过滤→回车执行→Esc 关闭且焦点归还；与既有 `/`、Cmd/Ctrl+K、↑/↓ 无冲突；
// 每项显示快捷键；动作与按钮共用同一 handler 不分叉（视图切换=导航轨 setView、导出=导出
// 菜单函数、一键接管=浏览器行钮注册的同一 runTakeover 闭包）。zh/en 同加。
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

type Call = { url: string; method: string; body: string }
const calls: Call[] = []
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
      ? stateFixture()
      : key === '/dsh-takeover/sessions'
        ? { ok: true, provider: 'zcode', total: 1, sessions: [
            { id: 'sess_pal_0001', title: '样例会话', cwd: 'D:/demo', updatedAt: '2026-10-11T09:00:00Z', kind: 'uuid' },
          ] }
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
async function render(el: ReactElement): Promise<void> {
  if (root === null) root = createRoot(container as never)
  const keyed = cloneElement(el, { key: `cp-${Math.random().toString(36).slice(2)}` })
  await act(async () => { root!.render(keyed) })
  await act(async () => { await new Promise((r) => setTimeout(r, 40)) })
}
function text(): string {
  let s = container.textContent ?? ''
  for (const st of [...container.querySelectorAll('style')]) s = s.split(st.textContent ?? '§§never§§').join('')
  return s
}
function has(s: string): boolean { return text().includes(s) }
const active = (): Element | null => doc.activeElement as unknown as Element | null
function fireClick(el: unknown): void { (el as { dispatchEvent: (e: unknown) => boolean }).dispatchEvent(new window.MouseEvent('click', { bubbles: true })) }
function fireKey(el: unknown, key: string, init: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean } = {}): boolean {
  return (el as { dispatchEvent: (e: unknown) => boolean })
    .dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
}
function fireType(el: unknown, value: string): void {
  // React 受控文本框走 input 事件 + 原生 value setter（同 client-ui.spec 惯例）
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  setter?.call(el as unknown as HTMLInputElement, value)
  ;(el as { dispatchEvent: (e: unknown) => boolean }).dispatchEvent(new window.Event('input', { bubbles: true }))
}
async function flush(ms = 30): Promise<void> { await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }
async function waitText(s: string, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    if (has(s)) return
    if (Date.now() > deadline) return
    await flush(50)
  }
}
const navigate = (sessionId: string): boolean => sessionId.length > 0

async function renderWorkbench(): Promise<void> {
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 1')
}
const paletteEl = (): unknown => container.querySelector('[data-bt-palette]')
const paletteInput = (): HTMLInputElement | null => container.querySelector('.tk-palette-input') as unknown as HTMLInputElement | null
const paletteItems = (): unknown[] => [...container.querySelectorAll('.tk-palette-item')]
const selectedLabel = (): string => {
  const hit = paletteItems().find((i) => (i as HTMLElement).getAttribute('aria-selected') === 'true')
  return (hit as HTMLElement | null)?.textContent ?? ''
}
const viewPressed = (k: string): boolean =>
  ((container.querySelector(`[data-view="${k}"]`) as unknown as HTMLElement | null)?.getAttribute('aria-pressed')) === 'true'

// ---------------------------------------------------------------- 纯函数

test('filterCommands：空 query 全量原序；label/keywords 大小写不敏感子串', () => {
  const cmds: client.PaletteCommand[] = [
    { id: 'a', label: '收件箱', hint: '1', keywords: 'inbox 取件', run: () => {} },
    { id: 'b', label: 'Export all', hint: '2', keywords: '导出 全部', run: () => {} },
  ]
  assert.equal(client.filterCommands(cmds, '').length, 2)
  assert.equal(client.filterCommands(cmds, '收件').length, 1)
  assert.equal(client.filterCommands(cmds, 'INBOX')[0]?.id, 'a', 'keywords 应大小写不敏感')
  assert.equal(client.filterCommands(cmds, '导出')[0]?.id, 'b', 'keywords 中文应命中')
  assert.equal(client.filterCommands(cmds, '不存在').length, 0)
})

test('paletteMove：↓/↑ 循环、Home/End 首尾、越界夹回、空表归零', () => {
  assert.equal(client.paletteMove(0, 3, 'ArrowDown'), 1)
  assert.equal(client.paletteMove(2, 3, 'ArrowDown'), 0, '末行 ↓ 应循环回首')
  assert.equal(client.paletteMove(0, 3, 'ArrowUp'), 2, '首行 ↑ 应循环到尾')
  assert.equal(client.paletteMove(1, 3, 'Home'), 0)
  assert.equal(client.paletteMove(1, 3, 'End'), 2)
  assert.equal(client.paletteMove(9, 3, 'ArrowDown'), 0, '越界先夹回末行再 ↓ 循环回首')
  assert.equal(client.paletteMove(0, 0, 'ArrowDown'), 0, '空表恒 0')
  assert.equal(client.paletteMove(1, 3, 'x'), 1, '无关键原值')
})

test('词典：palette*/cmd* zh-en 同键齐备', () => {
  for (const k of ['paletteTitle', 'palettePlaceholder', 'paletteEmpty', 'cmdTakeover', 'cmdTakeoverKeywords', 'cmdSettings', 'cmdSettingsKeywords']) {
    assert.ok(String(DICTS.zh[k] ?? '').length > 0, `zh ${k} 缺失`)
    assert.ok(String(DICTS.en[k] ?? '').length > 0, `en ${k} 缺失`)
  }
})

// ---------------------------------------------------------------- DOM：开→过滤→回车→Esc→焦点归还

test('Ctrl+K 开面板：焦点入过滤框；每项带快捷键标注；视图切换=导航轨同一 setView', async () => {
  await renderWorkbench()
  const navInbox = container.querySelector('[data-view="inbox"]') as unknown as HTMLElement
  await act(async () => { navInbox.focus() })
  await act(async () => { fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  assert.ok(paletteEl() !== null, 'Ctrl+K 应打开命令面板')
  assert.equal(active(), paletteInput(), '打开后焦点应落在面板过滤框')
  const items = paletteItems()
  // 裸渲染（未进过浏览器视图、无设置把手）：五视图 + 双导出 = 7；接管/设置如实缺席（上下文面板不出空命令）
  assert.equal(items.length, 7, `应恰为五视图+双导出：${items.length}`)
  assert.ok(items.every((i) => !(i as HTMLElement).textContent?.includes('一键接管')), '未注册时接管条目缺席')
  assert.ok(items.every((i) => !(i as HTMLElement).textContent?.includes('打开设置')), '无把手时设置条目缺席')
  // 每项显示快捷键标注（数字）
  assert.ok(items.every((i) => ((i as HTMLElement).querySelector('.tk-palette-key')?.textContent ?? '').match(/^[1-9]$/) !== null), '每项应带数字快捷键标注')
  // 五视图条目与导航轨共用同一 setView：点「交接出去」条目 → send 视图激活（与轨按钮一致）
  const sendItem = items.find((i) => (i as HTMLElement).textContent?.includes('交接出去'))
  assert.ok(sendItem !== undefined, '「交接出去」视图条目缺失')
  await act(async () => { fireClick(sendItem) })
  await flush()
  assert.ok(viewPressed('send'), '执行后应切到交接出去视图（导航轨同一 setView）')
  assert.ok(paletteEl() === null, '执行后面板应关闭')
  assert.equal(active(), navInbox as unknown as Element, '执行后焦点应归还唤出前元素（导航项）')
})

test('过滤→↑/↓ 移选→Enter 执行：导出条目与导出菜单共用同一函数', async () => {
  await renderWorkbench()
  const navInbox = container.querySelector('[data-view="inbox"]') as unknown as HTMLElement
  await act(async () => { navInbox.focus(); fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  const input = paletteInput()
  assert.ok(input !== null)
  await act(async () => { fireType(input, '导出') })
  await flush()
  const items = paletteItems()
  assert.equal(items.length, 2, `「导出」应只剩两条导出命令：${items.length}`)
  assert.equal(selectedLabel().includes('导出全部'), true, '首条应为导出全部')
  await act(async () => { fireKey(input, 'ArrowDown') })
  await flush()
  assert.ok(selectedLabel().includes('导出 HTML 报告'), '↓ 应移到第二条')
  await act(async () => { fireKey(input, 'Enter') })
  await flush()
  assert.ok(paletteEl() === null, 'Enter 执行后面板应关闭')
  assert.equal(active(), navInbox, '焦点应归还唤出前元素（导航项）')
})

test('Esc 关闭且焦点归还；再按 Ctrl/⌘+K 可关；与浮层壳 Esc 契约不冲突', async () => {
  await renderWorkbench()
  const navBrowse = container.querySelector('[data-view="browse"]') as unknown as HTMLElement
  await act(async () => { navBrowse.focus(); fireKey(navBrowse, 'k', { ctrlKey: true }) })
  await flush()
  assert.ok(paletteEl() !== null)
  await act(async () => { fireKey(paletteInput(), 'Escape') })
  await flush()
  assert.ok(paletteEl() === null, 'Esc 应关闭面板')
  assert.equal(active(), navBrowse, 'Esc 后焦点应归还唤出前元素')
  // 再开再 Ctrl+K：toggle 关闭
  await act(async () => { navBrowse.focus(); fireKey(navBrowse, 'k', { ctrlKey: true }) })
  await flush()
  assert.ok(paletteEl() !== null)
  await act(async () => { fireKey(paletteInput(), 'k', { ctrlKey: true }) })
  await flush()
  assert.ok(paletteEl() === null, '面板开着再按 Ctrl+K 应关闭')
})

test('数字直达：空 query 数字执行对应项；非空 query 数字照常进过滤词（不误执行）', async () => {
  await renderWorkbench()
  const navInbox = container.querySelector('[data-view="inbox"]') as unknown as HTMLElement
  await act(async () => { navInbox.focus(); fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  await act(async () => { fireKey(paletteInput(), '3') })
  await flush()
  assert.ok(paletteEl() === null, '空 query 数字应直达执行')
  assert.ok(viewPressed('send'), '3 号命令应为交接出去视图')
  // 非空 query：数字进过滤词
  await act(async () => { navInbox.focus(); fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  const input = paletteInput()
  await act(async () => { fireType(input, '导出') })
  await flush()
  let passed = true
  await act(async () => { passed = fireKey(input, '2') })
  await flush()
  assert.equal(passed, true, '非空 query 数字不得截断（照常进过滤词——默认插入由浏览器完成）')
  assert.ok(paletteEl() !== null, '非空 query 数字不得执行')
  assert.equal(paletteItems().length, 2, 'query 未被数字改动，两条导出命令保持过滤态')
})

test('上下文命令：一键接管=浏览器行钮同一闭包（先到过浏览器才注册）；未注册时条目缺席', async () => {
  // 首个实例：从未进过浏览器视图 → bare+active 未触发装载 → 接管命令未注册 → 条目缺席
  await renderWorkbench()
  const navInbox = container.querySelector('[data-view="inbox"]') as unknown as HTMLElement
  await act(async () => { navInbox.focus(); fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  assert.ok(paletteItems().every((i) => !((i as HTMLElement).textContent ?? '').includes('一键接管')), '未注册时接管条目应缺席')
  await act(async () => { fireKey(paletteInput(), 'Escape') })
  await flush()
  // 进浏览器视图触发装载 → 注册（行钮同一 runTakeover 闭包）
  await clickBrowseAndWait()
  await act(async () => { navInbox.focus(); fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  const takeItem = paletteItems().find((i) => (i as HTMLElement).textContent?.includes('一键接管'))
  assert.ok(takeItem !== undefined, '装载后接管条目应在场')
  resetCalls()
  await act(async () => { fireClick(takeItem) })
  await flush()
  assert.ok(viewPressed('browse'), '接管命令应先切到浏览器视图（预检门/回执可见）')
  assert.ok(lastCall('/dsh-takeover/takeover') !== undefined, '应发起接管 POST（与行钮同一 handler）')
  const sent = lastCall('/dsh-takeover/takeover')
  const sentBody = JSON.parse(sent?.body ?? '{}') as { mode?: string; provider?: string; reference?: string }
  assert.equal(sentBody.mode, 'take')
  assert.equal(sentBody.reference, 'sess_pal_0001', '应取浏览器首个可见行（与行钮同参）')
})

test('无冲突：面板关闭时 `/` 仍聚焦收件箱过滤框；`/` 在面板过滤框里照常输入', async () => {
  await renderWorkbench()
  const navInbox = container.querySelector('[data-view="inbox"]') as unknown as HTMLElement
  let passed = true
  await act(async () => { passed = fireKey(navInbox, '/') })
  assert.equal(passed, false, '`/` 应被截断（原行为不变）')
  const inboxFilter = container.querySelector('input[type="search"]') as unknown as HTMLInputElement
  assert.equal(active(), inboxFilter, '`/` 后焦点应落在收件箱过滤框（原行为不变）')
  // 开面板：`/` 在面板过滤框里不截断（普通字符，默认插入由浏览器完成）
  await act(async () => { navInbox.focus(); fireKey(navInbox, 'k', { ctrlKey: true }) })
  await flush()
  await act(async () => { passed = fireKey(paletteInput(), '/') })
  assert.equal(passed, true, '面板输入态 `/` 不许截断')
  assert.ok(paletteEl() !== null, '面板保持打开')
})

test('浮层态：面板 Esc 只关面板不关壳（浮层壳的 document 级 Esc 收到 preventDefault 即放行）', async () => {
  await render(createElement(client.ComposerChip, { t, locale: undefined, navigate }))
  await clickButtonSync('接力')
  await waitText('待取件 1')
  const workbenchNav = container.querySelector('[data-view="inbox"]') as unknown as HTMLElement | null
  assert.ok(workbenchNav !== null, '浮层工作台应展开')
  await act(async () => { workbenchNav!.focus(); fireKey(workbenchNav, 'k', { ctrlKey: true }) })
  await flush()
  assert.ok(paletteEl() !== null, '浮层内 Ctrl+K 应开面板')
  await act(async () => { fireKey(paletteInput(), 'Escape') })
  await flush()
  assert.ok(paletteEl() === null, 'Esc 应先关面板')
  assert.ok(has('接力工作台'), '浮层壳应保持打开（Esc 被面板截断，不漏给壳）')
})

async function clickBrowseAndWait(): Promise<void> {
  const navBrowse = container.querySelector('[data-view="browse"]') as unknown as HTMLElement
  await act(async () => { fireClick(navBrowse) })
  await waitText('样例会话')
}
async function clickButtonSync(match: string): Promise<void> {
  const btn = [...container.querySelectorAll('button')].find((b) => (b.textContent ?? '').includes(match))
  assert.ok(btn, `按钮不存在: ${match}`)
  await act(async () => { fireClick(btn) })
  await flush()
}

after(() => { try { root?.unmount() } catch { /* 已卸载 */ } })
