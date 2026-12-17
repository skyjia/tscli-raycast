# ADR 索引

| # | 决策 | 状态 |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | 采用架构决策记录（ADR） | Accepted |
| [0002](0002-deliverable-form.md) | 交付形态：单一 TypeScript 全功能 Extension（非 Script Commands、非多扩展） | Accepted |
| [0003](0003-tscli-only-data-channel.md) | 数据通道：一切经本地 `tscli` 子进程（JSON 输出）+ 单适配层 | Accepted |
| [0004](0004-local-daemon-gap-policy.md) | 本地守护进程能力缺口：不伪装、显式降级与剔除 | Accepted |
| [0005](0005-credentials-and-tailnet-context.md) | 凭据与多 tailnet 上下文：复用 tscli 配置，不回写用户全局状态 | Accepted |
| [0006](0006-tracking-alignment-baseline.md) | 双基线跟踪对齐机制（官方扩展 commit + tscli 版本） | Accepted |
| [0007](0007-surge-local-dataplane-channel.md) | Surge 本地数据面状态通道（只读、显式 opt-in、降级；修订 0003 边界、部分取代 0004） | Accepted |

> "Accepted" 指 M0 基线评审通过；变更须新增 ADR 取代旧决策（MADR 惯例），不回改历史文本（可加 superseded 标注）。
