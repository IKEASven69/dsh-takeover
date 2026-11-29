// 0.3-P0a 两条续接路径 + 0.3-P0b push 全链路撤销 定向回归：
// ① clear-continue 原地清空续接——confirm 两步强制（首调零副作用）/ 先落卡（回退锚点）
//    / fail-closed（会话状态读不出即拒 / 用户 stop 优先）/ 寄存闸拒收整体中止 / 台账留痕；
// ② continue-new 新会话注入——pending-only 闸 / 控制器缺席 channel 态 / create+rename+prompt
//    投递链 / relay 溯源落盘 / 孤儿会话不隐瞒；
// ③ undo（push 撤销）——两步确认（首调回将删清单零删除）/ 确认后 <id>.* 全家删除
//    / 已取件归档拒绝 / 幂等命中 / 台账 undo 行；
// ④ push 留痕——真实寄存成功后 v3/undo.jsonl 出现 kind='push' 行（fail-open 不影响寄存）；
// ⑤ 渲染面——renderInbox / renderPush 新动作分支；
// ⑥ 台账形态——normalize 拒非法行 / 坏行跳过计数 / 缺文件=空态。
// T8 红线断言：全程只写本插件自己的夹具目录（HANDOFF_HOME=临时目录），零外部会话存储写入；
// clear-continue/continue-new 对宿主只经控制器 RPC（测试用假控制器记录调用，不写任何会话存储）。
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  appendUndoRecord,
  buildClearContinuePayload,
  clearContinueConfirmText,
  inboxClearContinue,
  inboxContinueNew,
  loadUndoRecords,
  pendingResidueOf,
  pushHandoff,
  renderInbox,
  renderPush,
  UNDO_KINDS,
  undoLedgerPath,
  undoPushHandoff,
  type InboxContinueDeps,
  type PushUndoDeps,
} from '../src/tools.ts'
import { v3Dir } from '../src/v3-store.ts'
import type { SessionControllerLike } from '../src/reply.ts'

// --------------------------------------------------------------------------- 夹具

const AT = '2026-11-28T10:00:00.000Z'
const CLOCK = (): Date => new Date(AT)
let idSeq = 0
const IDGEN = (): string => `req-${++idSeq}`

function tmpHome(): string {
  const dir = mkdtempSync(join(tmpdir(), 'continue-undo-'))
  mkdirSync(join(dir, 'pending'), { recursive: true })
  mkdirSync(join(dir, 'archived'), { recursive: true })
  return dir
}

/** 落一张合法卡（reply.spec 同款 frontmatter 形态） */
function cardMarkdown(id: string): string {
  return [
    '---',
    'handoff: 1',
    `id: ${id}`,
    'from:',
    '  agent: dsh',
    '  session: sess-src-1',
    '  title: 续接测试卡',
    'to: any',
    'project: demo',
    'cwd: /corpus/proj0',
    'pushed_at: 2026-01-01T00:00:00+08:00',
    'git:',
    '  branch: main',
    '  dirty: []',
    'tasks: []',
    '---',
    '',
    '## 目标',
    '',
    '验证续接语义。',
    '',
    '## 停在哪',
    '',
    'stopped: 测试中。',
    '',
  ].join('\n')
}

function writeCard(home: string, base: 'pending' | 'archived', id: string): void {
  writeFileSync(join(home, base, `${id}.md`), cardMarkdown(id), 'utf-8')
}

/** 存活的假会话（assessReplyGate 显式存活标记 + 可被 probe 读出的事件流） */
function liveSession(): unknown {
  return { status: 'running', events: [{ type: 'user', data: { text: '干活' } }] }
}

/** 停止的假会话（用户 stop 优先闸） */
function stoppedSession(): unknown {
  return { stopped: true, events: [{ type: 'user', data: { text: '干活' } }] }
}

/** 状态读不出的假会话（无标记 + 事件流不可读 → unreadable） */
function unreadableSession(): unknown {
  return { status: 'weird-unknown', events: 'not-an-array' }
}

/** push 替身（clear-continue 先落卡注入；记录调用） */
function fakePush(overrides?: Partial<{ ok: false; code: string; error: string }>): {
  push: (session: unknown, args: unknown) => { ok: boolean; id: string; path: string; code?: string; error?: string }
  calls: Array<{ session: unknown; args: unknown }>
} {
  const calls: Array<{ session: unknown; args: unknown }> = []
  const push = (session: unknown, args: unknown): { ok: boolean; id: string; path: string; code?: string; error?: string } => {
    calls.push({ session, args })
    if (overrides?.ok === false) return { ok: false, id: '', path: '', code: overrides.code, error: overrides.error ?? '闸拒收' }
    return { ok: true, id: 'ho-safety-s001', path: '/fixture/pending/ho-safety-s001.md' }
  }
  return { push: push as never, calls }
}

/** 假控制器（记录 create/rename/prompt 调用，可注入失败） */
function fakeController(opts?: { createReturns?: unknown; promptRejects?: boolean }): {
  controller: SessionControllerLike
  calls: { create: number; rename: Array<{ sessionId: string; title: string }>; prompt: Array<{ sessionId: string; text: string }> }
} {
  const calls = { create: 0, rename: [] as Array<{ sessionId: string; title: string }>, prompt: [] as Array<{ sessionId: string; text: string }> }
  const controller: SessionControllerLike = {
    create: async () => {
      calls.create++
      return opts?.createReturns !== undefined ? (opts.createReturns as { sessionId: string }) : { sessionId: `sess-new-${calls.create}` }
    },
    rename: async (req) => {
      calls.rename.push({ sessionId: req.sessionId, title: req.title })
      return {}
    },
    prompt: async (req) => {
      if (opts?.promptRejects === true) throw new Error('prompt rejected by host')
      calls.prompt.push({ sessionId: req.sessionId, text: req.content[0]?.text ?? '' })
      return { accepted: true }
    },
  }
  return { controller, calls }
}

// --------------------------------------------------------------------------- ① clear-continue

describe('clear-continue（原地清空续接）', () => {
  test('id 闸：缺失/非法/卡不在场 → gate 三态规范失败', () => {
    const home = tmpHome()
    try {
      const deps: InboxContinueDeps = { dir: home, session: liveSession() }
      const missing = inboxClearContinue({}, deps)
      assert.equal(missing.ok, false)
      if (!missing.ok) {
        assert.equal(missing.code, 'ID_MISSING')
        assert.equal(missing.kind, 'gate')
      }
      const bad = inboxClearContinue({ id: '../escape' }, deps)
      assert.equal(bad.ok, false)
      if (!bad.ok) assert.equal(bad.code, 'ID_INVALID')
      const absent = inboxClearContinue({ id: 'ho-none-0001' }, deps)
      assert.equal(absent.ok, false)
      if (!absent.ok) assert.equal(absent.code, 'CARD_NOT_FOUND')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('fail-closed：当前会话缺席/状态读不出 → 保守拒绝（REPLY_STATUS_UNREADABLE）', () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-cont-0001')
      const absent = inboxClearContinue({ id: 'ho-cont-0001' }, { dir: home, session: undefined })
      assert.equal(absent.ok, false)
      if (!absent.ok) assert.equal(absent.code, 'REPLY_STATUS_UNREADABLE')
      const unreadable = inboxClearContinue({ id: 'ho-cont-0001' }, { dir: home, session: unreadableSession() })
      assert.equal(unreadable.ok, false)
      if (!unreadable.ok) {
        assert.equal(unreadable.code, 'REPLY_STATUS_UNREADABLE')
        // 确认文案不在场：状态读不出连确认步骤都不给（保守拒绝）
        assert.equal(unreadable.confirmText, undefined)
      }
      // 台账零写入：拒绝路径零副作用
      const ledger = loadUndoRecords(home)
      assert.ok(ledger.ok && ledger.records.length === 0)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('用户 stop 优先：stopped 会话缺 confirm → REPLY_STOPPED；confirm:true 才放行（override 留痕）', () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-cont-0002')
      const refused = inboxClearContinue({ id: 'ho-cont-0002' }, { dir: home, session: stoppedSession() })
      assert.equal(refused.ok, false)
      if (!refused.ok) assert.equal(refused.code, 'REPLY_STOPPED')
      // 显式 confirm 打断（与 reply 同款让位语义）：本次 confirm 同时满足两步确认，直接执行；
      // gate 留痕 stopped + override=true（用户 stop 被显式确认覆盖的证据链）
      const { push } = fakePush()
      const override = inboxClearContinue(
        { id: 'ho-cont-0002', confirm: true },
        { dir: home, session: stoppedSession(), push: push as never },
      )
      assert.equal(override.ok, true)
      if (override.ok) {
        assert.equal(override.gate?.kind, 'stopped')
        assert.equal(override.gate?.override, true)
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('两步确认：缺 confirm 只回确认文案（明示不可逆风险），push 零调用零副作用', () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-cont-0003')
      const { push, calls } = fakePush()
      const r = inboxClearContinue({ id: 'ho-cont-0003' }, { dir: home, session: liveSession(), push: push as never })
      assert.equal(r.ok, false)
      if (!r.ok) {
        assert.equal(r.code, 'CONFIRM_REQUIRED')
        assert.ok(typeof r.confirmText === 'string')
        assert.ok(r.confirmText.includes('不可逆'))
        assert.ok(r.confirmText.includes('先落卡'))
        assert.ok(r.confirmText.includes('confirm: true'))
        assert.equal(r.undoId, 'ho-cont-0003')
      }
      assert.equal(calls.length, 0, '两步确认首调绝不落卡')
      const ledger0 = loadUndoRecords(home)
      assert.ok(ledger0.ok && ledger0.records.length === 0, '两步确认首调绝不落账')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('执行链：先落卡（回退锚点）→ 载荷带卡六段与快照指针 → clear-continue 台账行', () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-cont-0004')
      const { push, calls } = fakePush()
      const r = inboxClearContinue(
        { id: 'ho-cont-0004', confirm: true },
        { dir: home, session: liveSession(), push: push as never, clock: CLOCK },
      )
      assert.equal(r.ok, true)
      if (r.ok) {
        assert.equal(r.safetyCard.id, 'ho-safety-s001')
        assert.equal(r.payloadChars, r.payload.length)
        assert.ok(r.payload.includes('ho-cont-0004'), '载荷带目标卡 id')
        assert.ok(r.payload.includes('ho-safety-s001'), '载荷带回退锚点卡 id')
        assert.ok(r.payload.includes('验证续接语义'), '载荷带目标卡六段内容')
        assert.ok(r.payload.includes('不擦除宿主会话事件流'), '明示插件不擦除宿主事件流边界')
        assert.equal(r.gate?.kind, 'live')
        // 先落卡拿到了当前会话对象（快照的输入就是被清空的会话本身）
        assert.equal(calls.length, 1)
      }
      const ledger = loadUndoRecords(home)
      assert.ok(ledger.ok)
      const row = ledger.records.find((x) => x.kind === 'clear-continue' && x.id === 'ho-cont-0004')
      assert.ok(row !== undefined, 'clear-continue 台账行在场')
      if (row?.kind === 'clear-continue') assert.equal(row.safetyCardId, 'ho-safety-s001')
      assert.equal(row?.at, AT)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('先落卡被闸拒收 → 整体中止（什么都不清），code 透传', () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-cont-0005')
      const { push, calls } = fakePush({ ok: false, code: 'SECRET_GATE' })
      const r = inboxClearContinue(
        { id: 'ho-cont-0005', confirm: true },
        { dir: home, session: liveSession(), push: push as never },
      )
      assert.equal(r.ok, false)
      if (!r.ok) {
        assert.equal(r.code, 'SECRET_GATE')
        assert.ok(r.error.includes('什么都没清'), '中止语义如实声明')
      }
      const ledger = loadUndoRecords(home)
      assert.ok(ledger.ok && ledger.records.length === 0, '中止路径不落账')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('en 文案同构：确认文案与载荷双语', () => {
    const confirmEn = clearContinueConfirmText('ho-c-0001', '标题', 'en')
    assert.ok(confirmEn.includes('Irreversible risk'))
    assert.ok(confirmEn.includes('confirm: true'))
    const payloadEn = buildClearContinuePayload({
      cardId: 'ho-c-0001',
      sections: { goal: 'g' },
      safetyCardId: 'ho-s-0002',
      lang: 'en',
    })
    assert.ok(payloadEn.includes('Rollback anchor'))
    assert.ok(!payloadEn.includes('【原地清空续接'))
  })
})

// --------------------------------------------------------------------------- ② continue-new

describe('continue-new（新会话注入）', () => {
  test('id 闸 + pending-only（archived 卡指路 restore）', async () => {
    const home = tmpHome()
    try {
      writeCard(home, 'archived', 'ho-new-0001')
      const missing = await inboxContinueNew({}, { dir: home })
      assert.equal(missing.ok, false)
      if (!missing.ok) assert.equal(missing.code, 'ID_MISSING')
      const archived = await inboxContinueNew({ id: 'ho-new-0001' }, { dir: home })
      assert.equal(archived.ok, false)
      if (!archived.ok) {
        assert.equal(archived.code, 'CARD_NOT_FOUND')
        assert.ok(archived.error.includes('restore'), '归档卡如实指路 restore 出口')
      }
      const absent = await inboxContinueNew({ id: 'ho-none-0002' }, { dir: home })
      assert.equal(absent.ok, false)
      if (!absent.ok) assert.equal(absent.code, 'CARD_NOT_FOUND')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('控制器缺席 → channel 态 CONTROLLER_UNAVAILABLE（如实指路面板路径）', async () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-new-0002')
      const r = await inboxContinueNew({ id: 'ho-new-0002' }, { dir: home, controller: undefined })
      assert.equal(r.ok, false)
      if (!r.ok) {
        assert.equal(r.code, 'CONTROLLER_UNAVAILABLE')
        assert.equal(r.kind, 'channel')
        assert.ok(r.error.includes('一键取件'))
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('投递链：create → rename「续接：…」→ prompt /inbox 取件指令；relay 溯源 + 台账留痕', async () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-new-0003')
      const { controller, calls } = fakeController()
      const r = await inboxContinueNew({ id: 'ho-new-0003' }, { dir: home, controller, idgen: IDGEN, clock: CLOCK })
      assert.equal(r.ok, true)
      if (r.ok) {
        assert.match(r.sessionId, /^sess-new-/)
        assert.ok(r.title.startsWith('续接：'))
        assert.ok(r.title.includes('续接测试卡'))
        assert.equal(r.requestId, 'req-1')
        assert.ok((r.note ?? '').includes('uiWorkspace.openSession'), '自动打开口径如实说明（面板路径）')
      }
      assert.equal(calls.create, 1)
      assert.equal(calls.rename.length, 1)
      assert.equal(calls.prompt.length, 1)
      assert.ok(calls.prompt[0]?.text.includes('/inbox'))
      assert.ok(calls.prompt[0]?.text.includes('ho-new-0003'))
      // relay 溯源保底层（与面板取件同一持久层）
      const relay = JSON.parse(readFileSync(join(home, 'relay', `${r.ok ? r.sessionId : ''}.json`), 'utf-8')) as { cardId?: string; title?: string }
      assert.equal(relay.cardId, 'ho-new-0003')
      const ledger = loadUndoRecords(home)
      assert.ok(ledger.ok)
      const row = ledger.records.find((x) => x.kind === 'continue-new' && x.id === 'ho-new-0003')
      assert.ok(row !== undefined, 'continue-new 台账行在场')
      if (row?.kind === 'continue-new') assert.equal(row.sessionId, r.ok ? r.sessionId : '')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('宿主拒绝：create 无 sessionId / prompt 拒绝 → 规范失败（孤儿会话不隐瞒）', async () => {
    const home = tmpHome()
    try {
      writeCard(home, 'pending', 'ho-new-0004')
      const noId = fakeController({ createReturns: {} })
      const r1 = await inboxContinueNew({ id: 'ho-new-0004' }, { dir: home, controller: noId.controller })
      assert.equal(r1.ok, false)
      if (!r1.ok) {
        assert.equal(r1.code, 'CONTROLLER_UNAVAILABLE')
        assert.equal(r1.kind, 'reject')
        assert.ok(r1.error.includes('未投递'))
      }
      const reject = fakeController({ promptRejects: true })
      const r2 = await inboxContinueNew({ id: 'ho-new-0004' }, { dir: home, controller: reject.controller, idgen: IDGEN })
      assert.equal(r2.ok, false)
      if (!r2.ok) {
        assert.equal(r2.code, 'UNKNOWN')
        assert.equal(r2.kind, 'reject')
        assert.ok(r2.error.includes('sess-new-1'), '已建会话 id 随错误带出（不隐瞒孤儿）')
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })
})

// --------------------------------------------------------------------------- ③ undo（push 撤销）

describe('undoPushHandoff（push 全链路撤销）', () => {
  test('id 闸：缺失/非法/卡不在场', () => {
    const home = tmpHome()
    try {
      const deps: PushUndoDeps = { dir: home }
      const missing = undoPushHandoff({}, deps)
      assert.equal(missing.ok, false)
      if (!missing.ok) assert.equal(missing.code, 'ID_MISSING')
      const bad = undoPushHandoff({ undo: 'x'.repeat(100) }, deps)
      assert.equal(bad.ok, false)
      if (!bad.ok) assert.equal(bad.code, 'ID_INVALID')
      const escape = undoPushHandoff({ undo: '../etc' }, deps)
      assert.equal(escape.ok, false)
      if (!escape.ok) assert.equal(escape.code, 'ID_INVALID')
      const absent = undoPushHandoff({ undo: 'ho-unknown-0001' }, deps)
      assert.equal(absent.ok, false)
      if (!absent.ok) assert.equal(absent.code, 'CARD_NOT_FOUND')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('已取件归档的卡拒绝回滚（如实指路 restore）', () => {
    const home = tmpHome()
    try {
      writeCard(home, 'archived', 'ho-old-0001')
      const r = undoPushHandoff({ undo: 'ho-old-0001' }, { dir: home })
      assert.equal(r.ok, false)
      if (!r.ok) {
        assert.equal(r.code, 'CARD_NOT_FOUND')
        assert.ok(r.error.includes('restore'))
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('两步强制：缺 undoConfirm 回将删清单（零删除零台账）；确认后 <id>.* 全家删除 + undo 台账行', () => {
    const home = tmpHome()
    try {
      const id = 'ho-undo-0001'
      const pend = join(home, 'pending')
      for (const f of [`${id}.md`, `${id}.envelope.json`, `${id}.patch`, `${id}.hippo.jsonl`]) {
        writeFileSync(join(pend, f), 'x', 'utf-8')
      }
      // 首调：预告零删除
      const plan = undoPushHandoff({ undo: id }, { dir: home })
      assert.equal(plan.ok, false)
      if (!plan.ok) {
        assert.equal(plan.code, 'CONFIRM_REQUIRED')
        assert.equal(plan.undoId, id)
        assert.deepEqual([...(plan.wouldRemove ?? [])].sort(), [`${id}.envelope.json`, `${id}.hippo.jsonl`, `${id}.md`, `${id}.patch`])
        assert.ok(plan.error.includes('undoConfirm: true'))
        assert.ok(plan.error.includes('不可恢复'))
      }
      for (const f of [`${id}.md`, `${id}.envelope.json`, `${id}.patch`, `${id}.hippo.jsonl`]) {
        assert.ok(existsSync(join(pend, f)), `首调零删除：${f} 仍在盘`)
      }
      // 确认后执行
      const done = undoPushHandoff({ undo: id, undoConfirm: true }, { dir: home, clock: CLOCK })
      assert.equal(done.ok, true)
      if (done.ok) {
        assert.equal(done.removed.length, 4)
        assert.equal(done.ledger, undoLedgerPath(home))
      }
      for (const f of [`${id}.md`, `${id}.envelope.json`, `${id}.patch`, `${id}.hippo.jsonl`]) {
        assert.ok(!existsSync(join(pend, f)), `确认后删除：${f} 已移除`)
      }
      const ledger = loadUndoRecords(home)
      assert.ok(ledger.ok)
      const row = ledger.records.find((x) => x.kind === 'undo' && x.id === id)
      assert.ok(row !== undefined, 'undo 台账行在场')
      if (row?.kind === 'undo') assert.equal(row.removed.length, 4)
      assert.equal(row?.at, AT)
      // 幂等命中：再撤一次 → deduped，不重复删除
      const again = undoPushHandoff({ undo: id, undoConfirm: true }, { dir: home })
      assert.equal(again.ok, true)
      if (again.ok) assert.equal(again.deduped, true)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('pendingResidueOf：前缀闭包枚举 + 非 <id>.* 不误伤', () => {
    const home = tmpHome()
    try {
      const pend = join(home, 'pending')
      writeFileSync(join(pend, 'ho-resi-0001.md'), 'x', 'utf-8')
      writeFileSync(join(pend, 'ho-resi-0001.patch.gz'), 'x', 'utf-8')
      writeFileSync(join(pend, 'ho-othe-9999.md'), 'x', 'utf-8')
      const residue = pendingResidueOf('ho-resi-0001', home)
      assert.deepEqual(residue, ['ho-resi-0001.md', 'ho-resi-0001.patch.gz'])
      assert.equal(pendingResidueOf('ho-absent1', home).length, 0)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('handoff_push execute 接线：undo 参数走回滚编排（两步 → 确认删除）', async () => {
    const home = tmpHome()
    process.env.HANDOFF_HOME = home
    try {
      const registered: Array<{ name: string; def: { execute: (args: Record<string, unknown>) => Promise<unknown> } }> = []
      const ctx = { tools: { register: (def: { name: string }): void => { registered.push({ name: def.name, def: def as never }) } } }
      const { registerPushTool } = await import('../src/tools.ts')
      registerPushTool(ctx as never)
      const def = registered[0]?.def
      assert.ok(def?.execute, 'execute 缺失')
      const id = 'ho-wire-0001'
      writeFileSync(join(home, 'pending', `${id}.md`), cardMarkdown(id), 'utf-8')
      const plan = await def.execute({ undo: id })
      assert.equal((plan as { ok: boolean }).ok, false)
      assert.equal((plan as { code?: string }).code, 'CONFIRM_REQUIRED')
      assert.ok(existsSync(join(home, 'pending', `${id}.md`)), '首调零删除')
      const done = await def.execute({ undo: id, undoConfirm: true })
      assert.equal((done as { ok: boolean }).ok, true)
      assert.ok(!existsSync(join(home, 'pending', `${id}.md`)), '确认后删除')
    } finally {
      delete process.env.HANDOFF_HOME
      rmSync(home, { recursive: true, force: true })
    }
  })
})

// --------------------------------------------------------------------------- ③b handoff_inbox execute 接线

describe('handoff_inbox execute 接线（clear-continue / continue-new）', () => {
  test('clear-continue 两步确认经工具位生效（exec.agent.session 闸）+ continue-new 控制器缺席 channel 态', async () => {
    const home = tmpHome()
    process.env.HANDOFF_HOME = home
    try {
      const registered: Array<{ name: string; def: { execute: (args: Record<string, unknown>, exec?: unknown) => Promise<unknown> } }> = []
      const ctx = { tools: { register: (def: { name: string }): void => { registered.push({ name: def.name, def: def as never }) } } }
      const { registerInboxTool } = await import('../src/tools.ts')
      registerInboxTool(ctx as never)
      const def = registered[0]?.def
      assert.ok(def?.execute, 'execute 缺失')
      writeCard(home, 'pending', 'ho-exec-0001')
      const plan = await def.execute(
        { action: 'clear-continue', id: 'ho-exec-0001' },
        { agent: { session: liveSession() }, signal: new AbortController().signal },
      )
      assert.equal((plan as { ok: boolean }).ok, false)
      assert.equal((plan as { code?: string }).code, 'CONFIRM_REQUIRED')
      const ledger0 = loadUndoRecords(home)
      assert.ok(ledger0.ok && ledger0.records.length === 0, '两步首调零落账')
      const chan = await def.execute({ action: 'continue-new', id: 'ho-exec-0001' })
      assert.equal((chan as { ok: boolean }).ok, false)
      assert.equal((chan as { code?: string }).code, 'CONTROLLER_UNAVAILABLE')
      assert.equal((chan as { kind?: string }).kind, 'channel')
    } finally {
      delete process.env.HANDOFF_HOME
      rmSync(home, { recursive: true, force: true })
    }
  })
})

// --------------------------------------------------------------------------- ④ push 留痕

describe('push 留痕（kind=push 台账行）', () => {  test('真实寄存成功 → v3/undo.jsonl 出现 push 行（fail-open：寄存结果不受台账影响）', () => {
    const home = tmpHome()
    try {
      const session = {
        id: 'sess-ledger',
        events: [
          { type: 'user', data: { text: '把台账接上' } },
          { type: 'assistant', data: { text: '好' } },
        ],
      }
      const r = pushHandoff(session, { goal: '台账留痕验证（手写段）' }, { dir: home })
      assert.equal(r.ok, true)
      if (r.ok) {
        const pend = join(home, 'pending')
        assert.ok(existsSync(join(pend, `${r.id}.md`)))
        // 信封写了（signing key 缺席 = 无 sig 但信封照落）→ push 行应带信封名
        const ledger = loadUndoRecords(home)
        assert.ok(ledger.ok, `台账可读：${ledger.ok ? '' : ledger.error}`)
        const row = ledger.records.find((x) => x.kind === 'push' && x.id === r.id)
        assert.ok(row !== undefined, 'push 台账行在场')
        if (row?.kind === 'push') {
          assert.ok(row.files.includes(`${r.id}.md`))
          assert.ok(row.files.includes(`${r.id}.envelope.json`))
        }
        assert.equal(readdirSync(v3Dir(home)).includes('undo.jsonl'), true)
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })
})

// --------------------------------------------------------------------------- ⑤ 渲染面

describe('渲染面（renderInbox / renderPush 新动作）', () => {
  test('renderInbox clear-continue：CONFIRM_REQUIRED 先于通用失败回执；成功带载荷全文', () => {
    const confirm = renderInbox({}, { ok: false, action: 'clear-continue', code: 'CONFIRM_REQUIRED', kind: 'gate', error: '两步确认文案（不可逆风险明示）' })
    assert.equal(confirm.length, 1)
    assert.ok(confirm[0]?.text.includes('不可逆'))
    const stopped = renderInbox({}, { ok: false, action: 'clear-continue', code: 'REPLY_STOPPED', kind: 'gate', error: '已停止' })
    assert.ok(stopped[0]?.text.includes('REPLY_STOPPED'))
    const okRender = renderInbox({}, {
      ok: true,
      action: 'clear-continue',
      id: 'ho-r-0001',
      safetyCard: { id: 'ho-safety-s001', path: '/fixture/pending/ho-safety-s001.md' },
      payload: '续接载荷正文',
      payloadChars: 6,
      gate: { kind: 'stopped', override: true, note: 'stopped=true' },
    })
    assert.ok(okRender[0]?.text.includes('回退锚点'))
    assert.ok(okRender[0]?.text.includes('confirm 覆盖'))
    assert.ok(okRender[0]?.text.includes('续接载荷正文'))
  })

  test('renderInbox continue-new + renderPush undo 三形态', () => {
    const okNew = renderInbox({}, { ok: true, action: 'continue-new', id: 'ho-r-0002', sessionId: 'sess-x', title: '续接：demo', note: '面板路径自动切换' })
    assert.ok(okNew[0]?.text.includes('sess-x'))
    assert.ok(okNew[0]?.text.includes('自动切换'))
    const failNew = renderInbox({}, { ok: false, action: 'continue-new', code: 'CONTROLLER_UNAVAILABLE', kind: 'channel', error: '通道不可达' })
    assert.ok(failNew[0]?.text.includes('CONTROLLER_UNAVAILABLE'))

    const undoDone = renderPush({}, { ok: true, action: 'undo', id: 'ho-r-0003', removed: ['ho-r-0003.md'], ledger: '/h/v3/undo.jsonl' })
    assert.ok(undoDone[0]?.text.includes('已撤销寄存'))
    assert.ok(undoDone[0]?.text.includes('ho-r-0003.md'))
    const undoPlan = renderPush({}, { ok: false, action: 'undo', code: 'CONFIRM_REQUIRED', undoId: 'ho-r-0004', wouldRemove: ['ho-r-0004.md'], error: '两步确认' })
    assert.ok(undoPlan[0]?.text.includes('待确认'))
    assert.ok(undoPlan[0]?.text.includes('ho-r-0004.md'))
    const undoDedup = renderPush({}, { ok: true, action: 'undo', id: 'ho-r-0005', removed: [], ledger: '/h/v3/undo.jsonl', deduped: true })
    assert.ok(undoDedup[0]?.text.includes('已回滚'))
    const undoFail = renderPush({}, { ok: false, action: 'undo', code: 'CARD_NOT_FOUND', error: '无此卡' })
    assert.ok(undoFail[0]?.text.includes('CARD_NOT_FOUND'))
  })
})

// --------------------------------------------------------------------------- ⑥ 台账形态

describe('undo 台账（v3/undo.jsonl，v3-store 同款形态）', () => {
  test('kind 闭集 + 非法行拒收 + 坏行跳过计数 + 缺文件空态', () => {
    const home = tmpHome()
    try {
      // 缺文件 = 空态（不是错误）
      const empty = loadUndoRecords(home)
      assert.ok(empty.ok && empty.records.length === 0 && empty.path === undoLedgerPath(home))
      // 合法四 kind 落账
      for (const kind of UNDO_KINDS) {
        const row = kind === 'push'
          ? { kind, at: AT, id: 'ho-ledg-0001', files: ['ho-ledg-0001.md'] }
          : kind === 'undo'
            ? { kind, at: AT, id: 'ho-ledg-0001', removed: ['ho-ledg-0001.md'] }
            : kind === 'clear-continue'
              ? { kind, at: AT, id: 'ho-ledg-0001', safetyCardId: 'ho-safety-s001' }
              : { kind, at: AT, id: 'ho-ledg-0001', sessionId: 'sess-x' }
        const r = appendUndoRecord(row, home)
        assert.ok(r.ok, `合法行 ${kind} 可落账：${r.ok ? '' : r.error}`)
      }
      // 非法形态拒收：未知 kind / 缺必填字段
      assert.equal(appendUndoRecord({ kind: 'bogus', at: AT, id: 'x' }, home).ok, false)
      assert.equal(appendUndoRecord({ kind: 'push', at: '', id: 'x' }, home).ok, false)
      assert.equal(appendUndoRecord({ kind: 'clear-continue', at: AT, id: 'x' }, home).ok, false)
      // 坏行跳过计数（坏 JSON / 形态非法各算一条，不遮蔽合法行）
      const ledgerFile = undoLedgerPath(home)
      const existing = readFileSync(ledgerFile, 'utf-8')
      writeFileSync(ledgerFile, `${existing}{broken-json\n`, 'utf-8')
      const loaded = loadUndoRecords(home)
      assert.ok(loaded.ok)
      assert.equal(loaded.records.length, 4)
      assert.equal(loaded.skipped, 1)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('push 撤销的两步确认在停用前先验证卡在场（对齐 statSync 语义）', () => {
    const home = tmpHome()
    try {
      const id = 'ho-file-0001'
      writeCard(home, 'pending', id)
      // 目录读不出（residue 空）→ 保守拒绝不盲删
      const realPending = join(home, 'pending')
      statSync(realPending)
      const plan = undoPushHandoff({ undo: id }, { dir: home })
      assert.equal(plan.ok, false)
      if (!plan.ok) assert.equal(plan.code, 'CONFIRM_REQUIRED')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })
})
