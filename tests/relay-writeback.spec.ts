import test from 'node:test'
import assert from 'node:assert/strict'
import { planWriteback, executeWriteback, SPAWN_CLI_WHITELIST } from '../src/relay-writeback.ts'

const META = (target = 'claude') => ({
  schema: 'handoff.relay.v1',
  from: { harness: 'dsh', sessionId: 's-1', machine: 'm1' },
  to: { target },
  reason: 'quota',
  rescue: false,
  targetHint: '~/.handoff/pending/ho-a-1-2x3x.md',
  at: '2026-11-29T00:00:00.000Z',
  writeback: 'W3',
})

test('白名单只有 claude/codex', () => {
  assert.deepEqual([...SPAWN_CLI_WHITELIST], ['claude', 'codex'])
})

test('planWriteback：W3+cliAvailable+白名单 → auto=true, cli+args, dryRun', () => {
  const p = planWriteback(META('claude'), 'zh', { cliAvailable: true, cwd: 'D:/proj' })
  assert.equal(p.ok, true)
  if (!p.ok) return
  assert.equal(p.tier, 'W3')
  assert.equal(p.auto, true)
  assert.equal(p.cli, 'claude')
  assert.deepEqual(p.args?.length, 1)
  assert.equal(p.dryRun, true)
  assert.equal(p.safety.noSessionWrite, true)
  assert.equal(p.safety.noShell, true)
  assert.equal(p.cwdHint, 'D:/proj')
})

test('planWriteback：cliAvailable=false → 降级 W2, auto=false', () => {
  const p = planWriteback(META('claude'), 'zh', { cliAvailable: false })
  assert.equal(p.ok, true)
  if (!p.ok) return
  assert.equal(p.auto, false)
  assert.notEqual(p.tier, 'W3')
  assert.equal(p.cli, undefined)
})

test('planWriteback：非白名单目标 → 不 auto（W2/W4 文案）', () => {
  const p = planWriteback(META('pi'), 'zh', { cliAvailable: true })
  assert.equal(p.ok, true)
  if (!p.ok) return
  assert.equal(p.auto, false)
  assert.equal(p.cli, undefined)
})

test('planWriteback：cwd 穿越/控制字符被拒（cwdHint 缺席）', () => {
  for (const bad of ['D:/a/../b', 'a\u0000b', 'x'.repeat(600)]) {
    const p = planWriteback(META('codex'), 'zh', { cliAvailable: true, cwd: bad })
    assert.equal(p.ok, true)
    if (!p.ok) continue
    assert.equal(p.cwdHint, undefined)
  }
})

test('planWriteback：非法 meta → ok:false fail-open', () => {
  assert.equal(planWriteback(null).ok, false)
  assert.equal(planWriteback({}).ok, false)
})

test('planWriteback：zh/en 文案不同，都不含"已写回"承诺', () => {
  const zh = planWriteback(META('claude'), 'zh', { cliAvailable: true })
  const en = planWriteback(META('claude'), 'en', { cliAvailable: true })
  assert.equal(zh.ok, true); assert.equal(en.ok, true)
  if (!zh.ok || !en.ok) return
  assert.notEqual(zh.text, en.text)
  assert.ok(!zh.text.includes('已写回'))
  assert.ok(!en.text.includes('written'))
})

test('executeWriteback：默认（无 confirmed/allowSpawn）→ executed:false, reason', async () => {
  const plan = planWriteback(META('claude'), 'zh', { cliAvailable: true })
  if (!plan.ok) return
  let called = false
  const r = await executeWriteback(plan, { spawn: async () => { called = true; return { exitCode: 0 } } })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.executed, false)
  assert.equal(called, false)
  assert.ok(['not-confirmed', 'not-allowed'].includes(String((r as { reason?: string }).reason)))
})

test('executeWriteback：confirmed 但 allowSpawn=false → 不执行', async () => {
  const plan = planWriteback(META('claude'), 'zh', { cliAvailable: true })
  if (!plan.ok) return
  let called = false
  const r = await executeWriteback(plan, { confirmed: true, spawn: async () => { called = true; return { exitCode: 0 } } })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.executed, false)
  assert.equal(called, false)
})

test('executeWriteback：W2 计划（auto=false）即使 confirmed+allowSpawn 也 not-w3', async () => {
  const plan = planWriteback(META('claude'), 'zh', { cliAvailable: false })
  if (!plan.ok) return
  const r = await executeWriteback(plan, { confirmed: true, allowSpawn: true, spawn: async () => ({ exitCode: 0 }) })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.executed, false)
  assert.equal((r as { reason?: string }).reason, 'not-w3')
})

test('executeWriteback：显式批准后 spawn，返回 exitCode 与 cli', async () => {
  const plan = planWriteback(META('codex'), 'zh', { cliAvailable: true })
  if (!plan.ok) return
  let gotArgs: string[] = []
  const r = await executeWriteback(plan, {
    confirmed: true, allowSpawn: true,
    spawn: async (_cli, args) => { gotArgs = args; return { exitCode: 0 } },
  })
  assert.equal(r.ok, true)
  if (!r.ok) return
  assert.equal(r.executed, true)
  assert.equal((r as { cli?: string }).cli, 'codex')
  assert.equal(gotArgs.length, 1)
})

test('executeWriteback：spawn 失败 → ok:false + fallbackW2 文案', async () => {
  const plan = planWriteback(META('claude'), 'zh', { cliAvailable: true })
  if (!plan.ok) return
  const r = await executeWriteback(plan, {
    confirmed: true, allowSpawn: true,
    spawn: async () => { throw new Error('spawn ENOENT') },
  })
  assert.equal(r.ok, false)
  if (r.ok) return
  assert.ok(String(r.fallbackW2 ?? '').length > 0)
})

test('executeWriteback：恶意 plan → ok:false 不抛', async () => {
  const r = await executeWriteback({ ok: false, error: 'x' })
  assert.equal(r.ok, false)
})
