/**
 * 结项 0.3-F2b 定向测试：轻量签收状态机（PLAN-0.3 P1 第 3 条）。
 * 覆盖三层：
 * - ackflow 纯函数：四态闭集 ack→submit(refs 必填)→verify/reject→close 的合法链、
 *   非法转移拒绝（TRANSITION_ILLEGAL）、自验拒绝（SELF_VERIFY）、refs 必填
 *   （REFS_REQUIRED）、幂等重复（idempotent:true 状态不推进）、回放折叠
 *   foldAckEvents（跨读取器幂等去重 + 坏行跳过 + 首见顺序 + 确定性）；
 * - v3-store 台账族：V3_ACKFLOW_FILE / ackPath 路径口径、append/load round-trip、
 *   行级形态闸（submit refs 必填 / action 闭集 / at 合法时刻）、坏行跳过、
 *   V3_FILE_MAX_BYTES 尺寸闸同族；
 * - server 只读端点 GET /dsh-takeover/v3/ack：空台账如实空态、折叠视图、
 *   ?card= 过滤、pending title join、fail-open（台账里塞非法行不拦展示）。
 * 全部走临时 home（显式 dir 或 HANDOFF_HOME 环境变量），不碰真实用户目录、
 * 不写外部 harness 会话存储、零真实密钥/路径/会话 id。
 */
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Context } from '@deepseek-ai/cordis'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  ACK_ACTIONS, ACK_OUTCOMES, ACK_STATES,
  ACK_REF_COUNT_MAX,
  foldAckEvents,
  normalizeAckEvent,
  planAckTransition,
  type AckCardState,
} from '../src/ackflow.ts'
import {
  V3_ACKFLOW_FILE, V3_DIR_NAME, V3_FILE_MAX_BYTES, ackPath, v3Dir,
  appendAckEvent, loadAckEvents,
} from '../src/v3-store.ts'
import { pushHandoff } from '../src/tools.ts'
import { registerTakeoverRoutes } from '../src/server.ts'

function tmpHome(label: string): string {
  return mkdtempSync(join(tmpdir(), `ackflow-${label}-`))
}

function cleanup(home: string): void {
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
}

/** 显式 HANDOFF_HOME 环境变量（server 端点读默认 dir 时走这里），退出必还原 */
async function withHomeAsync<T>(home: string, fn: () => Promise<T>): Promise<T> {
  const prev = process.env['HANDOFF_HOME']
  process.env['HANDOFF_HOME'] = home
  try { return await fn() } finally {
    if (prev === undefined) delete process.env['HANDOFF_HOME']
    else process.env['HANDOFF_HOME'] = prev
  }
}

/** 事件工厂：全部用假名/假卡 id/固定时刻，零真实会话 id */
function ev(action: string, cardId: string, actor: string, at: number, refs?: string[]) {
  return refs === undefined ? { action, cardId, actor, at } : { action, cardId, actor, at, refs }
}

const CARD = 'ho-ackflow-a1b2'
const OTHER = 'ho-ackflow-c3d4'

/** 走完整合法链的辅助：ack(A) → submit(A, refs) → 返回 submitted 态 */
function submittedState(): AckCardState {
  const s1 = planAckTransition(null, ev('ack', CARD, 'alice', 1000))
  assert.equal(s1.ok, true)
  if (!s1.ok) throw new Error('unreachable')
  const s2 = planAckTransition(s1.state, ev('submit', CARD, 'alice', 2000, ['src/ackflow.ts']))
  assert.equal(s2.ok, true)
  if (!s2.ok) throw new Error('unreachable')
  return s2.state
}

// --------------------------------------------------------------------------- 闭集

describe('ackflow · 闭集', () => {
  test('四态闭集与动作闭集逐字对齐 PLAN-0.3 P1 第 3 条', () => {
    assert.deepEqual([...ACK_STATES], ['acked', 'submitted', 'reviewed', 'closed'])
    assert.deepEqual([...ACK_ACTIONS], ['ack', 'submit', 'verify', 'reject', 'close'])
    assert.deepEqual([...ACK_OUTCOMES], ['verified', 'rejected'])
  })
})

// --------------------------------------------------------------------------- 转移闸

describe('ackflow · planAckTransition 合法链', () => {
  test('空态 --ack--> acked：记 ackedBy，from=null', () => {
    const r = planAckTransition(null, ev('ack', CARD, 'alice', 1000))
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.from, null)
    assert.equal(r.to, 'acked')
    assert.equal(r.idempotent, false)
    assert.equal(r.state.cardId, CARD)
    assert.equal(r.state.state, 'acked')
    assert.equal(r.state.ackedBy, 'alice')
    assert.equal(r.state.updatedAt, 1000)
    assert.equal(r.state.eventCount, 1)
  })

  test('acked --submit(refs)--> submitted：refs 必填语义在此生效后原样保留', () => {
    const s = submittedState()
    assert.equal(s.state, 'submitted')
    assert.equal(s.submittedBy, 'alice')
    assert.deepEqual(s.refs, ['src/ackflow.ts'])
    assert.equal(s.eventCount, 2)
  })

  test('submitted --verify--> reviewed(verified)：换人核验放行', () => {
    const r = planAckTransition(submittedState(), ev('verify', CARD, 'bob', 3000))
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.to, 'reviewed')
    assert.equal(r.state.outcome, 'verified')
    assert.equal(r.state.reviewedBy, 'bob')
    assert.equal(r.state.submittedBy, 'alice', '提交人事实不丢')
  })

  test('submitted --reject--> reviewed(rejected)；reviewed --close--> closed 保留判定不抹历史', () => {
    const rej = planAckTransition(submittedState(), ev('reject', CARD, 'bob', 3000))
    assert.equal(rej.ok, true)
    if (!rej.ok) return
    assert.equal(rej.state.outcome, 'rejected')
    const closed = planAckTransition(rej.state, ev('close', CARD, 'bob', 4000))
    assert.equal(closed.ok, true)
    if (!closed.ok) return
    assert.equal(closed.to, 'closed')
    assert.equal(closed.state.closedBy, 'bob')
    assert.equal(closed.state.outcome, 'rejected', 'close 后判定仍可见')
    assert.equal(closed.state.eventCount, 4)
  })

  test('纯函数确定性：同输入两次调用 deepEqual（不读时钟、不掷随机）', () => {
    const a = planAckTransition(submittedState(), ev('verify', CARD, 'bob', 3000))
    const b = planAckTransition(submittedState(), ev('verify', CARD, 'bob', 3000))
    assert.deepEqual(a, b)
  })
})

describe('ackflow · planAckTransition 非法转移拒绝', () => {
  const cases: Array<{ name: string; prev: unknown; event: ReturnType<typeof ev> }> = [
    { name: '空态不能 submit（链首是 ack）', prev: null, event: ev('submit', CARD, 'alice', 1, ['x']) },
    { name: '空态不能 close', prev: null, event: ev('close', CARD, 'alice', 1) },
    { name: 'acked 不能 verify（必须先提交）', prev: (() => { const r = planAckTransition(null, ev('ack', CARD, 'alice', 1)); return r.ok ? r.state : null })(), event: ev('verify', CARD, 'bob', 2) },
    { name: 'acked 不能 close（必须走完 verify/reject）', prev: (() => { const r = planAckTransition(null, ev('ack', CARD, 'alice', 1)); return r.ok ? r.state : null })(), event: ev('close', CARD, 'alice', 2) },
    { name: 'acked 换人重复 ack 不是幂等是非法', prev: (() => { const r = planAckTransition(null, ev('ack', CARD, 'alice', 1)); return r.ok ? r.state : null })(), event: ev('ack', CARD, 'bob', 2) },
    { name: 'submitted 不能直接 close', prev: submittedState(), event: ev('close', CARD, 'bob', 3) },
    { name: 'submitted 改 refs 重新 submit 是非法（返工走新卡）', prev: submittedState(), event: ev('submit', CARD, 'alice', 3, ['src/other.ts']) },
    { name: 'reviewed 后换人重提是非法（同同人同 refs 重提按幂等折叠，不算重提）', prev: (() => { const r = planAckTransition(submittedState(), ev('verify', CARD, 'bob', 3)); return r.ok ? r.state : null })(), event: ev('submit', CARD, 'carol', 4, ['src/ackflow.ts']) },
    { name: 'reviewed 后换人改判是非法', prev: (() => { const r = planAckTransition(submittedState(), ev('verify', CARD, 'bob', 3)); return r.ok ? r.state : null })(), event: ev('reject', CARD, 'carol', 4) },
    { name: 'closed 是终态：不能再 verify', prev: (() => { const r = planAckTransition(submittedState(), ev('reject', CARD, 'bob', 3)); if (!r.ok) return null; const c = planAckTransition(r.state, ev('close', CARD, 'bob', 4)); return c.ok ? c.state : null })(), event: ev('verify', CARD, 'carol', 5) },
  ]
  for (const c of cases) {
    test(c.name, () => {
      const r = planAckTransition(c.prev, c.event)
      assert.equal(r.ok, false)
      if (r.ok) return
      assert.equal(r.code, 'TRANSITION_ILLEGAL')
    })
  }
})

describe('ackflow · planAckTransition 自验拒绝与 refs 必填', () => {
  test('提交人不能 verify 自己的产出 → SELF_VERIFY', () => {
    const r = planAckTransition(submittedState(), ev('verify', CARD, 'alice', 3000))
    assert.equal(r.ok, false)
    if (r.ok) return
    assert.equal(r.code, 'SELF_VERIFY')
    assert.match(r.error, /不能自验自己/)
  })

  test('提交人不能 reject 自己的产出 → SELF_VERIFY（核验权在第二人）', () => {
    const r = planAckTransition(submittedState(), ev('reject', CARD, 'alice', 3000))
    assert.equal(r.ok, false)
    if (r.ok) return
    assert.equal(r.code, 'SELF_VERIFY')
  })

  test('submit 无 refs → REFS_REQUIRED（PLAN：refs 必填）', () => {
    const acked = planAckTransition(null, ev('ack', CARD, 'alice', 1))
    assert.equal(acked.ok, true)
    if (!acked.ok) return
    for (const refs of [undefined, [], ['   ']]) {
      const r = planAckTransition(acked.state, ev('submit', CARD, 'alice', 2, refs))
      assert.equal(r.ok, false, `refs=${JSON.stringify(refs)} 应拒绝`)
      if (!r.ok) assert.equal(r.code, 'REFS_REQUIRED')
    }
  })

  test('ack 后他人提交、他人核验放行（自验闸只盯提交人）', () => {
    const s1 = planAckTransition(null, ev('ack', CARD, 'alice', 1))
    if (!s1.ok) return
    const s2 = planAckTransition(s1.state, ev('submit', CARD, 'bob', 2, ['x.ts']))
    if (!s2.ok) return
    const s3 = planAckTransition(s2.state, ev('verify', CARD, 'alice', 3))
    assert.equal(s3.ok, true, 'alice 提交人是 bob，alice 核验不是自验')
  })

  test('submitted 同人同 refs 重投：幂等折叠（慢读取器重投不算新转移）', () => {
    const sub = submittedState()
    const d = planAckTransition(sub, ev('submit', CARD, 'alice', 9999, ['src/ackflow.ts']))
    assert.equal(d.ok && d.idempotent, true, '慢读取器重投同一 submit 不该被当非法转移惩罚')
    const closed = (() => {
      const v = planAckTransition(sub, ev('verify', CARD, 'bob', 3000))
      if (!v.ok) return null
      const c = planAckTransition(v.state, ev('close', CARD, 'bob', 4000))
      return c.ok ? c.state : null
    })()
    assert.ok(closed)
    if (closed === null) return
    const late = planAckTransition(closed, ev('submit', CARD, 'alice', 9999, ['src/ackflow.ts']))
    assert.equal(late.ok && late.idempotent, true, 'closed 后同事实重投仍是 no-op 重复（事实已在案）')
  })
})

describe('ackflow · planAckTransition 幂等重复', () => {
  test('重复 ack 同一人：ok:true + idempotent:true，状态原样不推进', () => {
    const s1 = planAckTransition(null, ev('ack', CARD, 'alice', 1000))
    if (!s1.ok) return
    const r = planAckTransition(s1.state, ev('ack', CARD, 'alice', 2000))
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.idempotent, true)
    assert.equal(r.from, 'acked')
    assert.equal(r.to, 'acked')
    assert.deepEqual(r.state, s1.state, 'updatedAt/eventCount 均不推进')
  })

  test('同 refs 重复 submit：幂等；同 refs 重复 verify / 重复 close：幂等', () => {
    const sub = submittedState()
    const dSub = planAckTransition(sub, ev('submit', CARD, 'alice', 9999, ['src/ackflow.ts']))
    assert.equal(dSub.ok && dSub.idempotent, true)
    const rev = planAckTransition(sub, ev('verify', CARD, 'bob', 3000))
    if (!rev.ok) return
    const dVer = planAckTransition(rev.state, ev('verify', CARD, 'bob', 9999))
    assert.equal(dVer.ok && dVer.idempotent, true)
    const close = planAckTransition(rev.state, ev('close', CARD, 'bob', 4000))
    if (!close.ok) return
    const dClose = planAckTransition(close.state, ev('close', CARD, 'bob', 9999))
    assert.equal(dClose.ok && dClose.idempotent, true)
    if (dClose.ok) assert.deepEqual(dClose.state, close.state)
  })
})

describe('ackflow · 事件形态与消毒', () => {
  test('normalizeAckEvent：action 出闭集 / cardId 路径形态 / actor 空 → null', () => {
    assert.equal(normalizeAckEvent(ev('restart', CARD, 'alice', 1)), null, 'action 出闭集')
    assert.equal(normalizeAckEvent(ev('ack', '../evil', 'alice', 1)), null, 'cardId 白名单拒路径形态')
    assert.equal(normalizeAckEvent(ev('ack', CARD, '  ', 1)), null, 'actor 消毒后为空')
    assert.equal(normalizeAckEvent({ action: 'ack', cardId: CARD, actor: 'a', at: 1, refs: 'x' }), null, 'refs 非数组')
    assert.equal(normalizeAckEvent('not-an-object'), null)
  })

  test('normalizeAckEvent：refs 净化 + 条数封顶 + 空条剔除；at 非法如实落 0', () => {
    const many = Array.from({ length: ACK_REF_COUNT_MAX + 5 }, (_, i) => `f${i}.ts`)
    const e = normalizeAckEvent(ev('submit', CARD, 'alice', 1, many))
    assert.ok(e)
    if (!e) return
    assert.equal(e.refs?.length, ACK_REF_COUNT_MAX)
    const dirty = normalizeAckEvent(ev('submit', CARD, 'alice', 1, ['a\nb', '\u001B[31mx', '   ', 'ok.ts']))
    assert.deepEqual(dirty?.refs, ['a b', 'x', 'ok.ts'], '换行压空格 + ANSI 剥离 + 空条剔除')
    assert.equal(normalizeAckEvent(ev('ack', CARD, 'alice', -5))?.at, 0, '负时刻如实落 0，不编当前时刻')
  })

  test('事件与 prev 不是同一张卡 → EVENT_INVALID；prev 形态垃圾 → EVENT_INVALID', () => {
    const s = submittedState()
    const r = planAckTransition(s, ev('verify', OTHER, 'bob', 3))
    assert.equal(r.ok, false)
    if (!r.ok) assert.equal(r.code, 'EVENT_INVALID')
    const bad = planAckTransition({ cardId: CARD, state: '购物车' }, ev('ack', CARD, 'alice', 1))
    assert.equal(bad.ok, false)
    if (!bad.ok) assert.equal(bad.code, 'EVENT_INVALID')
  })
})

// --------------------------------------------------------------------------- 回放折叠

describe('ackflow · foldAckEvents（跨读取器幂等去重）', () => {
  test('两卡事件流按首见顺序折叠；at 不重排（台账顺序即权威）', () => {
    const r = foldAckEvents([
      ev('ack', CARD, 'alice', 2000),
      ev('ack', OTHER, 'carol', 1000),
      ev('submit', CARD, 'alice', 3000, ['a.ts']),
      ev('verify', CARD, 'bob', 4000),
      ev('close', CARD, 'bob', 5000),
    ])
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(r.cards.map((c) => c.cardId), [CARD, OTHER], '首见顺序，不是时间顺序')
    assert.deepEqual(r.cards.map((c) => c.state), ['closed', 'acked'])
    assert.equal(r.cards[0]?.updatedAt, 5000)
    assert.equal(r.skipped, 0)
    assert.equal(r.duplicates, 0)
  })

  test('跨读取器重复落行：同卡同人重复动作折叠进 duplicates，不推进状态', () => {
    const r = foldAckEvents([
      ev('ack', CARD, 'alice', 1000),
      ev('ack', CARD, 'alice', 2000), // 另一读取器落了同一动作
      ev('submit', CARD, 'alice', 3000, ['a.ts']),
      ev('submit', CARD, 'alice', 3500, ['a.ts']), // 同 refs 重复
      ev('verify', CARD, 'bob', 4000),
      ev('verify', CARD, 'bob', 4500), // 同人重复核验
    ])
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.duplicates, 3)
    assert.equal(r.cards.length, 1)
    assert.equal(r.cards[0]?.state, 'reviewed')
    assert.equal(r.cards[0]?.eventCount, 3, '只记生效动作')
    assert.equal(r.cards[0]?.updatedAt, 4000, '幂等重复不推进 updatedAt')
    assert.equal(r.skipped, 0)
  })

  test('台账里混入非法转移 / 自验 / 坏行：跳过计数，不遮蔽其余卡视图', () => {
    const r = foldAckEvents([
      'not-even-an-object',
      ev('ack', CARD, 'alice', 1000),
      ev('verify', CARD, 'bob', 1100), // 非法：未提交先核验
      ev('submit', CARD, 'alice', 2000, ['a.ts']),
      ev('verify', CARD, 'alice', 2100), // 自验拒绝
      ev('verify', CARD, 'bob', 3000),
      ev('close', CARD, 'bob', 4000),
      ev('ack', OTHER, 'carol', 5000),
    ])
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.skipped, 3, '坏行 + 链外 verify + 自验 verify')
    assert.deepEqual(r.cards.map((c) => c.state), ['closed', 'acked'])
  })

  test('输入非数组 → ok:false；空数组 → ok:true 空清单（如实空态）', () => {
    assert.equal(foldAckEvents('nope').ok, false)
    const empty = foldAckEvents([])
    assert.equal(empty.ok, true)
    if (empty.ok) {
      assert.deepEqual(empty.cards, [])
      assert.equal(empty.skipped, 0)
      assert.equal(empty.duplicates, 0)
    }
  })
})

// --------------------------------------------------------------------------- v3-store 台账族

describe('v3-store · ackflow.jsonl 台账', () => {
  test('V3_ACKFLOW_FILE / ackPath 与台账族同口径（dir 优先 → HANDOFF_HOME → ~/.handoff）', () => {
    const home = tmpHome('paths')
    try {
      assert.equal(V3_ACKFLOW_FILE, 'ackflow.jsonl')
      assert.equal(ackPath(home), join(home, V3_DIR_NAME, 'ackflow.jsonl'))
      const prev = process.env['HANDOFF_HOME']
      process.env['HANDOFF_HOME'] = home
      try {
        assert.equal(ackPath(), join(home, 'v3', 'ackflow.jsonl'))
        assert.equal(v3Dir('   '), join(home, 'v3'), '非字符串/空白 dir 视同未设')
      } finally {
        if (prev === undefined) delete process.env['HANDOFF_HOME']
        else process.env['HANDOFF_HOME'] = prev
      }
    } finally { cleanup(home) }
  })

  test('append/load round-trip：事件原样回读（顺序保留），目录自动建', () => {
    const home = tmpHome('roundtrip')
    try {
      const rows = [
        ev('ack', CARD, 'alice', 1000),
        ev('submit', CARD, 'alice', 2000, ['src/ackflow.ts', 'tests/ackflow.spec.ts']),
        ev('verify', CARD, 'bob', 3000),
      ]
      for (const row of rows) assert.equal(appendAckEvent(row, home).ok, true)
      const loaded = loadAckEvents(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.deepEqual(loaded.events, rows)
      assert.equal(loaded.skipped, 0)
      assert.equal(loaded.path, ackPath(home))
      assert.equal(existsSync(ackPath(home)), true)
    } finally { cleanup(home) }
  })

  test('append 行级形态闸：submit 无 refs / action 出闭集 / at 缺失或非法 / 路径形态 cardId 一律拒收', () => {
    const home = tmpHome('gate')
    const gateErr = (r: { ok: boolean; error?: string }): string => (r.ok ? '' : r.error ?? '')
    try {
      assert.match(gateErr(appendAckEvent(ev('submit', CARD, 'alice', 1), home)), /refs/)
      assert.match(gateErr(appendAckEvent(ev('submit', CARD, 'alice', 1, []), home)), /refs/)
      assert.equal(appendAckEvent(ev('rework', CARD, 'alice', 1), home).ok, false, 'action 出闭集')
      assert.equal(appendAckEvent({ action: 'ack', cardId: CARD, actor: 'alice' }, home).ok, false, 'at 缺失')
      assert.equal(appendAckEvent(ev('ack', CARD, 'alice', 'not-a-number' as unknown as number), home).ok, false, 'at 非数')
      assert.equal(appendAckEvent(ev('ack', '../evil', 'alice', 1), home).ok, false, 'cardId 白名单')
      const loaded = loadAckEvents(home)
      assert.equal(loaded.ok ? loaded.events.length : -1, 0, '拒收行不落账')
    } finally { cleanup(home) }
  })

  test('load：文件不存在 ok:true 空清单且不产生目录副作用；坏行跳过计数', () => {
    const home = tmpHome('missing')
    try {
      const empty = loadAckEvents(home)
      assert.deepEqual({ ok: empty.ok, skipped: empty.ok ? empty.skipped : -1, events: empty.ok ? empty.events.length : -1 }, { ok: true, skipped: 0, events: 0 })
      assert.equal(existsSync(v3Dir(home)), false, '只读不存在目录不产生副作用')
      mkdirSync(v3Dir(home), { recursive: true })
      writeFileSync(ackPath(home), '{"action":"ack","cardId":"ho-x-1111","actor":"a","at":1}\n{broken json\n{"action":"eat","cardId":"ho-y-2222","actor":"a","at":1}\n')
      const loaded = loadAckEvents(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.events.length, 1)
      assert.equal(loaded.skipped, 2)
    } finally { cleanup(home) }
  })

  test('尺寸闸同族：超 V3_FILE_MAX_BYTES 读取 fail-open 返回 ok:false，不抛', () => {
    const home = tmpHome('oversize')
    try {
      mkdirSync(v3Dir(home), { recursive: true })
      writeFileSync(ackPath(home), 'x'.repeat(V3_FILE_MAX_BYTES + 1))
      const r = loadAckEvents(home)
      assert.equal(r.ok, false)
      if (!r.ok) assert.match(r.error, /超过尺寸上限/)
    } finally { cleanup(home) }
  })

  test('跨读取器幂等去重：两次 append 同一动作 → load → foldAckEvents 折叠 duplicates', () => {
    const home = tmpHome('dedup')
    try {
      const row = ev('ack', CARD, 'alice', 1000)
      assert.equal(appendAckEvent(row, home).ok, true)
      assert.equal(appendAckEvent({ ...row, at: 2000 }, home).ok, true, '另一读取器独立落同一动作')
      const loaded = loadAckEvents(home)
      assert.equal(loaded.ok, true)
      if (!loaded.ok) return
      assert.equal(loaded.events.length, 2, '台账忠实保留两行（追加面不去重）')
      const folded = foldAckEvents(loaded.events)
      assert.equal(folded.ok, true)
      if (!folded.ok) return
      assert.equal(folded.duplicates, 1, '回放侧折叠')
      assert.equal(folded.cards.length, 1)
      assert.equal(folded.cards[0]?.updatedAt, 1000, '重复不推进 updatedAt')
    } finally { cleanup(home) }
  })
})

// --------------------------------------------------------------------------- server 只读端点

/** 与 takeover-route.spec / v3-store.spec 同款路由捕获器：不启真实 HTTP 服务 */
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

async function callRoute(handler: ReturnType<typeof routeHandler>, url: string, method = 'GET'): Promise<{ status: number; body: unknown }> {
  const { EventEmitter } = await import('node:events')
  return await new Promise((resolve) => {
    const req = Object.assign(new EventEmitter(), {
      method,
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

const SECTIONS = {
  goal: '签收状态机定向验证',
  files: '- src/ackflow.ts',
  done: '纯函数与台账完成（HISTORY_REPORTED）',
  remaining: '还差：端点回归',
  stopped: '停在端点测试前。最安全的第一步：跑定向 spec',
  warnings: '无在途风险',
}

describe('server · GET /dsh-takeover/v3/ack', () => {
  test('空台账：ok:true + 空清单 + 如实空态说明（不是 error，不编造）', async () => {
    const home = tmpHome('ep-empty')
    try {
      await withHomeAsync(home, async () => {
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/ack')
        assert.equal(r.status, 200)
        const body = r.body as { ok: boolean; cards: unknown[]; total: number; note?: string }
        assert.equal(body.ok, true)
        assert.deepEqual(body.cards, [])
        assert.equal(body.total, 0)
        assert.match(body.note ?? '', /签收台账为空/)
      })
    } finally { cleanup(home) }
  })

  test('有台账：折叠出四态视图；台账里塞非法行/自验行 → skipped 计数不拦展示（fail-open）', async () => {
    const home = tmpHome('ep-folded')
    try {
      await withHomeAsync(home, async () => {
        assert.equal(appendAckEvent(ev('ack', CARD, 'alice', 1000), home).ok, true)
        assert.equal(appendAckEvent(ev('verify', CARD, 'bob', 1100), home).ok, true, '行级闸只查形态：未提交先核验能落账')
        assert.equal(appendAckEvent(ev('submit', CARD, 'alice', 2000, ['src/ackflow.ts']), home).ok, true)
        assert.equal(appendAckEvent(ev('ack', CARD, 'alice', 2500), home).ok, true, '重复 ack 也落账（去重交给回放）')
        assert.equal(appendAckEvent(ev('verify', CARD, 'alice', 2600), home).ok, true, '自验行能落账（闸在回放侧）')
        assert.equal(appendAckEvent(ev('verify', CARD, 'bob', 3000), home).ok, true)
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/ack')
        assert.equal(r.status, 200)
        const body = r.body as {
          ok: boolean
          cards: Array<{ cardId: string; state: string; outcome?: string; ackedBy?: string; eventCount: number; title?: string }>
          total: number; events: number; skipped: number; duplicates: number
        }
        assert.equal(body.ok, true)
        assert.equal(body.total, 1)
        assert.equal(body.cards.length, 1)
        assert.equal(body.cards[0]?.cardId, CARD)
        assert.equal(body.cards[0]?.state, 'reviewed')
        assert.equal(body.cards[0]?.outcome, 'verified')
        assert.equal(body.cards[0]?.ackedBy, 'alice')
        assert.equal(body.cards[0]?.eventCount, 3, '生效动作 3 次：ack/submit/verify')
        assert.equal(body.events, 6, '台账行数如实披露')
        assert.equal(body.skipped, 2, '非法转移 + 自验各 1')
        assert.equal(body.duplicates, 1, '重复 ack 折叠')
        assert.equal(body.cards[0]?.title, undefined, 'pending 缺席即缺省，不编造标题')
      })
    } finally { cleanup(home) }
  })

  test('?card= 过滤单卡；过滤不存在的卡如实空清单', async () => {
    const home = tmpHome('ep-filter')
    try {
      await withHomeAsync(home, async () => {
        assert.equal(appendAckEvent(ev('ack', CARD, 'alice', 1000), home).ok, true)
        assert.equal(appendAckEvent(ev('ack', OTHER, 'carol', 1500), home).ok, true)
        const hit = await callRoute(routeHandler(), `/dsh-takeover/v3/ack?card=${OTHER}`)
        const hitBody = hit.body as { ok: boolean; cards: Array<{ cardId: string }>; card?: string }
        assert.equal(hitBody.ok, true)
        assert.deepEqual(hitBody.cards.map((c) => c.cardId), [OTHER])
        assert.equal(hitBody.card, OTHER)
        const miss = await callRoute(routeHandler(), '/dsh-takeover/v3/ack?card=ho-none-zz99')
        const missBody = miss.body as { ok: boolean; cards: unknown[] }
        assert.equal(missBody.ok, true)
        assert.deepEqual(missBody.cards, [])
      })
    } finally { cleanup(home) }
  })

  test('pending 在场的卡附 title/source（只读 join）；卡不在 pending 即缺省', async () => {
    const home = tmpHome('ep-join')
    try {
      await withHomeAsync(home, async () => {
        const pushed = pushHandoff(null, { ...SECTIONS, cwd: 'D:/nonexistent-xyz-ackflow', title: '签收状态机定向验证卡' }, { dir: home })
        assert.equal(pushed.ok, true)
        if (!pushed.ok) return
        assert.equal(appendAckEvent(ev('ack', pushed.id, 'alice', 1000), home).ok, true)
        const r = await callRoute(routeHandler(), '/dsh-takeover/v3/ack')
        const body = r.body as { ok: boolean; cards: Array<{ cardId: string; title?: string; source?: string }> }
        assert.equal(body.ok, true)
        assert.equal(body.cards[0]?.cardId, pushed.id)
        assert.match(body.cards[0]?.title ?? '', /签收状态机/, '标题来自真实 pending 卡（goal 段）')
        assert.equal(typeof body.cards[0]?.source, 'string')
      })
    } finally { cleanup(home) }
  })

  test('POST /v3/ack → 405（只读面）；未知 v3 端点提示含 ack', async () => {
    const home = tmpHome('ep-guard')
    try {
      await withHomeAsync(home, async () => {
        const post = await callRoute(routeHandler(), '/dsh-takeover/v3/ack', 'POST')
        assert.equal(post.status, 405)
        const unknown = await callRoute(routeHandler(), '/dsh-takeover/v3/ackflow-unknown')
        const body = unknown.body as { ok: boolean; error: string }
        assert.equal(body.ok, false)
        assert.match(body.error, /team \/ ack/)
      })
    } finally { cleanup(home) }
  })
})
