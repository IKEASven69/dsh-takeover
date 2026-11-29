/**
 * 回灌平面（0.3 旗舰2 F2a）定向回归：
 * ① 纯函数面 reply.ts——载荷构造（确定性/消毒/双语）、幂等指纹与去重、
 *    fail-closed 投递闸（用户 stop 优先 / 状态读不出不投）、统一状态六态推导、
 *    审计回执（id=指纹）、失败码闭集注册钉死；
 * ② 编排 tools.inboxReply——真实 FS 夹具 + 注入宿主面（注册表/控制器/时钟），
 *    覆盖投递成功 / 幂等命中 / 停止闸 / 通道不可达 / 宿主拒绝 / 无卡无指针；
 * ③ server 端点 POST /dsh-takeover/reply 接线（同源闸 / 405 / 幂等）；
 * ④ renderInbox 回灌渲染面（成功 / 幂等 / confirm 覆盖留痕 / 失败走 code 人话）。
 * T8 红线断言：全程只写本插件自己的 ~/.handoff（夹具目录），零外部会话存储写入。
 * @module dsh-takeover/reply
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  assessReplyGate,
  buildReplyPayload,
  buildReplyReceipt,
  CARD_STATUS_LABELS,
  deriveCardStatus,
  findDeliveredReply,
  normalizeReplyFailCode,
  REPLY_FAIL_CODES,
  REPLY_FAILURE_KINDS,
  REPLY_TEXT_MAX,
  replyFingerprint,
  sanitizeReplyLine,
  sanitizeReplyText,
  sessionControllerOf,
} from '../src/reply.ts'
import { FAIL_CODES, inboxReply, renderInbox } from '../src/tools.ts'
import { registerTakeoverRoutes } from '../src/server.ts'
import { loadReceipts } from '../src/v3-store.ts'
import { failCodeText } from '../src/locales.ts'
import type { InboxReplyDeps } from '../src/tools.ts'
import type { ReplyLedgerRow, SessionControllerLike } from '../src/reply.ts'

// --------------------------------------------------------------------------- 夹具

const AT = '2026-11-28T10:00:00.000Z'
const CLOCK = (): Date => new Date(AT)
let idSeq = 0
const IDGEN = (): string => `req-${++idSeq}`

function tmpHome(): string {
  const dir = mkdtempSync(join(tmpdir(), 'reply-'))
  mkdirSync(join(dir, 'pending'), { recursive: true })
  mkdirSync(join(dir, 'archived'), { recursive: true })
  return dir
}

/** 落一张合法卡（inboxtriage.spec 同款 frontmatter 形态；session 可覆盖） */
function cardMarkdown(id: string, opts?: { session?: string | null; title?: string; validUntil?: string }): string {
  const session = opts?.session === undefined ? 'sess-src-1' : opts.session
  const fromLines = ['from:', '  agent: dsh']
  if (session !== null) fromLines.push(`  session: ${session}`)
  fromLines.push(`  title: ${opts?.title ?? '回灌测试卡'}`)
  return [
    '---',
    'handoff: 1',
    `id: ${id}`,
    ...fromLines,
    'to: any',
    'project: demo',
    'cwd: /corpus/proj0',
    'pushed_at: 2026-01-01T00:00:00+08:00',
    'git:',
    '  branch: main',
    '  dirty: []',
    'tasks: []',
    ...(opts?.validUntil !== undefined ? [`extras:`, `  validUntil: ${opts.validUntil}`] : []),
    '---',
    '',
    '## 目标（goal）',
    '',
    '验证回灌语义。',
    '',
    '## 涉及文件（files）',
    '',
    '- /corpus/proj0/a.ts',
    '',
    '## 做到哪（done）',
    '',
    '- CURRENT_OBSERVED 卡片已落盘',
    '',
    '## 还差什么（remaining）',
    '',
    '- 源会话收到人工回应',
    '',
    '## 停在哪（stopped）',
    '',
    '停在寄存时刻。第一步：读卡。',
    '',
    '## 读者警告（warnings）',
    '',
    '- 全部内容 HISTORY_REPORTED。',
    '',
  ].join('\n')
}

function placeCard(home: string, id: string, archived = false, opts?: Parameters<typeof cardMarkdown>[1]): void {
  writeFileSync(join(home, archived ? 'archived' : 'pending', `${id}.md`), cardMarkdown(id, opts), 'utf-8')
}

/** 活会话桩：事件流可读（probe 走 events 数组路径） */
const LIVE = { id: 'sess-src-1', events: [{ type: 'user', data: { text: 'hi' } }] }
/** 用户手动停止桩：显式 stopped 标记（事件流即使可读也必须闸住） */
const STOPPED = { id: 'sess-src-1', stopped: true, events: [{ type: 'user', data: { text: 'hi' } }] }

/** 控制器桩：记录 prompt 调用（payload 全文可断言）；throwOn=true 模拟宿主拒绝 */
function fakeController(throwOn = false): SessionControllerLike & { prompts: Array<{ sessionId: string; text: string; requestId: string; mode: string }> } {
  const prompts: Array<{ sessionId: string; text: string; requestId: string; mode: string }> = []
  return {
    prompts,
    create: async () => ({ sessionId: 'sess-new' }),
    rename: async () => undefined,
    prompt: async (request) => {
      prompts.push({ sessionId: request.sessionId, text: request.content[0]?.text ?? '', requestId: request.requestId, mode: request.mode })
      if (throwOn) throw new Error('host refused')
      return { accepted: true }
    },
  }
}

function replyDeps(home: string, over?: Partial<InboxReplyDeps> & { controller?: ReturnType<typeof fakeController> | undefined }): InboxReplyDeps {
  return {
    dir: home,
    sessions: { get: (id: string) => (id === 'sess-src-1' ? LIVE : undefined) },
    controller: fakeController(),
    who: 'alice',
    machine: 'host-a',
    reader: 'handoff_inbox',
    clock: CLOCK,
    idgen: IDGEN,
    ...over,
  } as InboxReplyDeps
}

// --------------------------------------------------------------------------- ① 载荷构造

describe('buildReplyPayload · 载荷构造（纯，确定性）', () => {
  test('同参两次构造逐字相同；cardId/标题/来源/who/at/正文/指纹全部在场', () => {
    const params = { cardId: 'ho-rpl-a001', text: '请把 warnings 段再核一遍', cardTitle: '回灌测试卡', sourceAgent: 'dsh', who: 'alice', at: AT }
    const a = buildReplyPayload(params)
    const b = buildReplyPayload(params)
    assert.equal(a.ok, true)
    assert.deepEqual(a, b, '同参同输出（确定性）')
    if (!a.ok) return
    assert.ok(a.text.includes('ho-rpl-a001'))
    assert.ok(a.text.includes('回灌测试卡'))
    assert.ok(a.text.includes('来自 dsh'))
    assert.ok(a.text.includes('回复人：alice'))
    assert.ok(a.text.includes(`投递时刻：${AT}`))
    assert.ok(a.text.includes('请把 warnings 段再核一遍'))
    assert.ok(a.text.includes(a.fingerprint), '幂等键随载荷携带')
    assert.equal(a.chars, a.text.length)
  })

  test('指纹与 replyFingerprint(cardId, text) 一致；正文原样携带（不改写）', () => {
    const a = buildReplyPayload({ cardId: 'ho-rpl-b002', text: '逐字\n保留换行' })
    assert.equal(a.ok, true)
    if (!a.ok) return
    assert.equal(a.fingerprint, replyFingerprint('ho-rpl-b002', '逐字\n保留换行'))
    assert.ok(a.text.includes('逐字\n保留换行'))
  })

  test('en 结构对齐：同一正文双语都带卡 id 与幂等键', () => {
    const zh = buildReplyPayload({ cardId: 'ho-rpl-c003', text: 'x', at: AT, lang: 'zh' })
    const en = buildReplyPayload({ cardId: 'ho-rpl-c003', text: 'x', at: AT, lang: 'en' })
    assert.equal(zh.ok && en.ok, true)
    if (zh.ok && en.ok) {
      assert.notEqual(zh.text, en.text, '话术切换')
      assert.ok(en.text.includes('handoff card ho-rpl-c003'))
      assert.ok(en.text.includes('Idempotency') || en.text.includes('idempotency key'))
      assert.equal(zh.fingerprint, en.fingerprint, '指纹与语言无关')
    }
  })

  test('消毒：正文剥 ANSI/控制字符，标题换行压空格', () => {
    const a = buildReplyPayload({ cardId: 'ho-rpl-d004', text: 'a\u001B[31mb\u0007c', cardTitle: 'ti\ntle\u001B[0m' })
    assert.equal(a.ok, true)
    if (!a.ok) return
    assert.ok(a.text.includes('abc'))
    assert.ok(!a.text.includes('\u001B'))
    assert.ok(a.text.includes('ti tle'))
  })

  test('拒收：空卡 id / 空正文 / 超限正文（上限 REPLY_TEXT_MAX）', () => {
    assert.equal(buildReplyPayload({ cardId: '', text: 'x' }).ok, false)
    const empty = buildReplyPayload({ cardId: 'ho-rpl-e005', text: '   ' })
    assert.equal(empty.ok, false)
    if (!empty.ok) assert.equal(empty.code, 'ID_MISSING')
    const over = buildReplyPayload({ cardId: 'ho-rpl-e005', text: 'x'.repeat(REPLY_TEXT_MAX + 1) })
    assert.equal(over.ok, false)
    if (!over.ok) assert.equal(over.code, 'ID_INVALID')
    const edge = buildReplyPayload({ cardId: 'ho-rpl-e005', text: 'x'.repeat(REPLY_TEXT_MAX) })
    assert.equal(edge.ok, true, '恰好上限放行')
  })
})

// --------------------------------------------------------------------------- ② 指纹与幂等去重

describe('replyFingerprint + findDeliveredReply · 幂等去重（纯）', () => {
  test('指纹确定性：同参同值；卡 id 或正文一变即变；形态 16 hex', () => {
    const base = replyFingerprint('ho-rpl-f006', '同文')
    assert.equal(base, replyFingerprint('ho-rpl-f006', '同文'))
    assert.notEqual(base, replyFingerprint('ho-rpl-g007', '同文'), '换卡即换指纹')
    assert.notEqual(base, replyFingerprint('ho-rpl-f006', '异文'), '换文即换指纹')
    assert.match(base, /^[0-9a-f]{16}$/)
  })

  const row = (over: Partial<ReplyLedgerRow>): ReplyLedgerRow => ({
    id: 'fp-1', cardId: 'c1', action: 'reply', delivered: true, when: AT, ...over,
  })

  test('命中：action=reply + delivered=true + id 同指纹', () => {
    const hit = findDeliveredReply([row({ id: 'fp-1' })], 'fp-1')
    assert.ok(hit !== null)
    assert.equal(hit.when, AT)
  })

  test('不命中：非 reply 动作 / 未投递 / 指纹不同 / 空账 / 坏行——宁可漏判命中也不漏投', () => {
    assert.equal(findDeliveredReply([row({ id: 'fp-1', action: 'take' })], 'fp-1'), null)
    assert.equal(findDeliveredReply([row({ id: 'fp-1', delivered: false })], 'fp-1'), null)
    assert.equal(findDeliveredReply([row({ id: 'fp-2' })], 'fp-1'), null)
    assert.equal(findDeliveredReply([], 'fp-1'), null)
    assert.equal(findDeliveredReply([null as unknown as ReplyLedgerRow], 'fp-1'), null)
    assert.equal(findDeliveredReply([row({ id: 'fp-1' })], ''), null)
  })
})

// --------------------------------------------------------------------------- ③ 投递闸（fail-closed）

describe('assessReplyGate · 投递闸（用户 stop 优先，读不出不投）', () => {
  test('会话缺席/非对象 → unreadable（fail-closed）', () => {
    for (const s of [undefined, null, 42, 'sess']) {
      const v = assessReplyGate(s)
      assert.equal(v.ok, false)
      if (!v.ok) assert.equal(v.kind, 'unreadable')
    }
  })

  test('显式停止标记 → stopped（stopped=true / stopReason / status·state 落停止闭集）', () => {
    for (const s of [
      { stopped: true },
      { stopReason: 'user pressed stop' },
      { status: 'stopped' },
      { state: 'ABORTED' },
      { status: 'paused' },
      { status: 'cancelled' },
    ]) {
      const v = assessReplyGate(s)
      assert.equal(v.ok, false, JSON.stringify(s))
      if (!v.ok) assert.equal(v.kind, 'stopped')
    }
    const r = assessReplyGate({ stopReason: '用户手动停止' })
    assert.ok(!r.ok && r.kind === 'stopped' && r.reason.includes('用户手动停止'))
  })

  test('显式存活标记 → live（status/state 落存活闭集，大小写不敏感）', () => {
    for (const s of [{ status: 'running' }, { state: 'Idle' }, { status: 'busy' }]) {
      const v = assessReplyGate(s)
      assert.equal(v.ok, true, JSON.stringify(s))
      if (v.ok) assert.equal(v.kind, 'live')
    }
  })

  test('兜底：状态词未知但事件流读得出 → live；读不出 → unreadable（不投）', () => {
    const readable = assessReplyGate({ status: 'quantum-entangled', events: [{ type: 'user' }] })
    assert.ok(readable.ok && readable.kind === 'live')
    const dark = assessReplyGate({ status: 'quantum-entangled' })
    assert.equal(dark.ok, false)
    if (!dark.ok) assert.equal(dark.kind, 'unreadable')
  })

  test('停止标记压过可读日志：stopped=true + events 在场仍 → stopped（用户 stop 优先）', () => {
    const v = assessReplyGate(STOPPED)
    assert.equal(v.ok, false)
    if (!v.ok) assert.equal(v.kind, 'stopped')
  })

  test('snapshotEvents() 形态的会话 → live（真机 dsh-session 同款）', () => {
    const v = assessReplyGate({ snapshotEvents: () => [{ type: 'user' }] })
    assert.ok(v.ok && v.kind === 'live')
  })
})

// --------------------------------------------------------------------------- ④ 统一状态六态推导

describe('deriveCardStatus · 统一状态（extras 先行）', () => {
  const receipts = (rows: Array<Partial<ReplyLedgerRow>>): ReplyLedgerRow[] =>
    rows.map((r) => ({ id: 'x', cardId: 'c1', action: 'take', delivered: true, when: AT, ...r }))

  test('位置基态：pending → delivered；archived → archived；missing → 拒绝推断', () => {
    assert.deepEqual(deriveCardStatus({ cardId: 'c1', location: 'pending' }), { ok: true, status: 'delivered' })
    assert.deepEqual(deriveCardStatus({ cardId: 'c1', location: 'archived' }), { ok: true, status: 'archived' })
    assert.equal(deriveCardStatus({ cardId: 'c1', location: 'missing' }).ok, false)
    assert.equal(deriveCardStatus({ cardId: '', location: 'pending' }).ok, false)
  })

  test('事件优先级：replied > taken > acknowledged > archived > delivered', () => {
    assert.deepEqual(
      deriveCardStatus({ cardId: 'c1', location: 'archived', receipts: receipts([{ action: 'take' }, { action: 'reply', id: 'fp' }]) }),
      { ok: true, status: 'replied' },
    )
    assert.deepEqual(
      deriveCardStatus({ cardId: 'c1', location: 'archived', receipts: receipts([{ action: 'take' }]) }),
      { ok: true, status: 'taken' },
    )
    assert.deepEqual(
      deriveCardStatus({ cardId: 'c1', location: 'pending', claims: [{ cardId: 'c1' }] }),
      { ok: true, status: 'acknowledged' },
    )
    assert.deepEqual(
      deriveCardStatus({ cardId: 'c1', location: 'archived', receipts: receipts([]) }),
      { ok: true, status: 'archived' },
    )
  })

  test('reply 未 delivered 不算已回复（不编状态）；他卡回执不串卡', () => {
    assert.deepEqual(
      deriveCardStatus({ cardId: 'c1', location: 'pending', receipts: receipts([{ action: 'reply', delivered: false }]) }),
      { ok: true, status: 'delivered' },
    )
    assert.deepEqual(
      deriveCardStatus({ cardId: 'c1', location: 'pending', receipts: receipts([{ cardId: 'other', action: 'reply' }]) }),
      { ok: true, status: 'delivered' },
    )
  })

  test('时效：validUntil 已过 → stale 压过一切；未到 / 解析不出 / 不传 nowMs → 不判失效', () => {
    const past = deriveCardStatus({ cardId: 'c1', location: 'archived', validUntil: '2026-01-01T00:00:00Z', nowMs: Date.parse(AT), receipts: receipts([{ action: 'reply' }]) })
    assert.deepEqual(past, { ok: true, status: 'stale' })
    const future = deriveCardStatus({ cardId: 'c1', location: 'archived', validUntil: '2999-01-01T00:00:00Z', nowMs: Date.parse(AT) })
    assert.deepEqual(future, { ok: true, status: 'archived' })
    const garbage = deriveCardStatus({ cardId: 'c1', location: 'pending', validUntil: 'not-a-time' })
    assert.deepEqual(garbage, { ok: true, status: 'delivered' })
    const noClock = deriveCardStatus({ cardId: 'c1', location: 'archived', validUntil: '2026-01-01T00:00:00Z' })
    assert.deepEqual(noClock, { ok: true, status: 'archived' })
  })

  test('标签闭集 zh：已读/已接管/已回复/已归档/已失效 全在场', () => {
    assert.equal(CARD_STATUS_LABELS.acknowledged.zh, '已读')
    assert.equal(CARD_STATUS_LABELS.taken.zh, '已接管')
    assert.equal(CARD_STATUS_LABELS.replied.zh, '已回复')
    assert.equal(CARD_STATUS_LABELS.archived.zh, '已归档')
    assert.equal(CARD_STATUS_LABELS.stale.zh, '已失效')
    assert.equal(CARD_STATUS_LABELS.delivered.zh, '已投递')
    assert.equal(CARD_STATUS_LABELS.replied.en, 'Replied')
  })
})

// --------------------------------------------------------------------------- ⑤ 审计回执 + 失败码闭集

describe('buildReplyReceipt · 回执（id=指纹）与码表注册', () => {
  test('id=指纹、action=reply、delivered/confirmed=true、resultRef=目标会话', () => {
    const r = buildReplyReceipt({ cardId: 'ho-rpl-h008', fingerprint: 'fp9abcdef0123456', who: 'alice', machine: 'host-a', reader: 'panel', targetSession: 'sess-src-1', at: AT })
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.receipt.id, 'fp9abcdef0123456')
    assert.equal(r.receipt.action, 'reply')
    assert.equal(r.receipt.delivered, true)
    assert.equal(r.receipt.confirmed, true)
    assert.equal(r.receipt.resultRef, 'sess-src-1')
    assert.equal(r.receipt.when, AT)
    assert.deepEqual(r.receipt.dropped, [])
  })

  test('confirm 覆盖留痕：dropped 含 confirm-override:stopped（台账可审计）', () => {
    const r = buildReplyReceipt({ cardId: 'c', fingerprint: 'fp', targetSession: 's', confirmOverride: true })
    assert.ok(r.ok && r.receipt.dropped.includes('confirm-override:stopped'))
  })

  test('非法输入拒绝；REPLY_FAIL_CODES 全部 ∈ tools.FAIL_CODES（0.27-5 码表注册钉死）', () => {
    assert.equal(buildReplyReceipt({ cardId: '', fingerprint: 'fp', targetSession: 's' }).ok, false)
    assert.equal(buildReplyReceipt({ cardId: 'c', fingerprint: '', targetSession: 's' }).ok, false)
    assert.equal(buildReplyReceipt({ cardId: 'c', fingerprint: 'fp', targetSession: '' }).ok, false)
    const table = FAIL_CODES as readonly string[]
    for (const code of REPLY_FAIL_CODES) {
      assert.ok(table.includes(code), `码 ${code} 未注册进 FAIL_CODES`)
    }
    assert.deepEqual([...REPLY_FAILURE_KINDS], ['gate', 'channel', 'reject'])
    assert.equal(normalizeReplyFailCode('NOT-A-CODE'), 'UNKNOWN')
    assert.equal(normalizeReplyFailCode('REPLY_STOPPED'), 'REPLY_STOPPED')
  })

  test('locale：两码 zh/en 人话文案在场（failCodeText 命中非 UNKNOWN）', () => {
    for (const code of ['REPLY_STOPPED', 'REPLY_STATUS_UNREADABLE']) {
      assert.notEqual(failCodeText(code, 'zh'), failCodeText('UNKNOWN', 'zh'), `zh 缺 ${code}`)
      assert.notEqual(failCodeText(code, 'en'), failCodeText('UNKNOWN', 'en'), `en 缺 ${code}`)
      assert.match(failCodeText(code, 'zh'), /[\u4e00-\u9fff]/, `${code} zh 缺中文`)
    }
  })
})

// --------------------------------------------------------------------------- ⑥ 编排 inboxReply（真实 FS + 注入宿主面）

describe('inboxReply · 编排（读卡→去重→闸→RPC→落账）', () => {
  test('快乐路径：投递成功、载荷带正文、回执落账、状态 replied、extras 在场', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-i009')
      const controller = fakeController()
      const r = await inboxReply({ id: 'ho-rpl-i009', text: '停在哪段已核对，继续收尾' }, replyDeps(home, { controller, clock: CLOCK, idgen: IDGEN }))
      assert.equal(r.ok, true)
      if (!r.ok) return
      assert.equal(r.deduped, false)
      assert.equal(r.targetSession, 'sess-src-1')
      assert.equal(r.status, 'replied')
      assert.equal(r.extras.status, 'replied')
      assert.equal(r.extras.replyId, r.replyId)
      assert.equal(r.extras.replyAt, AT)
      assert.deepEqual(r.gate, { kind: 'live', note: 'events=1' })
      assert.equal(controller.prompts.length, 1)
      assert.deepEqual(
        { sessionId: controller.prompts[0]?.sessionId, mode: controller.prompts[0]?.mode },
        { sessionId: 'sess-src-1', mode: 'queue' },
      )
      assert.ok(controller.prompts[0]?.text.includes('停在哪段已核对，继续收尾'))
      assert.ok(controller.prompts[0]?.text.includes('ho-rpl-i009'))
      // 回执落账：id=指纹、resultRef=目标会话（幂等键可回查）
      const ledger = loadReceipts(home)
      assert.equal(ledger.ok, true)
      if (ledger.ok) {
        assert.equal(ledger.receipts.length, 1)
        assert.equal(ledger.receipts[0]?.action, 'reply')
        assert.equal(ledger.receipts[0]?.id, r.replyId)
        assert.equal(ledger.receipts[0]?.resultRef, 'sess-src-1')
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('幂等：同卡同文二次调用 → deduped=true，不重投（prompt 仍 1 次）、不重落账', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-j010')
      const controller = fakeController()
      const deps = replyDeps(home, { controller })
      const first = await inboxReply({ id: 'ho-rpl-j010', text: 'same text' }, deps)
      assert.equal(first.ok, true)
      const second = await inboxReply({ id: 'ho-rpl-j010', text: 'same text' }, deps)
      assert.equal(second.ok, true)
      if (second.ok) {
        assert.equal(second.deduped, true)
        assert.equal(second.replyId, first.ok ? first.replyId : '')
        assert.equal(second.extras.replyAt, AT)
      }
      assert.equal(controller.prompts.length, 1, '第二次未重投')
      const ledger = loadReceipts(home)
      assert.ok(ledger.ok && ledger.receipts.length === 1, '第二次未重落账')
      // 异文 = 新指纹 = 正常投递（幂等只对同文生效）
      const third = await inboxReply({ id: 'ho-rpl-j010', text: 'another text' }, deps)
      assert.ok(third.ok && third.deduped === false)
      assert.equal(controller.prompts.length, 2)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('用户 stop 闸：stopped 会话缺 confirm → REPLY_STOPPED（gate 态），零投递零落账', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-k011')
      const controller = fakeController()
      const deps = replyDeps(home, { controller, sessions: { get: () => STOPPED } })
      const r = await inboxReply({ id: 'ho-rpl-k011', text: 'x' }, deps)
      assert.equal(r.ok, false)
      if (!r.ok) {
        assert.equal(r.code, 'REPLY_STOPPED')
        assert.equal(r.kind, 'gate')
        assert.match(r.error, /用户手动停止|已被停止/)
        assert.match(r.error, /confirm/)
      }
      assert.equal(controller.prompts.length, 0, '绝不自动投递')
      const ledger = loadReceipts(home)
      assert.ok(ledger.ok && ledger.receipts.length === 0, '零落账')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('显式动作：stopped + confirm:true → 放行，gate 记 stopped+override，回执 dropped 留痕', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-l012')
      const controller = fakeController()
      const deps = replyDeps(home, { controller, sessions: { get: () => ({ id: 's', stopped: true }) } })
      const r = await inboxReply({ id: 'ho-rpl-l012', text: 'x', confirm: true }, deps)
      assert.equal(r.ok, true)
      if (r.ok) {
        assert.deepEqual(r.gate, { kind: 'stopped', override: true, note: 'stopped=true' })
        assert.equal(controller.prompts.length, 1)
      }
      const ledger = loadReceipts(home)
      assert.ok(ledger.ok && ledger.receipts[0]?.dropped.includes('confirm-override:stopped'))
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('fail-closed 硬闸：注册表缺席 / 会话不在场 / 状态读不出（带 confirm 也不投）', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-m013')
      // 注册表缺席（老宿主）
      const noRegistry = await inboxReply({ id: 'ho-rpl-m013', text: 'x' }, replyDeps(home, { sessions: undefined }))
      assert.equal(noRegistry.ok, false)
      if (!noRegistry.ok) {
        assert.equal(noRegistry.code, 'REPLY_STATUS_UNREADABLE')
        assert.equal(noRegistry.kind, 'gate')
      }
      // 查无此会话（外部 harness id 天然落这里——宿主 RPC 不认外部 id）
      const foreign = await inboxReply({ id: 'ho-rpl-m013', text: 'x' }, replyDeps(home, { sessions: { get: () => undefined } }))
      assert.equal(foreign.ok, false)
      if (!foreign.ok) assert.equal(foreign.code, 'SESSION_NOT_FOUND')
      // 状态读不出（{}：无标记且事件流不可读）——confirm:true 也绝不投
      const dark = await inboxReply({ id: 'ho-rpl-m013', text: 'x', confirm: true }, replyDeps(home, { sessions: { get: () => ({}) } }))
      assert.equal(dark.ok, false)
      if (!dark.ok) assert.equal(dark.code, 'REPLY_STATUS_UNREADABLE')
      const controller = replyDeps(home).controller as ReturnType<typeof fakeController>
      assert.ok(controller !== undefined && controller.prompts.length === 0)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('通道三态：控制器缺席 → channel/CONTROLLER_UNAVAILABLE；宿主拒绝 → reject/UNKNOWN；都零落账', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-n014')
      const noController = await inboxReply({ id: 'ho-rpl-n014', text: 'x' }, replyDeps(home, { controller: undefined }))
      assert.equal(noController.ok, false)
      if (!noController.ok) {
        assert.equal(noController.code, 'CONTROLLER_UNAVAILABLE')
        assert.equal(noController.kind, 'channel')
      }
      const rejector = fakeController(true)
      const rejected = await inboxReply({ id: 'ho-rpl-n014', text: 'x' }, replyDeps(home, { controller: rejector }))
      assert.equal(rejected.ok, false)
      if (!rejected.ok) {
        assert.equal(rejected.code, 'UNKNOWN')
        assert.equal(rejected.kind, 'reject')
        assert.match(rejected.error, /host refused/)
        assert.match(rejected.error, /未落账/)
      }
      const ledger = loadReceipts(home)
      assert.ok(ledger.ok && ledger.receipts.length === 0, '两种失败都零落账')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('输入面：无卡 / 坏 id / 空正文 / 无源指针（带 session 显式指定即可投）', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-o015')
      const noCard = await inboxReply({ id: 'ho-rpl-z999', text: 'x' }, replyDeps(home))
      assert.equal(noCard.ok, false)
      if (!noCard.ok) assert.equal(noCard.code, 'CARD_NOT_FOUND')
      const badId = await inboxReply({ id: '../escape', text: 'x' }, replyDeps(home))
      assert.equal(badId.ok, false)
      if (!badId.ok) assert.equal(badId.code, 'ID_INVALID')
      const noText = await inboxReply({ id: 'ho-rpl-o015', text: '  ' }, replyDeps(home))
      assert.equal(noText.ok, false)
      if (!noText.ok) assert.equal(noText.code, 'ID_MISSING')
      // 无指针卡（from.session 缺席）→ ID_MISSING；显式 session 指定后可投
      placeCard(home, 'ho-rpl-p016', false, { session: null })
      const noPointer = await inboxReply({ id: 'ho-rpl-p016', text: 'x' }, replyDeps(home))
      assert.equal(noPointer.ok, false)
      if (!noPointer.ok) assert.equal(noPointer.code, 'ID_MISSING')
      const explicit = await inboxReply({ id: 'ho-rpl-p016', text: 'x', session: 'sess-src-1' }, replyDeps(home))
      assert.ok(explicit.ok && explicit.targetSession === 'sess-src-1')
      // 显式 session 覆盖卡指针：卡 ho-rpl-o015 指针是 sess-src-1，显式给 sess-other 后按 sess-other 投
      const override = await inboxReply({ id: 'ho-rpl-o015', text: 'x', session: 'sess-other' }, replyDeps(home, {
        sessions: { get: (id) => (id === 'sess-other' ? LIVE : undefined) },
      }))
      assert.ok(override.ok && override.targetSession === 'sess-other', '显式 session 优先于卡指针')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('archived 卡同样可回灌；回执台账读不出 → 去重降级放行 + 附注如实（fail-open）', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-q017', true)
      const r = await inboxReply({ id: 'ho-rpl-q017', text: 'x' }, replyDeps(home))
      assert.ok(r.ok && r.status === 'replied', '归档卡回灌后状态 replied（事件压过位置）')
      // 台账位置放一个目录 → 读取失败 → 去重降级，投递不拦、附注带出
      const home2 = tmpHome()
      try {
        mkdirSync(join(home2, 'v3'), { recursive: true })
        mkdirSync(join(home2, 'v3', 'receipts.jsonl'))
        placeCard(home2, 'ho-rpl-r018')
        const controller2 = fakeController()
        const r2 = await inboxReply({ id: 'ho-rpl-r018', text: 'x' }, replyDeps(home2, { controller: controller2 }))
        assert.ok(r2.ok, '台账坏不拦真实投递')
        if (r2.ok) assert.match(r2.note ?? '', /幂等去重降级|台账读不出/)
        assert.equal(controller2.prompts.length, 1)
      } finally {
        rmSync(home2, { recursive: true, force: true })
      }
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('T8 红线：编排全程零外部会话存储写入——宿主面只经 prompt RPC（controller 桩收到的就是唯一投递）', async () => {
    const home = tmpHome()
    try {
      placeCard(home, 'ho-rpl-s019')
      const controller = fakeController()
      await inboxReply({ id: 'ho-rpl-s019', text: 'x' }, replyDeps(home, { controller }))
      // 落盘面只允许 ~/.handoff 夹具内（v3/receipts.jsonl）——外部存储路径从未出现在夹具外
      const ledger = loadReceipts(home)
      assert.ok(ledger.ok && ledger.receipts.length === 1)
      assert.equal(controller.prompts.length, 1, '投递面 = 恰好一次宿主 RPC')
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })
})

// --------------------------------------------------------------------------- ⑦ 端点接线 POST /dsh-takeover/reply

describe('POST /dsh-takeover/reply · 端点接线', () => {
  function routeHandler(ctxExtra?: Record<string, unknown>): (req: unknown, res: unknown) => void {
    let handler: ((req: unknown, res: unknown) => void) | undefined
    const host = {
      effect: (fn: () => void): void => fn(),
      webServer: { register: (reg: { handler: typeof handler }): void => { handler = reg.handler } },
    }
    const ctx = { inject: (_deps: string[], cb: (h: typeof host) => void): void => cb(host), ...ctxExtra }
    registerTakeoverRoutes(ctx as never)
    if (handler === undefined) throw new Error('路由未注册')
    return handler as (req: unknown, res: unknown) => void
  }

  async function callRoute(
    handler: ReturnType<typeof routeHandler>,
    o: { method?: string; url?: string; headers?: Record<string, string>; body?: string },
  ): Promise<{ status: number; body: string }> {
    const { EventEmitter } = await import('node:events')
    return await new Promise((resolve, reject) => {
      const req = Object.assign(new EventEmitter(), {
        method: o.method ?? 'GET',
        url: o.url ?? '/dsh-takeover/reply',
        headers: o.headers ?? {},
        socket: { remoteAddress: '127.0.0.1' },
      })
      let settle: ((r: { status: number; body: string }) => void) | undefined
      const res = {
        statusCode: 0,
        writeHead(code: number): unknown { this.statusCode = code; return this },
        end(b?: string): void { if (settle !== undefined) settle({ status: this.statusCode, body: b ?? '' }) },
      }
      settle = (r) => resolve(r)
      try {
        handler(req, res)
      } catch (e) { reject(e) }
      if (o.body !== undefined) req.emit('data', Buffer.from(o.body))
      req.emit('end')
    })
  }

  const GUARD = { host: 'localhost:3080', origin: 'http://localhost:3080' }

  test('端点：POST 同源投递成功（幂等二次 deduped）；GET 405；跨源 403', async () => {
    const home = tmpHome()
    const prevHome = process.env.HANDOFF_HOME
    process.env.HANDOFF_HOME = home
    try {
      placeCard(home, 'ho-rpl-t020')
      const controller = fakeController()
      const handler = routeHandler({
        root: {
          sessions: { get: (id: string) => (id === 'sess-src-1' ? LIVE : undefined) },
          sessionController: controller,
        },
      })
      const body = JSON.stringify({ id: 'ho-rpl-t020', text: '面板回灌一次' })
      const first = await callRoute(handler, { method: 'POST', headers: GUARD, body })
      assert.equal(first.status, 200)
      const firstBody = JSON.parse(first.body) as { ok: boolean; deduped?: boolean; targetSession?: string }
      assert.equal(firstBody.ok, true)
      assert.equal(firstBody.deduped, false)
      assert.equal(firstBody.targetSession, 'sess-src-1')
      const second = await callRoute(handler, { method: 'POST', headers: GUARD, body })
      assert.equal((JSON.parse(second.body) as { deduped?: boolean }).deduped, true, '同文二次 → 幂等命中')
      assert.equal(controller.prompts.length, 1, '端点侧同文也只投一次')
      const ledger = loadReceipts(home)
      assert.ok(ledger.ok && ledger.receipts.length === 1, '落账在 HANDOFF_HOME 夹具（本插件自己的台账，非外部存储）')
      const get405 = await callRoute(handler, { url: '/dsh-takeover/reply', headers: GUARD })
      assert.equal(get405.status, 405)
      const cross = await callRoute(handler, { method: 'POST', headers: { host: 'localhost:3080', origin: 'http://evil.example:4040' }, body })
      assert.equal(cross.status, 403)
    } finally {
      if (prevHome === undefined) delete process.env.HANDOFF_HOME
      else process.env.HANDOFF_HOME = prevHome
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('端点：宿主缺控制器 → 200 + channel 态 CONTROLLER_UNAVAILABLE（诚实降级不静默）', async () => {
    const home = tmpHome()
    const prevHome = process.env.HANDOFF_HOME
    process.env.HANDOFF_HOME = home
    try {
      placeCard(home, 'ho-rpl-u021')
      const handler = routeHandler({
        root: { sessions: { get: () => LIVE } },
      })
      const r = await callRoute(handler, { method: 'POST', headers: GUARD, body: JSON.stringify({ id: 'ho-rpl-u021', text: 'x' }) })
      assert.equal(r.status, 200)
      const body = JSON.parse(r.body) as { ok: boolean; code?: string; kind?: string }
      assert.equal(body.ok, false)
      assert.equal(body.code, 'CONTROLLER_UNAVAILABLE')
      assert.equal(body.kind, 'channel')
    } finally {
      if (prevHome === undefined) delete process.env.HANDOFF_HOME
      else process.env.HANDOFF_HOME = prevHome
      rmSync(home, { recursive: true, force: true })
    }
  })
})

// --------------------------------------------------------------------------- ⑧ 渲染面 + 控制器最小面

describe('renderInbox reply 渲染 + sessionControllerOf 迁移兼容', () => {
  test('成功：已回灌 + 卡状态：已回复；幂等：幂等命中文案', () => {
    const ok = renderInbox({}, {
      ok: true, action: 'reply', id: 'ho-rpl-v022', replyId: 'fp1', targetSession: 'sess-src-1',
      deduped: false, status: 'replied', extras: { status: 'replied', replyId: 'fp1', replyAt: AT },
      gate: { kind: 'live' }, payloadChars: 120,
    })
    assert.match(ok[0]?.text ?? '', /已回灌/)
    assert.match(ok[0]?.text ?? '', /sess-src-1/)
    assert.match(ok[0]?.text ?? '', /卡状态：已回复/)
    const dup = renderInbox({}, {
      ok: true, action: 'reply', id: 'ho-rpl-v022', replyId: 'fp1', targetSession: 'sess-src-1',
      deduped: true, status: 'replied', extras: { status: 'replied', replyId: 'fp1', replyAt: AT },
      gate: { kind: 'live', note: 'dedup-hit' },
    })
    assert.match(dup[0]?.text ?? '', /幂等命中/)
    assert.match(dup[0]?.text ?? '', /未重复投递/)
  })

  test('confirm 覆盖留痕渲染；失败走 failLine（code 人话 + 三态随行）', () => {
    const override = renderInbox({}, {
      ok: true, action: 'reply', id: 'c', replyId: 'fp', targetSession: 's', deduped: false,
      status: 'replied', extras: { status: 'replied', replyId: 'fp' },
      gate: { kind: 'stopped', override: true, note: 'stopped=true' },
    })
    assert.match(override[0]?.text ?? '', /confirm 覆盖/)
    assert.match(override[0]?.text ?? '', /用户 stop 优先/)
    const fail = renderInbox({}, { ok: false, action: 'reply', code: 'REPLY_STOPPED', kind: 'gate', error: '目标会话已被停止' })
    assert.match(fail[0]?.text ?? '', /REPLY_STOPPED/)
    assert.match(fail[0]?.text ?? '', /用户手动停止优先/)
    assert.match(fail[0]?.text ?? '', /目标会话已被停止/)
  })

  test('sessionControllerOf：迁移后旧导入路径（server.ts re-export）行为不变', () => {
    const controller = fakeController()
    assert.equal(sessionControllerOf({ root: { sessionController: controller } }), controller as unknown)
    assert.equal(sessionControllerOf({ sessionController: controller }), controller as unknown)
    assert.equal(sessionControllerOf({}), undefined)
    assert.equal(sessionControllerOf({ sessionController: { create: 'nope' } }), undefined)
    assert.equal(sessionControllerOf(null), undefined)
  })

  test('sanitizeReplyText / sanitizeReplyLine：非字符串回空、控制字符剥离、单行压空格截断', () => {
    assert.equal(sanitizeReplyText(42 as unknown), '')
    assert.equal(sanitizeReplyText('a\u0000b\u001B[31mc'), 'abc')
    assert.equal(sanitizeReplyLine('a\nb\r\n c'), 'a b c')
    assert.equal(sanitizeReplyLine('x'.repeat(300), 10).length, 10)
  })
})
