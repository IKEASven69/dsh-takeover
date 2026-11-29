/**
 * dsh-takeover 浏览器半：设置页「dsh-takeover」卡 + 接力工作台（composer 浮层）。
 * 设置卡（DESIGN.md §4 设置卡页签，三段页签、禁止长滚动）：命令速览（/handoff · /inbox ·
 * /resume-*，mono 键+说明）/ 支持矩阵（二十三家读取器：规范名+品牌图标、会话数、状态 pill、
 * 启用开关）/ 开关语义说明。工作台（收件箱概览即时过滤 + 相邻重复卡分组 + 「新」卡徽标
 * （localStorage 已见集，键含 HANDOFF_HOME 散列）+ 展开看目标段预览 + 单卡/全部导出 .md +
 * 导出 HTML 报告（自包含单文件，state→html 为可单测纯函数）+ archived 计数 + 清空归档）
 * 在 slim 模式下由输入框「接力」按钮唤出，老宿主降级时内嵌在设置卡页签之外常驻。
 * 文案走宿主 i18n：ctx.locale 注册本卡词典（zh/en）+ bind 出 t()，
 * 语言切换经 locale revision 驱动重渲染（宿主缺席时回退 zh 静态词典）。
 * 数据通路走同源 fetch 直连 host 路由 /dsh-takeover/*。
 * 取件不在设置卡做——会话里 /inbox。
 * host 侧并行落地中的扩展字段（机器信封字符数 / 四态覆盖率）走防御式读取：
 * 字段缺席即整行/徽标不显示，绝不硬造。
 * @module dsh-takeover/client
 */

import { Component, createElement, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
// 0.2.0：一方客户端插件直接收 cordis Context。
import type { Context } from '@deepseek-ai/cordis'
// Type-only: ctx.slots（SlotRegistry 服务）由 ui-renderer 的 cordis Context 合并提供。
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
// Type-only: pulls the settings shell's SlotMap merge (the 'settings.section' entry).
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// Type-only: ctx.locale（LocaleRuntime）由 dsh-client-locale 的 Context 增强提供。
import type { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
// Type-only: Translate 形态（(key, params) => string，{name} 占位）。
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'
import { BRAND_FULL_SVG, BRAND_MARKS, PROVIDER_LABEL } from './brand-icons.ts'
import type { BrandMark } from './brand-icons.ts'
import { RESUME_PROVIDERS } from './providers.ts'
import { DICTS, NS, failCodeText, interpolate } from './locales.ts'
import {
  cardMarkdown,
  displayTitleOf,
  filterPending,
  groupAdjacent,
  loadSeenSet,
  newIdsOf,
  pendingListMarkdown,
  saveSeenSet,
  sourceFacets,
  seenStorageKey,
  addressBucketOf,
  pointedMachineOf,
} from './inbox-view.ts'
import type { PendingGroup, SeenStore } from './inbox-view.ts'
import { recoveryCardView } from './v3-view.ts'
import type { TakeoverState, PendingRow, ProviderRow } from './settings.ts'
import type { MemorySourceRow } from './memory.ts'
import {
  cwdFacets,
  depositCommand,
  filterByCwd,
  filterSessions,
  humanChars,
  isSubagentSession,
  OUTBOUND_LABELS,
  OUTBOUND_TARGETS,
  outboundCommand,
  pickupCommand,
  projectColor,
  relTime,
  shortId,
  takeoverCommand,
  uiNavigatorOf,
} from './browser-view.ts'
import type { OutboundTarget, SessionListBody, SessionPreviewBody, SessionRow } from './browser-view.ts'
// 0.3 爆款点：可视化抢救报告（纯函数 HTML，模块内已全量转义）——抢出成功后就地呈现
import { renderRescueReport } from './rescue-report.ts'

/** 卡片渲染语言（跟随宿主 active locale；未登记语言回退 zh）。
 * 导出——报告纯函数按 lang 出 <html lang> 与文案注入，单测两套词典都要能过。 */
export type Lang = 'zh' | 'en'

// ---------------------------------------------------------------------------
// i18n：注册本卡词典并绑定 t。宿主 locale 服务缺席（旧宿主/非浏览器）时
// 回退 zh 静态词典 + 本地插值，保证卡片永远可用。
// ---------------------------------------------------------------------------

const tCache = new WeakMap<object, Translate>()

/**
 * 防御式取宿主 locale 服务：cordis 对未挂载服务的属性访问会直接 throw
 * （locale 插件可能晚于本插件挂载），绝不能让异常从渲染工厂里逃出去。
 */
function resolveLocale(ctx: Context): LocaleRuntime | undefined {
  try {
    const l: unknown = (ctx as unknown as { locale?: unknown }).locale
    return l !== null && typeof l === 'object' ? (l as LocaleRuntime) : undefined
  } catch {
    return undefined
  }
}

function makeT(ctx: Context): Translate {
  const hit = tCache.get(ctx)
  if (hit !== undefined) return hit
  const locale = resolveLocale(ctx)
  let t: Translate
  if (locale !== undefined && typeof locale.register === 'function' && typeof locale.bind === 'function') {
    try {
      locale.register(NS, 'zh', DICTS.zh)
      locale.register(NS, 'en', DICTS.en)
      t = locale.bind(NS)
    } catch (e) {
      // 重复注册（HMR 重跑）/宿主词典约束变化：降级静态 zh，卡片不塌
      console.warn('[dsh-takeover] locale register/bind 失败，回退静态词典：', e)
      t = (key, params) => interpolate(DICTS.zh[String(key)] ?? String(key), params)
    }
  } else {
    t = (key, params) => interpolate(DICTS.zh[String(key)] ?? String(key), params)
  }
  tCache.set(ctx, t)
  return t
}

/** 宿主 active locale → 卡片渲染语言 */
function langOf(locale: LocaleRuntime | undefined): Lang {
  try {
    return locale?.getLocale().active === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

/**
 * 宿主主题探测：宿主主题是 CSS 模块字面色、不暴露 --muted 令牌，
 * prefers-color-scheme 又只跟系统不跟宿主；宿主切主题换的是背景（浅=白底，
 * 深=黑底），文字色恒定。所以按 body 背景色亮度判断明暗，给 muted /
 * 语义色选对轴。每次渲染现算（主题切换后任意交互即校正）。
 * forceDark：工作台面（DESIGN.md §1 近黑画布指挥台）自铺 --tk-canvas，恒走暗轴
 * ——设置卡内嵌（老宿主降级）落在浅色宿主页里也不翻白。
 */
function themeVars(forceDark = false): Record<string, string> {
  let dark = true
  try {
    if (forceDark) return darkVars()
    // body 背景透明（rgba alpha 0 / 空）时退化到 html 根元素——部分宿主只给根上底色
    let bg = getComputedStyle(document.body).backgroundColor
    if (bg === '' || /rgba?\([^)]*\/\s*0\s*\)/.test(bg) || bg === 'transparent') {
      bg = getComputedStyle(document.documentElement).backgroundColor
    }
    // oklch/oklab 等 modern 色彩函数抓不出 r/g/b（`oklch(0.98 0 0)` 会被 \d+ 抓成 r=0,g=98）——
    // 提取首参亮度分量判明暗（0~1 或百分比），解析不了再退 rgb/深色保底
    const modern = /^(oklch|oklab|lab|lch)\(\s*([\d.]+)(%?)/.exec(bg)
    if (modern) {
      const l = Number(modern[2]) * (modern[3] === '%' ? 0.01 : 1)
      dark = l <= 0.5
    } else {
      const m = bg.match(/\d+/g)
      if (m && m.length >= 3) {
        const [r = 0, g = 0, b = 0] = m.map(Number)
        dark = (0.299 * r + 0.587 * g + 0.114 * b) / 255 <= 0.5
      }
    }
  } catch {
    /* 保底按深色 */
  }
  return dark
    ? darkVars()
    : {
        '--bt-a-text': '#4f46e5',
        '--bt-mut': 'rgba(30,41,59,.72)',
        '--bt-ok': '#15803d',
        '--bt-warn': '#b45309',
        '--bt-err': '#d93025',
        '--bt-card': 'rgba(15,23,42,.04)',
        '--bt-line': 'rgba(15,23,42,.12)',
        '--bt-id': 'rgba(30,41,59,.55)',
        '--bt-inset': 'inset 0 1px 0 rgba(255,255,255,.7)',
        // 壳层亮轴：白阶渐变
        '--bt-shell-bg': 'linear-gradient(180deg, #ffffff, #f4f5f7)',
        '--bt-shell-border': 'rgba(15,23,42,.12)',
        '--bt-shell-edge': 'linear-gradient(90deg, #6366F1, #8B5CF6, #6366F1)',
      }
}

/** 暗轴 --bt-* 令牌（宿主深色页 / 工作台画布内恒用）。文字与描边值对齐
 * DESIGN.md §2 的 --tk-* 三级文字与两级描边，内层组件（卡行/chips/输入框）
 * 不改一行也落在同一调色板上。 */
function darkVars(): Record<string, string> {
  return {
    '--bt-a-text': '#c7cdfd',
    '--bt-mut': '#9aa3b5',
    '--bt-ok': '#34d399',
    '--bt-warn': '#fbbf24',
    '--bt-err': '#fb7185',
    // 三级表面：canvas（浮层壳/面板自身，不另铺色）→ 卡（透明/极淡底+描边）
    // → 嵌套面（--bt-card，比卡再抬一档，预览块/输入框/会话行用）
    '--bt-card': 'rgba(255,255,255,.032)',
    '--bt-line': 'rgba(255,255,255,.075)',
    '--bt-id': '#6b7386',
    '--bt-hover': 'rgba(255,255,255,.055)',
    // 壳层（浮层模态本体）：近黑画布 + 发光描边——与宿主页立即拉开层次
    '--bt-shell-bg': 'linear-gradient(180deg, #0e0f13, #08090a)',
    '--bt-shell-border': 'rgba(255,255,255,.12)',
    '--bt-shell-edge': 'linear-gradient(90deg, #6366F1, #8B5CF6, #6366F1)',
    // 顶部 1px 内发光（描边浮现卡的内高光，随明暗轴换色）
    '--bt-inset': 'inset 0 1px 0 rgba(255,255,255,.06)',
  }
}

// 注意：不要把 'sidebarRightTabs' 加进 inject——第三方插件入口的加载器对未知
// 服务名会直接判激活失败（实测 0.2.0-rc.2 整卡全灭）。服务在客户端根上下文，
// 走 ctx.root 探测（与 sessionController 同款路径），缺席即降级。
export const inject = ['slots', 'locale']

// ---------------------------------------------------------------------------
// 品牌图标：assets/icon.svg 的内联副本（改图标时两边同步）。
// 圆角方底 + 接管意象（双箭头 » 进格 |，读作"接管席位"），渐变 #6366F1→#8B5CF6。
// 渐变 id 加 bt- 前缀避免与宿主页面里的 defs 撞名。
// ---------------------------------------------------------------------------

export const HELP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
export const MEMORY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>'

const ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%" role="img" aria-label="dsh-takeover">' +
  '<defs>' +
  '<linearGradient id="bt-bg" x1="0" y1="0" x2="1" y2="1">' +
  '<stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#8B5CF6"/>' +
  '</linearGradient>' +
  '<linearGradient id="bt-sheen" x1="0" y1="0" x2="0" y2="1">' +
  '<stop offset="0" stop-color="#ffffff" stop-opacity=".26"/>' +
  '<stop offset=".55" stop-color="#ffffff" stop-opacity="0"/>' +
  '</linearGradient>' +
  '</defs>' +
  '<rect x="2" y="2" width="60" height="60" rx="15" fill="url(#bt-bg)"/>' +
  '<rect x="2" y="2" width="60" height="60" rx="15" fill="url(#bt-sheen)"/>' +
  '<rect x="2.75" y="2.75" width="58.5" height="58.5" rx="14.25" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="1.5"/>' +
  '<g fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M15 19 L27 32 L15 45"/>' +
  '<path d="M29 19 L41 32 L29 45"/>' +
  '</g>' +
  '<rect x="46.5" y="17" width="6" height="30" rx="3" fill="#ffffff" opacity=".9"/>' +
  '</svg>'

// ---------------------------------------------------------------------------
// Provider 图标：官方矢量逐家在册（见 brand-icons.ts 的来源清单）；
// gemini（第 9 家读取器）暂无在册官方矢量，走兜底小标不出冒牌标。
// 常规形态 = 官方 tile 底色 + 官方 path（fill 逐 path 保真）；
// workbuddy = 官方完整 SVG 整体内嵌（自带渐变圆底）。
// ---------------------------------------------------------------------------

function providerMark(name: string): BrandMark | null {
  const m = BRAND_MARKS[name]
  return m ?? null
}

/** 项目文件夹图标：实心小夹子，颜色=项目身份色（projectColor）。
 * 会话浏览器的项目筛选 chips 与行内项目标同源同色——同一项目跨视图一眼可认。 */
function FolderIcon({ color, size = 13 }: { color: string; size?: number }): ReturnType<typeof createElement> {
  return createElement('svg', {
    viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true, style: { flex: 'none', display: 'block' },
  },
    createElement('path', {
      d: 'M1.5 4A1.5 1.5 0 0 1 3 2.5h3.1c.44 0 .86.2 1.14.53l.9 1.07H13A1.5 1.5 0 0 1 14.5 5.6V12A1.5 1.5 0 0 1 13 13.5H3A1.5 1.5 0 0 1 1.5 12V4Z',
      fill: color,
    }),
  )
}

function ProviderIcon({ name, size = 20 }: { name: string; size?: number }): ReturnType<typeof createElement> {
  const full = BRAND_FULL_SVG[name]
  if (full !== undefined) {
    return createElement('span', {
      className: 'bt-icon bt-icon-full',
      style: { width: size, height: size },
      title: PROVIDER_LABEL[name] ?? name,
      dangerouslySetInnerHTML: { __html: full },
    })
  }
  const mark = providerMark(name)
  if (mark === null) {
    // 未知来源（实践中只有 dsh 宿主自己）：用本插件品牌小标，不出字母块
    return createElement('span', {
      className: 'bt-icon',
      style: { background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', width: size, height: size },
      title: PROVIDER_LABEL[name] ?? name,
      dangerouslySetInnerHTML: { __html: '<svg viewBox="0 0 64 64" width="100%" height="100%"><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19 L27 32 L15 45"/><path d="M29 19 L41 32 L29 45"/></g></svg>' },
    })
  }
  return createElement('span', {
    className: 'bt-icon',
    style: { background: mark.tile, width: size, height: size },
    title: PROVIDER_LABEL[name] ?? name,
  }, createElement('svg', { viewBox: mark.viewBox, width: Math.round(size * 0.64), height: Math.round(size * 0.64), 'aria-hidden': true },
    ...mark.paths.map((p, i) => createElement('path', { key: i, d: p.d, fill: p.fill }))),
  )
}

// ---------------------------------------------------------------------------
// 样式：颜色尽量继承宿主令牌（--accent/--border/--muted），兜底值保证浅色可读；
// 深色模式下兜底值整体换轴（prefers-color-scheme），宿主令牌在场时天然跟随主题。
// ---------------------------------------------------------------------------

/**
 * DESIGN.md §2/§6 语义 token（--tk-*）：一处定义——CSS 经 TK_DECLS 注入
 * .bt-panel，浮层壳（在 .bt-panel 之外）行内展开同一份；组件规则只许引用
 * var(--tk-*)，禁止裸色值绕过 token（DESIGN.md DON'T）。
 * 动效 token 沿用 --bt-ease/--bt-dur（cubic-bezier(.4,0,.2,1) + 160ms，同 §7）。
 */
const TK_TOKENS = {
  // canvas：近黑画布 + 顶部品牌径向辉光（§2）；壳与内嵌工作台共用一份背景
  '--tk-canvas': '#0a0c11',
  '--tk-canvas-bg':
    'radial-gradient(900px 340px at 22% -8%, rgba(99,102,241,.16), transparent 60%), ' +
    'radial-gradient(700px 300px at 90% -12%, rgba(167,139,250,.10), transparent 60%), var(--tk-canvas)',
  // surface 两级 + 导航轨微底
  '--tk-surface': 'rgba(255,255,255,.032)',
  '--tk-surface-2': 'rgba(255,255,255,.055)',
  '--tk-rail': 'rgba(255,255,255,.018)',
  // line 两级
  '--tk-line': 'rgba(255,255,255,.075)',
  '--tk-line-2': 'rgba(255,255,255,.13)',
  // text 三级
  '--tk-text': '#e7eaf2',
  '--tk-mut': '#9aa3b5',
  '--tk-dim': '#6b7386',
  // 唯一 accent 渐变（§2：logo/主按钮/导航选中/win 顶条）+ 选中态文字/软底
  '--tk-a': '#818cf8',
  '--tk-a2': '#a78bfa',
  '--tk-a-text': '#c7cdfd',
  '--tk-a-soft': 'rgba(129,140,248,.14)',
  '--tk-a-line': 'rgba(129,140,248,.5)',
  '--tk-grad': 'linear-gradient(135deg, #6366F1, #8B5CF6)',
  '--tk-edge-grad': 'linear-gradient(90deg, #6366F1, #a78bfa, #6366F1)',
  // 渐变上的文字/滑块色（§2 on-accent）——规则里不再写 #fff
  '--tk-on-accent': '#fff',
  // 品牌辉光投影闭集（§2/§6）：glow = logo + primary 按钮；glow-ctl = 选中页签等紧凑控件
  '--tk-glow': '0 4px 14px rgba(99,102,241,.4)',
  '--tk-glow-ctl': '0 2px 10px rgba(99,102,241,.3)',
  // 状态三色（闭集，§2）
  '--tk-ok': '#34d399',
  '--tk-warn': '#fbbf24',
  '--tk-err': '#fb7185',
  // 状态底纹/描边（§4 pill；0.27 功能13 回执横幅同源）——tint 只在这里定义一次，
  // err 与 ok/warn 同法成对补齐（三色闭集各自的底纹/描边，横幅组件零裸色）
  '--tk-ok-soft': 'rgba(52,211,153,.1)',
  '--tk-ok-line': 'rgba(52,211,153,.3)',
  '--tk-warn-soft': 'rgba(251,191,36,.1)',
  '--tk-warn-line': 'rgba(251,191,36,.3)',
  '--tk-err-soft': 'rgba(251,113,133,.1)',
  '--tk-err-line': 'rgba(251,113,133,.3)',
  // 唯一投影：浮层本体（§6）
  '--tk-shadow': '0 24px 70px rgba(0,0,0,.5)',
}
const TK_DECLS = Object.entries(TK_TOKENS).map(([k, v]) => `${k}: ${v};`).join(' ')

/** 导航轨图标（lucide 同款线性笔触，24 viewBox stroke=currentColor；UI 字形
 * 非品牌标，不涉「禁止虚构官方矢量」约束）。记忆快照字形与记忆卡折叠栏
 * 头部的图标同源（lucide database），独立一份避免图标计数误报。 */
const NAV_ICONS = {
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  browser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.07 4.93A10 10 0 0 0 6.99 3.34"/><path d="M4 6h.01"/><path d="M2.29 9.62A10 10 0 1 0 21.31 8.35"/><path d="M16.24 7.76A6 6 0 1 0 8.23 16.67"/><path d="M12 18h.01"/><path d="M17.99 11.66A6 6 0 0 1 15.77 16.67"/><circle cx="12" cy="12" r="2"/><path d="m13.41 10.59 5.66-5.66"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z"/><path d="M6 12h16"/></svg>',
  memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
}

const CSS = `
.bt-panel { display: flex; flex-direction: column; gap: 16px; padding: 4px 0 10px;
  container-type: inline-size;
  --bt-a: var(--accent, #6366f1); --bt-ok: #15803d; --bt-warn: #b45309; --bt-err: #d93025;
  --bt-line: var(--border, rgba(127,127,127,.2)); --bt-mut: rgba(30,41,59,.72); --bt-pulse-dur: 1.2s;
  --bt-card: var(--bg, rgba(127,127,127,.05)); --bt-hover: rgba(127,127,127,.07);
  --bt-shadow: 0 1px 2px rgba(16,24,40,.05), 0 12px 32px -18px rgba(16,24,40,.16);
  /* 动效 token：全套 transition/animation 只吃这两个值（D 批收敛，不再零散调参） */
  --bt-ease: cubic-bezier(.4,0,.2,1); --bt-dur: 160ms;
  /* 顶部 1px 内发光（明轴默认；暗轴由 themeVars 按 body 亮度覆写） */
  --bt-inset: inset 0 1px 0 rgba(255,255,255,.7);
  /* DESIGN.md §2/§6 语义 token（唯一定义见 TK_TOKENS） */
  ${TK_DECLS} }
/* ===== 工作台重排（DESIGN.md §5）：左导航轨 148px + 右侧全宽视图，两栏拼盘废除 ===== */
/* 浮层挂载（bt-bounded）：面板吃满浮层剩余高、贴壳零内距；滚动责任下沉到 .tk-scroll */
.bt-bounded { flex: 1 1 auto; min-height: 0; overflow: hidden; gap: 0; padding: 0; }
/* 屏幕阅读器专用（浮层标题：壳内唯一可见文字是导航轨，dialog 可及名走这里） */
.tk-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tk-body { display: flex; flex: 1 1 auto; min-height: 0; color: var(--tk-text); }
/* 设置卡内嵌（老宿主降级，无浮层壳）：工作台自铺 canvas+辉光，成为页内一块深色指挥台 */
.bt-panel:not(.bt-bounded) .tk-body { background: var(--tk-canvas-bg); border: 1px solid var(--tk-line);
  border-radius: 16px; overflow: hidden; min-height: 480px; }
/* 导航轨：164px（148 会截断「会话浏览器」——真宿主验收 11-02 抓的），logo+四视图+上手指南+版本徽标（§4 导航轨项 / §5 布局） */
.tk-rail { width: 164px; flex: none; box-sizing: border-box; border-right: 1px solid var(--tk-line);
  background: var(--tk-rail); padding: 14px 10px; display: flex; flex-direction: column; gap: 4px; }
.tk-brand { display: flex; align-items: center; gap: 8px; padding: 4px 8px 14px; min-width: 0; }
.tk-brand-logo { width: 26px; height: 26px; flex: none; display: block; overflow: hidden; border-radius: 8px;
  filter: drop-shadow(var(--tk-glow)); }
.tk-brand-logo svg { display: block; }
.tk-brand b { font-size: 13px; font-weight: 600; letter-spacing: .01em; color: var(--tk-text); }
.tk-navitem { display: flex; align-items: center; gap: 9px; width: 100%; box-sizing: border-box;
  border: 0; background: transparent; color: var(--tk-mut); padding: 9px 10px; border-radius: 9px;
  font-size: 12.5px; font-weight: 500; font-family: inherit; cursor: pointer; text-align: left;
  position: relative; transition: background var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease); }
.tk-navitem:hover { background: var(--tk-surface); color: var(--tk-text); }
.tk-navitem:focus-visible { outline: 2px solid var(--tk-a); outline-offset: -2px; }
/* 键盘语法提示（0.27 功能10）：导航轨项右侧 mono 键位（G 和弦），速查表在指南视图 */
.tk-navkey { margin-left: auto; flex: none; font-size: 10px; font-family: ui-monospace, monospace;
  color: var(--tk-dim); letter-spacing: .02em; }
.tk-navitem[aria-pressed="true"] .tk-navkey { color: var(--tk-a-text); }
/* 待取件卡选中环（J/K 光标）：outline 走 token——不新增投影（§6 投影闭集不破） */
.bt-pending-cursor { outline: 2px solid var(--tk-a-line); outline-offset: -2px; }
/* 壳层关闭钮：右上角悬浮（视图头动作让出右缘，见 .bt-bounded .tk-head） */
.tk-close { position: absolute; top: 11px; right: 12px; z-index: 2; width: 26px; height: 26px;
  display: grid; place-items: center; border-radius: 8px; border: 1px solid var(--tk-line-2);
  background: var(--tk-surface); color: var(--tk-mut); font-size: 12px; font-family: inherit; cursor: pointer;
  transition: color var(--bt-dur, 160ms) var(--bt-ease, ease), border-color var(--bt-dur, 160ms) var(--bt-ease, ease); }
.tk-close:hover { color: var(--tk-text); border-color: var(--tk-a-line); }
.tk-close:focus-visible { outline: 2px solid var(--tk-a); outline-offset: 2px; }
/* 选中态：品牌渐变左缘光条 + --tk-a-soft 底（§4） */
.tk-navitem[aria-pressed="true"] { background: var(--tk-a-soft); color: var(--tk-a-text); font-weight: 600; }
.tk-navitem[aria-pressed="true"]::before { content: ''; position: absolute; left: -10px; top: 8px; bottom: 8px;
  width: 3px; border-radius: 0 3px 3px 0; background: var(--tk-grad); }
.tk-navitem .tk-ic { width: 15px; height: 15px; flex: none; display: inline-flex; }
.tk-navitem .tk-ic svg { width: 15px; height: 15px; display: block; }
.tk-navlabel { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tk-badge { margin-left: auto; flex: none; font-size: 10px; font-weight: 600; min-width: 17px; text-align: center;
  padding: 1px 5px; border-radius: 999px; box-sizing: border-box; background: var(--tk-a-soft); color: var(--tk-a-text);
  font-variant-numeric: tabular-nums; }
.tk-badge-hot { background: var(--tk-grad); color: var(--tk-on-accent); }
/* 上下文预警角标（0.26 集成接线）：语义色实底（DESIGN.md §2 三色纪律——黄=预警 红=危急） */
.tk-badge-warn { background: var(--tk-warn); color: #1f1f1f; }
.tk-badge-err { background: var(--tk-err); color: #fff; }
.tk-rail-foot { margin-top: auto; display: flex; flex-direction: column; gap: 2px; }
.tk-ver { margin: 8px 8px 0; font-size: 10px; color: var(--tk-dim); font-family: ui-monospace, monospace;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* 主区：视图头（15px 标题+一句副标+视图级动作，§5）+ 视图体内滚，头部与轨常驻 */
.tk-main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.tk-view { display: none; flex-direction: column; flex: 1 1 auto; min-height: 0; min-width: 0; }
.tk-view-on { display: flex; }
.tk-head { flex: none; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 15px 20px 13px; border-bottom: 1px solid var(--tk-line); }
.bt-bounded .tk-head { padding-right: 50px; }
/* 指南属展开体（§6）：虚线顶边分隔，不嵌卡片底色 */
.tk-view-guide .tk-head { border-bottom-style: dashed; }
.tk-view-guide .tk-scroll > .bt-card { background: transparent; border: 0; border-radius: 0; box-shadow: none; padding: 0; }
.tk-head-text { min-width: 0; }
.tk-h { margin: 0; font-size: 15px; font-weight: 600; letter-spacing: -.01em; line-height: 1.3; }
.tk-p { margin: 2px 0 0; font-size: 11px; color: var(--tk-mut); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tk-head-acts { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.tk-head .bt-filter { flex: 0 1 220px; min-width: 150px; height: 30px; }
.tk-scroll { flex: 1 1 auto; min-height: 0; min-width: 0; display: flex; flex-direction: column; gap: 13px;
  padding: 16px 20px 20px; }
.bt-bounded .tk-scroll { overflow-y: auto; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.18) transparent; }
.bt-bounded .tk-scroll::-webkit-scrollbar { width: 8px; }
.bt-bounded .tk-scroll::-webkit-scrollbar-thumb { background: var(--tk-line-2); border-radius: 999px; }
.bt-bounded .tk-scroll::-webkit-scrollbar-track { background: transparent; }
.tk-strips { flex: none; display: flex; flex-direction: column; gap: 8px; padding: 10px 20px 0; }
/* 收件箱概览瓦片（§4）：大数字 19px tabular + 小标签 + 左缘 3px 语义色条；窄容器两行（§8）。
   DOM 顺序=标签在前数字在后（读屏念「待取件 3」而非「3 待取件」），column-reverse 负责视觉上数字在上 */
.tk-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.tk-tile { background: var(--tk-surface); border: 1px solid var(--tk-line); border-radius: 12px;
  padding: 11px 13px 10px; position: relative; overflow: hidden; box-sizing: border-box; min-width: 0;
  display: flex; flex-direction: column-reverse; gap: 2px; }
.tk-tile::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
  background: var(--tk-tc, var(--tk-a)); opacity: .85; }
.tk-tile-num { font-size: 19px; font-weight: 600; letter-spacing: -.02em; line-height: 1.15;
  font-variant-numeric: tabular-nums; }
.tk-tile-lab { font-size: 11px; color: var(--tk-mut); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tk-tile-ok .tk-tile-num { color: var(--tk-ok); }
.tk-tile-warn .tk-tile-num { color: var(--tk-warn); }
.tk-tile-err .tk-tile-num { color: var(--tk-err); }
@container (max-width: 975px) {
  .tk-tiles { grid-template-columns: repeat(3, 1fr); }
  .tk-head { padding: 13px 16px 11px; }
  .tk-scroll { padding: 13px 16px 16px; }
  .tk-strips { padding: 10px 16px 0; }
}
/* 筛选行：未读开关居左、来源 chips 靠右随折行 */
.bt-filterrow { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; justify-content: space-between; }
.bt-filterrow .bt-chips { margin: 0; }
/* 只看新卡：独立复选框开关（未读数随显） */
.bt-newonly { display: inline-flex; align-items: center; gap: 6px; width: fit-content;
  font-size: 12px; color: var(--bt-mut); cursor: pointer; user-select: none; margin: 0; }
.bt-newonly:hover { color: var(--bt-a); }
.bt-newonly input { appearance: none; width: 14px; height: 14px; border-radius: 4px;
  border: 1px solid var(--bt-line); background: var(--bt-card); cursor: pointer; margin: 0;
  display: grid; place-content: center; transition: border-color var(--bt-dur) var(--bt-ease); }
.bt-newonly input::after { content: ''; width: 8px; height: 8px; transform: scale(0);
  background: var(--bt-a); border-radius: 2px; transition: transform var(--bt-dur) var(--bt-ease); }
.bt-newonly input:checked { border-color: var(--bt-a); }
.bt-newonly input:checked::after { transform: scale(1); }
/* 导出▾菜单：工具行右侧锚定的小浮层 */
.bt-export-wrap { position: relative; display: inline-flex; }
.bt-export-mask { position: fixed; inset: 0; z-index: 30; background: transparent; }
.bt-export-menu { position: absolute; top: calc(100% + 4px); right: 0; z-index: 31;
  display: flex; flex-direction: column; min-width: 168px; padding: 4px;
  background: var(--dsw-specific-input-major, var(--bt-card, #171717));
  border: 1px solid var(--bt-line); border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0,0,0,.4); }
.bt-export-item { display: block; width: 100%; text-align: left; border: none; background: transparent;
  color: inherit; font-size: 12px; font-family: inherit; padding: 7px 10px; border-radius: 7px;
  cursor: pointer; white-space: nowrap; }
.bt-export-item:hover { background: var(--bt-hover); }
.bt-export-item:disabled { opacity: .45; cursor: default; }
/* 浮现卡（A 批）：canvas 上不铺实色底——极淡底 + 1px 描边 + 顶部 1px 内发光，
   层级靠描边与内浮现表达，替换灰底块观感 */
.bt-card { background: rgba(127,127,127,.03); border: 1px solid var(--bt-line); border-radius: 12px;
  padding: 16px 18px; display: flex; flex-direction: column; gap: 12px;
  box-shadow: var(--bt-inset), var(--bt-shadow); }
.bt-head { display: flex; align-items: center; gap: 12px; }
.bt-logo { width: 40px; height: 40px; border-radius: 11px; flex: none; overflow: hidden;
  box-shadow: 0 2px 8px rgba(99,102,241,.35), inset 0 0 0 1px rgba(255,255,255,.18); }
.bt-logo svg { display: block; }
/* 两级标题阶梯（字体纪律）：.bt-title 14px 卡主标题（最高一级），.bt-title-sec
   13px 卡内节标题——节标题一律走后者，禁止行内 fontSize 覆写 */
.bt-title { font-weight: 700; font-size: 14px; letter-spacing: -.01em; }
.bt-title-sec { font-weight: 700; font-size: 13px; letter-spacing: -.01em; }
.bt-sub { font-size: 12px; color: var(--bt-mut); line-height: 1.55; }
.bt-spacer { flex: 1; }
.bt-badge { font-size: 10px; font-weight: 600; padding: 3px 10px; border-radius: 999px;
  color: var(--bt-mut); background: rgba(127,127,127,.1); border: 1px solid var(--bt-line);
  font-variant-numeric: tabular-nums; }
.bt-badge-hot { color: var(--bt-a); background: rgba(99,102,241,.1); border-color: rgba(99,102,241,.3); }
/* bare 根（SendCard / ForeignBrowser / MemoryCard 嵌入视图体时的无壳容器） */
.bt-bare { min-width: 0; }
.bt-btn { cursor: pointer; border-radius: 10px; font-size: 12px; font-weight: 500; padding: 6px 16px;
  border: 1px solid var(--bt-line); background: transparent; color: inherit; white-space: nowrap;
  transition: border-color var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease), background var(--bt-dur) var(--bt-ease), transform var(--bt-dur) var(--bt-ease); }
.bt-btn:disabled { opacity: .5; cursor: default; }
.bt-btn:not(:disabled):hover { border-color: var(--bt-a); color: var(--bt-a); transform: translateY(-1px); }
.bt-btn:not(:disabled):active { transform: translateY(0); }
.bt-btn-danger:not(:disabled):hover { border-color: var(--bt-err); color: var(--bt-err); }
.bt-btn-confirm { background: var(--bt-err); border-color: transparent; color: #fff; }
.bt-btn-confirm:not(:disabled):hover { color: #fff; transform: none; }
.bt-banner { font-size: 12px; line-height: 1.6; border-radius: 10px; padding: 8px 12px; }
/* 回执横幅三色闭集（0.27 功能13）：成功绿 / 待确认黄 / 失败红——状态三色唯一映射
   （DESIGN §2），底纹与描边一律 --tk-* token，组件零裸色；带 1px 同色描边与 pill 同语法。
   bt-banner-info 保留给非回执说明条（空态 / 检索失败等中性注记），不占三色闭集语义 */
.bt-banner-ok { color: var(--tk-ok); background: var(--tk-ok-soft); border: 1px solid var(--tk-ok-line); }
.bt-banner-warn { color: var(--tk-warn); background: var(--tk-warn-soft); border: 1px solid var(--tk-warn-line); }
.bt-banner-err { color: var(--tk-err); background: var(--tk-err-soft); border: 1px solid var(--tk-err-line); }
.bt-banner-info { color: var(--bt-mut); background: rgba(127,127,127,.08); }
/* 带伤接管门（0.3 样式修正）：中性 surface + 左侧黄色强调条——警示色只点标题与严重度，
   明细用中性文本色，避免整块黄底黄字淹没重点（截图审查：此前整块琥珀色可读性差） */
.bt-preflight-gate { background: var(--tk-surface); color: var(--tk-text); border: 1px solid var(--tk-line-2);
  border-left: 3px solid var(--tk-warn); border-radius: 10px; padding: 10px 12px; }
.bt-preflight-title { color: var(--tk-warn); font-weight: 600; }
.bt-preflight-basis { color: var(--tk-mut); }
.bt-preflight-group { margin-top: 6px; }
.bt-preflight-group-h { color: var(--tk-mut); font-size: 11px; text-transform: uppercase; letter-spacing: .04em;
  border-bottom: 1px solid var(--tk-line-2); padding-bottom: 3px; margin-bottom: 3px; }
.bt-preflight-line { display: flex; gap: 6px; min-width: 0; color: var(--tk-text); line-height: 1.5; }
.bt-preflight-dot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: 50%; margin-top: 5px; background: var(--tk-warn); }
.bt-preflight-dot-sev { background: var(--tk-err); }
/* 命令面板（0.27 功能9）：Ctrl/⌘+K 前门——fixed 居中浮在当前视图上（浮层态 z 高于壳内容，
   低于 chip 唤出层），底纹描边文字一律 --tk-* token，选中态同导航轨 a-soft 语法 */
.tk-palette-mask { position: fixed; inset: 0; z-index: 9999; background: var(--tk-mask, rgba(0,0,0,.32)); }
.tk-palette { position: fixed; top: 14%; left: 50%; transform: translateX(-50%); width: min(520px, 92vw);
  z-index: 10000; background: var(--tk-canvas-bg); color: var(--tk-text); border: 1px solid var(--tk-line-2);
  border-radius: 14px; box-shadow: var(--tk-shadow); overflow: hidden; }
.tk-palette-input { width: 100%; box-sizing: border-box; border: 0; outline: none; background: transparent;
  color: var(--tk-text); font-size: 13px; font-family: inherit; padding: 12px 14px; border-bottom: 1px solid var(--tk-line); }
.tk-palette-input::placeholder { color: var(--tk-dim); }
.tk-palette-list { max-height: 320px; overflow: auto; padding: 6px; display: grid; gap: 2px; }
.tk-palette-item { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; border: 0;
  background: transparent; color: var(--tk-text); font-size: 12.5px; font-family: inherit; padding: 8px 10px;
  border-radius: 8px; cursor: pointer; }
.tk-palette-item:hover { background: var(--tk-surface); }
.tk-palette-item[aria-selected="true"] { background: var(--tk-a-soft); color: var(--tk-a-text); font-weight: 600; }
.tk-palette-key { margin-left: auto; flex: none; font-size: 10px; font-family: ui-monospace, monospace;
  color: var(--tk-dim); border: 1px solid var(--tk-line); border-radius: 5px; padding: 1px 5px; }
.tk-palette-item[aria-selected="true"] .tk-palette-key { color: var(--tk-a-text); border-color: var(--tk-a-line); }
.tk-palette-empty { font-size: 12px; color: var(--tk-mut); padding: 14px; text-align: center; }
/* 卡行：描边浮现行——行层描边默认透明（占位不画框），hover 才浮现 1px 描边；
   未读行常驻品牌描边，长列表里不 hover 也能一眼分辨。常驻描边只留给卡与嵌套
   预览两级，行层不参与——30s 轮询整表刷新的长列表不成卡海。行入场无动画
   （刷新不闪），动效只挂在 hover/状态变化上（token：--bt-ease/--bt-dur） */
.bt-rows { display: flex; flex-direction: column; gap: 4px; }
.bt-pending { line-height: 1.45; display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: flex-start;
  border-radius: 12px; padding: 10px 12px; font-size: 12px;
  border: 1px solid transparent; position: relative; box-shadow: var(--bt-inset);
  cursor: pointer; transition: background var(--bt-dur) var(--bt-ease), border-color var(--bt-dur) var(--bt-ease); }
.bt-pending:hover { background: var(--bt-hover); border-color: var(--bt-line); }
.bt-pending:focus-visible { outline: 2px solid var(--bt-a); outline-offset: -2px; }
.bt-pending-open { background: var(--bt-hover); }
.bt-pending-unread { background: rgba(99,102,241,.07); border-color: rgba(99,102,241,.3); }
.bt-pending-unread:hover { background: rgba(99,102,241,.11); border-color: rgba(99,102,241,.45); }
.bt-pending-unread::before { content: ''; position: absolute; left: 0; top: 10px; bottom: 10px;
  width: 3px; border-radius: 999px; background: linear-gradient(180deg, #6366F1, #8B5CF6);
  transform-origin: top; animation: bt-bar-in var(--bt-dur) var(--bt-ease); }
@keyframes bt-bar-in { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.bt-pending-unread.bt-pending-open::before { top: 10px; }
.bt-pend-icon { flex: none; margin-top: 1px; }
.bt-pend-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.bt-pend-line1 { display: flex; align-items: baseline; gap: 8px; }
.bt-pending-title { flex: 1; min-width: 0; font-weight: 600; font-size: 13px; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bt-pend-time { flex: none; font-size: 11px; color: var(--bt-mut); font-variant-numeric: tabular-nums; }
.bt-pending-chev { flex: none; font-size: 10px; color: var(--bt-mut); align-self: flex-start; margin-top: 3px; transition: transform var(--bt-dur) var(--bt-ease); }
.bt-pending-open .bt-pending-chev { transform: rotate(90deg); }
.bt-pend-meta { display: flex; gap: 6px; align-items: baseline; font-size: 11px; color: var(--bt-mut);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.bt-pend-src { font-weight: 500; }
.bt-pend-dot { opacity: .45; }
.bt-pend-id { font-family: ui-monospace, monospace; font-size: 11px; color: var(--bt-id); }
/* 展开预览：内嵌软面板（圆角 + 描边 + 品牌左缘），与行体有明确从属关系 */
.bt-preview { flex-basis: 100%; font-size: 12px; line-height: 1.65; color: inherit;
  background: var(--bt-card); border: 1px solid var(--bt-line); border-left: 2px solid var(--bt-a);
  border-radius: 10px;
  padding: 9px 12px; margin: 6px 0 2px 2px; white-space: pre-wrap;
  word-break: break-word; display: flex; flex-direction: column; gap: 4px; }
.bt-preview-hint { font-size: 11px; color: var(--bt-mut); }
/* 展开态动作行：预览提示 + 单卡导出按钮 */
.bt-preview-actions { display: flex; align-items: center; gap: 8px; justify-content: space-between;
  white-space: normal; }
/* 0.27 机器锚点（取件首屏）：HEAD/分支/dirty/末命令+输出，值级保真 */
.bt-anchor { font-size: 12px; line-height: 1.6; color: var(--bt-mut); white-space: pre-wrap;
  word-break: break-word; border-left: 2px solid var(--bt-a); padding: 4px 8px; }
.bt-anchor b { color: var(--bt-text, inherit); font-weight: 600; }
/* 0.27 接力跳转条（父子互跳）：按钮走既有 token，坏链用 disabled + title 给理由 */
.bt-relay-jump { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px;
  color: var(--bt-mut); padding: 6px 0; }
.bt-relay-jump button { font-size: 12px; min-height: 26px; }
/* 0.27 交接预览-确认：六段可编辑 + 锚点 + 取消/确认 */
.bt-hp-mask { position: fixed; inset: 0; z-index: 9998; background: var(--tk-mask, rgba(0,0,0,.32)); }
.bt-hp { position: fixed; z-index: 9999; inset: 0; margin: auto; width: min(720px, calc(100vw - 24px)); }
.bt-hp-grid { display: grid; gap: 10px; }
.bt-hp-field { display: flex; flex-direction: column; gap: 4px; }
.bt-hp-field label { font-size: 12px; color: var(--bt-mut); font-weight: 600; }
.bt-hp-field textarea { width: 100%; box-sizing: border-box; min-height: 76px; resize: vertical;
  font: inherit; font-size: 13px; line-height: 1.6; color: var(--bt-text, inherit);
  background: var(--bt-card); border: 1px solid var(--bt-line); border-radius: 8px; padding: 8px 10px; }
.bt-hp-actions { display: flex; gap: 8px; justify-content: flex-end; align-items: center; margin-top: 10px; }
/* 收件箱工具行：即时过滤输入 + 导出全部（过滤词空 = 全量） */
.bt-inbox-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: -2px; }
.bt-inbox-toolbar .bt-filter { flex: 1 1 180px; }
/* 卡链历史（收件箱视图「历史」块）：块头复用 .bt-pending 行纪律；行与展开体同款 */
.bt-history { margin-top: 14px; border-top: 1px dashed var(--bt-line); padding-top: 10px; }
.bt-history-body { display: grid; gap: 6px; padding: 8px 0 2px; }
.bt-history-state { font-size: 12px; color: var(--bt-mut); padding: 2px 4px; }
.bt-history-err { color: var(--bt-err, #e5484d); }
.bt-history-row-wrap { display: grid; }
.bt-history-row { border: 0; }
.bt-history-stop { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.bt-filter { flex: 1; min-width: 0; height: 32px; box-sizing: border-box;
  border: 1px solid var(--bt-line); border-radius: 10px; background: var(--bt-card);
  color: inherit; font-size: 12px; padding: 0 10px; outline: none;
  transition: border-color var(--bt-dur) var(--bt-ease), box-shadow var(--bt-dur) var(--bt-ease); }
.bt-filter:focus { border-color: var(--bt-a); box-shadow: 0 0 0 3px rgba(99,102,241,.15); }
.bt-filter::placeholder { color: var(--bt-mut); opacity: .75; }
/* 行内小徽标：「新」（未展开过的卡）与分组计数，同一基座。
   C 批降饱和：低饱和底 + 1px 同色描边，视觉权重降一档；字号 11px——文案是中文（§3 下限，与 .tk-pill 同裁决） */
.bt-tag { font-size: 11px; font-weight: 600; line-height: 1.5; padding: 1px 8px;
  border-radius: 999px; flex: none; white-space: nowrap; box-sizing: border-box; letter-spacing: .01em; }
.bt-tag-new { color: var(--bt-warn); background: rgba(251,191,36,.08); border: 1px solid rgba(251,191,36,.32); }
.bt-tag-lowinfo { color: var(--bt-mut); background: rgba(127,127,127,.06); border: 1px solid var(--bt-line); }
.bt-tag-group { color: var(--bt-a); background: rgba(99,102,241,.08); border: 1px solid rgba(99,102,241,.3); }
/* 组内成员行：整体右缩进，视觉上挂在组头下 */
.bt-pending-member { margin-left: 20px; }
/* 行外壳（中性容器，内含 role=button 行 + 兄弟预览块）：延续原先行内 flex-wrap 布局 */
.bt-pending-wrap { display: flex; flex-wrap: wrap; }
/* ===== 设置卡（DESIGN.md §4 设置卡页签 / 原型窗口 2）=====
   自铺 canvas 的深色指挥台块（--bt-* 行内恒走暗轴，浅色宿主页里不翻白，同工作台内嵌处理）：
   头行（logo+标题+分段器+动作）+ 三段页签面板（命令速览 / 支持矩阵 / 开关语义），禁止长滚动一屏到底 */
.tk-set { position: relative; overflow: hidden; box-sizing: border-box; min-width: 0;
  background: var(--tk-canvas-bg); color: var(--tk-text); border: 1px solid var(--tk-line); border-radius: 16px;
  padding: 16px 20px 20px; display: flex; flex-direction: column; gap: 13px;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.05); }
/* 顶边 3px 品牌渐变条（§2：accent 渐变用于 win 顶条） */
.tk-set::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: var(--tk-edge-grad); opacity: .9; }
.tk-set-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
.tk-set-logo { width: 26px; height: 26px; flex: none; display: block; overflow: hidden; border-radius: 8px;
  filter: drop-shadow(var(--tk-glow)); }
.tk-set-logo svg { display: block; }
.tk-set-text { min-width: 0; flex: 0 1 auto; }
.tk-set-title { font-size: 13px; font-weight: 600; letter-spacing: -.01em; line-height: 1.3; color: var(--tk-text); }
.tk-set-sub { font-size: 11px; color: var(--tk-dim); margin-top: 1px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tk-set-acts { display: flex; align-items: center; gap: 8px; flex: none; }
/* 分段器：3px 内距容器 + 7px 圆角页签，选中页签品牌渐变（§4）；button+aria-selected 语义 */
.tk-tabs { display: flex; gap: 3px; padding: 3px; width: fit-content; max-width: 100%; box-sizing: border-box;
  background: var(--tk-surface); border: 1px solid var(--tk-line); border-radius: 9px; margin-left: auto; }
.tk-tab { border: 0; background: transparent; color: var(--tk-mut); font-family: inherit; font-size: 12px; font-weight: 500;
  line-height: 1.3; padding: 6px 15px; border-radius: 7px; cursor: pointer; white-space: nowrap;
  transition: background var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease); }
.tk-tab:hover { color: var(--tk-text); background: var(--tk-surface-2); }
.tk-tab:focus-visible { outline: 2px solid var(--tk-a); outline-offset: 2px; }
.tk-tab[aria-selected="true"] { background: var(--tk-grad); color: var(--tk-on-accent); font-weight: 600;
  box-shadow: var(--tk-glow-ctl); }
/* 面板：三块常驻挂载，hidden 切换（与工作台视图同一手法：display 由类控制，hidden 属性给语义） */
.tk-pane { display: none; flex-direction: column; gap: 10px; min-width: 0; }
.tk-pane-on { display: flex; }
.tk-pane[hidden] { display: none; }
.tk-pane-lead { font-size: 11px; color: var(--tk-dim); }
/* 命令速览网格：mono 键 + 说明文案（§3 代码 ui-monospace）；数据源不变（/handoff · /inbox · /resume-*） */
.tk-cmds { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 8px; }
.tk-cmd { display: flex; align-items: center; gap: 9px; min-width: 0; box-sizing: border-box;
  border: 1px solid var(--tk-line); border-radius: 9px; padding: 9px 12px; background: var(--tk-surface);
  transition: border-color var(--bt-dur) var(--bt-ease), opacity var(--bt-dur) var(--bt-ease); }
.tk-cmd:hover { border-color: var(--tk-a-line); }
.tk-cmd .bt-icon { width: 16px; height: 16px; flex: none; border-radius: 5px; }
.tk-cmd-key { font-family: ui-monospace, monospace; font-size: 11px; font-weight: 600; color: var(--tk-text); flex: none; }
.tk-cmd-key-primary { color: var(--tk-a-text); }
.tk-cmd-desc { font-size: 11px; color: var(--tk-mut); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tk-cmd-off { opacity: .42; }
.bt-icon { display: inline-flex; align-items: center; justify-content: center; border-radius: 6px;
  flex: none; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), 0 1px 2px rgba(0,0,0,.16); }
.bt-icon svg { display: block; }
.bt-icon-full { border-radius: 50%; }
.bt-icon-full svg { width: 100%; height: 100%; }
.bt-icon-letter { color: #fff; font-weight: 700; font-size: 11px; line-height: 1; letter-spacing: -.02em; user-select: none; }
/* 支持矩阵（二十三家）：名称列（品牌图标+规范名+mono id+哨兵提示）/ 会话数 / 状态 pill / 开关 */
.tk-mx { display: flex; flex-direction: column; }
.tk-mxr { display: grid; grid-template-columns: minmax(170px, auto) 1fr auto auto; gap: 11px; align-items: center;
  padding: 8px 4px; border-bottom: 1px solid var(--tk-line); border-radius: 8px;
  transition: opacity var(--bt-dur) var(--bt-ease), background var(--bt-dur) var(--bt-ease); }
.tk-mxr:hover { background: var(--tk-surface); }
.tk-mxr:last-child { border-bottom: 0; }
/* 灰行 = 本机未装或暂无会话（note 为空）；待确认行保持全亮，黄 pill 第一眼可辨 */
.tk-mxr-idle { opacity: .5; }
.tk-mxr-idle:hover { opacity: .85; }
.tk-mname-col { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.tk-mname-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
.tk-mname { font-size: 13px; font-weight: 600; letter-spacing: -.01em; color: var(--tk-text); white-space: nowrap; }
.tk-mid { font-family: ui-monospace, monospace; font-size: 11px; color: var(--tk-dim); }
/* 假 0 哨兵浮出：supported 且 note 非空时行内黄色小字（不只放 title），与 pill 同轴 */
.tk-mnote { font-size: 11px; line-height: 1.5; color: var(--tk-warn); max-width: 360px; overflow-wrap: anywhere; }
.tk-mstat { font-size: 11px; color: var(--tk-mut); text-align: right; overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; font-variant-numeric: tabular-nums; }
/* 云端导出落盘标（矩阵 stat 列内联）：有导出文件才出，青色小胶囊与 pill 同字号 */
.tk-mexp { font-size: 11px; font-weight: 600; padding: 2px 9px; border-radius: 999px; flex: none;
  color: var(--tk-a2); background: color-mix(in srgb, var(--tk-a2) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--tk-a2) 38%, transparent); margin-left: 8px; }
/* 状态 pill（§4）：11px/600 胶囊（§3 中文下限 11px 优先于原型的 10px——文案是中文），
   ok/warn 两色底纹+描边，文案闭集（支持 / 待确认 / 不可用） */
.tk-pill { font-size: 11px; font-weight: 600; padding: 2px 9px; border-radius: 999px; flex: none;
  min-width: 34px; text-align: center; box-sizing: border-box; letter-spacing: .01em; white-space: nowrap; }
.tk-pill-ok { color: var(--tk-ok); background: var(--tk-ok-soft); border: 1px solid var(--tk-ok-line); }
.tk-pill-warn { color: var(--tk-warn); background: var(--tk-warn-soft); border: 1px solid var(--tk-warn-line); }
/* 开关（§4）：34×19 圆角轨（视觉），选中品牌渐变，白色滑块带投影；滑块只动 transform（§7）。
   命中区：透明 ::before 上下各扩 3px → 25px 高，满足 §8 可点目标 ≥24px，轨尺寸不变 */
.tk-switch { cursor: pointer; width: 34px; height: 19px; border-radius: 999px; border: 0; padding: 0;
  background: var(--tk-line-2); position: relative; justify-self: end; flex: none;
  transition: background var(--bt-dur) var(--bt-ease); }
.tk-switch::before { content: ''; position: absolute; left: 0; right: 0; top: -3px; bottom: -3px; }
.tk-switch:disabled { opacity: .45; cursor: default; }
.tk-switch:focus-visible { outline: 2px solid var(--tk-a); outline-offset: 2px; }
.tk-switch::after { content: ''; position: absolute; top: 2.5px; left: 2.5px; width: 14px; height: 14px; border-radius: 50%;
  background: var(--tk-on-accent); box-shadow: 0 1px 3px rgba(0,0,0,.35); transition: transform var(--bt-dur) var(--bt-ease); }
.tk-switch-on { background: var(--tk-grad); }
.tk-switch-on::after { transform: translateX(15px); }
/* 开关语义：虚线描边透明面（§6 不嵌套卡片底色），两段说明 */
.tk-sem { border: 1px dashed var(--tk-line); border-radius: 12px; padding: 13px 16px;
  font-size: 12px; color: var(--tk-mut); line-height: 1.7; display: flex; flex-direction: column; gap: 8px; }
.tk-sem p { margin: 0; }
.bt-note { font-size: 12px; color: var(--bt-mut); line-height: 1.6; border-left: 2px solid var(--bt-line);
  padding-left: 10px; }
.bt-note summary { cursor: pointer; user-select: none; list-style: none; display: flex; align-items: center; gap: 6px; }
.bt-note summary::-webkit-details-marker { display: none; }
.bt-note summary::before { content: '▸'; font-size: 10px; transition: transform var(--bt-dur) var(--bt-ease); }
.bt-note[open] summary::before { transform: rotate(90deg); }
.bt-note-body { margin-top: 6px; }
/* 窄容器（侧栏收窄）：矩阵行收掉会话数列，避免挤压换行（命令网格走 auto-fill 自然单列）；规则见文末 @container */
/* 来源筛选 chips：全部/各家/只看新卡，pill 基座 + 选中态品牌描边 */
.bt-chips { display: flex; flex-wrap: wrap; gap: 6px 8px; margin: 2px 0 8px; }
.bt-chip { display: inline-flex; align-items: center; gap: 6px; cursor: pointer;  border: 1px solid var(--bt-line); border-radius: 999px; padding: 3px 12px;
  background: transparent; color: var(--bt-mut); font-size: 11px; font-weight: 500;
  font-variant-numeric: tabular-nums;
  transition: border-color var(--bt-dur) var(--bt-ease), color var(--bt-dur) var(--bt-ease), background var(--bt-dur) var(--bt-ease); }
.bt-chip:hover { border-color: var(--bt-a); color: var(--bt-a); }
.bt-chip-on { color: var(--bt-a-text); background: rgba(99,102,241,.12);
  border-color: rgba(99,102,241,.45); font-weight: 600; }
.bt-chip-count { font-size: 10px; opacity: .75; }
/* chips 内品牌图标（来源筛选 / 接收方选择 / 外部会话浏览器 pills 同款） */
.bt-chip svg { width: 13px; height: 13px; display: block; }
/* 外部会话浏览器：行 + 预览展开体。接管/寄存一键投递——面板不产卡，
 * 蒸馏都在会话里由模型完成（卡片质量跟模型能力走）。
 * 样式：主操作「接管」有主按钮权重；动作按钮定宽防状态文案切换跳动；
 * chips 与按钮补键盘焦点环。 */
/* primary 按钮（§4/§6）：品牌渐变底 + on-accent 文字 + 品牌投影 --tk-glow（原型 tk-btn.primary 同法）；
   悬浮只提亮（brightness）不换色，基类 hover 的描边/文字换色在此覆盖；全部走 --tk-* token */
.bt-btn-primary { color: var(--tk-on-accent); border-color: transparent; background: var(--tk-grad); font-weight: 600;
  box-shadow: var(--tk-glow); transition: filter var(--bt-dur) var(--bt-ease), transform var(--bt-dur) var(--bt-ease); }
.bt-btn-primary:not(:disabled):hover { background: var(--tk-grad); border-color: transparent; color: var(--tk-on-accent);
  filter: brightness(1.12); transform: translateY(-1px); }
.bt-fsess-act .bt-btn-xs { min-width: 4.5em; }
.bt-chip:focus-visible, .bt-btn:focus-visible { outline: 2px solid var(--bt-a); outline-offset: 2px; }
.bt-chip-off { opacity: .4; }
.bt-chip-off:hover { border-color: var(--bt-line); color: var(--bt-mut); }
.bt-btn-xs { font-size: 11px; padding: 2px 8px; border-radius: 8px; }
.bt-fsess { min-width: 0; border: 1px solid var(--bt-line); border-radius: 10px; padding: 7px 10px; margin-bottom: 6px; background: var(--bt-card); }
.bt-fsess-line1 { display: flex; gap: 8px; align-items: baseline; }
.bt-fsess-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; cursor: pointer; border-radius: 4px; }
.bt-fsess-title:hover { color: var(--bt-a); }
.bt-fsess-title:focus-visible { outline: 2px solid var(--bt-a); outline-offset: 2px; }
.bt-fsess-time { flex: none; font-size: 11px; color: var(--bt-mut); font-variant-numeric: tabular-nums; }
.bt-fsess-line2 { display: flex; gap: 8px; align-items: center; margin-top: 4px; }
.bt-fsess-src { display: inline-flex; align-items: center; gap: 5px; flex: none; max-width: 32%;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 600; }
.bt-fsess-src svg { flex: none; }
.bt-fsess-id { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: 11px; color: var(--bt-mut); cursor: pointer; font-variant-numeric: tabular-nums; }
.bt-fsess-id:hover { color: var(--bt-a); }
.bt-fsess-id:focus-visible { outline: 2px solid var(--bt-a); outline-offset: 2px; }
.bt-fsess-act { flex: none; display: flex; gap: 4px; }
.bt-fsprev { margin-top: 7px; padding-top: 7px; border-top: 1px dashed var(--bt-line); display: grid;
  gap: 3px; font-size: 11px; }
.bt-fsprev-line { display: flex; gap: 6px; min-width: 0; }
.bt-fsprev-label { flex: none; color: var(--bt-mut); }
.bt-fsprev-text { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3;
  -webkit-box-orient: vertical; word-break: break-word; }
.bt-fsprev-warn { color: var(--bt-warn); }
.bt-fs-empty { padding: 8px 2px; }
.bt-fs-count { margin: 8px 0 6px; }
/* 骨架屏（E 批）：state 未到位时收件箱概览的占位——3 条脉冲条替代「加载」纯文字，
   脉冲只动 opacity（不触发布局），宽差 100/70/45% 由行内样式给 */
.bt-skeleton { height: 12px; border-radius: 6px; background: var(--bt-hover);
  animation: bt-pulse var(--bt-pulse-dur) var(--bt-ease) infinite; }
@keyframes bt-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }
/* 动效降级：系统声明减少动效时，脉冲/强调条展开全部停用（全仓首批 @keyframes 的守卫） */
@media (prefers-reduced-motion: reduce) {
  .bt-skeleton { animation: none; opacity: .55; }
  .bt-pending-unread::before { animation: none; }
}
@container (max-width: 430px) {
  .bt-fsess-act { flex-wrap: wrap; }
}
@container (max-width: 430px) {
  .tk-mxr { grid-template-columns: minmax(0, auto) auto auto; }
  .tk-mstat { display: none; }
}
`

// ---------------------------------------------------------------------------
// 数据获取
// ---------------------------------------------------------------------------

async function getState(sessionId?: string): Promise<TakeoverState> {
  // 可选 sessionId（0.26 上下文预警主挂点）：有座位时带上，host 半在会话在场时
  // 附 state.contextHealth；无座位（设置卡挂载）不带参，响应零变化
  const qs = typeof sessionId === 'string' && sessionId !== '' ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
  const res = await fetch(`/dsh-takeover/state${qs}`, { cache: 'no-store' })
  const body = await res.json() as TakeoverState | { error: string }
  if (!res.ok || 'error' in body) throw new Error('error' in body ? body.error : `HTTP ${res.status}`)
  return body
}

async function post<T extends object>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json() as T | { error: string }
  if (!res.ok || 'error' in data) {
    const msg = 'error' in data ? data.error : `HTTP ${res.status}`
    // 失败码透传（0.27 功能13）：服务端规范失败值的稳定 code 挂上 Error 随 throw 面走，
    // 消息口径原样（仍取 data.error，既有 catch 行为零变化）——回执横幅经 failCodeOf
    // 取回给人话文案；无 code 的失败照旧裸 Error
    const raw = data as Record<string, unknown>
    const code = typeof raw['code'] === 'string' && raw['code'] !== '' ? raw['code'] : undefined
    throw codedError(code, msg)
  }
  return data
}

/** GET JSON：HTTP 层错误抛出（错误文案优先取响应体 error 字段）；业务面 ok:false 由调用方窄化 */
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const b = await res.json() as { error?: string }
      if (typeof b.error === 'string' && b.error !== '') msg = b.error
    } catch { /* 无响应体则保留 HTTP 状态文案 */ }
    throw new Error(msg)
  }
  return await res.json() as T
}

/** 复制到剪贴板：Clipboard API 优先（需安全上下文——面板在 localhost 恒满足），
 * 不可得退 textarea+execCommand。异常上抛，由调用方进错误横幅。 */
function copyText(text: string): Promise<void> {
  const nav: { clipboard?: { writeText?: (t: string) => Promise<void> } } | undefined = globalThis.navigator
  if (nav?.clipboard?.writeText !== undefined) return nav.clipboard.writeText(text)
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      if (ok) resolve()
      else reject(new Error('execCommand copy failed'))
    } catch (e) { reject(e) }
  })
}

function fmtTime(iso: string, lang: Lang): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const pad = (n: number): string => String(n).padStart(2, '0')
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const now = new Date()
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  if (sameDay) return hm // 今天的只给时刻，别把行撑长
  return lang === 'en'
    ? `${d.getMonth() + 1}/${d.getDate()} ${hm}`
    : `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`
}

/**
 * 防御式取 localStorage：隐私模式 / 禁写（SecurityError、quota）回 null，
 * 已见集合退化为仅本会话记住（纯内存），徽标语义仍在，卡片不塌。
 * 探测一次真实读写——拿到引用不代表能写（Safari 隐私模式的老坑）。
 */
function safeLocalStorage(): SeenStore | null {
  try {
    const s: unknown = globalThis.localStorage
    if (s === null || typeof s !== 'object') return null
    const store = s as SeenStore
    const probe = '__dsh_takeover_probe__'
    store.setItem(probe, probe)
    store.removeItem(probe)
    return store
  } catch {
    return null
  }
}

/** Blob 下载：零依赖（URL.createObjectURL + 隐形 <a> 点击）；异常由调用方进错误横幅。
 * mime 由调用方给：.md 走 text/markdown，HTML 报告走 text/html。 */
function downloadText(filename: string, text: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => { URL.revokeObjectURL(url) }, 1_000)
}

/** 导出文件名的时间戳尾巴：handoff-pending-20261003-1215.md */
function exportStamp(d = new Date()): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`
}

// ---------------------------------------------------------------------------
// host 侧并行落地字段的防御式读取（0.3.2 预留位）
// 字段由 host 半（settings.ts/tools.ts，另一条工作线）稍后落地；客户端约定两处
// 落点：state.extras.* 优先、顶层 * 兜底。任一都不在或形态不符 → null，
// 对应整行/徽标不渲染——宁可少显示，不硬造。
// ---------------------------------------------------------------------------

/** 非负有限数才算计数（信封字符数 / coverage 计数）；NaN、负数、字符串数字不认 */
function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0
}

/** state.extras 防御式取对象：host 侧未落地 / 形态漂移一律回空对象 */
function extrasOf(state: TakeoverState): Record<string, unknown> {
  const v: unknown = (state as unknown as Record<string, unknown>).extras
  return v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : {}
}

/**
 * 机器信封字符数。host 半真实契约（src/tools.ts InboxLoadResult）：
 * envelopeChars?: number（随卡消费的机器信封 JSON 字符数）。state 侧落地位置
 * 未定稿前两处都探：extras.envelopeChars / envelopeChars，另容 envelope: { chars }
 * 对象形态。全不在 → null（「机器信封已随卡归档」整行不显示）。
 */
/** 死亡地图事件总数：读侧活性跳过 + 持久事件总数（0.4.1 拒收徽标） */
export function rejectionCount(state: TakeoverState | null): number {
  const r = state?.rejections
  if (!r) return 0
  return r.live.length + (r.persistedTotal || 0)
}

/** 拒收徽标的悬浮明细：按阶段聚合（写/读/取），最多列 6 条，不落卡正文 */
export function rejectionTitle(state: TakeoverState | null): string {
  const r = state?.rejections
  if (!r) return ''
  const byStage = new Map<string, number>()
  for (const e of r.persisted) byStage.set(`${e.stage}/${e.reason}`, (byStage.get(`${e.stage}/${e.reason}`) ?? 0) + 1)
  for (const l of r.live) byStage.set(`read/${l.reason}`, (byStage.get(`read/${l.reason}`) ?? 0) + 1)
  const parts = [...byStage.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${k}×${n}`)
  return parts.join('、')
}

export function envelopeCharsOf(state: TakeoverState): number | null {
  const top = state as unknown as Record<string, unknown>
  const extra = extrasOf(state)
  for (const c of [extra.envelopeChars, top.envelopeChars]) {
    if (isCount(c)) return c
  }
  for (const env of [extra.envelope, top.envelope]) {
    if (env !== null && typeof env === 'object') {
      const chars: unknown = (env as Record<string, unknown>).chars
      if (isCount(chars)) return chars
    }
  }
  return null
}

/**
 * 四态覆盖率徽标文本（extras.coverage 优先、顶层 coverage 兜底——extras.coverage
 * 即 host 半 coverageFromExtras 的取数位，src/tools.ts CoverageStats）：
 * - 对象形态认真实契约 { statements, marked, unmarked }（三字段齐且全为非负数），
 *   出 "marked/statements"，与工具侧 renderCoverageLine 的 x/y 口径一致；
 * - 字符串形态（如 "3/8"）trim 后非空即原样展示；
 * - 兜底对象形态 { done, total }（x / y 字面键再兜一层）拼成 "x/y"。
 * 全不在/形态不符 → null（徽标位整体不渲染）。
 */
export function coverageTextOf(state: TakeoverState): string | null {
  const top = state as unknown as Record<string, unknown>
  const extra = extrasOf(state)
  for (const c of [extra.coverage, top.coverage]) {
    if (typeof c === 'string') {
      const s = c.trim()
      if (s !== '') return s
    } else if (c !== null && typeof c === 'object') {
      const o = c as Record<string, unknown>
      if (isCount(o.statements) && isCount(o.marked) && isCount(o.unmarked)) {
        return `${o.marked}/${o.statements}`
      }
      const x = isCount(o.done) ? o.done : isCount(o.x) ? o.x : null
      const y = isCount(o.total) ? o.total : isCount(o.y) ? o.y : null
      if (x !== null && y !== null) return `${x}/${y}`
    }
  }
  return null
}

/** 上下文预警报告的客户端视图（host 半 ContexthealthReport 的防御式窄化形态） */
export type ContextHealthView = {
  level: 'ok' | 'warn' | 'critical' | 'unknown'
  ratio?: number
  basis: string
  triggers: string[]
  action: 'lifeboat' | 'deposit' | null
}

/**
 * 上下文预警（0.26 集成接线 §5.3）的防御式读取：state.contextHealth 是 host 半在
 * 带 sessionId 时展开的字段——字段缺席（无座位挂载/老 host）/坏数据（闭集外 level、
 * basis 非串）一律 null，角标/瓦片/预警条整块不渲染，绝不硬造。
 */
export function contextHealthOf(state: TakeoverState | null): ContextHealthView | null {
  if (state === null) return null
  const raw = (state as unknown as Record<string, unknown>).contextHealth
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const level = o['level']
  if (level !== 'ok' && level !== 'warn' && level !== 'critical' && level !== 'unknown') return null
  const basis = typeof o['basis'] === 'string' ? o['basis'] : ''
  const triggers = Array.isArray(o['triggers']) ? o['triggers'].filter((x): x is string => typeof x === 'string' && x !== '') : []
  const ratio = typeof o['ratio'] === 'number' && Number.isFinite(o['ratio']) && o['ratio'] >= 0 ? o['ratio'] : undefined
  const action = o['action'] === 'lifeboat' || o['action'] === 'deposit' ? o['action'] : null
  return { level, ratio, basis, triggers, action }
}

// ---------------------------------------------------------------------------
// HTML 单文件报告导出（对齐 对标 Claude Code /export 需求）。
// state→html 是可导出纯函数：单测直接喂 state + 双语词典 + 固定时刻，无 DOM。
// 诚实纪律：内容仅来自 state 真有字段（pending 全卡 / 二十三家矩阵 / archived 计数 /
// pendingSkipped / inboxError），不硬造；卡片标题与预览是模型生成文本，进 HTML
// 前一律过 escHtml——自包含单文件没有 CSP 兜底，转义是唯一防线。
// ---------------------------------------------------------------------------

/** HTML 文本转义：& < > " ' 全量，任何 state 来的字符串进模板前必须过这里 */
function escHtml(v: string): string {
  return v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 报告里的绝对时间：解析失败原样返回（诚实优于臆造）；成功给本地 YYYY-MM-DD HH:mm */
function absTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 报告文案包（调用方按语言现配，本函数保持无 i18n 依赖——同 inbox-view 的 ExportNotes 纪律） */
export interface ReportWords {
  title: string
  subtitle: string
  /** 「生成于 {n}」模板，{n} 由 buildReportHtml 代入 */
  generated: string
  /** 顶部边界说明：内容仅来自 state，完整卡片回会话 /inbox 取 */
  note: string
  statPending: string
  statArchived: string
  statProviders: string
  sectionInbox: string
  sectionMatrix: string
  pendingEmpty: string
  /** 「另有 {n} 张无法解析的卡片被跳过」模板 */
  skipped: string
  labelFrom: string
  labelProject: string
  labelTime: string
  labelPreview: string
  previewEmpty: string
  /** 矩阵行：会话数 / 探测失败 / 不支持 / 启用状态 */
  sessionsCount: string
  sessionsProbeFail: string
  unsupported: string
  unsupportedNote: string
  pillOk: string
  pillNo: string
  disabled: string
  /** 来源为空时的兜底显示名（host 侧 0.4.0 起下发空串） */
  unknownSource: string
}

/** 从本卡词典组装报告文案包（zh/en 全量对齐，漏译在 tests/locales.spec.ts 拦下） */
export function reportWords(lang: Lang): ReportWords {
  const d = DICTS[lang]
  const w = (key: string): string => d[key] ?? key
  return {
    title: w('reportTitle'),
    subtitle: w('reportSubtitle'),
    generated: w('reportGenerated'),
    note: w('reportNote'),
    statPending: w('reportStatPending'),
    statArchived: w('reportStatArchived'),
    statProviders: w('reportStatProviders'),
    sectionInbox: w('inboxTitle'),
    sectionMatrix: w('matrixTitle'),
    pendingEmpty: w('reportPendingEmpty'),
    skipped: w('reportSkipped'),
    labelFrom: w('reportLabelFrom'),
    labelProject: w('reportLabelProject'),
    labelTime: w('reportLabelTime'),
    labelPreview: w('reportLabelPreview'),
    previewEmpty: w('previewEmpty'),
    sessionsCount: w('sessionsCount'),
    sessionsProbeFail: w('sessionsProbeFail'),
    unsupported: w('unsupported'),
    unsupportedNote: w('unsupportedNote'),
    pillOk: w('pillOk'),
    pillNo: w('pillNo'),
    disabled: w('reportDisabled'),
    unknownSource: w('unknownSource'),
  }
}

/** 报告样式：内联进单文件（自包含、离线可开）；品牌渐变头 #6366F1→#8B5CF6 */
const REPORT_CSS = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
body { margin: 0; background: #f4f5fb; color: #1e293b;
  font: 14px/1.65 system-ui, -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; }
.rt-hero { background: linear-gradient(135deg, #6366F1, #8B5CF6); color: #fff; padding: 34px 28px 28px; }
.rt-hero h1 { margin: 0; font-size: 22px; letter-spacing: .01em; overflow-wrap: anywhere; }
.rt-sub { margin: 6px 0 0; font-size: 13.5px; opacity: .85; }
.rt-meta { margin: 14px 0 0; font-size: 12px; opacity: .78; }
.rt-main { max-width: 860px; margin: 0 auto; padding: 22px 20px 8px; display: flex; flex-direction: column; gap: 16px; }
.rt-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.rt-stat { background: #fff; border: 1px solid rgba(99,102,241,.18); border-radius: 12px; padding: 14px 16px;
  display: flex; flex-direction: column; gap: 2px; box-shadow: 0 1px 2px rgba(30,41,59,.06); }
.rt-stat-n { font-size: 24px; font-weight: 700; color: #4f46e5; }
.rt-stat-label { font-size: 12px; color: #64748b; }
.rt-note { margin: 0; font-size: 12px; line-height: 1.7; color: #64748b; background: rgba(99,102,241,.06);
  border: 1px solid rgba(99,102,241,.16); border-radius: 10px; padding: 10px 14px; }
.rt-card { background: #fff; border: 1px solid rgba(30,41,59,.08); border-radius: 12px; padding: 16px 18px; }
.rt-card h2 { margin: 0 0 12px; font-size: 15px; color: #312e81; }
.rt-empty { color: #64748b; font-size: 13px; background: rgba(127,127,127,.07); border-radius: 8px; padding: 12px 14px; }
.rt-warn { color: #b45309; font-size: 12.5px; line-height: 1.6; background: rgba(251,191,36,.13);
  border-radius: 8px; padding: 10px 14px; margin: 0 0 10px; overflow-wrap: anywhere; }
.rt-pcard { border: 1px solid rgba(30,41,59,.08); border-radius: 10px; padding: 12px 14px; }
.rt-pcard + .rt-pcard { margin-top: 10px; }
.rt-ptitle { margin: 0 0 4px; font-weight: 600; font-size: 14px; overflow-wrap: anywhere; }
.rt-pid { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px;
  font-weight: 500; color: #6366F1; background: rgba(99,102,241,.08); border-radius: 6px; padding: 1px 7px; margin-left: 6px; }
.rt-pmeta { margin: 0 0 8px; font-size: 12px; color: #64748b; display: flex; flex-wrap: wrap; gap: 2px 14px; }
.rt-plabel { font-size: 11px; opacity: .82; margin-right: 3px; }
.rt-preview { margin-top: 2px; padding: 8px 12px; border-left: 3px solid #6366F1; background: #f8f9ff;
  border-radius: 0 8px 8px 0; }
.rt-preview-body { font-size: 12.5px; white-space: pre-wrap; overflow-wrap: anywhere; }
.rt-mrow { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 7px 2px;
  border-bottom: 1px dashed rgba(30,41,59,.1); font-size: 13px; }
.rt-mrow:last-child { border-bottom: none; }
.rt-mrow-off { opacity: .55; }
.rt-mname { font-weight: 600; min-width: 140px; }
.rt-mid { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: #94a3b8; }
.rt-pill { font-size: 11px; font-weight: 600; border-radius: 999px; padding: 1px 10px; white-space: nowrap; }
.rt-pill-ok { color: #15803d; background: rgba(21,128,61,.1); border: 1px solid rgba(21,128,61,.35); }
.rt-pill-no { color: #b45309; background: rgba(180,83,9,.1); border: 1px solid rgba(180,83,9,.35); }
.rt-mstat { color: #64748b; font-size: 12px; }
.rt-mnote { flex-basis: 100%; color: #b45309; font-size: 11px; line-height: 1.55; overflow-wrap: anywhere; }
.rt-foot { text-align: center; color: #94a3b8; font-size: 11.5px; padding: 14px 0 30px; }
@media (max-width: 560px) { .rt-stats { grid-template-columns: 1fr; } }
`

/**
 * state → 自包含 HTML 报告（纯函数，无 DOM / 无 i18n / 无时钟依赖）：
 * - generatedAt 由调用方给定（展示与 <title> 用；文件名时间戳在调用方拼），
 *   单测喂固定串即可逐字断言；
 * - 内容面：头部品牌渐变 + 三张统计卡（待取件 / 已消费 / 读取器已启用-总数）+
 *   边界说明 + 收件箱全卡（空态出横幅；inboxError / pendingSkipped 诚实浮出）+
 *   二十三家支持矩阵（启用与否、支持 pill、会话数、note 浮出）。
 */
export function buildReportHtml(
  state: TakeoverState,
  words: ReportWords,
  lang: Lang,
  generatedAt: string,
): string {
  const esc = escHtml
  const enabled = state.providers.filter((p) => p.enabled).length

  const statCards =
    `<div class="rt-stat"><span class="rt-stat-n">${state.pending.length}</span>` +
    `<span class="rt-stat-label">${esc(words.statPending)}</span></div>` +
    `<div class="rt-stat"><span class="rt-stat-n">${state.archivedCount}</span>` +
    `<span class="rt-stat-label">${esc(words.statArchived)}</span></div>` +
    `<div class="rt-stat"><span class="rt-stat-n">${enabled}/${state.providers.length}</span>` +
    `<span class="rt-stat-label">${esc(words.statProviders)}</span></div>`

  // 收件箱诚实浮出：概览不可用 / 坏卡跳过——只转述 state 给的原文，不粉饰成「为空」
  const inboxFlags =
    (state.inboxError !== undefined && state.inboxError !== ''
      ? `<div class="rt-warn">${esc(state.inboxError)}</div>`
      : '') +
    (state.pendingSkipped > 0
      ? `<div class="rt-warn">${esc(interpolate(words.skipped, { n: state.pendingSkipped }))}</div>`
      : '')

  const pendingCards = state.pending.map((p) => {
    const title = displayTitleOf(p)
    const idChip = `<span class="rt-pid">${esc(p.id)}</span>`
    const project = p.project !== ''
      ? `<span><span class="rt-plabel">${esc(words.labelProject)}</span>${esc(p.project)}</span>`
      : ''
    const previewBody = p.preview !== '' ? p.preview : words.previewEmpty
    return `<div class="rt-pcard">` +
      `<p class="rt-ptitle">${esc(title)}${idChip}</p>` +
      `<p class="rt-pmeta">` +
      `<span><span class="rt-plabel">${esc(words.labelFrom)}</span>${esc(PROVIDER_LABEL[p.agent] ?? (p.agent === '' ? words.unknownSource : p.agent))}</span>` +
      project +
      `<span><span class="rt-plabel">${esc(words.labelTime)}</span>${esc(absTime(p.pushedAt))}</span>` +
      `</p>` +
      `<div class="rt-preview"><span class="rt-plabel">${esc(words.labelPreview)}</span>` +
      `<div class="rt-preview-body">${esc(previewBody)}</div></div>` +
      `</div>`
  }).join('')

  const inboxBody = state.pending.length === 0
    ? `<div class="rt-empty">${esc(words.pendingEmpty)}</div>`
    : pendingCards

  const matrixRows = state.providers.map((r) => {
    const label = PROVIDER_LABEL[r.name] ?? r.name
    const stat = r.supported
      ? (r.sessions >= 0 ? interpolate(words.sessionsCount, { n: r.sessions }) : words.sessionsProbeFail)
      : (r.note !== '' ? interpolate(words.unsupportedNote, { note: r.note }) : words.unsupported)
    // 假 0 哨兵浮出与设置卡同口径：supported 且 note 非空才浮出
    const note = r.supported && r.note !== '' ? `<span class="rt-mnote">${esc(r.note)}</span>` : ''
    return `<div class="rt-mrow${r.enabled ? '' : ' rt-mrow-off'}">` +
      `<span class="rt-mname">${esc(label)}</span>` +
      `<span class="rt-mid">${esc(r.name)}</span>` +
      `<span class="rt-pill ${r.supported ? 'rt-pill-ok' : 'rt-pill-no'}">${esc(r.supported ? words.pillOk : words.pillNo)}</span>` +
      `<span class="rt-mstat">${esc(stat)}${r.enabled ? '' : ` · ${esc(words.disabled)}`}</span>` +
      note +
      `</div>`
  }).join('')

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(words.title)} · ${esc(generatedAt)}</title>
<style>${REPORT_CSS}</style>
</head>
<body>
<header class="rt-hero">
<h1>${esc(words.title)}</h1>
<p class="rt-sub">${esc(words.subtitle)}</p>
<p class="rt-meta">${esc(interpolate(words.generated, { n: generatedAt }))} · dsh-takeover</p>
</header>
<main class="rt-main">
<div class="rt-stats">${statCards}</div>
<p class="rt-note">${esc(words.note)}</p>
<section class="rt-card">
<h2>${esc(words.sectionInbox)}</h2>
${inboxFlags}
${inboxBody}
</section>
<section class="rt-card">
<h2>${esc(words.sectionMatrix)}</h2>
${matrixRows}
</section>
</main>
<footer class="rt-foot">dsh-takeover · handoff: 1</footer>
</body>
</html>
`
}

// ---------------------------------------------------------------------------
// 展示件
// ---------------------------------------------------------------------------

export function PendingList({ rows, query, home, t, lang, onExport, onChainFilter, onTakeInbox, takeBusyId, onDismiss, dismissBusyId, pins, onPin, onUnpin, pinBusyId, includeBody, onToggleIncludeBody, bodyHits, bodyBusy, bodyErr, machineName, cursorId, onVisibleRows }: {
  rows: PendingRow[]
  query: string
  /** 解析后的 HANDOFF_HOME（state.home）：已见集合 localStorage 键的散列源 */
  home: string
  t: Translate
  lang: Lang
  /** 单卡导出（展开态「导出 .md」按钮），下载逻辑在 Panel */
  onExport: (p: PendingRow) => void
  /** 按接力链过滤（把查询词设为前置卡 id） */
  onChainFilter: (id: string) => void
  /** 一键取件（新建会话投递 /inbox，带卡 id 定向取件），投递态在 Panel */
  onTakeInbox: (p: PendingRow) => void
  /** 正在投递的卡 id（按行显示投递中，其余行仅 disabled） */
  takeBusyId: string | null
  /** 忽略这张卡（原样移入 archived/，审计保留不计消费） */
  onDismiss: (p: PendingRow) => void
  /** 正在忽略的卡 id（按行显示忽略中） */
  dismissBusyId: string | null
  /** 0.26 triage 接线：当前有效置顶卡 id（state.pins，新置顶在前；老 host 缺省=空） */
  pins: string[]
  /** 置顶 / 取消置顶（POST pin/unpin 端点），成功后 reload 在 Panel */
  onPin: (p: PendingRow) => void
  onUnpin: (p: PendingRow) => void
  /** 正在置顶/取消置顶的卡 id（按钮按行显示处理中） */
  pinBusyId: string | null
  /** 「含正文」勾选态：勾选且查询词非空时走服务端全文检索（state?q=&includeBody=1） */
  includeBody: boolean
  onToggleIncludeBody: () => void
  /** 服务端检索结果：命中卡 id → 正文命中行摘要（null=检索未激活） */
  bodyHits: Map<string, string[]> | null
  bodyBusy: boolean
  bodyErr: string | null
  /** 本机机器名（state.machineName，0.26 第三波接线；老 host 缺省）——
   * 点名三桶分组（mine=to=machine:本机名）的判定源；缺席则不分组不打标 */
  machineName?: string
  /** 键盘语法光标（0.27 功能10）：J/K 选中的卡 id——命中行加选中环 + 取件钮带 ↵ 提示 */
  cursorId?: string | null
  /** 可见行序上报（0.27 功能10）：把本组件滤后排序的最终可见序列交回工作台，
   * J/K/Enter 在其上移动/接管——键盘流与按钮共享同一可见集，绝不另算一份 */
  onVisibleRows?: (rows: PendingRow[]) => void
}): ReturnType<typeof createElement> {
  // 已见集合：localStorage 按 HANDOFF_HOME 散列分键；打开过（展开过）即记为已见。
  // 存储不可写时退化为仅本会话记住（loadSeenSet/saveSeenSet 全程不抛）。
  const [store] = useState(safeLocalStorage)
  const [seen, setSeen] = useState<Set<string>>(() => loadSeenSet(store, seenStorageKey(home)))
  const [openIds, setOpenIds] = useState<Set<string>>(new Set())
  // HANDOFF_HOME 变更（服务端换目录/换机器）→ 键变，已见集随之重载
  useEffect(() => { setSeen(loadSeenSet(store, seenStorageKey(home))) }, [store, home])

  const markSeen = (ids: readonly string[]): void => {
    setSeen((prev) => {
      const fresh = ids.filter((id) => !prev.has(id))
      if (fresh.length === 0) return prev
      const next = new Set(prev)
      for (const id of fresh) next.add(id)
      // 副作用（localStorage 持久化）在 updater 外做：updater 须为纯函数
      queueMicrotask(() => saveSeenSet(store, seenStorageKey(home), next))
      return next
    })
  }
  const toggleOpen = (id: string): void => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    markSeen([id]) // 打开过即记为已见，「新」徽标随之消失
  }
  const toggleGroup = (g: PendingGroup): void => {
    const willOpen = !openIds.has(g.key)
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(g.key)) next.delete(g.key)
      else next.add(g.key)
      return next
    })
    // 组头展开即整组可见：全部成员一并记为已见（同一 openIds 机制，键是组 key）
    if (willOpen) markSeen(g.rows.map((r) => r.id))
  }

  // 来源筛选 + 只看新卡：收件箱自持的筛选状态（重开设置卡即重置，轻量符合直觉）
  const [sourceSel, setSourceSel] = useState<string | null>(null)
  const [newOnly, setNewOnly] = useState(false)
  // 点名三桶（0.26 第三波接线 /sendto）：selfName 在手才算桶——老 host / machineName 缺席
  // 时全部按 any 处理，点名徽标与筛选整体不出现（防御式消费，老宿主零变化）
  const selfName = typeof machineName === 'string' ? machineName : ''
  const bucketOfRow = (p: PendingRow): 'mine' | 'others' | 'any' => (selfName !== '' ? addressBucketOf(p, selfName) : 'any')
  const mineCount = selfName !== '' ? rows.filter((p) => bucketOfRow(p) === 'mine').length : 0
  const othersCount = selfName !== '' ? rows.filter((p) => bucketOfRow(p) === 'others').length : 0
  const [mineOnly, setMineOnly] = useState(false)

  // 先滤（来源 → 只看新卡 → 文本）后组：过滤改变可见序列，「相邻」在滤后的列表上判定。
  // 空壳卡分离成「低信息」次级组（默认折叠）——主列表只留实质工作卡（Linear/Gmail 范式）
  const newIds = new Set(newIdsOf(rows, seen))
  // 「只看新卡」下展开的行不因记已见而消失：展开 = 正在分诊，收起才算分诊完成
  // （否则行在点击瞬间蒸发，详情永远看不到——0.4.3 复验实测的交互回归）
  const newOrOpen = new Set([...newIds, ...openIds])
  // 「点名给我」筛选（0.26 第三波接线）：视图层筛选，与来源 chips/只看新卡叠加；
  // 行集先按桶收窄再进文本过滤（bucketOf 纯视图语义，不进服务端检索口径）
  const bucketRows = mineOnly ? rows.filter((p) => bucketOfRow(p) === 'mine') : rows
  // 「含正文」检索激活（勾选 + 查询词非空 + 服务端结果已回）：查询词过滤委托给服务端
  // searchInbox（元字段+正文同口径）——客户端 meta 过滤会把纯正文命中卡滤掉，二者不能叠加；
  // 来源 chips 与只看新卡是视图层筛选，照常叠加
  const bodySearchActive = includeBody && query.trim() !== '' && bodyHits !== null
  const filtered = bodySearchActive
    ? filterPending(bucketRows, '', (a) => PROVIDER_LABEL[a] ?? (a === '' ? t('unknownSource') : a), sourceSel, newOnly ? newOrOpen : null)
      .filter((p) => bodyHits!.has(p.id))
    : filterPending(
        bucketRows,
        query,
        (a) => PROVIDER_LABEL[a] ?? (a === '' ? t('unknownSource') : a),
        sourceSel,
        newOnly ? newOrOpen : null,
      )
  // 置顶排序（0.26 triage 接线）：pin 序在前（state.pins 新置顶在前的顺序），其余保持原序；
  // 点名排序（0.26 第三波接线）：mine 桶浮到最前（第一眼看到点名本机的卡）——先桶后 pin
  // 两次稳定排序：pin 序压过桶序（置顶优先），非置顶段内 mine 在前
  const mineRank = (p: PendingRow): number => (bucketOfRow(p) === 'mine' ? 0 : 1)
  const pinRank = new Map<string, number>(pins.map((id, i) => [id, i] as const))
  const pinSet = new Set(pins)
  const mineSorted = [...filtered].sort((a, b) => mineRank(a) - mineRank(b))
  const visible = pins.length > 0
    ? [...mineSorted].sort((a, b) => {
        const ra = pinRank.get(a.id)
        const rb = pinRank.get(b.id)
        if (ra !== undefined && rb !== undefined) return ra - rb
        if (ra !== undefined) return -1
        if (rb !== undefined) return 1
        return 0
      })
    : mineSorted
  const lowRows = visible.filter((r) => r.lowInfo === true)
  const mainRows = visible.filter((r) => r.lowInfo !== true)
  const groups = groupAdjacent(mainRows)
  const facets = sourceFacets(rows)
  // 键盘语法光标（0.27 功能10）：可见行序上交工作台（J/K/Enter 的移动/接管基准）——
  // 按**显示序**报（主列表在前，低信息组展开时其成员才入列）；effect 每渲染上报一次，
  // 父侧写 ref 不触发重渲染、无回环
  const lowOpen = openIds.has('bt-lowinfo')
  useEffect(() => { onVisibleRows?.([...mainRows, ...(lowOpen ? lowRows : [])]) })

  // 来源筛选 chips：全部 + 各家（带计数）。「只看新卡」不混进来源组——它是未读开关，
  // 独立成复选框行（aria 语义干净：来源组只管来源）
  const chip = (label: string, count: number, on: boolean, onClick: () => void, key: string): ReturnType<typeof createElement> =>
    createElement('button', {
      key,
      className: `bt-chip${on ? ' bt-chip-on' : ''}`,
      'aria-pressed': on,
      onClick,
      type: 'button',
    },
      createElement('span', { className: 'bt-chip-label' }, label),
      createElement('span', { className: 'bt-chip-count' }, String(count)),
    )
  // 来源显示名：host 侧空串回退（0.4.0 起不再下发中文字面量），由词典渲染兜底
  const agentLabel = (a: string): string => PROVIDER_LABEL[a] ?? (a === '' ? t('unknownSource') : a)
  const chipBar = createElement('div', { className: 'bt-chips', role: 'group', 'aria-label': t('chipSourceAria') },
    chip(t('chipAll'), rows.length, sourceSel === null, () => setSourceSel(null), 'chip-all'),
    ...facets.map((f) => chip(
      agentLabel(f.agent),
      f.count,
      sourceSel === f.agent,
      () => setSourceSel(sourceSel === f.agent ? null : f.agent),
      'chip-' + f.agent,
    )),
  )

  // 低信息次级组：可展开（与普通组同一 openIds 机制），组头带数量与「低信息」语义
  const lowInfoNode = (low: PendingRow[]): ReturnType<typeof createElement> => {
    const key = 'bt-lowinfo'
    const open = openIds.has(key)
    const hasNew = low.some((r) => !seen.has(r.id))
    const toggle = () => {
      setOpenIds((prev) => { const nx = new Set(prev); if (nx.has(key)) nx.delete(key); else nx.add(key); return nx })
      if (!open) markSeen(low.map((r) => r.id)) // 展开即整组记已见（与 toggleGroup 对齐——）
    }
    return createElement('div', { key, className: 'bt-group' },
      createElement('div', {
        className: `bt-pending${open ? ' bt-pending-open' : ''}`,
        role: 'button',
        tabIndex: 0,
        'aria-expanded': open,
        'aria-label': t('groupAria', { title: t('lowInfoGroup', { n: low.length }), n: low.length }),
        onClick: toggle,
        onKeyDown: (e: { key: string; preventDefault(): void }) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() }
        },
      },
        createElement('span', { className: 'bt-tag bt-tag-lowinfo' }, t('lowInfoBadge')),
        createElement('span', { className: 'bt-pending-title' }, t('lowInfoGroup', { n: low.length })),
        hasNew ? createElement('span', { className: 'bt-tag bt-tag-new' }, t('newBadge')) : null,
        createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
      ),
      open ? low.map((r) => rowNode(r, true)) : null,
    )
  }

  const rowNode = (p: PendingRow, inGroup: boolean): ReturnType<typeof createElement> => {
    const open = openIds.has(p.id)
    const isNew = !seen.has(p.id)
    const bucket = bucketOfRow(p)
    const pointed = pointedMachineOf(p.to)
    const isCursor = cursorId === p.id
    // 外层是中性容器：预览与「导出 .md」按钮必须是 role=button 行的**兄弟**节点——
    // 嵌套可交互元素违反 ARIA 禁则（stopPropagation 只解决事件，不解决语义）
    return createElement('div', { key: p.id, className: inGroup ? 'bt-pending-member' : undefined },
      createElement('div', {
      className: `bt-pending${open ? ' bt-pending-open' : ''}${isNew ? ' bt-pending-unread' : ''}${isCursor ? ' bt-pending-cursor' : ''}`,
      title: p.id,
      'data-pending-id': p.id,
      role: 'button',
      tabIndex: 0,
      'aria-expanded': open,
      onClick: () => { toggleOpen(p.id) },
      onKeyDown: (e: { key: string; preventDefault(): void }) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleOpen(p.id) }
      },
    },
      createElement('span', { className: 'bt-pend-icon' }, createElement(ProviderIcon, { name: p.agent, size: 22 })),
      createElement('span', { className: 'bt-pend-main' },
        createElement('span', { className: 'bt-pend-line1' },
          createElement('span', { className: 'bt-pending-title', title: p.id }, displayTitleOf(p)),
          // 未读态已由行首强调条表达；「新」徽标只留给 1 小时内的新卡（防满屏 amber 噪音）
          (isNew && Date.now() - Date.parse(p.pushedAt) < 3_600_000) ? createElement('span', { className: 'bt-tag bt-tag-new' }, t('newBadge')) : null,
          // 置顶徽标（0.26 triage 接线）：pins 集合在场的行出标（排序已置顶优先）
          pinSet.has(p.id) ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('pinBadgeTitle') }, t('pinBadge')) : null,
          // 点名徽标（0.26 第三波接线 /sendto 三桶）：mine=点名本机（排序已浮最前）、
          // others=别机点名（不冒领，卡面 to 可查）；any 桶不打标
          bucket === 'mine'
            ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('mineBadgeTitle', { name: pointed !== '' ? pointed : selfName }) }, t('mineBadge'))
            : bucket === 'others'
              ? createElement('span', { className: 'bt-tag bt-tag-lowinfo', title: t('othersBadgeTitle', { name: pointed }) }, t('othersBadge'))
              : null,
          p.lowInfo === true ? createElement('span', { className: 'bt-tag bt-tag-lowinfo' }, t('lowInfoBadge')) : null,
          // 接力链徽标（展示位；过滤入口在展开态「只看此链」——行内不嵌交互，ARIA 禁则同前）
          p.supersedes !== undefined
            ? createElement('span', {
                className: 'bt-tag bt-tag-group',
                title: t('chainBadgeTitle', { id: p.supersedes }),
              }, t('chainBadge', { id: p.supersedes.length > 16 ? `${p.supersedes.slice(0, 16)}…` : p.supersedes }))
            : null,
          createElement('span', { className: 'bt-pend-time' }, p.pushedAt === '' ? t('noTime') : fmtTime(p.pushedAt, lang)),
        ),
        createElement('span', {
          className: 'bt-pend-meta',
          title: `${t('from', { name: '' }).trim()} · ${t('project', { name: '' }).trim()} · ${t('idLabel', { id: '' }).trim()}`,
        },
          createElement('span', { className: 'bt-pend-src' }, agentLabel(p.agent)),
          p.project !== '' ? createElement('span', { className: 'bt-pend-dot' }, '·') : null,
          p.project !== '' ? createElement('span', null, p.project) : null,
          createElement('span', { className: 'bt-pend-dot' }, '·'),
          createElement('span', { className: 'bt-pend-id' }, p.id),
        ),
      ),
      createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
      ),
      open ? createElement('div', { className: 'bt-preview', onClick: (e: Event) => e.stopPropagation() },
        createElement('span', null, p.preview !== '' ? p.preview : t('previewEmpty')),
        // 正文命中行摘要（0.26 triage 接线）：服务端全文检索命中该卡时给命中行，扫一眼定位
        bodyHits !== null && (bodyHits.get(p.id)?.length ?? 0) > 0
          ? createElement('span', { className: 'bt-sub' },
              `${t('bodyHitLabel')}：${(bodyHits.get(p.id) ?? []).slice(0, 3).join(' / ')}`)
          : null,
        createElement('span', { className: 'bt-preview-actions' },
          createElement('span', { className: 'bt-preview-hint' }, t('previewHint')),
          p.supersedes !== undefined
            ? createElement('button', {
                className: 'bt-btn',
                onClick: () => {
                  // 链过滤要同时清掉行内来源/新卡筛选，否则组合过滤出空列表
                  setSourceSel(null)
                  setNewOnly(false)
                  onChainFilter(p.supersedes as string)
                },
                title: t('chainFilterTitle', { id: p.supersedes }),
              }, t('chainFilterBtn'))
            : null,
          createElement('button', {
            className: 'bt-btn',
            disabled: takeBusyId !== null,
            onClick: () => { onTakeInbox(p) },
            title: isCursor ? `${t('inboxTakeTitle')}（Enter）` : t('inboxTakeTitle'),
          }, takeBusyId === p.id ? t('deliveringBtn') : t('inboxTakeBtn'),
          // 键盘语法（0.27 功能10）：光标行的取件钮旁标 ↵——Enter 与本钮共用同一 handler
          isCursor ? createElement('span', { className: 'tk-navkey', 'aria-hidden': true }, '↵') : null),
          // 置顶 / 取消置顶（0.26 triage 接线）：幂等本机视图动作，POST pin/unpin 端点
          createElement('button', {
            className: 'bt-btn',
            disabled: pinBusyId !== null,
            onClick: () => { if (pinSet.has(p.id)) onUnpin(p); else onPin(p) },
            title: pinSet.has(p.id) ? t('unpinBtnTitle') : t('pinBtnTitle'),
          }, pinBusyId === p.id ? t('pinBusyBtn') : pinSet.has(p.id) ? t('unpinBtn') : t('pinBtn')),
          createElement('button', {
            className: 'bt-btn',
            onClick: () => { onExport(p) },
            title: t('exportCardTitle'),
          }, t('exportCard')),
          createElement('button', {
            className: 'bt-btn',
            disabled: dismissBusyId !== null,
            onClick: () => { onDismiss(p) },
            title: t('dismissTitle'),
          }, dismissBusyId === p.id ? t('dismissingBtn') : t('dismissBtn')),
        ),
      ) : null,
    )
  }

  const groupNode = (g: PendingGroup): ReturnType<typeof createElement> => {
    const open = openIds.has(g.key)
    const hasNew = g.rows.some((r) => !seen.has(r.id))
    const head = g.rows[0]
    return createElement('div', { key: g.key, className: 'bt-group' },
      createElement('div', {
        className: `bt-pending${open ? ' bt-pending-open' : ''}`,
        title: g.rows.map((r) => r.id).join(' · '),
        role: 'button',
        tabIndex: 0,
        'aria-expanded': open,
        'aria-label': t('groupAria', { title: g.title, n: g.rows.length }),
        onClick: () => { toggleGroup(g) },
        onKeyDown: (e: { key: string; preventDefault(): void }) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleGroup(g) }
        },
      },
        createElement('span', { className: 'bt-pend-icon' }, createElement(ProviderIcon, { name: g.agent, size: 22 })),
        createElement('span', { className: 'bt-pend-main' },
          createElement('span', { className: 'bt-pend-line1' },
            createElement('span', { className: 'bt-pending-title' }, g.title),
            createElement('span', { className: 'bt-tag bt-tag-group' }, t('groupCount', { n: g.rows.length })),
            hasNew ? createElement('span', { className: 'bt-tag bt-tag-new' }, t('newBadge')) : null,
            head !== undefined
              ? createElement('span', { className: 'bt-pend-time' }, head.pushedAt === '' ? t('noTime') : fmtTime(head.pushedAt, lang))
              : null,
          ),
          createElement('span', {
            className: 'bt-pend-meta',
            title: t('from', { name: '' }).trim(),
          },
            createElement('span', { className: 'bt-pend-src' }, agentLabel(g.agent)),
          ),
        ),
        createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
      ),
      open ? g.rows.map((r) => rowNode(r, true)) : null,
    )
  }

  return createElement('div', { className: 'bt-rows' },
    // 筛选行：未读开关（复选框，独立语义）、含正文开关（0.26 triage：服务端全文检索）
    // 与来源 chips 同行排布——省一行竖向空间
    createElement('div', { className: 'bt-filterrow' },
      createElement('label', { className: 'bt-newonly' },
        createElement('input', {
          type: 'checkbox',
          checked: newOnly,
          'aria-label': t('newOnlyAria'),
          onChange: () => setNewOnly((v) => !v),
        }),
        createElement('span', null, t('newOnlyChip')),
        createElement('span', { className: 'bt-chip-count' }, String(newIds.size)),
      ),
      createElement('label', { className: 'bt-newonly' },
        createElement('input', {
          type: 'checkbox',
          checked: includeBody,
          'aria-label': t('includeBodyAria'),
          title: t('includeBodyTitle'),
          onChange: onToggleIncludeBody,
        }),
        createElement('span', null, t('includeBodyChip')),
        bodyBusy ? createElement('span', { className: 'bt-chip-count' }, '…') : null,
      ),
      // 点名给我开关（0.26 第三波接线 /sendto）：存在 machine: 点名卡才出现（无点名不占行）；
      // others 桶计数缀在侧（不冒领但可见——别机投来的卡要知道它在等谁）
      selfName !== '' && (mineCount > 0 || othersCount > 0)
        ? createElement('label', { className: 'bt-newonly' },
            createElement('input', {
              type: 'checkbox',
              checked: mineOnly,
              'aria-label': t('mineChipAria'),
              title: t('mineChipTitle', { name: selfName }),
              onChange: () => setMineOnly((v) => !v),
            }),
            createElement('span', null, t('mineChip')),
            createElement('span', { className: 'bt-chip-count' }, String(mineCount)),
          )
        : null,
      chipBar,
    ),
    bodyErr !== null
      ? createElement('div', { className: 'bt-banner bt-banner-info' }, t('bodySearchFail', { error: bodyErr }))
      : null,
    rows.length === 0
      ? createElement('div', { className: 'bt-banner bt-banner-info' }, t('emptyInbox'))
      : visible.length === 0
        ? createElement('div', { className: 'bt-banner bt-banner-info' }, t('filterEmpty'))
        : mainRows.length === 0 && lowRows.length > 0
          ? lowInfoNode(lowRows)
          : [
              ...groups.map((g) => (g.rows.length > 1 ? groupNode(g) : rowNode(g.rows[0] as PendingRow, false))),
              lowRows.length > 0 ? lowInfoNode(lowRows) : null,
            ],
  )
}

// ---------------------------------------------------------------------------
// 卡链历史（收件箱视图「历史」块）：archived/ 已归档卡的接力账本回查
// ---------------------------------------------------------------------------

/** 卡链历史单行（host 半 inboxHistory 的 HistoryItem 同构；state 经 fetch 而来，防御式消费） */
interface HistoryRow {
  id: string
  title: string
  pushed_at: string
  /** 「停在哪」段摘要（服务端已截 120 字并剥控制字符） */
  stopped: string
  supersedes?: string
  /** 本卡是延续回执卡：指向的源卡 id（extras.receipt.for，0.26；普通卡/老 host 缺省） */
  receiptFor?: string
}

/** 历史行展示标题：无人类标题时回退编号（PendingList displayTitleOf 同款纪律——
 * 历史行没有预览段可借，只回退到 id 本身） */
function historyTitleOf(r: HistoryRow): string {
  const t = r.title.trim()
  return t !== '' ? t : r.id
}

// ---------------------------------------------------------------------------
// 0.27 支柱①：交接预览-确认（功能1）+ 机器锚点（功能2）的 DOM 面
// ---------------------------------------------------------------------------

/** 预览六段（服务端 POST lifeboat?preview=true 零落盘算出，可编辑后确认落 pending） */
export interface HandoffPreviewData {
  /** 六段草稿：键为段名（goal/files/done/remaining/stopped/warnings，可选 suggested），
   * 值由服务端零落盘算出——与 tools.ts 的 HandoffPreviewSections（Record<string,string>）
   * 同形，组件按 PREVIEW_FIELDS 逐段取值，缺省即空串，不强依赖具体键存在。 */
  sections: Record<string, string>
  anchor?: {
    head: string | null
    branch: string
    dirty: string[]
    lastCommand: string
    lastOutput: string
    eventCount: number
  }
}

const PREVIEW_FIELDS: Array<{ key: keyof HandoffPreviewData['sections']; label: string }> = [
  { key: 'goal', label: 'previewFieldGoal' },
  { key: 'files', label: 'previewFieldFiles' },
  { key: 'done', label: 'previewFieldDone' },
  { key: 'remaining', label: 'previewFieldRemaining' },
  { key: 'stopped', label: 'previewFieldStopped' },
  { key: 'warnings', label: 'previewFieldWarnings' },
]

/** 机器锚点首屏块（值级保真：只呈现服务端给的字段值，不改写不 summarize） */
export function AnchorBlock({ anchor, t }: {
  anchor: NonNullable<HandoffPreviewData['anchor']>
  t: Translate
}): ReturnType<typeof createElement> {
  const lines = [
    `${t('anchorHead')}：${anchor.head ?? t('anchorNone')}`,
    `${t('anchorBranch')}：${anchor.branch === '' ? t('anchorNone') : anchor.branch}`,
    `${t('anchorDirty')}：${anchor.dirty.length === 0 ? t('anchorNone') : anchor.dirty.join('、')}`,
    `${t('anchorLastCmd')}：${anchor.lastCommand === '' ? t('anchorNone') : anchor.lastCommand}`,
    `${t('anchorLastOut')}：${anchor.lastOutput === '' ? t('anchorNone') : anchor.lastOutput}`,
  ]
  return createElement('div', { className: 'bt-anchor', 'data-bt-anchor': '1' },
    createElement('b', null, `${t('anchorTitle')}：`),
    lines.join('\n'))
}

/** 接力跳转条（0.27 功能4）：parent ← child 双向按钮，点后 query 置目标卡 id。
 * 坏链（目标不在账本/断链）与成环边停用并给理由；state.ledger 缺席 → 整条不渲染（零变化）。 */
export function RelayJumpBar({ t, ledger, onJump }: {
  t: Translate
  ledger: NonNullable<TakeoverState['ledger']> | undefined
  onJump: (id: string) => void
}): ReturnType<typeof createElement> | null {
  if (ledger === undefined || ledger === null || typeof ledger !== 'object') return null
  const chains = Array.isArray(ledger.chains) ? ledger.chains : []
  const allIds = new Set<string>()
  for (const c of chains) {
    for (const s of (Array.isArray(c.steps) ? c.steps : [])) {
      if (typeof s.id === 'string' && s.id !== '') allIds.add(s.id)
    }
  }
  const links: Array<{ parent: string; child: string; reason: string | null }> = []
  for (const c of chains) {
    const cyclic = c.cycle === true
    for (const s of (Array.isArray(c.steps) ? c.steps : [])) {
      const child = typeof s.id === 'string' ? s.id : ''
      for (const [other, broken] of [
        [typeof s.supersedes === 'string' ? s.supersedes : '', typeof s.brokenTo === 'string' ? s.brokenTo : ''],
        [typeof s.receiptFor === 'string' ? s.receiptFor : '', ''],
      ] as Array<[string, string]>) {
        if (other === '' || child === '') continue
        const reason = cyclic
          ? t('relayCycleStop')
          : (broken === other || !allIds.has(other) || !allIds.has(child))
            ? t('relayBadLink', { id: other })
            : null
        links.push({ parent: other, child, reason })
      }
    }
  }
  if (links.length === 0) return null
  return createElement('div', { className: 'bt-relay-jump', 'data-bt-relay-jump': '1' },
    createElement('span', null, `${t('relayJumpTitle')}：`),
    ...links.map((l, i) => createElement('span', { key: `rl-${i}`, style: { display: 'inline-flex', gap: 4, alignItems: 'center' } },
      createElement('button', {
        className: 'bt-btn bt-btn-xs', type: 'button', disabled: l.reason !== null,
        title: l.reason ?? t('relayFromTitle', { id: l.parent }),
        'data-bt-relay-from': l.parent,
        onClick: () => onJump(l.parent),
      }, `${t('relayFrom')} ${l.parent.slice(0, 12)}`),
      createElement('span', { 'aria-hidden': true }, '←'),
      createElement('button', {
        className: 'bt-btn bt-btn-xs', type: 'button', disabled: l.reason !== null,
        title: l.reason ?? t('relayToTitle', { id: l.child }),
        'data-bt-relay-to': l.child,
        onClick: () => onJump(l.child),
      }, `${t('relayTo')} ${l.child.slice(0, 12)}`),
      l.reason !== null ? createElement('span', { className: 'bt-tag bt-tag-lowinfo', title: l.reason }, t('relayDisabled')) : null,
    )),
  )
}

/** 六段预览-确认：textarea 可编辑；取消关壳不动状态；确认把六段交回调用方落 pending */
export function HandoffPreview({ t, preview, busy, onCancel, onConfirm }: {
  t: Translate
  preview: HandoffPreviewData
  busy: boolean
  onCancel: () => void
  onConfirm: (sections: HandoffPreviewData['sections']) => void
}): ReturnType<typeof createElement> {
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...preview.sections }))
  const confirm = (): void => {
    if (busy) return
    const out: Record<string, string> = {}
    for (const f of PREVIEW_FIELDS) out[f.key] = draft[f.key] ?? ''
    if (typeof draft['suggested'] === 'string') out['suggested'] = draft['suggested']
    onConfirm(out as HandoffPreviewData['sections'])
  }
  return createElement('div', { className: 'bt-hp' },
    createElement('div', { className: 'bt-sub' }, t('hpHint')),
    createElement('div', { className: 'bt-hp-grid' },
      ...PREVIEW_FIELDS.map((f) =>
        createElement('div', { className: 'bt-hp-field', key: f.key },
          createElement('label', { htmlFor: `hp-${f.key}` }, t(f.label)),
          createElement('textarea', {
            id: `hp-${f.key}`,
            'data-bt-preview-section': f.key,
            value: draft[f.key] ?? '',
            onChange: (e: { target: { value: string } }) => setDraft((prev) => ({ ...prev, [f.key]: e.target.value })),
          }),
        ),
      ),
    ),
    preview.anchor !== undefined ? createElement(AnchorBlock, { anchor: preview.anchor, t }) : null,
    createElement('div', { className: 'bt-hp-actions' },
      createElement('button', {
        className: 'bt-btn', 'data-bt-preview-cancel': '1', type: 'button',
        onClick: onCancel, title: t('previewCancelTitle'),
      }, t('previewCancel')),
      createElement('button', {
        className: 'bt-btn bt-btn-primary', 'data-bt-preview-confirm': '1', type: 'button',
        disabled: busy, onClick: confirm, title: t('previewConfirmTitle'),
      }, busy ? t('previewBusy') : t('previewConfirm')),
    ),
  )
}

/**
 * 收件箱视图的「历史」块：懒加载（首次展开才拉 /dsh-takeover/history，30s 轮询
 * 不背这个账），列表渲染每轮（标题 / 寄存时刻 / 停点摘要），点击行展开复用现有
 * 预览纪律（.bt-preview + 边界说明，说明里如实交代摘要出处）。空态诚实：
 * 「暂无归档卡」描述的是 archived/ 现状，加载失败单独明说不粉饰。
 */
export function InboxHistory({ t, lang, archivedCount, onRestore, restoreBusyId, onJump }: {
  t: Translate
  lang: Lang
  /** state.archivedCount：未拉取前的块头徽标口径（拉取后以服务端 total 为准） */
  archivedCount: number
  /** 0.26 triage 接线：弃置恢复（POST restore-archived，成功后 reload 在调用方） */
  onRestore: (id: string) => void
  /** 正在恢复的卡 id（按钮按行显示恢复中） */
  restoreBusyId: string | null
  /** 0.27 功能4：卡是一等对象——链行跳到父卡 / 整卡回查（query 置卡 id） */
  onJump?: (id: string) => void
}): ReturnType<typeof createElement> {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<HistoryRow[] | null>(null)
  const [total, setTotal] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [openIds, setOpenIds] = useState<Set<string>>(new Set())
  const load = (): void => {
    if (busy) return
    setBusy(true)
    void getJson<{ ok: true; action: 'history'; cards: HistoryRow[]; total: number } | { ok: false; error: string }>('/dsh-takeover/history')
      .then((v) => {
        // 业务面 ok:false 由调用方窄化（getJson 只抛 HTTP 层错误）
        if (v.ok !== true) throw new Error(v.error)
        const cards = Array.isArray(v.cards) ? v.cards : []
        setRows(cards.filter((c): c is HistoryRow =>
          c !== null && typeof c === 'object' && typeof c.id === 'string'))
        setTotal(typeof v.total === 'number' ? v.total : cards.length)
        setErr(null)
        return undefined
      })
      .catch((e: unknown) => { setErr(e instanceof Error ? e.message : String(e)) })
      .finally(() => setBusy(false))
  }
  const toggle = (): void => {
    const next = !open
    setOpen(next)
    if (next && rows === null) load()
  }
  const toggleRow = (id: string): void => {
    setOpenIds((prev) => {
      const nx = new Set(prev)
      if (nx.has(id)) nx.delete(id)
      else nx.add(id)
      return nx
    })
  }
  const count = total ?? archivedCount
  // 延续账本标记（0.26 集成接线 §5.3，不新增页签）：receiptFor 在场的行是回执卡；
  // 反向集合（被指向的源卡 id）就是「已被延续」的卡——两类行各给一枚徽标
  const continuedIds = new Set<string>(
    (rows ?? []).map((r) => (typeof r.receiptFor === 'string' && r.receiptFor !== '' ? r.receiptFor : '')).filter((id) => id !== ''),
  )
  const head = createElement('div', {
    className: `bt-history-head bt-pending${open ? ' bt-pending-open' : ''}`,
    role: 'button',
    tabIndex: 0,
    'aria-expanded': open,
    'aria-label': t('historyToggleAria'),
    onClick: toggle,
    onKeyDown: (e: { key: string; preventDefault(): void }) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() }
    },
  },
    createElement('span', { className: 'bt-pend-icon', 'aria-hidden': true }, '🕘'),
    createElement('span', { className: 'bt-pending-title' }, t('historyTitle')),
    createElement('span', { className: 'bt-tag bt-tag-group', title: t('historyBadgeTitle') }, String(count)),
    createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
  )
  const body = !open
    ? null
    : createElement('div', { className: 'bt-history-body' },
        busy && rows === null ? createElement('div', { className: 'bt-history-state' }, t('historyLoading')) : null,
        err !== null ? createElement('div', { className: 'bt-history-state bt-history-err' }, t('historyLoadFail', { error: err })) : null,
        rows !== null && rows.length === 0 && err === null
          ? createElement('div', { className: 'bt-banner bt-banner-info' }, t('historyEmpty'))
          : null,
        rows !== null && rows.length > 0
          ? rows.map((r) => {
              const rowOpen = openIds.has(r.id)
              return createElement('div', { key: r.id, className: 'bt-history-row-wrap' },
                createElement('div', {
                  className: `bt-history-row bt-pending${rowOpen ? ' bt-pending-open' : ''}`,
                  title: r.id,
                  role: 'button',
                  tabIndex: 0,
                  'aria-expanded': rowOpen,
                  onClick: () => toggleRow(r.id),
                  onKeyDown: (e: { key: string; preventDefault(): void }) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleRow(r.id) }
                  },
                },
                  createElement('span', { className: 'bt-pend-main' },
                    createElement('span', { className: 'bt-pend-line1' },
                      createElement('span', { className: 'bt-pending-title', title: r.id }, historyTitleOf(r)),
                      // 延续回执标记（0.26）：本卡是回执卡 → 「延续回执」；本卡已被延续（存在指向它的回执）→ 「已延续」
                      typeof r.receiptFor === 'string' && r.receiptFor !== ''
                        ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('receiptForTitle', { id: r.receiptFor }) }, t('receiptForBadge'))
                        : null,
                      continuedIds.has(r.id)
                        ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('receiptContinuedTitle') }, t('receiptContinued'))
                        : null,
                      createElement('span', { className: 'bt-pend-time' }, r.pushed_at === '' ? t('noTime') : fmtTime(r.pushed_at, lang)),
                    ),
                    createElement('span', { className: 'bt-pend-meta' },
                      createElement('span', { className: 'bt-history-stop' }, r.stopped !== '' ? r.stopped : t('historyStopEmpty')),
                    ),
                  ),
                  createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
                ),
                rowOpen ? createElement('div', { className: 'bt-preview' },
                  createElement('span', null,
                    createElement('b', null, `${t('historyStopLabel')}：`),
                    r.stopped !== '' ? r.stopped : t('previewEmpty'),
                    r.supersedes !== undefined && r.supersedes !== ''
                      ? createElement('span', null, `　${t('historyChainLabel')}：${r.supersedes}`)
                      : null,
                  ),
                  // 0.27 功能4：链行父子互跳 + 整卡回查（坏链停用由账本 cycle/brokenTo 标注决定）
                  onJump !== undefined
                    ? createElement('span', { className: 'bt-relay-jump', 'data-bt-history-jump': '1' },
                        r.supersedes !== undefined && r.supersedes !== ''
                          ? createElement('button', {
                              className: 'bt-btn bt-btn-xs', type: 'button',
                              'data-bt-parent-jump': r.supersedes,
                              onClick: () => onJump(r.supersedes as string),
                              title: t('relayFromTitle', { id: r.supersedes }),
                            }, `${t('relayFrom')} ${r.supersedes.slice(0, 12)}`)
                          : null,
                        createElement('button', {
                          className: 'bt-btn bt-btn-xs', type: 'button',
                          'data-bt-card-jump': r.id,
                          onClick: () => onJump(r.id),
                          title: t('relayCardTitle', { id: r.id }),
                        }, t('relayCardJump')),
                      )
                    : null,
                  // 弃置恢复（0.26 triage 接线）：归档卡的逆操作出口——搬回 pending/ 重新可见可取件
                  createElement('span', { className: 'bt-preview-actions' },
                    createElement('span', { className: 'bt-preview-hint' }, t('historyHint')),
                    createElement('button', {
                      className: 'bt-btn',
                      disabled: restoreBusyId !== null,
                      onClick: () => onRestore(r.id),
                      title: t('restoreBtnTitle'),
                    }, restoreBusyId === r.id ? t('restoringBtn') : t('restoreBtn')),
                  ),
                ) : null,
              )
            })
          : null,
      )
  return createElement('div', { className: 'bt-history' }, head, body)
}

// ---------------------------------------------------------------------------
// 接力总账（0.26 第三波接线）：relay 取件记录 × lifecycle 账本 × pending/archived
// 卡面三源翻账的可见面。懒加载（GET state?ledger=1 首次展开才拉，30s 轮询不背这笔
// 账——inboxQuery 同款「无参请求响应零变化」扩展）。计数行是闭集原样（continued /
// abandoned / zombie 字面量是账本协议词，不进 i18n），绝不计算延续率/百分比；
// 僵尸条目区分救生艇抢出（成因不同不混口径）；对不齐单列不硬归账；空账本诚实一句。
// ---------------------------------------------------------------------------

/** 总账数字字段的防御式收窄（state 经 fetch 而来，外来坏数据按 0/缺省处理不抛） */
const ledNum = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
const ledStr = (v: unknown): string => (typeof v === 'string' ? v : '')

/** 三源全空判据：lifecycle 无事件 × relay 无记录 × 盘上无棒（窗口字段与计数闭集双确认） */
function ledgerIsEmpty(l: NonNullable<TakeoverState['ledger']>): boolean {
  const w = l.window
  const c = l.counts
  return ledNum(w?.lifecycleEvents) === 0 && ledNum(w?.relayRecords) === 0 && ledNum(c?.batons) === 0
}

export function RelayLedgerBlock({ t, lang, onJump }: {
  t: Translate
  lang: Lang
  /** 0.27 功能4：链行的每一棒可跳到该卡（query 置卡 id）；老宿主 ledger 缺席时本块整块不渲染 */
  onJump?: (id: string) => void
}): ReturnType<typeof createElement> {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<TakeoverState['ledger'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const load = (): void => {
    if (busy) return
    setBusy(true)
    void getJson<TakeoverState>('/dsh-takeover/state?ledger=1')
      .then((s) => {
        // ledger 字段是路由按需展开的（无参请求不带）——带参仍缺席 = 老 host 或聚合降级：
        // 两者都按「未取到账」诚实呈现，不编空报表
        setData(s.ledger ?? null)
        setErr(null)
        return undefined
      })
      .catch((e: unknown) => { setErr(e instanceof Error ? e.message : String(e)) })
      .finally(() => setBusy(false))
  }
  const toggle = (): void => {
    const next = !open
    setOpen(next)
    if (next && data === null) load()
  }
  const l = data !== null && typeof data === 'object' ? data : null
  const counts = l?.counts ?? null
  const window_ = l?.window ?? null
  // 数组字段经 fetch 而来，保留 Array.isArray 防御（坏形态按空数组诚实呈现不抛）；
  // 元素形态走立约类型（host 半 aggregateLedger 产出，字段闭合）
  const zombies = Array.isArray(l?.zombies) ? l!.zombies : []
  const chains = Array.isArray(l?.chains) ? l!.chains : []
  const unjoined = Array.isArray(l?.unjoined) ? l!.unjoined : []
  const head = createElement('div', {
    className: `bt-history-head bt-pending${open ? ' bt-pending-open' : ''}`,
    role: 'button',
    tabIndex: 0,
    'aria-expanded': open,
    'aria-label': t('ledgerToggleAria'),
    onClick: toggle,
    onKeyDown: (e: { key: string; preventDefault(): void }) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() }
    },
  },
    createElement('span', { className: 'bt-pend-icon', 'aria-hidden': true }, '📒'),
    createElement('span', { className: 'bt-pending-title' }, t('ledgerTitle')),
    counts !== null
      ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('ledgerBadgeTitle') }, String(ledNum(counts.batons)))
      : null,
    createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
  )
  let body: ReturnType<typeof createElement> | null = null
  if (open) {
    if (busy && data === null) {
      body = createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-history-state' }, t('ledgerLoading')))
    } else if (err !== null) {
      body = createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-history-state bt-history-err' }, t('ledgerLoadFail', { error: err })))
    } else if (l === null || counts === null || window_ === null) {
      body = createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-history-state bt-history-err' }, t('ledgerLoadFail', { error: 'state.ledger 缺席（老 host 或聚合降级）' })))
    } else if (ledgerIsEmpty(l)) {
      body = createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-banner bt-banner-info' }, t('ledgerEmpty')))
    } else {
      // 计数行：闭集原样（continued/abandoned/zombie 是账本协议词；救生艇抢出紧跟括注）
      const lifeboatN = ledNum(counts.zombieLifeboat)
      const countLine = createElement('div', { className: 'bt-history-state' },
        `${t('ledgerCountsTitle')}：`,
        createElement('b', null, t('ledgerCountLine', {
          x: ledNum(counts.continued),
          y: ledNum(counts.abandoned),
          z: ledNum(counts.zombie),
          n: ledNum(counts.batons),
        })),
        lifeboatN > 0 ? t('ledgerCountsLifeboat', { m: lifeboatN }) : null,
      )
      // 链行：棒 id 时间正序箭头串 + 成环/分叉/断链/回执标注（账不断只标注）
      const chainRows = chains.map((c, i) => {
        const steps = Array.isArray(c.steps) ? c.steps : []
        const ids = steps.map((s) => ledStr(s.id)).filter((s) => s !== '')
        const cycleIds = Array.isArray(c.cycleIds) ? c.cycleIds.map(ledStr).filter((s) => s !== '') : []
        const forks = Array.isArray(c.forks) ? c.forks.map(ledStr).filter((s) => s !== '') : []
        const broken = steps.filter((s) => ledStr(s.brokenTo) !== '').map((s) => ledStr(s.brokenTo))
        const receiptFor = steps.map((s) => ledStr(s.receiptFor)).find((s) => s !== '') ?? ''
        return createElement('div', { className: 'bt-history-row bt-pending', key: `chain-${i}`, title: ids.join(' ← ') },
          createElement('span', { className: 'bt-pend-main' },
            createElement('span', { className: 'bt-pend-line1' },
              createElement('span', { className: 'bt-pending-title' }, ids.join(' ← ')),
              c.cycle === true ? createElement('span', { className: 'bt-tag bt-tag-new', title: t('ledgerCycleTitle', { ids: cycleIds.join('、') }) }, t('ledgerCycleBadge')) : null,
              forks.length > 0 ? createElement('span', { className: 'bt-tag bt-tag-new', title: t('ledgerForkTitle', { n: forks.length, ids: forks.join('、') }) }, t('ledgerForkBadge')) : null,
              broken.map((b) => createElement('span', { className: 'bt-tag bt-tag-new', key: `br-${b}`, title: t('ledgerBrokenTitle', { id: b }) }, t('ledgerBrokenBadge', { id: b.length > 16 ? `${b.slice(0, 16)}…` : b }))),
            ),
            createElement('span', { className: 'bt-pend-meta' },
              receiptFor !== ''
                ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('ledgerReceiptTitle', { id: receiptFor }) }, t('ledgerReceiptBadge'))
                : null,
            ),
          ),
          // 0.27 功能4：链行每棒一键跳到该卡（整卡一等对象）；成环/断链靠上面标注停用提示
          onJump !== undefined && ids.length > 0
            ? createElement('span', { className: 'bt-relay-jump', 'data-bt-ledger-jump': '1' },
                ...ids.map((id) => createElement('button', {
                  key: `jump-${id}`, className: 'bt-btn bt-btn-xs', type: 'button',
                  'data-bt-ledger-card': id,
                  disabled: broken.includes(id) || (c.cycle === true && cycleIds.includes(id)),
                  title: broken.includes(id)
                    ? t('relayBadLink', { id })
                    : c.cycle === true && cycleIds.includes(id)
                      ? t('relayCycleStop')
                      : t('relayCardTitle', { id }),
                  onClick: () => onJump(id),
                }, id.slice(0, 12))),
              )
            : null,
        )
      })
      // 僵尸行：id + 标题（诚实空串回退 id）；救生艇抢出单独标注不混口径
      const zombieRows = zombies.map((z) => {
        const id = ledStr(z.id)
        const title = ledStr(z.title)
        return createElement('div', { className: 'bt-history-row bt-pending', key: `z-${id}`, title: t('ledgerZombieTitle') },
          createElement('span', { className: 'bt-pend-main' },
            createElement('span', { className: 'bt-pend-line1' },
              createElement('span', { className: 'bt-pending-title' }, title !== '' ? title : id),
              z.lifeboat === true
                ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('ledgerLifeboatTitle') }, t('ledgerLifeboatBadge'))
                : null,
              createElement('span', { className: 'bt-pend-id' }, id),
            ),
          ),
        )
      })
      // 对不齐单列行：kind（闭集标识符原样）+ id，detail 原文进悬浮
      const unjoinedRows = unjoined.map((u, i) => {
        const id = ledStr(u.id)
        return createElement('div', { className: 'bt-history-row bt-pending', key: `u-${i}`, title: ledStr(u.detail) },
          createElement('span', { className: 'bt-pend-main' },
            createElement('span', { className: 'bt-pend-line1' },
              createElement('span', { className: 'bt-tag bt-tag-lowinfo' }, ledStr(u.kind)),
              createElement('span', { className: 'bt-pending-title' }, id),
              createElement('span', { className: 'bt-pend-time' }, ledStr(u.at) === '' ? t('noTime') : fmtTime(ledStr(u.at), lang)),
            ),
          ),
        )
      })
      body = createElement('div', { className: 'bt-history-body' },
        countLine,
        chains.length > 0 ? createElement('div', { className: 'bt-history-state' }, t('ledgerChainsTitle', { n: chains.length })) : null,
        ...chainRows,
        ledNum(counts.chainless) > 0
          ? createElement('div', { className: 'bt-history-state' }, t('ledgerChainlessNote', { n: ledNum(counts.chainless) }))
          : null,
        zombies.length > 0 ? createElement('div', { className: 'bt-history-state' }, t('ledgerZombiesTitle', { n: zombies.length })) : null,
        ...zombieRows,
        unjoined.length > 0 ? createElement('div', { className: 'bt-history-state' }, t('ledgerUnjoinedTitle', { n: unjoined.length })) : null,
        ...unjoinedRows,
        ledStr(window_.note) !== '' ? createElement('div', { className: 'bt-history-state' }, ledStr(window_.note)) : null,
      )
    }
  }
  return createElement('div', { className: 'bt-history' }, head, body)
}

// ---------------------------------------------------------------------------
// 团队与设备签收（0.3-S1 接线）：team-bridge / cross-device 纯函数经 v3 只读端点的
// **真实台账**呈现面——GET /dsh-takeover/v3/team（v3/team.jsonl worker 快照 ×
// needsHumanAttention/mergeTeamStates × workerStateToCardDraft 卡草稿）+
// GET /dsh-takeover/v3/devices（pending 卡 × v3/devices.jsonl 已落状态 × renderDeviceInbox
// 四分组）。懒加载（展开才拉，30s 主轮询不背这笔账）、纯只读——不造编排内核、不做推送
// 网关、没有任何接管/签收写侧动作。设置卡（Panel）内嵌同一 WorkspaceBody：面板与设置卡
// 同见。两路各自独立失败各自如实（fail-open：一端不可得不遮蔽另一端）；台账空态诚实。
// ---------------------------------------------------------------------------

/** v3/team 响应的防御式读取形态（host 半立约产出；客户端多退少补） */
type V3TeamBody = {
  ok: boolean
  error?: string
  note?: string
  attention?: { needed?: boolean; actionableCount?: number; readyCount?: number; urgent?: { teamId?: string; workerId?: string; role?: string; status?: string } | null }
  merged?: { teams?: Array<{ teamId?: string; readyCount?: number; actionable?: Array<{ teamId?: string; workerId?: string; role?: string; status?: string; question?: string; refs?: string[]; updatedAt?: string }> }> }
  drafts?: Array<{ ok?: boolean; draft?: { team?: { teamId?: string; workerId?: string; status?: string; needsHuman?: boolean }; sections?: { goal?: string } } }>
}

/** v3/devices 响应（renderDeviceInbox 的 DeviceInboxView） */
type V3DevicesBody = {
  ok: boolean
  error?: string
  device?: { id?: string; kind?: string }
  groups?: { needsMe?: unknown[]; mine?: unknown[]; archived?: unknown[]; stale?: unknown[] }
  total?: number
  skipped?: number
  otherDevices?: number
}

export function TeamDeviceBlock({ t, lang }: {
  t: Translate
  lang: Lang
}): ReturnType<typeof createElement> {
  const [open, setOpen] = useState(false)
  const [team, setTeam] = useState<V3TeamBody | null>(null)
  const [devices, setDevices] = useState<V3DevicesBody | null>(null)
  const [busy, setBusy] = useState(false)
  const [teamErr, setTeamErr] = useState<string | null>(null)
  const [deviceErr, setDeviceErr] = useState<string | null>(null)
  const load = (): void => {
    if (busy) return
    setBusy(true)
    // 两端点各自独立拉取、各自独立失败（fail-open：一端不可得不遮蔽另一端）
    void getJson<V3TeamBody>('/dsh-takeover/v3/team')
      .then((b) => { setTeam(b); setTeamErr(null); return undefined })
      .catch((e: unknown) => { setTeamErr(e instanceof Error ? e.message : String(e)) })
    void getJson<V3DevicesBody>('/dsh-takeover/v3/devices')
      .then((b) => { setDevices(b); setDeviceErr(null); return undefined })
      .catch((e: unknown) => { setDeviceErr(e instanceof Error ? e.message : String(e)) })
      .finally(() => setBusy(false))
  }
  const toggle = (): void => {
    const next = !open
    setOpen(next)
    // 每次展开都重拉：worker 状态与签收态是活的台账，快照过时即谎报（只读拉取零成本）
    if (next) load()
  }
  const actionable = team?.attention?.actionableCount
  const head = createElement('div', {
    className: `bt-history-head bt-pending${open ? ' ' + 'bt-pending-open' : ''}`,
    role: 'button',
    tabIndex: 0,
    'aria-expanded': open,
    'aria-label': t('teamDeviceToggleAria'),
    onClick: toggle,
    onKeyDown: (e: { key: string; preventDefault(): void }) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() }
    },
  },
    createElement('span', { className: 'bt-pend-icon', 'aria-hidden': true }, '🧩'),
    createElement('span', { className: 'bt-pending-title' }, t('teamDeviceTitle')),
    typeof actionable === 'number' && actionable > 0
      ? createElement('span', { className: 'bt-tag bt-tag-new', title: t('teamDeviceBadgeTitle') }, String(actionable))
      : null,
    createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
  )
  let body: ReturnType<typeof createElement> | null = null
  if (open) {
    const loading = busy && team === null && devices === null
    // ── 团队 worker 状态卡 ──
    let teamSection: ReturnType<typeof createElement> | null
    if (teamErr !== null) {
      teamSection = createElement('div', { className: 'bt-history-state bt-history-err' }, t('teamFail', { error: teamErr }))
    } else if (team === null) {
      teamSection = createElement('div', { className: 'bt-history-state' }, loading ? t('teamDeviceLoading') : '')
    } else if (team.ok !== true) {
      teamSection = createElement('div', { className: 'bt-history-state bt-history-err' }, t('teamFail', { error: typeof team.error === 'string' ? team.error : '未知错误' }))
    } else if (typeof team.note === 'string' && team.note !== '') {
      teamSection = createElement('div', { className: 'bt-banner bt-banner-info' }, team.note, teamDevicesEmptyNote(t))
    } else {
      const teams = Array.isArray(team.merged?.teams) ? team.merged!.teams : []
      const needed = team.attention?.needed === true
      const urgent = team.attention?.urgent
      const teamRows = teams.map((g, i) => {
        const workers = Array.isArray(g.actionable) ? g.actionable : []
        const ready = typeof g.readyCount === 'number' ? g.readyCount : 0
        return createElement('div', { key: `tm-${i}`, className: 'bt-history-row bt-pending', 'data-team': ledStr(g.teamId) },
          createElement('span', { className: 'bt-pend-main' },
            createElement('span', { className: 'bt-pend-line1' },
              createElement('span', { className: 'bt-pending-title' }, ledStr(g.teamId)),
              ready > 0 ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('teamReadyFoldTitle') }, t('teamReadyFold', { n: ready })) : null,
            ),
            ...workers.map((w, j) => createElement('span', { className: 'bt-pend-line1', key: `w-${j}` },
              createElement('span', { className: 'bt-tag bt-tag-lowinfo' }, ledStr(w.status)),
              createElement('span', { className: 'bt-pending-title' }, `${ledStr(w.workerId)}（${ledStr(w.role)}）`),
              createElement('span', { className: 'bt-pend-meta' },
                ledStr(w.question) !== '' ? `${t('teamQuestion')}：${ledStr(w.question)}` : '',
              ),
            )),
            workers.length === 0 ? createElement('span', { className: 'bt-pend-line1' }, t('teamNoneActionable')) : null,
          ),
        )
      })
      teamSection = createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-history-state' }, t('teamSectionTitle')),
        needed && urgent !== null && urgent !== undefined
          ? createElement('div', { className: 'bt-banner bt-banner-err' },
              `${t('teamUrgentLead')} ${ledStr(urgent.teamId)} / ${ledStr(urgent.workerId)}（${ledStr(urgent.role)}）· ${ledStr(urgent.status)}`)
          : null,
        !needed ? createElement('div', { className: 'bt-banner bt-banner-info' }, t('teamNoneNeeded', { n: typeof team.attention?.readyCount === 'number' ? team.attention.readyCount : 0 })) : null,
        ...teamRows,
      )
    }
    // ── 设备签收状态 ──
    let deviceSection: ReturnType<typeof createElement> | null
    if (deviceErr !== null) {
      deviceSection = createElement('div', { className: 'bt-history-state bt-history-err' }, t('deviceFail', { error: deviceErr }))
    } else if (devices === null) {
      deviceSection = createElement('div', { className: 'bt-history-state' }, '')
    } else if (devices.ok !== true) {
      deviceSection = createElement('div', { className: 'bt-history-state bt-history-err' }, t('deviceFail', { error: typeof devices.error === 'string' ? devices.error : '未知错误' }))
    } else {
      const g = devices.groups ?? {}
      const needsMe = Array.isArray(g.needsMe) ? g.needsMe : []
      const mine = Array.isArray(g.mine) ? g.mine : []
      const archivedN = Array.isArray(g.archived) ? g.archived.length : 0
      const staleN = Array.isArray(g.stale) ? g.stale.length : 0
      const row = (item: unknown, key: string): ReturnType<typeof createElement> => {
        const o = (item !== null && typeof item === 'object' ? item : {}) as Record<string, unknown>
        const updatedAt = ledNum(o['updatedAt'])
        return createElement('div', { className: 'bt-history-row bt-pending', key, 'data-device-card': ledStr(o['id']) },
          createElement('span', { className: 'bt-pend-main' },
            createElement('span', { className: 'bt-pend-line1' },
              createElement('span', { className: 'bt-pending-title' }, ledStr(o['title']) !== '' ? ledStr(o['title']) : ledStr(o['id'])),
              createElement('span', { className: 'bt-tag bt-tag-lowinfo' }, ledStr(o['state'])),
            ),
            createElement('span', { className: 'bt-pend-meta' },
              `${ledStr(o['source'])} · ${updatedAt > 0 ? fmtTime(new Date(updatedAt).toISOString(), lang) : t('noTime')}`,
            ),
          ),
        )
      }
      const emptyAll = needsMe.length === 0 && mine.length === 0 && archivedN === 0 && staleN === 0 && ledNum(devices.otherDevices) === 0
      deviceSection = createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-history-state' },
          `${t('deviceSectionTitle')}（${t('deviceViewLabel')} ${ledStr(devices.device?.id) !== '' ? ledStr(devices.device!.id) : 'local'}）`),
        emptyAll
          ? createElement('div', { className: 'bt-banner bt-banner-info' }, t('deviceEmpty'))
          : null,
        needsMe.length > 0 ? createElement('div', { className: 'bt-history-state' }, t('deviceNeedsMe', { n: needsMe.length })) : null,
        ...needsMe.map((item, i) => row(item, `nm-${i}`)),
        mine.length > 0 ? createElement('div', { className: 'bt-history-state' }, t('deviceMine', { n: mine.length })) : null,
        ...mine.map((item, i) => row(item, `mn-${i}`)),
        archivedN > 0 || staleN > 0 || ledNum(devices.otherDevices) > 0
          ? createElement('div', { className: 'bt-history-state' },
              [archivedN > 0 ? t('deviceArchived', { n: archivedN }) : '', staleN > 0 ? t('deviceStale', { n: staleN }) : '',
                ledNum(devices.otherDevices) > 0 ? t('deviceOther', { n: ledNum(devices.otherDevices) }) : ''].filter((s) => s !== '').join(' · '))
          : null,
      )
    }
    body = createElement('div', { className: 'bt-history-body' }, teamSection, deviceSection)
  }
  return createElement('div', { className: 'bt-history', 'data-bt-team-device': '1' }, head, body)
}

/** 台账空态附注（团队与设备共用一句：数据从哪来，如实指引） */
function teamDevicesEmptyNote(t: Translate): ReturnType<typeof createElement> {
  return createElement('span', { className: 'bt-pend-meta' }, ` ${t('teamDeviceEmptyNote')}`)
}

// ---------------------------------------------------------------------------
// 总线体检（0.26 doctor 接线）：state.doctor 在场且有发现时渲染——issues 按严重度
// 分级展示（error/warn/info），扫描覆盖面与降级附注如实附尾。零发现整块不渲染
//（健康即安静；state 里仍带 ok:true 的完整报告供消费方核）。
// ---------------------------------------------------------------------------

const DOCTOR_SEV_ORDER: Record<string, number> = { error: 0, warn: 1, info: 2 }

export function DoctorBlock({ doctor, t }: {
  doctor: NonNullable<TakeoverState['doctor']>
  t: Translate
}): ReturnType<typeof createElement> {
  const [open, setOpen] = useState(false)
  const issues = Array.isArray(doctor.issues) ? doctor.issues : []
  const nErr = issues.filter((i) => i.severity === 'error').length
  const nWarn = issues.filter((i) => i.severity === 'warn').length
  const nInfo = issues.length - nErr - nWarn
  const sevLabel = (s: string): string => s === 'error' ? t('doctorSevError') : s === 'warn' ? t('doctorSevWarn') : t('doctorSevInfo')
  const sevClass = (s: string): string => s === 'error' ? 'bt-tag bt-tag-lowinfo' : s === 'warn' ? 'bt-tag bt-tag-group' : 'bt-tag bt-tag-group'
  const scanned = doctor.scanned
  const head = createElement('div', {
    className: `bt-history-head bt-pending${open ? ' bt-pending-open' : ''}`,
    role: 'button',
    tabIndex: 0,
    'aria-expanded': open,
    'aria-label': t('doctorIssueAria'),
    onClick: () => setOpen(!open),
    onKeyDown: (e: { key: string; preventDefault(): void }) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open) }
    },
  },
    createElement('span', { className: 'bt-pend-icon', 'aria-hidden': true }, '🩺'),
    createElement('span', { className: 'bt-pending-title' }, t('doctorTitle')),
    createElement('span', { className: 'bt-tag bt-tag-group', title: t('doctorBadgeTitle') }, String(issues.length)),
    createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
  )
  const body = !open
    ? null
    : createElement('div', { className: 'bt-history-body' },
        createElement('div', { className: 'bt-sub' }, t('doctorScanned', {
          p: scanned?.pendingCards ?? 0,
          a: scanned?.archivedCards ?? 0,
          ps: scanned?.pendingSidecars ?? 0,
          as: scanned?.archivedSidecars ?? 0,
        })),
        ...[...issues]
          .sort((a, b) => ((DOCTOR_SEV_ORDER[a.severity] ?? 9) - (DOCTOR_SEV_ORDER[b.severity] ?? 9)))
          .map((i, idx) => createElement('div', { key: `${i.kind}-${i.id}-${idx}`, className: 'bt-history-row-wrap' },
            createElement('div', { className: 'bt-history-row bt-pending' },
              createElement('span', { className: sevClass(i.severity), title: t('doctorBadgeTitle') }, sevLabel(i.severity)),
              createElement('span', { className: 'bt-pend-main' },
                createElement('span', { className: 'bt-pend-line1' },
                  createElement('span', { className: 'bt-pending-title', title: i.id }, `${i.kind} · ${i.id}`),
                ),
                createElement('span', { className: 'bt-pend-meta' },
                  createElement('span', { className: 'bt-history-stop' }, i.detail),
                ),
              ),
            ),
          )),
        Array.isArray(doctor.notes) && doctor.notes.length > 0
          ? createElement('div', { className: 'bt-sub' }, `${t('doctorNotes')}：${doctor.notes.join('；')}`)
          : null,
      )
  return createElement('div', { className: 'bt-history' }, head, body)
}

export function ProviderMatrix({ rows, busy, onToggle, t }: {
  rows: ProviderRow[]
  busy: string | null
  onToggle: (name: string, enabled: boolean) => void
  t: Translate
}): ReturnType<typeof createElement> {
  return createElement('div', { className: 'tk-mx' },
    ...rows.map((r) => {
      const label = PROVIDER_LABEL[r.name] ?? r.name
      // 假 0 哨兵浮出：supported 且 note 非空（布局迁移提示等）→ 行内黄色小字 +
      // title 悬浮 + aria-describedby，三处同源；unsupported 行仍走 stat 列的 unsupportedNote
      const showNote = r.supported && r.note !== ''
      const noteId = `bt-mnote-${r.name}`
      // 状态 pill（DESIGN.md §2 三色纪律，§4 文案闭集）：
      //   绿「支持」= 可用且发现了会话；
      //   黄「待确认」= 目录存在但 0 会话（假 0 哨兵：sessions===0 且 note 非空）或会话数探测失败（<0，低信息）；
      //   黄「不可用」= 本机不支持。
      // 灰行（idle）只给「本机未装/暂无会话」（0 会话且无哨兵）与不支持行——待确认行保持全亮，黄 pill 第一眼可辨
      const pending = r.supported && ((r.sessions === 0 && r.note !== '') || r.sessions < 0)
      const idle = !r.supported || (r.sessions === 0 && r.note === '')
      const pillClass = r.supported && !pending ? 'tk-pill tk-pill-ok' : 'tk-pill tk-pill-warn'
      const pillText = !r.supported ? t('pillNo') : pending ? t('pillPending') : t('pillOk')
      return createElement('div', {
        key: r.name,
        className: `tk-mxr${idle ? ' tk-mxr-idle' : ''}`,
        title: r.note !== '' ? r.note : undefined,
        // aria-description 不是有效 ARIA 属性（读屏不识别）——改 aria-describedby 指向可见 note 节点
        'aria-describedby': showNote ? noteId : undefined,
      },
        createElement('span', { className: 'tk-mname-col' },
          createElement('span', { className: 'tk-mname-wrap' },
            createElement(ProviderIcon, { name: r.name }),
            createElement('span', { className: 'tk-mname' }, label),
            createElement('span', { className: 'tk-mid' }, r.name),
          ),
          showNote ? createElement('span', { className: 'tk-mnote', id: noteId }, r.note) : null,
        ),
        createElement('span', { className: 'tk-mstat' },
          r.supported
            ? (r.sessions >= 0 ? t('sessionsCount', { n: r.sessions }) : t('sessionsProbeFail'))
            : (r.note !== '' ? t('unsupportedNote', { note: r.note }) : t('unsupported')),
          // 云端导出落盘标：exports/ 下有导出文件才出（读取器已并网的可见性；
          // exports 字段防御式消费——老 host 半缺席时按 0 处理，标不出）
          (r.exports ?? 0) > 0
            ? createElement('span', {
                className: 'tk-mexp',
                title: t('exportsBadgeTitle', { name: r.name, n: r.exports ?? 0 }),
              }, t('exportsBadge', { n: r.exports ?? 0 }))
            : null),
        createElement('span', { className: pillClass }, pillText),
        createElement('button', {
          className: `tk-switch${r.enabled ? ' tk-switch-on' : ''}`,
          type: 'button',
          role: 'switch',
          'aria-checked': r.enabled,
          'aria-label': t('toggleAria', { label, id: r.name }),
          disabled: busy !== null,
          title: r.enabled ? t('toggleDisable', { label }) : t('toggleEnable', { label }),
          onClick: () => { onToggle(r.name, !r.enabled) },
        }),
      )
    }),
  )
}

// ---------------------------------------------------------------------------
// 交接出去（outbound）+ 记忆快照：右栏新增两卡。与 ForeignBrowser 同层。
// ---------------------------------------------------------------------------

/** 接收方 chips：交接出去与记忆快照共用（any + 交接轴八家；gemini 与 jsonl 族四家在读取器轴、不在交接轴） */
export function TargetChips({ sel, lang, onSelect, ariaLabel }: {
  sel: string
  lang: Lang
  onSelect: (t: OutboundTarget) => void
  ariaLabel?: string
}): ReturnType<typeof createElement> {
  return createElement('div', { className: 'bt-chips', role: 'group', 'aria-label': ariaLabel, style: { marginTop: 8 } },
    ...OUTBOUND_TARGETS.map((tg) => createElement('button', {
      key: tg,
      className: `bt-chip${sel === tg ? ' bt-chip-on' : ''}`,
      'aria-pressed': sel === tg,
      type: 'button',
      onClick: () => onSelect(tg),
    },
      // 与左侧来源 pills 同款品牌图标——「交接给谁」不再是裸文字钮（any 用本插件品牌小标）
      tg === 'any'
        ? createElement('span', { className: 'bt-icon', style: { width: 13, height: 13, background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }, dangerouslySetInnerHTML: { __html: '<svg viewBox="0 0 64 64" width="100%" height="100%"><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19 L27 32 L15 45"/><path d="M29 19 L41 32 L29 45"/></g></svg>' } })
        : createElement(ProviderIcon, { name: tg, size: 13 }),
      createElement('span', { className: 'bt-chip-label' }, OUTBOUND_LABELS[tg][lang]),
    )),
  )
}

/** 对面取件指引：按选中目标给一条可复制命令（CLI 家给一键启动行，输入框家给同句） */
export function PickupGuide({ target, lang, t }: { target: OutboundTarget; lang: Lang; t: Translate }): ReturnType<typeof createElement> {
  const sample = pickupCommand(target, '<卡片编号>', lang)
  const lines = [
    createElement('div', { className: 'bt-sub', key: 'g0' }, t('pickupGuideIntro', { label: OUTBOUND_LABELS[target][lang] })),
    createElement('div', { className: 'bt-fsprev-line', key: 'g1' },
      createElement('span', { className: 'bt-fsprev-text', style: { fontFamily: 'monospace', fontSize: 11 } }, sample),
    ),
    createElement('div', { className: 'bt-sub', key: 'g2' }, t('pickupGuideDsh')),
  ]
  return createElement('div', { className: 'bt-fsprev', style: { marginTop: 8 } }, ...lines)
}

/** 交接出去卡：当前会话 → 共享收件箱 → 对面接手。
 * 一键把寄存指令 queue 进本会话（sessionId 由宿主座位注入）；
 * 老宿主拿不到 sessionId 时自动退回复制路径（粘进输入框效果相同）。 */
export function SendCard({ sessionId, t, lang, onNotice, bare }: {
  sessionId?: string
  t: Translate
  lang: Lang
  /** 操作回执统一横幅（0.27 功能13）：寄存成功绿 / 失败红 / 降级待确认黄，8s 自清 */
  onNotice: (msg: string, tone?: NoticeTone) => void
  /** bare=true：无卡片壳/无标题/无说明——嵌入分段动作卡的窗格用 */
  bare?: boolean
}): ReturnType<typeof createElement> {
  const [target, setTarget] = useState<OutboundTarget>('any')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | undefined>(undefined)

  const copyInstruction = (text: string, notice: string, tone: NoticeTone = 'warn'): void => {
    void copyText(text)
      .then(() => {
        setCopied(true)
        window.clearTimeout(copyTimer.current)
        copyTimer.current = window.setTimeout(() => setCopied(false), 2400)
        onNotice(notice, tone)
      })
      // 降级动作自身也失败=寄存彻底失败：统一横幅失败红（不吞错）
      .catch((e: unknown) => onNotice(errorMessage(e), 'err'))
  }

  const targetLabelText = OUTBOUND_LABELS[target][lang]
  const send = (): void => {
    if (busy) return
    const instruction = outboundCommand(lang, target === 'any' ? undefined : targetLabelText)
    if (sessionId === undefined || sessionId === '') {
      // 老宿主：座位没带 sessionId——复制指令，用户粘进输入框（语义一致）：降级待确认黄
      copyInstruction(instruction, t('sendCopiedNotice'), 'warn')
      return
    }
    setBusy(true)
    void post<{ ok: true } | { ok: false; error: string; code?: string; instruction?: string }>('/dsh-takeover/send', { sessionId, lang, target })
      .then((r) => {
        if (r.ok) {
          setSent(true)
          onNotice(t('sentNotice'), 'ok')
          return undefined
        }
        // 规范降级：服务端带回指令 → 复制路径（失败原因随横幅浮出，不吞错）：待确认黄
        if (typeof r.instruction === 'string' && r.instruction !== '') {
          copyInstruction(r.instruction, `${t('sendFallbackNotice')}：${r.error}`, 'warn')
          return undefined
        }
        throw codedError(r.code, r.error)
      })
      // 寄存失败走统一回执横幅（0.27 功能13）：失败红 + 失败码人话
      .catch((e: unknown) => onNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), 'err'))
      .finally(() => setBusy(false))
  }

  return createElement('div', { className: bare === true ? 'bt-bare' : 'bt-card' },
    bare === true ? null : createElement('div', { className: 'bt-head' },
      createElement('span', { className: 'bt-title-sec' }, t('sendTitle')),
    ),
    bare === true ? null : createElement('div', { className: 'bt-sub' }, sessionId !== undefined && sessionId !== '' ? t('sendHint') : t('sendHintCopy')),
    createElement('div', { className: 'bt-sub', style: { marginTop: 6, fontWeight: 600 } }, t('targetGroupLabel')),
    createElement(TargetChips, { sel: target, lang, onSelect: setTarget, ariaLabel: t('targetGroupLabel') }),
    createElement('div', { style: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 } },
      createElement('button', {
        className: 'bt-btn bt-btn-primary',
        type: 'button',
        disabled: busy,
        onClick: send,
        title: t('sendBtnTitle'),
      },
        copied ? t('copiedBtn') : busy ? t('sendBusy') : target === 'any' ? t('sendBtn') : t('sendBtnTo', { label: targetLabelText }),
      ),
    ),
    createElement('details', { className: 'bt-note', open: sent, style: { marginTop: 8 } },
      createElement('summary', null, t('pickupGuideTitle')),
      createElement('div', { className: 'bt-note-body' },
        createElement(PickupGuide, { target, lang, t }),
      ),
    ),
  )
}

/** 记忆快照卡：扫描本机各 agent 的记忆文件，勾选打包成一张交接卡进收件箱。
 * 会话能交接，记忆也能——取件方按卡「建议加载」吸收进自己的记忆文件。 */
export function MemoryCard({ t, lang, onError, onNotice, onPushed, defaultOpen, active, bare }: {
  t: Translate
  lang: Lang
  onError: (msg: string) => void
  onNotice: (msg: string) => void
  /** 出卡成功后回调（工作台 reload state，新卡即刻出现在收件箱） */
  onPushed: () => void
  /** 初始展开（默认收起；展开即扫描一次） */
  defaultOpen?: boolean
  /** 分段窗格激活（bare 模式下据此自动扫描） */
  active?: boolean
  /** bare=true：无折叠壳/标题/说明——嵌入分段动作卡窗格用 */
  bare?: boolean
}): ReturnType<typeof createElement> {
  const [open, setOpen] = useState(defaultOpen === true || bare === true)
  const [scanned, setScanned] = useState(false)
  const [rows, setRows] = useState<MemorySourceRow[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [target, setTarget] = useState<OutboundTarget>('any')
  const [busy, setBusy] = useState(false)

  const scan = (): void => {
    setScanned(true)
    setRows(null)
    void getJson<{ ok: true; sources: MemorySourceRow[] }>('/dsh-takeover/memory-scan')
      .then((b) => {
        setRows(b.sources)
        setPicked(new Set(b.sources.filter((r) => r.exists).map((r) => r.key)))
      })
      .catch((e: unknown) => onError(e instanceof Error ? e.message : String(e)))
  }

  // 展开即扫描（onToggle / defaultOpen / 分段窗格激活三条路都汇到这里；scanned 防重）
  useEffect(() => {
    if ((open || (bare === true && active === true)) && !scanned) scan()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scan 只闭包 setState，挂载期稳定
  }, [open, scanned])

  const toggle = (key: string): void => {
    setPicked((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const push = (): void => {
    if (busy || picked.size === 0) return
    setBusy(true)
    void post<{ ok: true; sources: number } | { ok: false; error: string }>('/dsh-takeover/memory-push', { keys: [...picked], target })
      .then((r) => {
        if (!r.ok) throw new Error(r.error)
        onNotice(t('memoryPushedNotice', { n: r.sources }))
        onPushed()
      })
      .catch((e: unknown) => onError(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false))
  }

  const kb = (n: number): string => (n >= 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${n} B`)
  const existing = rows?.filter((r) => r.exists) ?? []
  // 不存在的来源不渲染（对没装某家的用户就是噪音——「跟 hippo 有啥关系」），
  // 只报个数保持「扫过哪些」的透明度
  const missing = rows?.filter((r) => !r.exists).length ?? 0

  if (bare === true) {
    // bare（分段窗格）：无折叠壳——标题/说明由窗格外的分段器承担，内容直出
    return createElement('div', { className: 'bt-bare' },
      createElement('div', { className: 'bt-sub', style: { margin: '2px 0 8px' } },
        rows === null
          ? createElement('span', { className: 'bt-sub bt-fs-empty' }, scanned ? t('memoryScanning') : '')
          : null),
      rows === null
        ? null
        : existing.length === 0
          ? createElement('div', { className: 'bt-sub bt-fs-empty' }, t('memoryNone'))
          : [
              createElement('div', { key: 'rows', style: { display: 'grid', gap: 4, marginTop: 4 } },
                ...existing.map((r) => createElement('label', {
                  key: r.key,
                  style: {
                    display: 'flex', gap: 8, alignItems: 'center', fontSize: 12,
                    cursor: 'pointer',
                  },
                  title: r.preview !== '' ? r.preview : r.path,
                },
                  createElement('input', {
                    type: 'checkbox',
                    checked: picked.has(r.key),
                    onChange: () => { toggle(r.key) },
                  }),
                  createElement('span', { style: { flex: '0 0 auto', fontWeight: 600 } }, r.agent),
                  createElement('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', opacity: 0.75 } }, r.path),
                  createElement('span', { style: { flex: '0 0 auto', opacity: 0.6 } }, kb(r.bytes)),
                )),
              ),
              missing > 0 ? createElement('div', { key: 'missing', className: 'bt-sub', style: { marginTop: 4, opacity: 0.6 } }, t('memoryMissingNote', { n: missing })) : null,
              createElement(TargetChips, { key: 'targets', sel: target, lang, onSelect: setTarget, ariaLabel: t('targetGroupLabel') }),
              createElement('div', { key: 'act', style: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 } },
                createElement('button', {
                  className: 'bt-btn bt-btn-primary',
                  type: 'button',
                  disabled: busy || picked.size === 0,
                  onClick: push,
                  title: t('memoryPushBtnTitle'),
                }, busy ? t('memoryPushing') : t('memoryPushBtn', { n: picked.size })),
              ),
            ],
    )
  }
  return createElement('details', {
    className: 'bt-group',
    open,
    onToggle: (e: unknown) => {
      const now = (e as { target?: { open?: boolean } }).target?.open === true
      setOpen(now)
      if (now && !scanned) scan()
    },
  },
    createElement('summary', { className: 'bt-pending', style: { listStyle: 'none', cursor: 'pointer' } },
      createElement('span', {
        className: 'bt-logo',
        style: { width: 13, height: 13, display: 'inline-block', opacity: 0.9 },
        dangerouslySetInnerHTML: { __html: MEMORY_SVG },
      }),
      createElement('span', { className: 'bt-title-sec' }, `${t('memoryTitle')}`),
      createElement('span', { className: 'bt-spacer' }),
      createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
    ),
    createElement('div', { style: { padding: '8px 2px 2px' } },
      createElement('div', { className: 'bt-sub' }, t('memoryHint')),
      rows === null
        ? createElement('div', { className: 'bt-sub bt-fs-empty' }, scanned ? t('memoryScanning') : t('memoryExpandHint'))
        : existing.length === 0
          ? createElement('div', { className: 'bt-sub bt-fs-empty' }, t('memoryNone'))
          : [
              createElement('div', { key: 'rows', style: { display: 'grid', gap: 4, marginTop: 8 } },
                ...existing.map((r) => createElement('label', {
                  key: r.key,
                  style: {
                    display: 'flex', gap: 8, alignItems: 'center', fontSize: 12,
                    cursor: 'pointer',
                  },
                  title: r.preview !== '' ? r.preview : r.path,
                },
                  createElement('input', {
                    type: 'checkbox',
                    checked: picked.has(r.key),
                    onChange: () => { toggle(r.key) },
                  }),
                  createElement('span', { style: { flex: '0 0 auto', fontWeight: 600 } }, r.agent),
                  createElement('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', opacity: 0.75 } }, r.path),
                  createElement('span', { style: { flex: '0 0 auto', opacity: 0.6 } }, kb(r.bytes)),
                )),
              ),
              missing > 0 ? createElement('div', { key: 'missing', className: 'bt-sub', style: { marginTop: 4, opacity: 0.6 } }, t('memoryMissingNote', { n: missing })) : null,
              createElement(TargetChips, { key: 'targets', sel: target, lang, onSelect: setTarget, ariaLabel: t('targetGroupLabel') }),
              createElement('div', { key: 'act', style: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 } },
                createElement('button', {
                  className: 'bt-btn bt-btn-primary',
                  type: 'button',
                  disabled: busy || picked.size === 0,
                  onClick: push,
                  title: t('memoryPushBtnTitle'),
                }, busy ? t('memoryPushing') : t('memoryPushBtn', { n: picked.size })),
              ),
            ],
    ),
  )
}


/** 新手帮助 / FAQ：问答列表本体（显隐由挂载方的按钮控制——工作台在浮层标题栏，
 * 设置卡在头卡按钮；不再各占一整行） */
export function HelpCard({ t }: { t: Translate }): ReturnType<typeof createElement> {
  // qa1-8 是常规问答；qa9 是卡面标记术语的二级解释（0.27 功能12：概念渐进披露——
  // 四态/三态裁决/tombstone/T8 不上首屏，只在指南/帮助这类二级面展开）
  const entries = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ({
    q: t(`qa${i}q`),
    a: t(`qa${i}a`),
  }))
  return createElement('div', { className: 'bt-card', 'data-help-card': '1' },
    createElement('div', { className: 'bt-head' },
      createElement('span', {
        className: 'bt-logo',
        style: { width: 13, height: 13, display: 'inline-block', opacity: 0.9 },
        dangerouslySetInnerHTML: { __html: HELP_SVG },
      }),
      createElement('span', { className: 'bt-title-sec' }, t('helpTitle')),
    ),
    // 三步上手（复用引导条文案——引导条消失后的唯一常驻指南）
    createElement('div', { style: { display: 'grid', gap: 4, fontSize: 12, marginBottom: 10 } },
      createElement('span', { style: { fontWeight: 600 } }, t('popoverSubtitle')),
      createElement('span', { style: { opacity: .85 } }, `① ${t('onboard1')}`),
      createElement('span', { style: { opacity: .85 } }, `② ${t('onboard2')}`),
      createElement('span', { style: { opacity: .85 } }, `③ ${t('onboard3')}`),
    ),
    createElement('div', { style: { display: 'grid', gap: 8 } },
      ...entries.map((e, i) => createElement('div', { key: i, style: { marginBottom: 8 } },
        createElement('div', { style: { fontWeight: 600, marginBottom: 2 } }, e.q),
        createElement('div', { style: { opacity: 0.85 } }, e.a),
      )),
    ),
    // 键盘速查表（0.27 功能10）：G 和弦/J/K/Enter 与既有键位的唯一常驻清单（? 速查）；
    // 键位与 handler 的对应在 keyboard-grammar.spec 逐条钉住
    createElement('div', { 'data-kbd-sheet': '1', style: { marginTop: 10, paddingTop: 8, borderTop: '1px dashed var(--bt-line)' } },
      createElement('div', { style: { fontWeight: 600, marginBottom: 4 } }, t('kbdTitle')),
      ...([
        ['G I · G B · G H · G M · G ?', t('kbdRowViews')],
        ['J / K', t('kbdRowCursor')],
        ['Enter', t('kbdRowTake')],
        ['/', t('kbdRowFilter')],
        ['Ctrl / ⌘ + K', t('kbdRowPalette')],
        ['↑ / ↓', t('kbdRowRail')],
        ['Esc', t('kbdRowEsc')],
      ] as Array<[string, string]>).map(([k, d], i) => createElement('div', { key: i, style: { display: 'flex', gap: 8, marginBottom: 2 } },
        createElement('span', { style: { flex: 'none', minWidth: 168, fontFamily: 'ui-monospace, monospace', fontSize: 11, opacity: 0.9 } }, k),
        createElement('span', { style: { opacity: 0.85 } }, d),
      )),
    ),
  )
}

// ---------------------------------------------------------------------------
// 外部会话浏览器：浏览 + 一键投递。面板不产卡——蒸馏都在会话里由
// 模型完成（卡片质量跟着模型能力走，这正是「跟着模型升级」的接法）；
// 一键投递只是把与手动复制同源的指令送进新会话，失败退回复制。
// 列表走轻量发现层（默认不自动扫全家族，点哪家读哪家）；预览按需单会话拉结构化摘要。
// ---------------------------------------------------------------------------

interface PreviewEntry {
  loading: boolean
  data: SessionPreviewBody | null
  error: string | null
}

/** 预检判定卡的客户端窄化视图（GET /dsh-takeover/preflight 的 card 字段；state 经 fetch
 * 而来，外来坏数据防御式收窄——verdict 不在闭集内按「无卡」fail-open 处理） */
interface PreflightCardView {
  verdict: 'ready' | 'wounded' | 'decline'
  wounds?: unknown
  checks?: unknown
  basis?: unknown
}

/** 列表响应的运行证据字段（0.26 第三波接线 server 附带 runningIds；老 host 缺省 undefined） */
type BrowserListBody = SessionListBody & { runningIds?: unknown }

export function ForeignBrowser({ state, t, lang, onError, onNotice, navigate, bare, active, registerTakeoverCommand }: {
  state: TakeoverState | null
  t: Translate
  lang: Lang
  /** 浏览/复制等非操作面异常（列表拉取失败等）——不占操作回执横幅口径 */
  onError: (msg: string) => void
  /** 操作回执统一横幅（0.27 功能13）：接管成功绿 / 失败红 / 降级待确认黄，8s 自清 */
  onNotice: (msg: string, tone?: NoticeTone) => void
  /** 投递成功后切换到新会话（宿主 uiWorkspace.openSession；缺席回 false 走树内提示） */
  navigate: (sessionId: string) => boolean
  /** bare=true：无卡片壳/标题/说明——嵌入分段动作卡窗格用（内容自动前置） */
  bare?: boolean
  /** active=true：窗格激活（分段器选中）——bare 模式下据此自动载入首店 */
  active?: boolean
  /** 命令面板接管命令注册（0.27 功能9）：列表有可见行时上注册「行钮同一 runTakeover 闭包」，
   * 无行/投递中注销 null——面板动作与行按钮共用同一 handler，绝不另写一份接管逻辑 */
  registerTakeoverCommand?: (fn: (() => void) | null) => void
}): ReturnType<typeof createElement> {
  const providers = state?.providers ?? []
  // 选中家：bare 模式自动前置会话最多的可用家（内容默认可见——「点谁读谁」的
  // 成本纪律保持：一次只扫一家）；非 bare 保持点选语义
  const [sel, setSel] = useState<string | null>(null)
  const [lists, setLists] = useState<Record<string, SessionListBody>>({})
  // 按家记加载态（单字符串设计会在 A 加载中点 B 时把 B 永久卡在「加载中…」）
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [query, setQuery] = useState('')
  // 项目（cwd）facet 选中键；子代理组展开态
  const [cwdSel, setCwdSel] = useState<string | null>(null)
  const [subOpen, setSubOpen] = useState(false)
  // 一键接管投递态（busyKey 防双击；delivered 成功回执）
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [deliveredKey, setDeliveredKey] = useState<string | null>(null)
  // 「运行中」筛选（0.26 第三波接线，需求缺口 hkkz9522#61「2 千会话里找运行中的」+
  // context#266 Running-only filter）：只看有运行证据的会话。数据源 = /dsh-takeover/sessions
  // 响应附带的 runningIds（宿主 sessions 存活面 × relay 溯源的正向证据）；字段缺席（旧宿主）
  // → chip 停用态如实「状态不可知」，绝不编
  const [runOnly, setRunOnly] = useState(false)
  // 接管预检（0.26 第三波接线）：wounded 判定的待确认门（decline 直接拦停不成门）
  const [pendingGate, setPendingGate] = useState<{ key: string; mode: 'take' | 'take_deposit'; id: string; card: PreflightCardView } | null>(null)
  const [gateBusy, setGateBusy] = useState(false)
  // 预览：单行展开（openId），按会话 id 缓存
  const [openId, setOpenId] = useState<string | null>(null)
  const [previews, setPreviews] = useState<Record<string, PreviewEntry>>({})
  // 复制回执：按钮文案短暂切换（不引入 toast 组件）
  const [copied, setCopied] = useState<string | null>(null)
  const copyTimer = useRef<number | undefined>(undefined)

  const load = (provider: string): void => {
    setLoading((prev) => ({ ...prev, [provider]: true }))
    void getJson<SessionListBody | { ok: false; error: string }>(`/dsh-takeover/sessions?provider=${encodeURIComponent(provider)}`)
      .then((b) => {
        if (b.ok !== true) throw new Error(b.error)
        setLists((prev) => ({ ...prev, [provider]: b }))
      })
      .catch((e: unknown) => onError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading((cur) => {
        if (cur[provider] !== true) return cur
        const next = { ...cur }
        delete next[provider]
        return next
      }))
  }

  // bare+active：自动前置会话最多的可用家（内容默认可见——空态从此不存在；
  // 换家仍走 chip 过滤，一次只扫一家的成本纪律保持）
  useEffect(() => {
    if (bare !== true || active !== true || sel !== null) return
    const best = [...providers].filter((p) => p.supported && p.enabled && p.sessions > 0)
      .sort((a, b) => b.sessions - a.sessions)[0]
    if (best !== undefined) {
      setSel(best.name)
      load(best.name)
    }
  }, [bare, active, providers, sel])

  const loadPreview = (provider: string, id: string): void => {
    setPreviews((prev) => ({ ...prev, [id]: { loading: true, data: prev[id]?.data ?? null, error: null } }))
    void getJson<SessionPreviewBody | { ok: false; error: string }>(
      `/dsh-takeover/session-preview?provider=${encodeURIComponent(provider)}&reference=${encodeURIComponent(id)}`,
    )
      .then((b) => {
        if (b.ok !== true) throw new Error(b.error)
        setPreviews((prev) => ({ ...prev, [id]: { loading: false, data: b, error: null } }))
      })
      .catch((e: unknown) => {
        setPreviews((prev) => ({ ...prev, [id]: { loading: false, data: null, error: e instanceof Error ? e.message : String(e) } }))
      })
  }

  const copy = (key: string, text: string): void => {
    void copyText(text)
      .then(() => {
        setCopied(key)
        window.clearTimeout(copyTimer.current)
        copyTimer.current = window.setTimeout(() => setCopied(null), 1600)
      })
      .catch((e: unknown) => onError(e instanceof Error ? e.message : String(e)))
  }

  const now = Date.now()
  const list = sel !== null ? lists[sel] : undefined
  const provider = sel ?? ''
  const clip = (s: string, n = 260): string => (s.length > n ? `${s.slice(0, n)}…` : s)

  // ---- 接管预检（0.26 第三波接线）：前置闸三态。预检模块契约 fail-open（预检绝不拦
  // 真实接管）：端点缺席/异常按无卡处理照常放行，但经通知横幅如实说明（不静默假装查过）；
  // decline 拦停（basis 呈给用户）；wounded 浮伤待确认；ready 放行且 checks 含 unknown
  // 时 basis 附注经通知浮出（死活未知不吞）。
  const gateWounds = (card: PreflightCardView): Array<{ kind: string; item: string; detail: string }> => {
    const ws = Array.isArray(card.wounds) ? card.wounds : []
    return ws.map((w) => {
      const o = w !== null && typeof w === 'object' ? (w as Record<string, unknown>) : {}
      return {
        kind: typeof o['kind'] === 'string' ? o['kind'] : '',
        item: typeof o['item'] === 'string' ? o['item'] : '',
        detail: typeof o['detail'] === 'string' ? o['detail'] : '',
      }
    }).filter((w) => w.item !== '' || w.detail !== '')
  }
  const gateBasis = (card: PreflightCardView): string => (typeof card.basis === 'string' ? card.basis : '')
  const preflightOf = async (providerName: string, id: string): Promise<PreflightCardView | null> => {
    try {
      const b = await getJson<{ ok: true; card?: unknown } | { ok: false; error: string }>(
        `/dsh-takeover/preflight?provider=${encodeURIComponent(providerName)}&reference=${encodeURIComponent(id)}`,
      )
      if (b.ok !== true) return null
      const card = b.card !== null && typeof b.card === 'object' ? (b.card as PreflightCardView) : null
      if (card === null) return null
      return card.verdict === 'ready' || card.verdict === 'wounded' || card.verdict === 'decline' ? card : null
    } catch {
      return null // 老宿主无端点 / 网络异常：fail-open，调用方如实说明
    }
  }

  /** 一键接管：先 GET preflight 出判定卡（decline 拦停 / wounded 待确认 / ready 放行），
   * 再 POST 宿主投递（建新会话+queue 指令）；失败（含宿主缺控制器）
   * 自动退回复制路径——按钮与手动粘贴的载荷同源（takeoverCommand/depositCommand），
   * 降级永不改变语义，只多一步粘贴；失败原因随信息横幅浮出（不吞错）。 */
  const runTakeover = async (key: string, mode: 'take' | 'take_deposit', id: string, confirmed = false): Promise<void> => {
    if (busyKey !== null) return
    const fallback = mode === 'take_deposit' ? depositCommand(provider, id, lang) : takeoverCommand(provider, id)
    setBusyKey(key)
    if (confirmed !== true) {
      setGateBusy(true)
      const card = await preflightOf(provider, id)
      setGateBusy(false)
      if (card !== null) {
        if (card.verdict === 'decline') {
          setBusyKey(null)
          // 拦停即本次接管的回执（0.27 功能13）：统一横幅失败红，理由随行
          onNotice(t('preflightDeclineBanner', { basis: gateBasis(card) }), 'err')
          return
        }
        if (card.verdict === 'wounded') {
          setBusyKey(null)
          setPendingGate({ key, mode, id, card })
          return
        }
        // ready：checks 含 unknown（死活未知/未核验）时 basis 附注浮出，不吞——
        // fail-open 附注按待确认黄出（放行了但要用户心里有数）
        const checks = Array.isArray(card.checks) ? card.checks : []
        if (checks.some((c) => c !== null && typeof c === 'object' && (c as Record<string, unknown>)['state'] === 'unknown')) {
          onNotice(t('preflightReadyNote', { basis: gateBasis(card) }), 'warn')
        }
      } else {
        // 预检端点不可达（fail-open 放行）：如实说明，待确认黄——不静默假装查过
        onNotice(t('preflightFailNote', { error: '预检端点不可达' }), 'warn')
      }
    } else {
      setPendingGate(null)
    }
    void post<{ ok: true; sessionId: string; title: string } | { ok: false; error: string; code?: string }>(
      '/dsh-takeover/takeover',
      { mode, provider, reference: id, lang },
    )
      .then((r) => {
        if (!r.ok) throw codedError(r.code, r.error)
        setDeliveredKey(key)
        const switched = navigate(r.sessionId)
        onNotice(t(switched ? 'deliveredNoticeNav' : 'deliveredNotice', { title: r.title }), 'ok')
        return undefined
      })
      .catch((e: unknown) => {
        // 降级回执同样消费失败码人话（0.27 功能13）：code 在场给人话+括注，缺席原文随行
        const reason = failBannerText(failCodeOf(e), errorMessage(e), lang)
        copyText(fallback)
          .then(() => {
            setCopied(key)
            window.clearTimeout(copyTimer.current)
            copyTimer.current = window.setTimeout(() => setCopied(null), 2400)
            // 降级成功（指令已复制，待用户粘贴）：有产出但要接手——待确认黄
            onNotice(t('fallbackNotice', { reason }), 'warn')
          })
          // 连复制都失败=本次接管彻底失败：投递失败原因（含失败码人话）+ 复制失败随行，
          // 统一横幅失败红，两头都不吞
          .catch((ce: unknown) => onNotice(`${failBannerText(failCodeOf(e), reason, lang)}；${t('fallbackCopyFail')}：${errorMessage(ce)}`, 'err'))
      })
      .finally(() => setBusyKey(null))
  }

  const line = (label: string, text: string, key?: string): ReturnType<typeof createElement> =>
    createElement('div', { className: 'bt-fsprev-line', key },
      label !== '' ? createElement('span', { className: 'bt-fsprev-label' }, label) : null,
      createElement('span', { className: 'bt-fsprev-text' }, text),
    )

  const previewNode = (id: string): ReturnType<typeof createElement> | null => {
    const pv = previews[id]
    if (pv === undefined || pv.loading) return createElement('div', { className: 'bt-fsprev' }, t('loading'))
    if (pv.error !== null) {
      return createElement('div', { className: 'bt-fsprev bt-fsprev-warn' }, `${t('previewLoadFail')}：${pv.error}`)
    }
    const d = pv.data
    if (d === null) return null
    const warns = d.skeleton.warnings.split('\n').map((s) => s.trim()).filter((s) => s !== '').slice(0, 3)
    return createElement('div', { className: 'bt-fsprev' },
      createElement('div', { className: 'bt-fsprev-line' },
        createElement('span', { className: 'bt-fsprev-label' },
          t('previewTurns', { n: d.summary.turnCount, u: d.summary.userTurns })),
        d.note !== undefined ? createElement('span', { className: 'bt-fsprev-warn' }, d.note) : null,
      ),
      d.summary.firstUserMessage !== '' ? line(t('previewFirst'), clip(d.summary.firstUserMessage), 'pv-first') : null,
      ...d.summary.tailProgress.slice(0, 2).map((s, i) => line(i === 0 ? t('previewTail') : '', clip(s, 200), `pv-tail-${i}`)),
      line(t('previewStop'), clip(d.skeleton.stopped), 'pv-stop'),
      ...warns.map((w, i) => createElement('div', { className: 'bt-fsprev-line bt-fsprev-warn', key: `pv-warn-${i}` }, `⚠ ${clip(w, 200)}`)),
    )
  }

  const toggleRow = (r: SessionRow, open: boolean): void => {
    setOpenId(open ? null : r.id)
    if (!open && previews[r.id] === undefined && sel !== null) loadPreview(sel, r.id)
  }

  /** fsess 标题清洗：剥系统前缀（<local-command-*>）与应答模板行（"Reply only with…"），
   * 取第一条用户可读行；全空回退 id（0.4.3——审查实测 12 条标题一半是系统噪声） */
  const fsessDisplayTitle = (raw: string, idShown: string): string => {
    const trimmed = raw.trim()
    if (trimmed === '') return idShown
    const cleaned = trimmed
      .replace(/<local-command-[a-z-]+>[\s\S]*?<\/local-command-[a-z-]+>/gi, '')
      .replace(/<local-command-[a-z-]+>/gi, '')
      .replace(/^Reply only with[^\n]*\n?/i, '')
      .trim()
    return cleaned !== '' ? (cleaned.split('\n')[0] ?? idShown).slice(0, 200) : idShown
  }

  const rowNode = (r: SessionRow): ReturnType<typeof createElement> => {
    const open = openId === r.id
    const idShown = shortId(r)
    const idKey = `id:${r.id}`
    const rowCol = projectColor(r.cwd)
    return createElement('div', {
      key: r.id,
      className: 'bt-fsess',
      // 项目色左缘条：整个列表按项目着色——滚动里扫一眼就知道哪片是哪个项目
      style: { borderLeft: `3px solid ${rowCol.hex}` },
    },
      createElement('div', { className: 'bt-fsess-line1' },
        createElement('span', {
          className: 'bt-fsess-title',
          role: 'button',
          tabIndex: 0,
          'aria-expanded': open,
          title: fsessDisplayTitle(r.title, r.id),
          onClick: () => toggleRow(r, open),
          onKeyDown: (e: { key: string; preventDefault(): void }) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleRow(r, open) }
          },
        }, fsessDisplayTitle(r.title, idShown)),
        // 运行证据徽标（0.26 第三波接线）：正向证据才出标——口径（接管会话存活）进悬浮，
        // 原生侧不可知不断言
        runningSet.has(r.id)
          ? createElement('span', { className: 'bt-tag bt-tag-group', title: t('runBadgeTitle') }, t('runChip'))
          : null,
        createElement('span', { className: 'bt-fsess-time' }, relTime(r.updatedAt, now, lang)),
      ),
      createElement('div', { className: 'bt-fsess-line2' },
        (() => {
          const col = projectColor(r.cwd)
          const label = r.cwd === '' ? '—' : (r.cwd.split(/[\\/]/).filter(Boolean).pop() ?? r.cwd)
          return createElement('span', {
            className: 'bt-fsess-src',
            title: r.cwd !== '' ? r.cwd : undefined,
            style: r.cwd === '' ? undefined : { color: col.hex },
          }, createElement(FolderIcon, { color: col.hex }), label)
        })(),
        createElement('span', {
          className: 'bt-fsess-id',
          role: 'button',
          tabIndex: 0,
          title: t('copyIdTitle'),
          onClick: () => copy(idKey, r.id),
          onKeyDown: (e: { key: string; preventDefault(): void }) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(idKey, r.id) }
          },
        }, copied === idKey ? t('copiedBtn') : idShown),
        createElement('span', { className: 'bt-fsess-act' },
          createElement('button', {
            className: 'bt-btn bt-btn-xs bt-btn-primary',
            type: 'button',
            disabled: busyKey !== null,
            title: t('takeoverTitle'),
            onClick: () => { void runTakeover(`take:${r.id}`, 'take', r.id) },
          },
            deliveredKey === `take:${r.id}` ? t('deliveredBtn')
            : busyKey === `take:${r.id}` ? (gateBusy ? t('preflightBusy') : t('deliveringBtn'))
            : copied === `take:${r.id}` ? t('fallbackCopyBtn')
            : t('takeoverBtn')),
          createElement('button', {
            className: 'bt-btn bt-btn-xs',
            type: 'button',
            disabled: busyKey !== null,
            title: t('depositTitle'),
            onClick: () => { void runTakeover(`dep:${r.id}`, 'take_deposit', r.id) },
          },
            deliveredKey === `dep:${r.id}` ? t('deliveredBtn')
            : busyKey === `dep:${r.id}` ? (gateBusy ? t('preflightBusy') : t('deliveringBtn'))
            : copied === `dep:${r.id}` ? t('fallbackCopyBtn')
            : t('depositBtn')),
        ),
      ),
      open ? previewNode(r.id) : null,
    )
  }

  const matched = list !== undefined ? filterSessions(list.sessions, query) : []
  // 运行证据集（0.26 第三波接线）：runningIds 在场 = 服务端可判定（含诚实空集）；
  // 缺席 = 旧宿主/服务缺席 → 状态不可知，chip 停用、筛选失效（绝不编）
  const runningRaw = list !== undefined ? (list as BrowserListBody).runningIds : undefined
  const runningIds: string[] | null = Array.isArray(runningRaw)
    ? runningRaw.filter((x): x is string => typeof x === 'string')
    : null
  const runningSet = new Set(runningIds ?? [])
  // facet 计数随查询走（不含自身 cwd 选择，保持各 facet 计数可点）
  const facets = list !== undefined ? cwdFacets(matched) : []
  // 选中的 facet 因查询变化/换家消失时自动失效——不留下隐形过滤器
  const cwdEffective = facets.some((f) => f.cwd === cwdSel) ? cwdSel : null
  const runKeep = (r: SessionRow): boolean => runOnly !== true || runningSet.has(r.id)
  const visible = filterByCwd(matched, cwdEffective).filter((r) => !isSubagentSession(r)).filter(runKeep)
  // 子代理/工作流会话收进次级折叠组（agent-sessions #49、cc-sessions #3 两家用户各自请求）
  const subRows = filterByCwd(matched, cwdEffective).filter(isSubagentSession).filter(runKeep)
  // 命令面板接管命令注册（0.27 功能9）：上注册的就是行钮 onClick 里的同一 runTakeover 闭包
  //（首个可见行）；无可见行/投递中注销——面板不另写接管逻辑，也就不存在两份行为。
  // 依赖只随首行 id 与投递态变化，注册函数经 useCallback 稳定不回环
  const firstRow = visible[0]
  const firstRowId = firstRow !== undefined ? firstRow.id : ''
  useEffect(() => {
    const reg = registerTakeoverCommand
    if (reg === undefined) return
    reg(firstRowId !== '' && busyKey === null
      ? (): void => { void runTakeover(`take:${firstRowId}`, 'take', firstRowId) }
      : null)
    return () => { reg(null) }
  }, [firstRowId, busyKey, registerTakeoverCommand])

  // 次级折叠组（与收件箱低信息组同款交互：组头开合，默认收起）
  const subGroupNode = subRows.length > 0
    ? createElement('div', { className: 'bt-group', key: 'fs-sub' },
        createElement('div', {
          className: `bt-pending${subOpen ? ' bt-pending-open' : ''}`,
          role: 'button',
          tabIndex: 0,
          'aria-expanded': subOpen,
          'aria-label': t('subagentGroup', { n: subRows.length }),
          onClick: () => setSubOpen(!subOpen),
          onKeyDown: (e: { key: string; preventDefault(): void }) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSubOpen(!subOpen) }
          },
        },
          createElement('span', { className: 'bt-tag bt-tag-lowinfo' }, t('subagentBadge')),
          createElement('span', { className: 'bt-pending-title' }, t('subagentGroup', { n: subRows.length })),
          createElement('span', { className: 'bt-pending-chev', 'aria-hidden': true }, '▸'),
        ),
        subOpen ? subRows.map(rowNode) : null,
      )
    : null

  return createElement('div', { className: bare === true ? 'bt-bare' : 'bt-card' },
    bare === true ? null : createElement('div', { className: 'bt-head' },
      createElement('span', { className: 'bt-title-sec' }, t('browserTitle')),
    ),
    bare === true ? null : createElement('div', { className: 'bt-sub' }, t('browserHint')),
    bare === true ? null : createElement('div', { className: 'bt-sub', style: { marginTop: 8, fontWeight: 600 } }, t('browserGroupLabel')),
    createElement('div', { className: 'bt-chips', role: 'group', 'aria-label': t('browserChipAria'), style: { marginTop: 8 } },
      ...providers.map((p) => {
        const usable = p.supported && p.enabled
        return createElement('button', {
          key: p.name,
          className: `bt-chip${sel === p.name ? ' bt-chip-on' : ''}${usable ? '' : ' bt-chip-off'}`,
          disabled: !usable,
          'aria-pressed': sel === p.name,
          type: 'button',
          title: !usable
            ? t('browserDisabledTitle', { label: PROVIDER_LABEL[p.name] ?? p.name })
            : (p.supported && p.note !== '' ? p.note : undefined),
          onClick: () => {
            setSel(p.name)
            setOpenId(null)
            setCwdSel(null) // 换家必清项目 facet——旧家的 cwd 对新家是隐形过滤器
            setPendingGate(null) // 换家必清预检待确认门——旧家的伤列表对新家无意义
            if (lists[p.name] === undefined && loading[p.name] !== true) load(p.name)
          },
        },
          createElement(ProviderIcon, { name: p.name, size: 13 }),
          createElement('span', { className: 'bt-chip-label' }, PROVIDER_LABEL[p.name] ?? p.name),
          createElement('span', { className: 'bt-chip-count' }, p.sessions >= 0 ? String(p.sessions) : '…'),
        )
      }),
    ),
    sel === null || list === undefined
      ? createElement('div', { className: 'bt-sub bt-fs-empty' }, sel === null ? t('browserPick') : t('loading'))
      : [
          createElement('div', { className: 'bt-inbox-toolbar', key: 'fs-bar' },
            createElement('input', {
              className: 'bt-filter',
              type: 'search',
              value: query,
              placeholder: t('filterSessionsPlaceholder'),
              'aria-label': t('filterSessionsAria'),
              title: t('filterSessionsAria'),
              onChange: (e: { target: { value: string } }) => { setQuery(e.target.value) },
            }),
            createElement('button', {
              className: 'bt-btn',
              type: 'button',
              disabled: loading[provider] === true,
              onClick: () => { setOpenId(null); load(provider) },
            }, loading[provider] === true ? t('loading') : t('refresh')),
            // 「运行中」筛选 chip（0.26 第三波接线）：runningIds 缺席（旧宿主）= 状态不可知
            // → 停用态如实标注；在场（含空集）→ 可筛，计数 = 当前列表内的有证据行数
            createElement('button', {
              className: `bt-chip${runOnly ? ' bt-chip-on' : ''}`,
              type: 'button',
              disabled: runningIds === null,
              'aria-pressed': runOnly,
              title: runningIds === null ? t('runChipUnknownTitle') : t('runChipTitle'),
              onClick: () => setRunOnly((v) => !v),
            },
              createElement('span', { className: 'bt-chip-label' }, t('runChip')),
              createElement('span', { className: 'bt-chip-count' },
                String(runningIds !== null ? list.sessions.filter((r) => runningSet.has(r.id)).length : 0)),
            ),
          ),
          // 接管预检「带伤接管」待确认门（0.26 第三波接线）：wounds 逐条可读 +
          // 「仍要接管」（confirmed=true 跳过预检直投）与「取消」两个出路；decline 不成门直接拦停
          // 待确认门走三色闭集的黄（0.27-13）；真机轮发现误用 info（中性注记类）当场归位
          pendingGate !== null
            ? (() => {
                const wounds = gateWounds(pendingGate.card)
                // 按 kind 分组：integrity（致命，红点）优先，scene / reader（黄点）随后——
                // 分组标题 + 严重度色点取代此前一长串平铺的 [scene] 文本，扫一眼就知轻重
                const groupOrder = ['integrity', 'scene', 'reader'] as const
                const groupLabels: Record<string, string> = lang === 'en'
                  ? { integrity: 'Log integrity', scene: 'File scene', reader: 'Reader fidelity' }
                  : { integrity: '日志完整性', scene: '文件现场', reader: '读取器降级' }
                const groups = groupOrder
                  .map((kind) => ({ kind, items: wounds.filter((w) => w.kind === kind) }))
                  .filter((g) => g.items.length > 0)
                return createElement('div', { className: 'bt-banner-warn bt-preflight-gate', key: 'pf-gate', style: { display: 'grid', gap: 4 } },
                  createElement('span', { className: 'bt-preflight-title' }, t('preflightWoundedBanner', { n: wounds.length })),
                  gateBasis(pendingGate.card) !== '' ? createElement('span', { className: 'bt-preflight-basis' }, gateBasis(pendingGate.card)) : null,
                  ...groups.map((g) => createElement('div', { key: g.kind, className: 'bt-preflight-group', role: 'group' },
                    createElement('div', { className: 'bt-preflight-group-h' }, `${groupLabels[g.kind]} · ${g.items.length}`),
                    ...g.items.map((w, i) => createElement('div', {
                      key: `${g.kind}-${i}`,
                      className: 'bt-preflight-line',
                      role: 'listitem',
                    },
                      createElement('span', { className: `bt-preflight-dot${g.kind === 'integrity' ? ' bt-preflight-dot-sev' : ''}` }),
                      createElement('span', null,
                        `[${w.kind}] `,
                        w.item !== '' ? w.item : w.detail,
                        w.item !== '' && w.detail !== '' ? ` — ${w.detail}` : null,
                      ),
                    )),
                  )),
                  createElement('div', { style: { display: 'flex', gap: 8, marginTop: 6 } },
                    createElement('button', {
                      className: 'bt-btn bt-btn-xs bt-btn-primary',
                      type: 'button',
                      disabled: busyKey !== null,
                      onClick: () => { const g = pendingGate; setPendingGate(null); void runTakeover(g.key, g.mode, g.id, true) },
                    }, t('preflightProceedBtn')),
                    createElement('button', {
                      className: 'bt-btn bt-btn-xs',
                      type: 'button',
                      onClick: () => setPendingGate(null),
                    }, t('envCancel')),
                  ),
                )
              })()
            : null,
          createElement('div', { className: 'bt-sub bt-fs-count', key: 'fs-count' },
            list.total === 0
              ? t('browserEmpty')
              : t('browserTotal', { m: list.total, n: list.sessions.length }),
            list.note !== undefined ? ` · ${t('browserNote', { note: list.note })}` : '',
          ),
          list.total > 0 && facets.length > 1
            ? createElement('div', { className: 'bt-chips', key: 'fs-cwd', role: 'group', 'aria-label': t('facetCwdAria'), style: { marginTop: 6 } },
                ...facets.map((f) => {
                  const col = projectColor(f.cwd)
                  const on = cwdEffective === f.cwd
                  return createElement('button', {
                    key: f.cwd === '' ? '(empty)' : f.cwd,
                    className: `bt-chip${on ? ' bt-chip-on' : ''}`,
                    style: on ? { borderColor: `rgba(${col.rgb},.55)`, background: `rgba(${col.rgb},.14)`, color: col.hex } : undefined,
                    'aria-pressed': on,
                    type: 'button',
                    title: f.cwd === '' ? undefined : f.cwd,
                    onClick: () => setCwdSel(on ? null : f.cwd),
                  },
                    createElement(FolderIcon, { color: col.hex }),
                    createElement('span', { className: 'bt-chip-label' }, f.label),
                    createElement('span', { className: 'bt-chip-count' }, String(f.count)),
                  )
                }),
              )
            : null,
          list.total > 0 && matched.length === 0
            ? createElement('div', { className: 'bt-banner bt-banner-info', key: 'fs-nomatch' }, t('browserFilterEmpty'))
            : runOnly && visible.length === 0 && subRows.length === 0
              ? createElement('div', { className: 'bt-banner bt-banner-info', key: 'fs-runempty' }, t('runEmpty'))
              : createElement('div', { key: 'fs-rows' }, visible.map(rowNode), subGroupNode),
        ],
  )
}

// ---------------------------------------------------------------------------
// 命令速览：设置卡「命令速览」页签的网格体（mono 键 + 说明文案，DESIGN.md §3/§4）。
// provider 名单来自 providers.ts 注册表（纯数据叶，不把 host 半的 cordis/dsh-tools
// 拖进客户端包；旧版本地手抄 RESUME_PROVIDERS 靠注释口头约定与 foreign.ts 一致，
// 现由注册表统一派生）。
// ---------------------------------------------------------------------------

export function CommandsGrid({ state, t }: { state: TakeoverState | null; t: Translate }): ReturnType<typeof createElement> {
  const disabled = new Set<string>(
    (state?.providers ?? []).filter((p) => !p.enabled).map((p) => p.name as string),
  )
  const chip = (cmd: string, desc: string, provider?: string, primary = false): ReturnType<typeof createElement> => {
    const off = provider !== undefined && disabled.has(provider)
    const label = provider !== undefined ? (PROVIDER_LABEL[provider] ?? provider) : undefined
    return createElement('div', {
      key: cmd,
      className: `tk-cmd${off ? ' tk-cmd-off' : ''}`,
      title: off && label !== undefined ? t('cmdOffTitle', { label }) : undefined,
    },
      provider !== undefined
        ? createElement(ProviderIcon, { name: provider })
        // 本插件自有命令：品牌渐变块（§2 来源头像：品牌渐变圆角块 + 图标）
        : createElement('span', { className: 'bt-icon', style: { width: 16, height: 16, background: 'var(--tk-grad)' } },
            createElement('svg', { viewBox: '0 0 64 64', width: 10, height: 10, 'aria-hidden': true },
              createElement('rect', { x: 12, y: 26.5, width: 40, height: 11, rx: 5.5, fill: '#fff', transform: 'rotate(-45 32 32)' }))),
      createElement('span', { className: `tk-cmd-key${primary ? ' tk-cmd-key-primary' : ''}` }, cmd),
      createElement('span', { className: 'tk-cmd-desc' }, desc),
    )
  }
  return createElement('div', { className: 'tk-cmds' },
    chip('/handoff', t('cmdHandoffDesc'), undefined, true),
    chip('/inbox', t('cmdInboxDesc'), undefined, true),
    ...RESUME_PROVIDERS.map((p) => chip(`/resume-${p}`, t('cmdResumeDesc', { name: PROVIDER_LABEL[p] ?? p }), p)),
  )
}

// 渲染错误边界：任何渲染期异常直接显示在卡片里（宿主外壳会吞 React 报错，
// 静默空白最难排查——宁可把错误亮出来）。
type BoundaryState = { err: unknown }
export class PanelBoundary extends Component<{ children: ReturnType<typeof createElement>; t: Translate }, BoundaryState> {
  override state: BoundaryState = { err: null }
  static getDerivedStateFromError(err: unknown): BoundaryState { return { err } }
  override render(): ReturnType<typeof createElement> {
    if (this.state.err !== null) {
      const e = this.state.err as { stack?: string; message?: string }
      return createElement('div', { className: 'bt-panel', style: themeVars() },
        createElement('style', null, CSS),
        createElement('div', { className: 'bt-card' },
          createElement('div', { className: 'bt-title' }, this.props.t('renderErrorTitle')),
          createElement('pre',
            { style: { fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0, lineHeight: 1.5 } },
            e.stack ?? e.message ?? String(this.state.err)),
        ),
      )
    }
    return this.props.children
  }
}

/** 宿主 locale revision 变化即重渲染（bound t 在渲染时取词）——设置卡与右侧栏工作台共用 */
function useLocaleSync(locale: LocaleRuntime | undefined): void {
  useSyncExternalStore(
    (cb) => {
      try {
        return locale?.subscribe(cb) ?? (() => {})
      } catch {
        return (() => {}) as () => void
      }
    },
    () => {
      try {
        return locale?.getSnapshot().revision ?? 0
      } catch {
        return 0
      }
    },
  )
}

/** /dsh-takeover/state 轮询：请求代数防慢响应回弹；30s 仅前台可见时刷。两个挂载面共用。
 * sessionId（可选，0.26）：有座位的工作台带上当前会话 id，host 半据此附 contextHealth；
 * 经 ref 取最新值——reload 闭包保持挂载期稳定（座位晚注入/换会话都随下轮轮询生效）。
 * setState/generationRef 一并暴露：开关切换的成功响应带全量 state 就地采纳，
 * 且与 reload 共用同一请求代数（慢 toggle 响应不回弹）。 */
function useTakeoverPolling(sessionId?: string): {
  state: TakeoverState | null
  setState: (s: TakeoverState | null) => void
  error: string | null
  setError: (e: string | null) => void
  reload: () => void
  generationRef: { current: number }
} {
  const [state, setState] = useState<TakeoverState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const generationRef = useRef(0)
  const sessionRef = useRef<string | undefined>(sessionId)
  sessionRef.current = sessionId
  const reload = (): void => {
    const gen = ++generationRef.current
    void getState(sessionRef.current).then(
      (s) => {
        if (gen !== generationRef.current) return
        setState(s); setError(null)
      },
      (e: unknown) => {
        if (gen !== generationRef.current) return
        setError(e instanceof Error ? e.message : String(e))
      },
    )
  }
  useEffect(reload, [])
  useEffect(() => {
    const timer = window.setInterval(() => {
      try {
        if (document.visibilityState === 'visible') reload()
      } catch {
        /* visibilityState 不可得（非浏览器环境）：跳过本轮 */
      }
    }, 30_000)
    return () => { window.clearInterval(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload 只闭包 setState 与 sessionRef（ref 容器，挂载期稳定）
  }, [])
  return { state, setState, error, setError, reload, generationRef }
}

/** 面板版本徽标（显示在导航轨底部，用于一眼核对部署版本） */
// 版本徽标：构建期由 scripts/build-client.mjs 经 esbuild define 注入 package.json 的 version——
// 不再手写（0.4.3 发 0.4.4 时它还停在旧值）。tsx 直跑（测试）无 define，回退 'v?'。
declare const __PANEL_VERSION__: string
const PANEL_VERSION: string = typeof __PANEL_VERSION__ === 'string' ? __PANEL_VERSION__ : 'v?'

// ---------------------------------------------------------------------------
// 0.27 功能13：操作回执统一横幅——接管/寄存/救生艇/批量/签收/续接的回执全部走
// showNotice 一处，三色闭集（成功绿 / 失败红 / 待确认黄），CSS 类 bt-banner-{tone}
// 落 --tk-* token（组件零裸色）。本节纯函数不触 DOM，node 里可直测。
// ---------------------------------------------------------------------------

/** 回执三色闭集（DESIGN §2 状态三色唯一映射）：ok=成功绿 / err=失败红 / warn=待确认黄。
 * 降级动作（一键投递失败退回复制、救生艇出卡但同步失败、预检 fail-open 附注）按
 * 「待确认」出黄——动作有产出但需要用户接手，不冒充全绿。 */
export type NoticeTone = 'ok' | 'err' | 'warn'

/** 回执横幅自动消失时长——0.27 前已立的 8s 策略，本版原样保留（唯一常量，测试可断言） */
export const NOTICE_TTL_MS = 8000

/** 回执状态值：三色闭集 + 文本（横幅 DOM 文本可断言——DESIGN §7 DO） */
export interface NoticeReceipt { tone: NoticeTone; text: string }

/** 带失败码的错误：端点规范失败值上的稳定 code 挂上 Error 随 throw 面走（0.27 功能5
 * 的服务端边界已给失败值补 code），catch 侧经 failCodeOf 取回；code 不改变 Error 语义。 */
export function codedError(code: string | undefined | null, error: string): Error {
  const e = new Error(error)
  ;(e as Error & { code?: string }).code = typeof code === 'string' && code !== '' ? code : undefined
  return e
}

/** 取回 codedError 挂的稳定 code；非 Error / 未挂码 / 空串 → undefined（调用方按无 code 处理） */
export function failCodeOf(e: unknown): string | undefined {
  if (!(e instanceof Error)) return undefined
  const c = (e as Error & { code?: string }).code
  return typeof c === 'string' && c !== '' ? c : undefined
}

/** catch 侧 error 值的人话化统一口径：Error.message 优先，非 Error 走 String（不编不吞） */
export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

/** 失败回执文案（纯函数）：稳定 code 在场 → failcode_<CODE> 人话（复用失败码词典节，
 * zh/en 同取）+ 原始 code 括注（可拿去对账/反馈）；code 缺席/闭集外不硬猜——闭集外交
 * failCodeText 自归 UNKNOWN 口径，无 code 则原文原样随行（诚实降级，不编口径）。 */
export function failBannerText(code: string | undefined | null, error: string, lang: Lang): string {
  if (typeof code === 'string' && code !== '') {
    return `${failCodeText(code, lang)}（${code}）`
  }
  return error
}

// ---------------------------------------------------------------------------
// 0.27 功能9：命令面板当「前门」——Cmd/Ctrl+K 从「只聚焦过滤框」扩成上下文命令面板。
// 命令表构建/过滤/选中移动是纯函数（node 可直测）；面板动作一律复用按钮既有 handler
//（视图切换同导航轨 setView、导出同导出菜单、一键接管同 ForeignBrowser 行钮闭包注册），
// 不分叉。面板内 ↑/↓ 移选、Enter 执行、Esc 关闭归还焦点；空 query 时数字键直达对应项。
// ---------------------------------------------------------------------------

/** 命令面板条目：hint 是条目展示的快捷键标注（数字 = 面板打开且未输入时直达）；
 * keywords 供过滤（label 之外的中英检索词）。run 必须是既有按钮的同一 handler。 */
export interface PaletteCommand { id: string; label: string; hint: string; keywords: string; run: () => void }

/** 命令过滤（纯函数）：空 query 原序全量；非空对 label+keywords 大小写不敏感子串匹配。 */
export function filterCommands(commands: readonly PaletteCommand[], query: string): PaletteCommand[] {
  const q = query.trim().toLowerCase()
  if (q === '') return [...commands]
  return commands.filter((c) => `${c.label}\n${c.keywords}`.toLowerCase().includes(q))
}

/** 选中行随键移动（纯函数）：↑/−1、↓/+1 循环、Home 首、End 尾，其余原值；越界夹回。 */
export function paletteMove(index: number, count: number, key: string): number {
  if (count <= 0) return 0
  const last = count - 1
  const next = key === 'ArrowDown' ? (index >= last ? 0 : index + 1)
    : key === 'ArrowUp' ? (index <= 0 ? last : index - 1)
      : key === 'Home' ? 0
        : key === 'End' ? last
          : index
  return Math.min(Math.max(next, 0), last)
}

// ---------------------------------------------------------------------------
// 0.27 功能10：键盘语法——G I/B/H/M/? 五视图跳转（G 前缀二键，与导航轨同一 setView）、
// J/K 在可见待取件卡间移动选中、Enter 接管选中卡（与「一键取件」按钮同一 takeInbox）。
// 与既有 ↑/↓（导航轨循环）、/（聚焦过滤）互不占用；可编辑元素一律放行。
// ---------------------------------------------------------------------------

/** G 和弦第二键 → 目标视图（纯函数）：i/b/h/m/? 大小写不敏感，其余 null（不吞键）。
 * h 映射交接出去（send）视图——handoff 的 h。 */
export function gChordView(key: string): 'inbox' | 'browse' | 'send' | 'memory' | 'guide' | null {
  const k = key.toLowerCase()
  return k === 'i' ? 'inbox'
    : k === 'b' ? 'browse'
      : k === 'h' ? 'send'
        : k === 'm' ? 'memory'
          : k === '?' ? 'guide'
            : null
}

/** 卡选中随 J/K 移动（纯函数）：j 下移/k 上移，首尾循环；当前不在序列里时 j 落首行、
 * k 落末行；空序列恒 null（无卡可移）。order 是 PendingList 报告的可见行序（含低信息组）。 */
export function cursorStep(order: readonly string[], current: string | null, dir: 'j' | 'k'): string | null {
  const n = order.length
  if (n === 0) return null
  const i = current !== null ? order.indexOf(current) : -1
  if (i === -1) return dir === 'j' ? (order[0] ?? null) : (order[n - 1] ?? null)
  return dir === 'j' ? (order[(i + 1) % n] ?? null) : (order[(i - 1 + n) % n] ?? null)
}

// ---------------------------------------------------------------------------
// 0.27 功能11：常驻占用环——ComposerChip 旁 28px 占用环，不开壳可见 70/85% 黄/红。
// 数据复用 contextHealthOf + GET /state?sessionId=（chip 侧轻量轮询，fail-open：探测
// 缺席/坏数据一律不渲染，绝不硬造）。阈值与 host 半 contexthealth.ts 同源（0.7/0.85），
// 颜色只走 --tk-* token。点环 = 展开工作台并落处置动作（contextHealth.action 已给
// lifeboat/deposit 处置，与预警条按钮同一 openPreview handler）。
// ---------------------------------------------------------------------------

export type RingTone = 'idle' | 'warn' | 'critical'

/** 占用比 → 环色档（纯函数）：≥0.85 红（critical）、≥0.7 黄（warn）、否则中性。
 * 阈值与 src/contexthealth.ts 的 WARN_RATIO/CRITICAL_RATIO 同源同值。 */
export function ringToneOf(ratio: number): RingTone {
  if (ratio >= 0.85) return 'critical'
  if (ratio >= 0.7) return 'warn'
  return 'idle'
}

/** 占用比 → 环进度弧（纯函数）：夹回 [0,1]，负值/超 1 不外溢。 */
export function ringArcPct(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0
  return Math.min(Math.max(ratio, 0), 1)
}

/** 工作台视图键：四个数据视图（常驻挂载、display 切换保状态）+ 轨底「上手指南」唤出的第五视图 */
type WorkView = 'inbox' | 'browse' | 'send' | 'memory' | 'guide'

/** 工作台面（DESIGN.md §5：左导航轨 148px + 右侧全宽视图）：收件箱 / 会话浏览器 /
 * 交接出去 / 记忆快照（一键接管/定向取件/出站交接/记忆打包全在这里）。挂载面有两个——
 * composer「接力」浮层（bounded=true，壳由 ComposerChip 提供）与老宿主降级时的设置卡内嵌
 * （bounded 缺席，工作台自铺 canvas）。sessionId 由宿主座位注入（交接出去用）；缺席只降级该卡。 */
export function WorkspaceBody({ t, locale, navigate, chrome, sessionId, showHelp, bounded, onOpenSettings, armAction }: {
  t: Translate
  locale: LocaleRuntime | undefined
  navigate: (sessionId: string) => boolean
  chrome: boolean
  /** 当前会话 id（宿主 conversation 座位注入；设置卡/老宿主缺席 → 交接出去卡走复制路径） */
  sessionId?: string
  /** 新手 FAQ：true 时初始落在「上手指南」视图（轨底按钮可随时切换；默认收件箱） */
  showHelp?: boolean
  /** 浮层挂载（有固定高度外壳：面板变 flex 列、视图体内滚） */
  bounded?: boolean
  /** 命令面板「打开设置」命令（0.27 功能9）：设置卡内嵌（slim=false）时由 Panel 传入——
   * 浮层挂载没有设置卡把手，命令如实缺席（上下文面板不出空命令） */
  onOpenSettings?: () => void
  /** 占用环点开的处置动作（0.27 功能11）：'lifeboat'/'deposit' 时挂载即落对应预览-确认
   * （零落盘，取消零变化）——与预警条按钮同一 openPreview 入口；普通开壳为 null */
  armAction?: 'lifeboat' | 'deposit' | null
}): ReturnType<typeof createElement> {
  useLocaleSync(locale)
  // 有座位的工作台把当前会话 id 带进轮询：host 半据此附 state.contextHealth（0.26 预警主挂点）
  const { state, setState, error, setError, reload, generationRef } = useTakeoverPolling(sessionId)
  const lang: Lang = langOf(locale)
  // 0.27 功能2：机器锚点按需展开（GET state?anchor=1），主轮询不背这笔账；
  // 拉取失败按老宿主降级为空——锚点块不渲染，绝不编。
  const [anchors, setAnchors] = useState<Record<string, NonNullable<HandoffPreviewData['anchor']>> | null>(null)
  const [relayLedger, setRelayLedger] = useState<TakeoverState['ledger']>(undefined)
  useEffect(() => {
    let alive = true
    void getJson<TakeoverState>('/dsh-takeover/state?anchor=1&ledger=1')
      .then((s) => {
        if (!alive) return
        setAnchors(s.anchors ?? null)
        setRelayLedger(s.ledger) // 老 host 缺席 → undefined → 跳转条零变化不渲染
      })
      .catch(() => { if (alive) { setAnchors(null); setRelayLedger(undefined) } })
    return () => { alive = false }
  }, [sessionId])
  // 0.3 择时决策：预警态时按需拉 v3/decision（服务端 buildDecisionBasis 的真实决策），
  // 不进主轮询（30s 不背这笔账）；非预警态/无座位 → 清空不渲染。fail-open：拉取失败不影响预警条。
  // 0.3 旗舰3 救生艇2.0 接线：取件核验异常（死亡地图 stage=pickup 三闭集理由，已在轮询
  // state.rejections 里）也拉同一决策端点——服务端同响应附 recovery 恢复卡（有则渲染，无则零变化）。
  type V3Decision = { ok: true; color: string; basis: string; signals: string[]; recommendHandoff: boolean } | { ok: false; error: string }
  const [v3Decision, setV3Decision] = useState<V3Decision | null>(null)
  const [v3Recovery, setV3Recovery] = useState<NonNullable<ReturnType<typeof recoveryCardView>> | null>(null)
  const ctxLevel = state?.contextHealth?.level
  const pickupAnomaly = (state?.rejections?.persisted ?? []).some(
    (e) => e.stage === 'pickup' && (e.reason === 'drift_mismatch' || e.reason === 'git_unavailable' || e.reason === 'sig_tampered'),
  )
  useEffect(() => {
    const arm = ctxLevel === 'warn' || ctxLevel === 'critical' || pickupAnomaly
    if (!arm || sessionId === undefined || sessionId === '') { setV3Decision(null); setV3Recovery(null); return }
    let alive = true
    void getJson<V3Decision & { recovery?: unknown }>(`/dsh-takeover/v3/decision?sessionId=${encodeURIComponent(sessionId)}`)
      .then((d) => {
        if (!alive) return
        // 防御式规整：服务端/测试 mock 可能缺字段，渲染面前补成完整结构，fail-open
        if (d !== null && typeof d === 'object' && d.ok === true) {
          const raw = d as unknown as Record<string, unknown>
          setV3Decision({
            ok: true,
            color: typeof raw['color'] === 'string' ? raw['color'] : 'ok',
            basis: typeof raw['basis'] === 'string' ? raw['basis'] : '',
            signals: Array.isArray(raw['signals']) ? (raw['signals'] as unknown[]).filter((x): x is string => typeof x === 'string') : [],
            recommendHandoff: raw['recommendHandoff'] === true,
          })
          // 恢复卡：服务端预警态/取件异常时附带；recoveryCardView 规整失败 → null → 零渲染
          setV3Recovery(recoveryCardView(raw['recovery']))
        } else {
          setV3Decision(null)
          setV3Recovery(null)
        }
      })
      .catch(() => { if (alive) { setV3Decision(null); setV3Recovery(null) } })
    return () => { alive = false }
  }, [ctxLevel, pickupAnomaly, sessionId])
  // 0.27 功能4：整卡一等对象——链行/父子跳转统一走这里：切回收件箱 + query 置卡 id
  const jumpToCard = (id: string): void => {
    setView('inbox')
    setQuery(id)
  }
  // 新手引导条：知道了之后 localStorage 记住不再出现
  const [onboardGone, setOnboardGone] = useState(() => { try { return localStorage.getItem('dsh-takeover-onboard') === '1' } catch { return true } })
  // 收件箱即时过滤词：空串 = 不过滤（纯前端，输入即滤，清空恢复全部）
  const [query, setQuery] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  // 导出▾菜单显隐：两个导出入口（全部 .md / HTML 报告）收进一个菜单，工具行不再摆两个长按钮
  const [exportMenu, setExportMenu] = useState(false)
  // 取件投递态（记正在投的卡 id，按行显示投递中）+ 操作回执横幅
  const [takeBusyId, setTakeBusyId] = useState<string | null>(null)
  // 导航轨当前视图：四视图常驻挂载（display 切换保状态），指南按需渲染。
  // showHelp=true（旧浮层 [?] 语义）→ 落在指南视图
  const [view, setView] = useState<WorkView>(showHelp === true ? 'guide' : 'inbox')
  useEffect(() => { if (showHelp === true) setView('guide') }, [showHelp])
  // 视图头 h2 id 前缀：设置卡内嵌 + composer 浮层可同时挂两实例（chipReady 晚翻转），
  // 固定 id 会撞、aria-labelledby 指向歧义——与设置卡 tabId/paneId 同法走 useId
  const uid = useId()
  const headId = (k: WorkView): string => `${uid}h-${k}`
  const rootRef = useRef<HTMLDivElement | null>(null)
  const railRef = useRef<HTMLElement | null>(null)
  const filterRef = useRef<HTMLInputElement | null>(null)
  // 过滤框聚焦（DESIGN.md §5：`/` 键聚焦，Cmd/Ctrl+K 语义）：过滤框只在收件箱视图头，
  // 其他视图下先切回收件箱，等本轮提交后再聚焦（display:none 的输入框 focus 会落空）
  const focusFilter = (): void => {
    if (view === 'inbox') {
      filterRef.current?.focus()
      filterRef.current?.select()
      return
    }
    setView('inbox')
    window.setTimeout(() => { filterRef.current?.focus(); filterRef.current?.select() }, 0)
  }
  // ---- 命令面板（0.27 功能9）：Ctrl/⌘+K 前门。条目动作一律复用既有按钮 handler（见
  // paletteCommands 处注释）；开面板记下唤出前焦点，Esc/执行后归还（验收：开→过滤→回车
  // 执行→Esc 关闭且焦点归还）。`/` 与导航轨 ↑/↓ 行为不变（面板开着时按键就地消化）----
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteQuery, setPaletteQuery] = useState('')
  const [paletteIndex, setPaletteIndex] = useState(0)
  // ForeignBrowser 行钮注册上来的「一键接管」闭包（行钮同一 runTakeover；无可见行为 null）
  const [takeoverCommand, setTakeoverCommand] = useState<(() => void) | null>(null)
  const paletteInputRef = useRef<HTMLInputElement | null>(null)
  const paletteReturnRef = useRef<HTMLElement | null>(null)
  const registerTakeoverCommand = useCallback((fn: (() => void) | null): void => { setTakeoverCommand(() => fn) }, [])
  const openPalette = (): void => {
    paletteReturnRef.current = document.activeElement as HTMLElement | null
    setPaletteQuery('')
    setPaletteIndex(0)
    setPaletteOpen(true)
  }
  const closePalette = (): void => {
    setPaletteOpen(false)
    const back = paletteReturnRef.current
    paletteReturnRef.current = null
    window.setTimeout(() => { back?.focus() }, 0)
  }
  // 面板打开即焦点入过滤框（display 切换后下一轮提交再聚焦，与 focusFilter 同法）
  useEffect(() => {
    if (!paletteOpen) return
    const t = window.setTimeout(() => { paletteInputRef.current?.focus() }, 0)
    return () => { window.clearTimeout(t) }
  }, [paletteOpen])
  // ---- 键盘语法（0.27 功能10）：G 和弦跳视图 / J/K 移卡 / Enter 接管。可见行序由
  // PendingList 上报（visibleRowsRef，键盘与按钮共享同一可见集）；光标只在收件箱视图生效，
  // 可编辑元素一律放行；Enter 避开交互元素（原生点击优先）。↑/↓ 与 `/` 行为不变 ----
  const [cardCursor, setCardCursor] = useState<string | null>(null)
  const visibleRowsRef = useRef<PendingRow[]>([])
  const onVisibleRows = useCallback((rs: PendingRow[]): void => { visibleRowsRef.current = rs }, [])
  const gArmedRef = useRef(false)
  const gTimerRef = useRef<number | undefined>(undefined)
  const disarmG = (): void => {
    gArmedRef.current = false
    window.clearTimeout(gTimerRef.current)
  }
  const armG = (): void => {
    gArmedRef.current = true
    window.clearTimeout(gTimerRef.current)
    gTimerRef.current = window.setTimeout(disarmG, 1200)
  }
  const moveCursor = (dir: 'j' | 'k'): void => {
    setCardCursor((prev) => cursorStep(visibleRowsRef.current.map((r) => r.id), prev, dir))
  }
  // 光标行滚进视口（block:nearest 不翻页——只补必要的滚动量）
  useEffect(() => {
    if (cardCursor === null) return
    const el = rootRef.current?.querySelector(`[data-pending-id="${cardCursor}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [cardCursor])
  // 键盘流挂在工作台根（React 合成事件只在焦点落在工作台内时触发——设置卡内嵌态不劫持
  // 宿主页面其他输入；浮层态打开即焦点入壳，`/` 立即可用）。`/` 在可编辑元素里放行（照常输入），
  // Cmd/Ctrl+K 不分焦点一律生效并截断（盖掉浏览器/宿主自己的 K 绑定）
  const onRootKeyDown = (e: { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; target: unknown; preventDefault(): void; stopPropagation(): void }): void => {
    const cmdK = (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')
    // 命令面板开着时按键全部就地消化（0.27 功能9）：Esc/Enter/↑↓/Home/End、再次 ⌘K 关闭、
    // 空 query 数字直达；stopPropagation 同时盖住浮层壳的 document 级 Esc（面板先关、壳不动，
    // 与过滤框「有字先清空」同契约）。其余字符照常进过滤输入框
    if (paletteOpen) {
      if (e.key === 'Escape' || cmdK) { e.preventDefault(); e.stopPropagation(); closePalette(); return }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault(); e.stopPropagation()
        setPaletteIndex(paletteMove(paletteIndexSafe, filteredCommands.length, e.key))
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation()
        const cmd = filteredCommands[paletteIndexSafe]
        if (cmd !== undefined) runPaletteCommand(cmd)
        return
      }
      if (paletteQuery === '' && /^[1-9]$/.test(e.key)) {
        e.preventDefault(); e.stopPropagation()
        const cmd = filteredCommands[Number(e.key) - 1]
        if (cmd !== undefined) runPaletteCommand(cmd)
        return
      }
      return
    }
    if (cmdK) { e.preventDefault(); e.stopPropagation(); openPalette(); return }
    // 键盘语法（0.27 功能10）：G 和弦 / J/K 移卡 / Enter 接管——只在面板关闭时生效，
    // 可编辑元素一律放行（照常输入）；Enter 另避交互元素（BUTTON/A/role=button 原生优先）
    const kbEl = e.target as { tagName?: string; isContentEditable?: boolean; closest?: (s: string) => unknown } | null
    const kbTag = kbEl?.tagName ?? ''
    const kbEditable = kbTag === 'INPUT' || kbTag === 'TEXTAREA' || kbTag === 'SELECT' || kbEl?.isContentEditable === true
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      // G 和弦：先试消费（gArmed 时任何键先过和弦表），非和弦键放弃本次和弦后按原语义走
      if (gArmedRef.current) {
        disarmG()
        const chord = gChordView(e.key)
        if (!kbEditable && chord !== null) {
          e.preventDefault()
          e.stopPropagation()
          setView(chord)
          return
        }
      } else if (!kbEditable && (e.key === 'g' || e.key === 'G')) {
        armG()
        return
      }
    }
    if (!kbEditable && view === 'inbox' && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'j' || e.key === 'J' || e.key === 'k' || e.key === 'K')) {
      moveCursor(e.key === 'j' || e.key === 'J' ? 'j' : 'k')
      return
    }
    if (!kbEditable && view === 'inbox' && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === 'Enter' && cardCursor !== null) {
      // 光标模式（J/K 之后）Enter 即接管——与「一键取件」按钮同一 takeInbox、同一形参；
      // 鼠标点击即退出光标模式（根 onClick 清光标），Tab 焦点流不受无光标时的劫持影响
      const row = visibleRowsRef.current.find((r) => r.id === cardCursor)
      if (row !== undefined) {
        e.preventDefault()
        e.stopPropagation()
        takeInbox(row)
        return
      }
    }
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
    const el = e.target as { tagName?: string; isContentEditable?: boolean } | null
    const tag = el?.tagName ?? ''
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable === true) return
    e.preventDefault()
    focusFilter()
  }
  const [clearBusy, setClearBusy] = useState(false)
  // 操作回执统一横幅（0.27 功能13）：接管/寄存/救生艇/批量/签收/续接的成功与失败
  // 都从 showNotice 一处出，tone 走三色闭集（ok 绿 / err 红 / warn 黄）；8s 自动消失
  // 策略不变（NOTICE_TTL_MS）。轮询/开关/导出等非操作面异常仍走 error 横幅，不混口径
  const [notice, setNotice] = useState<NoticeReceipt | null>(null)
  const noticeTimer = useRef<number | undefined>(undefined)
  const showNotice = (msg: string, tone: NoticeTone = 'ok'): void => {
    setNotice({ tone, text: msg })
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), NOTICE_TTL_MS)
  }
  const takeInbox = (p: PendingRow): void => {
    if (takeBusyId !== null) return
    setTakeBusyId(p.id)
    // 行级按钮带卡 id 定向取件——服务端指令升级为「取编号 xxx 这张」，
    // 多卡待取时模型取的就是用户点的那张，不再是「自行挑一张」；
    // 带座位 sessionId：成功响应附全量 state（含 contextHealth）就地采纳，免等 30s 轮询
    const withSeat = sessionId !== undefined && sessionId !== '' ? { sessionId } : {}
    void post<{ ok: true; sessionId: string; title: string; state?: TakeoverState } | { ok: false; error: string; code?: string }>('/dsh-takeover/takeover', { mode: 'inbox', reference: p.id, ...withSeat })
      .then((r) => {
        if (!r.ok) throw codedError(r.code, r.error)
        if (r.state !== undefined) { setState(r.state); setError(null) }
        const switched = navigate(r.sessionId)
        showNotice(t(switched ? 'deliveredNoticeNav' : 'deliveredNotice', { title: r.title }))
        return undefined
      })
      // 签收失败同样走统一回执横幅（0.27 功能13）：失败红 + 失败码人话（code 缺席原文随行）
      .catch((e: unknown) => showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), 'err'))
      .finally(() => setTakeBusyId(null))
  }
  // 救生艇（lifeboat）：上下文炸了也不经模型把运行态抢出来——POST 直调 host 半的
  // pushHandoff（事件流确定性蒸馏，不调 LLM）。有 sessionId 座位才渲染（设置卡无座位
  // 不出现）；响应带全量 state 就地采纳（provider/sync 端点同款），同步结果随通知横幅如实带出。
  // 0.27 功能1：sections 是六段预览确认后的编辑稿；缺省走事件流兜底（旧行为零变化）
  const [lifeboatBusy, setLifeboatBusy] = useState(false)
  // 0.3 爆款点：抢救成功后的可视化报告（模块内已全量转义，dangerouslySetInnerHTML 安全）
  const [rescueHtml, setRescueHtml] = useState<string | null>(null)
  const lifeboatDirect = (sections?: HandoffPreviewData['sections']): void => {
    if (lifeboatBusy || sessionId === undefined || sessionId === '') return
    setLifeboatBusy(true)
    const gen = ++generationRef.current
    const startedAt = Date.now()
    void post<{ ok: true; id: string; detail?: string; synced?: { ok: boolean; detail?: string; error?: string }; state?: TakeoverState; rescue?: { snapshot: unknown; plan: unknown; signal: string } } | { ok: false; error: string; code?: string }>(
      '/dsh-takeover/lifeboat',
      { sessionId, ...(sections !== undefined ? { sections } : {}) },
    )
      .then((r) => {
        if (gen !== generationRef.current) return
        if (!r.ok) throw codedError(r.code, r.error)
        if (r.state !== undefined) { setState(r.state); setError(null) }
        // 0.3 可视化抢救报告：服务端给了 rescue 数据源才渲染，缺则不开（fail-open 不编）
        if (r.rescue !== undefined) {
          try {
            setRescueHtml(renderRescueReport(r.rescue.snapshot, undefined, {
              plan: r.rescue.plan,
              id: r.id,
              lang,
              elapsedMs: Date.now() - startedAt,
              sections,
              synced: r.synced?.ok === true,
              syncError: r.synced?.ok === false ? r.synced.error : undefined,
            }))
          } catch { setRescueHtml(null) }
        }
        // 抢出成功即绿；随卡同步失败是「有产出但要接手」的降级——按待确认黄如实出（不冒充全绿）
        const syncedOk = r.synced === undefined || r.synced.ok === true
        showNotice(
          t('lifeboatNotice', { id: r.id })
          + (r.synced !== undefined
            ? (r.synced.ok === true ? t('lifeboatSynced') : `；${t('lifeboatSyncFail')}：${r.synced.error ?? ''}`)
            : ''),
          syncedOk ? 'ok' : 'warn',
        )
        return undefined
      })
      .catch((e: unknown) => {
        if (gen !== generationRef.current) return
        showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), 'err')
      })
      .finally(() => setLifeboatBusy(false))
  }
  // 上下文预警条动作钮 / 交接出去（POST /send 既有端点）：0.27 功能1 把编辑后的六段
  // 随 sections 带进指令，寄存侧原样使用；缺省（无 sections）指令与旧版逐字一致
  const [depositBusy, setDepositBusy] = useState(false)
  const depositDirect = (sections?: HandoffPreviewData['sections']): void => {
    if (depositBusy || sessionId === undefined || sessionId === '') return
    setDepositBusy(true)
    void post<{ ok: true } | { ok: false; error: string; code?: string }>('/dsh-takeover/send', { sessionId, target: 'any', lang, ...(sections !== undefined ? { sections } : {}) })
      .then((r) => {
        if (!r.ok) throw codedError(r.code, r.error)
        showNotice(t('sentNotice'))
        return undefined
      })
      // 寄存失败走统一回执横幅（0.27 功能13）：失败红 + 失败码人话
      .catch((e: unknown) => showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), 'err'))
      .finally(() => setDepositBusy(false))
  }
  // 预览-确认控制器：先 POST lifeboat?preview=true 零落盘取六段草稿 + 锚点；
  // 取消关壳（状态零变化）；确认才落 pending。fail-open：预览端点异常直接走旧动作，
  // 绝不因辅助面故障拦真实接管/交接，也不编预览内容。
  const [preview, setPreview] = useState<HandoffPreviewData | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewMode, setPreviewMode] = useState<'lifeboat' | 'send'>('lifeboat')
  const openPreview = (mode: 'lifeboat' | 'send'): void => {
    if (sessionId === undefined || sessionId === '' || previewBusy) return
    setPreviewBusy(true)
    void post<{ ok: true; preview: HandoffPreviewData; note?: string } | { ok: false; error: string }>(
      '/dsh-takeover/lifeboat', { sessionId, preview: true },
    )
      .then((r) => {
        // 老 host 不认 preview 参数时会回 { ok:true } 但无 preview 字段——按「预览不可用」
        // fail-open 直接走旧动作，既不渲染残缺预览，也不拦真实接管/交接
        if (!r.ok || r.preview === undefined || typeof r.preview !== 'object') throw new Error(r.ok === false ? r.error : '预览面缺席')
        setPreviewMode(mode)
        setPreview(r.preview)
        return undefined
      })
      .catch(() => {
        // fail-open：预览面异常绝不拦真实接管/交接——直接走旧动作，不编预览内容
        if (mode === 'lifeboat') lifeboatDirect()
        else depositDirect()
      })
      .finally(() => setPreviewBusy(false))
  }
  const openLifeboatPreview = (): void => openPreview('lifeboat')
  // 占用环点开的处置动作直达（0.27 功能11）：挂载即落对应预览-确认（零落盘，取消零变化）
  // ——与预警条按钮同一 openPreview 入口；fail-open 契约同预警条：预览端点异常直接走旧动作。
  // WorkspaceBody 只在浮层打开时挂载，挂载即本轮点环的一次性触发（空依赖有意）
  useEffect(() => {
    if (armAction !== 'lifeboat' && armAction !== 'deposit') return
    openPreview(armAction === 'deposit' ? 'send' : 'lifeboat')
  }, [])
  const confirmPreview = (sections: HandoffPreviewData['sections']): void => {
    const mode = previewMode
    setPreview(null)
    if (mode === 'lifeboat') lifeboatDirect(sections)
    else depositDirect(sections)
  }
  const clear = (): void => {
    if (!confirmClear) {
      setConfirmClear(true)
      setTimeout(() => { setConfirmClear(false) }, 6000)
      return
    }
    setConfirmClear(false)
    setClearBusy(true)
    void post<{ ok: true; cleared: number } | { ok: false; error: string; code?: string }>('/dsh-takeover/clear-archived', {})
      .then((r) => {
        if (!r.ok) throw codedError(r.code, r.error)
        reload()
        // 批量清空此前成功后没有任何回执（只静默刷新）——0.27 功能13 补齐：成功绿如实报数
        //（服务端只删 archived/ 下 .md 卡文件，信封等非 .md 附属不在此动作内——文案按实际口径）
        showNotice(t('clearedNotice', { n: r.cleared }))
        return undefined
      })
      .catch((e: unknown) => { showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), 'err') })
      .finally(() => { setClearBusy(false) })
  }
  // 忽略一张待取件卡：原样移入 archived/（审计保留，不计消费）——pending 唯一的退出出口
  const [dismissBusyId, setDismissBusyId] = useState<string | null>(null)
  const dismiss = (p: PendingRow): void => {
    if (dismissBusyId !== null) return
    setDismissBusyId(p.id)
    void post<{ ok: true; moved: number } | { ok: false; error: string }>('/dsh-takeover/dismiss-pending', { id: p.id })
      .then((r) => {
        if (!r.ok) throw new Error(r.error)
        showNotice(t('dismissedNotice', { id: p.id }))
        reload()
        return undefined
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setDismissBusyId(null))
  }
  // 置顶 / 取消置顶（0.26 triage 接线）：pins.json 本机视图 sidecar，POST pin/unpin 端点，
  // 成功后 reload（30s 轮询亦自愈——pin 失效由服务端懒清理）
  const [pinBusyId, setPinBusyId] = useState<string | null>(null)
  const pinToggle = (p: PendingRow, wantPin: boolean): void => {
    if (pinBusyId !== null) return
    setPinBusyId(p.id)
    void post<{ ok: true } | { ok: false; error: string }>(wantPin ? '/dsh-takeover/pin' : '/dsh-takeover/unpin', { id: p.id })
      .then((r) => {
        if (!r.ok) throw new Error(r.error)
        showNotice(t(wantPin ? 'pinnedNotice' : 'unpinnedNotice', { id: p.id }))
        reload()
        return undefined
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setPinBusyId(null))
  }
  const pin = (p: PendingRow): void => pinToggle(p, true)
  const unpin = (p: PendingRow): void => pinToggle(p, false)
  // 弃置恢复（0.26 triage 接线）：历史块的「恢复」动作——archived 整卡搬回 pending/
  const [restoreBusyId, setRestoreBusyId] = useState<string | null>(null)
  const restoreArchived = (id: string): void => {
    if (restoreBusyId !== null) return
    setRestoreBusyId(id)
    void post<{ ok: true; moved: number } | { ok: false; error: string; code?: string }>('/dsh-takeover/restore-archived', { id })
      .then((r) => {
        if (!r.ok) throw codedError(r.code, r.error)
        showNotice(t('restoredNotice', { id, n: r.moved }))
        reload()
        return undefined
      })
      // 弃置恢复（续接入口）失败走统一回执横幅（0.27 功能13）：失败红 + 失败码人话
      .catch((e: unknown) => showNotice(failBannerText(failCodeOf(e), errorMessage(e), lang), 'err'))
      .finally(() => setRestoreBusyId(null))
  }
  // 「含正文」检索（0.26 triage 接线）：勾选且查询词非空时打服务端全文检索
  //（state?q=&includeBody=1，300ms 防抖）——命中卡 id → 命中行摘要；纯前端 meta 过滤照常
  // 用于未勾选态。查询词清空/取消勾选立即失效（不做全量枚举的服务端口径同源）
  const [includeBody, setIncludeBody] = useState(false)
  const [bodyHits, setBodyHits] = useState<Map<string, string[]> | null>(null)
  const [bodyBusy, setBodyBusy] = useState(false)
  const [bodyErr, setBodyErr] = useState<string | null>(null)
  useEffect(() => {
    const q = query.trim()
    if (!includeBody || q === '') {
      setBodyHits(null)
      setBodyErr(null)
      setBodyBusy(false)
      return undefined
    }
    let alive = true
    setBodyBusy(true)
    const timer = window.setTimeout(() => {
      void getJson<{ inboxQuery?: { hits?: Array<{ id?: unknown; lines?: unknown[] }>; error?: string } }>(
        `/dsh-takeover/state?q=${encodeURIComponent(q)}&includeBody=1`,
      )
        .then((s) => {
          if (!alive) return
          const iq = s.inboxQuery
          const m = new Map<string, string[]>()
          if (iq !== null && typeof iq === 'object') {
            for (const h of Array.isArray(iq.hits) ? iq.hits : []) {
              if (h !== null && typeof h === 'object' && typeof h.id === 'string') {
                m.set(h.id, Array.isArray(h.lines) ? h.lines.filter((l): l is string => typeof l === 'string') : [])
              }
            }
          }
          setBodyHits(m)
          setBodyErr(null)
          return undefined
        })
        .catch((e: unknown) => {
          if (!alive) return
          setBodyHits(new Map())
          setBodyErr(e instanceof Error ? e.message : String(e))
        })
        .finally(() => { if (alive) setBodyBusy(false) })
    }, 300)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [query, includeBody])
  const archivedCount = state?.archivedCount ?? 0
  // host 侧并行字段（0.3.2 预留位）：state 缺席或字段未落地 → null，行/徽标整体不渲染
  const envelopeChars = state !== null ? envelopeCharsOf(state) : null
  const coverage = state !== null ? coverageTextOf(state) : null
  // 上下文预警（0.26 集成接线 §5.3）：防御式读取，字段缺席/坏数据整块不渲染
  const ctxHealth = contextHealthOf(state)
  // 导出说明文案随当前语言现取；生成/下载全程 try 包住，异常进错误横幅不塌卡
  const exportNotes = (): { top: string; missing: string } => ({
    top: t('exportNoteTop'),
    missing: t('exportSectionMissing'),
  })
  // 单卡导出：文件名 = 编号.md；内容由 state 真有字段生成，缺的段就地注明（inbox-view.ts）
  const exportOne = (p: PendingRow): void => {
    try {
      downloadText(`${p.id}.md`, cardMarkdown(p, exportNotes()))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  // 导出全部：全部待取件拼一个 .md（文件名带导出时刻，避免反复下载互相覆盖）
  const exportAll = (): void => {
    if (state === null || state.pending.length === 0) return
    try {
      downloadText(`handoff-pending-${exportStamp()}.md`, pendingListMarkdown(state.pending, exportNotes()))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  // 导出 HTML 报告：自包含单文件（二十三家矩阵 + 全部待取件 + 已消费计数；pending 为空也
  // 有矩阵与计数可报，故不随 pending 禁用）。state→html 组装在 buildReportHtml 纯函数，
  // 文案按当前语言现取（reportWords）；文件名带导出时刻，生成失败进错误横幅不塌卡
  const exportHtmlReport = (): void => {
    if (state === null) return
    try {
      const d = new Date()
      downloadText(
        `handoff-report-${exportStamp(d)}.html`,
        buildReportHtml(state, reportWords(lang), lang, absTime(d.toISOString())),
        'text/html;charset=utf-8',
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  // ---- 命令面板命令表（0.27 功能9）：动作与按钮共用同一 handler，不分叉——
  //   五视图切换 = 导航轨按钮同一 setView；一键接管 = ForeignBrowser 行钮注册的同一
  //   runTakeover 闭包（先切到浏览器视图让预检门/回执可见）；导出 = 导出菜单同一函数；
  //   设置 = 设置卡内嵌时 Panel 传入的入口（浮层无把手时命令如实缺席）。
  //   hint 按最终序号给（1..9，面板打开且未输入时数字直达）----
  const paletteCommandsRaw: Array<Omit<PaletteCommand, 'hint'>> = [
    { id: 'view-inbox', label: t('navInbox'), keywords: 'inbox 收件箱 取件 过滤', run: () => setView('inbox') },
    { id: 'view-browse', label: t('navBrowser'), keywords: 'browse sessions 会话 浏览器', run: () => setView('browse') },
    { id: 'view-send', label: t('sendTitle'), keywords: 'send handoff deposit 交接 寄存', run: () => setView('send') },
    { id: 'view-memory', label: t('memoryTitle'), keywords: 'memory 记忆 快照', run: () => setView('memory') },
    { id: 'view-guide', label: t('navGuide'), keywords: 'guide help 指南 帮助 faq', run: () => setView('guide') },
    ...(takeoverCommand !== null ? [{
      id: 'takeover',
      label: t('cmdTakeover'),
      keywords: t('cmdTakeoverKeywords'),
      run: () => { setView('browse'); takeoverCommand() },
    }] : []),
    { id: 'export-all', label: t('exportAll'), keywords: 'export md 全部 导出', run: () => exportAll() },
    { id: 'export-html', label: t('exportHtml'), keywords: 'export html report 导出 报告', run: () => exportHtmlReport() },
    ...(onOpenSettings !== undefined ? [{
      id: 'settings',
      label: t('cmdSettings'),
      keywords: t('cmdSettingsKeywords'),
      run: () => { onOpenSettings() },
    }] : []),
  ]
  const paletteCommands: PaletteCommand[] = paletteCommandsRaw.map((c, i) => ({ ...c, hint: String(i + 1) }))
  const filteredCommands = filterCommands(paletteCommands, paletteQuery)
  const paletteIndexSafe = Math.min(paletteIndex, Math.max(filteredCommands.length - 1, 0))
  const runPaletteCommand = (cmd: PaletteCommand): void => {
    closePalette()
    cmd.run()
  }
  // ---- 导航轨数据：待取件数 / 默认前置家会话数（与 ForeignBrowser bare+active 自动前置规则同口径：
  //      会话最多的可用家；浏览器内换家是其私有状态，轨徽标不跟随——title 里如实披露口径） ----
  const pendingCount = state?.pending.length ?? 0
  const frontHome = state === null
    ? undefined
    : [...state.providers].filter((p) => p.supported && p.enabled && p.sessions > 0).sort((a, b) => b.sessions - a.sessions)[0]
  interface NavItem { k: WorkView; label: string; icon: string; badge?: number; hot?: boolean; badgeTitle?: string; alert?: { level: 'warn' | 'critical'; text: string; title: string } }
  // 上下文预警角标（0.26 集成接线 §5.3）：warn/critical 才出——挂在「收件箱」项上
  //（critical 的处置动作「救生艇」就在收件箱视图头；warn 的「寄存本会话」钮同在预警条上）
  const ctxAlert: NavItem['alert'] = ctxHealth !== null && (ctxHealth.level === 'warn' || ctxHealth.level === 'critical')
    ? {
        level: ctxHealth.level,
        text: ctxHealth.level === 'critical' ? '!!' : '!',
        title: t('contextBadgeTitle', { level: t(ctxHealth.level === 'critical' ? 'contextLevelCritical' : 'contextLevelWarn') }),
      }
    : undefined
  const navItems: NavItem[] = [
    { k: 'inbox', label: t('navInbox'), icon: NAV_ICONS.inbox, badge: state !== null ? pendingCount : undefined, hot: pendingCount > 0, badgeTitle: t('pendingDirHint'), alert: ctxAlert },
    {
      k: 'browse', label: t('navBrowser'), icon: NAV_ICONS.browser, badge: frontHome?.sessions,
      badgeTitle: frontHome !== undefined ? t('navBrowserBadgeTitle', { label: PROVIDER_LABEL[frontHome.name] ?? frontHome.name }) : undefined,
    },
    { k: 'send', label: t('sendTitle'), icon: NAV_ICONS.send },
    { k: 'memory', label: t('memoryTitle'), icon: NAV_ICONS.memory },
  ]
  // ---- 导航轨键盘流（DESIGN.md §4 导航轨项）：↑/↓ 循环、Home/End 首尾，落焦即切视图
  //      （与设置卡页签 onTabsKeyDown 同法；轨是 <nav>，各项保持可 Tab，不做 roving tabindex）----
  const RAIL_ORDER: readonly WorkView[] = ['inbox', 'browse', 'send', 'memory', 'guide']
  const onRailKeyDown = (e: { key: string; preventDefault(): void }): void => {
    const i = RAIL_ORDER.indexOf(view)
    const n = RAIL_ORDER.length
    const next = e.key === 'ArrowDown' ? RAIL_ORDER[(i + 1) % n]
      : e.key === 'ArrowUp' ? RAIL_ORDER[(i - 1 + n) % n]
        : e.key === 'Home' ? RAIL_ORDER[0]
          : e.key === 'End' ? RAIL_ORDER[n - 1]
            : undefined
    if (next === undefined) return
    e.preventDefault()
    setView(next)
    // 指南视图按需渲染，但轨上的按钮常驻——同步查到即可聚焦
    railRef.current?.querySelector<HTMLElement>(`[data-view="${next}"]`)?.focus()
  }
  // 键盘语法（0.27 功能10）：每项旁标 G 和弦键位（菜单旁标快捷键；速查表在指南视图）
  const navKeys: Record<WorkView, string> = { inbox: 'G I', browse: 'G B', send: 'G H', memory: 'G M', guide: 'G ?' }
  const navButton = (item: NavItem): ReturnType<typeof createElement> =>
    createElement('button', {
      key: item.k,
      className: 'tk-navitem',
      type: 'button',
      'data-view': item.k,
      'aria-pressed': view === item.k,
      onClick: () => setView(item.k),
    },
      createElement('span', { className: 'tk-ic', 'aria-hidden': true, dangerouslySetInnerHTML: { __html: item.icon } }),
      createElement('span', { className: 'tk-navlabel' }, item.label),
      item.badge !== undefined
        ? createElement('span', { className: `tk-badge${item.hot === true ? ' tk-badge-hot' : ''}`, title: item.badgeTitle }, String(item.badge))
        : null,
      // 上下文预警角标（0.26 集成接线）：与计数徽标并列的语义色徽标（warn 黄 / critical 红）
      item.alert !== undefined
        ? createElement('span', { className: `tk-badge ${item.alert.level === 'critical' ? 'tk-badge-err' : 'tk-badge-warn'}`, title: item.alert.title }, item.alert.text)
        : null,
      createElement('span', { className: 'tk-navkey', 'aria-hidden': true }, navKeys[item.k]),
    )

  // ---- 视图头（15px 标题 + 一句副标 + 视图级动作）与视图壳（hidden 视图 display:none + hidden 属性）----
  type Node = ReturnType<typeof createElement> | null
  const head = (k: WorkView, title: string, sub: string, actions: Node[]): ReturnType<typeof createElement> =>
    createElement('div', { className: 'tk-head' },
      createElement('div', { className: 'tk-head-text' },
        createElement('h2', { className: 'tk-h', id: headId(k) }, title),
        createElement('p', { className: 'tk-p' }, sub),
      ),
      actions.some((a) => a !== null) ? createElement('div', { className: 'tk-head-acts' }, ...actions) : null,
    )
  // 横幅/引导条只渲染一份：挂在当前视图头下（头部常驻，视图体内滚）
  const stripNodes: Node[] = [
    error !== null ? createElement('div', { key: 'err', className: 'bt-banner bt-banner-err' }, error) : null,
    // 操作回执统一横幅（0.27 功能13）：三色闭集类名随 tone 落 --tk-* token；role=status
    // 让读屏播报且给测试一个与旧错误横幅（bt-banner-err 无 role）可区分的断言锚点
    notice !== null
      ? createElement('div', { key: 'notice', className: `bt-banner bt-banner-${notice.tone}`, role: 'status' }, notice.text)
      : null,
    // 上下文预警条（0.26 集成接线 §5.3）：warn/critical 才出——依据如实引用探针 basis
    // 与触发器，动作按钮 POST 既有端点（critical→救生艇 /dsh-takeover/lifeboat，
    // warn→寄存 /dsh-takeover/send）；无座位挂载只有文字没有按钮
    ctxHealth !== null && (ctxHealth.level === 'warn' || ctxHealth.level === 'critical')
      ? createElement('div', {
          key: 'ctx',
          className: `bt-banner${ctxHealth.level === 'critical' ? ' bt-banner-err' : ' bt-banner-warn'}`,
          style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
        },
          createElement('span', { style: { flex: '1 1 220px', minWidth: 0 } },
            `${t('contextStripLead')} ${ctxHealth.basis}`,
            ctxHealth.triggers.length > 0 ? `；${ctxHealth.triggers.join('；')}` : '',
          ),
          sessionId !== undefined && sessionId !== '' && ctxHealth.level === 'critical'
            ? createElement('button', {
                className: 'bt-btn bt-btn-xs',
                type: 'button',
                disabled: lifeboatBusy || previewBusy,
                onClick: openLifeboatPreview,
                title: t('lifeboatTitle'),
              }, lifeboatBusy ? t('lifeboatBusy') : t('contextStripLifeboatBtn'))
            : null,
          sessionId !== undefined && sessionId !== '' && ctxHealth.level === 'warn'
            ? createElement('button', {
                className: 'bt-btn bt-btn-xs',
                type: 'button',
                disabled: depositBusy || previewBusy,
                onClick: () => openPreview('send'),
                title: t('contextStripDepositTitle'),
              }, depositBusy ? t('sendBusy') : t('contextStripDepositBtn'))
            : null,
        )
      : null,
    // 0.3 择时决策块（v3/decision）：预警态且服务端给出决策时，紧跟预警条呈现
    // 「继续背 vs 现在交接」的可操作依据；不重复 basis（预警条已有），只补信号与建议。
    // 拉取失败/非预警态 → v3Decision=null → 零渲染，预警条原样保留。
    v3Decision !== null && v3Decision.ok
      ? createElement('div', {
          key: 'v3decision',
          className: 'bt-banner bt-banner-info',
          style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
          'data-v3': 'decision',
          'data-color': v3Decision.color,
        },
          createElement('span', { style: { fontWeight: 600, flex: '1 1 200px', minWidth: 0 } },
            `${t('contextStripLead')} ${typeof v3Decision.basis === 'string' ? v3Decision.basis : ''}`,
          ),
          Array.isArray(v3Decision.signals) && v3Decision.signals.length > 0
            ? createElement('span', { style: { fontSize: 11, color: 'var(--tk-mut)' } }, v3Decision.signals.join(' · '))
            : null,
          createElement('span', { style: { fontSize: 11, color: 'var(--tk-mut)' } },
            v3Decision.recommendHandoff ? t('contextStripDepositTitle') : t('contextStripLifeboatTitle'),
          ),
        )
      : null,
    // 0.3 旗舰3 恢复卡块（decision 响应附带的 recovery）：预警态/取件异常时呈现可操作
    // 恢复步骤（clone/checkout/apply/test——blocked 步骤标注，不隐藏）。步骤与命令串是
    // 服务端数据非指令，本面板只展示不执行；卡缺席/规整失败 → v3Recovery=null → 零渲染。
    v3Recovery !== null
      ? createElement('div', {
          key: 'v3recovery',
          className: 'bt-banner bt-banner-info',
          style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
          'data-v3': 'recovery',
          'data-trigger': v3Recovery.trigger,
        },
          createElement('span', { style: { fontWeight: 600, flex: '1 1 200px', minWidth: 0 } },
            `${t('recoveryCardLead')} ${v3Recovery.basis}`,
          ),
          v3Recovery.steps.length > 0
            ? createElement('span', { style: { fontSize: 11, color: 'var(--tk-mut)' } },
                v3Recovery.steps
                  .map((s) => `${s.title}${s.blocked ? `（${t('recoveryCardBlocked')}）` : ''}${s.action !== undefined ? `：${s.action}` : ''}`)
                  .join(' → '))
            : null,
          v3Recovery.unknowns.length > 0
            ? createElement('span', { style: { fontSize: 11, color: 'var(--tk-mut)' } },
                `${t('recoveryCardUnknowns')}：${v3Recovery.unknowns.join('；')}`)
            : null,
        )
      : null,
    // 0.3 爆款点：抢出成功后就地呈现可视化抢救报告（服务端 rescue 数据源 + 本模块全量转义）。
    // 模块的 HTML 已全量转义（卡面文本是数据不是指令），dangerouslySetInnerHTML 安全；
    // 关闭即清 state。无 rescue 数据时零渲染，不影响原有一行绿横幅。
    rescueHtml !== null
      ? createElement('div', { key: 'rescue-report', style: { position: 'relative' } },
          createElement('button', {
            type: 'button',
            className: 'bt-btn bt-btn-xs',
            style: { position: 'absolute', top: 4, right: 4 },
            'aria-label': t('envCancel'),
            onClick: () => setRescueHtml(null),
          }, '×'),
          createElement('div', { dangerouslySetInnerHTML: { __html: rescueHtml } }),
        )
      : null,
    // 新手三步引导条（仅浮层挂载；「知道了」后 localStorage 记住不再出现）
    bounded === true && onboardGone === false
      ? createElement('div', { key: 'onboard', className: 'bt-card', style: { borderColor: 'var(--bt-a)' } },
          createElement('div', { style: { display: 'grid', gap: 4, fontSize: 12 } },
            createElement('span', { style: { fontWeight: 600 } }, t('popoverSubtitle')),
            createElement('span', null, `① ${t('onboard1')} → ② ${t('onboard2')} → ③ ${t('onboard3')}`),
          ),
          createElement('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: 6 } },
            createElement('button', {
              className: 'bt-btn bt-btn-xs',
              onClick: () => {
                setOnboardGone(true)
                try { localStorage.setItem('dsh-takeover-onboard', '1') } catch { /* 隐私模式 */ }
              },
            }, t('onboardDone')),
          ),
        )
      : null,
  ]
  const strips = stripNodes.some((n) => n !== null) ? createElement('div', { className: 'tk-strips' }, ...stripNodes) : null
  const section = (k: WorkView, title: string, sub: string, actions: Node[], body: Node[]): ReturnType<typeof createElement> =>
    createElement('section', {
      key: k,
      className: `tk-view${view === k ? ' tk-view-on' : ''}${k === 'guide' ? ' tk-view-guide' : ''}`,
      'data-v': k,
      'aria-labelledby': headId(k),
      hidden: view !== k,
    },
      head(k, title, sub, actions),
      view === k ? strips : null,
      createElement('div', { className: 'tk-scroll' }, ...body),
    )

  // ---- 收件箱概览瓦片（DESIGN.md §4）：待取件/已存档/进展可查证/信封附件/拒收，
  //      语义色左缘 品牌紫/绿/绿/紫/红；重复文件为防御计数，>0 才出第六枚（黄） ----
  const tile = (key: string, value: string, label: string, color: string, tone: '' | 'ok' | 'warn' | 'err', title: string): ReturnType<typeof createElement> =>
    createElement('div', { key, className: `tk-tile${tone !== '' ? ` tk-tile-${tone}` : ''}`, style: { '--tk-tc': color }, title },
      createElement('span', { className: 'tk-tile-lab' }, label),
      ' ',
      createElement('b', { className: 'tk-tile-num' }, value),
    )
  const rejected = rejectionCount(state)
  // 总线体检（0.26 doctor 接线）：有发现才出瓦片与明细块（健康即安静）
  const doctor = state?.doctor
  const doctorIssues = Array.isArray(doctor?.issues) ? doctor!.issues : []
  const doctorErr = doctorIssues.filter((i) => i.severity === 'error').length
  const doctorWarn = doctorIssues.filter((i) => i.severity === 'warn').length
  const doctorInfo = doctorIssues.length - doctorErr - doctorWarn
  const tiles = state === null
    ? null
    : createElement('div', { className: 'tk-tiles' },
        tile('pending', String(state.pending.length), t('tilePending'), 'var(--tk-a)', '', t('pendingDirHint')),
        tile('archived', String(archivedCount), t('tileArchived'), 'var(--tk-ok)', '', t('archivedDirHint')),
        coverage !== null ? tile('coverage', coverage, t('tileCoverage'), 'var(--tk-ok)', 'ok', t('coverageBadgeTitle')) : null,
        envelopeChars !== null ? tile('envelope', humanChars(envelopeChars), t('tileEnvelope'), 'var(--tk-a2)', '', t('envelopeArchivedTitle', { n: envelopeChars })) : null,
        tile('rejected', String(rejected), t('tileRejected'), 'var(--tk-err)', rejected > 0 ? 'err' : '',
          rejected > 0 ? `${t('rejectionsTitle')}；${rejectionTitle(state)}` : t('rejectionsTitle')),
        (state.pendingDuplicates ?? 0) > 0
          ? tile('dup', String(state.pendingDuplicates), t('tileDup'), 'var(--tk-warn)', 'warn', t('pendingDupTitle'))
          : null,
        // 换机同步瓦片（0.2.0）：仅启用时出现——落后数即待办（点设置卡「换机」页处理）
        state.syncStatus !== undefined
          ? (() => {
              const sy = state.syncStatus!
              const tone = sy.lastError !== undefined ? 'err' : sy.behind > 0 ? 'warn' : 'ok'
              return tile('sync', sy.behind > 0 ? String(sy.behind) : '✓', t('tileSync'),
                tone === 'err' ? 'var(--tk-err)' : tone === 'warn' ? 'var(--tk-warn)' : 'var(--tk-ok)', tone,
                sy.lastError !== undefined ? `${t('syncLastError')}：${sy.lastError}` : t('tileSyncTitle'))
            })()
          : null,
        // 上下文体检瓦片（0.26 集成接线 §5.3）：state.contextHealth 在场才出（有座位的
        // 轮询才带）——比率取整百分比，unknown 如实「—」；语义色 warn 黄 / critical 红；
        // 悬浮给探针依据（basis）+ 触发器 + 建议动作，与工具侧文案同一出处不另编
        doctorIssues.length > 0
          ? (() => {
              const tone = doctorErr > 0 ? 'err' : doctorWarn > 0 ? 'warn' : 'ok'
              return tile('doctor', String(doctorIssues.length), t('doctorTile'),
                tone === 'err' ? 'var(--tk-err)' : tone === 'warn' ? 'var(--tk-warn)' : 'var(--tk-ok)', tone,
                t('doctorTileTitle', { n: doctorIssues.length, e: doctorErr, w: doctorWarn, i: doctorInfo }))
            })()
          : null,
        ctxHealth !== null
          ? (() => {
              const pct = ctxHealth.ratio !== undefined ? `${Math.round(ctxHealth.ratio * 100)}%` : undefined
              const value = ctxHealth.level === 'unknown' ? '—' : pct !== undefined ? pct : ctxHealth.level === 'ok' ? '✓' : '—'
              const tone = ctxHealth.level === 'critical' ? 'err' : ctxHealth.level === 'warn' ? 'warn' : ctxHealth.level === 'ok' ? 'ok' : ''
              const color = tone === 'err' ? 'var(--tk-err)' : tone === 'warn' ? 'var(--tk-warn)' : tone === 'ok' ? 'var(--tk-ok)' : 'var(--tk-a2)'
              const title = `${ctxHealth.basis}${ctxHealth.triggers.length > 0 ? `；${ctxHealth.triggers.join('；')}` : ''}${ctxHealth.action !== null ? `；${t(ctxHealth.action === 'lifeboat' ? 'contextActionLifeboat' : 'contextActionDeposit')}` : ''}`
              return tile('context', value, t('tileContext'), color, tone, title)
            })()
          : null,
      )

  // ---- 收件箱视图级动作：即时过滤（`/` 与 Cmd/Ctrl+K 聚焦，见 onRootKeyDown）+ 救生艇（有座位才出现）+ 清空已消费（二次确认）+ 导出▾菜单 ----
  const inboxActions: Node[] = [
    state !== null
      ? createElement('input', {
          key: 'filter',
          ref: filterRef,
          className: 'bt-filter',
          type: 'search',
          value: query,
          placeholder: t('filterPlaceholder'),
          'aria-label': t('filterAria'),
          // 快捷键写进 title（可发现性，§7 DON'T「为极简砍可发现性」）
          title: `${t('filterAria')} · ${t('filterShortcut')}`,
          onChange: (e: { target: { value: string } }) => { setQuery(e.target.value) },
          // 有字时 Escape 先清空并截断（各浏览器一致，不靠 Chrome 的 search 原生清空）；
          // 清空后再按 Escape 才冒泡到浮层壳去关闭（DESIGN.md §5 模态契约）
          onKeyDown: (e: { key: string; preventDefault(): void; stopPropagation(): void }) => {
            if (e.key === 'Escape' && query !== '') { e.preventDefault(); e.stopPropagation(); setQuery('') }
          },
        })
      : null,
    // 🛟 救生艇：只挂有 sessionId 座位的工作台（composer 浮层）——设置卡/老宿主内嵌无座位，
    // 救生艇要的就是「当前会话」，没有座位即没有语义，整钮不渲染
    sessionId !== undefined && sessionId !== ''
      ? createElement('button', {
          key: 'lifeboat',
          className: 'bt-btn',
          type: 'button',
          disabled: lifeboatBusy || previewBusy,
          onClick: openLifeboatPreview,
          title: t('lifeboatTitle'),
        }, lifeboatBusy || previewBusy ? t('lifeboatBusy') : t('lifeboatBtn'))
      : null,
    createElement('button', {
      key: 'clear',
      className: `bt-btn bt-btn-danger${confirmClear ? ' bt-btn-confirm' : ''}`,
      disabled: clearBusy || takeBusyId !== null || archivedCount === 0,
      onClick: clear,
      title: t('clearArchivedTitle'),
    }, confirmClear ? t('clearConfirm', { n: archivedCount }) : t('clearArchived')),
    state !== null
      ? createElement('div', { key: 'export', className: 'bt-export-wrap' },
          createElement('button', {
            className: 'bt-btn',
            disabled: state.pending.length === 0,
            'aria-haspopup': 'menu',
            'aria-expanded': exportMenu,
            onClick: () => setExportMenu((v) => !v),
            title: t('exportMenuAria'),
          }, t('exportMenu')),
          exportMenu ? createElement('div', {
            className: 'bt-export-mask',
            onClick: () => setExportMenu(false),
          }) : null,
          exportMenu ? createElement('div', { className: 'bt-export-menu', role: 'menu' },
            createElement('button', {
              className: 'bt-export-item',
              role: 'menuitem',
              disabled: state.pending.length === 0,
              onClick: () => { setExportMenu(false); exportAll() },
              title: t('exportAllTitle'),
            }, t('exportAll')),
            createElement('button', {
              className: 'bt-export-item',
              role: 'menuitem',
              onClick: () => { setExportMenu(false); exportHtmlReport() },
              title: t('exportHtmlTitle'),
            }, t('exportHtml')),
          ) : null,
        )
      : null,
  ]
  const inboxBody: Node[] = [
    // 0.27 功能4：接力条双向跳转（父子互跳）；ledger 缺席的老宿主组件自身零渲染
    createElement(RelayJumpBar, { t, ledger: relayLedger, onJump: jumpToCard }),
    // 0.27 功能2：取件首屏锚点（值级保真，按需展开；无锚点不渲染）
    anchors !== null && Object.keys(anchors).length > 0
      ? createElement('div', { key: 'anchor-strip', 'data-bt-anchor-strip': '1' },
          ...Object.entries(anchors).map(([id, a]) =>
            createElement('div', { key: `anchor-${id}` },
              createElement('div', { className: 'bt-sub' }, `${t('anchorCard')}：${id}`),
              createElement(AnchorBlock, { anchor: a, t }),
            ),
          ),
        )
      : null,
    tiles,
    state !== null
      ? createElement(PendingList, {
          rows: state.pending,
          query,
          home: state.home,
          t,
          lang,
          onExport: exportOne,
          onChainFilter: (id: string) => { setQuery(id) },
          onTakeInbox: takeInbox,
          takeBusyId,
          onDismiss: dismiss,
          dismissBusyId,
          pins: state.pins ?? [],
          onPin: pin,
          onUnpin: unpin,
          // 键盘语法（0.27 功能10）：光标 id 下传（选中环 + 取件钮 ↵ 提示），可见行序上报
          cursorId: view === 'inbox' ? cardCursor : null,
          onVisibleRows,
          pinBusyId,
          includeBody,
          onToggleIncludeBody: () => setIncludeBody((v) => !v),
          bodyHits,
          bodyBusy,
          bodyErr,
          // 本机机器名（0.26 第三波接线）：收件箱点名三桶分组的判定源（老 host 缺省 → 不分组）
          machineName: state.machineName,
        })
      // state 未到位：3 条骨架条占位（E 批）——比「加载」纯文字更接近成卡后的版面
      : createElement('div', { style: { display: 'grid', gap: 8, padding: '4px 0' } },
          createElement('div', { className: 'bt-skeleton', style: { width: '100%' } }),
          createElement('div', { className: 'bt-skeleton', style: { width: '70%' } }),
          createElement('div', { className: 'bt-skeleton', style: { width: '45%' } }),
        ),
    // 卡链历史（接力账本的可见面）：懒加载 archived/ 回查，空态诚实；0.26 triage 接线
    // 增「恢复」动作（归档卡的逆操作出口）
    createElement(InboxHistory, { t, lang, archivedCount, onRestore: restoreArchived, restoreBusyId, onJump: jumpToCard }),
    // 接力总账（0.26 第三波接线）：懒加载 GET state?ledger=1 三源翻账——链/僵尸/闭集计数
    createElement(RelayLedgerBlock, { t, lang, onJump: jumpToCard }),
    // 团队与设备签收（0.3-S1 接线）：懒加载 v3/team + v3/devices 真实台账——worker 状态卡
    // 与设备签收四分组只读呈现（不造编排内核、不做推送网关、无任何写侧动作）
    createElement(TeamDeviceBlock, { t, lang }),
    // 总线体检明细（0.26 doctor 接线）：有发现才渲染，issues 按严重度分级展示
    doctor !== undefined && doctorIssues.length > 0 ? createElement(DoctorBlock, { doctor, t }) : null,
  ]

  return createElement('div', {
    className: `bt-panel${bounded === true ? ' bt-bounded' : ''}`,
    style: themeVars(true),
    ref: rootRef,
    onKeyDown: onRootKeyDown,
    // 鼠标点击即退出键盘光标模式（0.27 功能10）：光标是键盘流的状态，回到鼠标即清
    onClick: () => { setCardCursor(null) },
  },
    createElement('style', null, CSS),

    // 右侧栏挂载时的 slim 头卡：标识 + 手动刷新（设置卡内嵌时头卡由 Panel 提供）
    chrome
      ? createElement('div', { className: 'bt-card' },
          createElement('div', { className: 'bt-head' },
            createElement('span', { className: 'bt-logo', dangerouslySetInnerHTML: { __html: ICON_SVG } }),
            createElement('span', { className: 'bt-title-sec' }, t('sidebarTabTitle')),
            createElement('span', { className: 'bt-spacer' }),
            createElement('button', { className: 'bt-btn', onClick: reload }, t('refresh')),
          ),
        )
      : null,

    // 工作台本体：左导航轨 148px + 右侧全宽视图（DESIGN.md §5，两栏拼盘废除）
    createElement('div', { className: 'tk-body' },
      createElement('nav', { className: 'tk-rail', 'aria-label': t('navAria'), ref: railRef, onKeyDown: onRailKeyDown },
        createElement('div', { className: 'tk-brand' },
          createElement('span', { className: 'tk-brand-logo', 'aria-hidden': true, dangerouslySetInnerHTML: { __html: ICON_SVG } }),
          createElement('b', null, t('sidebarTabTitle')),
        ),
        ...navItems.map(navButton),
        createElement('div', { className: 'tk-rail-foot' },
          createElement('button', {
            className: 'tk-navitem',
            type: 'button',
            'data-view': 'guide',
            'aria-pressed': view === 'guide',
            onClick: () => setView('guide'),
            title: t('helpTitle'),
          },
            createElement('span', { className: 'tk-ic', 'aria-hidden': true, dangerouslySetInnerHTML: { __html: HELP_SVG } }),
            createElement('span', { className: 'tk-navlabel' }, t('navGuide')),
            createElement('span', { className: 'tk-navkey', 'aria-hidden': true }, 'G ?'),
          ),
          createElement('div', { className: 'tk-ver', title: t('versionTitle') }, `dsh-takeover ${PANEL_VERSION}`),
        ),
      ),
      createElement('div', { className: 'tk-main' },
        section('inbox', t('inboxTitle'), t('viewInboxSub', { n: state?.pending.length ?? '…' }), inboxActions, inboxBody),
        // 浏览窗格 bare+active 自动前置会话最多的可用家（内容默认可见，空态从此不存在）
        section('browse', t('browserTitle'), t('browserHint'), [], [
          createElement(ForeignBrowser, { state, t, lang, onError: (msg) => setError(msg), onNotice: showNotice, navigate, bare: true, active: view === 'browse', registerTakeoverCommand }),
        ]),
        section('send', t('sendTitle'), sessionId !== undefined && sessionId !== '' ? t('sendHint') : t('sendHintCopy'), [], [
          createElement(SendCard, { sessionId, t, lang, onNotice: showNotice, bare: true }),
        ]),
        section('memory', t('memoryTitle'), t('viewMemorySub'), [], [
          createElement(MemoryCard, { t, lang, onError: (msg) => setError(msg), onNotice: showNotice, onPushed: reload, bare: true, defaultOpen: true, active: view === 'memory' }),
        ]),
        // 上手指南：轨底按钮唤出的第五视图（无状态，按需渲染；展开体不嵌卡片底色，见 .tk-view-guide）
        view === 'guide'
          ? section('guide', t('helpTitle'), t('popoverSubtitle'), [], [createElement(HelpCard, { t })])
          : null,
      ),
    ),
    // 0.27 功能9：命令面板（Ctrl/⌘+K 前门）——mask 点击即关；条目 role=option +
    // aria-selected 供断言与读屏，动作与按钮共用同一 handler
    paletteOpen
      ? createElement('div', { key: 'palette' },
          createElement('div', { className: 'tk-palette-mask', 'data-bt-palette-mask': '1', onClick: closePalette }),
          createElement('div', { className: 'tk-palette', role: 'dialog', 'aria-modal': true, 'aria-label': t('paletteTitle'), 'data-bt-palette': '1' },
            createElement('input', {
              ref: paletteInputRef,
              className: 'tk-palette-input',
              type: 'text',
              value: paletteQuery,
              placeholder: t('palettePlaceholder'),
              'aria-label': t('paletteTitle'),
              onChange: (e: { target: { value: string } }) => { setPaletteQuery(e.target.value); setPaletteIndex(0) },
            }),
            filteredCommands.length > 0
              ? createElement('div', { className: 'tk-palette-list', role: 'listbox', 'aria-label': t('paletteTitle') },
                  ...filteredCommands.map((c, i) => createElement('button', {
                    key: c.id,
                    type: 'button',
                    className: 'tk-palette-item',
                    role: 'option',
                    'aria-selected': i === paletteIndexSafe,
                    onClick: () => { runPaletteCommand(c) },
                  },
                    createElement('span', null, c.label),
                    createElement('span', { className: 'tk-palette-key' }, c.hint),
                  )),
                )
              : createElement('div', { className: 'tk-palette-empty' }, t('paletteEmpty')),
          ),
        )
      : null,
    // 0.27 功能1：交接预览-确认模态。取消只关壳不动状态；确认才把六段落 pending
    preview !== null
      ? createElement('div', { className: 'bt-hp-mask', 'data-bt-preview-mask': '1', onClick: () => setPreview(null) })
      : null,
    preview !== null
      ? createElement('div', {
          className: 'bt-card bt-hp', role: 'dialog', 'aria-modal': true,
          'aria-label': t('previewTitle'), 'data-bt-preview-dialog': '1',
          style: { ...themeVars(true), margin: '16px', maxWidth: 720, maxHeight: '86vh', overflow: 'auto' },
        },
          createElement('div', { className: 'bt-head' },
            createElement('b', null, t('previewTitle')),
            createElement('button', { className: 'bt-btn bt-btn-xs', type: 'button', 'data-bt-preview-close': '1', onClick: () => setPreview(null) }, t('closeBtn')),
          ),
          createElement(HandoffPreview, {
            t, preview, busy: lifeboatBusy || depositBusy || previewBusy,
            onCancel: () => setPreview(null), onConfirm: confirmPreview,
          }),
        )
      : null,
  )
}

/** composer 卡内浮动「接力」chip：一枚小按钮（挂在 conversation.input.activity
 * 座位——composer 卡内部浮动条目），点开向上浮出工作台卡片（帮助 + 收件箱 +
 * 交接出去 + 外部会话浏览器 + 记忆快照）。fixed 透明遮罩点击关闭。
 * 浮层几何按按钮实际位置现算（fixed + 视口夹取）：矮窗限高到按钮上缘以上空间
 * （不够放就改朝下），窄窗左缘夹进视口——不再顶出屏幕外、不再钻进侧栏底下。
 * sessionId 由宿主座位注入（session 级座位的标准参数；交接出去一键用，缺席降级复制路径）。 */
/** 占用环轮询节奏（0.27 功能11）：与工作台主轮询同档 30s——环是常驻面，不开壳也要活着 */
const RING_POLL_MS = 30_000

/** 常驻占用环（0.27 功能11）：ComposerChip 旁 28px 环——数据来自 GET /state?sessionId=
 * 的 state.contextHealth（复用 contextHealthOf 防御式读取），30s 轻量轮询；探测缺席/
 * 坏数据/level unknown/无 ratio 一律不渲染（fail-open 诚实降级，绝不编占用）；无座位
 * 时整个组件不挂载。点环 = 展开工作台并落 contextHealth.action 处置动作（lifeboat/
 * deposit，与预警条按钮同一 openPreview 入口）。颜色只走 --tk-* token（阈值与 host 半
 * contexthealth.ts 的 0.7/0.85 同源）。 */
function OccupancyRing({ t, lang, sessionId, onOpenWith }: {
  t: Translate
  lang: Lang
  sessionId: string
  onOpenWith: (action: 'lifeboat' | 'deposit') => void
}): ReturnType<typeof createElement> | null {
  void lang
  const [health, setHealth] = useState<ContextHealthView | null>(null)
  useEffect(() => {
    let alive = true
    const poll = (): void => {
      void getJson<TakeoverState>(`/dsh-takeover/state?sessionId=${encodeURIComponent(sessionId)}`)
        .then((s) => { if (alive) setHealth(contextHealthOf(s)) })
        .catch(() => { if (alive) setHealth(null) })
    }
    poll()
    const timer = window.setInterval(poll, RING_POLL_MS)
    return () => { alive = false; window.clearInterval(timer) }
  }, [sessionId])
  // 降级闭集：探测缺席（老宿主）/坏数据/level unknown（两源都不可得）/ratio 缺席 → 不渲染
  if (health === null || health.ratio === undefined || health.level === 'unknown') return null
  const pct = ringArcPct(health.ratio)
  const tone = ringToneOf(health.ratio)
  const stroke = tone === 'critical' ? 'var(--tk-err)' : tone === 'warn' ? 'var(--tk-warn)' : 'var(--tk-dim)'
  const radius = 11
  const circ = 2 * Math.PI * radius
  const pctText = String(Math.round(health.ratio * 100))
  return createElement('button', {
    className: 'tk-orb',
    'data-ring-tone': tone,
    // 壳与面板 <style> 作用域之外：--tk-* token 就地展开（同一份 TK_TOKENS，不另写色值）
    style: { ...TK_TOKENS },
    onClick: () => { onOpenWith(health.action ?? (tone === 'critical' ? 'lifeboat' : 'deposit')) },
    title: t('orbTitle', { n: pctText }),
    'aria-label': t('orbTitle', { n: pctText }),
  },
    createElement('svg', { width: 28, height: 28, viewBox: '0 0 28 28', 'aria-hidden': true },
      createElement('circle', { cx: 14, cy: 14, r: radius, fill: 'none', strokeWidth: 3, style: { stroke: 'var(--tk-line-2)' } }),
      createElement('circle', {
        cx: 14, cy: 14, r: radius, fill: 'none', strokeWidth: 3,
        strokeDasharray: `${(circ * pct).toFixed(2)} ${circ.toFixed(2)}`,
        strokeLinecap: 'round', transform: 'rotate(-90 14 14)',
        style: { stroke, transition: 'stroke-dasharray .3s cubic-bezier(.4,0,.2,1), stroke .3s cubic-bezier(.4,0,.2,1)' },
      }),
    ),
  )
}

export function ComposerChip({ t, locale, navigate, sessionId }: {
  t: Translate
  locale: LocaleRuntime | undefined
  navigate: (sessionId: string) => boolean
  sessionId?: string
}): ReturnType<typeof createElement> {
  useLocaleSync(locale)
  const [open, setOpen] = useState(false)
  // 占用环点开的处置动作（0.27 功能11）：ring 点击时暂存，WorkspaceBody 挂载即落对应
  // 预览-确认；普通 chip 开壳与所有关壳路径清掉——动作只由点环那次打开携带
  const [armAction, setArmAction] = useState<'lifeboat' | 'deposit' | null>(null)
  const closeChip = (): void => { setOpen(false); setArmAction(null) }
  const chipRef = useRef<HTMLButtonElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  // 浮层定位（0.4.3 起为视口居中模态）：不再锚定 chip——用户明确要「居中」，
  // 且居中定位与宿主滚动完全解耦（不再需要捕获阶段滚动监听）。
  // 只量两个数：宽度分档 + 可用高度（视口 - 上下 16px 边距）。
  const [pos, setPos] = useState<{ maxH: number; width: number } | null>(null)
  const measure = (): void => {
    if (typeof window === 'undefined' || typeof window.innerHeight !== 'number') return
    const vw = window.innerWidth
    const vh = window.innerHeight
    // 宽度分档（视觉审查 P0-1）：大屏放大、中屏定宽、小屏贴边；上限 1180（DESIGN.md §8）
    const width = vw >= 1600 ? Math.min(1180, vw - 48) : vw >= 1200 ? Math.min(1040, vw - 48) : Math.max(360, Math.min(720, vw - 16))
    setPos({ width, maxH: Math.max(240, vh - 32) })
  }
  useEffect(() => {
    if (!open) return
    const onRe = (): void => { measure() }
    window.addEventListener('resize', onRe)
    return () => {
      window.removeEventListener('resize', onRe)
    }
  }, [open])
  // 模态契约（DESIGN.md §5；兑现 role=dialog + aria-modal 的声明）：
  //   打开 → 焦点入壳（落在当前视图的导航项，`/` 立即可用；没有就落关闭钮）；
  //   Tab/Shift+Tab 在壳内圈闭（跳过 hidden 视图与 tabindex=-1）；Escape 关闭；
  //   关闭/卸载 → 焦点归还唤出 chip。监听挂 document：焦点无论在壳内何处都接得住
  useEffect(() => {
    if (!open) return
    const dlg = dialogRef.current
    if (dlg === null) return
    const focusables = (): HTMLElement[] =>
      [...dlg.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')]
        .filter((el) => !(el as { disabled?: boolean }).disabled
          && el.getAttribute('tabindex') !== '-1'
          && el.closest('[hidden]') === null)
    const t0 = window.setTimeout(() => {
      const first = dlg.querySelector<HTMLElement>('.tk-navitem[aria-pressed="true"]') ?? dlg.querySelector<HTMLElement>('.tk-close')
      first?.focus()
    }, 0)
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return // 过滤框有字时先清空（WorkspaceBody 已截断），不关壳
        e.preventDefault()
        closeChip()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (list.length === 0) return
      const first = list[0] as HTMLElement
      const last = list[list.length - 1] as HTMLElement
      const active = document.activeElement
      const inside = active !== null && dlg.contains(active)
      if (e.shiftKey) {
        if (!inside || active === first) { e.preventDefault(); last.focus() }
      } else if (!inside || active === last) {
        e.preventDefault(); first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t0)
      document.removeEventListener('keydown', onKey)
      chipRef.current?.focus()
    }
  }, [open])
  return createElement('div', { style: { position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 6 } },
    // ghost 样式对齐宿主 composer 原生控件（无边框/次级标签色/悬停浅底），
    // 颜色直接吃宿主 dsw alias 变量；<style> 就地注入——chip 挂载点在
    // WorkspaceBody 之外，收起态没有面板的 style 块可用
    createElement('style', null, '.bt-chip{display:inline-flex;align-items:center;gap:5px;background:transparent;'
      + 'color:var(--dsw-alias-label-secondary,inherit);border:none;cursor:pointer;font-size:13px;font-family:inherit;'
      + 'padding:5px 8px;border-radius:8px;transition:background-color .1s;line-height:1}'
      + '.bt-chip:hover,.bt-chip[data-open="true"]{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}'
      + '.bt-chip svg{width:13px;height:13px;display:block}'
      // 占用环（0.27 功能11）：28px 环常驻 chip 旁；色只走 --tk-*（token 由按钮行内
      // TK_TOKENS 就地展开——同一份定义，不另写色值）
      + '.tk-orb{width:28px;height:28px;border:0;padding:0;background:transparent;cursor:pointer;'
      + 'display:inline-flex;align-items:center;justify-content:center;border-radius:999px;flex:none}'
      + '.tk-orb:hover{background:var(--tk-a-soft)}'
      + '.tk-orb svg{display:block}'),
    // 占用环（0.27 功能11）：无座位不挂载；有座位时 30s 轻量轮询 /state?sessionId=
    sessionId !== undefined && sessionId !== ''
      ? createElement(OccupancyRing, {
          t, lang: langOf(locale), sessionId,
          onOpenWith: (action) => {
            setArmAction(action)
            measure() // 打开瞬间先量好几何，首帧就位（与 chip 同法）
            setOpen(true)
          },
        })
      : null,
    createElement('button', {
      className: 'bt-chip',
      'data-open': String(open),
      ref: chipRef,
      onClick: () => {
        if (!open) { setArmAction(null); measure() } // 普通开壳不带处置动作；先量几何首帧就位
        setOpen((v) => !v)
      },
      title: t('sidebarTabDesc'),
    },
      createElement('span', {
        style: { width: 13, height: 13, display: 'inline-block', opacity: 0.9 },
        dangerouslySetInnerHTML: { __html: ICON_SVG },
      }),
      t('sidebarTabTitle'),
    ),
    open ? createElement('div', {
      style: { position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,.32)' },
      onClick: closeChip,
    }) : null,
    open ? createElement('div', {
      ref: dialogRef,
      role: 'dialog',
      'aria-modal': true,
      'aria-label': t('popoverTitle'),
      style: {
        // DESIGN.md §2/§6 token 行内展开：壳在 .bt-panel 的 <style> 作用域之外，
        // var(--tk-*) 要在这一层可解析（同一份 TK_TOKENS，不另写色值）
        ...TK_TOKENS,
        position: 'fixed', zIndex: 9999,
        boxSizing: 'border-box', // maxHeight 必须含 padding+border，否则矮窗仍溢出视口（实测 583>568）
        // 视口居中模态（inset:0 + margin:auto + fit-content：双轴居中，maxHeight
        // 受尊重且与宿主滚动完全解耦——不再锚定 chip 位置）
        inset: 0, margin: 'auto', height: 'fit-content',
        // 整体不滚（overflow hidden）：滚动责任下沉到 .bt-bounded/.tk-scroll——
        // 导航轨与视图头常驻，视图体内滚
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        ...(pos !== null
          ? { width: pos.width, maxHeight: pos.maxH }
          : { width: 'min(1040px, calc(100vw - 16px))', maxHeight: '70vh' }),
        // 壳 = canvas 近黑画布 + 顶部品牌径向辉光（§2）；line 描边；唯一投影（§6）
        background: 'var(--tk-canvas-bg)',
        color: 'var(--tk-text)',
        border: '1px solid var(--tk-line)', borderRadius: 16,
        boxShadow: 'var(--tk-shadow), inset 0 1px 0 rgba(255,255,255,.05)',
        padding: 0,
      },
    },
      // 顶边 3px 品牌渐变条（模态身份标识，保留）
      createElement('div', { 'aria-hidden': true, style: { height: 3, flex: 'none', background: 'var(--tk-edge-grad)', opacity: 0.9 } }),
      // dialog 可及名的可见落点：壳内可见文字只剩导航轨「接力」，完整标题走读屏专用节点
      createElement('h2', { className: 'tk-sr' }, t('popoverTitle')),
      createElement('button', {
        className: 'tk-close',
        type: 'button',
        onClick: closeChip,
        'aria-label': 'close',
        title: t('closeBtn'),
      }, '✕'),
      createElement(PanelBoundary, {
        t,
        // 这层包装是壳与 bt-bounded 之间的 flex 中继：不给 flex:1/minHeight:0 的话
        // 默认 min-height:auto 挡住收缩链，bt-bounded 撑到内容高，视图体内滚失效（真机实测）
        children: createElement('div', { style: { display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' } },
          createElement(WorkspaceBody, { t, locale, navigate, chrome: false, sessionId, bounded: true, armAction }),
        ),
      }),
    ) : null,
  )
}

/** 环境备份卡（0.2.0 wave2）：口令加密打包全家桶 → 预演 diff → 确认还原 → 可回滚。
 * 动作经 /dsh-takeover/env-backup（同队列串行）；清单来自 state.envBackup（目录枚举）。
 * 0.26 snapshot 接线：autoUpgradeSnapshot 在场时附升级保险旁证一行（启动触发器三态如实转述）。 */
function EnvPane({ t, backups, reload, setError, autoSnapshot }: {
  t: Translate
  backups: NonNullable<TakeoverState['envBackup']>['backups']
  reload: () => void
  setError: (e: string | null) => void
  autoSnapshot?: NonNullable<TakeoverState['envBackup']>['autoUpgradeSnapshot']
}): ReturnType<typeof createElement> {
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [dry, setDry] = useState<{ file: string; creates: number; overwrites: number; same: number } | null>(null)

  const act = (action: 'create' | 'dry' | 'apply' | 'rollback', extra?: Record<string, unknown>): void => {
    setBusy(action)
    void post<{ ok: boolean; detail?: string; error?: string; creates?: number; overwrites?: number; same?: number; file?: string; checkpointDir?: string }>(
      '/dsh-takeover/env-backup', { action, passphrase: pass, ...extra })
      .then((r) => {
        if (!r.ok) { setError(r.error ?? t('syncLastError')); return }
        setError(null)
        if (action === 'dry' && typeof r.creates === 'number') {
          setDry({ file: String(extra?.['file'] ?? ''), creates: r.creates, overwrites: r.overwrites ?? 0, same: r.same ?? 0 })
          setNotice(r.detail ?? null)
        } else {
          if (action === 'apply' || action === 'rollback' || action === 'create') setDry(null)
          setNotice(r.detail ?? null)
        }
        reload()
      })
      .catch((e: unknown) => { setError(e instanceof Error ? e.message : String(e)) })
      .finally(() => { setBusy('') })
  }

  return createElement('div', { className: 'tk-sem' },
    createElement('p', null, t('envLead')),
    createElement('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      createElement('input', {
        className: 'bt-filter', type: 'password', value: pass,
        placeholder: t('envPassPlaceholder'),
        'aria-label': t('envPassLabel'),
        onChange: (e: { target: { value: string } }) => { setPass(e.target.value) },
        style: { flex: '1 1 260px' },
      }),
      createElement('button', {
        className: 'bt-btn bt-btn-primary', type: 'button',
        disabled: busy !== '' || pass.length < 8,
        title: pass.length < 8 ? t('envPassPlaceholder') : undefined,
        onClick: () => { setNotice(null); setDry(null); act('create') },
      }, busy !== '' ? t('envBusy') : t('envBackupNow')),
    ),
    notice !== null ? createElement('div', { className: 'bt-banner', style: { marginTop: 8 } }, notice) : null,
    // 升级保险快照旁证（0.26 snapshot 接线）：启动触发器最近一次结果（created/same/skipped
    // 三态如实转述；detail 是 host 半组装的中文事实文本，外壳词走词典）
    autoSnapshot !== undefined && autoSnapshot !== null && typeof autoSnapshot === 'object'
      ? createElement('p', { className: 'bt-sub', title: t('autoSnapshotTitle'), style: { marginTop: 8 } },
          t('autoSnapshotLine', { detail: typeof autoSnapshot.detail === 'string' ? autoSnapshot.detail : '' }))
      : null,
    createElement('div', { className: 'tk-pane-lead', style: { marginTop: 10 } }, t('envBackupsTitle')),
    backups.length === 0
      ? createElement('p', { className: 'bt-sub' }, t('envNoBackups'))
      : backups.map((b) => createElement('div', { key: b.file, style: { display: 'flex', gap: 8, alignItems: 'center', padding: '3px 0', flexWrap: 'wrap' } },
          createElement('span', { style: { flex: '1 1 220px', fontVariantNumeric: 'tabular-nums' } },
            `${b.at} · ${t('envSize', { n: (b.bytes / 1024 / 1024).toFixed(1) })}`),
          dry !== null && dry.file === b.file
            ? createElement('span', { className: 'bt-sub' }, t('envDrySummary', { n1: dry.creates, n2: dry.overwrites, n3: dry.same }))
            : null,
          dry !== null && dry.file === b.file
            ? createElement('button', { className: 'bt-btn bt-btn-danger bt-btn-confirm', type: 'button', disabled: busy !== '', onClick: () => { setNotice(null); act('apply', { file: b.file, confirm: true }) } }, busy === 'apply' ? t('envBusy') : t('envApply'))
            : createElement('button', { className: 'bt-btn', type: 'button', disabled: busy !== '' || pass.length < 8, onClick: () => { setNotice(null); setDry(null); act('dry', { file: b.file }) } }, busy === 'dry' ? t('envBusy') : t('envDry')),
          dry !== null && dry.file === b.file
            ? createElement('button', { className: 'bt-btn', type: 'button', disabled: busy !== '', onClick: () => setDry(null) }, t('envCancel'))
            : null,
        )),
    createElement('p', { className: 'bt-sub', style: { marginTop: 8 } }, t('envScopeNote')),
  )
}

/** 换机卡（0.2.0）：同步状态一目了然 + 仓库地址启用 + 立即同步。
 * 状态数据全部来自 state.syncStatus（零网络组装），动作经 /dsh-takeover/sync（同队列串行）。 */
function SyncCard({ t, status, setState, setError, generationRef }: {
  t: Translate
  status?: TakeoverState['syncStatus']
  setState: (s: TakeoverState) => void
  setError: (e: string | null) => void
  generationRef: { current: number }
}): ReturnType<typeof createElement> {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState<'' | 'setup' | 'now'>('')
  const [notice, setNotice] = useState<string | null>(null)

  const act = (action: 'setup' | 'now'): void => {
    setBusy(action)
    const gen = ++generationRef.current
    void post<{ ok: boolean; detail?: string; error?: string; state: TakeoverState }>('/dsh-takeover/sync', { action, url: url.trim() })
      .then((r) => {
        if (gen !== generationRef.current) return
        setState(r.state)
        if (r.ok) { setNotice(r.detail ?? t('syncStateUpToDate')); setError(null) } else { setNotice(null); setError(r.error ?? t('syncLastError')) }
      })
      .catch((e: unknown) => {
        if (gen !== generationRef.current) return
        setNotice(null); setError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => { setBusy('') })
  }

  const stateLine: string[] = []
  if (status !== undefined) {
    if (status.behind > 0) stateLine.push(t('syncStateBehind', { n: status.behind }))
    if (status.ahead > 0) stateLine.push(t('syncStateAhead', { n: status.ahead }))
    if (status.dirtyFiles > 0) stateLine.push(t('syncStateDirty', { n: status.dirtyFiles }))
    if (stateLine.length === 0 && status.lastError === undefined) stateLine.push(t('syncStateUpToDate'))
    if (status.lastError !== undefined) stateLine.push(`${t('syncLastError')}：${status.lastError}`)
    if (status.lastSyncAt !== undefined) stateLine.push(t('syncLastSync', { at: status.lastSyncAt.slice(0, 16).replace('T', ' ') }))
  }

  return createElement('div', { className: 'tk-sem' },
    createElement('p', null, t('syncLead')),
    status === undefined
      ? createElement('p', { className: 'bt-sub' }, t('syncNotConfigured'))
      : createElement('div', { className: 'tk-tiles', style: { margin: '8px 0' } },
          createElement('div', { className: 'tk-tile tk-tile-ok', style: { '--tk-tc': 'var(--tk-a)' } as Record<string, string> },
            createElement('span', { className: 'tk-tile-lab' }, t('syncRemoteNow', { remote: status.remote })),
          ),
          ...stateLine.map((s, i) => createElement('div', { key: i, className: 'bt-sub', style: { margin: '2px 0' } }, s)),
        ),
    createElement('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      createElement('input', {
        className: 'bt-filter',
        type: 'text',
        value: url,
        placeholder: t('syncRemotePlaceholder'),
        onChange: (e: { target: { value: string } }) => { setUrl(e.target.value) },
        style: { flex: '1 1 260px' },
        'aria-label': t('syncRemoteLabel'),
      }),
      status === undefined
        ? createElement('button', { className: 'bt-btn bt-btn-primary', type: 'button', disabled: busy !== '' || url.trim() === '', onClick: () => act('setup') }, busy === 'setup' ? t('syncBusy') : t('syncEnable'))
        : createElement('button', { className: 'bt-btn', type: 'button', disabled: busy !== '' || url.trim() === '', onClick: () => act('setup') }, busy === 'setup' ? t('syncBusy') : t('syncUpdate')),
      status !== undefined
        ? createElement('button', { className: 'bt-btn bt-btn-primary', type: 'button', disabled: busy !== '', onClick: () => { setNotice(null); act('now') } }, busy === 'now' ? t('syncBusy') : t('syncNowLabel'))
        : null,
    ),
    notice !== null ? createElement('div', { className: 'bt-banner', style: { marginTop: 8 } }, notice) : null,
    createElement('p', { className: 'bt-sub', style: { marginTop: 8 } }, t('syncScopeNote')),
  )
}

/** 设置卡页签键（DESIGN.md §4 设置卡页签：命令速览 / 支持矩阵 / 开关语义 / 换机）；数组顺序即方向键遍历序 */
type SettingsTab = 'cmds' | 'matrix' | 'sem' | 'sync' | 'env'
const SETTINGS_TABS: readonly SettingsTab[] = ['cmds', 'matrix', 'sem', 'sync', 'env']

export function Panel({ t, locale, navigate, slim }: { t: Translate; locale: LocaleRuntime | undefined; navigate: (sessionId: string) => boolean; /** true = 工作台面已挂进会话输入区上方，设置卡只留设置与指引（座位注册失败时降级为 false 内嵌工作台） */ slim: boolean }): ReturnType<typeof createElement> {
  useLocaleSync(locale)
  const { state, setState, error, setError, reload, generationRef } = useTakeoverPolling()
  // 每家开关的操作中态（矩阵行级禁用）
  const [busy, setBusy] = useState<string | null>(null)
  // 新手 FAQ 显隐（头行 [?] 按钮切换，默认隐藏不占行）
  const [showHelp, setShowHelp] = useState(false)
  // 设置卡页签：默认停在命令速览；三面板常驻挂载、hidden 切换（切页不丢矩阵开关的操作中态，禁止长滚动）
  const [tab, setTab] = useState<SettingsTab>('cmds')
  // tab/panel id 前缀：同页多实例不撞 id，aria-controls / aria-labelledby 才能准确互指
  const uid = useId()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const tabsRef = useRef<HTMLDivElement | null>(null)

  const toggle = (name: string, enabled: boolean): void => {
    setBusy(name)
    const gen = ++generationRef.current
    void post<{ ok: true; state: TakeoverState }>('/dsh-takeover/provider', { provider: name, enabled })
      .then((r) => {
        if (gen !== generationRef.current) return
        setState(r.state); setError(null)
      })
      .catch((e: unknown) => {
        if (gen !== generationRef.current) return
        setError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => { setBusy(null) })
  }

  const tabId = (k: SettingsTab): string => `${uid}tab-${k}`
  const paneId = (k: SettingsTab): string => `${uid}pane-${k}`
  const tabLabel: Record<SettingsTab, string> = { cmds: t('tabCmds'), matrix: t('tabMatrix'), sem: t('tabSemantics'), sync: t('tabSync'), env: t('tabEnv') }
  // WAI-ARIA tabs 键盘流：←/→ 循环、Home/End 首尾；选中即切面板，焦点随之移动（roving tabindex）
  const onTabsKeyDown = (e: { key: string; preventDefault: () => void }): void => {
    const i = SETTINGS_TABS.indexOf(tab)
    const n = SETTINGS_TABS.length
    const next = e.key === 'ArrowRight' ? SETTINGS_TABS[(i + 1) % n]
      : e.key === 'ArrowLeft' ? SETTINGS_TABS[(i - 1 + n) % n]
        : e.key === 'Home' ? SETTINGS_TABS[0]
          : e.key === 'End' ? SETTINGS_TABS[n - 1]
            : undefined
    if (next === undefined) return
    e.preventDefault()
    setTab(next)
    tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus()
  }
  const pane = (k: SettingsTab, ...body: Array<ReturnType<typeof createElement> | null>): ReturnType<typeof createElement> =>
    createElement('div', {
      key: k,
      id: paneId(k),
      className: `tk-pane${tab === k ? ' tk-pane-on' : ''}`,
      role: 'tabpanel',
      'aria-labelledby': tabId(k),
      hidden: tab !== k,
    }, ...body)

  return createElement('div', { className: 'bt-panel', ref: panelRef, style: themeVars() },
    createElement('style', null, CSS),

    // 设置卡本体（DESIGN.md §4 / 原型窗口 2）：自铺近黑画布的指挥台块；--bt-* 行内恒走暗轴
    // （浅色宿主页里不翻白，同工作台内嵌处理）。头行 = 标识 + 分段器 + [?]/刷新；下接三段页签面板
    createElement('div', { className: 'tk-set', style: themeVars(true) },
      createElement('div', { className: 'tk-set-head' },
        createElement('span', { className: 'tk-set-logo', 'aria-hidden': true, dangerouslySetInnerHTML: { __html: ICON_SVG } }),
        createElement('span', { className: 'tk-set-text' },
          createElement('div', { className: 'tk-set-title' }, t('appTitle')),
          createElement('div', { className: 'tk-set-sub', title: t('appSubtitle') }, t('appSubtitle')),
        ),
        // 分段器（3px 内距容器 + 7px 圆角页签，选中品牌渐变）：button[role=tab] + aria-selected/aria-controls
        createElement('div', { className: 'tk-tabs', role: 'tablist', 'aria-label': t('tabsAria'), ref: tabsRef, onKeyDown: onTabsKeyDown },
          ...SETTINGS_TABS.map((k) => createElement('button', {
            key: k,
            id: tabId(k),
            className: 'tk-tab',
            type: 'button',
            role: 'tab',
            'data-tab': k,
            'aria-selected': tab === k,
            'aria-controls': paneId(k),
            tabIndex: tab === k ? 0 : -1,
            onClick: () => { setTab(k) },
          }, tabLabel[k])),
        ),
        createElement('span', { className: 'tk-set-acts' },
          createElement('button', {
            className: `bt-btn bt-btn-xs${showHelp ? ' bt-chip-on' : ''}`,
            type: 'button',
            // 同浮层 [?]：打开时把帮助卡滚进视口，长页面里否则看不见变化
            onClick: () => {
              const next = !showHelp
              setShowHelp(next)
              if (next) {
                window.setTimeout(() => {
                  panelRef.current?.querySelector('[data-help-card]')?.scrollIntoView({ block: 'start' })
                }, 0)
              }
            },
            'aria-label': 'help',
            title: t('helpTitle'),
            style: { minWidth: 26 },
          }, '?'),
          createElement('button', { className: 'bt-btn', type: 'button', onClick: reload, disabled: busy !== null }, t('refresh')),
        ),
      ),
      error !== null ? createElement('div', { className: 'bt-banner bt-banner-err' }, error) : null,

      // 命令速览：数据源不变（/handoff · /inbox · /resume-*），mono 键 + 说明文案
      pane('cmds',
        createElement('div', { className: 'tk-pane-lead' }, t('cmdBadge')),
        createElement(CommandsGrid, { state, t }),
      ),
      // 支持矩阵（二十三家读取器）
      pane('matrix',
        state !== null
          ? createElement(ProviderMatrix, { rows: state.providers, busy, onToggle: toggle, t })
          : createElement('div', { className: 'bt-sub' }, t('loading')),
      ),
      // 开关语义：开关行为 + 状态 pill 口径（绿支持 / 黄待确认 / 黄不可用）
      pane('sem',
        createElement('div', { className: 'tk-sem' },
          createElement('p', null, t('noteBody')),
          createElement('p', null, t('noteBodyPending')),
          // 0.27 功能12：概念渐进披露——四态/tombstone/T8/三态裁决的二级「为什么这么标」
          // 收进 details（默认收起）；首屏 DOM 不出现这些术语（守卫断言见 progressive-disclosure
          // spec），解释口径与 README 逐句一致（词典键注释附 README 对应节）
          createElement('details', { className: 'bt-note', style: { marginTop: 8 } },
            createElement('summary', null, t('semWhyTitle')),
            createElement('div', { className: 'bt-note-body' },
              createElement('p', null, t('semWhyStates')),
              createElement('p', null, t('semWhyVerdict')),
              createElement('p', null, t('semWhyTombstone')),
              createElement('p', null, t('semWhyT8')),
            ),
          ),
        ),
      ),
      // 换机（0.2.0）：卡同步状态一目了然 + 仓库地址启用 + 立即同步
      pane('sync',
        createElement(SyncCard, { t, status: state?.syncStatus, setState, setError, generationRef }),
      ),
      // 环境备份（0.2.0 wave2）：全家桶加密备份 + 预演还原 + 回滚；0.26 snapshot 接线附升级保险旁证
      pane('env',
        createElement(EnvPane, { t, backups: state?.envBackup?.backups ?? [], reload, setError, autoSnapshot: state?.envBackup?.autoUpgradeSnapshot }),
      ),
    ),

    // 工作台去留（页签外常驻，不留死入口）：宿主 0.2 右侧栏/composer 挂载时（slim）一行指引指向
    // 输入框「接力」按钮；老宿主（座位缺席）降级内嵌工作台——收件箱概览在其收件箱视图，行为与旧版一致
    slim
      ? createElement('div', { className: 'bt-card' },
          createElement('div', { className: 'bt-sub' }, t('settingsPointer')),
        )
      : createElement(WorkspaceBody, {
          t, locale, navigate, chrome: false,
          // 命令面板「打开设置」（0.27 功能9）：内嵌时设置卡就在本卡——回到速览页签并滚到卡头
          onOpenSettings: () => { setTab('cmds'); panelRef.current?.scrollIntoView({ block: 'start' }) },
        }),

    // 新手帮助 / FAQ（头行 [?] 按钮切换，默认隐藏不占行）
    showHelp ? createElement(HelpCard, { t }) : null,
  )
}

export function apply(ctx: Context): void {
  // 防御：宿主若没有 slots 服务（SlotRegistry 形态不符）只告警降级，
  // 不把整个客户端插件树拖崩。
  const slots: unknown = ctx.slots
  if (
    slots === null || typeof slots !== 'object'
    || typeof (slots as { inject?: unknown }).inject !== 'function'
    || typeof (slots as { register?: unknown }).register !== 'function'
  ) {
    console.warn('[dsh-takeover] 宿主未提供可用的 slots 服务（需要 @deepseek-ai/dsh-client-ui-renderer），设置卡跳过挂载')
    return
  }
  // 工作台挂载面：composer 卡内部的 conversation.input.overlay 座位（浮动条目，
  // 与消息反馈对话框同座）。与设置卡同走 slots 服务。注意时序：本插件在 profile
  // bundle 序里先于 web-app 激活，apply 时点该座位可能尚未声明（实测 inject 会抛）
  // ——用 ctx.effect 延后到启动完成再注册，另加 3s 重试兜底。始终失败（老宿主座位
  // 缺席）→ chipReady 保持 false → 设置卡内嵌工作台，行为不倒退。
  let chipReady = false
  const registerChip = (): void => {
    if (chipReady) return
    try {
      // 绑定后调用：slots 服务对象经属性访问现取（getter），把方法抽成局部函数
      // 再调用会丢 this（实测 TypeError: Cannot read properties of undefined
      // (reading 'ctx')）——必须 bind 或直接以方法形式调用。
      const injectSeat = (ctx.slots.inject as (this: unknown, name: string, fn: (...args: unknown[]) => unknown, label?: string) => void).bind(ctx.slots)
      const registerSeat = (ctx.slots.register as (this: unknown, metadata: Record<string, unknown>, body: (...args: unknown[]) => unknown) => unknown).bind(ctx.slots)
      // session 级座位把 sessionId 递给注入方（位置参数）与渲染体（标准 props）——
      // 两处形态都防御式接（老宿主不给 → undefined → 交接出去卡走复制路径）
      const sessionIdOf = (arg: unknown): string | undefined => {
        if (typeof arg === 'string' && arg !== '') return arg
        if (arg !== null && typeof arg === 'object') {
          const v = (arg as { sessionId?: unknown }).sessionId
          if (typeof v === 'string' && v !== '') return v
        }
        return undefined
      }
      injectSeat('conversation.input.activity', (injectSession?: unknown) => registerSeat(
        { name: 'conversation.input.activity', id: 'dsh-takeover' },
        (...seatArgs: unknown[]) => {
          const chipT = makeT(ctx)
          const sessionId = sessionIdOf(seatArgs[0]) ?? sessionIdOf(injectSession)
          return createElement(ComposerChip, { t: chipT, locale: resolveLocale(ctx), navigate: uiNavigatorOf(ctx), sessionId })
        },
      ), 'dsh-takeover: takeover composer chip')
      chipReady = true
      ;(globalThis as { __tkRegLog?: string[] }).__tkRegLog?.push(String(new Date().toISOString().slice(11, 19)) + " chip-ok")
    } catch (e) {
      const msg = e instanceof Error ? (e.stack ?? e.message) : String(e)
      ;(globalThis as { __tkRegLog?: string[] }).__tkRegLog?.push(String(new Date().toISOString().slice(11, 19)) + " chip-fail: " + msg.slice(0, 160))
      console.warn('[dsh-takeover] takeover chip registration failed; settings card keeps the work zones', e)
    }
  }
  const effectFn = (ctx as unknown as { effect?: (fn: () => void, label?: string) => void }).effect
  // 座位声明时机跟随宿主 SPA 视图：welcome 态（session-maybe）不声明 session 座位，
  // 进入会话视图才声明——固定 3s 单次重试会在 welcome 上失败后永不再试（0.25 真机
  // 实测翻车点）。改为 5s 间隔重试直至成功（上限 24 次 ≈ 2 分钟，覆盖慢 SPA）。
  const registerChipWithRetry = (): void => {
    registerChip()
    if (chipReady) return
    let attempts = 1
    const timer = (globalThis as { setInterval?: (fn: () => void, ms: number) => unknown }).setInterval?.(() => {
      if (chipReady) {
        ;(globalThis as { clearInterval?: (t: unknown) => unknown }).clearInterval?.(timer)
        return
      }
      attempts += 1
      registerChip()
      if (chipReady || attempts >= 24) (globalThis as { clearInterval?: (t: unknown) => unknown }).clearInterval?.(timer)
    }, 5000)
    void attempts
  }
  if (typeof effectFn === 'function') {
    effectFn.call(ctx, registerChipWithRetry, 'dsh-takeover: takeover chip registration')
  } else {
    registerChipWithRetry()
  }
  ctx.slots.inject('settings.section', () => ctx.slots.register(
    {
      name: 'settings.section',
      id: 'dsh-takeover',
      order: 42,
      // rc.x 设置渲染器对 label 以函数形态调用取导航文案（对照 agent-preset）——
      // 字符串形态会在渲染时抛错，整卡静默不渲染
      label: () => makeT(ctx)('appTitle'),
    },
    () => {
      const t = makeT(ctx)
      return createElement(PanelBoundary, {
        t,
        children: createElement(Panel, { t, locale: resolveLocale(ctx), navigate: uiNavigatorOf(ctx), slim: chipReady }),
      })
    },
  ))
}
