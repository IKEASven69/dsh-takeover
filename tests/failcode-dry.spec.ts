// 0.27 支柱② 功能5（失败原因码）+ 功能7（dry 预演 / 无自动切会话）回归。
// 全程临时 HANDOFF_HOME + 假 session / 假控制器；不碰真实宿主、不调模型、
// 不写外部 harness 会话存储、零真实密钥（测试用密钥均为当场随机生成的假密钥）。
import assert from 'node:assert/strict'
import test from 'node:test'
import { EventEmitter } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pendingDir } from '@agent-handoff/core'

import {
  FAIL_CODES,
  classifyEnvFailure,
  classifyFailure,
  classifyGateFailure,
  classifyTriageFailure,
  dryWriteState,
  failValue,
  inboxLoad,
  meterUnavailableCode,
  normalizeFailCode,
  patchDegradationCode,
  planPatchSidecar,
  pushHandoff,
  pushHandoffDry,
  readSessionContext,
  registerEnvBackupTool,
  registerInboxTool,
  registerPushTool,
  registerSyncTool,
  renderInbox,
  renderPush,
} from '../src/tools.ts'
import { DICTS, failCodeText } from '../src/locales.ts'
import { registerTakeoverRoutes } from '../src/server.ts'
import { writePatchSidecar } from '../src/patchpack.ts'
import { signingKeyPath } from '../src/signing.ts'

// --------------------------------------------------------------------------- 环境

function tmpHome(): string {
  const dir = mkdtempSync(join(tmpdir(), 'fc-dry-'))
  mkdirSync(join(dir, 'pending'), { recursive: true })
  return dir
}

/** 逐用例设置临时 HANDOFF_HOME（lifeboat.spec 同款，结束清理 + 还原环境） */
function withHome(fn: (home: string) => void | Promise<void>): () => Promise<void> {
  return async () => {
    const home = tmpHome()
    const prev = process.env.HANDOFF_HOME
    process.env.HANDOFF_HOME = home
    try {
      await fn(home)
    } finally {
      if (prev === undefined) delete process.env.HANDOFF_HOME
      else process.env.HANDOFF_HOME = prev
      rmSync(home, { recursive: true, force: true })
    }
  }
}

/** 假 session：合成事件流（含命令 + 结果），snapshotEvents 为箭头函数（可解绑调用） */
const EVENTS = [
  { type: 'user/message', time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '把登录修好' }] } },
  { type: 'tool/call', time: 2, data: { name: 'bash', arguments: JSON.stringify({ command: 'npm test -- login' }) } },
  { type: 'tool/result', time: 3, data: { output: '3 passed, 0 failed' } },
  { type: 'tool/call', time: 4, data: { name: 'edit', arguments: JSON.stringify({ file_path: 'src/login.ts' }) } },
]
function fakeSession(id = 'sess-fcdry'): unknown {
  return { id, header: { cwd: tmpdir() }, snapshotEvents: () => EVENTS }
}

// ---------------------------------------------------------------- 工具注册假座

function fakeToolsCtx(extra: Record<string, unknown> = {}): { ctx: never; registered: Array<{ name: string; def: { execute?: (args: unknown, exec?: unknown) => Promise<unknown> } }> } {
  const registered: Array<{ name: string; def: { execute?: (args: unknown, exec?: unknown) => Promise<unknown> } }> = []
  const ctx = {
    tools: {
      register(def: { name: string }): void { registered.push({ name: def.name, def: def as never }) },
    },
    logger: { info: () => {} },
    ...extra,
  }
  return { ctx: ctx as never, registered }
}

// ---------------------------------------------------------------- 路由测试架（reviewable-0.27 同款）

function routeHandler(ctxExtra?: Record<string, unknown>, opts?: Parameters<typeof registerTakeoverRoutes>[1]): (req: IncomingMessage, res: ServerResponse) => void {
  let handler: ((req: IncomingMessage, res: ServerResponse) => void) | undefined
  const host = {
    effect: (fn: () => void): void => fn(),
    webServer: { register: (reg: { handler: typeof handler }): void => { handler = reg.handler } },
  }
  const ctx = { inject: (_deps: string[], cb: (h: typeof host) => void): void => cb(host), ...ctxExtra }
  registerTakeoverRoutes(ctx as never, opts)
  if (handler === undefined) throw new Error('路由未注册')
  return handler
}

async function call(
  handler: ReturnType<typeof routeHandler>,
  url: string,
  o: { body?: string; method?: string } = {},
): Promise<{ status: number; body: string }> {
  return await new Promise((resolve) => {
    const req = Object.assign(new EventEmitter(), {
      method: o.method ?? 'POST', url,
      headers: { host: 'localhost:3080', origin: 'http://localhost:3080' },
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
    if (o.body !== undefined) req.emit('data', Buffer.from(o.body, 'utf-8'))
    req.emit('end')
  })
}

/** 会话控制器间谍：记录每一次 create/rename/prompt——「无自动切会话」的断言数据源 */
function controllerSpy(): { controller: unknown; calls: string[] } {
  const calls: string[] = []
  const controller = {
    create: async (): Promise<{ sessionId: string }> => { calls.push('create'); return { sessionId: 'sess-new' } },
    rename: async (r: { sessionId: string }): Promise<unknown> => { calls.push(`rename:${r.sessionId}`); return {} },
    prompt: async (r: { content: Array<{ type: string; text: string }> }): Promise<{ accepted: true }> => {
      calls.push(`prompt:${r.content[0]?.text.slice(0, 20) ?? ''}`)
      return { accepted: true }
    },
  }
  return { controller, calls }
}

// ===========================================================================
// A. 失败原因码闭集与词典（0.27 功能5）
// ===========================================================================

test('FAIL_CODES 闭集：全大写蛇形 + 计划点名的示例码在册', () => {
  for (const c of FAIL_CODES) assert.match(c, /^[A-Z][A-Z0-9_]*$/, `码形态不规范：${c}`)
  for (const named of ['NO_COMPACTABLE_RANGE', 'PATCH_TOO_LARGE', 'SIGNATURE_MISMATCH', 'GIT_CONFLICT', 'TOKEN_METER_UNAVAILABLE']) {
    assert.ok((FAIL_CODES as readonly string[]).includes(named), `计划示例码缺席：${named}`)
  }
  assert.ok((FAIL_CODES as readonly string[]).includes('UNKNOWN'))
})

test('normalizeFailCode / failValue：闭集外归 UNKNOWN 且带上下文', () => {
  assert.equal(normalizeFailCode('SECRET_GATE'), 'SECRET_GATE')
  assert.equal(normalizeFailCode(''), 'UNKNOWN')
  assert.equal(normalizeFailCode('NOT_IN_SET'), 'UNKNOWN')
  assert.equal(normalizeFailCode(undefined), 'UNKNOWN')
  const f = failValue('garbage-code', '原始错误上下文')
  assert.equal(f.ok, false)
  assert.equal(f.code, 'UNKNOWN', '闭集外码必须归 UNKNOWN')
  assert.equal(f.error, '原始错误上下文', 'error 原文随行=上下文')
  assert.equal(failValue(undefined, 'x').code, 'UNKNOWN')
})

test('failcode_ 词典：zh/en 全覆盖、zh 含中文、failCodeText 兜底 UNKNOWN', () => {
  for (const c of FAIL_CODES) {
    const zh = DICTS.zh[`failcode_${c}`]
    const en = DICTS.en[`failcode_${c}`]
    assert.ok(typeof zh === 'string' && zh.length > 0, `zh 缺 failcode_${c}`)
    assert.ok(typeof en === 'string' && en.length > 0, `en 缺 failcode_${c}`)
    assert.match(zh, /[\u4e00-\u9fff]/, `failcode_${c} zh 缺中文`)
  }
  assert.equal(failCodeText('GIT_CONFLICT', 'zh'), DICTS.zh['failcode_GIT_CONFLICT'])
  assert.equal(failCodeText('GIT_CONFLICT', 'en'), DICTS.en['failcode_GIT_CONFLICT'])
  assert.equal(failCodeText('NOT_A_CODE'), DICTS.zh['failcode_UNKNOWN'])
})

test('classifyFailure：模块边界按确定性文案归类；认不出归 UNKNOWN', () => {
  assert.equal(classifyFailure('同步合并冲突（两侧都改过同一批文件）——已中止合并'), 'GIT_CONFLICT')
  assert.equal(classifyFailure('git push 失败：remote rejected'), 'GIT_ERROR')
  assert.equal(classifyFailure('git fetch 超时（30.0s）——网络不可达或凭据交互被禁'), 'GIT_TIMEOUT')
  assert.equal(classifyFailure('换机同步未启用：先在设置卡「换机」页填仓库地址并启用'), 'SYNC_NOT_CONFIGURED')
  assert.equal(classifyFailure('密钥闸：发现 1 处疑似密钥'), 'SECRET_GATE')
  assert.equal(classifyFailure('收件箱无此待取件：ho-x-0001（可能已取过——消费即弃）'), 'CARD_NOT_FOUND')
  assert.equal(classifyFailure('口令至少 8 位（它保护凭据类文件）'), 'PASSPHRASE_INVALID')
  assert.equal(classifyFailure('pending 已有同名文件，拒绝覆盖：ho-x-0001.md'), 'NAME_CONFLICT')
  assert.equal(classifyFailure('完全无关的错误文本'), 'UNKNOWN', '认不出绝不硬猜')
})

test('边界归类器：gate / env / triage 各自归位', () => {
  assert.equal(classifyGateFailure('该 provider 已在设置中停用：claude（在设置 → dsh-takeover 卡片可重新启用）'), 'PROVIDER_DISABLED')
  assert.equal(classifyGateFailure('claude 读取器不可用：适配器缺席'), 'PROVIDER_UNSUPPORTED')
  assert.equal(classifyGateFailure('未知 provider：foo（支持：claude / …）'), 'PROVIDER_UNKNOWN')
  assert.equal(classifyGateFailure('claude 找不到会话：x'), 'SESSION_NOT_FOUND')
  assert.equal(classifyGateFailure('缺少会话引用（provider：claude）'), 'ID_MISSING')
  assert.equal(classifyEnvFailure('ENOENT: no such file or directory, open x.dshenv'), 'BACKUP_NOT_FOUND')
  assert.equal(classifyEnvFailure('不是 dsh-takeover 环境备份包（魔数不符）'), 'BACKUP_NOT_FOUND')
  assert.equal(classifyEnvFailure('回滚目标必须是 restore-checkpoint-* 目录'), 'ID_INVALID')
  assert.equal(classifyTriageFailure('id 不能为空'), 'ID_MISSING')
  assert.equal(classifyTriageFailure('该卡未置顶：ho-x-0001'), 'CARD_NOT_FOUND')
})

test('降级码纯函数：PATCH_TOO_LARGE / TOKEN_METER_UNAVAILABLE', () => {
  assert.equal(patchDegradationCode({ patch: '', truncated: true, untracked: [], bytes: 999 }, ''), 'PATCH_TOO_LARGE')
  assert.equal(patchDegradationCode({ patch: '', truncated: true, untracked: [], bytes: 999 }, 'carried'), undefined)
  assert.equal(patchDegradationCode(null, ''), undefined)
  assert.equal(meterUnavailableCode({ level: 'unknown', basis: 'x', triggers: [], action: null }), 'TOKEN_METER_UNAVAILABLE')
  assert.equal(meterUnavailableCode({ level: 'ok', basis: 'x', triggers: [], action: null, projection: { contextWindow: 1 } }), undefined)
  assert.equal(meterUnavailableCode(undefined), undefined)
})

// ===========================================================================
// B. 寄存/取件/同步失败路径必带 code（集成）
// ===========================================================================

test('pushHandoff：密钥闸拒收 code=SECRET_GATE 且零卡落盘（死亡地图照记）', withHome((home) => {
  // AWS 文档示例假密钥（非真实凭据），拆串书写防本仓 diff 被扫描误伤；运行时拼回完整形态
  const fakeKey = 'AKIA' + 'IOSFODNN7EXAMPLE'
  const empty = mkdtempSync(join(tmpdir(), 'fc-empty-'))
  try {
    const r = pushHandoff(fakeSession(), { goal: `带 key 测试 aws ${fakeKey}`, cwd: empty }, { dir: home })
    assert.equal(r.ok, false)
    if (!r.ok) {
      assert.equal(r.code, 'SECRET_GATE')
      assert.match(r.error, /密钥闸/)
    }
    assert.equal(readdirSync(join(home, 'pending')).length, 0, '拒收路径零落盘')
    assert.ok(existsSync(join(home, 'lifecycle.jsonl')), '真实寄存拒收记死亡地图（secret_gate）')
  } finally {
    rmSync(empty, { recursive: true, force: true })
  }
}))

test('pushHandoff：空壳守门 code=NO_COMPACTABLE_RANGE', withHome(() => {
  const empty = mkdtempSync(join(tmpdir(), 'fc-empty-'))
  try {
    const r = pushHandoff(null, { cwd: empty })
    assert.equal(r.ok, false)
    if (!r.ok) {
      assert.equal(r.code, 'NO_COMPACTABLE_RANGE')
      assert.match(r.error, /空壳卡守门/)
    }
  } finally {
    rmSync(empty, { recursive: true, force: true })
  }
}))

test('inboxLoad：id 三连 = ID_MISSING / ID_INVALID / CARD_NOT_FOUND', withHome((home) => {
  const empty = inboxLoad('', { dir: home })
  assert.equal(empty.ok, false)
  if (!empty.ok) assert.equal(empty.code, 'ID_MISSING')
  const oversize = inboxLoad(`ho-${'a'.repeat(200)}-0001`, { dir: home })
  assert.equal(oversize.ok, false)
  if (!oversize.ok) assert.equal(oversize.code, 'ID_INVALID')
  const missing = inboxLoad('ho-zzzz-9999', { dir: home })
  assert.equal(missing.ok, false)
  if (!missing.ok) {
    assert.equal(missing.code, 'CARD_NOT_FOUND')
    assert.match(missing.error, /收件箱无此待取件/)
  }
}))

test('readSessionContext：回读四态码', withHome(() => {
  const s = fakeSession()
  const invalid = readSessionContext(s, 0)
  assert.equal(invalid.ok, false)
  if (!invalid.ok) assert.equal(invalid.code, 'CONTEXT_RANGE_INVALID')
  const overLimit = readSessionContext(s, 999)
  assert.equal(overLimit.ok, false)
  if (!overLimit.ok) assert.equal(overLimit.code, 'CONTEXT_RANGE_INVALID')
  const outOfRange = readSessionContext(s, 5)
  assert.equal(outOfRange.ok, false)
  if (!outOfRange.ok) assert.equal(outOfRange.code, 'CONTEXT_OUT_OF_RANGE')
  const stale = readSessionContext(s, 2, 10)
  assert.equal(stale.ok, false)
  if (!stale.ok) assert.equal(stale.code, 'CONTEXT_POINTER_STALE')
  const unreadable = readSessionContext(null, 1)
  assert.equal(unreadable.ok, false)
  if (!unreadable.ok) assert.equal(unreadable.code, 'SESSION_UNAVAILABLE')
}))

test('handoff_sync 工具位：未启用 → SYNC_NOT_CONFIGURED；内嵌凭据 → REMOTE_CREDENTIALS_REJECTED', withHome(async (home) => {
  void home
  const { ctx, registered } = fakeToolsCtx()
  registerSyncTool(ctx)
  const def = registered[0]?.def
  assert.ok(def?.execute, 'sync 工具缺 execute')
  const notEnabled = (await def.execute({ action: 'push' })) as { ok: boolean; code?: string }
  assert.equal(notEnabled.ok, false)
  assert.equal(notEnabled.code, 'SYNC_NOT_CONFIGURED')
  const badUrl = (await def.execute({ action: 'setup', url: 'https://user:pass@example.com/x.git' })) as { ok: boolean; code?: string }
  assert.equal(badUrl.ok, false)
  assert.equal(badUrl.code, 'REMOTE_CREDENTIALS_REJECTED')
}))

test('handoff_env 工具位：apply 缺 confirm → CONFIRM_REQUIRED；dry 缺备份 → BACKUP_NOT_FOUND', withHome(async (home) => {
  void home
  const { ctx, registered } = fakeToolsCtx()
  registerEnvBackupTool(ctx)
  const def = registered[0]?.def
  assert.ok(def?.execute, 'env 工具缺 execute')
  const noConfirm = (await def.execute({ action: 'apply' })) as { ok: boolean; code?: string }
  assert.equal(noConfirm.ok, false)
  assert.equal(noConfirm.code, 'CONFIRM_REQUIRED')
  const noBackup = (await def.execute({ action: 'dry', file: 'missing.dshenv', passphrase: '12345678' })) as { ok: boolean; code?: string }
  assert.equal(noBackup.ok, false)
  assert.equal(noBackup.code, 'BACKUP_NOT_FOUND')
}))

test('handoff_inbox 工具位：restore 无卡 → CARD_NOT_FOUND；unpin 未置顶 → CARD_NOT_FOUND', withHome(async (home) => {
  void home
  const { ctx, registered } = fakeToolsCtx()
  registerInboxTool(ctx)
  const def = registered[0]?.def
  assert.ok(def?.execute, 'inbox 工具缺 execute')
  const restore = (await def.execute({ action: 'restore', id: 'ho-zzzz-9999' })) as { ok: boolean; code?: string }
  assert.equal(restore.ok, false)
  assert.equal(restore.code, 'CARD_NOT_FOUND')
  const unpin = (await def.execute({ action: 'unpin', id: 'ho-zzzz-9999' })) as { ok: boolean; code?: string }
  assert.equal(unpin.ok, false)
  assert.equal(unpin.code, 'CARD_NOT_FOUND')
}))

// ===========================================================================
// C. dry 预演（0.27 功能7）
// ===========================================================================

test('pushHandoffDry：零落盘 + wouldWrite 三态 + 引导随结果返回', withHome((home) => {
  const before = readdirSync(join(home, 'pending'))
  assert.equal(before.length, 0)
  const r = pushHandoffDry(fakeSession(), { goal: 'dry 预演六段' }, { dir: home })
  assert.equal(r.ok, true)
  if (r.ok && r.dry === true) {
    assert.equal(typeof r.id, 'string')
    assert.match(r.id, /^ho-/)
    assert.equal((r.sections.goal ?? '').includes('dry 预演六段'), true, '六段草稿与真实寄存同源')
    assert.ok(r.coverage && typeof r.coverage.statements === 'number')
    const md = r.wouldWrite.find((row) => row.file === `${r.id}.md`)
    const env = r.wouldWrite.find((row) => row.file === `${r.id}.envelope.json`)
    assert.ok(md, '本来会写卡片 .md')
    assert.equal(md.state, 'create')
    assert.ok(md.bytes > 0 && /^[0-9a-f]{64}$/.test(md.sha256))
    assert.ok(env, '本来会写机器信封')
    assert.equal(env.state, 'create')
    assert.ok(r.guide.includes('dry'), '首次使用引导随 dry 结果返回')
    assert.ok(Array.isArray(r.conditional) && r.conditional.length > 0)
  } else {
    assert.fail('dry 结果缺 dry:true')
  }
  // 零落盘：pending/ 仍为空、无 lifecycle、无 archived
  assert.equal(readdirSync(join(home, 'pending')).length, 0, 'dry 必须零落盘')
  assert.equal(existsSync(join(home, 'lifecycle.jsonl')), false, 'dry 不记生命周期账')
  assert.equal(existsSync(join(home, 'archived')), false)
}))

test('pushHandoffDry：闸拒收同码如实报出且零落盘（不记 lifecycle）', withHome((home) => {
  const fakeKey = 'AKIA' + 'IOSFODNN7EXAMPLE' // 拆串书写防本仓 diff 被扫描误伤
  const r = pushHandoffDry(fakeSession(), { goal: `带 key dry aws ${fakeKey}` }, { dir: home })
  assert.equal(r.ok, false)
  if (!r.ok) assert.equal(r.code, 'SECRET_GATE')
  assert.equal(readdirSync(join(home, 'pending')).length, 0, '拒收预演同样零落盘')
  assert.equal(existsSync(join(home, 'lifecycle.jsonl')), false, 'dry 不记 lifecycle（真实寄存拒收才记）')
}))

test('planPatchSidecar 与 writePatchSidecar 等价（plain / gzip / 分块三形态对照）', withHome((home) => {
  // plain：小补丁
  const small = '- a\n+ b\n'
  const planSmall = planPatchSidecar('ho-plan-0001', small)
  const realSmall = writePatchSidecar('ho-plan-0001', small, home)
  assert.equal(planSmall.format, realSmall.format)
  assert.equal(planSmall.chunks, realSmall.chunks)
  assert.equal(planSmall.items[0]?.file, `${'ho-plan-0001'}.patch`)
  assert.equal(planSmall.items[0]?.data.byteLength, realSmall.writtenBytes)
  // gzip 单块：>512KB 高度可重复文本（压缩后 <512KB）
  const line = 'const same = 0 // repeat me for gzip\n'.repeat(24_000)
  assert.ok(Buffer.byteLength(line) > 524_288)
  const planGz = planPatchSidecar('ho-plan-0002', line)
  const realGz = writePatchSidecar('ho-plan-0002', line, home)
  assert.equal(planGz.format, 'gzip')
  assert.equal(planGz.format, realGz.format)
  assert.equal(planGz.items[0]?.file, 'ho-plan-0002.patch.gz')
  assert.equal(planGz.items[0]?.data.byteLength, realGz.writtenBytes)
  // 分块：随机文本 gzip 后仍 >512KB
  let rand = ''
  let seed = 42
  while (rand.length < 1_500_000) {
    seed = (seed * 1103515245 + 12345) % 0x7fffffff
    rand += seed.toString(36) + Math.floor(seed / 7).toString(36)
  }
  const planChunk = planPatchSidecar('ho-plan-0003', rand)
  const realChunk = writePatchSidecar('ho-plan-0003', rand, home)
  assert.equal(planChunk.format, 'gzip-chunked')
  assert.equal(planChunk.chunks, realChunk.chunks)
  assert.equal(planChunk.items.length, realChunk.files.length)
  for (let i = 0; i < planChunk.items.length; i++) {
    assert.equal(planChunk.items[i]?.file, realChunk.files[i]?.split(/[\\/]/).pop())
    assert.equal(planChunk.items[i]?.data.byteLength, i === planChunk.items.length - 1
      ? realChunk.writtenBytes - 480 * 1024 * (realChunk.chunks - 1)
      : 480 * 1024)
  }
}))

test('dryWriteState：三态判定（注入 IO）+ 真盘覆盖明示覆盖掉什么', withHome((home) => {
  const data = Buffer.from('would-write bytes')
  // 注入 IO：不存在 = create
  const created = dryWriteState('x.md', data, { exists: () => false, read: () => Buffer.alloc(0) }, home)
  assert.equal(created.state, 'create')
  assert.equal(created.existingBytes, undefined)
  // 注入 IO：字节不同 = overwrite，existingSha256 = 覆盖掉什么的指纹
  const existing = Buffer.from('old bytes on disk')
  const over = dryWriteState('x.md', data, { exists: () => true, read: () => existing }, home)
  assert.equal(over.state, 'overwrite')
  assert.equal(over.existingBytes, existing.byteLength)
  assert.ok(over.existingSha256 && over.existingSha256 !== over.sha256)
  // 注入 IO：字节全同 = same
  const same = dryWriteState('x.md', data, { exists: () => true, read: () => Buffer.from(data) }, home)
  assert.equal(same.state, 'same')
  assert.equal(same.existingSha256, same.sha256)
  // 真盘：预放同名不同内容文件 → overwrite 且指纹等于盘上内容的 sha256
  writeFileSync(join(pendingDir(home), 'pre.md'), existing)
  const realOver = dryWriteState('pre.md', data, undefined, home)
  assert.equal(realOver.state, 'overwrite')
  assert.equal(realOver.existingSha256, createHash('sha256').update(existing).digest('hex'))
}))

test('pushHandoffDry：签名密钥条件说明（无钥提示会生成 .signing-key.json；有钥提示 HMAC）', withHome((home) => {
  const noKey = pushHandoffDry(fakeSession(), { goal: 'g' }, { dir: home })
  assert.equal(noKey.ok, true)
  if (noKey.ok) {
    assert.ok(noKey.conditional.some((c) => c.includes('.signing-key.json')), '无钥时如实预告真实寄存会生成密钥文件')
    assert.ok(!existsSync(signingKeyPath(home)), 'dry 绝不生成签名密钥（零写盘）')
  }
  // 测试用假密钥：当场随机生成，非真实凭据
  const fakeKey = { keyId: 'tt01', secret: randomBytes(32).toString('hex') }
  const home2 = tmpHome()
  try {
    const prev = process.env.HANDOFF_HOME
    process.env.HANDOFF_HOME = home2
    writeFileSync(signingKeyPath(home2), JSON.stringify(fakeKey))
    try {
      const withKey = pushHandoffDry(fakeSession(), { goal: 'g2' }, { dir: home2 })
      assert.equal(withKey.ok, true)
      if (withKey.ok) assert.ok(withKey.conditional.some((c) => c.includes('HMAC')), '有钥时如实预告信封会带签名')
    } finally {
      if (prev === undefined) delete process.env.HANDOFF_HOME
      else process.env.HANDOFF_HOME = prev
    }
  } finally {
    rmSync(home2, { recursive: true, force: true })
  }
}))

test('真实寄存：首次使用引导只在收件箱全空时随结果返回', withHome((home) => {
  const empty = mkdtempSync(join(tmpdir(), 'fc-empty-'))
  const first = pushHandoff(null, { goal: '第一棒', cwd: empty }, { dir: home })
  assert.equal(first.ok, true)
  if (first.ok) {
    assert.ok(typeof first.guide === 'string' && first.guide.includes('handoff_inbox'), '首次寄存带引导')
    assert.ok(!('dry' in first), '真实寄存不带 dry 标记')
  }
  const second = pushHandoff(null, { goal: '第二棒', cwd: empty }, { dir: home })
  assert.equal(second.ok, true)
  if (second.ok) assert.equal(second.guide, undefined, '收件箱已有卡则不再带首次引导')
  rmSync(empty, { recursive: true, force: true })
}))

test('取件核验降级码：信封被改 → SIGNATURE_MISMATCH', withHome((home) => {
  // 测试用假密钥：当场随机生成
  writeFileSync(signingKeyPath(home), JSON.stringify({ keyId: 'tt02', secret: randomBytes(32).toString('hex') }))
  const empty = mkdtempSync(join(tmpdir(), 'fc-empty-'))
  const pushed = pushHandoff(null, { goal: '验签降级测试', cwd: empty }, { dir: home })
  assert.equal(pushed.ok, true)
  if (!pushed.ok) return
  // 篡改信封内容（不动 sig）→ mac 不合 → tampered
  const envPath = join(home, 'pending', `${pushed.id}.envelope.json`)
  const env = JSON.parse(readFileSync(envPath, 'utf-8')) as Record<string, unknown>
  env['goal'] = '被越权改写的目标'
  writeFileSync(envPath, JSON.stringify(env))
  try {
    const loaded = inboxLoad(pushed.id, { dir: home })
    assert.equal(loaded.ok, true)
    if (loaded.ok) {
      assert.equal(loaded.sig, 'tampered')
      assert.ok(loaded.warnings?.includes('SIGNATURE_MISMATCH'), '验签失败必须带 SIGNATURE_MISMATCH 降级码')
    }
  } finally {
    rmSync(empty, { recursive: true, force: true })
  }
}))

test('取件核验降级码：git 分支漂移 → GIT_DRIFT', withHome((home) => {
  const repo = mkdtempSync(join(tmpdir(), 'fc-repo-'))
  try {
    const git = (args: string[]): void => {
      execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd: repo, stdio: 'ignore' })
    }
    git(['init', '-b', 'main'])
    git(['config', 'user.email', 't@example.invalid'])
    git(['config', 'user.name', 't'])
    writeFileSync(join(repo, 'a.txt'), 'a')
    git(['add', '.'])
    git(['commit', '-m', 'init'])
    const pushed = pushHandoff(null, { goal: '漂移测试', cwd: repo }, { dir: home })
    assert.equal(pushed.ok, true)
    if (!pushed.ok) return
    // 篡改卡面 git.branch（首处 branch: = card.git.branch；extras.baseline 殿后不受影响）
    const cardPath = join(home, 'pending', `${pushed.id}.md`)
    const md = readFileSync(cardPath, 'utf-8')
    writeFileSync(cardPath, md.replace(/branch: [^\n]*/, 'branch: zzz-nope'))
    const loaded = inboxLoad(pushed.id, { dir: home })
    assert.equal(loaded.ok, true)
    if (loaded.ok) {
      assert.ok(loaded.mismatches.length > 0, '分支漂移必须给出 MISMATCH')
      assert.ok(loaded.warnings?.includes('GIT_DRIFT'), 'git 核验冲突必须带 GIT_DRIFT 降级码')
    }
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}))

// ===========================================================================
// D. 渲染面：code 出人话文案 + dry 回执
// ===========================================================================

test('renderPush 失败：按 code 出词典人话文案 + 原始错误上下文；无 code 归 UNKNOWN', () => {
  const withCode = renderPush({}, { ok: false, code: 'SECRET_GATE', error: '原始拒绝理由' })[0]?.text ?? ''
  assert.match(withCode, /SECRET_GATE/)
  assert.match(withCode, /密钥闸拦截/)
  assert.match(withCode, /原始拒绝理由/)
  const unknown = renderPush({}, { ok: false, error: '没有 code 的失败' })[0]?.text ?? ''
  assert.match(unknown, /UNKNOWN/)
  assert.match(unknown, /没有 code 的失败/)
})

test('renderPush dry：明示「本来会写什么」+ 覆盖预告 + 降级码文案', () => {
  const text = renderPush({}, {
    ok: true,
    dry: true,
    wouldWrite: [
      { file: 'ho-x-0001.md', state: 'create', bytes: 1200, sha256: 'a'.repeat(64) },
      { file: 'ho-x-0001.patch', state: 'overwrite', bytes: 300, sha256: 'b'.repeat(64), existingBytes: 120, existingSha256: 'c'.repeat(64) },
    ],
    conditional: ['条件性写入说明'],
    guide: 'dry 引导文案',
    warnings: ['PATCH_TOO_LARGE'],
    note: '',
  })[0]?.text ?? ''
  assert.match(text, /dry 预演/)
  assert.match(text, /本来会写什么/)
  assert.match(text, /将新建/)
  assert.match(text, /将覆盖/)
  assert.match(text, /将覆盖掉现有 120 字节/, '覆盖时明示覆盖掉什么')
  assert.match(text, /未提交改动过大/, '降级码按词典出人话文案')
  assert.match(text, /dry 引导文案/)
})

test('renderInbox 失败：按 code 出文案', () => {
  const text = renderInbox({}, { ok: false, code: 'CARD_NOT_FOUND', error: '收件箱无此卡：ho-x-0001' })[0]?.text ?? ''
  assert.match(text, /CARD_NOT_FOUND/)
  assert.match(text, /收件箱无此卡：可能已被取件/)
})

// ===========================================================================
// E. 无任何自动切会话路径（0.27 功能7 验收线）
// ===========================================================================

test('lifeboat 端点：dry / preview / 确认抢出全程零会话控制器动作（不建会话、不投递）', withHome(async (home) => {
  void home
  const { controller, calls } = controllerSpy()
  const handler = routeHandler({
    sessionController: controller,
    sessions: { get: (id: string) => (id === 'sess-live' ? fakeSession('sess-live') : undefined) },
  })
  const dry = await call(handler, '/dsh-takeover/lifeboat', { body: JSON.stringify({ sessionId: 'sess-live', dry: true }) })
  const dryBody = JSON.parse(dry.body) as { ok: boolean; dry?: boolean }
  assert.equal(dry.status, 200)
  assert.equal(dryBody.ok, true)
  assert.equal(dryBody.dry, true)
  const preview = await call(handler, '/dsh-takeover/lifeboat', { body: JSON.stringify({ sessionId: 'sess-live', preview: true }) })
  assert.equal(preview.status, 200)
  const confirm = await call(handler, '/dsh-takeover/lifeboat', { body: JSON.stringify({ sessionId: 'sess-live' }) })
  const confirmBody = JSON.parse(confirm.body) as { ok: boolean }
  assert.equal(confirmBody.ok, true)
  assert.equal(calls.length, 0, `救生艇三形态都不得触碰会话控制器（观测到：${calls.join('、')}）`)
}))

test('handoff_push 工具位：dry 与真实寄存零会话控制器动作', withHome(async (home) => {
  void home
  const { controller, calls } = controllerSpy()
  const { ctx, registered } = fakeToolsCtx({ sessionController: controller })
  registerPushTool(ctx)
  const def = registered[0]?.def
  assert.ok(def?.execute, 'push 工具缺 execute')
  const empty = mkdtempSync(join(tmpdir(), 'fc-empty-'))
  const dry = (await def.execute({ goal: '工具位 dry', cwd: empty, dry: true })) as { ok: boolean; dry?: boolean }
  assert.equal(dry.ok, true)
  assert.equal(dry.dry, true)
  const real = (await def.execute({ goal: '工具位真实寄存', cwd: empty })) as { ok: boolean; id?: string }
  assert.equal(real.ok, true)
  assert.equal(calls.length, 0, `寄存工具位不得触碰会话控制器（观测到：${calls.join('、')}）`)
}))

test('takeover 端点：停用家一键接管 → code=PROVIDER_DISABLED（显式用户动作才走此路径）', withHome(async () => {
  const { controller } = controllerSpy()
  const handler = routeHandler({ sessionController: controller }, { takeoverEnv: { isEnabled: () => false } })
  const r = await call(handler, '/dsh-takeover/takeover', { body: JSON.stringify({ mode: 'take', provider: 'claude', reference: 'x' }) })
  const body = JSON.parse(r.body) as { ok: boolean; code?: string }
  assert.equal(r.status, 200)
  assert.equal(body.ok, false)
  assert.equal(body.code, 'PROVIDER_DISABLED')
}))
