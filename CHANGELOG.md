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

## [0.0.0] — M0（2026-12-16）
- 项目文档基线：README、需求分析、功能对照表、ADR 0001–0006；git 仓库初始化。
