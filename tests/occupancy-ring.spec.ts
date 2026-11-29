// 0.27 支柱③功能11「常驻占用环」：ComposerChip 旁 28px 占用环，不开壳可见 70/85%
// 黄/红（阈值与 contexthealth.ts 的 WARN/CRITICAL_RATIO 同源），点环展开工作台并落
// contextHealth.action 处置动作（与预警条按钮同一 openPreview 入口）；无座位/老宿主
// （state 缺 contextHealth）降级不渲染；数据复用 contextHealthOf + GET /state?sessionId=；
// 颜色只走 --tk-* token。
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
  id: 'ho-orb-0001', agent: 'dsh', title: '卡 A', project: 'demo',
  pushedAt: '2026-10-11T10:00:00+08:00', preview: '目标：占用环', lowInfo: false,
  ...over,
})
const baseState = (): TakeoverState => ({
  home: 'C:/Users/demo/.handoff',
  pending: [pendingRow()],
  pendingSkipped: 0,
  pendingDuplicates: 0,
  archivedCount: 2,
  coverage: { statements: 12, marked: 10, unmarked: 2 },
  envelopeChars: 7426,
  providers: [provider('zcode', { sessions: 3 })],
})
const stateWith = (health: unknown): TakeoverState =>
  ({ ...baseState(), contextHealth: health }) as unknown as TakeoverState

// ---------------------------------------------------------------- fetch 桩

const { testWindow } = await import('./ui-dom-setup.ts')
const doc = testWindow.document
const g = globalThis as unknown as Record<string, unknown>

type Call = { url: string; method: string; body: string }
const calls: Call[] = []
let stateOnce: TakeoverState = stateWith({ level: 'warn', ratio: 0.76, basis: '探测依据', triggers: [], action: 'deposit' })
let failFetch = false
const stubPlan: Record<string, Stub> = {}
type Stub = { status?: number; body?: unknown }
;(g as { fetch: unknown }).fetch = (async (url: unknown, init?: { method?: string; body?: string }) => {
  const urlStr = String(url)
  calls.push({ url: urlStr, method: init?.method ?? 'GET', body: init?.body ?? '' })
  if (failFetch) return { ok: false, status: 500, json: async () => ({ error: '探测不可达' }) }
  const key = urlStr.split('?')[0] ?? ''
  const plan = stubPlan[key]
  const body = plan?.body
    ?? (key === '/dsh-takeover/state'
      ? stateOnce
      : key === '/dsh-takeover/lifeboat'
        ? { ok: true, preview: { sections: { goal: '演示目标：占用环点开的处置动作' } } }
        : init?.method === 'POST'
          ? { ok: true, sessionId: 'sess_new', title: '新会话' }
          : { ok: true })
  return { ok: (plan?.status ?? 200) < 400, status: plan?.status ?? 200, json: async () => body }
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
  const keyed = cloneElement(el, { key: `orb-${Math.random().toString(36).slice(2)}` })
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
async function flush(ms = 40): Promise<void> { await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }
async function waitText(s: string, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    if (has(s)) return
    if (Date.now() > deadline) return
    await flush(50)
  }
}
const navigate = (sessionId: string): boolean => sessionId.length > 0

async function renderChip(sessionId?: string): Promise<void> {
  await render(createElement(client.ComposerChip, { t, locale: undefined, navigate, sessionId }))
  await flush() // 环数据经首轮 /state 拉取后落位
}
const ring = (): HTMLElement | null => container.querySelector('.tk-orb') as unknown as HTMLElement | null
const tone = (): string | null => ring()?.getAttribute('data-ring-tone') ?? null
const previewMask = (): unknown => container.querySelector('[data-bt-preview-mask]')
const chipBtn = (): HTMLElement => {
  const el = container.querySelector('.bt-chip') as unknown as HTMLElement | null
  assert.ok(el !== null, 'chip 按钮不存在')
  return el
}

// ---------------------------------------------------------------- 纯函数

test('ringToneOf：70/85% 闭集——≥0.85 红、≥0.7 黄、其余中性（与 contexthealth.ts 阈值同源）', () => {
  assert.equal(client.ringToneOf(0.69), 'idle')
  assert.equal(client.ringToneOf(0.70), 'warn', '恰 70% 应黄')
  assert.equal(client.ringToneOf(0.84), 'warn')
  assert.equal(client.ringToneOf(0.85), 'critical', '恰 85% 应红')
  assert.equal(client.ringToneOf(1), 'critical')
  assert.equal(client.ringToneOf(0), 'idle')
})

test('ringArcPct：夹回 [0,1]——负值/超 1/非有限数不外溢', () => {
  assert.equal(client.ringArcPct(0.5), 0.5)
  assert.equal(client.ringArcPct(-0.5), 0)
  assert.equal(client.ringArcPct(1.5), 1)
  assert.equal(client.ringArcPct(Number.NaN), 0)
})

test('词典：orbTitle zh/en 同键齐备', () => {
  assert.ok(String(DICTS.zh['orbTitle'] ?? '').includes('{n}'), 'zh orbTitle 缺失或无 {n}')
  assert.ok(String(DICTS.en['orbTitle'] ?? '').includes('{n}'), 'en orbTitle 缺失或无 {n}')
})

// ---------------------------------------------------------------- DOM：三档颜色 + 降级不渲染

test('有座位：环常驻并随 /state?sessionId= 的 contextHealth 变色——warn 黄', async () => {
  stateOnce = stateWith({ level: 'warn', ratio: 0.76, basis: '探测依据', triggers: [], action: 'deposit' })
  resetCalls()
  await renderChip('sess-orb-9')
  assert.ok(ring() !== null, 'warn 应渲染占用环（不开壳可见）')
  assert.equal(tone(), 'warn', '≥70% 应黄')
  assert.ok((ring()?.getAttribute('title') ?? '').includes('76'), '悬浮提示应带占用百分比')
  assert.ok(lastCall('/dsh-takeover/state?sessionId=sess-orb-9') !== undefined, '应按座位轮询 GET /state?sessionId=')
})

test('critical 红 / idle 中性照常渲染；色值全部经 --tk-* token（无裸色 stroke）', async () => {
  stateOnce = stateWith({ level: 'critical', ratio: 0.9, basis: '探测依据', triggers: [], action: 'lifeboat' })
  await renderChip('sess-orb-9')
  assert.equal(tone(), 'critical', '≥85% 应红')
  const arc = ring()?.querySelector('svg circle[style*="stroke-dasharray"]') as unknown as { getAttribute: (n: string) => string | null; style: { stroke?: string } } | null
  assert.ok(arc !== null, '进度弧缺失')
  assert.equal(arc.style.stroke, 'var(--tk-err)', 'critical 描边应走 --tk-err token')
  stateOnce = stateWith({ level: 'ok', ratio: 0.5, basis: '', triggers: [], action: null })
  await renderChip('sess-orb-9')
  assert.equal(tone(), 'idle', '<70% 应中性（仍渲染）')
  const idleArc = ring()?.querySelector('svg circle[style*="stroke-dasharray"]') as unknown as { style: { stroke?: string } } | null
  assert.equal(idleArc?.style.stroke, 'var(--tk-dim)', '中性描边应走 --tk-dim token')
})

test('降级不渲染：老宿主（state 缺 contextHealth）/ 探测失败 / level unknown / 无座位 → 无环', async () => {
  stateOnce = baseState() // 老宿主：无 contextHealth 字段
  await renderChip('sess-orb-9')
  assert.ok(ring() === null, '老宿主（无探测数据）不渲染环')
  // level unknown：两源不可得，不编占用
  stateOnce = stateWith({ level: 'unknown', basis: '两源不可得', triggers: [], action: null })
  await renderChip('sess-orb-9')
  assert.ok(ring() === null, 'level unknown 不渲染环')
  // 探测失败（fail-open）：环消失不塌 chip
  stateOnce = stateWith({ level: 'warn', ratio: 0.76, basis: 'x', triggers: [], action: 'deposit' })
  failFetch = true
  await renderChip('sess-orb-9')
  assert.ok(ring() === null, '探测失败不渲染环')
  assert.ok(chipBtn() !== null, '探测失败不塌 chip')
  failFetch = false
  // 无座位：组件不挂载（不发 /state 轮询）
  resetCalls()
  await renderChip()
  assert.ok(ring() === null, '无座位不渲染环')
  assert.equal(lastCall('/dsh-takeover/state?sessionId='), undefined, '无座位不应轮询')
})

// ---------------------------------------------------------------- 点环：开壳 + 落处置动作

test('点环（warn）：展开工作台并落寄存处置动作（预览-确认模态，零落盘）', async () => {
  stateOnce = stateWith({ level: 'warn', ratio: 0.76, basis: '探测依据', triggers: [], action: 'deposit' })
  await renderChip('sess-orb-9')
  resetCalls()
  await act(async () => { fireClick(ring()) })
  await waitText('接力工作台')
  assert.ok(has('接力工作台'), '点环应展开工作台')
  assert.ok(previewMask() !== null, '点环应落处置动作（预览-确认模态在场）')
  assert.ok(lastCall('/dsh-takeover/lifeboat') !== undefined, '处置预览应经 lifeboat 端点（与预警条同一入口）')
  const sent = lastCall('/dsh-takeover/lifeboat')
  assert.equal((JSON.parse(sent?.body ?? '{}') as { preview?: boolean }).preview, true, '预览零落盘（preview:true）')
  // 预览取消零变化
  await act(async () => { fireClick(previewMask()) })
  await flush()
  assert.ok(previewMask() === null, '取消应关预览（状态零变化）')
})

test('点环（critical）：落救生艇处置动作', async () => {
  stateOnce = stateWith({ level: 'critical', ratio: 0.9, basis: '探测依据', triggers: [], action: 'lifeboat' })
  await renderChip('sess-orb-9')
  await act(async () => { fireClick(ring()) })
  await waitText('接力工作台')
  assert.ok(previewMask() !== null, 'critical 点环应落救生艇预览')
  // 关壳后普通 chip 开壳不应再带处置动作（armAction 清理）
  await act(async () => { fireClick(previewMask()) })
  await flush()
  const close = container.querySelector('.tk-close') as unknown as HTMLElement | null
  assert.ok(close !== null, '关闭钮缺失')
  await act(async () => { fireClick(close) })
  await flush()
  await act(async () => { fireClick(chipBtn()) })
  await flush()
  assert.ok(has('接力工作台'), '普通开壳应展开工作台')
  assert.ok(previewMask() === null, '普通开壳不应带处置动作')
})

after(() => { try { root?.unmount() } catch { /* 已卸载 */ } })
