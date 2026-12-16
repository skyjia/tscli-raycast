# 0006. 双基线跟踪对齐机制（官方扩展 commit + tscli 版本）

- 状态：Accepted
- 日期：2026-12-16

## 上下文

项目有两条外部依赖线需要长期"跟踪对齐"：

1. **对标线**：官方 Raycast Tailscale 扩展（功能清单的基准）；
2. **能力线**：tscli（本项目能力上限的定义者，用户明确要求保持跟踪）。

无机制时，跟踪会退化为"想起来才看"，对照表很快腐坏为历史快照。

## 决策

1. **固定双基线**（写入 README 与对照表头）：
   - 官方基线：commit `aac55db85d95e345886a7f5b331f9f36ff1fbcc3`；
   - tscli 基线：`v0.12.0`。
2. **对照表为唯一权威载体**：`docs/COMPARISON.md` 记录逐条状态、底层映射与 §四触发器清单；代码 PR 若增删命令或改变实现语义，**同 PR 更新对照表**（NFR-7 进入 checklist）。
3. **升级盘点流程**（手动触发，季度节奏，配合 Raycast/tscli 发版新闻源）：
   - 官方侧：`git log <基线>..HEAD -- extensions/tailscale`（raycast/extensions 仓库）→ diff package.json 的 commands/widgets/preferences 与 README → 增行/改状态；
   - tscli 侧：`brew outdated tscli` / 上游 release notes + `tscli --help` 命令树 diff → 更新 §二 N 表与 §四触发器（重点盯 netcheck/DERP/exit-node/本地控制类新命令，对应 ADR-0004 第 5 条）；
   - 基线变更时把新 commit/版本写入两处文档，旧基线文本保留。
4. **降级保护**：适配层探测到 tscli 高于基线时不报错（向前兼容 JSON 为 best-effort），低于基线才拒绝（NFR-6）。

## 后果

- 正面：跟踪对齐从口号变成可执行流程；"各自实现了哪些"随时有一页纸答案。
- 负面：手动流程依赖执行纪律；Raycast Widget API 本身也在演进（FR-A10 验证时一并记录 Raycast 平台基线，暂不单列第三条线，避免过早复杂化）。

## 备选方案

- CI 定时 diff 上游（cron + issue 机器人）：对个人仓库收益低于搭建成本，留作 M4 后的增强项，暂弃。
- 不锁基线、只追最新：对照表失去可比性与回归判定锚点，弃。
