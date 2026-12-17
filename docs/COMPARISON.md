# 功能对照表：Raycast 官方 Tailscale 扩展 ↔ 本项目 ↔ tscli

> **本表是项目的权威活文档（living document）。** 任何功能新增、状态变化、基线升级都必须先更新本表，再改代码。
>
> - 官方基线：`raycast/extensions` commit `aac55db85d95e345886a7f5b331f9f36ff1fbcc3` → `extensions/tailscale`
> - tscli 基线：`v0.12.0`（本机实测 `--help` 命令树）
> - 更新日期：2026-12-18

## 图例

| 标记 | 含义 |
|---|---|
| ✅ 全部实现 | 功能目标一致，体验等价（数据来源不同不算差异） |
| 🟡 部分实现 | 功能保留，但能力/实时性/判定依据弱化，差异在备注说明 |
| 🔁 替代实现 | 目标近似但语义或机制不同，以替代形态提供 |
| ❌ 未实现 | API 路线不可达或暂不排期，注明原因 |
| ➕ 本项目新增 | 官方扩展没有、由 tscli 解锁的能力 |
| ⚪ 不需要 | 官方有而本项目无必要的对应项（如 CLI 缓冲区参数） |

---

## 一、官方扩展功能逐条对照

### 1. 命令（package.json `commands`，共 14 项）

| # | 官方命令（title / name） | 官方底层 | 本项目命令（拟） | 本项目底层（tscli / 其他） | 状态 | 备注 |
|---|---|---|---|---|---|---|
| 1 | All Devices `devices` | 本地 CLI | `devices` | `tscli list devices --all -o json` | 🟡 | 设备列表数据完整 ✅。Mullvad 过滤已实现（`isMullvadDevice` 用 `d.tags`；tscli Device 结构体含 `Tags` omitempty、适配层 `normalizeDevice` 已映射——**"tscli 丢 tags"系误判，2026-12-18 源码更正**）；本 tailnet 无 Mullvad/带 tag 设备故过滤 no-op（数据现实，非能力缺口）。🟡 保留因**未对真实 Mullvad 设备做正向验证**（没验证的不下结论，不升 ✅） |
| 2 | My Devices `my-devices` | 本地 CLI | `my-devices` | `tscli list devices` + 归属过滤 | 🟡 | "我的"判定改为启发式：本机 hostname → `tscli get device --name` 解析出所属 User，再按该 User 过滤；无本地会话概念 |
| 3 | Services `services` | 本地 CLI | `services` | `tscli list services devices -o json` | 🟡 | 依赖 tailnet 启用 Services 特性；保留 Open in Browser 动作（`http://<svc-ip>:<port>`）；HTTPS 证书语义以浏览器为准 |
| 4 | Switch Account `account-switcher` | 本地 App 多账号 | `switch-tailnet` | `tscli config profiles list` + 全局 `-n/--tailnet` | 🔁 | 语义替换：本机登录账号切换 → tailnet/API 上下文切换。仅在扩展内记住选中的 tailnet，**不回写** `config profiles set-active`（见 [ADR-0005](adr/0005-credentials-and-tailnet-context.md)） |
| 5 | Exit Node `exit` | `tailscale set --exit-node=…` | `exit-nodes`（引导空态） | —（见备注） | ❌ | 双重缺口：①"启用/关闭（含 LAN access）"是本地守护进程动作，API 不可达；②**tscli Device 结构体缺 `advertisesExitNode` 字段**（2026-12-18 源码实证 `pkg/apitype/models.go`，无嵌入；`tags` 则有定义——原"两者均丢"已更正）→ 无"列出 tailnet 内 exit node"数据源。命令保留引导空态（指向 Admin Console），上游补 advertisesExitNode 字段则重估为 🟡（§四触发器） |
| 6 | Admin Console `admin` | 打开 URL | `admin-console` | `open https://login.tailscale.com/admin/…`（URL 可配） | ✅ | 本项目面向 Tailscale SaaS；官方针对 self-hosted 控制服务器的 URL 偏好保留可调 |
| 7 | Status `status`（菜单栏副标题，节奏 = 全局偏好 `refreshInterval`，默认 1m；no-view 受 1m 平台 tick 下限，间隔内命中缓存零 API 调用） | `tailscale status --json` | `status` | `tscli get device --name $(hostname)` + `get settings`/`list tailnets` | 🟡 | 可展示：tailnet 名、主机名、IP、API 侧在线（`Connected`/`LastSeen` 分钟级滞后）。不可展示：本地守护进程 connected/disconnected 实时态（Surge 场景无此概念）。**FR-B9 补充**：opt-in 开启后副标题前置"本地(Surge)"路径摘要（`N direct · M relay`/state），关闸时输出与原先完全一致 |
| 8 | Connect `connect` | `tailscale up` | — | — | ❌ | 本地守护进程动作。替代路径：由 Surge（或本机连接管理者）UI 完成，不在本项目范围 |
| 9 | Disconnect `disconnect` | `tailscale down` | — | — | ❌ | 同上 |
| 10 | Toggle Connection `toggle` | up/down 组合 | — | — | ❌ | 同上 |
| 11 | Toggle Tailscale DNS `toggle-dns` | `--accept-dns` | — | — | ❌ | 本机网卡 DNS 接管开关，非 API 能力。注意与 ➕ `MagicDNS`（tailnet 级，`tscli set dns preferences`）语义不同，后者作为新增功能提供 |
| 12 | Netcheck `netcheck` | `tailscale netcheck`（含 DERP 详情） | — | — | ❌ | NAT/UDP 探测只能在本地网络面执行。若未来 tscli 提供 DERP map / 连通性诊断类命令，重新评估（跟踪机制见 [ADR-0006](adr/0006-tracking-alignment-baseline.md)） |
| 13 | Run Doctor `doctor` | 检查/安装 CLI + 守护进程状态 | `doctor` | 见下行 | 🔁 | 替代诊断面（面向 tscli 环境）：① tscli 存在与版本（`tscli version`）；② 配置有效（`tscli config show`）；③ API 可达与凭据有效（`tscli list tailnets`）；④ 本机设备可解析（hostname → device）；⑤ Raycast 偏好 `tscliPath` 校验；⑥ Surge 托管场景的指引文案 |
| 14 | Menu Bar Tailscale `menubar` | 本地 CLI 聚合 | `menubar` | 组合 1/5/7 的 API 数据 | 🟡 | 提供：状态、设备计数/列表、exit nodes、tailnet 切换、打开 Admin。**去掉** connect/disconnect 快捷项。刷新频率由用户经 `refreshInterval` 全局偏好设定（默认 1m；menu-bar 进程常驻可自轮询至 10s 快档，慢档由缓存 TTL 门控 API 调用；ADR-0004 限流考虑）。**打开即渲染**：首屏来自 LocalStorage `menuSnapshot`（上次成功渲染态，24h 过期即弃，错误态不落盘），实时刷新在后台原地替换；快照数据在屏时 Status 行标注 `· cached <相对时间>`（NFR-1）。**FR-B9 补充**：opt-in 开启后新增"Local Data-Plane (Surge)"分区（模块态/direct-relay 计数/home DERP/derpOnly 告警），关闸无痕迹 |

### 2. 小组件（package.json `widgets`，共 2 项）

| # | 官方 Widget | 本项目 Widget（拟） | 本项目底层 | 状态 | 备注 |
|---|---|---|---|---|---|
| W1 | Tailscale Status `connection-status` | `connection-status` | 同命令 7 | 🟡 | 缺"本地是否连接"实时态与 exit-node 使用态；其余字段等价。FR-B9 opt-in 开启后副标题追加"本地(Surge)"路径摘要（N direct · M relay / DERP-only 告警） |
| W2 | Tailscale Devices `tailnet-devices` | `tailnet-devices` | 同命令 1 | ✅ | 在线优先排序（按 API `Connected`/`LastSeen`）。FR-B9 opt-in 开启后在线 peer 副标题带本机关联路径徽标（P2P·Nms / relay·DERP xx） |

### 3. 列表/详情动作（README "Actions"）

| # | 官方动作 | 本项目 | 本项目底层 | 状态 | 备注 |
|---|---|---|---|---|---|
| A1 | Copy IPv4 | `copy-ipv4` | device JSON `Addresses[0]` | ✅ | |
| A2 | Copy IPv6 | `copy-ipv6` | device JSON `addresses[]`（IPv6 项，`--all`） | ✅ | 12-18 实测核实：6 设备 addresses[] 均含 IPv6（fd7a ULA 前缀）；normalizeDevice `ipv6=ips.find(!isIPv4)`，Copy IPv6 动作已接线 |
| A3 | Copy MagicDNS | `copy-magicdns` | `{name}.{tailnet-magicdns-domain}`；域名取 `tscli get dns configuration` | 🟡 | 由 hostname+DNS 配置拼装，而非 CLI 直接回显；需验证与官方一致性 |
| A4 | Run Doctor（错误页跳转） | 同 | 同命令 13 | 🔁 | 语义 = 本项目 doctor |
| A5 | Try Again / Check Again | 同 | 重新执行查询 | ✅ | |
| A6 | Copy Error | 同 | 统一错误模型 | ✅ | 错误需含 tscli stderr 摘要，便于排查 |

### 4. 偏好项（package.json `preferences`）

| # | 官方偏好 | 本项目偏好（拟） | 状态 | 备注 |
|---|---|---|---|---|
| P1 | Tailscale CLI Path `tailscalePath` | `tscliPath`（默认自动发现 `which tscli`，兜底 `/opt/homebrew/bin/tscli`） | ✅ | |
| P2 | CLI 输出缓冲区大小 `tailscaleExecMaxBuffersMB` | — | ⚪ | tscli JSON 输出精简且可控（列表用 `--all` 开关），无此必要 |
| P3 | Debug Logging `verboseLogging` | `debugLogging`（透传 `--debug` / `TSCLI_DEBUG=1`，输出到 Raycast console） | ✅ | |
| P4 | Admin Console URL `adminConsoleURL` | 保留 | ✅ | |
| P5 | Show Hostname / IP / Tailnet Name（status 与 menubar 各自一组） | 保留同名三项 × 两处 | ✅ | |
| P6 | Menu Bar Icon `iconStyle`（4 种） | 保留（美术资产**必须自制**，不得复用官方图标，见风险 R6） | ✅ | |
| P7 | —（官方无） | `tailnetOverride`（固定/记住当前 tailnet，映射全局 `-n`） | ➕ | ADR-0005 |
| P8 | —（官方无） | `refreshInterval` 全局偏好（10s/30s/1m/5m/10m/30m/1h，默认 1m；作用于 Status/Menu Bar/Widgets 的适配层缓存 TTL） | ✅ | 官方为固定 10s 轮询；本项目默认放宽且用户可调（NFR-1）。平台下限：Status/Menu Bar 唤醒 1m、Widget 渲染 5m |

---

## 二、本项目新增功能（tscli 增量能力，官方扩展无对应）

> 排期见 [REQUIREMENTS.md §6 里程碑](REQUIREMENTS.md)。破坏性操作（delete/set）一律二次确认。

> 交付状态列：✅ M2/M3 = 随里程碑交付并真机冒烟；✅ 12-17/12-18 = 后续批次交付（日期标注，零补授只读为主）；未标注 = 未排期；范围外/不排期/不适用见各行备注。

| # | 功能域 | 本项目命令（拟） | tscli 底层 | 优先级 | 交付 | 备注 |
|---|---|---|---|---|---|---|
| N1 | 设备详情与管理 | `device-detail`（只读） | `tscli get device --name/--ip/--device -o json --all` | P1 | ✅ M2 | 含 ClientConnectivity、AdvertisedRoutes/EnabledRoutes 等；posture 属性并入详情 |
| N2 | 设备管理（写） | `device-rename` / `device-tags` / `device-routes` / `device-authorize` / `device-expiry` / `device-ip` / `device-key`（入口=设备行 "Manage (FR-B6 · write)" 动作组，devices/my-devices/exit-nodes 共享） | `tscli set device name·tags·authorization·expiry·ip·key·routes` | ✅ M3 | P2 | 零补授（devices:core/routes 已有）。全部经 `assertWritable`（FR-C5）；破坏性动作另加 `confirmAlert` 原生二次确认。实现注记：pflag 布尔旗标必须 `--approve=true` 形态（空格式会把值吞成位置参）；tags tscli 有提供（结构体含 `Tags` omitempty、适配层映射 `d.tags`）→ 表单预填当前 tags 后全量替换（原"tscli 丢 tags/盲替换"误判 2026-12-18 更正）；routes 审批走 `list routes` pending 多选，撤销为整设备全量（0.12 无单条撤销） |
| N3 | 设备删除 | `device-cleanup`（批量：断线窗口/ephemeral/include-exclude → **dry-run 原文预览** → 输入 `DELETE` 强确认 → `--confirm` 执行）；单设备删除 ❌ | `tscli delete devices`（不带 --confirm 即干跑，官方帮助核实）；`delete device` 仅为 invite/posture/routes 子组，**无删除设备本体的命令**（API 有 `DELETE /device/{id}`，tscli 未暴露→上游 issue 候选） | 🟡 M3 | P2 | 高危三重门（干跑/typed/写保护）。强确认口径修订：批量场景候选名在 dry-run 才可知，故以"预览原文+输入 DELETE+数量行"替代原"输入设备名"（REQUIREMENTS FR-B6 同步） |
| N4 | 子网路由 | `subnet-routes` | `tscli list routes` | ✅ M2 | P1 | 配合 N2 routes 开关 |
| N5 | Auth Keys | `keys`（单命令：list+create form+revoke 确认） | `tscli list/get/create/delete key` | ✅ M2 | P2 | create 默认 ephemeral+最小 scope 并展示风险提示；输出敏感需提示复制语义。归属双模式（Owner 下拉，默认 tag-owned）取决于 tscli 所配认证方式（tailscale-api#authentication 两种均兼容）：trust credentials（本环境）只能建 tag-owned，需 tags ⊆ 客户端预选集（400 实测）；完整授权 API key 可不带 tags 建 user-owned。tscli 0.12 缺 `--user` 仅阻塞"指定他人为属主"（issue 候选），不影响凭据属主默认路径 |
| N6 | 用户与邀请 | `users`（list+detail+delete-user，12-18）；device invites 并入 `device-detail`（按设备取，避免 N+1）；`list invites user` 结构性不可用（/user-invites 不在任何 OAuth scope）；invite 写未做 | `tscli list/get/delete users`、`list invites device` | ✅ 12-18 读 + delete 写代码完成 | P2 | 读 scope 已授；delete-user 高危（confirmAlert 强警示"删唯一 owner 可锁死"），需批次 B `users` 写授 + 真机验收；loginName 属 PII 仅内存渲染 |
| N7 | DNS（tailnet 级） | `dns`（overview + MagicDNS 开关 + nameservers/search paths/split-dns 编辑；split-dns 12-18 增：`domain=nameserver` 逐行表单 → `set dns split-dns --replace` 全量 PUT，空表清空） | `tscli get/set dns …`、`tscli list nameservers` | ✅ M2 + 12-18 split-dns | P1 | MagicDNS 开关与官方 ❌ 的 accept-dns 是不同层（tailnet vs 本机）；split-dns 写走 runText（回执形状未实测，exit 0=成功，同 FR-B6 防解析假失败）；`dns` 写 scope 早已授，零补授 |
| N8 | Policy / ACL | `policy-view`（HUJSON 高亮 + Edit Policy 全量替换 + Restore Last Backup） | `tscli get policy` / `set policy --body [--if-match]` | ✅ M2 读 + 12-18 写代码完成 | P1（读）/ P3（写） | 整文件替换高危；编辑前 `savePolicyBackup` 留档（LocalStorage `policyBackup`），可 Restore 回滚（恢复前先留档当前）；需批次 B `policy_file` 写授 + 真机验收 |
| N9 | Tailnet 管理与设置 | `tailnet-info`（org tailnets + settings 读 + Edit Settings）+ `contacts-view`（account/security/support 三槽读 + Edit Contact，`needsVerification` 标注） | `tscli list tailnets`、`get/set settings`、`get/set contact` | ✅ M2 读 + 12-17 contacts + 12-18 写代码完成 | P1（读）/ P3（写） | settings/contacts 写需批次 B `feature_settings`/`account_settings` 写授 + 验收；SettingsForm 缺字段不发送防清零；contacts 形状 `{account,security,support}×{email,needsVerification}`；PII 仅内存渲染（NFR-5） |
| N10 | Webhooks | `webhooks`（list+detail+create/edit/rotate/delete，12-18；空表裸 `null` 已适配解包） | `tscli list/get/create/set/delete webhook` | ✅ 12-18 读 + 写代码完成 | P3 | 读 scope 已授；写需批次 B `webhooks` 授 + 验收；delete confirmAlert；item 形状未实测（本 tailnet 无）→ 开放记录诚实 KV 渲染（NFR-3） |
| N11 | OAuth Apps | `oauth-apps`（list+detail+create/edit/delete，12-18；`{oauthApps:[…]}` 解包）；token 创建未做 | `tscli list/get/create/set/delete oauth-app` | ✅ 12-18 读 + 写代码完成 | P3 | 读 scope 已授；写需批次 B `oauth_apps` 授 + 验收；delete confirmAlert；item 形状未实测 → 开放记录 KV 渲染 |
| N12 | Posture Integrations | `posture-list·get·create·update·delete` + device posture attributes | `tscli */posture-integration(s)`、`set device posture/attributes` | M3 | P3 |  |
| N13 | Logs（日志投递配置） | `logs-config-view·edit·delete` | `tscli get/list/set/delete logs` | **范围外** | — | 是日志**投递配置**管理，非查日志。**Personal 订阅边界裁定（2026-12-17）**：log_streaming 端点实测 403 `feature not available on current billing plan`（scope 已授仍撞套餐门），Network flow logs 在新版 scope 编辑器中不提供——均为付费套餐能力，整体移出实施范围（非"待实现"） |
| N14 | Services 详情 | 并入 `services` 行内 Detail | `tscli get service` | ✅ M2 | P1 | 与对标命令 #3 合并实现 |
| N15 | Tailnet 创建/删除（API-driven） | — | `tscli create/delete tailnet` | 不排期 | 不排期 | 风险 > 收益；留在 Admin Console |
| N16 | profiles 管理 | 并入 `switch-tailnet` 列表（auth-type 标注） | `tscli config profiles list` / `config show` | ✅ M2 | P1 | 与 #4 配合；不提供 set/delete，避免与用户 CLI 习惯冲突 |
| N17 | tscli agent/completion 子树 | — | — | 不适用 | 不适用 | 与 Raycast 场景无关 |
| N18 | Surge 本地数据面状态（P2P/relay、本机实时态、netcheck 观测） | 并入 status/menubar/device-detail 徽标（只读，不加新命令） | `surge-cli proxy-runtime-status Tailnet --raw`（非 tscli，通道边界见 [ADR-0007](adr/0007-surge-local-dataplane-channel.md)） | ✅ M3（12-17 冒烟 + 12-18 Raycast 真机验收通过） | P2 | **显式 opt-in**（偏好 `surgeDataplaneEnabled`，默认关闭；未勾选=零探测零 UI，spawn 级封锁）；勾选后无 Surge/未启外部控制→空态+指引；语义严格限"本机↔peer"视角；join 主键 nodeId |
| N19 | Write Protection 全局写保护 | 适配层 fail-closed 守卫 + `write-protection` 命令（view：状态/来源/切换/重置/说明）；keys/dns 列表顶部锁条、menubar 状态行、doctor 检查项 | 纯扩展层，无 tscli 依赖 | ✅ M3（12-17 守卫矩阵冒烟通过） | P1 | 官方扩展无此概念（其写面本身小）；默认 ON=只读；LocalStorage 覆盖 + 偏好 `writeProtection` 默认值双轨；M3 新写功能自动继承守卫 |

## 三、汇总统计

| 状态 | 数量 | 条目 |
|---|---|---|
| ✅ 全部实现 | 12 | #6、W2、A1、A2、A5、A6、P1、P3、P4、P5、P6、P8 |
| 🟡 部分实现 | 7 | #1（tags 缺失过滤 no-op）、#2、#3、#7、#14、W1、A3 |
| 🔁 替代实现 | 3 | #4（profiles）、#13（doctor）、A4 |
| ❌ 未实现 | 6 | #5（启用动作 + tscli 字段缺口双因素）、#8、#9、#10、#11、#12 |
| ⚪ 不需要 | 1 | P2 |
| ➕ 新增偏好 | 1 | P7（tailnetOverride） |

> 统计口径：命令 14 + Widget 2 + 动作 6 + 偏好 8 = 30 个对照点（12✅ + 7🟡 + 3🔁 + 6❌ + 1⚪ + 1➕）；官方对应 28 个（P7/P8 为新增偏好），含 6 个 ❌（#5/#8–#12，本地连接面 API 不可达，ADR-0004）。
>
> §二 另列 **16 个 ➕ 新增功能域**：N1–N12、N14、N16、N18、N19（N13 范围外/套餐边界、N15 不排期、N17 不适用）。

## 四、跟踪对齐待办与实测回填（进入 ADR-0006 机制）

### 4.1 待办触发器

| 观察点 | 当前基线事实 | 触发动作 |
|---|---|---|
| tscli 新增 DERP/netcheck 类能力 | v0.12.0 无 | 若有 → #12 重估为 🟡/✅ |
| tscli 新增本地连接控制类能力 | v0.12.0 无（纯 API 定位） | 若有 → #8/#9/#10/#11 重估 |
| tscli 新增 exit-node 启用端点封装 | v0.12.0 无（API 本身无此端点） | 若有 → #5 升级为 ✅ |
| 官方扩展新增/变更命令、widget、偏好 | aac55db 为 14+2+8 | 每次官方变更 → 本表增行并定状态 |

### 4.2 已实测回填（2026-12-16，真实 tailnet `<your-tailnet>.ts.net`）

| 观察点 | 实测结论 | 对实现的影响 |
|---|---|---|
| device JSON 字段风格 | **lowerCamelCase**：`name`(FQDN)/`hostname`/`addresses`/`user`/`lastSeen`/`connectedToControl`/`os`/`nodeId`… | 适配层 normalizeDevice 以 camel 为主候选；在线信号=`connectedToControl`（无 CLI 的 `Online` 字段） |
| `advertisesExitNode` / `tags` 字段（2026-12-18 源码复核更正） | **advertisesExitNode 确被 tscli 丢弃**：`pkg/apitype/models.go` Device 结构体无此字段（无嵌入），API `fields=all` 返回但 Go 反序列化忽略→再序列化缺失。**tags 未被丢**：结构体含 `Tags []string json:"tags,omitempty"`、适配层映射 `d.tags`；输出无 tags 仅因设备未打 tag（omitempty 省略空值）——原"两者均丢"系把 omitempty 空值误读为字段丢弃。单设备多出 `advertisedRoutes/enabledRoutes/oauthClientId` | #5 ❌（advertisesExitNode 缺字段，上游 issue 候选）；#1 🟡 理由改为"未对真实 Mullvad 设备正向验证"（过滤功能性、tags 可用，非丢弃） |
| `list services`（补授后） | 200，形状 `{ "vipServices": [] }` | listServices 解析已适配 `vipServices` 候选 |
| `get policy`（补授后） | 200，返回 **HuJSON 文本**（非 JSON） | M2 policy-view 必须走 `runText`；编辑前留档 |
| `get device posture --device <id>` | 200，`{attributes:{node:os,…}, expiries}` | N2 posture 属性视图数据源确认可用 |
| MagicDNS 名 | device `name` 本身即 FQDN（`dev-a.<your-tailnet>.ts.net`） | A3 直接取 `name`（含点即 FQDN），dnsRoot 推导仅作兜底 |
| self 设备解析 | 本机 hostname/ComputerName 与 API name/hostname **均不匹配**（用户改名 + macOS hostname 全 tailnet 同值 "dev-hostname-uniform"；真机验收复现：My Devices/Status 空） | **self-device 绑定**为一级路径（`LocalStorage.selfDeviceId`，My Devices picker / 行内 "Set as This Machine"）；启发式降级为兜底：CGNAT IP ∩ addresses（Surge 下不可见）→ 精确名 → token 计分（OS 族消歧，唯一胜者才采纳，平局报未决）。解析来源（binding/pref/ip/name/fuzzy/none）在 doctor 与 My Devices 标题显式披露 |
| `list tailnets` | 首轮 404（未授）→ 补授 `tailnets:read` 后 **200**：`{tailnets:[{createdAt,displayName,id,orgId}],totalCount}`——修正"组织级 scope 不适用 tailnet OAuth"的误判；条目无 DNS 名（displayName=账号名） | ADR-0005 会话模型不变；`apiReachability` 降级链保留为韧性设计；`switch-tailnet` 主数据源仍是 profiles；详见 [API-SCOPES §三](API-SCOPES.md) |
| `get dns configuration` | 返回 `{preferences:{magicDNS:true}}` | normalizeDnsConfiguration 已按此形状修正 |
| `config profiles list` | 返回 `{active-tailnet, tailnets:[{name,tailnet,active,auth-type}]}` | listProfiles 已修正解析；#4 名称来源改为 profiles（本地，无需 scope） |
| `surge-cli proxy-runtime-status Tailnet --raw`（2026-12-17 实测，Surge Mac 6.13.0） | 顶层 `{type:"Tailscale", tailscale:{…}}`；**逐 peer**：`connectionType`(direct/relay)/`directAddress`/`derpRegionID/Code`/`handshakeCompleted`/`online/status`/`latencyMs`/`candidateEndpoints`/`stableID`；**本机全局**：`state`(ready)/`derpOnly`/`homeDERPRegionID/Code`/`derpConnections[]`/`reportedEndpoints`/`localEndpoints`/`netcheck{stunProbeCount,regionLatencyMs,lastSuccessAgo}`/`exitNode{status,enabled,selector}`/`dns.records`（脱敏：原始输出含 FQDN/nodeID/端点，永不入档） | N18 数据源确认可用（仅"本机↔peer"视角；offline peer 的 directAddress 为残留需门控）；实施按 ADR-0007。**实施期复测（同日）**：两次采样间隔数分钟即见同一 peer `relay→direct`（latency 12→26ms），实时性成立；**抖动根因经用户实测确认＝活跃度驱动**：无流量→NAT UDP 映射过期→回落常开 DERP；有流量（如 Surge iOS RTT Test）→重新打洞→direct（iOS 后台网络冻结加剧回落频率）。`connectionType`=此刻路径、`directAddress`=P2P 能力（较稳）——徽标取前者属正确语义，非测量噪声；据此徽标三态定稿：`P2P · Nms` / `relay · P2P ready`（有能力暂中继，来流量自升）/ `relay · DERP xx`（无直连路径，流量下持续此态=打洞失败候选），真机三态齐现验证通过；`stableID`（17 位 `n…CNTRL`）与 API `Device.id` 同空间=跨源 join 主键，`addresses` 兜底；关闸时 `runStatus` 抛 `api-denied` 且零 spawn（封锁在进程层） |
| **触发器（已定性）**：tscli 输出暴露 `advertisesExitNode` | v0.12.0 Device 结构体缺该字段（2026-12-18 源码实证）；`tags` 已有定义，不在此触发器 | 候选动作：向 tscli 上游提 issue 请求补 `advertisesExitNode` 字段，暴露后 #5 重估 🟡。#1 的 🟡 与 tags 无关（待真实 Mullvad 设备正向验证，没验证的不下结论） |
