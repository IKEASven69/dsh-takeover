/**
 * 跨设备签收面（0.3 §2.2）测试。
 * 覆盖：状态机合法/非法迁移（含 archived 终态）/ 四分组签收面（含排序与坏卡跳过）/
 * 幂等 claim（含并发冲突与回执未同步）/ stale 判定（含边界与终态）/ 字符串消毒 /
 * fail-open 失败路径（非法形态一律 { ok:false }，绝不抛）。
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEVICE_EVENTS,
  DEVICE_STATES,
  claimCard,
  isStale,
  renderDeviceInbox,
  transitionState,
} from '../src/cross-device.ts'
import type { ClaimReceipt, CrossDeviceCard, DeviceState } from '../src/cross-device.ts'

const PHONE = { id: 'phone-a', kind: 'phone' as const }
const LAPTOP = { id: 'laptop-b', kind: 'desktop' as const }

function mkCard(over: Partial<CrossDeviceCard> = {}): CrossDeviceCard {
  return {
    id: 'card-1',
    title: '修复登录跳转',
    source: 'codex',
    state: 'delivered',
    updatedAt: 1000,
    ...over,
  }
}

function receipt(cardId: string, deviceId: string, at: number): ClaimReceipt {
  return { cardId, deviceId, at }
}

// =========================================================================== 闭集

describe('闭集定义', () => {
  test('状态恰为六态、事件恰为六事件（与 PLAN-0.3 §2.2 逐字对齐）', () => {
    assert.deepEqual([...DEVICE_STATES], [
      'delivered', 'acknowledged', 'taken', 'replied', 'archived', 'stale',
    ])
    assert.deepEqual([...DEVICE_EVENTS], [
      'deliver', 'acknowledge', 'take', 'reply', 'archive', 'expire',
    ])
  })
})

// =========================================================================== 状态机

describe('transitionState：状态机迁移', () => {
  test('合法迁移 delivered → acknowledged → taken，写入签收方与接管方', () => {
    const a = transitionState(mkCard(), 'acknowledge', PHONE, 2000)
    assert.equal(a.ok, true)
    if (!a.ok) return
    assert.equal(a.from, 'delivered')
    assert.equal(a.to, 'acknowledged')
    assert.equal(a.card.acknowledgedBy, 'phone-a')
    assert.equal(a.card.updatedAt, 2000)

    const b = transitionState(a.card, 'take', PHONE, 3000)
    assert.equal(b.ok, true)
    if (!b.ok) return
    assert.equal(b.to, 'taken')
    assert.equal(b.card.takenBy, 'phone-a')
    assert.equal(b.card.updatedAt, 3000)
  })

  test('合法迁移 taken → replied → archived，archived 为终态', () => {
    const taken = transitionState(mkCard({ state: 'taken', takenBy: 'phone-a' }), 'reply', PHONE, 4000)
    assert.equal(taken.ok, true)
    if (!taken.ok) return
    assert.equal(taken.to, 'replied')
    const archived = transitionState(taken.card, 'archive', PHONE, 5000)
    assert.equal(archived.ok, true)
    if (!archived.ok) return
    assert.equal(archived.to, 'archived')
    // 同态 no-op：archived 再 archive 仍是 ok，但状态不变
    const again = transitionState(archived.card, 'archive', PHONE, 6000)
    assert.equal(again.ok, true)
    if (!again.ok) return
    assert.equal(again.card.state, 'archived')
  })

  test('合法迁移 expire 到 stale，且 stale 可归档', () => {
    const expired = transitionState(mkCard(), 'expire', PHONE, 9000)
    assert.equal(expired.ok, true)
    if (!expired.ok) return
    assert.equal(expired.to, 'stale')
    const archived = transitionState(expired.card, 'archive', PHONE, 10000)
    assert.equal(archived.ok, true)
    if (!archived.ok) return
    assert.equal(archived.to, 'archived')
  })

  test('非法迁移 archived → taken 被拒（fail-open，不抛）', () => {
    const r = transitionState(mkCard({ state: 'archived' }), 'take', PHONE)
    assert.equal(r.ok, false)
    if (r.ok) return
    assert.match(r.error, /非法迁移/)
    assert.match(r.error, /archived/)
  })

  test('非法迁移 delivered→reply / replied→take / stale→take 全部被拒', () => {
    const cases: Array<[DeviceState, 'reply' | 'take']> = [
      ['delivered', 'reply'], ['replied', 'take'], ['stale', 'take'],
    ]
    for (const [state, event] of cases) {
      const r = transitionState(mkCard({ state }), event, PHONE)
      assert.equal(r.ok, false, `${state}+${event} 应被拒`)
      if (r.ok) return
      assert.match(r.error, /非法迁移/)
    }
  })

  test('同态事件为幂等 no-op（原卡不被改写）', () => {
    const card = mkCard()
    const r = transitionState(card, 'deliver', PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(r.card, card)
  })

  test('未知事件 / 未知状态 / 非对象卡片走 fail-open', () => {
    const badEvent = transitionState(mkCard(), 'teleport', PHONE)
    assert.equal(badEvent.ok, false)
    const badState = transitionState(
      { id: 'card-1', state: '???', title: '', source: '', updatedAt: 0 }, 'take', PHONE,
    )
    assert.equal(badState.ok, false)
    const nullCard = transitionState(null, 'take', PHONE)
    assert.equal(nullCard.ok, false)
    const arrayCard = transitionState([], 'take', PHONE)
    assert.equal(arrayCard.ok, false)
  })
})

// =========================================================================== 签收面

describe('renderDeviceInbox：只读签收面四分组', () => {
  test('四分组按设备归属正确，他设备持有的卡单独计数', () => {
    const cards = [
      mkCard({ id: 'c-delivered', state: 'delivered', updatedAt: 100 }),
      mkCard({ id: 'c-acked', state: 'acknowledged', updatedAt: 200 }),
      mkCard({ id: 'c-mine', state: 'taken', takenBy: 'phone-a', updatedAt: 300 }),
      mkCard({ id: 'c-replied', state: 'replied', takenBy: 'phone-a', updatedAt: 400 }),
      mkCard({ id: 'c-archived', state: 'archived', updatedAt: 500 }),
      mkCard({ id: 'c-stale', state: 'stale', updatedAt: 600 }),
      mkCard({ id: 'c-other', state: 'taken', takenBy: 'laptop-b', updatedAt: 700 }),
    ]
    const r = renderDeviceInbox(cards, PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(r.groups.needsMe.map((i) => i.id), ['c-acked', 'c-delivered'])
    assert.deepEqual(r.groups.mine.map((i) => i.id), ['c-replied', 'c-mine'])
    assert.deepEqual(r.groups.archived.map((i) => i.id), ['c-archived'])
    assert.deepEqual(r.groups.stale.map((i) => i.id), ['c-stale'])
    assert.equal(r.otherDevices, 1)
    assert.equal(r.total, 7)
    assert.equal(r.skipped, 0)
  })

  test('同一张 taken 卡在两台设备分别落入 mine / otherDevices', () => {
    const card = mkCard({ state: 'taken', takenBy: 'phone-a' })
    const mine = renderDeviceInbox([card], PHONE)
    const other = renderDeviceInbox([card], LAPTOP)
    assert.equal(mine.ok, true)
    assert.equal(other.ok, true)
    if (!mine.ok || !other.ok) return
    assert.equal(mine.groups.mine.length, 1)
    assert.equal(mine.otherDevices, 0)
    assert.equal(other.groups.mine.length, 0)
    assert.equal(other.otherDevices, 1)
  })

  test('无归属的 taken 卡落 needsMe（可读可作，防假归属）', () => {
    const r = renderDeviceInbox([mkCard({ state: 'taken' })], PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(r.groups.needsMe.map((i) => i.id), ['card-1'])
  })

  test('排序确定：updatedAt 降序、同时间按 id 升序', () => {
    const cards = [
      mkCard({ id: 'b', updatedAt: 100 }),
      mkCard({ id: 'a', updatedAt: 100 }),
      mkCard({ id: 'c', updatedAt: 300 }),
    ]
    const r = renderDeviceInbox(cards, PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(r.groups.needsMe.map((i) => i.id), ['c', 'a', 'b'])
  })

  test('单卡条目只含 id/title/source/updatedAt/state 五字段', () => {
    const r = renderDeviceInbox([mkCard()], PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(Object.keys(r.groups.needsMe[0]!).sort(), [
      'id', 'source', 'state', 'title', 'updatedAt',
    ])
  })

  test('坏卡跳过并计入 skipped，不破坏整屏；非法 device / 非数组 cards 被拒', () => {
    const r = renderDeviceInbox([null, {}, mkCard({ id: 'ok-card' }), 42], PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.skipped, 3)
    assert.equal(r.total, 1)
    assert.equal(renderDeviceInbox([], { id: '' }).ok, false)
    assert.equal(renderDeviceInbox({}, PHONE).ok, false)
  })
})

// =========================================================================== 幂等 claim

describe('claimCard：幂等接管与并发冲突', () => {
  test('首次接管创建回执并写入 takenBy', () => {
    const r = claimCard(mkCard(), PHONE, [], 7000)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.created, true)
    assert.equal(r.idempotent, false)
    assert.equal(r.card.state, 'taken')
    assert.equal(r.card.takenBy, 'phone-a')
    assert.deepEqual(r.receipt, { cardId: 'card-1', deviceId: 'phone-a', at: 7000 })
  })

  test('同设备重复 claim 幂等：返回原回执，created=false', () => {
    const first = claimCard(mkCard(), PHONE, [], 7000)
    if (!first.ok) return
    const again = claimCard(mkCard(), PHONE, [first.receipt], 9999)
    assert.equal(again.ok, true)
    if (!again.ok) return
    assert.equal(again.idempotent, true)
    assert.equal(again.created, false)
    assert.deepEqual(again.receipt, first.receipt)
  })

  test('并发冲突：已有他设备回执则拒绝，error 带对方设备 id', () => {
    const r = claimCard(mkCard(), PHONE, [receipt('card-1', 'laptop-b', 7000)], 8000)
    assert.equal(r.ok, false)
    if (r.ok) return
    assert.match(r.error, /laptop-b/)
  })

  test('无回执但卡片已被他设备 taken 则拒绝', () => {
    const r = claimCard(mkCard({ state: 'taken', takenBy: 'laptop-b' }), PHONE, [])
    assert.equal(r.ok, false)
    if (r.ok) return
    assert.match(r.error, /laptop-b/)
  })

  test('回执未同步：卡片已由本设备 taken 仍幂等成功', () => {
    const r = claimCard(mkCard({ state: 'taken', takenBy: 'phone-a' }), PHONE, [])
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.idempotent, true)
    assert.equal(r.created, false)
    assert.equal(r.receipt.at, 1000)
  })

  test('跨卡回执与格式过滤：只认本卡回执、坏回执被忽略', () => {
    const good = receipt('card-1', 'phone-a', 5000)
    const bad = { cardId: 'other-card', deviceId: 'laptop-b', at: 100 }
    const r = claimCard(mkCard(), PHONE, [null, 'garbage', bad, good], 6000)
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.idempotent, true)
    assert.deepEqual(r.receipt, good)
  })

  test('archived / stale 卡不可接管；receipts 非数组被拒', () => {
    assert.equal(claimCard(mkCard({ state: 'archived' }), PHONE, []).ok, false)
    assert.equal(claimCard(mkCard({ state: 'stale' }), PHONE, []).ok, false)
    const badReceipts = claimCard(mkCard(), PHONE, 'not-an-array')
    assert.equal(badReceipts.ok, false)
    if (badReceipts.ok) return
    assert.match(badReceipts.error, /数组/)
  })
})

// =========================================================================== stale

describe('isStale：陈旧判定', () => {
  test('未超时 / 边界含等号 / 已超时', () => {
    const card = mkCard({ updatedAt: 1000 })
    const fresh = isStale(card, 4999, 4000)
    assert.equal(fresh.ok, true)
    if (!fresh.ok) return
    assert.equal(fresh.stale, false)
    assert.equal(fresh.ageMs, 3999)

    const boundary = isStale(card, 5000, 4000)
    assert.equal(boundary.ok, true)
    if (!boundary.ok) return
    assert.equal(boundary.stale, true)
    assert.equal(boundary.ageMs, 4000)

    const expired = isStale(card, 9000, 4000)
    assert.equal(expired.ok, true)
    if (!expired.ok) return
    assert.equal(expired.stale, true)
    assert.equal(expired.ageMs, 8000)
  })

  test('stale 态恒 true，archived 终态恒 false，未来时间戳不误判', () => {
    const staleCard = mkCard({ state: 'stale', updatedAt: 1000 })
    const s = isStale(staleCard, 1000, 100000)
    assert.equal(s.ok, true)
    if (!s.ok) return
    assert.equal(s.stale, true)

    const archived = mkCard({ state: 'archived', updatedAt: 1000 })
    const a = isStale(archived, 999999, 1)
    assert.equal(a.ok, true)
    if (!a.ok) return
    assert.equal(a.stale, false)

    const future = isStale(mkCard({ updatedAt: 5000 }), 1000, 1)
    assert.equal(future.ok, true)
    if (!future.ok) return
    assert.equal(future.stale, false)
    assert.equal(future.ageMs, 0)
  })

  test('非法 nowMs / ttlMs / 卡片一律 fail-open', () => {
    assert.equal(isStale(mkCard(), Number.NaN, 100).ok, false)
    assert.equal(isStale(mkCard(), -1, 100).ok, false)
    assert.equal(isStale(mkCard(), 1000, 0).ok, false)
    assert.equal(isStale(mkCard(), 1000, Number.POSITIVE_INFINITY).ok, false)
    assert.equal(isStale(null, 1000, 100).ok, false)
  })
})

// =========================================================================== 消毒

describe('字符串消毒', () => {
  test('title/source 的 ANSI、控制字符、换行被净化并折叠为单行', () => {
    const dirty = mkCard({
      title: '修\u001B[31m复登录\n跳转\u0007',
      source: 'co\u001B]0;evil\u0007dex',
    })
    const r = renderDeviceInbox([dirty], PHONE)
    assert.equal(r.ok, true)
    if (!r.ok) return
    const item = r.groups.needsMe[0]!
    assert.equal(item.title, '修复登录 跳转')
    assert.equal(item.source, 'codex')
  })

  test('id 去路径分隔符后校验白名单：合法清洗 / 危险形态拒绝', () => {
    const cleaned = mkCard({ id: 'a/b\\c' })
    const ok = renderDeviceInbox([cleaned], PHONE)
    assert.equal(ok.ok, true)
    if (!ok.ok) return
    assert.equal(ok.groups.needsMe[0]!.id, 'abc')

    // 以「.」开头（../ 穿越形态去掉斜杠后残留）不满足白名单 → 卡片被跳过
    const rejected = renderDeviceInbox([mkCard({ id: '../../etc' })], PHONE)
    assert.equal(rejected.ok, true)
    if (!rejected.ok) return
    assert.equal(rejected.total, 0)
    assert.equal(rejected.skipped, 1)
  })

  test('设备 label 消毒进入设备视图，非法设备 id 被拒', () => {
    const r = renderDeviceInbox([], { id: 'phone-a', kind: 'phone', label: '我的\n手机\u001B[2J' })
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.device.label, '我的 手机')
    // 斜杠被去掉后以「.」开头（穿越形态残留），白名单拒绝
    assert.equal(renderDeviceInbox([], '../../etc').ok, false)
  })
})
