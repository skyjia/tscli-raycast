# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循 SemVer。

## [Unreleased]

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
- manifest：`owner` 改为 Raycast 组织 `<raycast-org>`（org slug 当前在 raycast.com 尚不存在，发布前校验需组织可见；不影响 ray develop）。
- 三轮：`tailnets:read` 补授验证生效（org 端点 200），修正"组织级 scope 不适用 tailnet OAuth"误判；授权集定版含 9 项（API-SCOPES §五）。

## [0.0.0] — M0（2026-12-16）
- 项目文档基线：README、需求分析、功能对照表、ADR 0001–0006；git 仓库初始化。
