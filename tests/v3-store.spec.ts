/**
 * 0.3 持久化层 + 深接线回归（HANDOFF_HOME/v3/ 三类 JSONL + 5 处 host 接线）。
 * 全部走临时 home（显式 dir 或 HANDOFF_HOME 环境变量），不碰真实用户目录、
 * 不写外部 harness 会话存储。覆盖：
 * - v3-store 路径口径 / 原子写 / 目录自动建 / 坏行跳过 / fail-open / 尺寸闸；
 * - receipts/team/devices 三类台账 round-trip 与纯函数（detectStalls / needsHumanAttention /
 *   renderDeviceInbox）的真实消费；
 * - tools：pushHandoff 的 extras.handoffCardV1、inboxLoad 的 0.3 审计回执（与 0.26 并存）、
 *   handoff_inbox 三个只读 v3-* action；
 * - server：GET /dsh-takeover/v3/{stalls,team,devices} 读真实台账，不再「数据源缺席」。
 */
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseCardLenient } from '@agent-handoff/core'
import {
  V3_DIR_NAME, V3_FILE_MAX_BYTES, v3Dir, receiptsPath, teamPath, devicesPath,
  appendReceipt, loadReceipts,
  appendTeamState, loadTeamStates,
  appendDeviceState, loadDeviceStates,
} from '../src/v3-store.ts'
import { makeReceipt, detectStalls } from '../src/receipt-bus.ts'
import { needsHumanAttention, mergeTeamStates } from '../src/team-bridge.ts'
import { renderDeviceInbox } from '../src/cross-device.ts'
import { inboxLoad, pushHandoff, registerInboxTool } from '../src/tools.ts'
import { registerTakeoverRoutes } from '../src/server.ts'

function tmpHome(label: string): string {
  return mkdtempSync(join(tmpdir(), `v3-${label}-`))
}

function cleanup(home: string): void {
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}

/** 显式 HANDOFF_HOME 环境变量（server / 工具读默认 dir 时走这里），退出必还原 */
function withHome<T>(home: string, fn: () => T): T {
  const prev = process.env['HANDOFF_HOME']
  process.env['HANDOFF_HOME'] = home
  try { return fn() } finally {
    if (prev === undefined) delete process.env['HANDOFF_HOME']
    else process.env['HANDOFF_HOME'] = prev
  }
}

async function withHomeAsync<T>(home: string, fn: () => Promise<T>): Promise<T> {
  const prev = process.env['HANDOFF_HOME']
  process.env['HANDOFF_HOME'] = home
  try { return await fn() } finally {
    if (prev === undefined) delete process.env['HANDOFF_HOME']
    else process.env['HANDOFF_HOME'] = prev
  }
}

function oneReceipt(id: string, cardId: string, over: Record<string, unknown> = {}) {
  const out = makeReceipt({
    cardId, who: 'alice', machine: 'host-a', reader: 'opencode', action: 'take',
    delivered: true, confirmed: true,
    ...over,
  }, { clock: () => new Date('2026-11-24T10:00:00.000Z'), idgen: () => id })
  if (!out.ok) assert.fail(out.error)
  return out.receipt
}

const TEAM_A = {
  teamId: 'team-A', workerId: 'worker-1', role: 'reviewer', status: 'blocked' as const,
  question: '等审批', refs: ['src/a.ts'], updatedAt: '2026-11-24T09:00:00.000Z',
}

// --------------------------------------------------------------------------- 路径与 fail-open

describe('v3-store · 路径口径与 fail-open', () => {
  test('v3Dir / 三类路径全部走 dir 参数（HANDOFF_HOME 同口径），不硬编码', () => {
    const home = tmpHome('paths')
    try {
      assert.equal(v3Dir(home), join(home, V3_DIR_NAME))
      assert.equal(receiptsPath(home), join(home, 'v3', 'receipts.jsonl'))
      assert.equal(teamPath(home), join(home, 'v3', 'team.jsonl'))
      assert.equal(devicesPath(home), join(home, 'v3', 'devices.jsonl'))
    } finally { cleanup(home) }
  })

  test('无 dir 时读 HANDOFF_HOME 环境变量（与 resolveHome / pendingDir 同口径）', () => {
    const home = tmpHome('envhome')
    try {
      withHome(home, () => {
        assert.equal(v3Dir(), join(home, 'v3'))
        assert.equal(receiptsPath(), join(home, 'v3', 'receipts.jsonl'))
      })
    } finally { cleanup(home) }
  })

  test('非字符串 / 空白 dir 视同未设，不把相对路径写进 cwd', () => {
    const home = tmpHome('baddir')
    try {
      withHome(home, () => {
        assert.equal(v3Dir('  '), join(home, 'v3'))
        assert.equal(v3Dir(null as unknown as string), join(home, 'v3'))
      })
    } finally { cleanup(home) }
  })

  test('台账文件不存在：load* 一律 ok:true + 空清单（不是 error，不编造）', () => {
    const home = tmpHome('missing')
    try {
      assert.deepEqual(pick(loadReceipts(home)), { ok: true, length: 0, skipped: 0 })
      assert.deepEqual(pick(loadTeamStates(home)), { ok: true, length: 0, skipped: 0 })
      assert.deepEqual(pick(loadDeviceStates(home)), { ok: true, length: 0, skipped: 0 })
      assert.equal(existsSync(v3Dir(home)), false, '只读不存在目录不产生副作用')
    } finally { cleanup(home) }
  })

  test('目录不存在自动建 + 原子写不留 .tmp 残件', () => {
    const home = tmpHome('atomic')
    try {
      const r = appendReceipt(oneReceipt('r-1', 'card-1'), home)
      assert.equal(r.ok, true)
      assert.equal(existsSync(receiptsPath(home)), true)
      const tmp = readdirSync(v3Dir(home)).filter((f) => f.includes('.tmp'))
      assert.deepEqual(tmp, [], 'tmp+rename 后无临时件')
      const lines = readFileSync(receiptsPath(home), 'utf-8').trim().split(/\r?\n/)
      assert.equal(lines.length, 1)
      assert.equal((JSON.parse(lines[0]!) as { id: string }).id, 'r-1', '整行是合法 JSON 回执')
    } finally { cleanup(home) }
  })

  test('尺寸闸：超 8MB 台账读取 fail-open 返回 ok:false，不抛', () => {
    const home = tmpHome('oversize')
    try {
      const file = receiptsPath(home)
      mkdirSync(v3Dir(home), { recursive: true })
      writeFileSync(file, 'x'.repeat(V3_FILE_MAX_BYTES + 1))
      const r = loadReceipts(home)
      assert.equal(r.ok, false)
      if (!r.ok) assert.match(r.error, /超过尺寸上限/)
    } finally { cleanup(home) }
  })
})

function pick(r: { ok: true; skipped: number; path: string } & { receipts?: unknown[]; states?: unknown[]; cards?: unknown[]; claims?: unknown[] } | { ok: false; error: string }): { ok: boolean; length: number; skipped: number } {
  if (!r.ok) return { ok: false, length: 0, skipped: 0 }
  const list = 'receipts' in r ? r.receipts : 'states' in r ? r.states : 'cards' in r ? r.cards : []
  return { ok: true, length: list?.length ?? 0, skipped: r.skipped }
}

// --------------------------------------------------------------------------- receipts

describe('v3-store · receipts.jsonl', () => {
  test('appendReceipt/loadReceipts round-trip：顺序保留 + 规范化字段保真', () => {
    const home = tmpHome('receipts-rt')
    try {
      assert.equal(appendReceipt(oneReceipt('r-2', 'card-A'), home).ok, true)
      assert.equal(appendReceipt(oneReceipt('r-1', 'card-B', { action: 'reply', delivered: true, confirmed: false }), home).ok, true)
      const loaded = loadReceipts(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.receipts.length, 2)
      assert.deepEqual(loaded.receipts.map((r) => r.id), ['r-2', 'r-1'])
      assert.equal(loaded.receipts[1]?.action, 'reply')
      assert.equal(loaded.receipts[1]?.confirmed, false)
      assert.equal(loaded.skipped, 0)
    } finally { cleanup(home) }
  })

  test('坏行跳过计数：坏 JSON / 形态非法 / 空行都不破坏整张台账', () => {
    const home = tmpHome('receipts-bad')
    try {
      const file = receiptsPath(home)
      mkdirSync(v3Dir(home), { recursive: true })
      writeFileSync(file, `${JSON.stringify(oneReceipt('ok-1', 'card-A'))}\n{坏 JSON}\n${JSON.stringify({ id: 'no-card' })}\n\n`)
      const loaded = loadReceipts(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.receipts.length, 1)
      assert.equal(loaded.receipts[0]?.id, 'ok-1')
      assert.equal(loaded.skipped, 2)
    } finally { cleanup(home) }
  })

  test('appendReceipt 非法输入 fail-open：ok:false + 不落盘', () => {
    const home = tmpHome('receipts-invalid')
    try {
      const bad = appendReceipt({ cardId: '' }, home)
      assert.equal(bad.ok, false)
      const loaded = loadReceipts(home)
      assert.equal(loaded.ok, true)
      if (loaded.ok) assert.equal(loaded.receipts.length, 0)
      assert.equal(existsSync(v3Dir(home)), false)
    } finally { cleanup(home) }
  })

  test('真实消费：loadReceipts → detectStalls 报出 duplicate_delivery（不编造）', () => {
    const home = tmpHome('receipts-stall')
    try {
      assert.equal(appendReceipt(oneReceipt('r-a', 'card-dup'), home).ok, true)
      assert.equal(appendReceipt(oneReceipt('r-b', 'card-dup'), home).ok, true)
      const loaded = loadReceipts(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      const stalled = detectStalls([], loaded.receipts)
      assert.equal(stalled.ok, true)
      if (!stalled.ok) return
      assert.deepEqual(stalled.warnings.map((w) => w.code), ['duplicate_delivery'])
      assert.equal(stalled.warnings[0]?.count, 2)
    } finally { cleanup(home) }
  })
})

// --------------------------------------------------------------------------- team

describe('v3-store · team.jsonl', () => {
  test('appendTeamState/loadTeamStates round-trip + needsHumanAttention 真判定', () => {
    const home = tmpHome('team-rt')
    try {
      assert.equal(appendTeamState(TEAM_A, home).ok, true)
      assert.equal(appendTeamState({ ...TEAM_A, workerId: 'worker-2', status: 'ready' }, home).ok, true)
      const loaded = loadTeamStates(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.states.length, 2)
      const attention = needsHumanAttention(loaded.states)
      assert.equal(attention.ok, true)
      if (attention.ok) {
        assert.equal(attention.needed, true)
        assert.equal(attention.actionableCount, 1)
        assert.equal(attention.urgent?.workerId, 'worker-1')
      }
      const merged = mergeTeamStates(loaded.states)
      assert.equal(merged.ok, true)
      if (merged.ok) assert.equal(merged.teams[0]?.readyCount, 1)
    } finally { cleanup(home) }
  })

  test('team 非法状态（闭集外 / 缺字段）整条拒收，不写半吊子行', () => {
    const home = tmpHome('team-invalid')
    try {
      assert.equal(appendTeamState({ ...TEAM_A, status: 'UNKNOWN' }, home).ok, false)
      assert.equal(appendTeamState({ ...TEAM_A, workerId: '' }, home).ok, false)
      assert.equal(existsSync(v3Dir(home)), false)
    } finally { cleanup(home) }
  })

  test('team 坏行跳过计数 + question/refs 消毒（无换行注入）', () => {
    const home = tmpHome('team-bad')
    try {
      mkdirSync(v3Dir(home), { recursive: true })
      writeFileSync(teamPath(home), `${JSON.stringify(TEAM_A)}\n{bad}\n`)
      const loaded = loadTeamStates(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.states.length, 1)
      assert.equal(loaded.skipped, 1)
      assert.equal(loaded.states[0]?.question, '等审批')
    } finally { cleanup(home) }
  })
})

// --------------------------------------------------------------------------- devices

describe('v3-store · devices.jsonl', () => {
  test('card + claim round-trip；taken 状态覆盖 renderDeviceInbox 分组', () => {
    const home = tmpHome('devices-rt')
    try {
      assert.equal(appendDeviceState({
        id: 'ho-a-xxxx', title: '卡 A', source: 'dsh', state: 'taken',
        updatedAt: 1763971200000, takenBy: 'phone-1',
      }, home).ok, true)
      assert.equal(appendDeviceState({ cardId: 'ho-a-xxxx', deviceId: 'phone-1', at: 1763971200000 }, home).ok, true)
      const loaded = loadDeviceStates(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.cards.length, 1)
      assert.equal(loaded.claims.length, 1)
      assert.equal(loaded.cards[0]?.state, 'taken')
      assert.equal(loaded.cards[0]?.takenBy, 'phone-1')
      const mine = renderDeviceInbox([{ ...loaded.cards[0]!, title: '卡 A', source: 'dsh' }], 'phone-1')
      assert.equal(mine.ok, true)
      if (mine.ok) assert.equal(mine.groups.mine.length, 1)
    } finally { cleanup(home) }
  })

  test('裸形态自动判别（card / claim），无需调用方手写 kind', () => {
    const home = tmpHome('devices-bare')
    try {
      assert.equal(appendDeviceState({ id: 'ho-b-xxxx', title: 'B', source: 'dsh', state: 'delivered', updatedAt: 1 }, home).ok, true)
      assert.equal(appendDeviceState({ cardId: 'ho-b-xxxx', deviceId: 'desk-1', at: 2 }, home).ok, true)
      const loaded = loadDeviceStates(home)
      assert.equal(loaded.ok, true)
      if (loaded.ok) {
        assert.equal(loaded.cards.length, 1)
        assert.equal(loaded.claims.length, 1)
        assert.equal(loaded.claims[0]?.deviceId, 'desk-1')
      }
    } finally { cleanup(home) }
  })

  test('devices 非法记录 / 坏行 fail-open + 跳过计数', () => {
    const home = tmpHome('devices-bad')
    try {
      assert.equal(appendDeviceState({ id: 'x', state: 'nonsense' }, home).ok, false)
      mkdirSync(v3Dir(home), { recursive: true })
      writeFileSync(devicesPath(home), `{bad}\n${JSON.stringify({ kind: 'card', id: 'ok-1', state: 'delivered', updatedAt: 0 })}\n`)
      const loaded = loadDeviceStates(home)
      assert.equal(loaded.ok, true)
      if (loaded.ok) {
        assert.equal(loaded.cards.length, 1)
        assert.equal(loaded.skipped, 1)
      }
    } finally { cleanup(home) }
  })
})

// --------------------------------------------------------------------------- tools 接线

const NON_GIT = 'D:/nonexistent-xyz-v3'
const sections = {
  goal: '给 0.3 持久化层补端到端接线',
  files: '- src/v3-store.ts',
  done: '三类台账落盘完成（HISTORY_REPORTED）',
  remaining: '还差：跑全量回归',
  stopped: '停在测试前夜。最安全的第一步：先跑 npm test',
  warnings: '无在途风险',
}

describe('wiring · tools.ts', () => {
  test('pushHandoff：extras.handoffCardV1 随卡持久化（v1 JSON，id/sections 与卡一致）', () => {
    const home = tmpHome('push-v1')
    try {
      const r = pushHandoff(null, { ...sections, cwd: NON_GIT }, { dir: home })
      assert.equal(r.ok, true, r.ok ? '' : r.error)
      if (!r.ok) return
      const md = readFileSync(join(home, 'pending', `${r.id}.md`), 'utf-8')
      const card = parseCardLenient(md, { filename: `${r.id}.md` })
      const raw = card.extras['handoffCardV1']
      assert.equal(typeof raw, 'string', 'handoffCardV1 只加字段、随卡落盘')
      const v1 = JSON.parse(raw as string) as {
        version: string; id: string; source: { harness: string }
        sections: { goal: string; files: string }
      }
      assert.equal(v1.version, '1.0')
      assert.equal(v1.id, r.id)
      assert.equal(v1.source.harness, 'dsh')
      assert.equal(v1.sections.goal, sections.goal)
      assert.match(v1.sections.files, /v3-store\.ts/)
      // 协议语义零变化：handoff:1 与既有 axis 仍在
      assert.equal((card as unknown as { handoff?: number }).handoff, 1)
      assert.equal(card.extras['axis'], 'session')
    } finally { cleanup(home) }
  })

  test('inboxLoad：0.3 审计回执落 receipts.jsonl 且 receiptNote 与 0.26 并存', () => {
    const home = tmpHome('load-audit')
    try {
      const pushed = pushHandoff(null, { ...sections, cwd: NON_GIT }, { dir: home })
      assert.equal(pushed.ok, true)
      if (!pushed.ok) return
      const load = inboxLoad(pushed.id, { dir: home })
      assert.equal(load.ok, true, load.ok ? '' : load.error)
      if (!load.ok) return
      assert.match(load.receiptNote ?? '', /延续回执已落卡|延续回执生成失败|延续回执生成异常/, '0.26 延续回执附注仍在')
      assert.match(load.receiptNote ?? '', /0\.3 审计回执已落账/, '0.3 审计回执附注并存')
      const receipts = loadReceipts(home)
      assert.equal(receipts.ok, true)
      if (!receipts.ok) return
      assert.equal(receipts.receipts.length, 1)
      const r = receipts.receipts[0]!
      assert.equal(r.cardId, pushed.id)
      assert.equal(r.action, 'take')
      assert.equal(r.delivered, true)
      assert.equal(r.confirmed, true)
      assert.equal(r.reader, 'handoff_inbox')
      assert.notEqual(r.who, 'unknown')
    } finally { cleanup(home) }
  })

  test('handoff_inbox 三个 v3-* 只读 action：规范返回 + 台账空态不编造', async () => {
    const home = tmpHome('tool-actions')
    try {
      await withHomeAsync(home, async () => {
        const registered: Array<{ name: string; def: { execute: (a: { action?: string }) => Promise<unknown> } }> = []
        registerInboxTool({ tools: { register: (d: { name: string }) => registered.push({ name: d.name, def: d as never }) } } as unknown as Context)
        const def = registered[0]?.def
        assert.ok(def)
        if (!def) return
        const receipts = await def.execute({ action: 'v3-receipts' }) as { ok: boolean; action: string; warnings: unknown[] }
        assert.deepEqual(pick(receipts as never), { ok: true, length: 0, skipped: 0 })
        assert.equal(receipts.action, 'v3-receipts')
        const team = await def.execute({ action: 'v3-team' }) as { ok: boolean; action: string }
        assert.equal(team.ok, true)
        assert.equal(team.action, 'v3-team')
        const devices = await def.execute({ action: 'v3-devices' }) as { ok: boolean; action: string }
        assert.equal(devices.ok, true)
        assert.equal(devices.action, 'v3-devices')
      })
    } finally { cleanup(home) }
  })
})

// --------------------------------------------------------------------------- server 端点

/** 与 takeover-route.spec 同款路由捕获器：不启真实 HTTP 服务 */
function routeHandler(): (req: IncomingMessage, res: ServerResponse) => void {
  let handler: ((req: IncomingMessage, res: ServerResponse) => void) | undefined
  const host = {
    effect: (fn: () => void): void => fn(),
    webServer: { register: (reg: { handler: typeof handler }): void => { handler = reg.handler } },
  }
  const ctx = { inject: (_deps: string[], cb: (h: typeof host) => void): void => cb(host) }
  registerTakeoverRoutes(ctx as unknown as Context)
  if (handler === undefined) throw new Error('路由未注册')
  return handler
}

async function callRoute(handler: ReturnType<typeof routeHandler>, url: string): Promise<{ status: number; body: unknown }> {
  const { EventEmitter } = await import('node:events')
  return await new Promise((resolve) => {
    const req = Object.assign(new EventEmitter(), {
      method: 'GET',
      url,
      headers: { host: 'localhost:3080', origin: 'http://localhost:3080' },
      socket: { remoteAddress: '127.0.0.1' },
    })
    const res = {
      statusCode: 0,
      writeHead(code: number): unknown { this.statusCode = code; return this },
      end(b?: string): void { resolve({ status: this.statusCode, body: JSON.parse(b ?? '{}') as unknown }) },
    }
    handler(req as unknown as IncomingMessage, res as unknown as ServerResponse)
    req.emit('end')
  })
}

describe('wiring · server.ts GET /v3/*', () => {
  test('GET /v3/team 无台账：ok:true + 空列表 + 如实空态说明（不是 error）', async () => {
    const home = tmpHome('server-team-empty')
    try {
      await withHomeAsync(home, async () => {
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/team')
        assert.equal(r.status, 200)
        const body = r.body as { ok: boolean; attention: { needed: boolean }; merged: { teams: unknown[] }; note?: string }
        assert.equal(body.ok, true)
        assert.equal(body.attention.needed, false)
        assert.deepEqual(body.merged.teams, [])
        assert.match(body.note ?? '', /台账为空/)
      })
    } finally { cleanup(home) }
  })

  test('GET /v3/team 有台账：needsHumanAttention + mergeTeamStates 真实视图', async () => {
    const home = tmpHome('server-team-real')
    try {
      await withHomeAsync(home, async () => {
        assert.equal(appendTeamState(TEAM_A, home).ok, true)
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/team')
        const body = r.body as { ok: boolean; attention: { needed: boolean; actionableCount: number }; merged: { teams: Array<{ teamId: string }> } }
        assert.equal(body.ok, true)
        assert.equal(body.attention.needed, true)
        assert.equal(body.attention.actionableCount, 1)
        assert.equal(body.merged.teams[0]?.teamId, 'team-A')
      })
    } finally { cleanup(home) }
  })

  test('GET /v3/stalls：读真实 receipts 台账，返回 duplicate_delivery 告警', async () => {
    const home = tmpHome('server-stalls')
    try {
      await withHomeAsync(home, async () => {
        assert.equal(appendReceipt(oneReceipt('s-a', 'card-dup'), home).ok, true)
        assert.equal(appendReceipt(oneReceipt('s-b', 'card-dup'), home).ok, true)
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/stalls')
        assert.equal(r.status, 200)
        const body = r.body as { ok: boolean; warnings: Array<{ code: string; cardId: string }>; receipts: number }
        assert.equal(body.ok, true)
        assert.equal(body.receipts, 2)
        assert.deepEqual(body.warnings.map((w) => w.code), ['duplicate_delivery'])
        assert.equal(body.warnings[0]?.cardId, 'card-dup')
      })
    } finally { cleanup(home) }
  })

  test('GET /v3/devices：pending 映射叠加设备台账的 taken 状态', async () => {
    const home = tmpHome('server-devices')
    try {
      await withHomeAsync(home, async () => {
        const pushed = pushHandoff(null, {
          ...sections, cwd: 'D:/nonexistent-xyz-v3',
        }, { dir: home })
        assert.equal(pushed.ok, true)
        if (!pushed.ok) return
        assert.equal(appendDeviceState({
          id: pushed.id, title: '卡 A', source: 'dsh', state: 'taken',
          updatedAt: 1763971200000, takenBy: 'phone-1',
        }, home).ok, true)
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/devices?device=phone-1')
        assert.equal(r.status, 200)
        const body = r.body as { ok: boolean; groups: { mine: Array<{ id: string }> } }
        assert.equal(body.ok, true)
        assert.deepEqual(body.groups.mine.map((i) => i.id), [pushed.id])
      })
    } finally { cleanup(home) }
  })
})
