/**
 * dsh-takeover host 半：会话接管插件（拉取 + 寄存 + 取件）。
 * 注册面 = 工具 handoff_push / handoff_inbox / handoff_memory / handoff_absorb /
 *          handoff_sync / handoff_env / foreign_session_read
 *        + slash /handoff /inbox /ledger /sendto /almanac + /resume-*×23。
 * 权限范围：写 ~/.handoff（可由 HANDOFF_HOME 覆盖）、读 git 状态、只读二十三家本地会话库。
 * @module dsh-takeover
 */

import type { Context } from '@deepseek-ai/cordis'
// Type-only: pulls the Context.skills merge（skills 服务声明由 dsh-skill 提供）。
import type {} from '@deepseek-ai/dsh-skill'
import { registerEnvBackupTool, registerInboxTool, registerPushTool, registerSyncTool } from './tools.ts'
import { registerForeignTool } from './foreign.ts'
import { registerMemoryTool } from './memory.ts'
import { registerAbsorbTool } from './absorb.ts'
import { enqueueEnvBackupWrite, registerTakeoverRoutes } from './server.ts'
import { isProviderEnabled, setAutoUpgradeSnapshotEvidence } from './settings.ts'
import { createBackup, dryRunRestore, applyRestore, rollbackRestore, listBackups, maybeAutoUpgradeSnapshot, resolveHostRuntimeVersion } from './envbackup.ts'
import { skillRegistrations } from '../skills/index.ts'

export const name = 'dsh-takeover'
export const inject = ['tools', 'skills'] // userQuestions 为软依赖（safeUserQuestions 兜缺席），硬声明会卡最小 cordis 上下文

export function apply(ctx: Context): void {
  // ③ 升级保险快照触发器（0.26 snapshot 模块接线）：插件激活即查宿主版本变化——
  // 版本源 = @deepseek-ai/dsh-app-boot 的 getDshRuntimeVersion()（勘察结论：与宿主
  // 插件兼容闸 engines.dsh 对比的是同一个值，随宿主升级自动前进；懒加载，宿主外
  // 环境回 null → skipped('host-version-unreadable') 绝不误打）。版本变化且有已存
  // 口令时自动打 auto-upgrade 标签快照（只留最近一份，手动备份绝不动）。fire-and-forget：
  // 失败/skip 不阻塞启动（maybeAutoUpgradeSnapshot 承诺不抛，此处仍兜绝对意外）；
  // 与面板手动备份共用 env-backup 写队列串行（enqueueEnvBackupWrite，重 I/O 不并发）。
  // 口令按 THREAT-MODEL T7 永不落盘、本插件无已存口令机制——缺席即诚实
  // skip('no-passphrase') 且基线不推进（升级事件保持待办），绝不新增交互。
  // 结果三态（created/same/skipped）经 settings 旁证 holder 进 state.envBackup.autoUpgradeSnapshot。
  void resolveHostRuntimeVersion()
    .then((v) => enqueueEnvBackupWrite(() => maybeAutoUpgradeSnapshot(v)))
    .then((r) => { setAutoUpgradeSnapshotEvidence(r) })
    .catch((e: unknown) => {
      try { ctx.logger.warn(`[dsh-takeover] 升级保险快照触发器异常（fail-open，不影响启动）：${e instanceof Error ? e.message : String(e)}`) } catch { /* logger 缺席 */ }
    })
  registerPushTool(ctx)
  registerInboxTool(ctx)
  // 设置卡停用闸：每次调用现读 config.json（开关改动即刻生效，无需重启）
  registerForeignTool(ctx, { isEnabled: (p) => isProviderEnabled(p) })
  registerMemoryTool(ctx)
  // 记忆写回（T8 显式授权动作）：confirm 两步 + 去重 + 快照可回滚，外部会话存储永不写
  registerAbsorbTool(ctx)
  registerSyncTool(ctx)
  registerEnvBackupTool(ctx)
  registerTakeoverRoutes(ctx)
  for (const reg of skillRegistrations()) ctx.skills.register(reg)
  ctx.logger.info('dsh-takeover: 会话接管已加载（工具 handoff_push / handoff_inbox / handoff_memory / handoff_absorb / handoff_sync / handoff_env / foreign_session_read + slash /handoff /inbox /ledger /sendto /almanac + /resume-*×23 + 设置卡 API /dsh-takeover/*）')
}

export { pushHandoff, inboxList, inboxLoad, inboxHistory, pushConfigCard, factsToSections, handoffHostNotice, baselineFromExtras, axisFromExtras, renderBaselineGuidance, inheritParentRemaining, HISTORY_TAIL_MAX, HISTORY_STOPPED_MAX, RELAY_REMAINING_MAX_BYTES } from './tools.ts'
export type { PushArgs, PushResult, InboxItem, InboxListResult, InboxLoadResult, InboxHistoryResult, HistoryItem, ConfigCardPayload, ConfigCardResult, CardAxis, CardPayload, RepoBaseline } from './tools.ts'
export { probeSessionEvents, collectFacts, todoToTasks } from './collect.ts'
export type { ProbeResult, SessionFacts } from './collect.ts'
// 0.26 模块导出面（集成接线 §5.1/§5.4）：上下文预警 / 接力体检 / 延续回执 / 记忆蒸馏。
// 全部是纯函数与立约类型——不新增工具名（registration.spec 的 7 名闭集不动）
export { probeContexthealth, WARN_RATIO, CRITICAL_RATIO } from './contexthealth.ts'
export type { ContexthealthReport, ContexthealthLevel, ContexthealthAction, ContexthealthProjection } from './contexthealth.ts'
export { runFlightcheck, runFlightcheckSafe, claimsFromFlight, FLIGHTCHECK_KINDS, FLIGHT_VERDICTS, CLAIM_STATES } from './flightcheck.ts'
export type {
  FlightVerdict,
  FlightStamp,
  FlightcheckCheck,
  FlightcheckResult,
  FlightcheckOptions,
  FlightcheckSections,
  ClaimRecord,
  ClaimState,
} from './flightcheck.ts'
export { generateReceiptCard, buildReceiptExtras, evidenceFromVerify, firstStepOf } from './receipt.ts'
export type { ReceiptExtras, ReceiptEvidence, ReceiptCardResult, VerifyFacts } from './receipt.ts'
export {
  produceSnapshot,
  consumeDistillSidecar,
  locateHippoSidecar,
  hippoImportRun,
  hippoLedgerPath,
  readHippoLedger,
  recordHippoLedger,
  realHippoRunner,
  hippoEntriesFile,
  HIPPO_SIDECAR_SUFFIX,
  HIPPO_CLI_TIMEOUT_MS,
} from './distill.ts'
export type {
  HippoRunner,
  DistillProduceResult,
  ConsumeDistillResult,
  HippoLedgerEntry,
  HippoSidecarInfo,
  HippoImportRunResult,
  ProduceSnapshotOptions,
} from './distill.ts'
export { FOREIGN_PROVIDERS, PROVIDER_TO_ADAPTER, disabledError, foreignSessionRead, foreignSessionsList, foreignSessionPreview, foreignResolveOne, summarizeTurns, registerForeignTool, renderForeign } from './foreign.ts'
export type {
  ForeignProvider,
  ForeignReadArgs,
  ForeignReadResult,
  ForeignReaders,
  ForeignEnv,
  ForeignResolve,
  ForeignCandidate,
  ForeignListRow,
  ForeignListResult,
  ForeignPreviewResult,
  ForeignSummary,
  ForeignSkeleton,
  ForeignTurn,
} from './foreign.ts'
export {
  buildState,
  clearArchived,
  dismissPending,
  exportsCountOf,
  isProviderEnabled,
  loadSwitches,
  saveSwitches,
  setProviderEnabled,
  setAutoUpgradeSnapshotEvidence,
  switchesPath,
} from './settings.ts'
export type { TakeoverState, TakeoverSwitches, PendingRow, ProviderRow } from './settings.ts'
// 0.26 扩展波导出面（triage 三件 + doctor 体检，纯函数层；接线在 server/tools 注册面）
export { setPin, unsetPin, listPins, isPinned, searchInbox, restoreFromArchived, pinsPath, PINS_FILE, PINS_CAP, BODY_HIT_LINES_MAX, BODY_LINE_SNIPPET_MAX, SEARCH_MAX_CARD_BYTES } from './inboxtriage.ts'
export type { InboxSearchOptions, InboxSearchHit, InboxSearchResult, RestoreResult } from './inboxtriage.ts'
export { scanStore, sidecarOwnerOf, DOCTOR_KINDS } from './sessiondoctor.ts'
export type { DoctorSeverity, DoctorKind, DoctorIssue, DoctorReport } from './sessiondoctor.ts'
export {
  loadSyncConfig,
  saveSyncConfig,
  syncConfigPath,
  syncNow,
  syncPull,
  syncPush,
  syncSetup,
  syncStatusOf,
  redactRemote,
  validateRemoteUrl,
} from './sync.ts'
export type { SyncConfig, SyncOutcome, SyncStatus } from './sync.ts'
export { createBackup, dryRunRestore, applyRestore, rollbackRestore, listBackups, readBackupManifest, collectScopeFiles, envBackupDir, validateRelPath, maybeAutoUpgradeSnapshot, resolveHostRuntimeVersion, envBackupStatePath, readEnvBackupState, writeEnvBackupState, AUTO_UPGRADE_LABEL } from './envbackup.ts'
export type { BackupRow, ScopeFile, BackupResult, BackupManifestRead, ManifestFileRow, DryRunResult, ApplyResult, RestoreDiffRow, AutoUpgradeSnapshotOpts, AutoUpgradeSnapshotValue, EnvBackupStateFile } from './envbackup.ts'
export { registerTakeoverRoutes, admitTakeover, sessionControllerOf, enqueueEnvBackupWrite, runningSourceIdsOf, relaySourceIdOf, attachRunningIds, RUNNING_LIVE_MAX } from './server.ts'
export type { SessionControllerLike, LiveSessionsLike, TakeoverMode, TakeoverOutcome } from './server.ts'
export { scanMemorySources, pushMemoryCard, registerMemoryTool, renderMemory, MEMORY_SOURCES, MEMORY_STORES, readStoreEntries } from './memory.ts'
export type { MemorySourceDef, MemorySourceRow, MemoryStoreDef, MemoryStoreEntry, StoreEntriesRead, MemoryPushArgs, MemoryPushResult } from './memory.ts'
export { absorbCard, registerAbsorbTool, renderAbsorb, parseSuggestedEntries, driftAuditOf, ABSORB_TARGETS, ABSORB_TOTAL_MAX } from './absorb.ts'
export type { AbsorbArgs, AbsorbDeps, AbsorbResult, AbsorbEntry, AbsorbTargetDef } from './absorb.ts'
export { planInject, applyInject, renderInjectPlan, INJECT_TARGETS } from './configinject.ts'
export type { InjectArgs, InjectDeps, InjectTargetDef, InjectPlan, InjectPlanItem, InjectPlanResult, InjectResult } from './configinject.ts'
export { readBackupEntryBlobs } from './envbackup.ts'
export type { BackupEntryBlob } from './envbackup.ts'
export { outboundCommand, pickupCommand, humanChars, OUTBOUND_TARGETS, OUTBOUND_LABELS } from './browser-view.ts'
export type { OutboundTarget } from './browser-view.ts'
// 0.26 第三波集成接线：四个新模块的导出面（全部纯函数与立约类型——不新增工具名，
// registration.spec 的 7 名闭集不动；接线挂点在 server/client/settings/skills 面）
// ① 接力总账（/ledger）：三源翻账聚合器（面板 GET state?ledger=1 路由层展开）
export {
  readRelayRecords,
  assembleChains,
  zombiesOf,
  judgeZombies,
  aggregateLedger,
  onDiskIdsOf,
  RELAY_SCAN_MAX,
} from './relayledger.ts'
export type {
  RelayLedger,
  RelayLedgerRecord,
  RelayChain,
  ChainStep,
  ZombieEntry,
  LedgerCounts,
  LedgerWindow,
  UnjoinedRow,
} from './relayledger.ts'
// ② 定向投递（/sendto）：machine.json 机器身份 + machine: 寻址 + 三桶分组立约
//    （纯函数层；面板三桶分组经 inbox-view 同口径局部实现，一致性有集成测试钉）
export {
  MACHINE_SCHEME,
  MACHINE_FILE,
  machinePath,
  readMachineName,
  saveMachineName,
  parseAddress,
  toMachineAddress,
  bucketOf,
} from './directed.ts'
export type { AddressBucket, AddressedRow } from './directed.ts'
// ③ 接力年鉴（/almanac）：整机聚合四项统计与确定性渲染
export { buildAlmanac, renderAlmanac } from './almanac.ts'
export type { AlmanacStats, AlmanacRelayStats, AlmanacLifeboatTarget } from './almanac.ts'
// ④ 接管预检（preflight）：「接得住吗」三档判定卡（面板接管按钮前置闸挂点）
export {
  assessForeignTakeover,
  PREFLIGHT_KINDS,
  PREFLIGHT_STATES,
  PREFLIGHT_VERDICTS,
  LIVENESS_RECENT_MS,
} from './preflight.ts'
export type {
  PreflightCard,
  PreflightCheck,
  PreflightWound,
  PreflightInput,
  PreflightKind,
  PreflightCheckState,
  PreflightVerdict,
} from './preflight.ts'
export {
  skillRegistrations,
  handoffSkillRegistration,
  inboxSkillRegistration,
  ledgerSkillRegistration,
  sendtoSkillRegistration,
  almanacSkillRegistration,
  resumeSkillRegistrations,
  resumeSkillContent,
  RESUME_SKILL_SPECS,
} from '../skills/index.ts'
export type { ResumeSkillSpec } from '../skills/index.ts'
export { LEDGER_SKILL_CONTENT, SENDTO_SKILL_CONTENT, ALMANAC_SKILL_CONTENT } from '../skills/index.ts'
// ---------------------------------------------------------------------------
// 0.3 战略版导出面（8 个独立纯函数模块——开放交接卡协议 / 回执总线 / 择时经济学 /
// 团队接管桥 / 跨设备签收面 / 救生艇2.0 / 记忆漂移审计 / 跨人分享）。
// 全部零新工具名、零新依赖、fail-open；接线在 server 只读端点与消费方面，
// 本导出面让它们进入 build 产物并对外可被其它插件/脚本直接 import。
// ---------------------------------------------------------------------------
export {
  HANDOFF_CARD_VERSION, SECTION_KEYS, HARNESS_KINDS, ANCHOR_KINDS, SIGNATURE_ALGORITHMS, HANDOFF_LIMITS,
  parseHandoffCard, serializeHandoffCard, validateHandoffCard, diffHandoffCards,
  fromClaudeCode, fromCodex, fromDsh, toDsh,
} from './handoff-schema.ts'
export type {
  HandoffCardV1, HandoffSectionsV1, HandoffSourceV1, HandoffAnchorV1, HandoffSignatureV1,
  HandoffViolation, HandoffDiffEntry, HandoffParseResult, HandoffParseOk, HandoffValidationResult,
  HandoffSerializeResult, HandoffDiffResult, HandoffAdapterResult, ToDshResult, DshNativeCardStub,
} from './handoff-schema.ts'
export {
  RECEIPT_ACTIONS, RECEIPT_FORMATS, STALL_CODES,
  makeReceipt, renderReceipt, detectStalls, mergeReceipts, appendLedgerLine, parseLedger,
} from './receipt-bus.ts'
export type {
  Receipt, ReceiptDeps, MakeReceiptParams, StallCard, StallOptions, StallWarning,
  MakeReceiptResult, RenderReceiptResult, StallResult, MergeResult, AppendResult, ParseResult,
} from './receipt-bus.ts'
export {
  classifyCompression, estimateCarryVsRestart, cjkBudget, crossLineWarning, buildDecisionBasis,
  ESTIMATION_WORDS, hasEstimationWord,
} from './timing-economics.ts'
export type { TimingResult } from './timing-economics.ts'
export {
  workerStateToCardDraft, humanAnswerToPayload, mergeTeamStates, needsHumanAttention,
  TEAM_WORKER_STATUSES, isTeamWorkerStatus, needsHumanStatus, sanitizeTeamText,
} from './team-bridge.ts'
export type { TeamWorkerState, TeamWorkerStatus } from './team-bridge.ts'
export {
  DEVICE_STATES, DEVICE_EVENTS, transitionState, renderDeviceInbox, claimCard, isStale,
} from './cross-device.ts'
export type {
  DeviceState, DeviceRef, DeviceInput, CrossDeviceCard, ClaimReceipt,
  DeviceInboxItem, DeviceInboxGroups, DeviceInboxView,
} from './cross-device.ts'
export {
  captureRescueSnapshot, diffRescueSnapshots, buildRecoveryPlan, verifyChecksum, detectCrashSignals,
} from './lifeboat2.ts'
export type { RescueSnapshot, RescueDiff } from './lifeboat2.ts'
// 0.3 旗舰3 救生艇 2.0 接线：可操作恢复卡组合层（预警链 → lifeboat2 数据面；server state/decision 展开位消费）
export {
  buildRecoveryCard, PICKUP_ANOMALY_REASONS,
} from './recovery-card.ts'
export type { RecoveryCardValue, RecoveryCardTrigger, RecoveryCardInput, RecoveryCardResult } from './recovery-card.ts'
export {
  TRUSTS, snapshotMemory, auditDrift, filterInjectable, renderDriftReport, memoryEntriesFromLines,
} from './memory-drift.ts'
export type {
  Trust, MemoryEntry, MemorySnapshot, DriftReport, DriftHint,
} from './memory-drift.ts'
export {
  buildSharePackage, previewSharePackage, landSharePackage, sanitizeShareText, shareChecksumOf,
} from './handoff-share.ts'
export type { SharePackage, ShareManifest, ShareCardInput } from './handoff-share.ts'
// 0.3 持久化层（HANDOFF_HOME/v3/ 三类 JSONL 台账）：纯 IO 包装 + fail-open，
// 接线在 server 的 v3 只读端点与 tools 的 v3-* 只读 action；对外导出便于脚本直接 import。
export {
  V3_DIR_NAME, V3_RECEIPTS_FILE, V3_TEAM_FILE, V3_DEVICES_FILE, V3_FILE_MAX_BYTES,
  v3Dir, receiptsPath, teamPath, devicesPath,
  appendReceipt, loadReceipts,
  appendTeamState, loadTeamStates,
  appendDeviceState, loadDeviceStates,
} from './v3-store.ts'
export type {
  V3AppendResult, V3LoadReceiptsResult, V3LoadTeamResult, V3LoadDevicesResult, DeviceRecord,
} from './v3-store.ts'
// 0.3 UI 渲染层（纯函数 HTML，零依赖；用于决策条/团队面板/设备签收面/漂移摘要）
export {
  escHtml, renderDecisionStrip, renderTeamPanel, renderDeviceConsole, renderDriftBlock, renderV3Console, recoveryCardView,
} from './v3-view.ts'
// ---------------------------------------------------------------------------
// 爆款点数据面（三个独立纯函数模块，零新依赖/零新工具名/fail-open）：
// 额度接力 relay / 会话磁盘账单 disk-bill / 可视化抢救报告 rescue-report。
// 接线在 server 只读端点与消费方面，本导出面让三模块进入 build 产物、对外可用。
// ---------------------------------------------------------------------------
export {
  RELAY_SCHEMA, RELAY_EXTRA_KEY, RELAY_REASONS, WRITEBACK_TIERS, RELAY_TARGETS,
  CLI_RELAY_TARGETS, RELAY_SECTION_KEYS, RELAY_LIMITS,
  makeRelayMeta, parseRelayMeta, buildRelayInstruction, classifyWriteback, relayCardSections, conformanceRelay,
} from './relay.ts'
export type { RelayMeta, RelayMetaInput, WritebackClass } from './relay.ts'
export {
  classifyDir, attributeSession, buildBill, planQuarantine, billCardSections, renderBillMarkdown,
} from './disk-bill.ts'
export type { DirEntry, SessionSignature, DiskBill } from './disk-bill.ts'
export {
  renderRescueReport, rescueReportMarkdown, parseRescueDiff, sanitizeRescueText, escHtml as escRescueHtml,
} from './rescue-report.ts'
// 额度接力写回层（W3 CLI 一行型，默认 dry；T8 只 spawn CLI prompt 不写会话存储）
export {
  SPAWN_CLI_WHITELIST, DEFAULT_WRITEBACK_TIMEOUT_MS, planWriteback, executeWriteback,
} from './relay-writeback.ts'
export type { SpawnCli, WritebackPlan, WritebackPlanOk, WritebackExecResult } from './relay-writeback.ts'
