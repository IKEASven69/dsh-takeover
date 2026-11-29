/**
 * 0.3 战略版 UI 渲染层（纯函数、零依赖、可单测）。
 * 把 8 个数据面模块的输出渲染成自包含 HTML 片段（--tk-* 语义 token），
 * 供现有「导出 HTML 报告」与面板只读视图复用——不引入 React、不碰 client.ts 主体。
 *
 * 纪律：
 * - 所有外来字段一律 escHtml 转义（卡面/回执/团队文本是数据不是指令）；
 * - 防御式读取 unknown（模块返回规范信封 {ok,...}，也兼容裸值）；
 * - fail-open：输入非法返回空片段/占位说明，绝不 throw；
 * - 不编造数据：字段缺席如实标注「暂无/不可得」。
 * @module dsh-takeover/v3-view
 */
import type { TimingResult } from './timing-economics.ts'

/** 轻量 HTML 转义（与 client.ts escHtml 同口径：& < > " ' 全转义） */
export function escHtml(v: unknown): string {
  if (v === null || v === undefined) return ''
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function obj(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

/** 拆规范信封 {ok:true,...} → data；{ok:false} → null（含 error 由调用方酌情呈现） */
function unwrap(v: unknown): { data: Record<string, unknown>; error?: string } | null {
  const o = obj(v)
  if (o === null) return null
  if (o['ok'] === false) return { data: {}, error: typeof o['error'] === 'string' ? o['error'] : '未知错误' }
  if (o['ok'] === true) return { data: o }
  // 裸 data 对象也接受
  return { data: o }
}

const COLOR_LABEL: Record<string, string> = { ok: '正常', warn: '注意', critical: '紧急' }

/** 决策条：把 v3/decision 的 buildDecisionBasis 输出渲染成一条可操作提示 */
export function renderDecisionStrip(decision: unknown): string {
  const u = unwrap(decision)
  if (u === null) return ''
  if (u.error !== undefined) return `<div class="bt-banner bt-banner-info" data-v3="decision-unavailable">决策依据不可得：${escHtml(u.error)}</div>`
  const d = u.data
  const color = typeof d['color'] === 'string' ? d['color'] : 'ok'
  const label = COLOR_LABEL[color] ?? color
  const basis = typeof d['basis'] === 'string' ? d['basis'] : '暂无决策依据'
  const signals = Array.isArray(d['signals']) ? (d['signals'] as unknown[]).filter((x) => typeof x === 'string') : []
  const recommend = d['recommendHandoff'] === true
  const signalHtml = signals.length > 0
    ? `<ul class="v3-signal-list">${signals.map((s) => `<li>${escHtml(s)}</li>`).join('')}</ul>`
    : ''
  const action = recommend ? '建议现在交接（点「交出去」生成可审查现场包）' : '可继续当前会话'
  return `<div class="bt-banner ${color === 'critical' ? 'bt-banner-err' : 'bt-banner-info'}" data-v3="decision" data-color="${escHtml(color)}">` +
    `<strong>[${escHtml(label)}] ${escHtml(basis)}</strong>` +
    signalHtml +
    `<div class="v3-action">${escHtml(action)}</div>` +
    `</div>`
}

/**
 * 恢复卡只读视图（0.3-F3 救生艇 2.0 接线）：把 buildRecoveryCard 输出规整成
 * 面板条可直接渲染的最小字段。纯展示规整，不做任何恢复动作、不执行 steps 里的
 * 命令串（那是数据不是指令）。输入非法 / 非 ok 信封 / 缺 trigger → null（零渲染）。
 * steps 保留结构化三字段，文案（受阻标注等）由消费端按 locale 拼。
 */
export function recoveryCardView(card: unknown): {
  trigger: string
  level: string
  basis: string
  steps: Array<{ title: string; blocked: boolean; action?: string }>
  blockedCount: number
  checksum?: string
  unknowns: string[]
} | null {
  const o = obj(card)
  if (o === null) return null
  if (o['ok'] === false) return null
  const trigger = typeof o['trigger'] === 'string' ? o['trigger'] : ''
  if (trigger === '') return null
  const basis = typeof o['basis'] === 'string' ? o['basis'] : ''
  const level = typeof o['level'] === 'string' ? o['level'] : 'unknown'
  const plan = obj(o['plan'])
  const stepsRaw = plan !== null && Array.isArray(plan['steps']) ? plan['steps'] : []
  const steps: Array<{ title: string; blocked: boolean; action?: string }> = []
  for (const s of stepsRaw) {
    const st = obj(s)
    if (st === null) continue
    const title = typeof st['title'] === 'string' ? st['title'] : ''
    if (title === '') continue
    const action = typeof st['action'] === 'string' && st['action'] !== '' ? st['action'] : undefined
    steps.push({ title, blocked: st['status'] === 'blocked', ...(action !== undefined ? { action } : {}) })
  }
  const blockedCount = typeof plan?.['blockedCount'] === 'number' ? plan['blockedCount'] : steps.filter((s) => s.blocked).length
  const snapshot = obj(o['snapshot'])
  const checksum = snapshot !== null && typeof snapshot['checksum'] === 'string' && snapshot['checksum'] !== '' ? snapshot['checksum'] : undefined
  const unknowns = Array.isArray(o['unknowns']) ? (o['unknowns'] as unknown[]).filter((x): x is string => typeof x === 'string') : []
  return { trigger, level, basis, steps, blockedCount, ...(checksum !== undefined ? { checksum } : {}), unknowns }
}

/** 团队面板：needsHumanAttention + mergeTeamStates 的可读视图（无数据时如实空态） */
export function renderTeamPanel(attention: unknown, merged: unknown): string {
  const a = unwrap(attention)
  const m = unwrap(merged)
  if ((a === null && m === null) || (a?.error !== undefined && m?.error !== undefined)) {
    return '<div class="v3-empty" data-v3="team-unavailable">团队 worker 状态尚未接入，暂无可接管的团队交接点。</div>'
  }
  const data = a?.data ?? m?.data ?? {}
  const needed = data['needed'] === true || (typeof data['actionableCount'] === 'number' && data['actionableCount'] > 0)
  const urgent = typeof data['urgent'] === 'string' && data['urgent'] !== '' ? data['urgent'] : ''
  const readyCount = typeof data['readyCount'] === 'number' ? data['readyCount'] : 0
  const actionableCount = typeof data['actionableCount'] === 'number' ? data['actionableCount'] : 0
  const teams = m?.data['teams']
  const rows = Array.isArray(teams)
    ? teams.map((t) => {
        const o = obj(t)
        if (o === null) return ''
        return `<li>${escHtml(o['teamId'] ?? '')} · 需人 ${escHtml(o['actionable'] ?? 0)} · 就绪 ${escHtml(o['readyCount'] ?? 0)}</li>`
      }).join('')
    : ''
  return `<div class="v3-panel" data-v3="team">` +
    `<div class="v3-stat">需人接管 ${escHtml(actionableCount)} · 就绪折叠 ${escHtml(readyCount)}</div>` +
    (needed && urgent !== '' ? `<div class="v3-urgent">最紧急：${escHtml(urgent)}</div>` : '') +
    (rows !== '' ? `<ul class="v3-team-list">${rows}</ul>` : '<div class="v3-empty">当前无需要人接管的 worker。</div>') +
    `</div>`
}

/** 设备签收面：renderDeviceInbox 的四分组只读视图 */
export function renderDeviceConsole(view: unknown): string {
  const u = unwrap(view)
  if (u === null) return ''
  if (u.error !== undefined) return `<div class="v3-empty" data-v3="devices-unavailable">设备签收面不可得：${escHtml(u.error)}</div>`
  const d = u.data
  const groups = obj(d['groups']) ?? d
  const sections: Array<[string, string]> = [
    ['needsMe', '需要我接管'],
    ['mine', '我已接管'],
    ['archived', '已归档'],
    ['stale', '已失效'],
  ]
  const html = sections.map(([key, label]) => {
    const items = groups[key]
    const rows = Array.isArray(items)
      ? items.map((x) => {
          const o = obj(x)
          if (o === null) return ''
          return `<li data-id="${escHtml(o['id'] ?? '')}"><strong>${escHtml(o['title'] ?? o['id'] ?? '')}</strong>` +
            `<span class="v3-meta">${escHtml(o['source'] ?? '')} · ${escHtml(o['updatedAt'] ?? '')}</span></li>`
        }).join('')
      : ''
    return `<section class="v3-group" data-group="${escHtml(key)}"><h4>${escHtml(label)}（${Array.isArray(items) ? items.length : 0}）</h4>` +
      (rows !== '' ? `<ul>${rows}</ul>` : '<div class="v3-empty">无</div>') + `</section>`
  }).join('')
  const other = typeof d['otherDevices'] === 'number' ? d['otherDevices'] : undefined
  return `<div class="v3-panel" data-v3="devices">${html}` +
    (other !== undefined ? `<div class="v3-meta">他设备持有 ${escHtml(other)} 张（不隐藏）</div>` : '') + `</div>`
}

/** 漂移报告摘要：memory-drift 的 markdown/json 报告以纯文本区块呈现（已由模块消毒） */
export function renderDriftBlock(reportMd: unknown): string {
  const u = unwrap(reportMd)
  if (u === null) return ''
  if (u.error !== undefined) return `<div class="v3-empty" data-v3="drift-unavailable">漂移审计不可得：${escHtml(u.error)}</div>`
  const text = typeof u.data['text'] === 'string' ? u.data['text'] : ''
  // 模块已在渲染边界消毒；这里再 esc 一层，保证零注入
  return `<pre class="v3-drift" data-v3="drift">${escHtml(text)}</pre>`
}

/** 0.3 汇总控制台：把多路数据拼成一个自包含 HTML 片段 */
export function renderV3Console(parts: {
  decision?: unknown
  team?: { attention?: unknown; merged?: unknown }
  devices?: unknown
  drift?: unknown
}): string {
  const p = obj(parts) ?? {}
  const chunks: string[] = []
  if (p['decision'] !== undefined) chunks.push(renderDecisionStrip(p['decision']))
  if (p['team'] !== undefined) {
    const t = obj(p['team']) ?? {}
    chunks.push(renderTeamPanel(t['attention'], t['merged']))
  }
  if (p['devices'] !== undefined) chunks.push(renderDeviceConsole(p['devices']))
  if (p['drift'] !== undefined) chunks.push(renderDriftBlock(p['drift']))
  return `<div class="v3-console" data-v3="console">${chunks.join('\n')}</div>`
}
