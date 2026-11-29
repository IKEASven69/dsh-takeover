/**
 * 0.3 数据面持久化层（HANDOFF_HOME/v3/）：把 8 个纯函数模块产出的证据落成
 * 三类 JSONL 台账，并向 server / tools 提供 fail-open 的装配套接。
 *
 * 边界（与 8 个纯函数模块的契约）：
 * - 本模块**只做 IO**：生成 / 消毒 / 校验仍由 receipt-bus / team-bridge /
 *   cross-device 的纯函数负责；本模块只把它们的结构化结果编码成单行 JSON 追加；
 * - **不写外部 harness 会话存储**：唯一落点 `<HANDOFF_HOME>/v3/`（dir 参数
 *   与 pendingDir / archivedDir / machinePath 同口径，缺省 ~/.handoff）；
 * - **原子写**：tmp + renameSync（machine.json / config.json 同款模板），进程中断
 *   不留半截行；目录不存在自动 mkdir；
 * - **fail-open**：任何失败返回 { ok:false, error }，绝不 throw、绝不拦调用方主流程；
 * - **坏行跳过计数**：load 侧逐行解析，坏行 skip++ 不破坏整张台账。
 *
 * 四类台账：
 * - receipts.jsonl：审计回执（receipt-bus 的 Receipt，经 appendLedgerLine / parseLedger）
 * - team.jsonl：团队 worker 状态（team-bridge 的 TeamWorkerState）
 * - devices.jsonl：设备状态（cross-device 的 CrossDeviceCard / ClaimReceipt，带 kind 判别）
 * - ackflow.jsonl：签收生命周期事件（ackflow 的 AckEvent；转移闸/自验闸/幂等折叠
 *   全在 ackflow 纯函数，本模块只做行级形态闸 + IO，回放去重由 foldAckEvents 负责）
 *
 * @module dsh-takeover/v3-store
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { resolveHome } from '@agent-handoff/core'
import { appendLedgerLine, parseLedger, type Receipt } from './receipt-bus.ts'
import { TEAM_WORKER_STATUSES, type TeamWorkerState, type TeamWorkerStatus } from './team-bridge.ts'
import { DEVICE_STATES, type CrossDeviceCard, type ClaimReceipt, type DeviceState } from './cross-device.ts'
import { normalizeAckEvent, type AckEvent } from './ackflow.ts'

// --------------------------------------------------------------------------- 常量与路径

/** 四类台账文件名（单一出处） */
export const V3_RECEIPTS_FILE = 'receipts.jsonl'
export const V3_TEAM_FILE = 'team.jsonl'
export const V3_DEVICES_FILE = 'devices.jsonl'
export const V3_ACKFLOW_FILE = 'ackflow.jsonl'

/** 单文件尺寸闸（8MB）：读侧有界，避免台账被撑爆后拖垮宿主（parseLedger 单行也有 8KB 闸） */
export const V3_FILE_MAX_BYTES = 8 * 1024 * 1024

/** v3 目录名（位于 HANDOFF_HOME 下，与 pending/ / archived/ 同级） */
export const V3_DIR_NAME = 'v3'

/** dir 参数消毒：非字符串 / 空串视同未设（resolveHome 对非字符串会抛，fail-open 前先挡） */
function safeDir(dir?: string): string | undefined {
  return typeof dir === 'string' && dir.trim() !== '' ? dir : undefined
}

/** v3 目录路径：<HANDOFF_HOME>/v3/（resolveHome 同款解析，dir 优先 → HANDOFF_HOME → ~/.handoff） */
export function v3Dir(dir?: string): string {
  return join(resolveHome(safeDir(dir)), V3_DIR_NAME)
}

export function receiptsPath(dir?: string): string { return join(v3Dir(dir), V3_RECEIPTS_FILE) }
export function teamPath(dir?: string): string { return join(v3Dir(dir), V3_TEAM_FILE) }
export function devicesPath(dir?: string): string { return join(v3Dir(dir), V3_DEVICES_FILE) }
export function ackPath(dir?: string): string { return join(v3Dir(dir), V3_ACKFLOW_FILE) }

// --------------------------------------------------------------------------- 返回值契约

export type V3AppendResult =
  | { ok: true; path: string; bytes: number }
  | { ok: false; error: string }

export type V3LoadReceiptsResult =
  | { ok: true; receipts: Receipt[]; skipped: number; path: string }
  | { ok: false; error: string }

export type V3LoadTeamResult =
  | { ok: true; states: TeamWorkerState[]; skipped: number; path: string }
  | { ok: false; error: string }

export type V3LoadDevicesResult =
  | { ok: true; cards: CrossDeviceCard[]; claims: ClaimReceipt[]; skipped: number; path: string }
  | { ok: false; error: string }

export type V3LoadAckEventsResult =
  | { ok: true; events: AckEvent[]; skipped: number; path: string }
  | { ok: false; error: string }

// --------------------------------------------------------------------------- 内部工具（全部不抛到外部）

function errText(e: unknown): string {
  try { return e instanceof Error ? e.message : String(e) } catch { return '未知错误' }
}

function fail(prefix: string, e: unknown): { ok: false; error: string } {
  return { ok: false, error: `${prefix}：${errText(e)}` }
}

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** 单行文本消毒：JSON.stringify 已把换行转义成 \n，这里再掐死控制字符与超长串 */
function cleanLineText(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/\u001B\[[0-9;:?]*[ -/]*[@-~]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/**
 * 追加一行到 JSONL（tmp + rename 原子替换）：目录不存在自动建，文件不存在当空。
 * 尺寸闸：既有内容 + 新行超过 V3_FILE_MAX_BYTES 直接拒收（不截断、不半写）。
 */
function appendJsonlLine(file: string, line: string): V3AppendResult {
  try {
    mkdirSync(dirname(file), { recursive: true })
    let existing = ''
    try {
      if (statSync(file).size > V3_FILE_MAX_BYTES) throw new Error('台账文件超过尺寸上限')
      existing = readFileSync(file, 'utf-8')
    } catch (e) {
      const code = (e as { code?: unknown })?.code
      if (code !== 'ENOENT') throw e
    }
    const content = existing === '' || existing.endsWith('\n') ? existing + line : `${existing}\n${line}`
    const bytes = Buffer.byteLength(content, 'utf-8')
    if (bytes > V3_FILE_MAX_BYTES) throw new Error('追加后台账超过尺寸上限')
    const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`
    try {
      writeFileSync(tmp, content, 'utf-8')
      renameSync(tmp, file)
    } catch (e) {
      try { rmSync(tmp, { force: true }) } catch { /* 尽力清临时件 */ }
      throw e
    }
    return { ok: true, path: file, bytes }
  } catch (e) {
    return fail('台账追加失败', e)
  }
}

/** 读 JSONL 全部非空行（文件不存在 = 空数组，不是错误；坏行由各 load 逐条处理） */
function readJsonlLines(file: string): { ok: true; lines: string[] } | { ok: false; error: string } {
  try {
    if (statSync(file).size > V3_FILE_MAX_BYTES) throw new Error('台账文件超过尺寸上限')
    const text = readFileSync(file, 'utf-8')
    return { ok: true, lines: text.split(/\r?\n/).filter((line) => line.trim() !== '') }
  } catch (e) {
    const code = (e as { code?: unknown })?.code
    if (code === 'ENOENT') return { ok: true, lines: [] }
    return fail('台账读取失败', e)
  }
}

// --------------------------------------------------------------------------- ① receipts.jsonl

/** 追加一条审计回执（receipt-bus 的 Receipt；经 appendLedgerLine 规范化/消毒） */
export function appendReceipt(receipt: unknown, dir?: string): V3AppendResult {
  try {
    const line = appendLedgerLine(receipt)
    if (!line.ok) return fail('审计回执追加失败', line.error)
    return appendJsonlLine(receiptsPath(dir), line.line)
  } catch (e) {
    return fail('审计回执追加失败', e)
  }
}

/** 读取全部审计回执（坏行跳过计数；文件不存在 = ok:true + 空） */
export function loadReceipts(dir?: string): V3LoadReceiptsResult {
  try {
    const path = receiptsPath(dir)
    const lines = readJsonlLines(path)
    if (!lines.ok) return lines
    const parsed = parseLedger(lines.lines)
    if (!parsed.ok) return fail('审计回执读取失败', parsed.error)
    return { ok: true, receipts: parsed.receipts, skipped: parsed.skipped, path }
  } catch (e) {
    return fail('审计回执读取失败', e)
  }
}

// --------------------------------------------------------------------------- ② team.jsonl

/** TeamWorkerState 形态闸（闭集 status + 必填字段；不做半吊子落账） */
function normalizeTeamState(raw: unknown): TeamWorkerState | null {
  if (!isObj(raw)) return null
  const teamId = cleanLineText(raw['teamId'], 120)
  const workerId = cleanLineText(raw['workerId'], 120)
  const role = cleanLineText(raw['role'], 120)
  const updatedAt = cleanLineText(raw['updatedAt'], 120)
  const status = raw['status']
  if (teamId === '' || workerId === '' || role === '' || updatedAt === '') return null
  if (typeof status !== 'string' || !(TEAM_WORKER_STATUSES as readonly string[]).includes(status)) return null
  const question = raw['question']
  if (question !== undefined && question !== null && typeof question !== 'string') return null
  const refs = raw['refs']
  if (refs !== undefined && refs !== null && (!Array.isArray(refs) || refs.some((r) => typeof r !== 'string'))) return null
  return {
    teamId, workerId, role, status: status as TeamWorkerStatus, updatedAt,
    ...(typeof question === 'string' && question !== '' ? { question: cleanLineText(question, 500) } : {}),
    ...(Array.isArray(refs) ? { refs: refs.slice(0, 20).map((r) => cleanLineText(r, 300)).filter((r) => r !== '') } : {}),
  }
}

/** 追加一条团队 worker 状态快照 */
export function appendTeamState(state: unknown, dir?: string): V3AppendResult {
  try {
    const clean = normalizeTeamState(state)
    if (clean === null) return { ok: false, error: '团队状态追加失败：形态非法（teamId/workerId/role/updatedAt/status 必填合法）' }
    return appendJsonlLine(teamPath(dir), `${JSON.stringify(clean)}\n`)
  } catch (e) {
    return fail('团队状态追加失败', e)
  }
}

/** 读取全部团队状态（坏行跳过计数；可直接喂 needsHumanAttention / mergeTeamStates） */
export function loadTeamStates(dir?: string): V3LoadTeamResult {
  try {
    const path = teamPath(dir)
    const lines = readJsonlLines(path)
    if (!lines.ok) return lines
    const states: TeamWorkerState[] = []
    let skipped = 0
    for (const line of lines.lines) {
      let raw: unknown
      try { raw = JSON.parse(line) } catch { skipped++; continue }
      const clean = normalizeTeamState(raw)
      if (clean === null) { skipped++; continue }
      states.push(clean)
    }
    return { ok: true, states, skipped, path }
  } catch (e) {
    return fail('团队状态读取失败', e)
  }
}

// --------------------------------------------------------------------------- ③ devices.jsonl

/** 设备台账行：带 kind 判别（card=CrossDeviceCard / claim=ClaimReceipt） */
export type DeviceRecord =
  | ({ kind: 'card' } & CrossDeviceCard)
  | ({ kind: 'claim' } & ClaimReceipt)

function normalizeDeviceRecord(raw: unknown): DeviceRecord | null {
  if (!isObj(raw)) return null
  const kind = raw['kind']
  if (kind === 'card') {
    const id = cleanLineText(raw['id'], 128)
    const state = raw['state']
    const updatedAt = raw['updatedAt']
    if (id === '' || typeof state !== 'string' || !(DEVICE_STATES as readonly string[]).includes(state)) return null
    if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0) return null
    const card: CrossDeviceCard = {
      id,
      title: cleanLineText(raw['title'], 200),
      source: cleanLineText(raw['source'], 120),
      state: state as DeviceState,
      updatedAt: Math.floor(updatedAt),
    }
    const takenBy = cleanLineText(raw['takenBy'], 128)
    if (takenBy !== '') card.takenBy = takenBy
    const acknowledgedBy = cleanLineText(raw['acknowledgedBy'], 128)
    if (acknowledgedBy !== '') card.acknowledgedBy = acknowledgedBy
    return { kind: 'card', ...card }
  }
  if (kind === 'claim') {
    const cardId = cleanLineText(raw['cardId'], 128)
    const deviceId = cleanLineText(raw['deviceId'], 128)
    const at = raw['at']
    if (cardId === '' || deviceId === '') return null
    if (typeof at !== 'number' || !Number.isFinite(at) || at < 0) return null
    return { kind: 'claim', cardId, deviceId, at: Math.floor(at) }
  }
  return null
}

/**
 * 追加一条设备状态（CrossDeviceCard / ClaimReceipt，自动打 kind 判别）。
 * 裸形态也接受：有 state + updatedAt → card，有 deviceId + at → claim。
 */
export function appendDeviceState(record: unknown, dir?: string): V3AppendResult {
  try {
    let raw: unknown = record
    if (isObj(raw) && raw['kind'] === undefined) {
      raw = typeof raw['deviceId'] === 'string' && typeof raw['at'] === 'number'
        ? { kind: 'claim', ...raw }
        : { kind: 'card', ...raw }
    }
    const clean = normalizeDeviceRecord(raw)
    if (clean === null) return { ok: false, error: '设备状态追加失败：形态非法（须为 CrossDeviceCard 或 ClaimReceipt）' }
    return appendJsonlLine(devicesPath(dir), `${JSON.stringify(clean)}\n`)
  } catch (e) {
    return fail('设备状态追加失败', e)
  }
}

/** 读取设备台账（拆成 card 状态与 claim 回执两栏；坏行跳过计数） */
export function loadDeviceStates(dir?: string): V3LoadDevicesResult {
  try {
    const path = devicesPath(dir)
    const lines = readJsonlLines(path)
    if (!lines.ok) return lines
    const cards: CrossDeviceCard[] = []
    const claims: ClaimReceipt[] = []
    let skipped = 0
    for (const line of lines.lines) {
      let raw: unknown
      try { raw = JSON.parse(line) } catch { skipped++; continue }
      const clean = normalizeDeviceRecord(raw)
      if (clean === null) { skipped++; continue }
      if (clean.kind === 'card') {
        const { kind: _kind, ...card } = clean
        cards.push(card)
      } else {
        const { kind: _kind, ...receipt } = clean
        claims.push(receipt)
      }
    }
    return { ok: true, cards, claims, skipped, path }
  } catch (e) {
    return fail('设备状态读取失败', e)
  }
}

// --------------------------------------------------------------------------- ④ ackflow.jsonl

/** 签收台账行形态闸：结构走 ackflow.normalizeAckEvent（action 闭集 / cardId、actor
 * 白名单消毒 / refs 净化封顶）；落账侧额外要求 at 为合法非负时刻、submit 必须自带
 * 至少一条 refs（PLAN-0.3：refs 必填）——不做半吊子落账。转移合法性（非法转移 /
 * 自验 / 幂等）不在此层判定——ackflow 纯函数的职责，回放侧 foldAckEvents 兜底。 */
function normalizeAckRecord(raw: unknown): AckEvent | null {
  if (!isObj(raw)) return null
  const at = raw['at']
  if (typeof at !== 'number' || !Number.isFinite(at) || at < 0) return null
  const ev = normalizeAckEvent(raw)
  if (ev === null) return null
  if (ev.action === 'submit' && (ev.refs === undefined || ev.refs.length === 0)) return null
  return ev
}

/** 追加一条签收生命周期事件（ackflow 的 AckEvent；只过行级形态闸，不判转移） */
export function appendAckEvent(event: unknown, dir?: string): V3AppendResult {
  try {
    const clean = normalizeAckRecord(event)
    if (clean === null) {
      return {
        ok: false,
        error: '签收事件追加失败：形态非法（action 须在闭集 ack|submit|verify|reject|close；cardId/actor 消毒后非空；at 为合法非负时刻；submit 须带至少一条 refs）',
      }
    }
    return appendJsonlLine(ackPath(dir), `${JSON.stringify(clean)}\n`)
  } catch (e) {
    return fail('签收事件追加失败', e)
  }
}

/** 读取签收台账原始事件流（坏行跳过计数；每卡状态折叠与跨读取器幂等去重交给 foldAckEvents） */
export function loadAckEvents(dir?: string): V3LoadAckEventsResult {
  try {
    const path = ackPath(dir)
    const lines = readJsonlLines(path)
    if (!lines.ok) return lines
    const events: AckEvent[] = []
    let skipped = 0
    for (const line of lines.lines) {
      let raw: unknown
      try { raw = JSON.parse(line) } catch { skipped++; continue }
      const clean = normalizeAckRecord(raw)
      if (clean === null) { skipped++; continue }
      events.push(clean)
    }
    return { ok: true, events, skipped, path }
  } catch (e) {
    return fail('签收状态读取失败', e)
  }
}
