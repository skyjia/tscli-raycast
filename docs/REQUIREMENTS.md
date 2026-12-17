# 需求分析（Requirements）

> 版本：v1.1（M0 基线 2026-12-16；2026-12-18 修订：对齐交付进度与 Personal/批次 A 裁定）
> 上游文档：[README.md](../README.md)　功能基线：[docs/COMPARISON.md](COMPARISON.md)　决策依据：[docs/adr/](adr/)

## 1. 问题陈述

**主场景（本项目存在的理由）**：用户 Mac 上的 Tailscale 连接由 **Surge** 托管，系统中不存在可用的官方 `tailscale` CLI 会话。Raycast 官方 Tailscale 扩展（全部命令基于 spawn `tailscale` CLI 实现，见其 package.json 偏好 `tailscalePath` 与输出缓冲设置）在此环境下无法工作。

**解法**：改用 [tscli](https://github.com/jaxxstorm/tscli)（Tailscale HTTP API 的 CLI 封装）作为唯一数据/操作通道，开发一组 Raycast 命令来封装本地 `tscli` 调用，功能清单对标官方扩展（commit `aac55db`），并纳入官方扩展不具备的 API 管理增量能力。

**核心矛盾（需求分析的主线）**：官方扩展 ≈「本地连接面 + 只读设备视图」；tscli ≈「API 管理面」。二者定位差异导致：

- 本地连接面能力（connect/disconnect/toggle/toggle-dns/netcheck/exit-node 启用/本地实时状态）**API 路线不可达** → 接受缺失，显式标注（ADR-0004）；
- API 管理面能力（ACL/DNS/keys/users/webhooks…）**官方扩展没有** → 本项目增量价值（ADR-0002）。

## 2. 目标与非目标

### 2.1 目标（Goals）

| # | 目标 | 验收口径 |
|---|---|---|
| G1 | 对标官方扩展：可对标部分（✅/🟡/🔁 共 22 个功能点）全部落地 | COMPARISON.md 第一、三节状态全部核实、无遗留"未排期" |
| G2 | 维护逐条功能对照表作为活文档，双向跟踪（官方 ↔ 本项目、tscli ↔ 本项目） | 对照表含基线 commit/版本与待办触发器 |
| G3 | 在 Surge 托管环境下开箱可用：唯一前提是 tscli 已配置凭据 | doctor 命令能在凭据缺失/失效时给出可执行指引 |
| G4 | 分期落地 tscli 管理增量（N1–N12、N14、N16、N18、N19；N13 范围外、N15 不排期、N17 不适用） | 里程碑 M2/M3 |
| G5 | 项目可持续演进：tscli 升级时能机械化盘点差异 | ADR-0006 的跟踪流程 |

### 2.2 非目标（Non-Goals）

- ❌ 不尝试恢复/替代本地连接面控制（不驱动 Surge、不装 tailscaled、不做 netcheck 的本地探针复刻）；
- ❌ 不绕过 tscli 直接调用 Tailscale HTTP API（保持"能力跟踪对齐 tscli"的单通道约束）；
- ❌ 不在扩展内存储或代管 API Key（复用 tscli 配置体系）；
- ❌ 不提供 `create/delete tailnet` 等超高危操作（N15 不排期）；
- ❌ **不支持 Personal 订阅之外的能力面**（用户裁定 2026-12-17）：本扩展功能范围仅针对 Tailscale 官方 **Personal 订阅**可用的能力；付费/企业套餐独有功能（实测锚点：Log streaming 端点 403 `feature not available on current billing plan`、Network flow logs 在新版 scope 编辑器中根本不出现）一律不纳入 FR/视图/授权清单，对应条目按套餐边界标注"范围外"而非"待实现"；
- ❌ 不以发布到 Raycast Store 为 M0–M3 的前置条件（发布属 M4 议题，含命名/图标合规评审）。

## 3. 用户与使用场景

| 角色 | 场景 | 高频命令 |
|---|---|---|
| 日常运维者（主用户） | 快速查看 tailnet 设备在线情况、复制 IP/MagicDNS、确认自己连到哪个 tailnet | devices / my-devices / status / menubar |
| Tailnet 管理员 | 生成临时 Auth Key、查改 DNS/Split/ACL、管理已退役设备 | keys / dns / policy / device 管理 |
| 排障者（环境自检） | 换机/换网络后验证 tscli 凭据与连通性；理解"为什么没有 Connect 命令" | doctor / admin-console |

环境约束：macOS + Raycast；tscli ≥ 0.12.0；Tailnet 为 Tailscale SaaS（tscli 的 `TSCLI_BASE_URL` 理论支持 loopback 兼容端点，本项目不承诺、仅记录观察）。

## 4. 功能需求（FR）

> 逐条状态与底层映射以 [COMPARISON.md](COMPARISON.md) 为准，此处仅列需求项与优先级。

### FR-A 对标组（M1，P0）

- FR-A1 `devices`：列出 tailnet 全部设备（排除 Mullvad exit node 语义），含在线/离线、OS、IP；行内动作 Copy IPv4/IPv6/MagicDNS、Open Admin。（🟡：tags 被 tscli 丢弃→Mullvad 过滤 no-op，见对照表 #1）
- FR-A2 `my-devices`：按"本机 hostname → 所属用户"过滤的设备列表。（🟡）
- FR-A3 `services`：tailnet services 列表 + Open in Browser。（🟡）
- FR-A4 `switch-tailnet`：列出 tscli profiles 中的 tailnet，切换扩展会话的 active tailnet（内存态，不回写 CLI 全局配置）。（🔁）
- FR-A5 `exit-nodes`：列出可用作 exit node 的设备；**仅查看与复制**，无启用动作。（❌：tscli 不输出 advertisesExitNode→无数据源，命令保留引导空态，见对照表 #5）
- FR-A6 `admin-console`：打开可配置的 Admin URL。（✅）
- FR-A7 `status`：菜单栏命令，展示 tailnet/主机名/IP/API 在线态，字段受偏好控制；刷新节奏 = `refreshInterval` 全局偏好（默认 1m，唤醒受 1m 平台 tick 下限、间隔内命中缓存零 API）。（🟡）
- FR-A8 `doctor`：tscli 环境六项自检（见对照表 #13），失败项给出修复指引。（🔁）
- FR-A9 `menubar`：菜单栏扩展项（状态/设备/exit nodes/tailnet 切换/打开 Admin）。（🟡）
- FR-A10 小组件：`tailnet-devices`（✅）、`connection-status`（🟡）。（M1 末或 M2 初交付，Raycast Widget API 可用性验证后）
- FR-A11 通用错误视图：Try Again / Copy Error / 跳转 doctor。（✅）

**明确不做**（官方有、本项目 ❌）：`connect`、`disconnect`、`toggle`、`toggle-dns`、`netcheck`（对照表 #8–#12）。

### FR-B 管理增量组（M2/M3，P1–P3）

- FR-B1 设备详情与只读清单：`device-detail`、`subnet-routes`（N1/N4，P1）
- FR-B2 DNS 视图与编辑：`dns-overview/nameservers/search-paths/split/magicdns-toggle`（N7，P1；编辑操作 P2）
- FR-B3 只读 Admin 视图：`tailnets-list`、`tailnet-settings-view`、`contacts-view`、`profiles-view`（N9/N16，P1）
- FR-B4 Auth Keys：list/get/delete（P1 只读）→ create（P2，默认 ephemeral + 风险确认）（N5）
- FR-B5 Policy/ACL：`policy-view`（P1）→ `policy-edit`（P3，编辑前留档）（N8）
- FR-B6 设备写操作与删除：rename/tags/routes/authorize/expiry/ip/key（N2 ✅，设备行动作组，写保护+confirmAlert 双重把关）+ 批量清理 `device-cleanup`（N3：tscli 原生 dry-run 预览 → 输入 DELETE 强确认 → `--confirm`，三重门）。实施注记（2026-12-17）：单设备删除为 tscli 0.12 能力缺口（❌ 上游 issue 候选，不绕行）；批量强确认口径由"输入设备名"改为"预览原文+输入 DELETE"（候选名单在 dry-run 才可知）
- FR-B7 用户/邀请：users list/detail/delete、invites（P2）。进度（12-18）：users list/detail 只读已交付；device invites 并入 device-detail；`list invites user`（/user-invites）结构性不可用（不在任何 OAuth scope）；delete/invite 写待批次 B
- FR-B8 Webhooks/OAuth Apps/Posture：P3（N10–N12；**N13 日志投递配置范围外**——Personal 订阅边界裁定 2026-12-17，log_streaming/网络流量日志为付费能力）。进度（12-18）：webhooks/oauth-apps 只读已交付；posture（N12）与各项写待批次 B
- FR-B9 Surge 本地数据面状态（N18，P2，[ADR-0007](adr/0007-surge-local-dataplane-channel.md)）：显式 opt-in 偏好 `surgeDataplaneEnabled`（默认 false，未勾选=零探测零 UI）；勾选后只读呈现本机实时态、逐 peer P2P/relay/延迟、home DERP/netcheck 观测（来源强制标"本地 (Surge)"，语义限"本机↔peer"）；无 Surge/未启外部控制→空态+指引。不新增命令、不写 Surge。（✅ 12-18 真机验收通过）

### FR-C 横切需求

- FR-C1 所有 tscli 调用统一经 `src/api/tscli.ts` 适配层：参数化构造（禁拼接注入）、`-o json` 解析、stderr/exit code → 统一错误模型（含"未安装 tscli / 无凭据 / 网络失败 / 权限不足"分类）。（架构约束，ADR-0003）
- FR-C2 `tscliPath` 偏好 + 自动发现（`which tscli` → `/opt/homebrew/bin/tscli` → `/usr/local/bin/tscli`）。
- FR-C3 破坏性操作（delete/set 类）必须二次确认，文案含影响面与可逆性说明。
- FR-C4 敏感值（API Key 不出现在任何命令输出/日志中；`config show` 类输出渲染时脱敏）。
- FR-C5 **Write Protection**：全局写操作守卫，**默认开启（fail-closed）**——开启时一切写性 API 调用（create/revoke key、DNS 写、M3 设备写与 policy 编辑等）在适配层 `assertWritable` 直接拒绝，进程不 spawn；关闭方可放行。状态可在配置界面（`writeProtection` 偏好=默认值）与本扩展命令 `write-protection`（LocalStorage 持久覆盖，支持"重置回偏好"）双轨切换，命令态优先。UI 须显式呈现当前态（keys/dns 顶部锁条、menubar 状态行、doctor 检查项），读取类功能不受影响。（➕ 官方扩展无，N19）

## 5. 非功能需求（NFR）

| # | 需求 | 说明 |
|---|---|---|
| NFR-1 | API 配额与节流 | 官方 menubar 为 10s 轮询；本项目基于 SaaS API，**默认 ≥60s** 且并发去重（同请求在途复用）。列表类命令一次调用取全量（tscli 列表接口返回整 tailnet 数据），避免 N+1 调用。后台刷新节奏由 `refreshInterval` 全局偏好（10s–1h，默认 1m）经适配层缓存 TTL 实现，覆盖 Status/Menu Bar/Widgets |
| NFR-2 | 时延与缓存 | API 跨网调用典型 300ms–2s：列表类使用 `usePagedData`/loading 态；status/menubar 可缓存最近成功结果并标注"stale 时间" |
| NFR-3 | 实时性语义透明 | 凡与官方"本地实时态"存在语义差的数据（`LastSeen` 分钟级、无 daemon 状态），必须在 UI 上可感知（badge/tooltip/文档），不静默降级（ADR-0004） |
| NFR-4 | 兼容矩阵 | macOS（Raycast 唯一平台，与官方一致）；tscli ≥ 0.12.0 语法基线；JSON 字段以 `tscli … -o json` 实测为准（`--all` 决定字段丰富度） |
| NFR-5 | 无遥测、凭据零存储 | 扩展不写任何凭据到 Raycast preferences；状态类偏好仅存 tailnet 名、路径、显示开关 |
| NFR-6 | 版本兼容告警 | doctor 与适配层在 `tscli version < 0.12.0` 或 JSON 解析失败时给出"升级 tscli"提示，不静默出错 |
| NFR-7 | 可维护性 | 命令入口薄（取数 + 渲染），业务全在适配层与组件层；对照表更新纳入每个 PR 的 checklist（ADR-0006） |

## 6. 里程碑

| 里程碑 | 内容 | 出口条件 |
|---|---|---|
| **M0** ✅（12-16 基线评审通过） | 项目初始化：README / 需求分析 / 对照表 / ADR / git 仓库 | 本文档 + 6 篇 ADR 评审通过 |
| **M1** ✅（12-16 交付，12-17 真机验收通过） | 扩展骨架 + FR-A 全部（对标组）+ FR-C1/C2；用真实 tailnet 数据回填对照表 §四的字段核实项 | 14 命令清单中可实现的 9 个 + menubar + 错误视图可用；对照表状态全部核实 |
| **M2** ✅（12-17 真机验收关闭：三轮反馈修复完毕，keys 写路径闭环实测） | FR-B1–B4 + Widgets（FR-A10）+ policy-view/tailnet-info（P1 读）；contacts-view 因 `account_settings:read` 未授顺延（12-17 批次 A 补授后已交付） | P1 只读管理面全量；小组件入 Raycast 小组件面板 |
| **M3**（进行中） | FR-B5–B8（P2/P3 写操作，含二次确认体系）+ FR-B9（Surge 数据面 opt-in 增强，ADR-0007）。进度：FR-B6（N2/N3 设备写+批量清理）、FR-B9（N18）、N19 写保护已交付，FR-B9 ①真机验收 12-18 通过；N6/N7/N9/N10/N11 只读面 12-17/18 补齐；FR-B5/B7/B8 写面代码 12-18 完成（policy-edit+留档/users-delete/webhooks·oauth-apps CRUD/settings·contacts 写，待批次 B 补授+真机验收） | 破坏性操作全部带确认与留档机制 ✅（代码：confirmAlert + policy 留档）；FR-B9 三态语义经真机双环境验证 ✅（12-18）；写面真机验收待批次 B 授权 |
| **M4** | 打磨与（可选）发布：图标/命名合规、README 使用文档、版本号与 CHANGELOG 流程 | 若发布 Store：以个人 owner 名，避开官方美术资产 |

## 7. 约束与依赖

- **运行依赖**：Raycast（macOS）、本地 tscli 二进制、tscli 侧已配置的 API Key/OAuth（`~/.tscli.yaml` 或 `TAILSCALE_API_KEY`/`TAILSCALE_TAILNET` 环境变量）。
- **授权约束**：所需 scope 逐条声明于 [docs/API-SCOPES.md](API-SCOPES.md)；基线 9 项验证生效（`auth_keys, devices:core, devices:routes, dns, services:read, policy_file:read, devices:posture_attributes:read, devices:posture_attributes, tailnets:read`），2026-12-17 **批次 A 追加只读：8 项生效**（`users:read, account_settings:read, feature_settings:read, webhooks:read, oauth_apps:read, networking_settings:read, device_invites:read, logs:configuration:read`[tscli 子命令凭据 bug，通道待修]）**+ 2 项范围外**（`log_streaming:read`/`logs:network:read`，Personal 套餐门控，§2.2）；`devices:core:read` 由基线 `devices:core` 隐含。**能力面按 Personal 订阅边界裁剪**。新增功能 PR 须同步更新该文档（ADR-0006 流程的一部分）。
- **上游约束**：能力面完全受限于 tscli 命令树（见对照表 §二/§四）；"tscli 能力保持跟踪对齐"是项目长期义务而非一次性动作。
- **开发工具链**：`@raycast/api` + TypeScript + `npm`（官方同款技术栈，利于对标实现细节比对；开发期 `npm run dev` 走 `ray develop`）。

## 8. 风险登记

| # | 风险 | 等级 | 缓解 |
|---|---|---|---|
| R1 | API 限流/配额导致 menubar/status 频繁轮询被封 | 中 | NFR-1 节流 + 缓存 + stale 标注；`refreshInterval` 偏好已交付（10s–1h 可调） |
| R2 | `LastSeen` 滞后使"在线"判断与直觉不符 | 中 | NFR-3 显式标注；文案用"API 视角"措辞 |
| R3 | tscli JSON 字段随版本变动 | 中 | 适配层集中解析 + NFR-6 版本告警 + 对照表 §四触发器 |
| R4 | 用户环境未配置 tscli 凭据，扩展首用即错 | 高 | doctor 前置引导；所有错误分类给出配置指引 |
| R5 | 破坏性管理操作误用（delete key/device/user） | 中 | FR-C3 二次确认 + 默认只读视图优先（P1→P2 分期） |
| R6 | 图标/命名与官方扩展商标冲突（Store 发布时） | 中 | 自制美术资产；name 用 `tscli`（非 `tailscale`），title 避免混淆表述 |
| R7 | Surge 场景语义被误解（用户期望 Connect/Disconnect 存在） | 低 | 对照表 + doctor 指引 + 项目 README"关键差异速览" |

## 9. 开放问题（已确认，2026-12-16）

| # | 问题 | **决议** |
|---|---|---|
| Q1 | 交付形态：单个全功能 TS Extension（ADR-0002）是否符合"一组 Raycast Extension"的预期？ | ✅ 按默认：单扩展；管理增量过大时 M3 评估拆分 `tscli-admin` |
| Q2 | 对标缺失项（Connect/Disconnect/Netcheck 等 5 项本地连接命令 ❌，#8–#12；另 #5 exit-node 因 tscli 字段缺口 ❌，合计 6）是否需要占位命令？ | ✅ 按默认：不占位，只收录对照表（doctor 内含 Surge 指引项） |
| Q3 | 发布 Raycast Store 还是个人安装？ | ✅ 按默认：个人使用优先（`ray develop`）；M4 再议发布 |
| Q4 | Widgets 是否随 M1 抢跑？ | ✅ 按默认：M2；M1 完成后视验证情况可提前 |
