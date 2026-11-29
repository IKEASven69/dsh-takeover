// 0.3-S1 团队桥/跨设备端点接线回归：team-bridge / cross-device 纯函数 × v3 只读端点
// **真实台账**（v3-store team.jsonl / devices.jsonl）× 面板/设置卡呈现面（TeamDeviceBlock）。
// 钉死的不变量：
// - v3/team 从真实台账出 attention/merged/drafts（workerStateToCardDraft 逐需人 worker
//   翻译成六段卡草稿；非法状态 draftSkipped 如实计数不编草稿）；台账空 = 诚实空态注记；
// - v3/devices 从 pending 卡 × devices.jsonl 已落状态出四分组真实视图；
// - 面板块懒加载两端点、两路独立失败互不遮蔽（fail-open）、台账空态诚实；
// - **纯只读**：块内零 <button>（不造编排内核、不做推送网关、无任何接管/签收写侧动作）；
// - zh/en 词典键集对齐（locales 既有规范测试覆盖，本文件另钉 zh 文案含中文）。
// 全程临时 HANDOFF_HOME + 假 fetch，不碰真实宿主、不写外部 harness 会话存储。
import './ui-dom-setup.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { EventEmitter } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cloneElement, createElement, type ReactElement } from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { generateId, writeCard, type Card } from '@agent-handoff/core'

import { registerTakeoverRoutes } from '../src/server.ts'
import { appendTeamState, appendDeviceState } from '../src/v3-store.ts'
import { TeamDeviceBlock } from '../src/client.ts'
import { DICTS, interpolate } from '../src/locales.ts'
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'

const t = ((key: string, params?: Record<string, unknown>) =>
  interpolate(DICTS.zh[String(key)] ?? String(key), params)) as unknown as Translate

function tmpHome(label: string): string {
  return mkdtempSync(join(tmpdir(), `dsh-td-${label}-`))
}

// ---------------------------------------------------------------- 路由测试架（recovery-card.spec 同款形态）

function routeHandler(): (req: IncomingMessage, res: ServerResponse) => void {
  let handler: ((req: IncomingMessage, res: ServerResponse) => void) | undefined
  const host = {
    effect: (fn: () => void): void => fn(),
    webServer: { register: (reg: { handler: typeof handler }): void => { handler = reg.handler } },
  }
  const ctx = { inject: (_deps: string[], cb: (h: typeof host) => void): void => cb(host) }
  registerTakeoverRoutes(ctx as never)
  if (handler === undefined) throw new Error('路由未注册')
  return handler
}

async function call(
  handler: ReturnType<typeof routeHandler>,
  url: string,
): Promise<{ status: number; body: string }> {
  return await new Promise((resolve) => {
    const req = Object.assign(new EventEmitter(), {
      method: 'GET',
      url,
      headers: { host: 'localhost:3080' },
      socket: { remoteAddress: '127.0.0.1' },
    })
    let settle: ((r: { status: number; body: string }) => void) | undefined
    const res = {
      statusCode: 0,
      writeHead(code: number): unknown { this.statusCode = code; return this },
      end(b?: string): void { if (settle !== undefined) settle({ status: this.statusCode, body: b ?? '' }) },
    }
    settle = (r) => resolve(r)
    handler(req as unknown as IncomingMessage, res as unknown as ServerResponse)
    req.emit('end')
  })
}

/** 真 pending 卡（writeCard 进 pending/）——v3/devices 的状态源之一 */
function writePendingCard(home: string): string {
  const card: Card = {
    handoff: 1,
    id: generateId(),
    from: { agent: 'claude', session: 'sess-td', title: '跨设备签收测试卡' },
    to: 'any',
    project: '',
    cwd: tmpdir(),
    pushed_at: '2026-11-28T00:00:00.000Z',
    git: { branch: '', changed: [] },
    tasks: [],
    sections: { goal: 'g', files: 'f', done: 'd', remaining: 'r', stopped: 's', warnings: 'w' },
    extras: {},
  }
  writeCard(card, home)
  return card.id
}

// =========================================================================== ① v3/team：真实台账 → 真实视图 + 卡草稿

test('v3/team：真实台账 Attention worker → attention/merged/drafts（workerStateToCardDraft 六段卡草稿随响应）', async () => {
  const home = tmpHome('team-real')
  const prev = process.env.HANDOFF_HOME
  process.env.HANDOFF_HOME = home
  try {
    const a = appendTeamState({
      teamId: 'team-a', workerId: 'worker-9', role: 'fixer', status: 'Attention',
      question: '登录模块两种修法选哪种？', refs: ['src/login.ts'], updatedAt: '2026-11-28T01:00:00Z',
    }, home)
    assert.equal(a.ok, true, a.ok ? '' : a.error)
    appendTeamState({ teamId: 'team-a', workerId: 'worker-ok', role: 'builder', status: 'ready', updatedAt: '2026-11-28T01:01:00Z' }, home)
    const handler = routeHandler()
    const body = JSON.parse((await call(handler, '/dsh-takeover/v3/team')).body) as Record<string, unknown>
    assert.equal(body['ok'], true)
    const attention = body['attention'] as Record<string, unknown>
    assert.equal(attention['needed'], true)
    assert.equal(attention['actionableCount'], 1, 'ready 折叠为计数，不进需人明细')
    const merged = body['merged'] as { teams: Array<{ teamId: string; readyCount: number; actionable: Array<{ workerId: string; status: string; question?: string }> }> }
    assert.equal(merged.teams.length, 1)
    assert.equal(merged.teams[0]?.teamId, 'team-a')
    assert.equal(merged.teams[0]?.readyCount, 1, 'ready worker 只折叠计数')
    assert.equal(merged.teams[0]?.actionable[0]?.workerId, 'worker-9')
    assert.equal(merged.teams[0]?.actionable[0]?.question, '登录模块两种修法选哪种？')
    // 0.3-S1 卡草稿：需人 worker 逐条翻译（「团队状态 → 人接管卡」的产品面随端点带出）
    const drafts = body['drafts'] as Array<{ ok: boolean; draft: { team: { teamId: string; workerId: string; status: string; needsHuman: boolean }; sections: { goal: string } } }>
    assert.ok(Array.isArray(drafts) && drafts.length === 1, '需人 worker 应有一条卡草稿')
    assert.equal(drafts[0]?.ok, true)
    assert.equal(drafts[0]?.draft.team.needsHuman, true)
    assert.equal(drafts[0]?.draft.team.workerId, 'worker-9')
    assert.match(drafts[0]?.draft.sections.goal ?? '', /worker-9/)
    assert.match(drafts[0]?.draft.sections.goal ?? '', /登录模块两种修法选哪种/)
  } finally {
    if (prev === undefined) delete process.env.HANDOFF_HOME
    else process.env.HANDOFF_HOME = prev
    rmSync(home, { recursive: true, force: true })
  }
})

test('v3/team：空台账 = 诚实空态注记（无 drafts）；坏行 skip 计数不编草稿；闭集外状态在落账口即拒', async () => {
  const home = tmpHome('team-empty')
  const prev = process.env.HANDOFF_HOME
  process.env.HANDOFF_HOME = home
  try {
    const handler = routeHandler()
    const empty = JSON.parse((await call(handler, '/dsh-takeover/v3/team')).body) as Record<string, unknown>
    assert.equal(empty['ok'], true)
    assert.match(String(empty['note']), /台账为空/)
    assert.equal('drafts' in empty, false, '无需人项 → 无草稿字段')
    // 闭集外状态（大小写敏感）在落账口即拒——台账里根本进不来（store 不做半吊子落账）
    const badAppend = appendTeamState({ teamId: 'team-b', workerId: 'w-bad', role: 'r', status: 'running', updatedAt: '2026-11-28T02:00:00Z' }, home)
    assert.equal(badAppend.ok, false, 'store 落账口拒绝闭集外状态')
    const afterBad = JSON.parse((await call(handler, '/dsh-takeover/v3/team')).body) as { merged: { teams: unknown[] }; skipped: number }
    assert.equal(afterBad.merged.teams.length, 0)
    // 台账里的坏行（外写垃圾行）：load 层跳过并如实计数（fail-open 不遮蔽整面、不编草稿）
    const { appendFileSync } = await import('node:fs')
    mkdirSync(join(home, 'v3'), { recursive: true })
    appendFileSync(join(home, 'v3', 'team.jsonl'), 'not-a-json-line\n', 'utf-8')
    const bad = JSON.parse((await call(handler, '/dsh-takeover/v3/team')).body) as { skipped: number; drafts?: unknown }
    assert.equal(bad.skipped, 1, '坏行如实计数')
    assert.equal('drafts' in bad, false)
  } finally {
    if (prev === undefined) delete process.env.HANDOFF_HOME
    else process.env.HANDOFF_HOME = prev
    rmSync(home, { recursive: true, force: true })
  }
})

// =========================================================================== ② v3/devices：pending 卡 × devices.jsonl 真实已落状态

test('v3/devices：pending 卡 delivered 缺省 + devices.jsonl 已落 taken 状态覆盖（真实台账优先）', async () => {
  const home = tmpHome('dev-real')
  const prev = process.env.HANDOFF_HOME
  process.env.HANDOFF_HOME = home
  try {
    mkdirSync(join(home, 'pending'), { recursive: true })
    writePendingCard(home)
    const takenId = writePendingCard(home)
    const d = appendDeviceState({ id: takenId, title: '跨设备签收测试卡', source: 'claude', state: 'taken', updatedAt: 1_700_000_000_000, takenBy: 'phone-1' }, home)
    assert.equal(d.ok, true, d.ok ? '' : d.error)
    const handler = routeHandler()
    const body = JSON.parse((await call(handler, '/dsh-takeover/v3/devices')).body) as {
      ok: boolean
      device: { id: string }
      groups: { needsMe: Array<{ id: string; state: string }>; mine: Array<{ id: string; state: string; takenBy?: string }>; archived: unknown[]; stale: unknown[] }
      otherDevices: number
    }
    assert.equal(body.ok, true)
    assert.equal(body.device?.id, 'local', '缺省设备视角 local（面板不做设备授权/推送）')
    const needsMeIds = body.groups.needsMe.map((x) => x.id)
    assert.ok(needsMeIds.length >= 1, '未落状态卡 → delivered → needsMe')
    assert.ok(body.groups.needsMe.every((x) => x.state === 'delivered'))
    // devices.jsonl 已落 taken 且归属他设备（phone-1 ≠ local）→ 不进四组，otherDevices 计数不隐藏
    assert.equal(body.groups.mine.length, 0)
    assert.equal(body.otherDevices, 1, '他设备持有的卡单独计数（不隐藏不冒领）')
    assert.ok(!needsMeIds.includes(takenId), '已被他设备接管的卡不进 needsMe')
  } finally {
    if (prev === undefined) delete process.env.HANDOFF_HOME
    else process.env.HANDOFF_HOME = prev
    rmSync(home, { recursive: true, force: true })
  }
})

// =========================================================================== ③ 面板块 TeamDeviceBlock：懒加载两端点 + 只读 + 独立失败

const stubPlan: Record<string, { status?: number; body?: unknown }> = {}
const calls: Array<{ url: string; method: string }> = []
const g = globalThis as unknown as Record<string, unknown>
;(g as { fetch: unknown }).fetch = (async (url: unknown, init?: { method?: string }) => {
  const urlStr = String(url)
  calls.push({ url: urlStr, method: init?.method ?? 'GET' })
  const plan = stubPlan[urlStr.split('?')[0] ?? '']
  const status = plan?.status ?? 200
  const body = plan?.body ?? { ok: true }
  return { ok: status < 400, status, json: async () => body }
}) as unknown as typeof fetch

let root: Root | null = null
const doc = (g.document as typeof document)
const container = doc.createElement('div')
doc.body.appendChild(container)
let renderSeq = 0
async function render(el: ReactElement): Promise<void> {
  if (root === null) root = createRoot(container as never)
  const keyed = cloneElement(el, { key: `td-${++renderSeq}` })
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
async function flush(ms = 30): Promise<void> { await act(async () => { await new Promise((r) => setTimeout(r, ms)) }) }
async function clickHead(match: string): Promise<void> {
  const head = [...container.querySelectorAll('[role="button"]')].find((b) => (b.textContent ?? '').includes(match))
  assert.ok(head, `块头不存在: ${match}`)
  await act(async () => { fireClick(head) })
  await flush()
}

test('面板块：懒加载 v3/team + v3/devices 真实数据——worker 状态卡与设备签收四分组如实呈现；块内零 button（纯只读）', async () => {
  stubPlan['/dsh-takeover/v3/team'] = {
    body: {
      ok: true,
      attention: { needed: true, actionableCount: 1, readyCount: 1, urgent: { teamId: 'team-a', workerId: 'worker-9', role: 'fixer', status: 'Attention' } },
      merged: { teams: [{ teamId: 'team-a', readyCount: 1, actionable: [{ teamId: 'team-a', workerId: 'worker-9', role: 'fixer', status: 'Attention', question: '两种修法选哪种？', updatedAt: '2026-11-28T01:00:00Z' }] }] },
      drafts: [{ ok: true, draft: { team: { teamId: 'team-a', workerId: 'worker-9', status: 'Attention', needsHuman: true }, sections: { goal: '人接管目标：接手团队「team-a」worker「worker-9」' } } }],
      skipped: 0,
    },
  }
  stubPlan['/dsh-takeover/v3/devices'] = {
    body: {
      ok: true,
      device: { id: 'local', kind: 'other' },
      groups: {
        needsMe: [{ id: 'ho-x-ab12', title: '跨设备测试卡', source: 'claude', updatedAt: 1_700_000_000_000, state: 'delivered' }],
        mine: [{ id: 'ho-y-cd34', title: '已接的卡', source: 'codex', updatedAt: 1_700_000_100_000, state: 'taken' }],
        archived: [{ id: 'ho-z-ef56', title: '旧卡', source: 'claude', updatedAt: 1_690_000_000_000, state: 'archived' }],
        stale: [],
      },
      total: 3,
      skipped: 0,
      otherDevices: 2,
    },
  }
  calls.length = 0
  await render(createElement(TeamDeviceBlock, { t, lang: 'zh' }))
  assert.equal(calls.length, 0, '懒加载：未展开零请求（30s 主轮询不背这笔账）')
  await clickHead('团队与设备')
  assert.ok(calls.some((c) => c.url.includes('/v3/team')), '展开即拉 v3/team')
  assert.ok(calls.some((c) => c.url.includes('/v3/devices')), '展开即拉 v3/devices')
  // 团队 worker 状态卡（真实台账字段：状态闭集徽标 + worker/角色 + worker 自述问题）
  assert.ok(has('worker-9（fixer）'), 'worker 行如实呈现')
  assert.ok(has('Attention'), '状态闭集原样（不翻译不美化）')
  assert.ok(has('两种修法选哪种？'), 'worker 自述问题如实呈现')
  assert.ok(has('最需人'), '最紧急项置顶')
  assert.ok(has('就绪 1'), 'ready 折叠为计数')
  // 设备签收状态（四分组 + 他设备计数不隐藏）
  assert.ok(has('需要我接 1 张'))
  assert.ok(has('跨设备测试卡'))
  assert.ok(has('delivered'), '状态闭集原样')
  assert.ok(has('我已接 1 张'))
  assert.ok(has('已归档 1'))
  assert.ok(has('他设备持有 2 张（不隐藏）'))
  // 纯只读：块内零 <button>（无接管/签收写侧动作；块头是 div[role=button] 的折叠开关，不算按钮）
  const block = container.querySelector('[data-bt-team-device="1"]')
  assert.ok(block !== null, '块应挂载')
  assert.equal(block!.querySelectorAll('button').length, 0, '块内零 button——只读硬钉（不造编排内核）')
  await render(createElement('span', null, 'unmount'))
})

test('面板块：一端不可得不遮蔽另一端（fail-open）；空台账诚实空态；徽标按需人计数出', async () => {
  stubPlan['/dsh-takeover/v3/team'] = { body: { ok: false, error: '台账读取失败：权限不足', capability: 'needsHumanAttention' } }
  stubPlan['/dsh-takeover/v3/devices'] = {
    body: { ok: true, note: '', device: { id: 'local' }, groups: { needsMe: [], mine: [], archived: [], stale: [] }, total: 0, skipped: 0, otherDevices: 0 },
  }
  await render(createElement(TeamDeviceBlock, { t, lang: 'zh' }))
  await clickHead('团队与设备')
  assert.ok(has('团队状态不可得：台账读取失败'), '团队端点失败如实呈现（不吞）')
  assert.ok(has('设备签收面为空（如实空态）'), '设备端正常时照常呈现——一端失败不遮蔽另一端')
  assert.equal(container.querySelector('[data-bt-team-device="1"]')!.querySelectorAll('button').length, 0)
  // 空台账注记路径（ok:true + note）→ 诚实空态 + 数据来源指引
  stubPlan['/dsh-takeover/v3/team'] = { body: { ok: true, attention: { needed: false, actionableCount: 0, readyCount: 0 }, merged: { teams: [] }, skipped: 0, note: '团队 worker 状态台账为空（如实空态，不编造告警）' } }
  stubPlan['/dsh-takeover/v3/devices'] = { status: 500, body: { ok: false, error: 'boom' } }
  await render(createElement(TeamDeviceBlock, { t, lang: 'zh' }))
  await clickHead('团队与设备')
  assert.ok(has('台账为空'), '空台账注记如实转述')
  assert.ok(has('v3/team.jsonl'), '数据来源指引如实告知去哪落账')
  assert.ok(has('设备签收面不可得：boom'), '设备端点 500 → ok:false → 如实失败（不装空态）')
  await render(createElement('span', null, 'unmount'))
})

test('面板块：需人徽标只在 actionableCount>0 时出；坏形态端点响应防御不抛', async () => {
  stubPlan['/dsh-takeover/v3/team'] = { body: { ok: true, attention: { needed: false, actionableCount: 0, readyCount: 2 }, merged: { teams: [] }, skipped: 0 } }
  stubPlan['/dsh-takeover/v3/devices'] = { body: { ok: true, device: { id: 'local' }, groups: {}, total: 0, skipped: 0, otherDevices: 0 } }
  await render(createElement(TeamDeviceBlock, { t, lang: 'zh' }))
  await clickHead('团队与设备')
  assert.ok(has('当前无需人接管的 worker'), '无需人 → 诚实零需求（不伪造紧急感）')
  assert.ok(has('需要我接 0 张') === false, '空分组不渲染零计数行')
  // 完全坏形态（字段缺失/非对象）→ 防御规整，不抛、按空呈现
  stubPlan['/dsh-takeover/v3/team'] = { body: 'not-an-object' }
  stubPlan['/dsh-takeover/v3/devices'] = { body: null }
  await render(createElement(TeamDeviceBlock, { t, lang: 'zh' }))
  await clickHead('团队与设备')
  assert.doesNotThrow(() => text())
  await render(createElement('span', null, 'unmount'))
})
