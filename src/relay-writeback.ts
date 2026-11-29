/**
 * 0.3 爆款点「额度接力」写回层（W3 · CLI 一行型，默认 dry）。
 *
 * 纪律（PLAN-VIRAL-A-RELAY §3.2 / T8 红线）：
 * - 只 spawn CLI 的「一句话 prompt」面（execFile 参数组，不走 shell），
 *   绝不写任何外部 harness 的会话文件 / SQLite / JSONL；
 * - 默认 dryRun=true——规划只产出可执行计划，不实际起进程；
 *   只有显式 { confirmed:true, allowSpawn:true } 才执行，且仅 W3 档、仅白名单 CLI；
 * - 失败 / 超时 / 非白名单一律降级为 W2「请手动复制这行」，卡已落盘的事实不变；
 * - 不新增工具名（闭集 7 个不动）、零新 npm 依赖、fail-open。
 * @module dsh-takeover/relay-writeback
 */
import { buildRelayInstruction, classifyWriteback, type RelayMeta } from './relay.ts'

/** W3 允许自动 spawn 的 CLI 白名单（方案先只接这两家，其余保持 W2/W4） */
export const SPAWN_CLI_WHITELIST = ['claude', 'codex'] as const
export type SpawnCli = (typeof SPAWN_CLI_WHITELIST)[number]
export const DEFAULT_WRITEBACK_TIMEOUT_MS = 20_000

export type WritebackPlanOk = { ok: true; tier: 'W1' | 'W2' | 'W3' | 'W4'; auto: boolean; cli?: SpawnCli; args?: string[];
  text: string; cwdHint?: string; dryRun: true; safety: { noSessionWrite: true; noShell: true }; note: string }
export type WritebackPlan = WritebackPlanOk | { ok: false; error: string }

export type WritebackExecResult =
  | { ok: true; executed: false; reason: 'dry' | 'not-confirmed' | 'not-allowed' | 'not-w3' | 'not-whitelisted'; plan: WritebackPlan }
  | { ok: true; executed: true; cli: SpawnCli; exitCode: number; text: string }
  | { ok: false; error: string; fallbackW2?: string }

function isObj(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}
function str(v: unknown): string {
  return typeof v === 'string' ? v : ''
}
function sanitizeCwd(v: unknown): string | undefined {
  if (typeof v !== 'string' || v === '') return undefined
  // 只接受 POSIX/Windows 绝对路径的基本形态；拒绝控制字符、明显穿越与超长
  if (v.length > 512 || /[\u0000-\u001F\u007F]/.test(v) || v.includes('..')) return undefined
  return v
}

/**
 * 规划：把 relay 元数据变成一条写回计划。默认 dryRun=true，不执行任何进程。
 * - W1（dsh）：auto=false，text 是取件指引，不 spawn；
 * - W3（claude/codex 且 CLI 可用）：auto=true，cli+args 为 execFile 参数组；
 * - W2 / W4 / 非白名单：auto=false，只给可复制文本（W2 降级），不 spawn。
 */
export function planWriteback(meta: unknown, lang: 'zh' | 'en' = 'zh', opts: unknown = {}): WritebackPlan {
  try {
    const o = isObj(opts) ? opts : {}
    const cliAvailable = o['cliAvailable'] === true
    const instr = buildRelayInstruction(meta, lang)
    if (!instr.ok) return { ok: false, error: instr.error }
    const m = meta as RelayMeta
    const toObj = (m as unknown as { to?: { target?: string } }).to
    const target = toObj !== null && typeof toObj === 'object' && typeof toObj.target === 'string' ? toObj.target : ''
    const cls = classifyWriteback(target, cliAvailable)
    if (!cls.ok) return { ok: false, error: cls.error }
    const isWhitelisted = (SPAWN_CLI_WHITELIST as readonly string[]).includes(target)
    const tier = cls.tier
    const cwdHint = sanitizeCwd(o['cwd'])
    const base = {
      tier,
      text: instr.text,
      ...(cwdHint !== undefined ? { cwdHint } : {}),
      dryRun: true as const,
      safety: { noSessionWrite: true as const, noShell: true as const },
    }
    if (tier === 'W3' && cliAvailable && isWhitelisted) {
      return {
        ok: true, ...base, auto: true, cli: target as SpawnCli,
        args: [instr.text],
        note: lang === 'en'
          ? 'Plan only: spawn CLI with this single prompt; no session file is written.'
          : '仅规划：用这句话启动 CLI；不写任何会话文件。',
      }
    }
    return {
      ok: true, ...base, auto: false,
      note: tier === 'W1'
        ? (lang === 'en' ? 'DSH: copy the pickup instruction into the receiving session.' : 'DSH：把取件指引贴进接收会话即可。')
        : (lang === 'en' ? 'W2 fallback: copy the one-line command into the target CLI manually.' : 'W2 降级：把这一行命令手动贴进目标 CLI。'),
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * 执行：仅在显式 confirmed + allowSpawn + W3 + 白名单 CLI 时 spawn（execFile，不走 shell）。
 * 任何其它情况返回 executed:false 的 dry 结果，绝不偷偷起进程。
 * 失败/超时降级为 W2 文案（fallbackW2），不影响卡已落盘的事实。
 * 真正的 IO 由调用方注入 `spawn`，本模块不 import node:child_process（保持纯函数可测）。
 */
export async function executeWriteback(
  plan: unknown,
  opts: {
    confirmed?: boolean
    allowSpawn?: boolean
    timeoutMs?: number
    spawn?: (cli: string, args: string[], opts: { cwd?: string; timeout: number }) => Promise<{ exitCode: number }>
  } = {},
): Promise<WritebackExecResult> {
  try {
    if (!isObj(plan) || plan['ok'] !== true) return { ok: false, error: '无效写回计划' }
    const p = plan as WritebackPlanOk
    const reason =
      p.auto !== true ? 'not-w3'
      : opts.confirmed !== true ? 'not-confirmed'
      : opts.allowSpawn !== true ? 'not-allowed'
      : p.cli === undefined || !(SPAWN_CLI_WHITELIST as readonly string[]).includes(p.cli) ? 'not-whitelisted'
      : undefined
    if (reason !== undefined) return { ok: true, executed: false, reason, plan: p }
    const spawn = opts.spawn
    if (typeof spawn !== 'function') return { ok: true, executed: false, reason: 'not-allowed', plan: p }
    const timeout = typeof opts.timeoutMs === 'number' && opts.timeoutMs > 0 ? opts.timeoutMs : DEFAULT_WRITEBACK_TIMEOUT_MS
    return spawn(p.cli as SpawnCli, p.args ?? [], { cwd: p.cwdHint, timeout })
      .then((r) => ({ ok: true as const, executed: true as const, cli: p.cli as SpawnCli, exitCode: r.exitCode, text: p.text }))
      .catch((e: unknown) => ({
        ok: false as const,
        error: `写回失败，已降级为手动复制：${e instanceof Error ? e.message : String(e)}`,
        fallbackW2: p.text,
      }))
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}
