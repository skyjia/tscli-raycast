# 0005. 凭据与多 tailnet 上下文：复用 tscli 配置，不回写用户全局状态

- 状态：Accepted
- 日期：2026-12-16

## 上下文

tscli 自身的配置模型（上游 README + 本机 v0.12.0 验证）：

- 凭据与默认 tailnet 来自 flags → 环境变量（`TAILSCALE_API_KEY`/`TAILSCALE_TAILNET`）→ `~/.tscli.yaml`（含 `active-tailnet` 与多 tailnet `profiles`）；
- `tscli config profiles set-active <name>` 会**持久修改**用户 CLI 的全局激活 profile；
- 全局 `-n/--tailnet` 可按次覆盖 tailnet 上下文。

官方扩展的 "Switch Account" 切换的是 macOS 客户端登录账号；本项目的对应语义是切换 **API 作用域（tailnet）**。Raycast preferences 是明文本地配置，不适合存 API Key。

## 决策

1. **扩展零凭据存储**：不在 Raycast preferences / 代码中保存任何 API Key；tscli 子进程**原样继承**用户 shell 的环境变量与 `~/.tscli.yaml`。缺凭据时统一报 auth 类错误并指向 `tscli config setup`（doctor 第②③项）。
2. **扩展内维护"会话 active tailnet"**（内存 + Raycast 偏好 `tailnetOverride` 持久化），实现方式是为每次调用注入 `-n <tailnet>`；**不调用** `config profiles set-active`，不修改 `~/.tscli.yaml`——避免 Raycast 侧操作静默改变用户终端里 tscli 的行为（写副作用最小化）。
3. `switch-tailnet` 命令 = 读取 `tscli config profiles list` 呈现候选 + 更新会话 active tailnet。语义上它是官方 "Switch Account" 的**替代实现**（🔁），文案不冒充"账号"。
4. 无 profile 的 tailnet：回落到环境变量 Key（tscli 自身 precedence），扩展不探测 Key 的 per-tailnet 归属，错误由 tscli 透出。

## 后果

- 正面：安全边界清晰（凭据生命周期完全属于 tscli/用户）；与用户 CLI 习惯互不污染；多 tailnet 语义诚实。
- 负面：若某 tailnet 在 profile 中无 Key 且环境无 `TAILSCALE_API_KEY`，需用户回终端配置（doctor 指路）；"会话 tailnet"与"CLI active profile"可能不一致，需在 status/menubar 显著展示当前 tailnet 名（已有偏好 P5）。

## 备选方案

- `set-active` 真切换（贴近官方"切换即全局生效"）：污染用户终端上下文且不可回滚预期，弃。
- 扩展代管 API Key（preferences 存储）：Raycast 偏好非密文存储，扩大泄露面，违背"复用 tscli"的立项叙事，弃。
