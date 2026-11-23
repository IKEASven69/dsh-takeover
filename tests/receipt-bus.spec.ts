/**
 * 交接回执总线（0.3 旗舰5）回归：生成确定性 / 四格式导出 / 卡死三场景 /
 * 幂等合并 / JSONL 往返 / 消毒与 fail-open 失败路径。
 * 全程纯函数：不碰真实文件系统、不调模型、不写宿主存储。
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  makeReceipt,
  renderReceipt,
  detectStalls,
  mergeReceipts,
  appendLedgerLine,
  parseLedger,
  RECEIPT_ACTIONS,
  RECEIPT_FORMATS,
  STALL_CODES,
  type MakeReceiptParams,
  type Receipt,
} from '../src/receipt-bus.ts'

const CLOCK = (): Date => new Date('2026-11-24T10:00:00.000Z')
const FIXED_ID = (): string => 'r-1'

function makeOne(id: string, over: Partial<MakeReceiptParams> = {}): Receipt {
  const out = makeReceipt({
    cardId: 'card-1',
    who: 'alice',
    machine: 'host-a',
    reader: 'opencode',
    action: 'take',
    delivered: true,
    confirmed: true,
    ...over,
  }, { clock: CLOCK, idgen: () => id })
  if (!out.ok) assert.fail(out.error)
  return out.receipt
}

function okReceipt(over: Partial<MakeReceiptParams> = {}): Receipt {
  return makeOne('r-1', over)
}

describe('makeReceipt · 生成与消毒', () => {
  test('同参同 clock/idgen 两次生成逐字相同（确定性）', () => {
    const params: MakeReceiptParams = { cardId: 'card-1', who: 'alice', action: 'reply', delivered: true }
    const a = makeReceipt(params, { clock: CLOCK, idgen: FIXED_ID })
    const b = makeReceipt(params, { clock: CLOCK, idgen: FIXED_ID })
    assert.equal(a.ok, true)
    assert.equal(b.ok, true)
    assert.deepEqual(a, b)
  })

  test('缺省字段落 unknown / take / false，when 归一为 ISO8601', () => {
    const r = okReceipt({ who: undefined, machine: undefined, reader: undefined, action: undefined, delivered: undefined, confirmed: undefined, when: '2026-11-24T10:00:00Z' })
    assert.equal(r.who, 'unknown')
    assert.equal(r.machine, 'unknown')
    assert.equal(r.reader, 'unknown')
    assert.equal(r.action, 'take')
    assert.equal(r.delivered, false)
    assert.equal(r.confirmed, false)
    assert.equal(r.when, '2026-11-24T10:00:00.000Z')
    assert.deepEqual(r.dropped, [])
    assert.equal('resultRef' in r, false)
  })

  test('控制字符 / ANSI / 换行注入 / 超长串被净化并截断', () => {
    const r = okReceipt({
      who: 'a\u001B[31mb\u0007c\nd' + 'x'.repeat(400),
      dropped: ['../../etc/passwd', 'b', 'b', '', 'C:\\secret\\x'],
    })
    assert.equal(r.who.includes('\n'), false)
    assert.equal(r.who.includes('\u001B'), false)
    assert.equal(r.who.length <= 160, true)
    // 破坏性路径消毒：盘符/.. 段剔除，但保留后续相对路径段（不再是绝对路径即安全）
    assert.deepEqual(r.dropped, ['etc/passwd', 'b', 'secret/x'])
  })

  test('路径穿越在 cardId / resultRef 上被剔除', () => {
    const r = okReceipt({ cardId: '../../etc/passwd', resultRef: 'C:\\secret\\result' })
    assert.equal(r.cardId, 'etc/passwd')
    assert.equal(r.resultRef, 'secret/result')
  })

  test('非法 action / 抛错的 idgen / 非法时间全部 fail-open 不 throw', () => {
    assert.equal(makeReceipt({ cardId: 'c', action: 'send' }, { clock: CLOCK, idgen: FIXED_ID }).ok, false)
    assert.equal(makeReceipt({ cardId: 'c' }, { clock: CLOCK, idgen: () => { throw new Error('idgen boom') } }).ok, false)
    assert.equal(makeReceipt({ cardId: 'c', when: 'not-a-date' }, { clock: CLOCK, idgen: FIXED_ID }).ok, false)
  })

  test('闭集常量：action 三名 / format 四名 / 告警三码', () => {
    assert.deepEqual([...RECEIPT_ACTIONS], ['take', 'reply', 'archive'])
    assert.deepEqual([...RECEIPT_FORMATS], ['json', 'markdown', 'otlp', 'mcp-event'])
    assert.deepEqual([...STALL_CODES], ['goal_stalled', 'duplicate_delivery', 'confirm_timeout'])
  })
})

describe('renderReceipt · 四格式导出', () => {
  test('json：解析回来等于原 receipt', () => {
    const r = okReceipt({ resultRef: 'refs/heads/main' })
    const out = renderReceipt(r, 'json')
    assert.equal(out.ok, true)
    if (!out.ok) return
    assert.equal(out.format, 'json')
    assert.deepEqual(JSON.parse(out.text), r)
  })

  test('markdown：字段齐全且表格 / 代码注入被转义', () => {
    const r = okReceipt({ who: 'a|b`c<d>' })
    const out = renderReceipt(r, 'markdown')
    assert.equal(out.ok, true)
    if (!out.ok) return
    assert.ok(out.text.startsWith('### 交接回执'))
    assert.equal(out.text.includes('a|b`c<d>'), false)
    assert.equal(out.text.includes('\\|'), true)
    assert.equal(out.text.includes('&lt;d&gt;'), true)
    assert.equal(out.text.includes(r.cardId), true)
  })

  test('otlp：resourceLogs/logRecords 结构 + 纳秒时间 + 32/16 位 trace/span id', () => {
    const out = renderReceipt(okReceipt(), 'otlp')
    assert.equal(out.ok, true)
    if (!out.ok) return
    const obj = JSON.parse(out.text)
    const rec = obj.resourceLogs?.[0]?.scopeLogs?.[0]?.logRecords?.[0]
    assert.ok(rec)
    assert.equal(rec.traceId.length, 32)
    assert.equal(rec.spanId.length, 16)
    assert.equal(rec.timeUnixNano, String(BigInt(Date.parse('2026-11-24T10:00:00.000Z')) * 1_000_000n))
    const attr = rec.attributes.find((a: { key: string }) => a.key === 'receipt.card_id')
    assert.equal(attr.value.stringValue, 'card-1')
    assert.equal(obj.resourceLogs[0].resource.attributes[0].value.stringValue, 'dsh-takeover')
  })

  test('otlp：同 receipt 导出可复现（trace/span id 非随机）', () => {
    const r = okReceipt()
    const a = renderReceipt(r, 'otlp')
    const b = renderReceipt(r, 'otlp')
    assert.deepEqual(a, b)
  })

  test('mcp-event：JSON-RPC 2.0 通知信封 + data + _meta', () => {
    const out = renderReceipt(okReceipt(), 'mcp-event')
    assert.equal(out.ok, true)
    if (!out.ok) return
    const obj = JSON.parse(out.text)
    assert.equal(obj.jsonrpc, '2.0')
    assert.equal(obj.method, 'notifications/handoff/receipt')
    assert.equal(obj.params.event, 'handoff.receipt')
    assert.equal(obj.params.data.id, 'r-1')
    assert.equal(obj.params._meta.timestamp, '2026-11-24T10:00:00.000Z')
  })

  test('非法格式 / 坏 receipt 走 fail-open', () => {
    assert.equal(renderReceipt(okReceipt(), 'xml').ok, false)
    assert.equal(renderReceipt({}, 'json').ok, false)
  })
})

describe('detectStalls · 卡死三场景', () => {
  test('goal roundsStarted=0 超期（createdAt+阈值 与 deadlineAt 两种口径）', () => {
    const out = detectStalls([
      { id: 'c1', goal: { text: '修登录', roundsStarted: 0 }, createdAt: '2026-11-01T00:00:00Z' },
      { id: 'c2', goal: '等回复', roundsStarted: 0, deadlineAt: '2026-11-20T00:00:00Z' },
    ], [], { now: CLOCK })
    assert.equal(out.ok, true)
    if (!out.ok) return
    assert.deepEqual(out.warnings.map((w) => w.code), ['goal_stalled', 'goal_stalled'])
    assert.deepEqual(out.warnings.map((w) => w.cardId), ['c1', 'c2'])
  })

  test('重复投递：同 cardId 多条 delivered=true 聚合成一条告警', () => {
    const a = makeOne('r-a', { confirmed: true })
    const b = makeOne('r-b', { confirmed: true, action: 'reply' })
    const out = detectStalls([], [a, b], { now: CLOCK })
    assert.equal(out.ok, true)
    if (!out.ok) return
    assert.equal(out.warnings.length, 1)
    assert.equal(out.warnings[0]?.code, 'duplicate_delivery')
    assert.equal(out.warnings[0]?.count, 2)
    assert.deepEqual(out.warnings[0]?.receiptIds, ['r-a', 'r-b'])
  })

  test('confirm 超时：delivered=true 且 confirmed=false 超阈值', () => {
    const r = makeOne('r-old', { when: '2026-11-01T00:00:00Z', confirmed: false })
    const out = detectStalls([], [r], { now: CLOCK })
    assert.equal(out.ok, true)
    if (!out.ok) return
    assert.equal(out.warnings.length, 1)
    assert.equal(out.warnings[0]?.code, 'confirm_timeout')
    assert.equal(out.warnings[0]?.cardId, 'card-1')
  })

  test('健康现场零告警；坏卡 / 坏 receipt 跳过而非编造', () => {
    const r = makeOne('r-ok', { confirmed: true })
    const out = detectStalls(
      [{ id: 'c1', goal: 'done', roundsStarted: 2, createdAt: '2026-11-01T00:00:00Z' }, { id: '' } as never],
      [r],
      { now: CLOCK },
    )
    assert.equal(out.ok, true)
    if (!out.ok) return
    assert.deepEqual(out.warnings, [])
  })

  test('非数组输入 fail-open', () => {
    assert.equal(detectStalls('bad', [], { now: CLOCK }).ok, false)
  })
})

describe('mergeReceipts · 幂等合并', () => {
  test('同 id 去重、冲突保留 when 最新、排序可复现、二次合并幂等', () => {
    const old = makeOne('r1', { when: '2026-11-01T00:00:00Z', confirmed: false })
    const fresh = makeOne('r1', { when: '2026-11-20T00:00:00Z', confirmed: true })
    const other = makeOne('r3', { confirmed: true })
    const first = mergeReceipts([old, other], [fresh])
    assert.equal(first.ok, true)
    if (!first.ok) return
    assert.equal(first.receipts.length, 2)
    assert.equal(first.receipts.find((r) => r.id === 'r1')?.confirmed, true)
    const second = mergeReceipts(first.receipts, [])
    assert.equal(second.ok, true)
    if (!second.ok) return
    assert.deepEqual(second, first)
    const swapped = mergeReceipts([fresh], [old, other])
    assert.deepEqual(swapped, first)
  })

  test('when 相同时后输入者胜', () => {
    const a = makeOne('r1', { who: 'alice' })
    const b = makeOne('r1', { who: 'bob' })
    const merged = mergeReceipts([a], [b])
    assert.equal(merged.ok, true)
    if (!merged.ok) return
    assert.equal(merged.receipts[0]?.who, 'bob')
  })

  test('非数组 / 坏回执 fail-open', () => {
    assert.equal(mergeReceipts({}, []).ok, false)
    assert.equal(mergeReceipts([{}], []).ok, false)
  })
})

describe('JSONL 台账 · appendLedgerLine / parseLedger', () => {
  test('追加单行 + 解析往返逐字一致', () => {
    const r = okReceipt({ resultRef: 'refs/heads/main', dropped: ['lost.txt'] })
    const line = appendLedgerLine(r)
    assert.equal(line.ok, true)
    if (!line.ok) return
    assert.equal(line.line.endsWith('\n'), true)
    const parsed = parseLedger(line.line)
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.skipped, 0)
    assert.deepEqual(parsed.receipts, [r])
  })

  test('坏行 / 非字符串行跳过并计数，空行忽略', () => {
    const parsed = parseLedger([JSON.stringify(okReceipt()), '{bad', '', '{"id":""}', 42])
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.equal(parsed.receipts.length, 1)
    assert.equal(parsed.skipped, 3)
  })

  test('追加拒绝换行注入 / 超长行 / 坏 JSON', () => {
    assert.equal(appendLedgerLine('{"a":1}\n{"b":2}').ok, false)
    assert.equal(appendLedgerLine('x'.repeat(9000)).ok, false)
    assert.equal(appendLedgerLine('{bad').ok, false)
  })

  test('parseLedger 非字符串/数组输入 fail-open', () => {
    assert.equal(parseLedger({}).ok, false)
  })
})
