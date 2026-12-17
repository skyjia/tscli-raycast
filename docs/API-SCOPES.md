# API Scope 声明（Tailscale OAuth / API Token）

> 本文件声明本项目各功能所需的 **Tailscale API scope ID**，是配置凭据与诊断权限问题的唯一依据。
> 权威来源：<https://tailscale.com/docs/reference/trust-credentials>（抓取核对日期：2026-12-16）。
>
> 约定：读 scope 以 `:read` 结尾；**写 scope 是不带后缀的裸名**（如 `dns`、`devices:core`）。除 `tailnets:read`/`tailnets` 为组织级外，其余均为 tailnet 级。
> **重要（实测修正）**：tailnet 级 OAuth 凭据下"缺 scope"表现为 **404 not found** 而非 403——诊断必须用 §四 的对照实验法，不能凭状态码单点定性。

## 一、M1 已交付命令 → 必需 scope

| 命令 | tscli 调用 | 必需 scope（读） | 备注 |
|---|---|---|---|
| `devices` / `my-devices` / `exit-nodes` | `list devices [--all]` | `devices:core:read` | 本机 self 解析复用同一数据，无需额外 scope |
| `status`（菜单栏副标题） | `list devices` + `get dns configuration` | `devices:core:read` + `dns:read` | dns:read 用于 MagicDNS 域名推导 |
| `menubar` | 同上组合 | `devices:core:read`（+ `dns:read`） | 仅启用"Copy MagicDNS"动作时需要 dns:read |
| `services` | `list services` | `services:read` | 还需 tailnet **启用 Services 特性**；注意 404 无法区分两者（§四对照实验法定性） |
| `switch-tailnet` | `config profiles list`（本地） | **无** | profiles 读自 `~/.tscli.yaml`，不经 API |
| `admin-console` | 无（开浏览器） | **无** | |
| `doctor` | `version` + 可达性探测（`list devices` 兜底） | `devices:core:read` | 探测为只读、幂等 |

**M1 最小授权集**（当前 key 至少应包含）：

```
devices:core:read  dns:read  services:read
```

## 二、规划功能（M2/M3 backlog）→ 届时需追加的 scope

按里程碑分批申请，避免一次性放权过大（安全基线：只开当前迭代需要的 scope）。

| 功能域（对照表编号） | 命令 | 读 scope | 写 scope | 特殊依赖 |
|---|---|---|---|---|
| 设备详情/路由 N1/N4 | device-detail, subnet-routes | `devices:core:read`, `devices:routes:read`, `devices:posture_attributes:read` | — | — |
| 设备管理 N2 | device-rename/tags/routes/authorize/expiry/ip | — | `devices:core`（属性/授权/标签）, `devices:routes`（路由审批）, `devices:posture_attributes`（posture 属性写） | `devices:core` 需预先勾选允许操作的 tags |
| 设备删除 N3 | delete-device(s) | — | `devices:core` | 高危 |
| Auth Keys N5 | list/create/delete key | `auth_keys:read` | `auth_keys` | 带 posture 属性的 ephemeral key 另需 `devices:posture_attributes` |
| 用户/邀请/联系人 N6 | users, invites, contacts | `users:read`, `device_invites:read`, `account_settings:read` | `users`, `device_invites`, `account_settings` | — |
| DNS（tailnet 级） N7 | dns-* 视图与编辑 | `dns:read` | `dns` | M1 已要求 dns:read |
| Policy/ACL N8 | policy-view/edit | `policy_file:read` | `policy_file` | **policy_file:read 必须搭配 `devices:core:read` + `devices:posture_attributes:read`；policy_file（写）搭配 `devices:posture_attributes` + `devices:core:read`**（上游文档明确的要求） |
| Tailnet 列表/设置 N9 | tailnets-list, settings-view/edit | `feature_settings:read`（settings 读取）；`tailnets:read`（**组织级**，见 §三） | `feature_settings`（settings 写） | `GET /settings` 是"按字段定 scope"的端点：改哪类设置就要哪类 scope（policy 字段用 policy_file、HTTPS 证书用 networking_settings、其余多用 feature_settings） |
| Webhooks N10 | webhooks-* | `webhooks:read` | `webhooks` | 密钥轮换属写 |
| OAuth Apps N11 | oauth-apps-* | `oauth_apps:read` | `oauth_apps` | node-attribute app 需 `devices:posture_attributes` |
| Posture Integrations N12 | posture-* | `feature_settings:read` | `feature_settings` | — |
| Logs 投递配置 N13 | logs-config-* | `logs:configuration:read`, `log_streaming:read`, `logs:network:read` | `log_streaming`, `logs:network` | 私有投递目标另需 `device_invites` + `policy_file` |
| HTTPS 证书（设置子域） | settings 视图扩展 | `networking_settings:read` | `networking_settings` | |
| API Token 可见性（诊断） | doctor 增强 | `api_access_tokens:read` | `api_access_tokens` | 可选；任何 scope 都允许读自身 key |

> 任何 scope 均隐含允许 `GET /api/v2/tailnet/{tailnet}/keys/{keyId}`（查看当前凭据元数据），doctor 未来可用它展示"当前 key 的 scope 列表"。

## 三、`list tailnets` 与组织级 scope（2026-12-16 两轮实测修正）

- 首轮（未授 `tailnets:read`）：`GET /organizations/-/tailnets → 404`——当时误判为"tailnet 级凭据不可用组织级端点"。
- 二轮（补授后）：**200 OK**。实测形状 `{ tailnets: [{ createdAt, displayName, id, orgId }], totalCount }`。
- **修正结论：tailnet 级 OAuth client 可以持有并使用组织级 scope**（`tailnets:read`），授予即生效；此前的 404 就是"缺 scope 伪装 404"（§四）的又一实例，而非端点不适用。
- 注意 `displayName` 是账号显示名（本例为 Apple relay 邮箱），**不含 tailnet DNS 名**；`-n` 可用的真实 tailnet 标识仍应取 profiles（`<your-tailnet>.ts.net`）。`switch-tailnet` 同时展示两个来源。
- 项目处理保留：`apiReachability()` 对 404 的 tailnet 级降级探测仍然有价值（换 key/收紧授权时不碎）。

## 四、错误信号语义（2026-12-16 受控实验修正）

**原假设"403=缺 scope / 404=特性未启用"已被实测推翻。** 对照实验：对三个**确定未授予** scope 的端点发起调用——

| 对照端点（scope 未授） | 实际返回 |
|---|---|
| `GET /users`（无 `users:read`） | **404 not found** |
| `GET /webhooks`（无 `webhooks:read`） | **404 not found** |
| `GET /contacts`（无 `account_settings:read`） | **404 not found** |
| `GET /keys`（有 `auth_keys`） | 200（返回 `null`，数据为空但成功） |
| `GET /devices`（有 `devices:core`） | 200 |

**结论：tailnet 级 OAuth 凭据下，权限拒绝统一伪装为 `404 {"message":"not found"}`，不会返回 403。** 因此：

- 单看某端点 404 **无法区分**"缺 scope / 特性未启用 / 资源为空"三种成因；
- 可靠定性方法是**对照实验**：同凭据下已知已授端点应 200、已知未授端点应 404，待测端点落在哪一组即哪一类；
- `401` 仍是凭据无效/过期的明确信号；`GET /organizations/-/tailnets → 404` 见 §三（组织级不适用，无需处理）。

> 对 services 404 的最终定性（补授验证后执行）：若 scope 确认生效仍 404 → 去 Admin Console 启用 Tailnet Services 特性；`services` 命令在空/不可用时显示引导空态。

## 五、当前环境授权状态（2026-12-16 用户确认 + 实测）

本机凭据：`~/.tscli.yaml` profile `<your-tailnet>.ts.net`，`auth-type: oauth`（tailnet 级）。

**已授予 scope（全部为写级裸名，隐含对应资源的读权限）**：

| 已授予 | 隐含读 | 对本项目的意义 |
|---|---|---|
| `devices:core` | `devices:core:read` ✅（实测 list devices 正常） | M1 设备视图可用；**M2 的 N2 设备写操作/N3 删除已具备权限**（标签写仅限授权时勾选的 tags） |
| `devices:routes` | `devices:routes:read` ✅ | N4 路由视图 + 路由审批写均已具备 |
| `dns` | `dns:read` ✅（实测 get dns configuration 正常） | N7 DNS 域读写均已具备 |
| `auth_keys` | `auth_keys:read` ✅ | N5 Keys 域读写均已具备 |

**2026-12-16 用户补授**：除 §五 缺口表中"M3 settings/webhooks/oauth-apps/users 等"一行外，其余缺口（`services:read`、`policy_file:read`、`devices:posture_attributes:read`、`devices:posture_attributes`、`tailnets:read`）已全部加入 OAuth client 并验证生效。当前授权集：

```
auth_keys  devices:core  devices:routes  dns  services:read  policy_file:read
devices:posture_attributes:read  devices:posture_attributes  tailnets:read
```

**补授复核（2026-12-16 第二轮，用户修正授权后）**——全部转绿：

| 探测 | 结果 | 判读 |
|---|---|---|
| `list services` | **200** `{ "vipServices": [] }` | ✅ `services:read` 生效；tailnet 暂无服务（空列表，非错误）。适配层已按 `vipServices` 形状修正 |
| `get policy` | **200**，返回 HuJSON 策略文本 | ✅ `policy_file:read`（+捆绑 `devices:posture_attributes:read`/`devices:core:read`）生效。注意：这是文本输出，M2 policy-view 走 runText |
| `get device posture --device <id>` | **200**，`{attributes:{node:os,…}}` | ✅ posture 读生效 |
| 对照组 `list users` / `list webhooks` / `get contacts` | 均 404 | ✅ 与"未授组伪装 404"的 §四语义一致，实验自洽 |
| 第一轮 404 的原因 | — | **首轮授权确实没有落对**（用户确认重新操作后全部生效）——印证 §四对照实验法比单看 404/403 可靠 |

**缺口对照（复核后）**：

| 需求 | scope | 状态 | 行动 |
|---|---|---|---|
| M1 `services` 命令 | `services:read` | ✅ 已生效（200，当前服务列表为空——tailnet 未发布服务时属正常，无需启用特性也能返回空） | 无 |
| M1 `status`/`menubar`/`devices`/`doctor` | devices:core:read + dns:read | ✅ | 无需动作 |
| M2 policy-view（N8） | `policy_file:read` + 捆绑读 | ✅ 已生效 | M2 实现时注意 HuJSON 文本形态 |
| M2 设备 posture 属性读写 | `devices:posture_attributes(:read)` | ✅ 读已生效（写待 M2 实测） | 无 |
| M3 settings/webhooks/oauth-apps/users 等 | 见下方"M3 启动补授清单" | 🟡 批次 A 核实 **8/10 生效**（复核轮含 device_invites）；`logs:network:read`+`log_streaming:read` 经 Personal 订阅边界裁定**范围外**（付费能力，新版 scope 界面无 Network flow logs 条目/实测 403 套餐门）；`logs:configuration:read` 已授但 tscli 子命令凭据 bug 通道待修；`networking_settings:read` 经 `get settings` 可消费（2026-12-18 更正：非"无对应命令"，settings 命令覆盖网络字段） | 无阻塞——M3 读视图按剩余 8 项动工 |

**M3 启动补授清单（2026-12-17，scope ID 已对照 trust-credentials 官方页核实）**

*批次 A——只读视图（M3 首批全授，无写风险）*：
`users:read`、`device_invites:read`、`account_settings:read`、`feature_settings:read`、`webhooks:read`、`oauth_apps:read`、`logs:configuration:read`、~~log_streaming:read~~、~~logs:network:read~~、`networking_settings:read`
**复核修订（2026-12-17，Personal 订阅边界裁定）**：`log_streaming:read`（实测 403 套餐门）与 `logs:network:read`（新版 scope 配置界面无此条目）**移出清单**——付费套餐能力，不在支持面；`log_streaming:read` 已授的可留着无害，但对应视图不再实施。

**批次 A 授权后对照实验验证（2026-12-17，只读探针，仅回显端点形状与状态，无真实标识）**

| scope | 探针命令 | 结果 | 判读 |
|---|---|---|---|
| `users:read` | `list users` | 200（数组：id/displayName/role/status/deviceCount…） | ✅ 生效 |
| `account_settings:read` | `get contacts` | 200 `{account,security,support}` | ✅ 生效（12-17 已由 `contacts-view` 消费；写 scope `account_settings` 属批次 B，有意未授，编辑留 Admin Console） |
| `feature_settings:read` | `get settings` | 200（approval/autoUpdate/keyDuration/httpsEnabled…全字段） | ✅ 生效 |
| `webhooks:read` | `list webhooks` | 200（空表；tscli 输出 `null` 而非 `{webhooks:[…]}` 包裹——实施 webhooks 视图时注意适配层解包形状） | ✅ 生效 |
| `oauth_apps:read` | `list oauth-apps` | 200 `{oauthApps:[…]}` | ✅ 生效 |
| `log_streaming:read` | `get logs stream --type configuration` | **403** `feature not available on current billing plan` | scope 已通过（403=过了权限门再撞计费门，对照"未授权 404 伪装"），但**能力属付费套餐** → 按 Personal 订阅边界裁定（2026-12-17 用户）整体**范围外**（N13 移出实施，见 COMPARISON） |
| `device_invites:read` | 复核轮 `list invites device --device <nodeId>` | **200**（空表 null；原 `list invites user` 404） | ✅ **生效**。官方 scope 目录中 `device_invites(:read)` 只覆盖 `/device/{id}/device-invites` 与 `/device-invites/{id}`；**`user-invites` 端点全文 0 处、不在任何 OAuth scope 下**——tscli `list invites user` 对 trust credentials 结构性不可用（上游 issue 候选/文档缺口），非授权问题 |
| `logs:network:read` | `list logs network` | 404 `/logging/network?start&end` | ❌ **未授，且确认为 Personal 之外订阅的能力 → 范围外**（2026-12-17 用户裁定套餐边界）。实测：现行 Admin Console scope 配置界面 Logging 分组仅有 **Log Streaming**（`log_streaming*`）与 **Audit Logs**（`logs:configuration*`，"Read configuration audit logs"），**无 Network flow logs 条目**（对照文档：`logs:network:read` = "read network flow logs"，端点 `GET /logging/network` + `GET /settings` network-logging 部分——命名与 tscli 端点均对齐，属**平台套餐门控**：功能不在订阅内→scope 不进可选清单）。此前一轮"picker 标签 Network flow logs (read-only)"的说法基于另一版对话框截图，以最新 UI 实测为准作废。网络流量日志视图随 N13 一并移出实施范围（REQUIREMENTS §2.2、COMPARISON N13） |
| `logs:configuration:read` | `list logs config` | tscli 本地报 `Either api-key or both oauth-client-id…`，**HTTP 未发出**（同凭据其余命令全正常；补 `-s 7d` 依旧） | ⚠️ tscli 0.12 缺陷：该子命令凭据校验不读全局配置（上游 issue 候选）。**scope 验证被通道阻塞**，待 tscli 修复或随功能实施时再验 |
| `networking_settings:read` | `get settings` | 200，返回 `httpsEnabled/regionalRoutingOn/routeSelection/aclsExternallyManagedOn` 等网络字段（2026-12-18 实测） | ✅ 可经 `get settings` 消费（**更正**：原"tscli 无对应端点命令"不成立——`get/set settings` 覆盖网络字段，`set settings` 有 `--network-flow-logging/--regional-routing/--route-selection`，只是无独立 `networking-settings` 子命令） |
| （控制组）`devices:core:read` | `list devices` | 200（6 设备字段全） | ✅ 基线自洽，实验可信 |

*批次 B——写能力（随对应功能实施时才授，最小授权）*：

> **实施进度（2026-12-18）**：下表写功能的**代码已全部实现**（policy-edit/users-delete/webhooks·oauth-apps CRUD/settings·contacts 写，10 个适配层写函数 + AdminForms，全经 `assertWritable`，破坏性删除 confirmAlert，policy 编辑前留档）。**这些写 scope 尚未授予**——需用户在 Admin Console 按下表补授后做真机写入验收；未授时写入到达 API 会 404（缺 scope 伪装）。Write Protection 默认 ON，补授后仍需显式关闸才放行。
| 功能 | 需追加（裸名=写） | 捆绑要求 |
|---|---|---|
| FR-B5 policy-edit | `policy_file` | `devices:posture_attributes` ✓已有 + `devices:core:read`（建议随批加入，当前只有裸 `devices:core`，捆绑字面要求 :read 变体） |
| FR-B7 users/invites/contacts 写 | `users`, `device_invites`, `account_settings` | — |
| FR-B8 settings/posture 写 | `feature_settings` | — |
| FR-B8 webhooks/oauth-apps 管理 | `webhooks`, `oauth_apps` | oauth_apps(node-attribute) 需 `devices:posture_attributes` ✓已有 |
| ~~FR-B8 logs 投递/流配置~~ | ~~`log_streaming`, `logs:network`~~ | **范围外（2026-12-17 Personal 边界裁定）**：log streaming/网络流量日志为付费套餐能力（实测 403 billing-plan 门、scope 界面无条目），N13 移出实施；配置审计日志读（`logs:configuration:read`，Personal 可授）仍在范围内 |
| HTTPS 证书设置 | `networking_settings` | — |

*无需补授*：**FR-B6 设备写操作**（rename/tags/authorize/expiry/ip/routes 审批 + 批量清理）——`devices:core`、`devices:routes`、`dns` 已在当前授权集；2026-12-17 已实施（N2 ✅/N3 🟡），写路径全部继承 `assertWritable`。单设备删除不受 tscli 0.12 暴露（非 scope 问题）。
| 跨 tailnet 发现 | `tailnets:read`（组织级） | ✅ 已授且生效（org 端点 200；返回 displayName/id，无 DNS 名，见 §三） | 无；后续做"组织内多 tailnet 全景"视图时再消费 id |

**结论（2026-12-16 三轮定版）**：**M1 全命令 scope 面已齐**（含 services 与跨 tailnet 发现）；M2 的 N1–N5、N7、N8 权限就绪，仅 M3 类端点按最小授权原则有意未开。当前完整授权集：`auth_keys, devices:core, devices:routes, dns, services:read, policy_file:read, devices:posture_attributes:read, devices:posture_attributes, tailnets:read`。
**批次 A 追加（2026-12-17 验证 + Personal 边界裁定）**：确认生效 8 项 `users:read, account_settings:read, feature_settings:read, webhooks:read, oauth_apps:read, networking_settings:read, device_invites:read, logs:configuration:read(通道待修)`（device_invites 经复核轮 200——注意 tscli `list invites user` 走 `/user-invites` 不在任何 OAuth scope 下，结构性不可用；logs:configuration scope 已授但 tscli 子命令有本地凭据 bug 待上游修）。**范围外 2 项**：`logs:network:read`（网络流量日志）、`log_streaming:read`（日志投递流配置）——均 Personal 之外的订阅能力（前者新版 scope 界面无条目、后者实测 403 billing-plan 门），按套餐边界裁定移出实施，N13 作废。**消费进度（2026-12-18）**：`users:read`→`users`、`webhooks:read`→`webhooks`、`oauth_apps:read`→`oauth-apps`、`device_invites:read`→`device-detail` invites 节、`account_settings:read`→`contacts-view`（12-17）均已落地只读视图；对应写 scope（`users`/`webhooks`/`oauth_apps`/`account_settings` 裸名）属批次 B，有意未授。

**实测约束（2026-12-17，keys 写路径）**：Tailscale API 有两种认证方式（[tailscale-api#authentication](https://tailscale.com/docs/reference/tailscale-api#authentication)），本项目要求**两者均兼容**——**完整授权 API key**（有创建者用户属主）与 **trust credentials**（OAuth 客户端，delegated fine-grained control；本环境用后者，授权集见上）。认证方式决定 auth key 的默认可建归属：API key → **user-owned**（不带 tags 即可，设备随该用户离场而失联）；trust credentials 无用户属主，**只能建 tailnet/tag-owned**：空 tags → 400 `tailnet-owned auth key must have tags set`；tag 不在客户端预选集 → 400 `requested tags [...] are invalid or not permitted`（`devices:core` 仅覆盖预选 tag 绑定，见 §一）。`keys` 表单的 Owner 下拉即表达这一凭据相关能力（默认 tag-owned；tag 模式校验 tags 非空，user 模式忽略 tags——配 API key 时才走得通）。tscli 0.12 无 `--user` 只影响"指定他人为属主"，不影响凭据属主默认路径。400 归类见 `classifyExit` 的 `bad-request`（勿误判为 auth）。

**人工确认（2026-12-17，Admin Console → OAuth clients）**：本客户端配置的 Tags = **{`tag:tscli`}**（客户端 ID 等标识不入文档）。对照 [docs/features/tags](https://tailscale.com/docs/features/tags) 的 tag 指派规则即可完整解释实测：请求 `[tag:tscli]` 属"与认证实体 tag 全集精确一致"路径 ✓（policy `tagOwners` 指向用户本人是冗余的第二重）；任何其他 tag（含 `tag:mullvad-exit-node`）既不匹配全集、客户端 tag 亦不 own 之 → 400。⚠️ 边界说明：`tag:tscli` 只是**本机当前客户端配置的观测结果**（tag 名为用户自由起名），**不是项目约定**——项目对 tag 名完全中立，任何 tailnet 的扩展安装者按其 OAuth 客户端实际 tag 集使用，表单自由输入、仅做"tag 模式下非空"这一项校验。

**FR-B9（Surge 数据面）无 scope 影响**：该通道为纯本地 `surge-cli` 查询（只读、opt-in），不触任何 Tailscale HTTP 端点，授权集不因它变化。

**发布主体**：`package.json` 已**省略** `owner` 字段（Raycast 未加入组织时该字段可不填；`ray publish` 自动归属到已关联 GitHub 的认证个人账号）。历史上曾尝试填写 org/个人 handle 作为 owner，均因 `ray lint` 仅查 `/api/v1/organizations/<handle>`（个人账号必然 404）而放弃——属校验子项限制，非配置错误。

## 六、跟踪对齐

scope 命名或端点行为若随 Tailscale API 演进变化（尤其 legacy scope `devices`/`acl` 的退役），按 [ADR-0006](adr/0006-tracking-alignment-baseline.md) 流程更新本文件；适配层错误分类（`src/api/tscli.ts` classifyExit）在遇到 `insufficient scope` 字样时应映射为 `auth` 类并附本文件链接指引。
