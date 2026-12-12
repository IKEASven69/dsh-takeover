# HANDOFF · dsh-takeover 交接文档

> 更新于 2026-12-12 · 基线 `0.30.0`（提交 `4ec44cd`，CI 绿，npm `latest`）
> 给下一个接手的人或会话：读完这一页就能继续，不用翻聊天记录。按本插件自己的六段卡组织。详细的 0.31 方案与需求调研档案由维护者在本机保存，未入库。

## 目标（goal）

把任何 agent 干到一半的活接进 DSH 接着干，不用从头讲：二十三家读取器只读拉取外部会话，一键在新会话里接管；当前会话可以寄存成六段交接卡，换会话、换机器、换 agent 都能取件续跑。

**下一版 0.31 的主题**：卡住的那一刻，一步回到正轨；第一次见到它的人 30 秒内看懂它能替自己做什么。不加功能面。

## 文件（files）

| 位置 | 作用 |
|---|---|
| `src/index.ts` | 插件入口；注入声明 `tools`、`skills` |
| `src/server.ts` | 面板后端：`/dsh-takeover/*` 路由、宿主会话控制器接线 |
| `src/client.ts` | 面板（React）：五个视图、预警条、救生艇、命令面板 |
| `src/tools.ts` | `handoff_push` / `handoff_inbox` / `handoff_sync` / `handoff_env` 与失败原因码闭集（`FAIL_CODES`，35 码） |
| `src/absorb.ts`、`src/memory.ts`、`src/foreign.ts` | 其余三个工具：`handoff_absorb`、`handoff_memory`、`foreign_session_read` |
| `src/providers.ts` | 读取器注册表（README 里的家数从这里派生） |
| `src/handoff-schema.ts` | `handoff: 1` 卡面协议 |
| `src/relay*.ts` | 接力数据面与写回壳：仅导出，未接进面板，默认 dry |
| `tests/*.spec.ts` | 83 个文件、135 个套件、1380 项测试 |
| `lib/` | 构建产物已入库；`lib/client.js` 的面板版本徽标在构建期注入 |
| `DESIGN.md`、`THREAT-MODEL.md`、`AGENTS.md` | 设计宪法、威胁模型、仓库纪律 |
| `.github/workflows/ci.yml` | Linux 上跑 `npm ci` 与 `npm run check` |

工具名是闭集 7 个，新增即事故。

## 已完成（done）

- **0.30.0 已发布**：提交、标签、GitHub Release、npm 四处一致。内容见 `CHANGELOG.md`：协议兼容性套件、四组语义字段、35 个失败原因码、回灌与两条续接路径、撤销、抢救报告、命令面板与键盘流。
- **发布中修正的两件事**：
  - 原定版本号 `0.3.0` 在语义化版本上小于已发布的 `0.26.0`，npm 拒绝打 `latest`，改成了 `0.30.0`。
  - 首轮 CI 在 Linux 上红了一条测试：用例把临时 home 只写进 `USERPROFILE`，而 Linux 上 `os.homedir()` 读的是 `HOME`。已修。
- **需求调研（2026-12-04，一手 GitHub 记录）**，五条结论：
  1. 用户喊得最多的是「别断、别失忆、别白花钱」，不是「换工具接力」。
  2. 「把别家的活带进 DSH」已经拥挤：三周内至少 7 个新插件，deja-vu 的交接功能也支持 DSH。
  3. 「把 DSH 的活转出去到别家 AI」没有找到需求：17 个插件仓库的 151 条 issue 里 0 条。
  4. DSH 之外「卡住了换一家」需求很密，方向是「进来」。
  5. 宿主快速迭代把插件成批打断，是生态头号工程痛点。
- 截至 2026-12-04：npm 上周下载 240 次，GitHub 2 星。

## 还剩什么（remaining）

**0.31 按这个顺序做：**

1. **在最新宿主上站稳。** 在当时的 `latest` 与 `alpha` 上各做一轮实机复核（开工前用 `npm view @deepseek-ai/dsh dist-tags` 取当前值）。2026-12-12 核对：`latest` 是 `0.2.2-rc.5`，alpha 已到 `0.3.0-alpha.1`（12-11 发布），它超出本插件声明的兼容范围 `<0.3.0-0`，复核要一并纳入，并决定是否放宽范围。再加一条「宿主接口不对就明说」的自检横幅，版本源复用 `src/envbackup.ts` 的 `resolveHostRuntimeVersion`。测试宿主目前锁在 `0.2.2-rc.1`，最近一轮真机验证（2026-11-28）是在它上面做的。
2. **抢出并继续。** 红色预警条加主按钮：预览六段、确认、落卡、新建会话并投递定向取件、切过去。第二步复用 `POST /dsh-takeover/takeover` 的 `mode=inbox` 加 `reference`，不新增端点。挂点在 `src/client.ts` 的 `lifeboatDirect` 与预警条。原来的「只抢出」保留，行为不变。
3. **首屏只留一条主路径。** 目标：从打开工作台到新会话接手不超过 2 次点击，不读任何说明。
4. **讲出去。** README 结果优先重写；15 秒真实录屏；发帖文案。全部对外内容发布前先给维护者过目。

**不在 0.31**：一键转出到别家 AI、插槽冲突诊断器、磁盘护栏、签收写入、团队面、读取器家数扩张。

## 停在哪（stopped）

- 0.31 施工未开始。仓库自 `4ec44cd`（2026-12-03）起只有文档改动。
- 等维护者拍板三件事，括号内是建议：
  1. 「抢出并继续」确认后直接切到新会话，还是再多一次点击？（直接切，和现有「接管」的行为一致）
  2. 对外统一用「接管」还是「接力」？（「会话接管」，与包名一致，也没被同名插件稀释）
  3. 演示视频里「卡住的一方」用哪家？（Claude Code）
- 这三条不阻塞第 1 步。

## 注意（warnings）

**纪律**（详见 `AGENTS.md`）：不新增工具名、不新增 npm 依赖、`handoff: 1` 只加字段不改语义、不写外部 harness 会话存储、zh/en 文案同加、辅助面 fail-open；版本号只在发布时升；发布事件须维护者点头。

**踩过的坑**：

- 版本号必须大于上一个已发布版本（`0.30.0` 之后是 `0.31.0`），发布前先跑 `npm publish --dry-run`。
- 升版本后要重建 `lib/`，否则面板徽标还是旧版本号。
- Windows 本地全绿不代表 CI 绿：写临时 home 时 `USERPROFILE` 与 `HOME` 都要设。
- 测试宿主要用 profile 自带的 `dsh` 启动；全局 CLI 与旧 profile 的依赖不兼容。
- npm 登录令牌会过期，发布前先 `npm whoami`；发布后 registry 的元数据与 tarball 可能延迟几分钟才可见。
- Git Bash 的 `tar` 会把 `C:` 当远程主机，路径用 `/c/...` 或加 `--force-local`。

**已知遗留**：

- 声明的兼容范围 `>=0.2.1-alpha.0 <0.3.0-0` 不含宿主 0.3.0 的预发布版；宿主 0.3.0 正式发布前必须处理。
- `src/receipt-bus.ts` 里 OTLP 的 `service.version` 是写死的 `'0.3.0'`，与实际版本不符。
- `docs/ROADMAP-2026Q4.md` 还写着「0.3 方向」。
- CI 用的 `actions/checkout`、`actions/setup-node` 跑在已弃用的 Node 20 上，只有警告，不影响结果。
- 抢救报告面板、回灌投递、占用环高水位配色三项没有在真实宿主上复核过。
- 测试宿主里装的仍是旧版插件，没有换到 0.30.0。

## 怎么继续

```bash
npm ci --legacy-peer-deps
npm run check        # typecheck + 全量测试 + 构建
```

接手后从「还剩什么」第 1 步开始：先确认插件在最新宿主上没有静默失效。
