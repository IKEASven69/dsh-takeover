import test from 'node:test'
import assert from 'node:assert/strict'
import {
  escHtml, renderDecisionStrip, renderTeamPanel, renderDeviceConsole, renderDriftBlock, renderV3Console,
} from '../src/v3-view.ts'

test('escHtml：全量转义五个特殊字符', () => {
  assert.equal(escHtml(`<a href="x">&'`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;')
  assert.equal(escHtml(null), '')
  assert.equal(escHtml(undefined), '')
  assert.equal(escHtml(42), '42')
})

test('renderDecisionStrip：critical 档含紧急文案与数据属性', () => {
  const html = renderDecisionStrip({ ok: true, color: 'critical', basis: '水位已过交接线', signals: ['max-tokens', 'replace×3'], recommendHandoff: true })
  assert.match(html, /data-v3="decision"/)
  assert.match(html, /data-color="critical"/)
  assert.match(html, /紧急/)
  assert.match(html, /水位已过交接线/)
  assert.match(html, /max-tokens/)
  assert.match(html, /建议现在交接/)
})

test('renderDecisionStrip：ok 档建议继续', () => {
  const html = renderDecisionStrip({ ok: true, color: 'ok', basis: '余量充足', signals: [], recommendHandoff: false })
  assert.match(html, /可继续当前会话/)
  assert.doesNotMatch(html, /<ul/)
})

test('renderDecisionStrip：{ok:false} 回退不可得说明', () => {
  const html = renderDecisionStrip({ ok: false, error: '无会话座位' })
  assert.match(html, /data-v3="decision-unavailable"/)
  assert.match(html, /无会话座位/)
})

test('renderDecisionStrip：非法输入返回空串', () => {
  assert.equal(renderDecisionStrip(null), '')
  assert.equal(renderDecisionStrip(42), '')
})

test('renderTeamPanel：需人接管时显示紧急项与团队行', () => {
  const html = renderTeamPanel(
    { ok: true, needed: true, urgent: 'worker-3 等待审批', actionableCount: 2, readyCount: 5 },
    { ok: true, teams: [{ teamId: 'team-A', actionable: 2, readyCount: 5 }] },
  )
  assert.match(html, /需人接管 2/)
  assert.match(html, /就绪折叠 5/)
  assert.match(html, /最紧急：worker-3 等待审批/)
  assert.match(html, /team-A/)
})

test('renderTeamPanel：无数据时空态不编造', () => {
  const html = renderTeamPanel({ ok: true, needed: false, actionableCount: 0, readyCount: 3 }, { ok: true, teams: [] })
  assert.match(html, /当前无需要人接管的 worker/)
})

test('renderTeamPanel：双缺席返回不可用', () => {
  const html = renderTeamPanel({ ok: false, error: 'x' }, { ok: false, error: 'y' })
  assert.match(html, /data-v3="team-unavailable"/)
})

test('renderDeviceConsole：四分组渲染且标题转义', () => {
  const view = {
    ok: true,
    groups: {
      needsMe: [{ id: 'ho-a-xxx-1', title: '<script>alert(1)</script>', source: 'claude', updatedAt: '2026-11-24' }],
      mine: [], archived: [], stale: [],
    },
    otherDevices: 2,
  }
  const html = renderDeviceConsole(view)
  assert.match(html, /需要我接管（1）/)
  assert.match(html, /我已接管（0）/)
  assert.doesNotMatch(html, /<script>/)
  assert.match(html, /&lt;script&gt;/)
  assert.match(html, /他设备持有 2 张/)
})

test('renderDeviceConsole：兼容裸 groups（无 ok 信封）', () => {
  const html = renderDeviceConsole({ groups: { needsMe: [], mine: [], archived: [], stale: [] } })
  assert.match(html, /data-v3="devices"/)
  assert.match(html, /需要我接管/)
})

test('renderDriftBlock：报告文本二次转义零注入', () => {
  const html = renderDriftBlock({ ok: true, text: '新增 <b>x</b> & y' })
  assert.match(html, /data-v3="drift"/)
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt; &amp; y/)
  assert.doesNotMatch(html, /<b>/)
})

test('renderV3Console：汇总多路数据', () => {
  const html = renderV3Console({
    decision: { ok: true, color: 'warn', basis: 'b', signals: [], recommendHandoff: false },
    team: { attention: { ok: true, needed: false, actionableCount: 0, readyCount: 0 }, merged: { ok: true, teams: [] } },
    devices: { ok: true, groups: { needsMe: [], mine: [], archived: [], stale: [] } },
  })
  assert.match(html, /data-v3="console"/)
  assert.match(html, /data-v3="decision"/)
  assert.match(html, /data-v3="team"/)
  assert.match(html, /data-v3="devices"/)
})

test('renderV3Console：空 parts 仍产出容器', () => {
  assert.match(renderV3Console({}), /data-v3="console"/)
})
