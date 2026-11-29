# handoff golden 样例卡（0.3 旗舰1 · conformance 套件）

本目录全部为**中性虚构样例**：id / 会话 / 机器 / 路径 / 签名值均为演示占位，零真实数据。

- `handoff-v1-full.json` / `handoff-v1-minimal.json`：`serializeHandoffCard` 规范化输出（递归 key 排序，字节冻结，tests/handoff-schema-conformance.spec.ts 逐字节比对）。
- `handoff-legacy-flat.json`：老卡输入样例（无 version、六段平铺、别名键），解析走 legacy 降级。
- `handoff-foreign-claude-code.json` / `handoff-foreign-codex.json`：外部格式输入样例（结构参照，非实机样本），喂给 fromClaudeCode / fromCodex。
- `handoff-dsh-native.json`：toDsh(full) 的 DSH 原生六段卡样例（v1 全量字段寄存 extras.handoffCard），喂给 fromDsh。

改动本目录内容必须同步改 tests/handoff-schema-conformance.spec.ts 并说明原因。
