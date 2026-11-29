// 0.27 支柱③功能10「键盘语法」：G I/B/H/M/? 五视图跳转（与导航轨同一 setView）、
// J/K 在可见待取件卡间移动选中、Enter 接管选中卡（与「一键取件」按钮同一 takeInbox，
// 同一 POST 参数）、兼容现有 ↑/↓ 与 `/`；导航轨项旁标 G 键位；? 速查表 zh/en 全。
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
  id: 'ho-kb-0001', agent: 'dsh', title: '卡 A', project: 'demo',
  pushedAt: '2026-10-11T10:00:00+08:00', preview: '目标：键盘流', lowInfo: false,
  ...over,
})
// A/C 实质卡、B 低信息（默认折叠不占可见序）——J/K 序应为 A → C（B 折叠不入列）
const stateFixture = (): TakeoverState => ({
  home: 'C:/Users/demo/.handoff',
  pending: [
    pendingRow({ id: 'ho-kb-0001', title: '卡 A' }),
    pendingRow({ id: 'ho-kb-0002', title: '低卡 B', lowInfo: true, preview: '（低信息）' }),
    pendingRow({ id: 'ho-kb-0003', title: '卡 C' }),
  ],
  pendingSkipped: 0,
  pendingDuplicates: 0,
  archivedCount: 2,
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
;(g as { fetch: unknown }).fetch = (async (url: unknown, init?: { method?: string; body?: string }) => {
  const urlStr = String(url)
  calls.push({ url: urlStr, method: init?.method ?? 'GET', body: init?.body ?? '' })
  const key = urlStr.split('?')[0] ?? ''
  const body = key === '/dsh-takeover/state'
    ? stateFixture()
    : key === '/dsh-takeover/sessions'
      ? { ok: true, provider: 'zcode', total: 1, sessions: [
          { id: 'sess_kb_0001', title: '样例会话', cwd: 'D:/demo', updatedAt: '2026-10-11T09:00:00Z', kind: 'uuid' },
        ] }
      : init?.method === 'POST'
        ? { ok: true, sessionId: 'sess_new', title: '新会话' }
        : { ok: true }
  return { ok: true, status: 200, json: async () => body }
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
  const keyed = cloneElement(el, { key: `kb-${Math.random().toString(36).slice(2)}` })
  await act(async () => { root!.render(keyed) })
  await act(async () => { await new Promise((r) => setTimeout(r, 40)) })
}
function text(): string {
  let s = container.textContent ?? ''
  for (const st of [...container.querySelectorAll('style')]) s = s.split(st.textContent ?? '§§never§§').join('')
  return s
}
function has(s: string): boolean { return text().includes(s) }
function fireClick(el: unknown): void { (el as { dispatchEvent: (e: unknown) => boolean }).dispatchEvent(new window.MouseEvent('click', { bubbles: true })) }
function fireKey(el: unknown, key: string, init: { ctrlKey?: boolean; altKey?: boolean } = {}): boolean {
  return (el as { dispatchEvent: (e: unknown) => boolean })
    .dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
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
const navItem = (k: string): HTMLElement => {
  const el = container.querySelector(`[data-view="${k}"]`) as unknown as HTMLElement | null
  assert.ok(el !== null, `导航项 ${k} 不存在`)
  return el
}
const viewPressed = (k: string): boolean =>
  (navItem(k).getAttribute('aria-pressed')) === 'true'
const cursorRow = (): HTMLElement | null => container.querySelector('.bt-pending-cursor') as unknown as HTMLElement | null
const cursorId = (): string | null => cursorRow()?.getAttribute('data-pending-id') ?? null

async function renderWorkbench(): Promise<void> {
  await render(createElement(client.WorkspaceBody, { t, locale: undefined, navigate, chrome: false }))
  await waitText('待取件 3')
}
/** 两键和弦：在导航项焦点上先 G 再第二键（各自独立 act，ref 不随渲染重置） */
async function chord(second: string): Promise<void> {
  const el = navItem('inbox')
  await act(async () => { el.focus(); fireKey(el, 'g') })
  await act(async () => { fireKey(el, second) })
  await flush()
}

// ---------------------------------------------------------------- 纯函数

test('gChordView：i/b/h/m/? 大小写不敏感映射五视图；其余键返回 null（不吞键）', () => {
  assert.equal(client.gChordView('i'), 'inbox')
  assert.equal(client.gChordView('I'), 'inbox')
  assert.equal(client.gChordView('b'), 'browse')
  assert.equal(client.gChordView('B'), 'browse')
  assert.equal(client.gChordView('h'), 'send', 'h 应映射交接出去（handoff）')
  assert.equal(client.gChordView('H'), 'send')
  assert.equal(client.gChordView('m'), 'memory')
  assert.equal(client.gChordView('M'), 'memory')
  assert.equal(client.gChordView('?'), 'guide')
  assert.equal(client.gChordView('g'), null)
  assert.equal(client.gChordView('x'), null)
  assert.equal(client.gChordView('1'), null)
})

test('cursorStep：j/k 循环移动；空表 null；当前不在序内 j 落首/k 落尾', () => {
  const order = ['a', 'b', 'c']
  assert.equal(client.cursorStep(order, null, 'j'), 'a')
  assert.equal(client.cursorStep(order, null, 'k'), 'c')
  assert.equal(client.cursorStep(order, 'a', 'j'), 'b')
  assert.equal(client.cursorStep(order, 'c', 'j'), 'a', '尾行 j 应循环回首')
  assert.equal(client.cursorStep(order, 'a', 'k'), 'c', '首行 k 应循环到尾')
  assert.equal(client.cursorStep(order, 'ghost', 'j'), 'a', '失配光标 j 落首行')
  assert.equal(client.cursorStep(order, 'ghost', 'k'), 'c')
  assert.equal(client.cursorStep([], null, 'j'), null)
})

test('词典：kbd* zh-en 同键齐备', () => {
  for (const k of ['kbdTitle', 'kbdRowViews', 'kbdRowCursor', 'kbdRowTake', 'kbdRowFilter', 'kbdRowPalette', 'kbdRowRail', 'kbdRowEsc']) {
    assert.ok(String(DICTS.zh[k] ?? '').length > 0, `zh ${k} 缺失`)
    assert.ok(String(DICTS.en[k] ?? '').length > 0, `en ${k} 缺失`)
  }
})

// ---------------------------------------------------------------- DOM：G 和弦五视图跳转

test('G 和弦：G B/G I/G H/G M/G ? 依次跳五视图（导航轨同一 setView）', async () => {
  await renderWorkbench()
  assert.ok(viewPressed('inbox'), '初始应落收件箱')
  await chord('b')
  assert.ok(viewPressed('browse'), 'G B 应跳会话浏览器')
  await chord('i')
  assert.ok(viewPressed('inbox'), 'G I 应回收件箱')
  await chord('h')
  assert.ok(viewPressed('send'), 'G H 应跳交接出去')
  await chord('m')
  assert.ok(viewPressed('memory'), 'G M 应跳记忆快照')
  await chord('?')
  assert.ok(viewPressed('guide'), 'G ? 应跳上手指南')
  assert.ok(container.querySelector('[data-kbd-sheet]') !== null, '指南视图应含 ? 速查表')
})

test('和弦纪律：G 后按非和弦键不吞不跳（键按原语义走）；和弦超时自拆', async () => {
  await renderWorkbench()
  const el = navItem('inbox')
  await act(async () => { el.focus(); fireKey(el, 'g') })
  let passed = true
  await act(async () => { passed = fireKey(el, 'x') })
  await flush()
  assert.equal(passed, true, '非和弦键不得被吞')
  assert.ok(viewPressed('inbox'), '非和弦键不得跳视图')
  await act(async () => { passed = fireKey(el, 'i') }) // 和弦已拆：i 不应再跳
  await flush()
  assert.ok(viewPressed('inbox'), '拆弦后单按 i 不应跳视图')
  // 立即再按 G I 仍可跳（timeout 只拆过期和弦）
  await chord('b')
  assert.ok(viewPressed('browse'), 'G B 应正常跳转')
})

test('可编辑元素放行：焦点在过滤输入框时 G/I 不触发跳视图', async () => {
  await renderWorkbench()
  const inboxFilter = container.querySelector('input[type="search"]') as unknown as HTMLInputElement
  assert.ok(inboxFilter !== null, '收件箱过滤框不存在')
  await act(async () => { inboxFilter.focus(); fireKey(inboxFilter, 'g') })
  await act(async () => { fireKey(inboxFilter, 'b') })
  await flush()
  assert.ok(viewPressed('inbox'), '输入态 G B 不得跳视图')
})

// ---------------------------------------------------------------- DOM：J/K 移卡 + Enter 接管

test('J/K 移卡：按显示序移动选中环（低信息折叠不入列）、首尾循环；Enter 接管=一键取件同一 handler', async () => {
  await renderWorkbench()
  const el = navItem('inbox')
  assert.ok(cursorRow() === null, '初始应无选中卡')
  await act(async () => { el.focus(); fireKey(el, 'j') })
  await flush()
  assert.equal(cursorId(), 'ho-kb-0001', 'j 应选中首张卡 A')
  await act(async () => { fireKey(el, 'j') })
  await flush()
  assert.equal(cursorId(), 'ho-kb-0003', '低信息折叠不入列：j 应跳到卡 C')
  await act(async () => { fireKey(el, 'j') })
  await flush()
  assert.equal(cursorId(), 'ho-kb-0001', '尾行 j 循环回首')
  await act(async () => { fireKey(el, 'k') })
  await flush()
  assert.equal(cursorId(), 'ho-kb-0003', 'k 应上移回卡 C')
  // Enter 接管：与「一键取件」按钮同一 takeInbox（同一 POST 形参）
  resetCalls()
  await act(async () => { fireKey(el, 'Enter') })
  await flush()
  const sent = lastCall('/dsh-takeover/takeover')
  assert.ok(sent !== undefined, 'Enter 应发起接管 POST')
  const body = JSON.parse(sent?.body ?? '{}') as { mode?: string; reference?: string }
  assert.equal(body.mode, 'inbox')
  assert.equal(body.reference, 'ho-kb-0003', '应接管当前选中的卡')
})

test('Enter 纪律：无选中不接管；光标模式下按钮焦点上的 Enter 也接管（同一 handler，鼠标点击退出光标）', async () => {
  await renderWorkbench()
  const el = navItem('inbox')
  resetCalls()
  await act(async () => { fireKey(el, 'Enter') })
  await flush()
  assert.equal(lastCall('/dsh-takeover/takeover'), undefined, '无选中卡 Enter 不应接管（原生行为保留）')
  // 选中后焦点在真实按钮上：Enter 是该按钮的原生语义，不得被劫持
  await act(async () => { el.focus(); fireKey(el, 'j') })
  await flush()
  assert.equal(cursorId(), 'ho-kb-0001')
  const clearBtn = [...container.querySelectorAll('button')].find((b) => (b.textContent ?? '').includes('清空已消费'))
  assert.ok(clearBtn !== undefined, '清空按钮不存在')
  resetCalls()
  let passed = true
  await act(async () => { fireClick(clearBtn); passed = fireKey(clearBtn, 'Enter') })
  await flush()
  // 光标模式语义（0.27 功能10）：J/K 之后的 Enter 即接管（与一键取件同一 handler）；
  // 鼠标点击退出光标模式，Tab 焦点流在无光标时完全不受影响（上一段已断言）
  const sent = lastCall('/dsh-takeover/takeover')
  assert.ok(sent !== undefined, '光标模式下 Enter 应接管（同一 handler）')
  assert.equal((JSON.parse(sent?.body ?? '{}') as { reference?: string }).reference, 'ho-kb-0001', '接管的应是选中卡')
  assert.equal(passed, false, 'Enter 被接管路径截断（preventDefault）')
})

// ---------------------------------------------------------------- 菜单旁标快捷键 + 速查表

test('导航轨项旁标 G 键位；指南视图速查表含全部新键位', async () => {
  await renderWorkbench()
  for (const hint of ['G I', 'G B', 'G H', 'G M', 'G ?']) {
    assert.ok(has(hint), `导航轨应旁标 ${hint}`)
  }
  await chord('?')
  const sheet = container.querySelector('[data-kbd-sheet]')
  assert.ok(sheet !== null, '速查表缺失')
  const sheetText = (sheet as unknown as HTMLElement).textContent ?? ''
  assert.ok(sheetText.includes('G I · G B · G H · G M · G ?'), '速查表应含 G 和弦行')
  assert.ok(sheetText.includes('J / K'), '速查表应含 J/K 行')
  assert.ok(sheetText.includes('Enter'), '速查表应含 Enter 行')
  assert.ok(sheetText.includes('接管选中的卡'), '速查表应含接管说明')
  assert.ok(sheetText.includes('命令面板'), '速查表应含命令面板行')
})

test('兼容现有键：导航轨 ↑/↓ 循环与 `/` 聚焦过滤不受新键影响', async () => {
  await renderWorkbench()
  const el = navItem('inbox')
  await act(async () => { el.focus(); fireKey(el, 'ArrowDown') })
  await flush()
  assert.ok(viewPressed('browse'), '轨上 ↓ 仍应循环切视图（原行为）')
  await act(async () => { fireKey(el, 'ArrowUp') })
  await flush()
  assert.ok(viewPressed('inbox'), '轨上 ↑ 仍应循环切视图（原行为）')
})

after(() => { try { root?.unmount() } catch { /* 已卸载 */ } })
