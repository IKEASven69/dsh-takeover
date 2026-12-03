# Changelog — dsh-takeover

## [0.30.0] — 2026-12-01

> 本版把工作台体验打磨与协议层两批改动合并发布，版本号由 0.26.0 直接升到 0.30.0。全程不新增工具名、不新增依赖，外部 harness 的会话存储零写入。
> 定稿日 2026-12-01；发版前 1380 tests 全绿、`npm pack --dry-run` 清单干净。

全程守住：不新增工具名（闭集 7 名）、不新增 npm 依赖、`handoff: 1` 卡面协议只加字段不改语义（新字段一律走 extras）、外部 harness 会话存储零写入（T8 硬线）、zh/en 文案同加、辅助面 fail-open 绝不拦真实动作。失败原因码闭集终态 35 码（含回灌新增的 REPLY_STOPPED / REPLY_STATUS_UNREADABLE 两码）。

### 协议地基与卡面语义字段

- **handoff-schema conformance 兼容性套件**：为 `src/handoff-schema.ts` 建兼容性套件——新增 `tests/handoff-schema-conformance.spec.ts`（67 用例：六段卡 v1 解析/序列化/校验/diff roundtrip 矩阵、golden 字节冻结、四向适配器跨格式往返与七类已知失真清单、HANDOFF_LIMITS 逐项贴边越界闭集、非对象/怪对象/注入串/循环引用/原型污染敌意闭集）与 `tests/golden/handoff/` 七个中性虚构 golden 文件。
- **信任与时效随卡**：`extras.trust`（candidate|verified|disputed|superseded）+ `validUntil`（ISO 串/epoch 毫秒）+ `evidence[]` 数据面（闭集/解析/conformance）+ absorb 闸只落 verified，其余逐条如实记 refused 原因；validUntil 已过期拒绝（口径与 reply.ts parseTimeMs 同：解析不出不瞎判）；字段缺席 = 旧卡零破坏。
- **跨 agent 通信元数据**：`returnTo` / `accepts` / `returns` / `priority` / `timeout` 进 extras——AgentCommMetaV1 规范形态 + AGENT_PRIORITIES 闭集 + parseAgentCommMeta 解析 + conformance（priority closedSet、returnTo traversal、timeout 正数、accepts/returns 字符串）；字段经既有 extras 通道随卡旅行、round-trip 钉死。
- **浏览器现场元数据**：`extras.browserScene = {sites:[{site,confidence(certain|likely),handbackNote?}],note?}`，白名单解析；红线硬实现——cookie/凭据形态键（cookie/session-token/authorization/bearer/password/secret/api-key）一律剥离且值绝不回显，conformance 对凭据键标 closedSet 红线违规；纯静态读取不驱动浏览器。
- **记忆治理签收策略**：`extras.governance = {contributor,consumer,reviewBeforeInject,memoryVersion,sources}`——contributor/consumer 分离、reviewBeforeInject=true 时 absorb 拒绝机器直落、consumer 与目标键/族不符拒绝（''/any/* 不限）、版本+来源可审计；只做签收策略字段与 absorb 过滤，零新存储。生产端：pushMemoryCard 恒章 governance（contributor=来源 agent 去重、memoryVersion=快照时刻、sources=来源路径，全派生自扫描事实不虚构）。

### 失败原因码与 dry 预演引导

- **失败原因码 + dry 预演引导**：①失败原因码——FAIL_CODES 闭集（33 码，含计划点名的 NO_COMPACTABLE_RANGE / PATCH_TOO_LARGE / SIGNATURE_MISMATCH / GIT_CONFLICT / TOKEN_METER_UNAVAILABLE）+ failValue/normalizeFailCode（闭集外归 UNKNOWN 且 error 原文随行=上下文）+ 四个边界归类器（sync/env/triage/gate），寄存（pushHandoff/pushConfigCard/密钥闸/空壳闸）、取件（inboxLoad/Show/List/History/回读四态/triage/v3 只读动作）、同步（handoff_sync 全 action）与 server 端点（takeover/send/lifeboat/sync/env-backup/memory-push/dismiss/pin/unpin/restore）每条失败路径返回值带非空 code；降级码 PATCH_TOO_LARGE/TOKEN_METER_UNAVAILABLE/SIGNATURE_MISMATCH/GIT_DRIFT 随成功结果的 warnings 带出；渲染面按 code 从词典出人话文案；zh/en 人话文案集中 `src/locales.ts` 新增独立节（failcode_ 前缀，33×2 键 + failCodeText 取词函数）。②dry 预演引导——`handoff_push` 新增 dry 参数（不新增工具名）：pushHandoffDry 与真实寄存完全同管线（同兜底/同密钥闸/同空壳闸/同物质层采集），零落盘（不写卡/信封/补丁、不生成签名密钥、不跑 hippo CLI、不记 lifecycle），返回「本来会写什么」逐文件三态预告（将新建/将覆盖/将相同，覆盖行带 existingSha256/existingBytes 明示覆盖掉什么）+ 条件性写入说明（hippo 侧车不预演、缺签名密钥时真实寄存会生成 `.signing-key.json`）；补丁边车计划 planPatchSidecar 与 writePatchSidecar 逐行同口径、由 spec 三形态（plain/gzip/分块）对照验证等价；首次使用引导（dryGuide/pushGuideFirstUse，zh/en）随 dry 结果恒带、随真实寄存在收件箱全空时返回；lifeboat 端点透传 dry（预演救生艇抢出）；「无任何自动切会话路径」经会话控制器间谍测试确认：lifeboat dry/preview/确认与 handoff_push 工具位 dry/真实寄存全程零 create/rename/prompt 调用，建会话只存在于用户显式点击的 POST /takeover。

### 回灌、续接与撤销

- **回灌**：新建 `src/reply.ts` 纯函数面（载荷构造/幂等去重/失败三态/fail-closed 投递闸/统一状态六态推导/控制器最小面），`handoff_inbox` 挂 action=reply、server 挂 POST `/dsh-takeover/reply`，投递只走宿主 dsh-api-session-controller 的 prompt RPC（绝不直接写任何会话存储）；目标会话被用户手动停止时拒投并如实提示、confirm:true 显式动作才可打断，状态/日志读不出一律不投（fail-closed，对齐 auto-continue 用户 stop 优先语义）；码表扩 REPLY_STOPPED / REPLY_STATUS_UNREADABLE 两码并 zh/en 同加；统一状态走返回值 extras。
- **两条续接路径**：`handoff_inbox` 新增 action=clear-continue（原地清空续接：confirm 两步强制 + 先落卡回退锚点 + fail-closed 会话闸/stop 优先 + 不可逆文案明示）与 action=continue-new（新会话注入：控制器 create→rename→prompt RPC 投递取件指令 + relay 溯源 + 台账留痕），均挂既有工具 action、零新工具名。
- **push 全链路撤销 + 留痕**：`handoff_push` 新增 undo/undoConfirm 参数（两步强制回滚该次寄存写入 pending/ 的全部 `<id>.*` 随卡文件并落 undo 台账行）；每次真实寄存成功自动落 kind=push 台账行——`v3/undo.jsonl` 台账复用 v3-store 形态（tmp+rename 原子追加、8MB 尺寸闸、坏行跳过、fail-open）。

### 签收状态机与团队/跨设备只读面

- **轻量签收状态机**：ack→submit(refs 必填)→verify/reject→close 四态闭集，不能自验自己；纯函数进新模块 `src/ackflow.ts`，持久化进 `src/v3-store.ts` 台账族第 4 员 ackflow.jsonl，server 接线既有只读端点族新 action GET `/dsh-takeover/v3/ack` 展示状态（本版只有读端点，尚无写入入口）；止步于卡生命周期，不做任务运行时。
- **团队桥/跨设备只读面**：v3/team 与 v3/devices 两只读端点消费真实台账（v3-store loadTeamStates/loadDeviceStates × team-bridge needsHumanAttention/mergeTeamStates × cross-device renderDeviceInbox）；本版补上面板消费面：WorkspaceBody 收件箱体内的 TeamDeviceBlock 懒加载块（设置卡 Panel 内嵌同一 WorkspaceBody，面板/设置卡两面同盖），展开即拉 GET v3/team + GET v3/devices 真实台账，只读呈现：团队 worker 状态卡（状态闭集徽标/worker/角色/自述问题/最紧急置顶/ready 折叠计数）+ 设备签收四分组（需要我接/我已接逐卡行，已归档/已失效与他设备计数不隐藏）；v3/team 响应新增 drafts 字段（需人 worker 逐条过 workerStateToCardDraft 翻译成六段交接卡草稿，翻译失败如实 draftSkipped 计数不编草稿）；zh/en 文案同加 22 键；纯只读零 button（不造编排内核、不做推送网关、无任何接管/签收写侧）。

### 救生艇 2.0 与记忆漂移审计

- **救生艇 2.0 接线**：新建 `src/recovery-card.ts` 组合层，把 lifeboat2 的 detectCrashSignals / verifyChecksum / buildRecoveryPlan 接进预警链——contextHealth 预警态（warn/critical）或取件核验异常（lifecycle stage=pickup 三闭集理由 drift_mismatch/git_unavailable/sig_tampered）时按需产出可操作恢复卡（崩溃信号+规范快照含确定性 checksum+可选校验比对+四步指引），挂既有 GET state（`?recovery=1` 展开 state.recoveryCard）与 GET v3/decision（响应附 `.recovery`）两个既有展开位，不新增端点名/工具名；面板决策条随响应渲染恢复卡（zh/en 文案同加）；数据缺席一律显式 unknowns（事件流缺席→信号扫描未执行、无期望值→校验未比对、缺 repoUrl/ref→指引 blocked 步骤），绝不反推 usage/window 编造水位。
- **记忆漂移审计接线**：absorb（=记忆「恢复」动作）落盘后调 `src/memory-drift.ts` 的 auditDrift 出「新增/丢失/过时/矛盾/降级」五类 diff 清单，renderDriftReport 渲染 markdown 随吸收回执（renderAbsorb）与结构化结果（AbsorbResult.drift）带出。before = 卡内「建议加载」段条目（交接时快照随卡旅行——卡就是快照载体，不建任何新存储），after = 吸收后目标记忆文件条目（新增导出 memoryEntriesFromLines 逐行映射，key=行内容 sha256 与 absorb 去重哈希同口径，同键⟺同行）；行式记忆无条目级信任/时效元数据 → 矛盾/过时/降级结构性为空（如实空，绝不编）；审计失败缺省（fail-open 绝不拦吸收）；未执行（confirm 拒绝）不出审计；hippo-db 目标走引擎入库如实无 drift；markdown 超 16K 截断显示并如实打标（结构化 report 恒完整）。

### 抢救报告与导出模块

- **可视化抢救报告**：🛟 救生艇抢出成功后，面板就地呈现一份抢救报告——抢救前水位、抢出的六段、耗时（界面计时）、签名/校验状态、恢复四步指引与对账说明，并常驻边界句「仅救在场会话；宿主重启/会话关闭抢不出」。数据来自抢出成功响应新增的可选字段 `rescue`（水位快照 + 恢复计划，全 fail-open，取不到就不带该字段）；字段缺席时不渲染，原来的一行回执不变。报告只展示不执行：校验缺席写「未比对」、不编哈希，水位差值只表述为两份快照之间的跨机恢复对比，不当作抢出成效。
- **三个导出模块**（供其他插件或脚本 import；面板与工具内暂无入口）：`src/relay.ts` 额度接力数据面（`extras.relay` 契约、W1–W4 写回分档、接力卡六段）；`src/relay-writeback.ts` CLI 一行型写回（默认 dry；只有显式确认才启动外部 CLI，只投一句话、不写任何外部会话存储，未做实机验证）；`src/disk-bill.ts` 磁盘账单只读数据面（目录三态分类、会话署名、隔离计划与账单渲染；不扫盘、不删文件）。

### 工作台体验

- **操作回执统一横幅**：接管/寄存/救生艇/批量/签收/续接的成功与失败回执统一走 showNotice 一处，三色闭集（成功绿 bt-banner-ok / 失败红 bt-banner-err / 待确认黄 bt-banner-warn）全落 `--tk-*` token（新增 `--tk-err-soft`/`--tk-err-line` 补齐三色底纹描边，并把旧 `.bt-banner-err` 的裸 rgba 背景一并 token 化），8s 消失策略原样保留（常量化 NOTICE_TTL_MS=8000）；失败文案经纯函数 failBannerText 消费 locales failcode 节人话（zh/en 同取、原始 code 括注可对账、无 code 原文随行不编口径）；client 的 post() 边界把服务端稳定 code 挂上 Error 透传（消息口径零变化）；批量清空补上此前完全缺失的成功回执（如实报张数）。
- **概念渐进披露**：首屏（工作台默认收件箱视图 + 设置卡默认命令速览页签）不再出现内部术语——原 coverage 瓦片 title 属性里的「四态」（en 版 Four states）改写为白话并指向二级入口；四态/tombstone/三态裁决/T8 四族概念收进二级「为什么这么标」：①设置卡 pane('sem') 新增默认收起的 details 折叠块（semWhyTitle/States/Verdict/Tombstone/T8 五键，逐句对齐 README.md:49/51/87/53+65 口径），②HelpCard 新增 qa9 术语问答（guide 视图复用 HelpCard 同体覆盖）；zh/en 同加。首屏禁词守卫断言落在新 spec。
- **命令面板当「前门」**：Ctrl/⌘+K 从「只聚焦过滤框」扩成上下文命令面板——五视图切换（与导航轨同一 setView）/一键接管（ForeignBrowser 行钮经 registerTakeoverCommand 注册的同一 runTakeover 闭包，先切到浏览器视图让预检门与回执可见）/导出全部与导出 HTML 报告（导出菜单同一函数）/打开设置（Panel 内嵌时传入的真实入口；浮层无把手时命令如实缺席）；每项带数字快捷键标注（面板打开且未输入时数字直达，非空时数字照常进过滤词）；面板内 ↑/↓/Home/End 移选、Enter 执行、Esc 关闭且焦点归还唤出前元素，Esc 不漏给浮层壳（preventDefault+stopPropagation，与过滤框「有字先清空」同契约）；`/` 聚焦收件箱过滤框原行为不变。
- **键盘语法**：①G I/B/H/M/? 二键和弦跳五视图（gChordView 纯函数映射，1.2s 超时自动拆弦，非和弦键不吞不跳，可编辑元素一律放行）——与导航轨按钮同一 setView 不分叉；②J/K 在可见待取件卡间移动选中光标（PendingList 把滤后排序的显示序上报 onVisibleRows，低信息组折叠不入列，首尾循环，选中环走 `--tk-a-line` outline 不破投影闭集；卡是服务端定序文件无重排能力，移卡按 Linear 语法实现为光标选中）；③Enter 接管选中卡——与「一键取件」按钮同一入口、同一形参（POST mode=inbox + reference=选中卡 id），光标模式由 J/K 进入、鼠标点击退出；④兼容现有 ↑/↓（轨循环与面板内移选均不受影响）与 `/`；⑤菜单旁标快捷键：导航轨五项旁标 G 键位（含轨底手写的指南钮补齐 G ?）、光标行取件钮旁标 ↵；⑥? 速查表落指南视图 HelpCard（data-kbd-sheet，G 和弦/J K/Enter/`/`/⌘K/↑↓/Esc 七行）zh/en 全。
- **常驻占用环**：ComposerChip 旁 28px SVG 占用环（OccupancyRing 组件），chip 侧 30s 轻量轮询 GET `/state?sessionId=` 并复用 contextHealthOf 防御式读取——≥70% 黄（`--tk-warn`）、≥85% 红（`--tk-err`）、其余中性（`--tk-dim`），阈值与 host 半 contexthealth.ts 的 WARN_RATIO 0.7 / CRITICAL_RATIO 0.85 同源同值；点环=展开工作台并落处置动作（contextHealth.action 已给 lifeboat/deposit，经新 armAction prop 挂载即触发与预警条按钮同一 openPreview 入口的预览-确认模态——零落盘，取消零变化；普通 chip 开壳与所有关壳路径清 armAction 不误携）；无座位不挂载、老宿主（state 缺 contextHealth）/探测失败/level unknown/ratio 缺席一律不渲染（fail-open 不编占用）；色值全部走 `--tk-*` token（TK_TOKENS 就地展开，无裸色）。

## [0.26.0] — 2026-11-20

三波改动入册。**第一波**：五个工作流并行落地 + 集成接线——上下文预警、记忆蒸馏闭环、接力体检与延续回执、Gemini 写回扩展、teleport 调研；接线全部挂在实读核验的既有锚点上（不新增工具名、不新增端点、零新 npm 依赖）。**第二波**：收发件体验与总线体检扩展——收件箱置顶 / 正文过滤 / 弃置恢复、会话医生、升级保险快照、预警探针补路径 + 官方代价投影、蒸馏侧车 v2；本波新增 `pin` / `unpin` / `restore-archived` 三个面板端点与 `handoff_inbox` 四个 action（不新增工具名，仍零新 npm 依赖）。**第三波**：四个新功能模块进宿主面——接力总账（/ledger）、点名投递（/sendto）、接力年鉴（/almanac）、接管预检（preflight）+ 会话浏览器「运行中」筛选（需求缺口 hkkz9522#61 + context#266）；slash 技能注册面 25→28，新增 `state?ledger=1` 展开与 `preflight` 两个只读面板端点（不新增工具名，仍零新 npm 依赖）。

### 第一波 · 五工作流 + 集成接线

- **上下文预警触发器（contextHealth）**：新模块 `src/contexthealth.ts` 纯函数探针 `probeContexthealth`——主指标 = 事件流最后一条带 usage 的事件 ÷ 广告的 contextWindow（分子分母任一缺失 → `level='unknown'` 只报触发器与依据，绝不编比率；seeded/subagent 会话一律 unknown 降级，触发器只扫剔除继承前缀后的自有事件）；兜底触发器两条独立在册（turn/end `max-tokens` 计数、surfaceOp replace 计数双源取大）；阈值 WARN_RATIO=0.7 / CRITICAL_RATIO=0.85 出模块头常量（预研材料未给建议值，从宽宁误报不漏报，实测分布后调）。呈现走 state 主挂点：`GET /dsh-takeover/state` 接受可选 `?sessionId=`（救生艇同款会话查找），有参有会话时探针结果并入 `state.contextHealth`（无参请求响应零变化）；`handoff_push` 写侧旁证——warn/critical 随 PushResult 带出（`renderPush` 如实提醒）；工作台预警角标（导航轨黄/红徽标）+ 体检瓦片（比率取整百分比、悬浮给探针依据与建议动作）+ 预警条（critical → 「救生艇抢出」、warn → 「寄存本会话」按钮，POST 既有 `/lifeboat` 与 `/send` 端点，30s 轮询自动刷新）。
- **记忆蒸馏闭环（hippo）**：新模块 `src/distill.ts`——生产端 `produceSnapshot`（出卡成功即跑 `hippo export -f jsonl` 落 MEMORY_STORES 约定路径，子进程 env 钉 `HIPPO_DATA_DIR`＝三级解析结果；13 字段快照原样字节复制为 `<id>.hippo.jsonl` 侧车随卡落 pending/，超尺寸闸 oversize 留痕；CLI 缺席/导出失败/超时全 fail-open 两态文案不拦出卡，会话轴与记忆轴同享）；取件搬移 `consumeDistillSidecar` 挂 `inboxLoad`（与补丁 sidecar 同位，失败不拦取件、`hippoWarn` 如实附注）；弃置 `dismissPending` 固定扩展名枚举补 `.hippo.jsonl`（dismiss 后补吸收拿得到侧车）；`handoff_absorb target='hippo-db'` 从硬拒收升级为 confirm 两步 → `hippo import <archived>/<id>.hippo.jsonl`（takeover 侧按侧车 sha 记账幂等跳过，记账失败 fail-open；绝不写 zvec 引擎目录，T8 硬线不变；supersede 推翻链以 hippo 侧为准）。
- **接力体检 + 延续回执**：新模块 `src/flightcheck.ts`（出卡前对六段卡面自身做机器体检，三档章 `extras.flight = { verdict, ran_at, checks[] }`——四检查项 kind 闭集 file_ref/secret/skeleton/claim_cmd，claim 只登记 unverified 零执行；真实落盘卡卡面只有 cleared/cautioned 两档，cautioned 摘要并入读者警告段随卡持久化）与 `src/receipt.ts`（取件即回执：`generateReceiptCard` 程序化产出回执卡挂接力链——supersedes=源卡 id、父卡 remaining 自动继承，evidence 由取件时 verifyGit 产出四态直接落账；fail-open 硬纪律全链不拦取件，回执被拒时账本诚实缺省不编状态；回执卡被取件不再产出二次回执）。集成接线：体检挂 `pushHandoff` 两道闸之后（既有闸零改动；不加 `--run-claims` 执行面，移出 0.26）；密钥闸/空壳闸拒收路径同样体检，blocked 档诊断进拒收反馈与 lifecycle detail（无卡可落）；`inboxLoad` 取件成功即产出回执并记 lifecycle `continued`；`dismiss-pending` 路由落账 `abandoned`（闭集 +2 理由）；收件箱「历史」块按 `extras.receipt.for` 显「已延续/延续回执」标记（不新增页签）。
- **Gemini CLI 写回扩展（`handoff_env action=inject`）**：gemini 行补 skills 主名映射 `~/.gemini/skills/`（上游 Storage.getUserSkillsDir 主名；别名 `~/.agents/skills` 为发现侧兼容不写，项目级 `.gemini/skills/` 不做）；SKILL.md frontmatter 闸（上游 skillLoader 口径零依赖兜底行解析，放行集 ⊆ 上游可发现集，不合格整目录 skip 如实报告）；mcpServers 值消毒三条——`$VAR`/`${VAR}`/`${VAR:-DEF}` 按上游两级展开口径预解析成终态（settings 加载全对象 + MCP 连接期 env/headers 二次展开、Windows `%VAR%`；未定义且无默认整 server skip+报告），server 别名禁下划线（FQN 按首下划线切分），timeout 毫秒 number 形态；写回后按上游 settings.schema.json 实抓快照派生结构校验（增强非闸：不符只报告不拒写）。真机实测（gemini CLI 0.69.0 隔离安装+重定向 home）：inject 后 `gemini mcp list` 列出注入 server、`gemini skills list --all` 发现注入 skill（Location 指向注入路径）。claude/cursor/zcode/codex 行为零变化。
- **teleport 调研（spike，零接线）**：`src/teleport.ts` 纯函数桩（UUID 闭集消毒/命令组装/落盘探测四态 fail-open/发现对齐评估，27 测试）+ `docs/spike-teleport-0.26.md` 四问逐答（本机 claude CLI 2.1.220 实测：`--teleport` flag 被识别但 `-p` 链路静默失败，判「不可依赖」；本地会话 `~/.claude/projects/<munge>/<uuid>.jsonl` 规则证实；会话 id 自动化获取渠道不存在；压缩续接质量未实测）。0.26 只评估不接线，结论交付 0.27 决策。守门测试在报告缺席（CI 全新 checkout，报告属内部文档不入库）时显式 skip 并注明原因，不装通过也不误红；测试样例路径与会话 id 一律中性虚构，本机真实值零残留。
- **面板/路由面收尾**：`POST /dsh-takeover/takeover` 成功响应附全量 state（lifeboat/provider/sync 端点同款「免等 30s 轮询」，带座位 sessionId 时 contextHealth 随响应即时回显）；404 兜底文案补列 `send / memory-scan / memory-push`（既有缺口顺手修正）；新文案键 zh/en 双语同加（16 键）。
- 质量闸：全量门 `npm run check`（typecheck + 全量测试 + build）——**全量门绿，最终数以发布终验为准**（各波绝对计数不再写死，终验后统一回填）。第一波新钉——接力体检三态（cleared 章/cautioned 警告段合并/两闸拒收 blocked 诊断）、上下文预警旁证、state 路由可选 sessionId（无参零变化）、takeover 响应附 state、dismiss 落 abandoned、蒸馏侧车 dismiss/inboxLoad 真实链路（moved 与 move-failed）、hippo data-dir 第四态、客户端角标/瓦片/预警条/延续回执标记；既有「取件后 pending 清空」钉按取件即回执的新现实更新（源卡 tombstone 不重放语义不变，B 机回执卡作为新卡随 sync 正向回流）。

### 第二波 · 收发件 triage + 总线体检 + 升级保险

- **收件箱 triage 三件（inboxtriage：置顶 / 正文过滤 / 弃置恢复）**：新模块 `src/inboxtriage.ts`，三块能力全是 pending/archived 之外的**旁路层**——不改取件状态机、任何 IO 失败回规范值绝不抛出。**置顶**：`pins.json` 本机视图 sidecar（键=卡 id，封顶 500 超限丢最旧；卡被取件/弃置后读取时对盘面现实校验、失效条目顺手懒清理自愈，消费方零感知；键载入时过 id 消毒——含路径分隔符的条目直接丢弃，防 hand-edit 出穿越面）；**正文过滤**：`searchInbox(q, { includeBody })` 逐张 pending 卡读 .md 全文做大小写不敏感子串匹配（这个量级零索引线性扫、毫秒级，建倒排是负收益），命中行摘要（至多 5 行、每行截 160 字符），超 8MB 尺寸闸跳过的卡 id 进 `skippedOversize` 诚实暴露不静默漏；**弃置恢复**：`restoreFromArchived(id)` 按 dismissPending 同一扩展名枚举（含 gzip 分块名单）**反向**搬 archived→pending——pending 已有同名文件预检拒绝一次都不搬，成功写 lifecycle `restored` 正向回执（dismiss 落 `abandoned` 的逆操作对）。接线三面：`POST /dsh-takeover/pin` / `unpin` / `restore-archived` 三端点（sameOrigin 门 + POST 限定，404 兜底文案同步补列）；`handoff_inbox` 新增 `pin` / `unpin` / `restore` / `search`（`includeBody:true` 走全文）四个 action——不新增工具名；面板卡行置顶/取消置顶钮（置顶行浮到列表最前出徽标）、筛选行「含正文」开关（服务端全文检索，客户端元字段过滤不与其叠加）、历史块「恢复」钮；`state.pins`（懒清理后的有效置顶）与 `state.inboxQuery`（GET state 带 `?q=&includeBody=1` 时路由层展开，无参请求响应零变化）。
- **会话医生（sessiondoctor）**：新模块 `src/sessiondoctor.ts`——`~/.handoff` 是多写方共享总线，坏卡被读侧 fail-open 静默跳过、链断只有无痕容忍，总线上积累了什么损伤从没有面向人的体检出口。`scanStore` 一次性**只读**体检（绝不写盘/删盘/搬盘），检查闭集六类 kind：`corrupt` 损坏段（解析直接复用 core `parseCardLenient`、与读侧跳过规则逐条对齐——零口径漂移，core 会跳过的逐张点名，不冤枉能取的卡）、`shape` 形态（缺六段必备标题或缺 C4 必填字段——只违反生产义务不阻断取件，severity 恒 warn）、`orphan-sidecar` 孤儿侧车（信封/补丁/分块补丁/hippo 侧车找不到同名主卡；archived 滚动清理只滚 .md 不滚侧车，残留属预期产物降 info）、`chain-dangling` / `chain-cycle` / `chain-fork` 链异常（supersedes 指向在册不存在的 id / 成环含自环＝error——合法取件与回执流程不可能产生 / 一卡被多卡接替＝接力分叉）；分级 error（确定性破缺）/ warn（真实缺陷不阻断取件）/ info（预期滚动的审计残留），`ok:true` 即零发现、扫描自身降级如实进 notes 不冒充 ok。supersedes 数据源与仓库既有两通道同口径（卡面 extras 持久通道 + pending 信封兜底）。接线：buildState 每次现扫进 `state.doctor`（scanStore 承诺不抛，外层仍兜绝对意外字段缺省）；面板「总线体检」块**健康即安静**——有发现才出瓦片与按严重度分级的明细，notes 如实附注。
- **升级保险快照（envbackup）**：宿主升级是环境漂移的最大单点——插件激活即查宿主版本变化，版本变了自动打一份带 `auto-upgrade-` 标签的加密快照（独立保留策略只留最近一份；手动备份绝不动）。版本源 = `@deepseek-ai/dsh-app-boot` 的 `getDshRuntimeVersion()`（与宿主插件兼容闸对比同一值，随宿主升级自动前进；懒加载，宿主外环境回 null 诚实降级）。诚实三态 `created / same / skipped`：首跑只记基线不打快照（无基线不折腾）；版本相同什么都不做；版本变化但本插件无已存口令 → `skipped` 且基线**不推进**（口令永不落盘，THREAT-MODEL T7；绝不新增交互——口令就位后下次启动补打真正的保险，升级事件保持待办）；版本源不可读 skipped 绝不误打。fire-and-forget 不阻塞启动，与面板手动备份共用 env-backup 写队列串行（重 I/O 不并发）；结果三态旁证进 `state.envBackup.autoUpgradeSnapshot`；版本基线 envbackup-state.json 是本机记录、不入同步白名单（B 机不继承 A 机的版本基线）。
- **预警探针补路径 + 官方代价投影（contexthealth）**：真机瓦片「snapshotEvents/events 均 undefined」的根因是解绑调用丢 this——`snapshotEvents` 默认参数读 `this.seq`，裸调用必抛。在既有两路径之后追加两条真机可达路径：同一官方 API 的绑定重试 `snapshotEvents.call(session)`（真机实测：解绑必抛、绑定 OK 且返回冻结快照）与末位兜底 `session.log` 内部数组（非正式面，basis 注明来源）；分母 `requestContext` 在真机同样解绑必抛，追加绑定重试后才点亮。既有路径原样保留，typeof 防御 + fail-open 分级不变；上游已标 @deprecated 的 API 不在 basis 里说成长期承诺。另接可选官方代价投影：集成面防御式取宿主 `ctx.root?.tokenMeter`，在位时直读 `tokenMeter.contextPressure(session)`（`pressureTokens` / `contextWindow`；`projectedTokens` 官方方法面暂不返回，防御性读取、缺席不编）——官方明言投影是 user-facing reference，故只作参考字段呈现**绝不参与分级**；tokenMeter 缺席/方法缺席/调用抛错/返回无数值 → 投影字段缺席，basis 如实写「代价投影不可达，未接入」，不可达就说不可达，**绝不自算投影**。
- **蒸馏侧车 v2（distill）**：`<id>.hippo.jsonl` 侧车升级格式 v2——文件头 meta 行（`{meta, version:2, at, entries, workspace?}`，**不带 text 字段**：对 hippo import 与 takeover 读侧都是无害坏行，两侧消费者零升级）+ 条目级三新字段：`workspace`（归属，来自卡 cwd，缺省不带）/ `weight`（使用权重，由来源 strength 推导、缺省 1）/ `section`（四段账本标签 state / goals / dead_ends / next_step 闭集，可缺省）；条目行保留原 13 字段值级保真、来源 extra 不丢不重排；组装带防叠双头（再蒸馏产物剥旧头重造）。铁律**只动侧车格式**：六段卡面协议、幂等记账键（侧车 sha）、MEMORY_STORES 约定与 data-dir 解析零改动；读侧 v1/v2 双兼容（v1 无 meta 无新字段照常吸收，版本归属跟 meta 行、不虚构 v2 事实）。hippo 对 v2 的兼容性有实测背书：dsh-hippo 0.3.0 CLI 实测（临时 HIPPO_DATA_DIR，不碰真库）——meta 行 `line 1 skipped: missing text`、两条 v2 富集条目全数 created、退出码 0。
- 质量闸（第二波新钉）：收件箱 triage 三件（pins 三态与失效懒清理、restore 反向搬移与同名预检、正文过滤尺寸闸与 `skippedOversize`）、会话医生六类发现分级与 fail-open 降级、升级保险快照三态与基线保持（首跑不打 / 同版不动 / 无口令不推进）、探针补路径（绑定重试 / log 兜底 / 分母绑定重试）与代价投影诚实两态、侧车 v2 round-trip（值级不丢）与 v1/v2 混合总线双兼容；计数不写死——全量门绿档以发布终验为准。

### 第三波 · 四模块进宿主面 + 「运行中」筛选（集成接线）

- **接力总账（/ledger）**：新模块 `src/relayledger.ts` 纯函数聚合器——`readRelayRecords`（本模块新写的 relay/ 目录扫描读侧：`RelayRecordData` 形态防御式解析、坏文件 fail-open 跳过、`RELAY_SCAN_MAX` 防灌爆、（at,file）排序确定性）× 既有 `readLifecycleEvents` × 既有 core `listPendingReport`/`listArchivedReport` 三源 join 出 `{chains, zombies, counts, unjoined, window}`。链走卡面 `extras.supersedes` 持久通道（inboxHistory/sessiondoctor 同口径），父卡存在性按解析卡 ∪ 解析失败档基名判（坏 YAML 父卡照常挂链只标空标题骨架棒）；断链/成环/分叉账不断只标注；`supersedes` 非 SAFE_ID 不开盘上探测（防路径穿越探面）。僵尸 = scripts/attribution.mjs 既有口径（relay 有 pickup 记录 × 卡仍在 pending/），救生艇抢出目标卡（lifecycle `reason=lifeboat` 命中）区分标注不混普通僵尸口径；三源对不齐如实单列（`relay_pickup_no_card` / `lifecycle_no_card`）不硬归账；闭集计数只出原样 `X continued / Y abandoned / Z zombie（n=总棒）`——无百分比、无评分、无 rate 键（延续率评分是判死项）；隐私只含 id/标题/provider/时间；lifecycle 尾 500 窗口与单机口径（SYNC_GITIGNORE）标注自带，不取当前时刻。接线：`skills/ledger.ts` 确定性翻账指引（userInvocable）注册进 `skillRegistrations()`；面板「接力总账」懒加载块——`GET state` 带 `?ledger=1` 时路由层展开 `state.ledger`（inboxQuery 同款「无参请求响应零变化」扩展），计数行闭集原样呈现、空账本只出「账本还是空的」不编 0 表格。
- **点名投递（/sendto）**：新模块 `src/directed.ts`——`machine.json` 机器身份 sidecar（缺文件/坏 JSON/形态不符 fail-open 回 `os.hostname()` 且 console.warn 留痕；tmp+rename 原子写）+ `machine:` 寻址约定（`Card.to` 自由串上的消毒：非 machine: 前缀原样不碰，machine: 名 trim+小写+禁路径分隔符+空名拒；协议位零改动）+ `bucketOf` 三桶分组立约（mine=点名本机 / others=别机点名不冒领 / any=缺省或坏数据；坏数据归 any 绝不抛，本机名缺席时点名卡归 others 绝不误收）。接线：`skills/sendto.ts`（/handoff 纪律蒸馏 + `to=machine:<机器名>` 传参 + 回报三件事；在线握手与投递回执仍留 0.27——docs/需求调研-1119.md:31/:73 原裁定，本波只提前投卡本体，文案只说「已投递到同步」不得声明对方已收到）；`state.pending` 行带 `Card.to` 原样透传、`state.machineName` 进 state（machine.json，缺席按 hostname）；面板收件箱点名三桶——mine 浮列表最前出「点名给我」徽标、others 出「别机点名」徽标、「点名给我」筛选开关（有点名卡才出现，selfName 缺席=老宿主时整体不出现零变化）。客户端面的三桶判定落 `inbox-view.addressBucketOf`（host 半 directed.ts 带 node:fs/os，客户端包拖不起——按 flightcheck 局部净化先例同口径局部实现，两侧一致由对照矩阵测试逐案钉死）；`SYNC_GITIGNORE` 追加 `machine.json`（机器身份不入同步端点，两机同名互 claim 靠手工改名缓解并在文案如实披露）。
- **接力年鉴（/almanac）**：新模块 `src/almanac.ts`——`buildAlmanac` 四项聚合每项单源可对账：闭集理由直方图（全闭集在册、缺席计 0、自带「尾部 500 条」窗口标注）、救生艇抢出次数+目标列表（只含 id+at，detail 不进）、relay 非空 provider 去重（空串/缺席/纯空白如实不计入 distinct，坏文件计 unread）、archived 现场清点 .md 卡与侧车分开数（ARCHIVED_KEEP=50 透传）；`renderAlmanac` 确定性渲染（同输入同输出 byte 级，零数据机器出「这条总线还没有故事」诚实句）。只计数不评分；措辞守「这台机器」红线（lifecycle/relay 不随同步，机器本地事实，不得夸成全总线）；全文无卡正文/绝对路径/会话 id。链跳/分叉/成环统计唯一归属总账（assembleChains），年鉴=聚合直方图、总账=逐卡对账行的分工口径写死进头注，两模块互不 import。接线：`skills/almanac.ts` 按模块头立约模板新建（userInvocable）注册进 `skillRegistrations()`；`buildAlmanac`/`renderAlmanac` 进导出面。
- **接管预检（preflight）**：新模块 `src/preflight.ts`——`assessForeignTakeover` 五检查项闭集（`liveness` 最近活动三桶：近端/远端/缺时刻，24h 启发式阈值只分桶不断言运行状态；`integrity` ok:false 与空会话→wound，decline 唯一来源；`bulk` 只转述读取器原样观察值，文案无「预计/约/耗时/token」估算词（context #240 前车之鉴）；`scene` top15 涉及文件本盘存在性逐条列伤，探测抛错=未确认不编造两态；`reader` 读取器降级注记）→ 三档判定卡 `{verdict, checks[], wounds[], basis}`（`ready` 可直接接管 / `wounded` 带伤接管逐条列伤 / `decline` 建议放弃）；unknown 是 fail-open 缺省态只降级不升档；契约级绝不抛（坏输入/投毒 getter 均兜），零子进程零写盘。接线：新增 `GET /dsh-takeover/preflight?provider=&reference=` 只读端点（foreign_session_read show 规范值之后 assessForeignTakeover，读守卫与 session-preview 同级，规范值一律 200）；面板外部会话浏览器「接管」按钮前置闸——decline 拦停且 basis 呈给用户、wounded 浮伤待确认（逐条 wounds + 「仍要接管」确认放行 + 取消）、ready 直接放行且 checks 含 unknown 时 basis 附注经通知浮出不吞；端点缺席/异常按 fail-open 纪律放行并如实说明（预检绝不拦真实接管，不静默假装查过）。/resume-* 模板面不在本波接线（模型侧指引留待后续波次，判定面已完整可独立使用）。
- **会话浏览器「运行中」筛选**（需求缺口：hkkz9522#61「2 千会话里找运行中的不便」+ context#266 Running-only filter 两家独立同月提，docs/需求调研-1119.md:14）：外部家会话文件不携带运行标志、原生侧运行状态**不可知**——能拿到的唯一正向证据是「该外部会话被本机接管过，且承接它的宿主会话此刻还活着」（宿主 sessions 存活面 `list()` × `relay/<sessionId>.json` 溯源）。接线：`GET /dsh-takeover/sessions` 响应附 `runningIds`（`runningSourceIdsOf` 纯函数产出、`RUNNING_LIVE_MAX` 封顶、服务缺席/无 list/抛错=空集不编、ok:false 失败值不附）；浏览器「运行中」chip 按证据筛（有证据行出徽标，判定口径进悬浮：**绝不把「接管会话存活」夸成「正在运行」**，无证据会话不作任何断言）；字段缺席（旧宿主）→ chip 停用态如实「状态不可知」；筛选空结果出诚实横幅（只有「被本机接管且接管会话仍存活」可判，其余原生运行状态不可知）。
- 质量闸：全量门 `npm run typecheck` + `node --import tsx/esm --test tests/*.spec.ts` + `npm run build`——**全绿**（终数：tests **754** / pass **754** / fail **0**，2026-11-20 本机实测）。第一轮全量门曾 40 处失败，根因只有一个且已修：`tests/almanac.spec.ts` 的密钥形靶字面量完整落盘（`AKIA…EXAMPLE`），被 `pushHandoff` 补丁面吞进 untracked 文件扫描（tools.ts `augmentPatchWithUntracked`），把全仓一切无 cwd 推送误拦在密钥闸——takeover/tier2-demo/writeback/four-axes 等全部失败同此一根。修复照 `tests/takeover.spec.ts:486` 既有纪律：测试源码密钥串拼接构造（运行时值不变、字面量不完整落盘）；全仓 untracked 文件按 secretscan 全部高置信规则复扫零残留。本波新钉 `tests/integration-wiring.spec.ts` 18 条：三桶分组对照矩阵（directed.bucketOf ↔ inbox-view.addressBucketOf 逐案一致）、运行证据纯函数（封顶/缺证据跳过/attachRunningIds 三态）、`state?ledger=1` 展开（无参零变化 + 五键形状）、preflight 路由（decline 判定卡 + 读守卫 + 405 + 404 文案补列）、`PendingRow.to` 透传与 `state.machineName`、注册面 28 条闭集（tests/foreign.spec.ts 同步改钉：25→28）、点名徽标/筛选与老宿主零变化、运行中筛选与「状态不可知」停用态、预检闸三态 DOM（decline 拦停/wounded 待确认放行/ready 附注不吞/fail-open 说明）、总账块懒加载与闭集计数行与救生艇区分标注；工具名闭集 7 名不动（registration.spec 过跑确认）。

## [0.25.0] — 2026-11-16

读取器大扩容 + 写回最小闭环：外部会话面从九家推到二十三家（Tier 2 十四家），云端先立诚实的边界；产品第一次从只读转向受控写回。硬线不动摇——**外部 harness 的会话存储永不写**，写回仅限记忆/配置，且全部是显式授权动作（confirm 两步）、写前原物快照可回滚。THREAT-MODEL 新增 T8（写回面）。

- **Tier 2 十四家读取器**（总面二十三家，家数以 `src/providers.ts` 注册表为准）：
  - **jsonl 族四家**：kimi（`wd_<目录>/<会话>/agents/main/wire.jsonl` 事件流）、codebuddy（projects 下 cwd 转义目录一文件一会 JSONL）、qoder（Claude Code 同族主会话 JSONL）、kiro（`sessions/cli/<uuid>.jsonl` 事件流，伴生 `.json` / `.history` 不读）；
  - **sqlite/文件族六家**：copilot / devin / mimo 各家明文 SQLite（node:sqlite readonly 随开随关，列名探测自适应、探测不中如实报降级；mimo 应用目录名未完全核实、候选扫描全不命中时如实标注不可用），aider（项目根 `.aider.chat.history.md` 半结构化 markdown，解析尽力而为并以 note 标注），cline（VS Code 变体 globalStorage 的 `api_conversation_history.json`，ui_messages 不读），continue（`~/.continue/sessions` 索引 + 会话文件）；
  - **收尾四家**：qwen（`~/.qwen` tmp/ 与 projects/ 双布局）、antigravity（brain 目录 transcript.jsonl，跨端索引库只作 cwd 索引）、openclaw（新版 `openclaw-agent.sqlite` + 旧版 sessions/ JSONL 双形态，zstd 缺支持时压缩行跳过并如实降级）、goose（候选路径探测——路径按上游源码推导、未实机核实，全不命中时如实标注待社区确认，`HANDOFF_ROOT_GOOSE` 可直指）；
  - **双轴纪律照旧**：十四家全部只进读取器轴、不进交接目标轴（`OUTBOUND_TARGETS` 一家不加）。
- **注册表派生的新 resume 技能**：二十三条 `/resume-*` 规格全部从 `src/providers.ts` 注册表 map 派生（id / product / description / recoveryBoundary 一表出），消灭手抄数组的漂移面。
- **云端导出落盘通路**：约定 `<HANDOFF_HOME>/exports/<provider>/`——云端会话凡能导出成文件的，按该家本地记录的**原生格式**丢进子目录，读取器原样吃掉（复用既有文件系适配器，零新增解析面；`HANDOFF_EXPORTS` 可直指，`foreign_session_read` 与会话浏览器发现层自动并网）；支持矩阵该行显示 ☁ 导出计数；纯 SQLite 四家（zcode / copilot / devin / mimo）记录在库内、无可对齐的导出格式，诚实不参与。
- **卡链历史 UI**：收件箱视图新增「历史」块——懒加载 `/dsh-takeover/history` 回查 archived/ 已归档卡（id / 标题 / 停点摘要 / 接替链，时间正序），首次展开才拉、30s 轮询共享缓存。
- **接力账本继承**：`supersedes` 在场时新卡确定性继承父卡「还差什么」段前缀（零 LLM、2KB 截断原样并入、不总结不改写）；继承发生在密钥闸之前——父卡遗留里若藏着密钥照拦，不因拼接放行；前缀命中失败时诚实降级，行为与无父卡完全一致。
- **跨机演示脚本**：`scripts/demo-tier2.mjs`——合成 Kiro 会话 fixture → readers discover/parse → 蒸馏六段卡 → `syncNow` 跨机 → B 机取件断言 Turn / 六段齐全（断言不过非零退出，tests/tier2-demo.spec.ts 随全量守门）。
- **记忆写回 `handoff_absorb`**：把已取件（archived/）的 memory 轴记忆卡「建议加载」段条目写进目标 harness 的记忆文件。目标闭集 = MEMORY_SOURCES 的八条文件型记忆路径（AGENTS.md 族事实标准优先；hippo-db 是 zvec 引擎目录，明确拒收并回退指引 `hippo import`）。confirm 两步强制（先 `handoff_inbox load` 看卡、再 absorb 落盘，缺 confirm 一律拒绝并逐条回显计划）；追加前按条目 sha256 去重（已有内容不重写，重复 absorb 幂等 = 0 追加）；写前把目标原物快照进 `archived/absorb-backup/<id>-<target>.md`（同名快照不被覆盖）；tmp+rename 原子替换；写后记 `absorbed-write` 生命周期事件。
- **配置写回 `handoff_env action=inject`**（最小面：MCP servers 与 skills 两样，事实标准可映射）：把备份包内的 `.mcp.json`（`{ mcpServers }` 形态）与 `.agents/skills/**` 条目合并进目标 harness 对应配置。映射闭集 `INJECT_TARGETS`：claude（`~/.claude.json` 的 mcpServers + `~/.claude/skills`）、cursor（`~/.cursor/mcp.json`）、gemini（`~/.gemini/settings.json`）、zcode（skills 即 `~/.agents/skills` 事实标准目录）；codex 的 config.toml（TOML）语义不等价——明确不做。confirm 两步强制、逐条列出将写入什么；**只新增不覆盖**（同名 MCP server / 已存在 skill 文件一律跳过，同内容/冲突分开如实报告）；既有配置被改前原物快照进 `env-backup/restore-checkpoint-inject-*`（与 applyRestore 同款 checkpoint 布局，`action=rollback` 直接可回滚）；写后记 `config-injected` 事件。hooks / 权限 / 插件登记语义不等价，明确不做并如实标注。
- **备份范围补 `.mcp.json`**（category `mcp-config`）：备份清单从此携带用户级 MCP servers 事实标准配置（inject 的源条目）；新增 `readBackupEntryBlobs`（口令解密按谓词取包内条目原文，纯读不落盘）；skills 树排除 `.state/` 运行时状态目录（真机实测发现：A 机巡检状态不得跨机覆盖 B 机）。
- **生命周期闭集新增**：`absorbed-write`（记忆写回正向回执）与 `config-injected`（配置写回正向回执）——写回动作全部入账本。
- **文档**：README 双语补「支持面与分层承诺」表（Tier 1 无缝 = DSH + 原九家 / Tier 2 可接管 = 本期十四家，mimo 目录与 goose 路径诚实降级显式标注 / Tier 3 云端策略）、「写回」功能叙述（只读承诺措辞改为「读取零写入；写回仅记忆/配置且两步确认、原物可回滚」）；THREAT-MODEL 新增 T8（写回面：显式授权、闭集注册表、会话存储零写入硬线、快照可回滚与诚实残余风险）。
- 质量闸：新增 `tests/writeback.spec.ts`——confirm 缺省拒零写盘、去重幂等、快照回滚、多目标各留各账、**会话存储零写入全树指纹对账**（负向断言）、无映射家诚实拒绝；`tests/tier2-demo.spec.ts` 以子进程整跑 `scripts/demo-tier2.mjs` 守门（退出码 0、全链横幅在场）；typecheck 零错误、全量测试 **460** 全绿（2026-11-16 实测，`npm run check` + `npx tsc -p tsconfig.json --noEmit` 双跑确认）。

## [0.2.0] — 2026-11-12

四轴贯通完整版：会话 / 上下文 / 记忆 / 配置四轴协议内立约（各卡带 `axis`/`payload` 轴标记）、同走一根同步链跨机——「寄存 A 机、取件 B 机」从一句文档变成两条命令。卡同步走用户自己的 git 仓库（零存储凭据），环境备份是单文件加密包随同步走。

- **四轴 IR 立约**：卡片 extras 的 `axis`（session / memory / config）与 `payload`（files / distilled / manifest）协议内立约——会话卡、记忆卡、配置卡各归其位，取件方按标记决定「接着干 / 按条目吸收 / 先预演再落盘」；旧卡无标记按会话卡处理，round-trip 不丢。
- **repo 基线**：寄存时采集 origin / HEAD / 分支三元组进 `extras.baseline`，取件方按 clone → checkout → apply → 跑测试四步复原寄存现场（remote/head 拿不到如实降级为说明行，不写空壳假基线）。
- **上下文物质层**：未跟踪新文件（单件 <64KB）手拼新增 diff 随补丁走，超大/二进制只列清单；补丁超 512KB 先 gzip 压缩随卡、压缩后仍超则 480KB 分块 `.patch.NNN.gz`——最需要带走的时刻也带得走，取件侧按 gzip magic 自动解压重组，解压失败原样归档并如实警告。
- **救生艇**：设置卡「🛟」一键——上下文炸了模型吐不出工具调用时，`POST /dsh-takeover/lifeboat` 不经模型把当前会话事件流确定性抢出成卡（空壳闸按救生艇语义放行，密钥闸不旁路），同步已启用时自动 syncNow 推走；出卡记生命周期 `lifeboat` 事件留痕。
- **配置载荷卡**：`handoff_env action=card` 把最近一次备份的清单（path/category/sha256 + backupFile 指针 + bytes）写成 axis='config' 载荷卡寄存进收件箱——writeCard + 信封签名全套纪律，密文 blob 仍在 env-backup/ 随同步盘走，口令永不进卡。
- **记忆轴贯通**：记忆卡 `payload='files'` 立约随卡；引擎型记忆库（hippo 等）走通用 MEMORY_STORES 掏取契约——条目 JSONL 在场掏条目进「建议加载」段、缺席退回指引；取件即出「记忆已随卡注入」吸收回执（生命周期账本新记 `memory-absorbed`）。
- **卡链检索**：`handoff_inbox action=history` 按 project / cwd 回查 archived/ 已归档卡（id/标题/寄存时刻/停点摘要/接替 supersedes，时间正序尾 50 条）——接力链可溯，supersedes 走卡面 extras 持久通道。
- **provider 注册表收敛**：`src/providers.ts` 单一真源，消灭读取器名表/适配器映射/skill 规格四份平行表的漂移面。
- **换机上下文同步 `handoff_sync`**：设置卡「换机」页填一个私有 git 仓库地址即启用；`setup` / `now`（拉推一步到位）/`push`/`pull`/`status`。HANDOFF_HOME 即工作树：pending/archived 全部卡与机器信封 + 签名密钥 + 环境备份包随仓库走，机器本地记录（生命周期日志/取件溯源/插件开关）经 .gitignore 不入版本库。已消费的卡经 archived tombstone 不在另一台机器重放；合并冲突中止并诚实报错，本地文件原样保留。安全面：插件零存储凭据（userinfo 形态 URL 入口拒收），git 子进程超时硬杀 + 禁交互，仓库本地强制 autocrlf=false（卡字节是信封签名面）。state 路径零网络——30s 轮询不碰任何网。
- **环境备份/恢复 `handoff_env`**：DSH 全家桶（settings/插件登记五件套/会话库/智能中枢登记/~/.agents/skills/ZCode 用户层）打包单个 .dshenv 加密文件（纯 node 容器，scrypt+AES-256-GCM，口令永不落盘），随同步跨机。恢复三段纪律：`dry` 预演（新建/覆盖/相同三态 diff）→ `apply`（confirm 确认，被覆盖原物自动 checkpoint）→ `rollback` 一键回滚。凭据类文件只存在于加密包内；路径穿越硬闸；node_modules/缓存/日志排除（5.9G 压到 <60M）。
- **同步盘换机契约**：五条不变量钉死——Syncthing/OneDrive 冲突副本同 id 去重不幻影、原件已消费的迟到副本进可见拒收清单、半截文件拒收可见不塌收件箱、HANDOFF_HOME 链接目录全链穿透、消费即弃跨机不重放。
- **设置卡**：「换机」「环境」两枚新页签（五页签 + 方向键导航不变）；概览新增同步状态瓦片（落后数即待办）。
- **Windows 4 红清零**：vendor readers 陈旧链 bump（gemini 适配器落地本机）+ .gitattributes 全仓源码钉 LF + 文档断言行尾归一化。
- 质量闸：测试 **386** 全绿、typecheck+build 干净；双 home + 裸远端真 git 集成测试（换机六场景 + 四轴贯通全链）；THREAT-MODEL 新增 T7（环境备份面）并修订 T6（网络面唯一例外 + 救生艇无模型旁路）。

## [0.1.0] — 2026-11-02

首发版。功能面：九家外部会话读取器（claude / codex / opencode / zcode / pi / workbuddy / cursor / grok / gemini）、`handoff: 1` 协议收件环、信封机器签名、单卡忽略、记忆快照交接、接力工作台（导航轨 + 四全宽视图指挥台）。

- 文档：README 双语重写为场景驱动版——徽标 hero、三场景、30 秒安装与上手指南、工作原理速览、工具与命令参考。
- 质量闸：测试 327 全绿、typecheck + build 干净。

> 以下为版本号重置之前的旧线记录（部分版本带 `old-line/*` 标签），与上面的版本号不在同一条线上；重名的两个标题加了 `old-line` 前缀。

## [0.4.5] — 2026-11-01

指挥台版：浮层重排成导航轨 + 四全宽视图——收件箱概览瓦片化、设置卡三段页签化、`--tk-*` 语义 token 落地；设计宪法 DESIGN.md 首次引入，实现按其执行。

- **工作台导航轨 + 四全宽视图**：两栏拼盘废除，改为 148px 左导航轨（logo + 收件箱/会话浏览器/交接/记忆快照四视图 + 上手指南 + 版本徽标）+ 右侧全宽视图；四视图常驻挂载、display 切换保状态，视图头=标题 + 一句副标 + 过滤输入 + 视图级动作，视图内滚动、头部与导航轨常驻。
- **收件箱概览瓦片化**：统计胶囊升级为一行大数字瓦片（19px tabular 大数字 + 小标签 + 左缘 3px 语义色条）——待取件/已存档/可查证/信封/拒收五枚常驻，重复卡热态追加一枚，窄容器自动换行。
- **设置卡三段页签化**：一屏长滚动废除，改为分段器三页签（命令速览 / 支持矩阵 / 开关语义）；`button[role=tab]` + `aria-selected`/`aria-controls` + 方向键导航，[?] 帮助与刷新常驻卡头。
- **`--tk-*` 语义 token 落地**：表面/描边/文字/品牌渐变/状态三色全部收敛为 CSS 变量——一处引用一处定义，组件禁止裸色值，状态三色闭集映射全局唯一。
- **设计宪法 DESIGN.md 首次引入**：按 Google Stitch 九段约定固化指挥台设计系统，绑定纪律=改 UI 前必读、改设计先改本文件再改代码；本版实现按其执行。
- 质量闸：测试 **320** 全绿、typecheck+build 干净；构建产物徽标经 esbuild define 注入验证（`lib/client.js` 含 `v0.4.5`）。

## [0.4.4] — 2026-11-01

信用版：卡带上机器签名、收件箱装上「忽略」、读取器进到第九家——「诚实交接 + 最小惊扰」两条原则落到字节层。

- **信封机器签名**：首次 push 自动生成总线密钥 `.signing-key.json`（密钥同步域=信任域）；签名面=信封全字段+卡面 `cardSha256`——未持钥改卡面（信封原样）同样可检出。取件侧三态裁决 `ok / tampered / no-key`（跨信任域绝不误报篡改），篡改进死亡地图新理由 `sig_tampered`，取件渲染 🔐/🚨 行；未签名旧卡完全兼容。诚实边界：持全权者连密钥一起换防不住——总线文件的系统权限是最后防线。
- **pending 单卡忽略**：工作台卡行「忽略」按钮 + `POST /dsh-takeover/dismiss-pending` + `dismissPending`——卡/信封/patch 边车三件原样移入 `archived/`，id 消毒防路径穿越；全新总线无 `archived/` 时先建目录。
- **第九家读取器 Gemini CLI**：`/resume-gemini` + list/show 全链——JSON/JSONL 双格式、子代理嵌套、`.project_root` cwd 还原；图标走中性兜底；`OUTBOUND_TARGETS` 不加 gemini（交接目标与读取器两轴独立）。
- **记忆探测路径修正**：hippo-db 探测从遗留 `memory.db` 改到现役 zvec 位置（`~/.hippo` 系）——记忆快照 tab 在现部署下显示真实记忆库。
- **项目身份系统（会话浏览器）**：cwd 确定性哈希 → 十色板——项目筛选 chips 与会话行同源同色（彩色文件夹图标 + 选中态项目色描边 + 行首项目色左缘条 + 行内同色项目标），456 个会话的长列表滚动中「哪片是哪个项目」一眼可辨；空 cwd 归中性灰不占身份位。
- **交接目标图标化**：「交接给谁」八家目标补品牌图标（与来源 pills 同款），裸文字钮退场；任意 agent 用本插件品牌小标。
- **版本徽标自动化**：`v0.4.x` 徽标从 client.ts 手写常量改为构建期经 esbuild define 注入 package.json 版本——发版不再漂移（0.4.3 时代它停在旧值无人察觉）。
- **测试基建信用修复**：`tests/secret-gate.spec.ts` 三处 `pushHandoff` 缺 `{ dir: home }`——每次全量测试向真实 `~/.handoff` 泄漏一张骨架卡 + 账本拒收事件（历史残留卡的增长规律由此解释），修复后以「跑前跑后 pending 数与 lifecycle 行数双不变」验证；smoke-foreign 技能数断言跟上九家（10→11）；smoke-userflow 上总线隔离守卫（默认拒真实总线，`--allow-real-bus` 逃生）+ act5 文案纠偏。
- 质量闸：测试 **314** 全绿、typecheck+build 干净；真宿主浏览器点击链复验（三段 tab/忽略链：通知行、16→15、archived 三件套盘面核对）；密钥闸实战佐证——工作区 diff 含测试夹具串时 patch 边车扫描当场拦截 push（设计行为，假阳性按 redact 指引处理）。

## [0.4.3] — 2026-10-28

居中模态版：接力工作台浮层从「锚定接力按钮位置弹出」改为**真正的视口居中模态**（inset:0 + margin:auto + fit-content，双轴居中）——多台机器、任意窗口尺寸下面板不再偏移；与宿主滚动完全解耦（移除捕获阶段滚动监听）；宽度三档分档与高度自适应保持不变。

## [0.4.2] — 2026-10-27

设计语言版：收件箱浮层对齐 Linear 式六支柱（表面分层 / 字体阶梯 / 渐变收敛 / 动效 token / 间距网格 / 细节微光），纯视觉层，数据流与工具语义零改动。

- **三级表面 + 描边浮现**：卡片与预览块改为「极淡底 + 1px 描边 + 顶部 1px 内发光」的浮现式呈现；卡行 hover 才浮现描边（30s 轮询长列表不成卡海），未读行保留常驻品牌描边。
- **字体阶梯收敛**：14（标题，负字距）/ 13（行标题）/ 12（正文）/ 11（meta）/ 10（徽标）五档制度化，`.bt-title-sec` 二级标题类替换全部行内覆写。
- **渐变收敛 + 徽标降饱和**：品牌渐变只保留未读强调条与主按钮；「新 / 空卡 / 接力自」徽标改低饱和底 + 同色描边。
- **动效 token 化**：`--bt-ease` / `--bt-dur` 统一缓动与时长；未读强调条 scaleY 展开；骨架脉冲与全部动画带 `prefers-reduced-motion` 降级。
- **骨架屏**：收件箱冷启动显示脉冲骨架条，替换「加载」纯文字；暗轴补 `--bt-hover` 覆写保证骨架可见。
- **测试夹具去本机路径样式**：relay.spec 的 `D:/fixture-ws` 虚构串改 `D:/fixture-ws`。
- 质量闸：独立设计评审（未参与实施者冷读 diff）high/medium 意见清零后合入；测试 300 全绿。

## [0.4.1] — 2026-10-26

归因版：0.4.0 建了证据基建，0.4.1 让证据开口说话——每个数字能回答「为什么」，每个改进能指出「归因结论第几条」。

- **死亡地图（拒收证据结构化）**：新增卡片生命周期事件层 `src/lifecycle.ts`——写侧（密钥闸/空壳闸拒收）与取侧（git 核验 MISMATCH/UNAVAILABLE）事件持久化 `~/.handoff/lifecycle.jsonl`（闭集理由 + 尾 500 封顶），读侧坏卡跳过进 state 活性视图；收件箱概览新增「拒收 {n}」徽标与悬浮明细。多写方场景「寄了没消费」从此可自检。
- **失败归因管线**：`scripts/attribution.mjs` 三源合并（lifecycle 事件 + relay 记录 + archived 回测）出闭集死亡分类——写侧拒收 / 读侧跳过 / **僵尸卡（relay 有取件记录但卡未被消费）** / 存活 / 执行死亡 / 不可归因 / 在册。首轮实测：僵尸卡 10 张（三臂实验取证：取件会话在卡 id 不合规时会绕过收件工具直接读文件，消费即弃被架空）。
- **三臂对照实验**：`scripts/eval-three-arm.mjs` + `scripts/section-utility.mjs`（行为探针法——不可猜测事实埋进 warnings 段，接手产物逐一检验存活）。隔离收件箱首轮结果：structured 3/3、plain 3/3、minimal 任务完成 3/3 但 marker 探针 **0/3**——诚实结论：强模型小任务下结构化不提升完成率，**交接卡的价值在传递不可猜测的运行态事实**（带交接 6/6 vs 无交接 0/3）；阴性结果如实入档。
- **评测可复现包**：`eval/README.md` 预注册口径（臂设计/探针/统计声明/复现步骤/隐私纪律）——同脚本可追加轮次，第三方可重跑同数字。
- **蒸馏反哺**：50 张真实卡回测结论（done 段带账本标注的卡延续率 50%、无标注 0%）写进 `skills/handoff.ts` 写卡纪律——标注纪律从形式要求升级为有数字支撑的接手成功率分水岭。
- 质量闸：测试 276 → **300**（生命周期/归因/探针三套新测试），全量绿。

## [0.4.0] — 2026-10-21

深度版本：五层证据基建——接力质量从「感觉」变成「数字、测试与第三方可复核的证明」。

**真机验收收尾（2026-10-23 补）**：全流程真实浏览器验收后落地——记忆卡折叠栏去重（双图标/双文案）、两处 [?] 打开帮助即滚至卡顶、导出入口合并为「导出 ▾」菜单、「只看新卡」从来源 chips 独立为复选框未读开关、浮层双列各自内滚（标题栏/横幅固定，窄容器退化为整体内滚）、已消费徽标改为「已存档」口径并在悬浮提示披露 archived/ 的 50 张滚动保留策略。收件箱组件高级化：统计条改软胶囊（热态品牌描边）、卡行卡片化（hover 描边、未读行首品牌渐变强调条——该类名此前从未有样式）、展开预览内嵌软面板、筛选行合并（未读开关与来源 chips 同行）、双列细滚动条。

- **解析层**：真实会话结构克隆脱敏语料（`scripts/corpus-build.mjs`）+ 13 份 golden files 逐字节回归闸（`tests/corpus-golden.spec.ts`）+ 已知生态事故回归（上游存储布局漂移 + BOM/CRLF 边界）+ 恢复语义故障注入（`tests/recovery.spec.ts`）。挖出并修复两个真缺陷：Windows 并发 rename 双成功击穿消费即弃保证（core 引入独占创建认领文件仲裁 + 过期自愈）、补丁孤儿崩溃窗口（清扫扩展到补丁）。
- **质量层**：首个接力质量基线——50 张真实 archived 卡回测延续率 34.7%，且账本标注率高的卡延续率 50% vs 无标注 0%（`scripts/backtest-archived.mjs`）；端到端双卡接力真 host 真模型评测 PASS（`scripts/eval-e2e.mjs`）；蒸馏保真度评测器（`scripts/eval-distill.mjs`）。附带修复：`<local-command-*>`/`<command-name>` 命令回声不再冒充用户请求进 goal。
- **安全层**：`THREAT-MODEL.md` 六类威胁 + 红队套件 8 组进 CI（`tests/redteam.spec.ts`）。修复红队驱动出的缺口：补丁 diff 密钥走私（diff 现过密钥闸）、赋值规则短口令漏网（值下限 14→8 带字符混合要求）。
- **协议层**：`conformance/`——handoff: 1 可执行符合性套件（11 条要求推导自 SPEC 原文，零依赖）。参考实现与独立第二实现（实现者只读 SPEC，与两仓代码零接触）双双 9/9 MUST 符合；第二实现暴露的 10 条规范歧义记录在 `conformance/SPEC-NOTES.md`。
- **互通层**：INTERCHANGE v1（dsh-chat-import）↔ handoff: 1 双向转换（`scripts/interop-interchange.mjs`，bundle 双层 sha256 校验 + 确定性蒸馏）。真实交换验证：转换产物经对方插件 v0.26.2 真实 `import_chat` 导入成功。

## [old-line 0.3.0] — 2026-10-20

Relaying goes bidirectional, and memory joins the loop.

- **Send out**: the workbench grows an outbound card — one click queues the deposit instruction into the *current* DSH session; the agent distills and checks the card into the shared inbox, and the other side (Claude Code / Codex / any agent) pastes the per-target pickup instruction shown under the card. Falls back to copying the instruction on hosts without the session controller.
- **Memory snapshot**: a new card (and a `handoff_memory` tool) scans each agent's local memory files — `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.zcode/AGENTS.md`, `~/.config/opencode/AGENTS.md`, `~/.cursorrules`, project-level AGENTS.md / CLAUDE.md / .cursorrules, plus a dsh-hippo store probe with the official `/memory dump` / `/memory import` interop path — and packs the selected ones into a handoff card in the inbox. Secret gate, skeleton gate, coverage ledger and machine envelope all apply, same as session cards.
- **Beginner pass**: a built-in FAQ card (8 entries, zh/en) ships in the workbench and the settings card; the coverage badge is renamed 「可查证 / Evidence」, the envelope stat is humanized (7426 → 7.4K) with a plain-language tooltip, foreign sessions without a human title get one sniffed from their first user message, and the browser's provider pills now carry brand icons.

## [0.2.3] — 2026-10-19

Two-column relay workbench: the popover widens to a side-by-side layout — inbox overview on the left, external session browser on the right — collapsing back to a single column in narrow containers. Visual polish aligned with the product one-pager.

## [0.2.2] — 2026-10-17

Relay provenance store: every takeover, takeover-with-deposit, and directed pickup writes `<HANDOFF_HOME>/relay/<sessionId>.json` — which external agent and session (or which inbox card) a session came from, timestamped. Durable in the plugin's own store, cross-machine via `HANDOFF_HOME` sync. The host's experimental plugin-record append stays layered on top as best-effort.

## [0.2.1] — 2026-10-16

Relay provenance in the session log itself. Takeover, takeover-with-deposit, and directed pickup now append a first-party record into the DSH session log through the host's experimental plugin-record API (`@deepseek-ai/dsh-session ≥0.2.1-alpha.2`): which external agent and session (or which inbox card) a session came from, timestamped, written right after the delivery lands. The record is an ignorable event — it never enters model context, rides along with forks and resumes, and survives as durable proof of a session's origin. Best-effort by design: on hosts without the API the plugin behaves exactly like 0.2.0.

## [old-line 0.2.0] — 2026-10-10

First public release. Cross-agent session takeover for DeepSeek Harness: pull, deposit, and take over work across eight external agents over the open `handoff: 1` protocol.

### Added

- **External session browser + inbox workbench** (a compact "Relay" chip in the composer toolbar — click it in any session to unfold a floating workbench): browse the most recent sessions of eight external agents — Claude Code, Codex, OpenCode, ZCode, Pi, WorkBuddy, Cursor, Grok — with titles, relative times, project facets, instant filtering, and expandable per-session previews (turn counts, first user request, recent progress, stop point, warnings), plus the consume-once inbox overview with directed pickup, relay-chain filtering, and exports. Readers are lazy: nothing is scanned until you select a provider. The settings card stays settings-only: command quick-reference, reader toggles, and a pointer to the chip.
- **One-click takeover**: *Take over* / *Take over + deposit* on any listed session creates a new DSH session, delivers the takeover command, renames the session for findability, and switches the app to it automatically. Delivered payloads are identical to the copyable commands; any failure falls back to the clipboard path automatically with the reason surfaced.
- **Directed pickup**: every inbox card has a *Pick up* action that creates a session and delivers a pickup command naming that exact card.
- **Handoff cards** (`handoff: 1` open protocol): six-section cards with a four-state evidence ledger (CURRENT_OBSERVED / HISTORY_REPORTED / MISMATCH / UNAVAILABLE), consume-once pickup, and a patch sidecar (uncommitted changes ride with the card as a `.patch`; rejected above 512 KB rather than truncated).
- **Relay-chain visualization**: cards carry a "← supersedes <id>" badge with one-click chain filtering; chains are verified across hops.
- **Shared-inbox relay across machines**: point `HANDOFF_HOME` at a synced folder or git repository and the inbox is shared — deposit on one machine, pick up on another (or from a phone file viewer).
- **Subagent session grouping**: workflow/subagent sessions are folded into a collapsed group so the main list stays work-only.
- **Project facets & instant filtering** in the browser; per-session structured previews are fetched on demand and never include raw transcripts.
- **Copy-command fallbacks**: every takeover action has an identical copyable command; reference parsing accepts id, path, title keyword, or `latest`, and cuts at the first newline so a trailing instruction never breaks resolution.
- **Exports**: single-card and all-card `.md`, plus a self-contained HTML report.
- **Distillation fidelity benchmark**: a re-runnable probe suite over real sessions (deterministic layer).

### Security

- Loopback-only panel: every route rejects non-loopback connections regardless of headers; POST routes additionally require same-origin, and identical takeover requests within a short window are deduplicated.
- Secret gate on deposit: credential-pattern scanning with redaction guidance; bypasses are recorded on the card.
- Skeleton gate: all-placeholder cards are rejected unless explicitly confirmed.
- Read-side size gates for cards and envelopes; task-snapshot caps.
- Provider disable switch enforced uniformly across reads, previews, and takeovers.
- Read-only discipline: foreign session stores are never written; no network access beyond the loopback panel.

### Fixed

- Inbox new-only filter inversion; stale-response race on the 30s poll; lost-update race on provider toggles.
- First-run degraded state (missing `pending/` no longer reports an inbox error).
- Orphan-envelope cleanup now preserves envelopes whose card file is still on disk.
- Facet filters can no longer become invisible stale filters across provider switches or queries.
- Several accessibility fixes (ARIA roles, keyboard focus rings, no nested interactive elements, locale-safe labels).
- Build pipeline: template-escape corruption in the unbundled client build no longer affects copied commands or `.md` exports.

### Quality

- 207 automated tests (unit, route-level and UI-render) all green; CI runs typecheck + the full suite + the build on every push and PR.
- Verified end-to-end on a live host: takeover-with-deposit of a 7,284-turn session completed in ~50s with full ledger coverage; directed pickup consumed a card in ~40s; a scripted end-to-end run (browse → takeover → deposit → directed pickup) completed with zero typing.
