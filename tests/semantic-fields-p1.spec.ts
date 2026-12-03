/**
 * 0.3-P1 语义字段回归（PLAN-0.3 §四 P1 四项；铁律：只加字段不改协议，读侧对未知字段零破坏）：
 * - ① P1a 信任与时效随卡：extras.trust(candidate|verified|disputed|superseded) + validUntil +
 *   evidence[]；absorb 只落 verified，其余如实记 refused 原因；
 * - ② P1b 跨 agent 通信元数据：returnTo / accepts / returns / priority / timeout 进 extras；
 * - ③ P1c 浏览器现场元数据：登录门站点 + 置信度 certain/likely + 交回备注；
 *   红线 = 不存 cookie（凭据形态键一律剥离，值绝不回显）、不驱动浏览器（解析端纯静态读）；
 * - ④ P1d 记忆治理签收策略：contributor/consumer 分离、reviewBeforeInject、版本+来源可审计
 *   （只做签收策略字段与 absorb 过滤，不建新存储）。
 * 全部零真实密钥 / 零真实本机路径 / 零真实会话 id；临时目录，不碰真实用户目录。
 */
import assert from 'node:assert/strict'
import test, { describe } from 'node:test'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  AGENT_PRIORITIES,
  BROWSER_GATE_CONFIDENCES,
  HANDOFF_CARD_VERSION,
  SEMANTIC_EXTRA_KEYS,
  TRUST_LEVELS,
  parseAgentCommMeta,
  parseBrowserScene,
  parseGovernanceMeta,
  parseHandoffCard,
  parseTrustMeta,
  parseValidUntilMs,
  serializeHandoffCard,
  validateHandoffCard,
  type HandoffCardV1,
} from '../src/handoff-schema.ts'
import { TRUSTS } from '../src/memory-drift.ts'
import { consumerMatchesTarget, evaluateAbsorbGate, absorbCard } from '../src/absorb.ts'
import { inboxLoad } from '../src/tools.ts'
import { pushMemoryCard, registerMemoryTool, type MemorySourceRow } from '../src/memory.ts'
import { readLifecycleEvents } from '../src/lifecycle.ts'
import { generateId, parseCardLenient, writeCard, type Card } from '@agent-handoff/core'

// --------------------------------------------------------------------------- 公共夹具

function makeV1Card(overrides: Partial<HandoffCardV1> = {}): HandoffCardV1 {
  return {
    version: HANDOFF_CARD_VERSION,
    id: 'card-p1a',
    createdAt: '2026-11-28T09:00:00.000Z',
    source: { harness: 'dsh', sessionId: 'sess-p1', machine: 'box-p1' },
    sections: {
      goal: 'P1 语义字段卡',
      files: '',
      done: '',
      remaining: '',
      stopped: '',
      warnings: '',
    },
    extras: {},
    ...overrides,
  }
}

function violationsAt(violations: Array<{ path: string; rule: string }>, path: string): string[] {
  return violations.filter((v) => v.path === path).map((v) => v.rule)
}

/** 全树内容指纹（relPath 正斜杠 → sha256）：拒绝路径零写盘断言的基准 */
function treeMap(root: string): Map<string, string> {
  const out = new Map<string, string>()
  const walk = (rel: string): void => {
    let entries: string[]
    try {
      entries = readdirSync(join(root, rel))
    } catch {
      return
    }
    for (const e of entries) {
      const child = rel === '' ? e : `${rel}/${e}`
      const st = statSync(join(root, child))
      if (st.isDirectory()) walk(child)
      else out.set(child.split('\\').join('/'), createHash('sha256').update(readFileSync(join(root, child))).digest('hex'))
    }
  }
  walk('')
  return out
}

const fakeRow = (over: Partial<MemorySourceRow>): MemorySourceRow => ({
  key: 'claude-user', agent: 'Claude Code', path: '/fake/CLAUDE.md', exists: true,
  bytes: 100, mtime: '2026-10-01T00:00:00.000Z', preview: '偏好 bun', ...over,
})

/** 手工造一张 memory 轴真卡进 pending/ 并取件归档（两步语义第一步），返回卡 id。
 * extras 由调用方定制（trust/governance/browserScene 等 P1 字段经真实 YAML 往返）。 */
function makeArchivedCardWithExtras(handoff: string, extras: Record<string, unknown>, lines: string[] = ['偏好 bun。', '测试先写。']): string {
  const id = generateId()
  const card: Card = {
    handoff: 1,
    id,
    from: { agent: 'dsh', session: 'sess-test', title: 'P1 测试记忆卡' },
    to: 'any',
    project: '',
    cwd: '',
    pushed_at: '2026-11-28T00:00:00.000Z',
    git: { branch: '', changed: [] },
    tasks: [],
    sections: {
      goal: '记忆快照交接（P1 测试）',
      files: '',
      done: '',
      remaining: '吸收',
      stopped: '',
      warnings: '',
      suggested: `## /tmp/p1-fixture/CLAUDE.md\n\n${lines.join('\n')}`,
    },
    extras: { axis: 'memory', payload: 'files', ...extras },
  }
  writeCard(card, handoff)
  const load = inboxLoad(id, { dir: handoff })
  assert.equal(load.ok, true, `测试卡取件失败：${load.ok ? '' : JSON.stringify(load.error)}`)
  return id
}

// =========================================================================== 闭集与一致性

describe('P1 闭集与跨模块一致性', () => {
  test('信任态闭集与 memory-drift TRUSTS 同值同序（两模块各自立约不漂移）', () => {
    assert.deepEqual([...TRUST_LEVELS], ['candidate', 'verified', 'disputed', 'superseded'])
    assert.deepEqual([...TRUST_LEVELS], [...TRUSTS])
  })

  test('优先级与登录门置信度闭集内容正确', () => {
    assert.deepEqual([...AGENT_PRIORITIES], ['low', 'normal', 'high', 'urgent'])
    assert.deepEqual([...BROWSER_GATE_CONFIDENCES], ['certain', 'likely'])
  })

  test('SEMANTIC_EXTRA_KEYS：十个键名与 PLAN 文本一致（单一出处）', () => {
    assert.deepEqual(Object.keys(SEMANTIC_EXTRA_KEYS).sort(), [
      'accepts', 'browserScene', 'evidence', 'governance', 'priority',
      'returnTo', 'returns', 'timeout', 'trust', 'validUntil',
    ].sort())
  })
})

// =========================================================================== P1a 数据面

describe('P1a 信任与时效（解析 + conformance + round-trip）', () => {
  test('parseTrustMeta：健康三字段全规范；全缺席 = meta undefined（旧卡零破坏）', () => {
    const full = parseTrustMeta({ trust: 'verified', validUntil: '2026-12-31T00:00:00.000Z', evidence: ['复核人：甲', '复核单：b-7'] })
    assert.equal(full.ok, true)
    if (!full.ok) return
    assert.deepEqual(full.issues, [])
    assert.equal(full.meta?.trust, 'verified')
    assert.equal(full.meta?.validUntil, '2026-12-31T00:00:00.000Z')
    assert.deepEqual(full.meta?.evidence, ['复核人：甲', '复核单：b-7'])
    const none = parseTrustMeta({})
    assert.equal(none.ok, true)
    if (!none.ok) return
    assert.equal(none.meta, undefined)
    assert.deepEqual(none.issues, [])
  })

  test('parseTrustMeta：epoch 数字 validUntil 保留；非字符串 trust / 坏 validUntil 丢弃并如实标注', () => {
    const epoch = parseTrustMeta({ validUntil: 1790000000000 })
    assert.equal(epoch.ok, true)
    if (!epoch.ok) return
    assert.equal(epoch.meta?.validUntil, 1790000000000)
    const bad = parseTrustMeta({ trust: 42, validUntil: { not: 'a time' } })
    assert.equal(bad.ok, true)
    if (!bad.ok) return
    assert.equal(bad.meta, undefined)
    assert.ok(bad.issues.some((n) => n.includes('extras.trust')))
    assert.ok(bad.issues.some((n) => n.includes('extras.validUntil')))
  })

  test('parseValidUntilMs：ISO / epoch 可解析；纯噪声回 null（不瞎判）', () => {
    assert.equal(parseValidUntilMs('2026-12-31T00:00:00.000Z'), Date.parse('2026-12-31T00:00:00.000Z'))
    assert.equal(parseValidUntilMs(1790000000000), 1790000000000)
    assert.equal(parseValidUntilMs('明天下午'), null)
    assert.equal(parseValidUntilMs(undefined), null)
    assert.equal(parseValidUntilMs(Number.NaN), null)
  })

  test('conformance：闭集外 trust / 坏 validUntil / 非数组 evidence 逐项标违规', () => {
    const conformance = validateHandoffCard(makeV1Card({
      extras: { trust: 'bogus', validUntil: '下周三', evidence: '不是数组', timeout: -5 },
    }))
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.equal(conformance.valid, false)
    assert.ok(violationsAt(conformance.violations, 'extras.trust').includes('closedSet'))
    assert.ok(violationsAt(conformance.violations, 'extras.validUntil').includes('format'))
    assert.ok(violationsAt(conformance.violations, 'extras.evidence').includes('type'))
    assert.ok(violationsAt(conformance.violations, 'extras.timeout').includes('type'))
  })

  test('conformance：健康 P1 卡 valid=true；无语义字段的旧卡零新增违规（读侧零破坏）', () => {
    const healthy = validateHandoffCard(makeV1Card({
      extras: {
        trust: 'candidate', validUntil: 1790000000000, evidence: ['出处'],
        returnTo: 'codex:session-1', accepts: 'handoff.reply.v1', returns: 'handoff.result.v1',
        priority: 'high', timeout: 30000,
        browserScene: { sites: [{ site: 'example.invalid', confidence: 'likely', handbackNote: '需重新登录' }] },
        governance: { contributor: 'Claude Code', consumer: 'codex', reviewBeforeInject: false, memoryVersion: '2026-11-28T00:00:00.000Z', sources: ['/tmp/p1-fixture/CLAUDE.md'] },
      },
    }))
    assert.equal(healthy.ok, true)
    if (!healthy.ok) return
    assert.equal(healthy.valid, true)
    assert.deepEqual(healthy.violations, [])
    const legacy = validateHandoffCard(makeV1Card())
    assert.equal(legacy.ok, true)
    if (!legacy.ok) return
    assert.equal(legacy.valid, true)
    assert.ok(!legacy.violations.some((v) => v.path.startsWith('extras.')))
  })

  test('v1 卡 round-trip：P1 全字段经确定性序列化保真', () => {
    const card = makeV1Card({
      extras: {
        trust: 'disputed', validUntil: '2027-01-01T00:00:00.000Z', evidence: ['争议单：d-3'],
        returnTo: 'claude:9', accepts: 's1', returns: 's2', priority: 'urgent', timeout: 1200,
        browserScene: { sites: [{ site: 'a.example.invalid', confidence: 'certain' }], note: '整体需交回' },
        governance: { contributor: 'Codex CLI', reviewBeforeInject: true, memoryVersion: 'v9', sources: ['/tmp/x.md'] },
      },
    })
    const serialized = serializeHandoffCard(card)
    assert.equal(serialized.ok, true)
    if (!serialized.ok) return
    const parsed = parseHandoffCard(JSON.parse(serialized.json))
    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.deepEqual(parsed.card, card)
  })
})

// =========================================================================== P1b 数据面

describe('P1b 跨 agent 通信元数据', () => {
  test('parseAgentCommMeta：五字段规范；timeout 非正数/非数字丢弃并如实标注', () => {
    const good = parseAgentCommMeta({ returnTo: 'codex:session-9', accepts: 'handoff.reply.v1', returns: 'handoff.result.v1', priority: 'high', timeout: 45000 })
    assert.equal(good.ok, true)
    if (!good.ok) return
    assert.deepEqual(good.meta, { returnTo: 'codex:session-9', accepts: 'handoff.reply.v1', returns: 'handoff.result.v1', priority: 'high', timeout: 45000 })
    const bad = parseAgentCommMeta({ returnTo: 7, timeout: 0 })
    assert.equal(bad.ok, true)
    if (!bad.ok) return
    assert.equal(bad.meta, undefined)
    assert.ok(bad.issues.some((n) => n.includes('extras.returnTo')))
    assert.ok(bad.issues.some((n) => n.includes('extras.timeout')))
    const negative = parseAgentCommMeta({ timeout: -1 })
    assert.equal(negative.ok, true)
    if (!negative.ok) return
    assert.equal(negative.meta, undefined)
    assert.ok(negative.issues.some((n) => n.includes('正数')))
  })

  test('conformance：priority 闭集外 / returnTo 路径穿越标违规', () => {
    const conformance = validateHandoffCard(makeV1Card({
      extras: { priority: 'asap', returnTo: '../../elsewhere' },
    }))
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.equal(conformance.valid, false)
    assert.ok(violationsAt(conformance.violations, 'extras.priority').includes('closedSet'))
    assert.ok(violationsAt(conformance.violations, 'extras.returnTo').includes('traversal'))
  })
})

// =========================================================================== P1c 数据面（红线：不存 cookie、不驱动浏览器）

describe('P1c 浏览器现场元数据（cookie 红线）', () => {
  test('parseBrowserScene：白名单字段全规范；置信度保留原值（闭集判定归 conformance）', () => {
    const r = parseBrowserScene({
      browserScene: {
        sites: [
          { site: 'portal.example.invalid', confidence: 'certain', handbackNote: '登录门在 SSO，交回需重登' },
          { site: 'wiki.example.invalid', confidence: 'likely' },
        ],
        note: '两站都要现场',
      },
    })
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.deepEqual(r.issues, [])
    assert.equal(r.meta?.sites.length, 2)
    assert.equal(r.meta?.sites[0]?.handbackNote, '登录门在 SSO，交回需重登')
    assert.equal(r.meta?.note, '两站都要现场')
  })

  test('红线：场景级与条目级的 cookie/凭据形态键一律剥离，值绝不回显', () => {
    const SECRET = 'SID=super-secret-cookie-value-DO-NOT-ECHO'
    const r = parseBrowserScene({
      browserScene: {
        cookie: SECRET,
        sites: [{ site: 'portal.example.invalid', confidence: 'certain', sessionToken: SECRET, extraKey: '随意键' }],
      },
    })
    assert.equal(r.ok, true)
    if (!r.ok) return
    const text = JSON.stringify(r)
    assert.ok(!text.includes(SECRET), '红线剥离绝不能把值带回任何输出')
    assert.ok(r.issues.some((n) => n.includes('红线拦截') && n.includes('browserScene.cookie')))
    assert.ok(r.issues.some((n) => n.includes('红线拦截') && n.includes('sessionToken')))
    assert.ok(r.issues.some((n) => n.includes('不在白名单') && n.includes('extraKey')))
    assert.equal(r.meta?.sites.length, 1)
    assert.equal(r.meta?.sites[0]?.site, 'portal.example.invalid')
    assert.equal((r.meta?.sites[0] as unknown as Record<string, unknown>)['sessionToken'], undefined)
  })

  test('红线：坏站点条目跳过、site 缺失不伪造；conformance 对凭据键标 closedSet 红线违规', () => {
    const r = parseBrowserScene({ browserScene: { sites: [{ confidence: 'certain' }, '不是对象', { site: '  ', confidence: 'likely' }] } })
    assert.equal(r.ok, true)
    if (!r.ok) return
    assert.equal(r.meta, undefined)
    assert.ok(r.issues.filter((n) => n.includes('跳过')).length >= 2)
    const conformance = validateHandoffCard(makeV1Card({
      extras: { browserScene: { sites: [{ site: 'a.invalid', confidence: 'maybe', sessionToken: 'x' }] } },
    }))
    assert.equal(conformance.ok, true)
    if (!conformance.ok) return
    assert.equal(conformance.valid, false)
    assert.ok(violationsAt(conformance.violations, 'extras.browserScene.sites[0].confidence').includes('closedSet'))
    assert.ok(violationsAt(conformance.violations, 'extras.browserScene.sites[0].sessionToken').includes('closedSet'))
  })
})

// =========================================================================== P1d 数据面

describe('P1d 记忆治理签收策略（解析）', () => {
  test('parseGovernanceMeta：五字段规范；reviewBeforeInject 非布尔丢弃、未知键如实丢弃', () => {
    const good = parseGovernanceMeta({
      governance: { contributor: 'Claude Code', consumer: 'codex', reviewBeforeInject: true, memoryVersion: '2026-11-28T00:00:00.000Z', sources: ['/tmp/a.md'] },
    })
    assert.equal(good.ok, true)
    if (!good.ok) return
    assert.deepEqual(good.issues, [])
    assert.equal(good.meta?.reviewBeforeInject, true)
    assert.equal(good.meta?.consumer, 'codex')
    const bad = parseGovernanceMeta({ governance: { reviewBeforeInject: 'yes', cookie: 'x', whatever: 1, sources: [42] } })
    assert.equal(bad.ok, true)
    if (!bad.ok) return
    assert.equal(bad.meta, undefined)
    assert.ok(bad.issues.some((n) => n.includes('reviewBeforeInject') && n.includes('布尔')))
    assert.ok(bad.issues.some((n) => n.includes('红线拦截')))
    assert.ok(bad.issues.some((n) => n.includes('whatever')))
    assert.ok(bad.issues.some((n) => n.includes('sources[0]')))
  })
})

// =========================================================================== absorb 签收策略闸（纯函数）

describe('evaluateAbsorbGate：trust 只落 verified + 时效 + 复核 + consumer', () => {
  const CTX = { targetKey: 'claude-user', nowMs: 1790000000000 }

  test('字段全缺席 = 旧卡零破坏放行（trust 不带出）；extras 坏形态 fail-open 放行', () => {
    const legacy = evaluateAbsorbGate({}, CTX)
    assert.equal(legacy.ok, true)
    if (!legacy.ok || !legacy.allowed) return assert.fail('旧卡必须放行')
    assert.equal(legacy.trust, undefined)
    const garbage = evaluateAbsorbGate(null, CTX)
    assert.equal(garbage.ok, true)
    if (!garbage.ok || !garbage.allowed) return assert.fail('闸解析不出必须 fail-open 放行')
    assert.ok(garbage.notes.length > 0, '放行要附注如实说明')
  })

  test('candidate / disputed / superseded / 闭集外值一律拒绝，原因逐条如实', () => {
    for (const [trust, fragment] of [
      ['candidate', '候选内容未经核实'],
      ['disputed', '内容有争议'],
      ['superseded', '已被取代'],
      ['bogus', '不在闭集'],
    ] as const) {
      const gate = evaluateAbsorbGate({ trust }, CTX)
      assert.equal(gate.ok, true)
      if (!gate.ok) continue
      assert.equal(gate.allowed, false, `trust=${trust} 必须拒绝`)
      assert.ok(gate.refused.some((r) => r.includes('只落 verified') && r.includes(fragment)), `trust=${trust} 拒绝原因要具体`)
    }
    // verified 放行并带证据计数
    const okGate = evaluateAbsorbGate({ trust: 'verified', evidence: ['a', 'b'] }, CTX)
    assert.equal(okGate.ok, true)
    if (!okGate.ok || !okGate.allowed) return assert.fail('verified 必须放行')
    assert.equal(okGate.trust, 'verified')
    assert.equal(okGate.evidenceCount, 2)
  })

  test('validUntil：已过（ISO 串与 epoch 数字）拒绝；未到放行；解析不出不瞎拦只附注', () => {
    const pastIso = evaluateAbsorbGate({ validUntil: '2026-01-01T00:00:00.000Z' }, CTX)
    assert.equal(pastIso.ok, true)
    if (!pastIso.ok || pastIso.allowed) return assert.fail('过期 ISO 必须拒绝')
    assert.ok(pastIso.refused.some((r) => r.includes('validUntil') && r.includes('有效期')))
    const pastEpoch = evaluateAbsorbGate({ validUntil: 1789999999999 }, CTX)
    assert.equal(pastEpoch.ok, true)
    if (!pastEpoch.ok || pastEpoch.allowed) return assert.fail('过期 epoch 必须拒绝')
    const future = evaluateAbsorbGate({ validUntil: 1790000000001 }, CTX)
    assert.equal(future.ok, true)
    if (!future.ok || !future.allowed) return assert.fail('未到期必须放行')
    const unparseable = evaluateAbsorbGate({ validUntil: '感恩节之后' }, CTX)
    assert.equal(unparseable.ok, true)
    if (!unparseable.ok || !unparseable.allowed) return assert.fail('解析不出的时效不瞎拦')
    assert.ok(unparseable.notes.some((n) => n.includes('不判过期')))
  })

  test('governance：reviewBeforeInject=true 拒绝机器直落；consumer 不符拒绝、按键/族/any 匹配放行', () => {
    const review = evaluateAbsorbGate({ governance: { reviewBeforeInject: true } }, CTX)
    assert.equal(review.ok, true)
    if (!review.ok || review.allowed) return assert.fail('reviewBeforeInject=true 必须拒绝')
    assert.ok(review.refused.some((r) => r.includes('人工复核')))
    const mismatch = evaluateAbsorbGate({ governance: { consumer: 'codex' } }, CTX)
    assert.equal(mismatch.ok, true)
    if (!mismatch.ok || mismatch.allowed) return assert.fail('consumer=codex 对 claude-user 目标必须拒绝')
    assert.ok(mismatch.refused.some((r) => r.includes('contributor/consumer 分离')))
    for (const consumer of ['claude', 'claude-user', 'CLAUDE', 'any', '*', '']) {
      const gate = evaluateAbsorbGate({ governance: { consumer } }, CTX)
      assert.equal(gate.ok, true)
      if (!gate.ok) continue
      assert.equal(gate.allowed, true, `consumer=${consumer} 必须放行`)
    }
  })

  test('consumerMatchesTarget：键 / 族（hippo-db→hippo）/ any 全通，异族拒', () => {
    assert.equal(consumerMatchesTarget('codex', 'claude-user'), false)
    assert.equal(consumerMatchesTarget('claude', 'claude-user'), true)
    assert.equal(consumerMatchesTarget('claude-user', 'claude-user'), true)
    assert.equal(consumerMatchesTarget('hippo', 'hippo-db'), true)
    assert.equal(consumerMatchesTarget('any', 'hippo-db'), true)
    assert.equal(consumerMatchesTarget('', 'zcode-user'), true)
  })

  test('多原因叠加：disputed + 过时效 + consumer 不符三条全列出（不短路）', () => {
    const gate = evaluateAbsorbGate({
      trust: 'disputed',
      validUntil: '2026-01-01T00:00:00.000Z',
      governance: { consumer: 'codex', reviewBeforeInject: true },
    }, CTX)
    assert.equal(gate.ok, true)
    if (!gate.ok || gate.allowed) return assert.fail('叠加违规必须拒绝')
    assert.ok(gate.refused.length >= 4, `应四条全列，实得 ${gate.refused.length}`)
  })
})

// =========================================================================== absorb 集成（真实卡经 pending→archived→absorb 全链）

describe('absorb 集成：签收策略闸贯穿真实落盘链', () => {
  test('trust=candidate：confirm:true 也拒绝，原因如实、零写盘、无 absorbed-write 留痕', () => {
    const sourceHome = mkdtempSync(join(tmpdir(), 'dsh-p1-src-'))
    const home = mkdtempSync(join(tmpdir(), 'dsh-p1-dst-'))
    const handoff = mkdtempSync(join(tmpdir(), 'dsh-p1-handoff-'))
    try {
      const id = makeArchivedCardWithExtras(handoff, { trust: 'candidate', evidence: ['还没核'] })
      const before = treeMap(home)
      const eventsBefore = readLifecycleEvents(handoff).filter((e) => e.reason === 'absorbed-write').length
      const r = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
      assert.equal(r.ok, false, 'candidate 必须被签收策略闸拒绝')
      if (r.ok) return
      assert.match(r.error, /只落 verified/)
      assert.match(r.error, /候选内容未经核实/)
      assert.match(r.error, /未写任何盘/)
      assert.match(r.error, /还没核/, '闸附注（卡面证据说明）如实带出')
      assert.deepEqual(treeMap(home), before, '拒绝路径不得写任何盘')
      assert.equal(readLifecycleEvents(handoff).filter((e) => e.reason === 'absorbed-write').length, eventsBefore)
    } finally {
      rmSync(sourceHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
      rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
      rmSync(handoff, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  test('trust=verified + 未来 validUntil：放行落盘，结果带 trust 与证据计数；过时效卡拒绝', () => {
    const home = mkdtempSync(join(tmpdir(), 'dsh-p1-dst2-'))
    const handoff = mkdtempSync(join(tmpdir(), 'dsh-p1-handoff2-'))
    try {
      const id = makeArchivedCardWithExtras(handoff, {
        trust: 'verified',
        validUntil: '2099-01-01T00:00:00.000Z',
        evidence: ['复核人：甲', '复核单：b-7'],
        governance: { contributor: 'Claude Code', memoryVersion: '2026-11-28T00:00:00.000Z', sources: ['/tmp/p1-fixture/CLAUDE.md'] },
      })
      const r = absorbCard({ id, target: 'claude-user', confirm: true }, { dir: handoff, home })
      assert.equal(r.ok, true, `verified 卡应放行：${r.ok ? '' : r.error}`)
      if (!r.ok || 'sidecar' in r) return
      assert.equal(r.trust, 'verified')
      assert.match(r.detail, /trust=verified/)
      assert.match(r.detail, /evidence 2 条/)
      const target = join(home, '.claude', 'CLAUDE.md')
      assert.ok(readFileSync(target, 'utf-8').includes('偏好 bun。'), '条目应已落盘')
      // 过时效的卡：即使 trust=verified 也拒绝（时效独立生效）
      const stale = makeArchivedCardWithExtras(handoff, { trust: 'verified', validUntil: '2020-01-01T00:00:00.000Z' })
      const r2 = absorbCard({ id: stale, target: 'claude-user', confirm: true }, { dir: handoff, home })
      assert.equal(r2.ok, false, '过时效卡必须拒绝')
      if (!r2.ok) assert.match(r2.error, /validUntil/)
    } finally {
      rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
      rmSync(handoff, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  test('reviewBeforeInject=true 与 consumer 不符：各自如实拒绝；无策略字段的旧卡照常吸收（零破坏回归）', () => {
    const home = mkdtempSync(join(tmpdir(), 'dsh-p1-dst3-'))
    const handoff = mkdtempSync(join(tmpdir(), 'dsh-p1-handoff3-'))
    try {
      const reviewId = makeArchivedCardWithExtras(handoff, { governance: { reviewBeforeInject: true, contributor: 'Claude Code' } })
      const r1 = absorbCard({ id: reviewId, target: 'claude-user', confirm: true }, { dir: handoff, home })
      assert.equal(r1.ok, false, 'reviewBeforeInject=true 必须拒绝')
      if (!r1.ok) assert.match(r1.error, /人工复核/)

      const consumerId = makeArchivedCardWithExtras(handoff, { governance: { consumer: 'codex', contributor: 'Codex CLI' } })
      const r2 = absorbCard({ id: consumerId, target: 'claude-user', confirm: true }, { dir: handoff, home })
      assert.equal(r2.ok, false, 'consumer=codex 必须拒绝')
      if (!r2.ok) assert.match(r2.error, /分离/)

      // 旧卡（无 governance/trust）行为不变
      const legacyId = makeArchivedCardWithExtras(handoff, {})
      const r3 = absorbCard({ id: legacyId, target: 'claude-user', confirm: true }, { dir: handoff, home })
      assert.equal(r3.ok, true, `无策略字段旧卡必须照常吸收：${r3.ok ? '' : r3.error}`)
      if (!r3.ok || 'sidecar' in r3) return
      assert.equal(r3.trust, undefined, '旧卡不带 trust 字段')
      assert.ok(readFileSync(join(home, '.claude', 'CLAUDE.md'), 'utf-8').includes('测试先写。'))
    } finally {
      rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
      rmSync(handoff, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  test('hippo-db 目标同闸：trust=candidate 在侧车定位之前就如实拒绝（零 CLI 依赖）', () => {
    const handoff = mkdtempSync(join(tmpdir(), 'dsh-p1-handoff4-'))
    try {
      const id = makeArchivedCardWithExtras(handoff, { trust: 'superseded' })
      const r = absorbCard({ id, target: 'hippo-db', confirm: true }, { dir: handoff })
      assert.equal(r.ok, false, 'superseded 必须拒绝')
      if (!r.ok) {
        assert.match(r.error, /只落 verified/)
        assert.match(r.error, /已被取代/)
        assert.match(r.error, /hippo-db/, '拒绝文案带目标名')
      }
    } finally {
      rmSync(handoff, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })
})

// =========================================================================== P1 生产端（memory.ts 出卡随卡）

describe('memory 出卡：governance 恒章 + trust/validUntil/evidence 显式随卡', () => {
  test('缺省出卡：extras.governance 恒在（contributor/memoryVersion/reviewBeforeInject:false/sources），不冒充 trust', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'dsh-p1-push-'))
    try {
      const scan = (): MemorySourceRow[] => [fakeRow({ path: join(tmp, 'a.md') })]
      const r = pushMemoryCard({}, { scan, dir: tmp })
      assert.equal(r.ok, true)
      if (!r.ok) return
      const card = parseCardLenient(readFileSync(join(tmp, 'pending', `${r.id}.md`), 'utf-8'), { filename: `${r.id}.md` })
      const extras = card.extras as Record<string, unknown>
      const gov = extras['governance'] as Record<string, unknown>
      assert.ok(gov, 'governance 应恒章随卡')
      assert.equal(gov['contributor'], 'Claude Code')
      assert.equal(gov['reviewBeforeInject'], false)
      assert.equal(typeof gov['memoryVersion'], 'string')
      assert.ok((gov['memoryVersion'] as string).length > 0)
      assert.deepEqual(gov['sources'], [join(tmp, 'a.md')])
      assert.equal(extras['trust'], undefined, '未核验不出卡方不得冒充 trust')
      assert.equal(extras['axis'], 'memory')
    } finally {
      rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  test('显式盖章：trust/validUntil/evidence/consumer/reviewBeforeInject 全部经 YAML 往返保真', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'dsh-p1-push2-'))
    try {
      const scan = (): MemorySourceRow[] => [fakeRow({ path: join(tmp, 'a.md') })]
      const r = pushMemoryCard({
        trust: 'verified',
        validUntil: '2099-01-01T00:00:00.000Z',
        evidence: ['复核人：甲', 42 as unknown as string, '  ', '复核单：b-7'],
        consumer: 'codex',
        reviewBeforeInject: false,
      }, { scan, dir: tmp })
      assert.equal(r.ok, true)
      if (!r.ok) return
      const card = parseCardLenient(readFileSync(join(tmp, 'pending', `${r.id}.md`), 'utf-8'), { filename: `${r.id}.md` })
      const extras = card.extras as Record<string, unknown>
      assert.equal(extras['trust'], 'verified')
      assert.equal(extras['validUntil'], '2099-01-01T00:00:00.000Z')
      assert.deepEqual(extras['evidence'], ['复核人：甲', '复核单：b-7'], '非字符串项与空白项被如实过滤')
      const gov = extras['governance'] as Record<string, unknown>
      assert.equal(gov['consumer'], 'codex')
      // 造的卡直接走签收策略闸（复核闸对显式 true 生效的闭环验证在 absorb 集成已测）
      const gate = evaluateAbsorbGate(extras, { targetKey: 'codex-user', nowMs: Date.now() })
      assert.equal(gate.ok, true)
      if (!gate.ok || !gate.allowed) return assert.fail('verified + 未到期 + consumer=codex 对 codex-user 目标必须放行')
      assert.equal(gate.trust, 'verified')
    } finally {
      rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  test('非法盖章如实拒绝出卡：闭集外 trust / 解析不出的 validUntil', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'dsh-p1-push3-'))
    try {
      const scan = (): MemorySourceRow[] => [fakeRow({ path: join(tmp, 'a.md') })]
      const r1 = pushMemoryCard({ trust: 'kinda-verified' }, { scan, dir: tmp })
      assert.equal(r1.ok, false, '闭集外 trust 必须拒绝出卡')
      if (!r1.ok) assert.match(r1.error, /闭集/)
      const r2 = pushMemoryCard({ validUntil: '下周二' }, { scan, dir: tmp })
      assert.equal(r2.ok, false, '解析不出的 validUntil 必须拒绝出卡')
      if (!r2.ok) assert.match(r2.error, /ISO8601/)
    } finally {
      rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  test('handoff_memory 工具面：push 直通 P1 签收策略入参（既有 action，不新增工具名）', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'dsh-p1-tool-'))
    process.env['HANDOFF_HOME'] = tmp
    // 工具面 execute 的扫描走真实 homedir——临时 USERPROFILE / HOME 指向临时 home（os.homedir() 在 win32 读
    // USERPROFILE、在 POSIX 读 HOME），保证确定性且不碰真实记忆
    const realUserProfile = process.env['USERPROFILE']
    const realHome = process.env['HOME']
    process.env['USERPROFILE'] = tmp
    process.env['HOME'] = tmp
    try {
      mkdirSync(join(tmp, '.claude'), { recursive: true })
      writeFileSync(join(tmp, '.claude', 'CLAUDE.md'), '偏好 bun。\n', 'utf-8')
      const registered: Array<{ name: string; execute: (a: unknown) => Promise<unknown> }> = []
      const ctx = { tools: { register: (def: { name: string; execute: (a: unknown) => Promise<unknown> }): void => { registered.push(def) } }, logger: { info: (): void => {} } }
      registerMemoryTool(ctx as never)
      const def = registered[0]
      assert.ok(def, '工具未注册')
      const out = (await def.execute({
        action: 'push',
        keys: ['claude-user'],
        trust: 'candidate',
        validUntil: '2099-01-01T00:00:00.000Z',
        evidence: ['待复核'],
        consumer: 'codex',
        reviewBeforeInject: true,
      })) as { ok: boolean; id?: string; error?: unknown }
      assert.equal(out.ok, true, `工具出卡失败：${JSON.stringify(out.error)}`)
      assert.ok(out.id, '应返回卡 id')
      const card = parseCardLenient(readFileSync(join(tmp, 'pending', `${out.id}.md`), 'utf-8'), { filename: `${out.id}.md` })
      const extras = card.extras as Record<string, unknown>
      assert.equal(extras['trust'], 'candidate')
      const gov = extras['governance'] as Record<string, unknown>
      assert.equal(gov['reviewBeforeInject'], true)
      assert.equal(gov['consumer'], 'codex')
      // 闭环：这张工具面出的卡对 codex 目标也会被闸拒绝（复核未做）
      const gate = evaluateAbsorbGate(extras, { targetKey: 'claude-user', nowMs: Date.now() })
      assert.equal(gate.ok, true)
      if (!gate.ok || gate.allowed) return assert.fail('candidate + reviewBeforeInject=true 必须拒绝')
    } finally {
      if (realUserProfile === undefined) delete process.env['USERPROFILE']
      else process.env['USERPROFILE'] = realUserProfile
      if (realHome === undefined) delete process.env['HOME']
      else process.env['HOME'] = realHome
      delete process.env['HANDOFF_HOME']
      rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })
})
