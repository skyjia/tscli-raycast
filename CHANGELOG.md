# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循 SemVer。

## [Unreleased]

### Added — M3 写面主体（2026-12-18，批次 B · 代码完成，待授权 + 真机验收）
- 五面写操作全建（用户裁定一次实现）：**policy-edit**（N8）、**users delete**（N6）、**webhooks CRUD**（N10）、**oauth-apps CRUD**（N11）、**settings/contacts 写**（N9）。10 个适配层写函数全部 `assertWritable`（FR-C5 fail-closed）→ `runText`（写回执人读文本）→ `invalidateCache`；破坏性删除（user/webhook/oauth-app）与 policy 恢复走 `confirmAlert`（FR-C3，`primaryAction` Destructive）。
- **policy 留档机制（FR-B5）**：编辑前 `savePolicyBackup` 快照 pre-edit 文本到 LocalStorage `policyBackup`；`policy-view` 新增 Edit Policy（Push 全量替换表单）+ Restore Last Backup（confirmAlert，恢复前先留档当前）。
- 新组件 `AdminForms.tsx`：PolicyEdit / Settings / ContactEdit / WebhookCreate·Edit / OAuthAppCreate·Edit 表单。**SettingsForm 守卫**：`current` 缺失的字段不发送（避免空 settings 把所有 toggle 静默清零）；bool 旗标用 `--flag=value`（FR-B6 教训）；network-flow-logging 付费能力不暴露。
- 接线：policy-view（edit/restore）、tailnet-info（Edit Settings）、contacts-view（Edit Contact）、webhooks/oauth-apps（Create/Edit/Delete）、users（Delete User，高危强警示"删唯一 owner 可致锁死"）。
- **前提**：批次 B 写 scope（`policy_file`/`users`/`webhooks`/`oauth_apps`/`feature_settings`/`account_settings`）需用户在 Admin Console 补授，真实写入才生效（否则 API 404 缺 scope 伪装）；Write Protection 默认 ON 全程把关。
- 验证：tsc ✓；ray lint 0 errors（Prettier 经 fix-lint）；ray build ✓；esbuild+stub 冒烟——10 写函数 WP-ON 全 `write-blocked` 零 spawn + policy 留档往返 ✓。真实写入路径待批次 B 授权后真机验收。

### Fixed — tags/advertisesExitNode 误判更正（2026-12-18，上游源码复核）+ 3 条 issue 草稿
- **误判更正**：原"tscli 丢弃 tags 和 advertisesExitNode"经上游源码（`pkg/apitype/models.go` Device 结构体，无嵌入）复核拆分——`advertisesExitNode` **确缺字段**（真 tscli 缺陷，Go 反序列化忽略→输出缺失）；`tags` **有定义**（`Tags []string json:"tags,omitempty"`）、适配层 `normalizeDevice` 已映射 `d.tags`，输出无 tags 仅因设备未打 tag（omitempty 省略空值），**非丢弃**（原结论把 omitempty 空值误读为字段丢弃）。**Personal 订阅排除**：均属结构体/命令面/本地代码层事实，与套餐无关（套餐门控会是 HTTP 后 403 billing-plan）。
- **文档回写**：CLAUDE.md ground truth；COMPARISON #1（🟡 理由改为"未对真实 Mullvad 设备正向验证"——过滤功能性、tags 可用，没验证的不下结论、不升 ✅）/#5（缺口收敛为仅 advertisesExitNode）/N2（tags 表单预填）/§4.2 实测行+触发器行；API-SCOPES `networking_settings:read`（经 `get settings` 可消费 httpsEnabled/regionalRoutingOn 等，更正"无对应命令"）。
- **产品文案修正**：`DeviceForms.tsx` tags 表单帮助文案删除错误的"tscli cannot read a device's current tags"断言；`Form.TextField` 预填当前 tags（`defaultValue=d.tags.join(", ")`，d.tags 已映射），消除"盲替换"。
- **issue 草稿**：新增 `docs/upstream-issues.md`，3 条实质 tscli 缺陷（advertisesExitNode 缺字段 / 单设备删除命令 / list logs config 本地凭据 bug），英文可直接 filing、占位符脱敏。复核收敛：撤销 tags 误判、keys `--user` 低危暂缓、user-invites 改向 Tailscale 平台/scope 缺口、networking_settings 缺口不成立。
- 验证：tsc ✓；ray lint 0 errors（Prettier 经 fix-lint）；ray build ✓。

### Changed — ① 真机验收收口 + COMPARISON/REQUIREMENTS 陈旧内容清理对齐（2026-12-18）
- **① 验收通过（用户确认）**：FR-B9 Surge 数据面三态徽标（status/menubar/device-detail/widget）、菜单栏 snapshot-first 即时渲染、及 contacts-view/split-dns/users/webhooks/oauth-apps 新视图经 Raycast 真机验收。COMPARISON N18 交付列由"待 Raycast 验收"定版为"✅ M3（12-18 真机验收通过）"——M3 出口条件之 FR-B9 三态真机验证关闭（M3 写面主体 FR-B5/B7/B8 仍待批次 B，里程碑未整体关闭）。
- **COMPARISON 陈旧行清理**：① 删 §4.2 `list services` 404"待补授复测"行（已被同节补授后 200 `{vipServices:[]}` 行取代）；② A2 Copy IPv6 去"待数据核实"注记——实测 6 设备 addresses[] 均含 IPv6（fd7a ULA），`normalizeDevice ipv6=ips.find(!isIPv4)` 已接线；③ 汇总统计逐行核准重写：✅ 10→12（补 W2/P8）、🟡 8→7（P8 实为 ✅ 误列）、➕ 新增域 15→16（与枚举 N1–N12+N14/N16/N18/N19 一致）、官方点数 22→28 / ❌ 5→6 修正；④ §二 交付图例补日期标注批次口径。
- **REQUIREMENTS 修订对齐（v1.0→v1.1）**：① §6 M0 去"（当前）"误标→✅ 基线已关闭；② G1 功能点计数 17→22（对齐 COMPARISON ✅12+🟡7+🔁3）；③ G4 增量域 N1–N14→N1–N12+N14/N16/N18/N19（N13 范围外剔除、补 N18/N19）；④ FR-A1 ✅→🟡、FR-A5 🟡→❌（对齐对照表 #1/#5 降级）；⑤ §7 批次 A"10 项已授"旧口径→"8 项生效 + 2 项范围外"（Personal 边界修订对齐 API-SCOPES）；⑥ M2 contacts-view 顺延注记补"已交付"、M3 标"进行中"并记 FR-B6/B9 已交付验收 + FR-B9 出口条件 ✅、FR-B7/B8/B9 补进度注记；⑦ Q2 ❌ 计数澄清（5 本地连接命令 + #5 exit-node = 6）。

### Added — users / webhooks / oauth-apps 只读视图 + device invites（2026-12-18，N6/N10/N11 读 · 零补授）
- 三个新命令（batch-A 只读 scope 均已授，零补授）：
  - `users`（N6）：`list users` 列表 + `get user` 推送详情（实测 list 与单 get 同字段集，12 字段 lowerCamelCase）；行内 Copy Login Name / Open Admin；`currentlyConnected` 用 PersonCircle 图标 + connected 徽标。loginName 属 PII，仅内存渲染（NFR-5）。
  - `webhooks`（N10）：`list webhooks` + `get webhook` 详情。**空表返回裸 `null`**（非包裹）已适配；item 形状本 tailnet 无、未实测 → 开放记录 `ApiRecord` + 诚实 KV 详情（NFR-3，不臆测语义）。
  - `oauth-apps`（N11）：`list oauth-apps`（`{oauthApps:[…]}` 解包）+ `get oauth-app` 详情；同 ApiRecord 诚实渲染。
- **device invites 并入 `device-detail`**（N6）：`list invites device --device <nodeId> --state all`（空表亦裸 null），按设备取避免 N+1（NFR-1），RichDevice 新增 "## Device invites" 节。`list invites user`（/user-invites）结构性不可用（不在任何 OAuth scope，API-SCOPES §五已定性）→ 不暴露。
- 共享件：`ApiRecord`/`normalizeRecord`/`normalizeUser`/`User` 类型；`recordMarkdown`/`recordLabel` 助手；`RecordDetail` 通用详情组件（webhooks/oauth-apps 复用）。写操作（delete-user / webhook·oauth-app CRUD / invite 写）需批次 B 写 scope，有意未授，留 Admin Console。
- 验证：tsc ✓；`ray lint` 0 errors（Prettier 经 fix-lint）；`ray build` ✓；esbuild+stub 真机只读冒烟：listUsers 12 字段全解析（role=owner/deviceCount=6）、webhooks/oauth-apps/invites 三处 null·wrapper 解包均 → []、getUser id 匹配 ✓。webhook/oauth-app/invite 的 item 详情与写入路径因本 tailnet 无数据，待有数据时真机验收。

### Added — split-dns 编辑（2026-12-18，N7 残项 · 零补授）
- `dns` 命令 Split DNS 节新增 "Edit split DNS…" 动作 → `SplitDnsForm`（`Action.Push`，沿用 nameservers/searchpaths 的全量替换表单模式）。逐行 `domain=nameserver`（一行一个 nameserver，同域名重复行=多 nameserver；支持 DoH `https://…`），`parseSplitEntries` 对缺 `=`/空域名/空值的行抛描述性错误经 showToast 呈现，不静默丢弃。
- 适配层 `setDnsSplitDns(entries)`：`assertWritable("set dns split-dns")`（FR-C5 继承）→ `invalidateCache()` → `set dns split-dns --replace --entry domain=ns …`（`--replace`=PUT 全量替换，实测 help；空 entries=清空全部）。**走 `runText` 而非 `runJson`**：该子命令写回执形状未实测，exit 0=成功，避免解析假失败（同 FR-B6 设备写理由）。`dns` 写 scope 早在 M1 授权集，零补授。
- 验证：tsc ✓；`ray lint` 0 errors（Prettier 经 fix-lint 规整）；`ray build` ✓；esbuild+stub 冒烟：写保护默认 ON → `write-blocked` 零 spawn ✓；解析逻辑多 nameserver/空表/畸形行三例 ✓。真实 tailnet 当前 split-dns 为空，写入路径真机验收待跑（`npm run dev`）。

### Added — contacts-view（2026-12-17，M3 首批 · 零补授，N9 残项）
- 新命令 `src/contacts-view.tsx`：account/security/support 三槽联系人只读视图（M2"contacts 因 `account_settings:read` 未授顺延"的承诺，批次 A 补授后兑现）。头部行=active tailnet + Admin Console 跳转；行内 Copy Email；`needsVerification=true` 时 `Icon.ExclamationMark` + "verification pending" 文案；`setCount/3` 汇总节标题。
- 适配层 `getContacts()`（cachedJson 60s TTL）：实测形状 `{account,security,support}×{email,needsVerification}`（lowerCamelCase，email 空=未设）；类型 `TailnetContacts`/`ContactInfo`。
- 边界：编辑联系人需批次 B 写 scope（`account_settings` 裸名），有意未授——视图保持只读、指向 Admin Console；emails 属 PII，仅内存渲染、不落盘不记日志（NFR-5）。
- 验证：tsc ✓；`ray lint` 0 errors（2 条 title-case warning 为既有、与本改动无关）；esbuild+stub 冒烟直连真实 tailnet，三槽解析正确（2026-12-17，输出脱敏）。Raycast 内手动验收待跑。

### Fixed — 适配层源码混入裸 NUL 字节（2026-12-17）
- `cachedJson` 缓存键分隔符 `args.join("<0x00>")` 以**裸 0x00 字符**写入源码：字符串语义本就正确（无碰撞分隔符），但使 `src/api/tscli.ts` 被 grep/ripgrep/`git diff` 判为二进制——grep 静默零命中、日后该文件的 diff 会显示 "Binary files differ"（本次开工导航时被绊出）。改为 `"\0"` 转义，语义完全不变。
- 全 src+scripts 控制字符扫描：仅此一处；`file` 恢复文本判定。与 `a9fda41`（U+2026 腐化）同属"不可见字符入源码"类事故，但此次在纯内存键位、无持久化影响。

### Chore — 项目/仓库更名 `tscli-raycast-scripts` → `tscli-raycast`（2026-12-17）
- 本地目录、GitHub 仓库、origin remote、README/CLAUDE.md 引用、doctor 报告头统一更名；Raycast 扩展 `name` 仍为 `tscli`（不受影响，扩展注册标识不变）。
- GitHub 旧 URL 自动重定向到新仓库（clone/API 过渡期有效）。更名后需在新路径重跑 `npm run dev`（旧 watcher 随目录移动失效）。

### Fixed — LocalStorage 键常量被 U+2026 腐化（2026-12-17，FR-B6 冒烟牵出的潜伏缺陷）
- **发现**：FR-B6 桩冒烟中 override 直写不生效，字节级审计证实 `src/api/tscli.ts` 两个字面量含省略号字符：`"writePr…rride"`（自 `8b6ba24` WP 提交）、`"menuSt…shot"`（自 `71f567c` 快照提交）——系此前会话中显示层截断文本被当作源码写入；tsc/lint/build 全绿均未拦截（合法 Unicode 字符串）。
- **影响**：功能自洽（读写同常量）故 WP 开关与菜单快照一直"意外可用"，但实际键名与 CLAUDE.md/API-SCOPES 文档不符。全 src 审计：其余 `…` 均为正当 UI 文案（"Rename…" 等），仅这两处为缺陷。
- **修复**：恢复为文档口径 `writeProtectionOverride` / `menuSnapshot`。副作用可忽略：旧腐化键下的 override 值作废一次（回到偏好默认=保护 ON，安全方向）、菜单快照重录一次。

### Added — FR-B6 设备写操作（2026-12-17，M3，N2 ✅ / N3 🟡，零补授）
- **适配层**（`src/api/tscli.ts`，9 个新函数）：`setDeviceName/setDeviceTags/setDeviceAuthorized/expireDeviceKeyNow/setDeviceKeyExpiryDisabled/setDeviceIPv4/enableDeviceRoutes/disableAllDeviceRoutes` 全部经 `runDeviceWrite`——**先 `assertWritable`（FR-C5 继承）再 spawn**，成功即 `invalidateCache()`；写命令回执为人读文本（无稳定 JSON），统一走 `runText` 避免解析假失败。批量清理 `previewDeviceCleanup`（tscli 原生 dry-run，只读不拦）/`applyDeviceCleanup`（`--confirm` + 写门）。
- **关键 argv 语义**（0.12 帮助核实）：pflag 布尔必须 `--approve=true` 形态；`set device tags` 为**全量替换**（且 tags 读被 tscli 丢弃→表单标注盲替换）；routes 撤销仅整设备全量（无单条）；`delete devices` 不带 `--confirm` 即干跑。
- **UI**：`DeviceListView` 每行新增 "Manage (FR-B6 · write)" 动作组（4 个表单 Push + 5 个 `confirmAlert` 开关动作），devices/my-devices/exit-nodes 三视图共享；顶部 Write Protection 锁条（ON 时可见，一键直达开关命令）；新组件 `src/components/DeviceForms.tsx`（DeviceTextForm name/tags/ip + RoutesEnableForm，复用 keys/dns 的 SubmitForm→toast→popToRoot→reload 模式）；`Device` 类型补 `authorized` 映射（API 有、此前未映射）。
- **新命令 `device-cleanup`**（N3 批量清理）：过滤表单（窗口/ephemeral/include/exclude）→ tscli dry-run **原文逐行预览**（不解析，形状无关）→ 输入 `DELETE` 强确认表单 → `--confirm` 执行。三重门=干跑/typed/写保护。单设备删除 ❌：tscli 0.12 的 `delete device` 仅是 invite/posture/routes 子组，无删除设备本体命令（API 存在该端点；不绕行，记上游 issue 候选）。
- **验证**：tsc/lint(0)/build 全绿；节点桩冒烟矩阵（假 nodeId，零真实资源触碰，2026-12-17 手动闭环）**全绿**：`wp-default` on/preference ✓；WP ON → `write-blocked` ✓；override off ✓ 后五条写函数（rename/authorize `--approve=true`/routes 双 `--route`/key-expiry/disable-all-routes）fake-device 全部 `not-found`——证明 argv 合法且进程真实 spawn；`previewDeviceCleanup` 干跑不受 WP 拦截 ✓（本 tailnet 8760h 窗口 0 候选、6 设备 skipped，预览原样透传）；WP re-on 后 `applyDeviceCleanup` `write-blocked` ✓；reset 回 preference ✓。踩坑记录：冒烟首版桩脚本直写 `__STORE__` 键失败——实为下述**源码腐化**所致（键字面量含 U+2026），桩脚本应始终经 `setWriteProtectionOverride()` API。
- **文档义务**：COMPARISON N2→✅/N3→🟡（含实现注记与强确认口径修订）；REQUIREMENTS FR-B6 改写；API-SCOPES FR-B6 行更新（零补授确认）。

### Docs — M3 能力边界裁定：仅支持 Personal 订阅（2026-12-17，用户裁定）
- **决策**：本扩展功能范围仅针对 Tailscale 官方 **Personal 订阅**可用能力，付费/企业套餐独有功能不纳入（写入 REQUIREMENTS §2.2 非目标、CLAUDE.md「Deliberate non-goals」硬约束）。
- **触发**：批次 A 复核发现 `logs:network:read`（网络流量日志）与 `log_streaming:read`（日志投递流）在 Personal 环境不可得——前者新版 scope 配置界面 Logging 分组**无此条目**（只有 Log Streaming / Audit Logs），后者实测 **403 `feature not available on current billing plan`**（scope 已授仍撞套餐门）。判定为**平台套餐门控**，非名称/版本错配。
- **tscli 对齐核实**（回应用户"若 tscli 未对齐新版授权则标注"）：tscli 端点与新版 scope 命名**已对齐**——`list logs network`→`/logging/network`✓、`get logs stream`→`/logging/configuration/stream`✓、`get contacts`✓。唯二偏差属通道/结构性问题：① `list logs config` 子命令本地凭据校验不读全局配置（HTTP 未发出，上游 issue 候选）；② `list invites user`→`/user-invites` 在官方 scope 目录 0 处提及（不受任何 OAuth scope 覆盖，`device_invites:read` 仅 `/device/{id}/device-invites`；用 `list invites device` 作该 scope 探针，实测 200）→ ADR-0004 同根通道缺口。
- **落地**：COMPARISON N13（日志投递配置视图）**作废**；➕ 新增功能域计数 16→15；批次 A 清单划去 `logs:network:read`/`log_streaming:read`，验证表两行改判"范围外"；API-SCOPES 结论更新为"确认生效 8 项 + 范围外 2 项"。M3 读视图按剩余项动工，无阻塞。
- **作废更正**：上一轮"picker 标签 Network flow logs (read-only) ↔ `logs:network:read`"的补勾指引基于旧版对话框截图推断，与最新 UI 实测不符，已作废并更正（CLAUDE.md/API-SCOPES 同步）。

### Docs — M3 批次 A scope 对照实验验证（2026-12-17，用户在控制台完成授权后探针核实）
- 只读探针 ×11（仅回显端点形状/状态码语义，零真实标识），结果矩阵写入 API-SCOPES §五"批次 A 验证表"。
- **首轮确认生效 6**：`users:read`、`account_settings:read`（contacts）、`feature_settings:read`（settings 全字段）、`webhooks:read`（注意 tscli 空表输出 `null` 非 `{webhooks:[…]}` 包裹，实施时适配层解包要兼容）、`oauth_apps:read`、`log_streaming:read`（**403 billing-plan 门**——证明权限已过，本 tailnet 套餐不含日志投递，FR-B8 该视图按 plan 降级）。
- **复核轮**：`device_invites:read` → **✅ 生效**（`list invites device --device <nodeId>` 200 空表）；首轮 404 系 tscli `list invites user` 打 `/user-invites`——该端点在官方 scope 目录 0 处提及、不受任何 OAuth scope 覆盖，属通道覆盖缺口（上游 issue 候选），非授权问题。`logs:network:read` → 初判"未授可补勾"，后经最新 UI 实测与套餐边界裁定改判**范围外**（见上节，本条补勾指引作废）。
- **通道阻塞 2**：`logs:configuration:read`——tscli 0.12 `list logs config` 本地凭据校验缺陷（不读全局配置，HTTP 未发出，同凭据其余命令正常；上游 issue 候选）；`networking_settings:read`——tscli 0.12 无对应端点命令（ADR-0004 同根缺口）。
- 控制组 `list devices` 200，实验自洽。

### Changed — 状态图标上色（2026-12-17，真机截图反馈：widget 白色实心/空心圆不直观）
- 新共享助手 `src/lib/format.ts:statusIcon(online)`：在线=绿色实心点（`Icon.CircleFilled` + `Color.Green`），离线=灰色空心环（`Icon.Circle` + `Color.SecondaryText`）——与菜单栏/设备列表既有配色统一成一套视觉语言。
- 接线四处：`widget-devices` 行首图标（本次反馈主现场）、`widget-status` 首 Action 图标、`device-detail` 设备选择行、`DeviceListView`（原局部 `stateIcon` 删除，改为复用共享助手；顺带清掉 Color/Image 未用导入）。
- tsc/lint(0)/build 全绿。

### Fixed — Menu Bar 打开延迟（2026-12-17，快照先行渲染，真机反馈）
- **根因**：菜单栏此前用 `usePromise` 同步等 `loadMenuState()` 完成（tscli spawn + API 往返，秒级）才渲染——进程回收/冷启动后每次点开都要白等几秒。
- **修复（快照先行）**：适配层新增 `saveMenuSnapshot/loadMenuSnapshot`（LocalStorage `menuSnapshot`，`{at,state}`，24h 过期即弃，fail-open 读写异常静默降级）；menubar 改 `useState/useEffect`：挂载先读快照**即时渲染**（LocalStorage 读≈毫秒），后台 `loadMenuState()` 完成后原地替换并回存快照（错误态不落盘，保住上次已知良好状态）；自轮询间隔不变（`max(5s, refreshInterval)`）。
- **诚实标注**：快照数据在屏时 Status 行副标题追加 `· cached <相对时间>`，无快照可渲染时显示 `· loading…`——缓存态不与实时态混淆。
- tsc/lint(0)/build 全绿。真机验收待 Raycast 重开菜单复测。

### Fixed — Menu Bar 设备行连接状态（2026-12-17，真机截图反馈）
- **根因**：`loadMenuState` 把设备映射成纯 label 字符串，行图标硬编码 `Icon.Circle`（空心=离线样式），API 在线态在数据装配时丢失——六个设备无论在线与否全部空心（iPhone 明明在线）。
- **修复**：分组行升级为 `MenuRow {label, online, ip, path?}`——图标按 `d.online` 取绿实心/灰空心，副标题优先显示本机↔设备路径徽标（FR-B9 开启时 `P2P · Nms`/`relay · P2P ready`），否则 `online/offline`；tooltip 带 IP；复制动作直接用行内 IP（不再二次全表查找）。
- tsc/lint(0)/build 全绿。

### Added — Write Protection 全局写保护（2026-12-17，FR-C5/N19，✅ M3）
- **动机**：本扩展经 API 操作管理后台，权限较大；默认应收敛为只读。
- **实现（fail-closed）**：适配层新增 `writeProtectionStatus()/setWriteProtectionOverride()/assertWritable()` 与错误 kind `write-blocked`（hint 指向开关）；5 个现存写函数（create/revoke key、MagicDNS、nameservers、searchpaths）spawn 前一律守卫——**拦截发生在进程启动之前**（冒烟以 binary-missing 反证放行路径，未产生真实密钥）。
- **双轨开关**：偏好 `writeProtection`（checkbox，默认 true）提供默认值；新命令 **Toggle Write Protection**（view）显示生效态+来源，支持 开/关 切换与"重置回偏好"（LocalStorage `writeProtectionOverride` 持久覆盖——命令无法写偏好，故实态存 LocalStorage，与 ADR-0005 模式一致）。
- **状态可视化**：keys/dns 列表顶部"ON 时锁条"（可一键跳转开关命令）、menubar Status 区锁行（点击直达）、doctor 新增检查项（off 时 warn + 提示及时回锁）、ErrorList write-blocked 图标/提示。
- **冒烟矩阵**（node 桩）：默认无覆盖→write-blocked ✓；override off→放行 ✓；override on→再拦 ✓；reset→回偏好 true ✓；偏好 false 无覆盖→off ✓。tsc/lint(0)/build 全绿。
- 文档：REQUIREMENTS FR-C5、COMPARISON N19（➕ 计数 16）、CLAUDE.md（架构"写前必 assertWritable"红线 + LocalStorage 键清单）。M3 新增写面（FR-B6/B5）实施时**必须继承守卫**。

### Changed/Docs — M3 启动（2026-12-17）
- **显示名称大小写修订**：扩展名/菜单栏命令名/doctor 链接文案中的 `Tscli` → `tscli`，与命令行工具本名一致（`Tailscale (tscli)` / `Menu Bar Tailscale (tscli)` / "tscli Releases"）；`TscliError` 等代码标识符不动。README/CLAUDE.md 展示名同步。
- **M3 补授清单定稿**（API-SCOPES §五，scope ID 逐条对照 trust-credentials 官方页核实）：批次 A 只读 10 项（`users:read, device_invites:read, account_settings:read, feature_settings:read, webhooks:read, oauth_apps:read, logs:configuration:read, log_streaming:read, logs:network:read, networking_settings:read`）；批次 B 写能力随功能实施分批（含 policy_file 捆绑 `devices:core:read` 建议）；**FR-B6 设备写操作零补授即可动工**（devices:core/devices:routes/dns 已授）。

### Added — FR-B9 Surge 数据面实施（2026-12-17，代码完成 + 真机冒烟，待 Raycast 验收）
- `src/api/surge.ts`：只读通道适配层。命令面钉死 `proxy-runtime-status Tailnet --raw`；二进制定位（`surgeCliPath` 偏好 → `which` → App 内置 `/Applications/Surge.app/Contents/Applications/surge-cli`（首选固定项，本机核实）→ homebrew/usr/local/~/.local/bin）；10s TTL + 在途去重；`SurgeError`（`cli-missing|api-denied|not-running|parse|network|unknown`）镜像 TscliError 诊断契约；**spawn 层 opt-in 封锁**（关闸时 loadDataplane 直接抛 `api-denied`，绝不执行进程）。
- **真机修复（doctor 报 cli-missing）**：Raycast 偏好值不经 shell 展开，用户填的 `~/...` 字面量直达 `existsSync` 必然失败（fish 里 `which` 正常系 shell 展开所致）。新增 `src/lib/path.ts:expandHome`（`~` 前缀/`~` 独立/trim），`tscliPath` 与 `surgeCliPath` 双适配层接入——**tscliPath 同坑同修**；偏好文案标注 `~` 支持；tilde 冒烟通过（`~/.local/bin/surge-cli` → state=ready、5 peers）。
- types：`SurgePeer`/`SurgeDataplane` + `normalizeSurgeDataplane` + `dataplaneBadge`（`online ∧ handshakeCompleted` 门控，offline 残留不出）；join 主键 nodeId，FQDN/addresses 兜底。
- 偏好：`surgeDataplaneEnabled`（checkbox，默认关）、`surgeCliPath`。
- UI 接线：DeviceListView 行徽标（P2P·Nms / relay·DERP xx，devices/my-devices/exit-nodes 共享）+ 详情面板"Local data-plane (via Surge)"段；`status` 副标题前置本地摘要；`menubar` 新增"Local Data-Plane (Surge)"分区（模块态/direct-relay 计数/home DERP/derpOnly 告警）；`device-detail` 选择器行徽标 + 富详情段；`doctor` SURGE_CHECK 静态改三态动态（未启用/可用/启用但不可用+hint）。
- 真机冒烟（Surge Mac 6.13.0）：state=ready、homeDERP sfo(2)、5 peers 解析全通过；复测见同 peer relay→direct 翻转（实时性成立）；关闸零 spawn 验证；badge/join 单元校验通过。tsc/ray lint(0)/ray build 全绿。
- 文档义务履行：COMPARISON #7/#14 补注、N18 交付态、§四.2 复测行；API-SCOPES §五无 scope 影响声明；CLAUDE.md 架构段新增通道治理。
- Widgets 接线（同日追加需求）：`widget-devices` 在线 peer 副标题带本机↔设备路径徽标（`online · P2P · 26ms` / `online · relay · DERP lax`），`widget-status` 副标题追加路径摘要（derpOnly 时显示 `local: DERP-only`）；均经 `dataplaneEnabled()` 门控，未勾选渲染与原先逐字节一致；COMPARISON W1/W2 补注。
- **徽标语义升级**（用户实测 direct↔DERP 抖动后落地）：`dataplaneBadge` 三态显式化——`P2P · Nms`（此刻直连）/ **`relay · P2P ready`**（当前中继但 directAddress 在，来流量自动升级）/ `relay · DERP xx`（无已知直连路径，流量下仍此态才是打洞失败候选）；详情面板 Path 行同步提示。真机实测三态自然齐现（idle 的 mbp-m5 = `relay · P2P ready`，活跃 iphone = direct），offline 残留照旧隐藏。

### Docs — ADR-0007 起草：Surge 本地数据面状态通道（2026-12-17，Proposed）
- 触发：`surge-cli proxy-runtime-status Tailnet --raw` 实测（Surge Mac 6.13.0）暴露完整"本机↔peer"数据面状态——`connectionType(direct/relay)`/`directAddress`/`derpRegion`/`latencyMs`、本机 `state/derpOnly/homeDERP/netcheck/exitNode`。SaaS API 与 tscli 结构上不可能提供 pairwise 路径信息，ADR-0004"待 tscli 补能力"的触发器等不来。
- 决策要点：整块能力为**显式 opt-in 功能项**（偏好 `surgeDataplaneEnabled` 默认 false——未勾选零探测零 UI，勾选后缺 Surge 才走降级；用户裁定口径）；通道**只读且命令面钉死**（仅此一条 surge-cli 查询，禁写禁配置）；`src/api/surge.ts` 归适配层、复用 TTL/错误模型；填补 ADR-0004 的"本机实时态"与"netcheck 观测"两项 ❌，**不**触碰 Connect/Disconnect/exit-node 启用；原始输出含真实标识永不入档；条件性第三基线并入 ADR-0006 机制；UI 落点 M3（status/menubar/device-detail 徽标，不加新命令）。
- 联动：COMPARISON 增 N18 行（🔁 M3）+ §四.2 脱敏字段形状回填 + ➕ 计数 14→15；ADR-0003/0004 状态行加指针（不改历史正文）。
- **验收（2026-12-17）**：用户通过，状态转 Accepted。REQUIREMENTS 同步新增 FR-B9 并入 M3 里程碑（含三态语义验收标准）；M2 标记真机验收关闭（三轮反馈修复 + keys 写路径闭环）。实施 PR 内再补 COMPARISON #7/#14 本地来源备注与偏好 manifest。

### Fixed — 真机验收三轮反馈（2026-12-17，Create 提交无反应）
- **根因（adapter 探针实测）**：本 tailnet 凭据创建 tailnet-owned key，**无 tags 必 400**（`tailnet-owned auth key must have tags set`）；且 `classifyExit` 的宽松 `/auth/` 正则命中 tscli 错误文本里的 "auth-key" 字样，把 400 误报为 auth 失败（附误导性 key 提示）。
- 修复：错误模型新增 **`bad-request`** kind（400 优先于 auth 模式匹配）；`keys` 创建表单 **Tags 必填前置校验**（空则 Failure toast，不发请求）；5 个 mutation 处理器（keys create/revoke、dns 两表单、MagicDNS 开关）全部 try/catch + `showToast`（本版本无 `Toast.show`，函数名是 `showToast`），**任何写失败都可见且表单不关闭**。
- **归属双模式兼容**（用户提供官方语义）：auth key 分 user-owned（无 tags，跟人）与 tailnet/tag-owned（≥1 tag，跟 tag ACL）。表单新增 Owner 下拉（默认 tag-owned，符合本机现状）：tag 模式校验 tags 非空；user 模式忽略 tags。
- **复核更正**（同日）：两种归属的根源是 **API 认证方式**（[tailscale-api#authentication](https://tailscale.com/docs/reference/tailscale-api#authentication)：完整授权 API key 有用户属主 → 默认可建 user-owned；trust credentials/OAuth 客户端无用户属主 → 只能建 tag-owned，本环境用后者）。此前把 user-owned 不可达归因于 "tscli 缺 `--user`" 有误——缺 `--user` 只阻塞"指定他人为属主"。兼容要求（两种认证均可用）由 Owner 下拉表达，N5 恢复 ✅；CLAUDE.md/API-SCOPES §五/COMPARISON N5 同步更正。
- 冒烟：真机 UI 已验证 Create 成功路径（tag:tscli，经 policy tagOwners 探测确认）；适配器探针复现两类 400（空 tags；`tag:mullvad-exit-node` 不在客户端预选集 → `invalid or not permitted`），`bad-request` 归类现场生效。**create→按 id revoke 闭环已由适配器探针跑通**（响应含 secret+id，映射正确）。
- 用户裁定（2026-12-17）：keys 功能定位=功能清单对齐/演示，暂无真实用途；**扩展端不做 policy 校验**（tagOwners 引用、grants 覆盖、OAuth client tag 集探测等一律不实现，ACL 归 Admin Console）。
- 尾项闭环：用户 Admin Console 人工确认 OAuth client Tags = **{tag:tscli}**（客户端 ID 脱敏不入档）。tag 指派规则（docs/features/tags：全集精确匹配 ∪ tagOwners 许可）与两类 400 实测、成功路径完全互证；本环境当前可建键 tag 即 `tag:tscli`——**观测结果而非项目约定**（tag 名用户自由起，项目对 tag 名中立，API-SCOPES §五已注明边界）。

### Fixed/Changed — 真机验收二轮反馈（2026-12-17）
- **`refreshInterval` 全局偏好**（10s/30s/1m/5m/10m/30m/1h，默认 1m）：后台 API 刷新节奏改为用户可调（NFR-1，P8 🟡→✅）。实现为适配层缓存 TTL 门控——`listDevices`/`resolveSelfDevice` 新增 `ttlMs`，Status/Menu Bar/Widgets 以 `backgroundTtlMs()` 调用（唤醒间隔不变，间隔内零 API 调用）；Menu Bar 进程常驻另加 `useEffect` 自轮询，可跑赢 1m 平台 tick。前台视图仍用 15s 短 TTL + Refresh 强制刷新。
- **Create auth key / Revoke key / Edit nameservers / Edit search paths 无响应**：根因是 `Action.onAction` 返回 JSX `<Form>`（Raycast 丢弃返回值，静默无效），4 处统一改为 `Action.Push target={<Form/>}` + 提交后 `popToRoot()`（keys.tsx ×2、dns.tsx ×2）。
- **Widgets async 警告**（`<DevicesWidget> is an async Client Component`）：两个 widget 由 async 默认导出改为同步组件 + `usePromise`，`isLoading` 由 hook 驱动；数据加载逻辑不变。
- 文档同步：CLAUDE.md（widget 同步规则、onAction/Form 陷阱、轮询机制新表述）、COMPARISON #7/#14/P8、REQUIREMENTS FR-A7/NFR-1/R1。

### Added — M2 管理面 + Widgets（2026-12-17）
- 新命令 6 个（`src/<name>.tsx`）：`device-detail`（富详情：单设备 --all + posture 属性 + 子网路由）、`subnet-routes`（逐设备并发取路由并分组）、`dns`（MagicDNS 开关 + nameservers/search paths 编辑，split-dns 编辑留 M3）、`keys`（auth keys 列表/创建表单/撤销确认，默认 ephemeral）、`policy-view`（HuJSON 只读 Detail）、`tailnet-info`（org tailnets + settings 只读）。
- Widgets 2 个（`src/widgets/`，manifest `interval: 5m`）：`widget-status`（🟡 W1）、`widget-devices`（✅ W2）。
- 适配层新增 M2 surface：keys/routes/posture/dns 读写/settings/policy 文本/org tailnets；`normalizeDevice` 保留 `raw` + `connectedToControl/keyExpiryDisabled/clientConnectivity`。
- 真机只读冒烟全部通过（keys=[], dns={magicDNS:true…}, settings={aclsExternallyManagedOn:false}, policy 2329B HuJSON, posture attributes OK, org tailnets 1）。
- 破坏性操作均走确认 Form（FR-C3）：revoke key、DNS 写；policy 写明确延后 M3（需留档机制）。

### Added — M1 扩展骨架（2026-12-16）
- Raycast Extension `tscli`（title "Tailscale (tscli)"），9 个命令：`devices` / `my-devices` / `services` / `switch-tailnet` / `exit-nodes` / `admin-console` / `status`(1m) / `doctor` / `menubar`(MenuBarExtra, 1m)。
- `src/api/tscli.ts`：唯一 tscli 子进程适配层（argv 数组 spawn、`-o json`、`-n` 注入、LRU-free TTL 缓存 + 在途去重 + stale 回落、8 类错误模型、tscliPath 自动发现）。
- tailnet 会话上下文持久化：`LocalStorage`（extension-scoped，不回写 `~/.tscli.yaml`，ADR-0005）。
- 共享组件：`DeviceListView`（复制 IPv4/IPv6/MagicDNS、详情面板、打开 Admin）、`ErrorList`（Try Again / Run Doctor / Copy Error）。
- 美术资产生成器 `scripts/make-icons.mjs`（零依赖 PNG writer；输出 `assets/command-icon.png` + 3 枚 32px 菜单栏图；原创设计避开官方商标）。
- manifest 偏好项：tscliPath / tailnetOverride / debugLogging / adminConsoleURL / status×3 / menubar×4。

### Changed
- 目录布局对齐 ray build 约定：命令入口位于 `src/<name>.tsx`；自定义图片位于 `assets/`。

### Fixed（对标 @raycast/api 2.17.1 实际 API）
- `usePromise` 刷新方法为 `revalidate`（非 refresh）；顶层 preferences 必须为数组；`Image.Asset=string` 直接可用；Icon 枚举名按 d.ts 实测修正。

### Added/Fixed — scope 复核轮（2026-12-16）
- `docs/API-SCOPES.md`：新增受控实验结论——tailnet OAuth 凭据下缺 scope 表现为 **404（非 403）**，诊断改用对照实验法；用户二轮补授后 `services:read`/`policy_file:read`/posture 项全部验证 200 生效。
- `listServices` 适配真实形状 `{vipServices:[…]}`；policy 确认为 HuJSON 文本（M2 用 runText）。
- 对照表定版：#1 降 🟡（tscli 缺 tags → Mullvad 过滤 no-op）、#5 降 ❌（tscli 缺 advertisesExitNode，无数据源；命令保留引导空态）；posture 属性读确认可用（N2 数据源）。
- manifest：曾尝试将 `owner` 指向一个 Raycast 组织 slug（该 slug 在 raycast.com 尚不存在，发布前校验需组织可见；不影响 ray develop）；后续轮次确认个人发布应**省略** `owner` 字段，已移除（见 API-SCOPES §五"发布主体"）。
- 三轮：`tailnets:read` 补授验证生效（org 端点 200），修正"组织级 scope 不适用 tailnet OAuth"误判；授权集定版含 9 项（API-SCOPES §五）。

### Fixed — 真机验收轮（2026-12-16，用户 `npm run dev` 反馈）
- **My Devices / Status 找不到本机**：根因确认为 admin-console 改名（API name `dev-a` vs 本机局域网别名 `LocalHostAlias`）+ macOS 设备 `hostname` 全 tailnet 同值 + Surge 下 100.x 地址不可见，三重叠加使名称匹配必然失败。
- 新增 **self-device 绑定**机制（`LocalStorage.selfDeviceId`）：My Devices 未决态内嵌"选择本机"picker；所有设备行新增 "Set as This Machine" 动作；解析优先级 binding > preference > CGNAT IP > 精确名 > 唯一 token 得分（含 OS 族消歧，平局不猜）。
- 模糊匹配从"子串包含"升级为 token 计分（所有格归一化，如 `Sam's→Sam`），并用 OS 族解决 `dev-a / dev-c` 这类同分对；无法唯一时诚实报未决并引导绑定（NFR-3）。
- Status/Doctor 文案同步（未绑定时给出明确操作指引；启发式命中时标注 `auto-matched` 待确认）。

## [0.0.0] — M0（2026-12-16）
- 项目文档基线：README、需求分析、功能对照表、ADR 0001–0006；git 仓库初始化。
