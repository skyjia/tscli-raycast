# tscli-raycast-scripts

> 基于 Raycast + tscli（Tailscale API CLI）的 Tailscale 管理扩展集合，对标 Raycast 官方 Tailscale 扩展。

**仓库**：<https://github.com/skyjia/tscli-raycast-scripts>（私有开发中，稳定后转 public）。
Raycast 个人发布链路依赖该 GitHub 关联账号（owner `skyjia`，manifest 已省略 `owner` 字段，见 [CLAUDE.md](CLAUDE.md)）。文档中出现的 `<your-tailnet>.ts.net` / `<user-relay-email>` 为刻意脱敏的占位符，真实值仅存在于本机 `~/.tscli.yaml` 与实测记录，不入仓库。

## 项目背景

Raycast 官方 [Tailscale 扩展](https://github.com/raycast/extensions/tree/aac55db85d95e345886a7f5b331f9f36ff1fbcc3/extensions/tailscale) 的底层实现是 **spawn 本机 `tailscale` 命令行工具**（读取本地 `tailscaled` / Tailscale for Mac 守护进程）。这要求本机必须运行官方 Tailscale 客户端且 CLI 可用。

但某些环境下 `tailscale` CLI 不可用，典型场景：**本机 Tailscale 连接由 Surge 托管**（Surge 的 Tailscale/隧道模块接管了连接面，系统里没有可驱动的官方 `tailscale` CLI 会话）。此时官方扩展整体失效。

本项目改为通过 **[tscli](https://github.com/jaxxstorm/tscli)** —— 一个纯 Tailscale **HTTP API** 的命令行客户端 —— 来取数与执行管理动作，从而摆脱对本机 tailscale 守护进程的依赖。Raycast 扩展的每个命令都是对本地 `tscli` 子进程的一层封装（`tscli … -o json` → 解析 → 渲染）。

## 定位与目标

1. **功能清单对标官方扩展**：命令、小组件（Widget）、菜单栏（Menu Bar）、动作（Action）、偏好项（Preference）逐条对照，对齐程度全部登记在[功能对照表](docs/COMPARISON.md)中，这是本项目的**权威需求基线与长期维护的活文档**。
2. **tscli 能力跟踪对齐**：本项目能力上限 = tscli 能力上限。tscli 上游演进（新版本、新命令）需持续跟进，见 [ADR-0006](docs/adr/0006-tracking-alignment-baseline.md)。
3. **不假装能做不到**：官方扩展中依赖本地守护进程的能力（Connect/Disconnect、Netcheck、启用 Exit Node 等），API 路线不可达，明确列为 ❌ 未实现并在对照表说明原因，不做误导性兼容。
4. **发挥 API 路线的增量价值**：tscli 的 tailnet 管理能力（ACL/Policy、DNS、Auth Keys、用户、Webhook、OAuth App、多 tailnet 切换等）是官方扩展没有的，作为本项目新增功能分期实现。

## 关键差异速览

| 维度 | 官方 Tailscale 扩展 | 本项目 |
|---|---|---|
| 数据来源 | 本机 `tailscale` CLI（本地守护进程） | 本机 `tscli` 子进程（Tailscale SaaS API） |
| 适用前提 | Tailscale for Mac / tailscale CLI 可用 | tscli + Tailscale API Key（或 OAuth），与本机连接方式无关 |
| 本机连接控制 | up/down/exit-node/accept-dns 均可 | ❌ 不可达（由 Surge 等连接管理者负责） |
| Tailnet 管理 | 无（仅查看设备） | ➕ ACL/DNS/Keys/Users/Webhooks 等 |
| "在线"判定 | 本地实时状态 | API `Connected`/`LastSeen`，分钟级延迟 |

## 文档地图

| 文档 | 内容 |
|---|---|
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | 需求分析：目标/非目标、功能与非功能需求、约束、里程碑、风险 |
| [docs/COMPARISON.md](docs/COMPARISON.md) | **功能对照表**：官方扩展 ↔ 本项目 ↔ tscli 能力，逐条实现状态 |
| [docs/API-SCOPES.md](docs/API-SCOPES.md) | **API scope 声明**：每个功能所需的 Tailscale OAuth scope ID、当前授权状态与缺口行动项 |
| [docs/adr/](docs/adr/) | 架构决策记录（ADR），共 6 条，索引见 [ADR README](docs/adr/README.md) |

## 基线（Baseline）

对照与跟踪的固定基线，更新基线须同步更新对照表与 ADR：

- 官方扩展基线：`raycast/extensions` commit `aac55db85d95e345886a7f5b331f9f36ff1fbcc3`（`extensions/tailscale`，`@raycast/api ^2.16.1`）
- tscli 基线：`v0.12.0`（本机 `/opt/homebrew/bin/tscli`）
- Tailscale API 基线：以 tscli 所封装的 API 为准
- 确定日期：2026-12-16

## 目录结构

当前进度：**M2 已交付待真机验收**（15 命令 + 2 widgets；`tsc`/`ray build`/`ray lint` 全绿，适配层已用真实 tailnet 只读冒烟）。M1 已通过真机验收。

```
tscli-raycast-scripts/
├── README.md / CHANGELOG.md
├── docs/
│   ├── REQUIREMENTS.md
│   ├── COMPARISON.md
│   └── adr/
├── package.json              # 单扩展 manifest（name: "tscli"，见 ADR-0002）
├── assets/                   # 原创图标（scripts/make-icons.mjs 生成，不用官方美术资产）
├── scripts/
│   └── make-icons.mjs        # 零依赖 PNG 生成器（npm run icons）
└── src/
    ├── <command>.tsx         # 15 个命令入口（ray build 约定：直接放 src/ 下）
    ├── widgets/              # 2 个小组件（入口必须在 src/widgets/ 下）
    ├── api/
    │   └── tscli.ts          # 唯一 tscli 适配层（spawn/JSON/缓存/错误模型/tailnet 上下文）
    ├── components/           # DeviceListView、ErrorList
    ├── lib/format.ts         # 排序、相对时间、MagicDNS/服务 URL 构造
    └── types.ts              # Device/Service/Profile 域模型（防御性 normalize）
```

开发命令：`npm install` → `npm run icons`（重生成图标）→ `npm run dev`（ray develop 挂到本机 Raycast 实测）。

## 使用前提（M1 后）

- macOS + [Raycast](https://www.raycast.com/)
- `brew install tscli`（或其他方式安装 tscli，≥ 基线版本）
- 已配置 tscli：`tscli config setup` 或环境变量 `TAILSCALE_API_KEY` / `TAILSCALE_TAILNET`（见 tscli README）
- 扩展本身**不存储任何凭据**，完全复用 tscli 的配置（见 [ADR-0005](docs/adr/0005-credentials-and-tailnet-context.md)）

## License

待定（官方扩展为 MIT；本项目建议 MIT，发布前确认）。
