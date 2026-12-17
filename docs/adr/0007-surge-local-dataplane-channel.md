# 0007. Surge 本地数据面状态通道（只读、可选、降级）

- 状态：Accepted（2026-12-17 用户验收通过）
- 日期：2026-12-17
- 关联：修订 [ADR-0003](0003-tscli-only-data-channel.md) 的通道边界；部分取代 [ADR-0004](0004-local-daemon-gap-policy.md) 决策 1/5 与 ❌ 清单；扩展 [ADR-0006](0006-tracking-alignment-baseline.md) 的基线集合

## 上下文

ADR-0004 曾把"驱动 Surge 的界面/接口"列为弃案，理由是耦合另一产品的私有接口。2026-12-17 的新证据推翻了"不可得"的前提：

1. **本机 Surge（macOS 6.13.0，实测）内嵌 Tailscale 运行时**，`surge-cli proxy-runtime-status Tailnet --raw` 返回结构化 JSON，包含**本机 ↔ 各 peer 的数据面路径状态**：
   - 逐 peer：`connectionType`（`direct`/`relay`，当前实际路径）、`directAddress`（已建立的直连地址，即 P2P 能力）、`derpRegionID/Code`（中继区域）、`handshakeCompleted`、`online/status`、`latencyMs`、`candidateEndpoints`；
   - 本机全局：`state`（如 `ready`）、`derpOnly`、`homeDERPRegionID/Code`、`derpConnections[]`、`reportedEndpoints/localEndpoints`、`netcheck`（STUN 探测统计、各 DERP region 延迟、`lastNetcheckAgo`）、`exitNode.status/enabled/selector`（本机 Surge 侧退出节点选择态，只读观测）。
2. **SaaS API 无此信息**：`client_connectivity` 只描述单设备→控制面，pairwise 数据面路径仅连接两端的本地运行时可知。tscli 永远不会长出这个能力（其定位即 API 封装），ADR-0004 §5 预留的"待 tscli 补能力"触发器等不来。
3. 该项目立项动机正是"Surge 托管 Tailscale 的 Mac"——对目标用户（含开发者本人），`surge-cli` 恰是**其环境下唯一可用**的本地数据面状态源；而官方扩展的 `tailscale status --json` peer 直连/中继展示，在此环境本无替代（对标缺口）。

同时必须正视反向理由（ADR-0004 当时的顾虑仍然部分成立）：接口非 Tailscale 官方、文档少、字段随 Surge 版本变动、且**并非所有用户都装 Surge**。

## 决策

1. **通道边界修订**（对 ADR-0003）：
   - Tailscale **SaaS API 的数据与操作仍只经 tscli**——这条不变；
   - 新增一条**正交的、只读的"本地数据面状态通道"**：spawn 本地 `surge-cli`（argv 数组、无 shell 拼接，纪律同 ADR-0003），命令面**永久限定为 `proxy-runtime-status Tailnet --raw`** 这一只读查询；**禁止**调用 surge-cli 任何写/控制子命令、禁止触碰 Surge 配置接口。
   - 实现归适配层独占：新模块 `src/api/surge.ts`（与 `tscli.ts` 并列，commands 仍只 import `src/api/*`），复用 TTL 缓存（`refreshInterval` 偏好同源）与错误分类模式；**任何 spawn 前必须先过 `surgeDataplaneEnabled` 开关（决策 3）**；新增错误形态：`surge-cli-missing`（二进制不可发现：偏好 `surgeCliPath` → `which` → 常见安装路径）、`api-denied`（Surge 未启用外部控制）、`parse`。
2. **能力范围（严格限定"本机 ↔ peer"视角）**：
   - 填补 ADR-0004 ❌ 清单中的两项：**"本机是否已连接"实时态**（`state=ready` 为真本地信号，取代 API LastSeen 弱替代）与 **Netcheck 的只读观测**（`netcheck`/`homeDERP` 为 Surge 周期探测的结果，不主动触发）；
   - 新增能力（N18 ➕）：**逐 peer 的 P2P/中继路径徽标**（direct/relay/directAddress/region/latency）——对标官方 `tailscale status` 的 peer 路径展示；
   - **不填补**的仍为 ❌：Connect/Disconnect/Toggle、Toggle-DNS、exit-node 的**启用动作**（只读观测 `exitNode.status` 不构成启用能力）；`peerRelay`（本机为其他设备做中继的配置）不进 v1 范围。
   - 语义红线：UI 一律标注来源"**本地 (Surge)**"；不得由"本机↔A 直连、本机↔B 直连"外推"A↔B 直连"；offline peer 的 `directAddress`/`derpRegion` 是上次会话残留，展示时按 `online/handshakeCompleted` 门控。
3. **显式 opt-in 功能项（用户裁定，2026-12-17）**：整块能力挂在新增全局偏好 **`surgeDataplaneEnabled`（checkbox，默认 false）**之下，对用户是一个可选功能项，三态语义：
   - **未勾选**：适配层对 surge-cli **零探测、零 spawn**；所有数据面 UI（本机实时态、P2P/relay 徽标、netcheck 观测）不渲染；doctor 对应项显示"未启用（可在偏好中开启）"。即——不勾选 = 功能不存在。
   - **已勾选、检测失败**（无 Surge / CLI 不在 PATH / 外部控制未启用 / tailnet 模块未开）：既有命令行为仍不变；数据面 UI 区块显示明确空态 + 启用指引（含 Surge 版本要求与外部控制开关位置）。
   - **已勾选、检测成功**：N18 能力完整启用。
   `surgeCliPath`（可选，覆盖自动发现）与上述探测链进全局偏好；doctor 增"Surge 本地通道"检测项（同 A6 诊断面）。
4. **隐私纪律**：`--raw` 输出含真实 FQDN、node ID（`n…CNTRL`）、内/外网端点与流量计数——**原始样例永不入仓库**；文档/COMPARISON §四 只登记脱敏字段形状；UI 仅本机展示，Copy 类动作默认不复制整机 peers 全量（防截图外泄时信息过载，逐字段复制即可）。
5. **基线跟踪（对 ADR-0006）**：`Surge Mac + surge-cli` 记为**条件性第三基线**——仅在通道存在时跟踪；已验证基线 6.13.0（2026-12-17）。`proxy-runtime-status Tailnet` 字段增删/改名按 §四触发器流程实测后回填适配层，不做静默兼容猜测。
6. **UI 落点（M3 实施，不在本 ADR 内动代码）**——以下全部受决策 3 的 opt-in 开关门控：
   - `status`/`menubar`：本机实时连接态（本地源优先，API 源并注，NFR-3 双语义标签）；
   - `my-devices`/`device-detail`/`devices`：对**在线** peer 显示 P2P/relay + region + 延迟徽标；
   - 新增命令不批——避免 manifest 膨胀，全部并入既有视图与 doctor。

## 后果

- 正面：目标环境下最大的一块体验缺口（本机实时态、P2P/中继可见性）以零凭据成本补上；通道只读且命令面钉死，耦合风险被压缩到一个 JSON 解析点；默认关闭的 opt-in 保证对不使用者零扰动（无勾选 = 无探测 = 无 UI 痕迹）。
- 负面：第三个外部依赖、私有接口无稳定性承诺（字段漂移由基线流程吸收）；"本机视角"与"tailnet 视角"并存后 UI 文案复杂度上升（以强制来源标签对冲）；能力仅 macOS 子集可用（项目本就 platform: macOS）。
- 文档义务（实施 PR 内完成）：COMPARISON 增 **N18**（➕ Surge 本地数据面状态，随里程碑定级）、§四.2 回填脱敏字段形状、#7/#14 备注补"本地实时态来源"、ADR-0004 的 ❌ 表加"由 ADR-0007 部分补全"指针；REQUIREMENTS 增补对应 FR。

## 备选方案

- **等 tscli 补本地状态能力**：与其定位（API 封装）冲突，等不来；弃。
- **回退调用 `tailscale` CLI**：目标场景（Surge 托管、CLI 路径失效）恰好不成立——即 ADR-0004 立项前提；弃。
- **保持纯 API 视角，不补本地态**（维持 ❌）：项目立项动机（Surge 场景的体验）正是本机连接可见性，实测已证明可靠本地源存在且成本极低；弃。
- **把 surge-cli 升级为通用第二通道**（写操作也走它）：违反决策 1 的只读钉死原则，且引入 Surge 侧权限/自动化不可控面；弃。
