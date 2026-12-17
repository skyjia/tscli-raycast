# 0003. 数据通道：一切经本地 tscli 子进程（JSON 输出）

- 状态：Accepted（通道边界被 [ADR-0007](0007-surge-local-dataplane-channel.md)（Accepted）修订：新增只读本地数据面状态通道，SaaS API 通道仍仅 tscli）
- 日期：2026-12-16

## 上下文

本项目存在的叙事是"tscli 替代 tailscale CLI"（Surge 托管场景），且用户要求"tscli 能力保持跟踪对齐"。若扩展内部分命令直连 Tailscale HTTP API、部分走 tscli，则：能力面不再等于 tscli 能力面，跟踪对齐失去单一基准；凭据管理、版本兼容、限流处理都会双份实现。

tscli 提供结构化输出（`-o json`）、tailnet 选择（全局 `-n`）、API Key 传入（全局 `-k`）与调试（`--debug`），具备被机器消费的条件；本机 v0.12.0 已验证命令树。

## 决策

- **所有** Tailscale 数据与操作**必须**通过 spawn 本地 `tscli` 获得，禁止在扩展代码中直接 `fetch` Tailscale API。能力缺口一律按缺口处理（对照表 ❌），不以直连 API "补洞"。
- 统一 `src/api/tscli.ts` 适配层职责：
  1. 参数化构造 argv（数组传参，杜绝 shell 拼接）；
  2. 默认追加 `-o json`，按命令需要追加 `--all`；
  3. 注入会话级 tailnet 上下文（`-n`，见 ADR-0005）与 `tscliPath`；
  4. exit code/stderr → 统一错误模型（分类：binary-missing / auth / not-found / rate-limit / parse / network），错误对象携带可复制的诊断文本（喂给 Try Again / Copy Error / doctor）；
  5. 并发去重与节流（NFR-1）。
- 类型定义（`src/types.ts`）以 tscli JSON 实测输出为准，字段核实清单挂在对照表 §四。
- tscli 最低版本 0.12.0，启动时由 doctor/适配层探测。

## 后果

- 正面：能力边界 = tscli 命令树，跟踪对齐有单一基准（ADR-0006）；凭据零存储成为自然推论（ADR-0005）；错误诊断可直达上游 CLI 行为。
- 负面：子进程开销与时延高于本地 socket 查询（NFR-2 缓存缓解）；字段解析依赖 tscli 输出稳定性（R3）。

## 备选方案

- 直接调 Tailscale API（官方 ts-client-go / fetch）：能力可超出 tscli，但违背"tscli 封装 + 跟踪对齐"的立项约束；扩展需自管凭据（安全面扩大），弃。
- 混合通道（查询走 API、管理走 tscli）：双份复杂度且破坏对齐基准，弃。
