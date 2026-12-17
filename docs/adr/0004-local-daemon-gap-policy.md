# 0004. 本地守护进程能力缺口：不伪装、显式降级与剔除

- 状态：Accepted（被 [ADR-0007](0007-surge-local-dataplane-channel.md)（Accepted）部分取代："本机实时态"与"netcheck 只读观测"经 Surge 通道补全（opt-in），并收回备选方案中对 Surge 接口的整体弃案——限只读；其余 ❌ 项维持）
- 日期：2026-12-16

## 上下文

官方扩展有 5 项能力在物理上依赖本机 tailscale 守护进程/网络面，Tailscale SaaS API（tscli 的全部能力面）**不提供对应端点**：

| 官方能力 | 依赖 | API 替代可行性 |
|---|---|---|
| Connect / Disconnect / Toggle（`tailscale up/down`） | 本地 daemon | 无 |
| Toggle Tailscale DNS（`--accept-dns`） | 本机 DNS 接管 | 无（MagicDNS 是 tailnet 级，语义不同） |
| Netcheck（NAT/DERP 探测） | 本地网络探针 | 无 |
| Exit Node 的"启用/关闭（含 LAN access）" | 本地路由决策 | 无（仅能列出 tailnet 内 advertise 了 exit node 的设备） |
| Status 的"本机是否已连接"实时态 | 本地 daemon | 弱替代（API `Connected`/`LastSeen`，分钟级滞后） |

可选的"补洞"路径：驱动 Surge 的界面/接口，或回退调用 `tailscale` CLI——前者使项目耦合到另一产品的私有接口，后者在目标场景（CLI 不可用）恰好不成立。

## 决策

1. **不做占位伪命令、不耦合 Surge 私有接口、不在本项目内调用 `tailscale` CLI**：上述 5 项在 v1 manifest 中不出现（对照表 #8–#12 标 ❌），原因与替代操作路径（去 Surge/客户端 UI）写入 doctor 指引与 README。
2. **能降级的降级**：`status`/`connection-status` widget/`menubar` 以"API 视角"呈现——数据可得即展示，并在 UI 可感知处标注语义差（NFR-3），例如 stale 时间戳、"LastSeen 5 分钟前"措辞。
3. **Exit Node 保留为只读视图**（对照表 #5 🟡）：列设备、复制 IP、打开 Admin，文案明确"启用请在客户端/Surge 操作"。
4. **menubar/status 刷新节奏放宽**：官方 menubar 固定 10s、status 1m；本项目默认 ≥60s 且可配（P8），理由：跨网 API 轮询的配额与功耗代价（NFR-1）。
5. 若未来 tscli 出现相关能力（如 DERP map 类命令），按对照表 §四触发器重估——届时本 ADR 的 ❌ 清单可被新 ADR 部分取代。

## 后果

- 正面：预期清晰，避免"看起来能用其实没连上"的误导；不引入 Surge 耦合，项目边界=Raycast+tscli。
- 负面：功能清单与官方存在 5 项硬缺口，"对标"是不完全对标——这正是对照表存在的原因；部分用户仍需切换多个 UI 完成本地连接操作（R7）。

## 备选方案

- 占位命令（触发即报错提示去 Surge）：给 Raycast 全局搜索添噪且无法真正执行，除非用户明确要（REQUIREMENTS Q2），默认弃。
- 通过 AppleScript/URL Scheme 驱动 Surge：非公开稳定接口，风险与维护成本高于收益，弃（留作个人外部工作流）。
