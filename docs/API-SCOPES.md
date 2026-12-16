# API Scope 声明（Tailscale OAuth / API Token）

> 本文件声明本项目各功能所需的 **Tailscale API scope ID**，是配置凭据与诊断权限问题的唯一依据。
> 权威来源：<https://tailscale.com/docs/reference/trust-credentials>（抓取核对日期：2026-12-16）。
>
> 约定：读 scope 以 `:read` 结尾；**写 scope 是不带后缀的裸名**（如 `dns`、`devices:core`）。除 `tailnets:read`/`tailnets` 为组织级外，其余均为 tailnet 级。授权不足的典型报错是 `403 insufficient scope`（注意与"功能未启用"的 `404 not found` 区分，见 §四）。

## 一、M1 已交付命令 → 必需 scope

| 命令 | tscli 调用 | 必需 scope（读） | 备注 |
|---|---|---|---|
| `devices` / `my-devices` / `exit-nodes` | `list devices [--all]` | `devices:core:read` | 本机 self 解析复用同一数据，无需额外 scope |
| `status`（菜单栏副标题） | `list devices` + `get dns configuration` | `devices:core:read` + `dns:read` | dns:read 用于 MagicDNS 域名推导 |
| `menubar` | 同上组合 | `devices:core:read`（+ `dns:read`） | 仅启用"Copy MagicDNS"动作时需要 dns:read |
| `services` | `list services` | `services:read` | 还需 tailnet **启用 Services 特性**（未启用时 API 直接 404，非 scope 问题，见 §四） |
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

## 三、`list tailnets` 的 404（组织级 scope）——已实测

本机实测：`tscli list tailnets` → `GET /organizations/-/tailnets → 404 not found`。

- 原因：`tailnets:read` / `tailnets` 是**组织级** scope。若凭据是 tailnet 级 OAuth client（本项目当前即是），该端点不可用——**不是功能 bug**。
- 项目处理：适配层 `apiReachability()` 在遇到该 404 时自动降级为 tailnet 级探测（`get settings` → `list devices`），`switch-tailnet` 的名称来源改为 profiles 配置（本地，已验证可用）。
- 若你希望"跨 tailnet 发现"能力：需另行创建**组织级 API 密钥**并授予 `tailnets:read`，或给 OAuth client 增加该 scope。**不作为 M1 必需项。**

## 四、403 与 404 的诊断区分（写入 doctor 文案）

| 现象 | 含义 | 处理 |
|---|---|---|
| `403 insufficient scope` | key 缺少本表所列 scope | 按 §一/§二 对照表补授 |
| `GET /tailnet/{t}/services → 404` | **Tailnet Services 特性未启用**（或有 `services:read` 之外的问题）；scope 缺失通常是 403 | 在 Admin Console → 网络特性中启用 Services；本项目 `services` 命令在未启用时显示引导空态 |
| `GET /organizations/-/tailnets → 404` | 组织级 scope 不适用于 tailnet 级凭据 | 见 §三，无需处理 |
| `401` | key 无效/过期 | `tscli config setup` 重新配置 |

## 五、当前环境授权状态（2026-12-16 用户确认 + 实测）

本机凭据：`~/.tscli.yaml` profile `<your-tailnet>.ts.net`，`auth-type: oauth`（tailnet 级）。

**已授予 scope（全部为写级裸名，隐含对应资源的读权限）**：

| 已授予 | 隐含读 | 对本项目的意义 |
|---|---|---|
| `devices:core` | `devices:core:read` ✅（实测 list devices 正常） | M1 设备视图可用；**M2 的 N2 设备写操作/N3 删除已具备权限**（标签写仅限授权时勾选的 tags） |
| `devices:routes` | `devices:routes:read` ✅ | N4 路由视图 + 路由审批写均已具备 |
| `dns` | `dns:read` ✅（实测 get dns configuration 正常） | N7 DNS 域读写均已具备 |
| `auth_keys` | `auth_keys:read` ✅ | N5 Keys 域读写均已具备 |

**缺口对照**：

| 需求 | scope | 状态 | 行动 |
|---|---|---|---|
| M1 `services` 命令 | `services:read`（只读即可） | ❌ 未授予；实测端点返回 404（404 更倾向"特性未启用"，见 §四——补授后若仍 404 则去 Admin Console 启用 Tailnet Services） | **请补授 `services:read`** |
| M1 `status`/`menubar`/`devices`/`doctor` | devices:core:read + dns:read | ✅ 已覆盖 | 无需动作 |
| M2 policy-view（N8） | `policy_file:read` **+捆绑** `devices:posture_attributes:read`（devices:core:read 已有） | ❌ 缺 policy_file:read 与 posture 读 | M2 前补授 |
| M2 设备 posture 属性写（N2 子集） | `devices:posture_attributes` | ❌ 缺 | M2 前补授 |
| M3 settings/webhooks/oauth-apps/users 等 | `feature_settings*`, `webhooks*`, `oauth_apps*`, `users*`, `account_settings*`, `logs:*`, `log_streaming*`, `networking_settings*` | ❌ 未授 | 按 M3 排期再议，**暂不申请**（最小授权原则） |
| 跨 tailnet 发现（可选） | `tailnets:read`（组织级） | ❌ tailnet OAuth 不适用（§三） | 需要时单独建组织级密钥；默认不做 |

**结论**：当前授权集 {auth_keys, devices:core, devices:routes, dns} 已**提前解锁 M2 的大部分写能力**（设备管理/路由/Keys/DNS 编辑）。项目排期上可将 N2/N4/N5/N7 视为"权限就绪，待 UI 实现"；唯一 M1 级缺口是 `services:read`。

## 六、跟踪对齐

scope 命名或端点行为若随 Tailscale API 演进变化（尤其 legacy scope `devices`/`acl` 的退役），按 [ADR-0006](adr/0006-tracking-alignment-baseline.md) 流程更新本文件；适配层错误分类（`src/api/tscli.ts` classifyExit）在遇到 `insufficient scope` 字样时应映射为 `auth` 类并附本文件链接指引。
