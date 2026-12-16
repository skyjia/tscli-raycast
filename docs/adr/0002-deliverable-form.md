# 0002. 交付形态：单一 TypeScript 全功能 Extension

- 状态：Accepted
- 日期：2026-12-16

## 上下文

需求表述存在两种候选形态：

1. **Raycast Script Commands**（shell 脚本直接调 tscli）：实现轻，但无法提供 List/Detail 视图、动作菜单、`mode: "view"` 交互、菜单栏命令（`mode: "menu-bar"`）与小组件（widgets）——而这些正是官方扩展功能清单的主体（14 命令中 6 个 view 模式 + menubar + 2 widgets + 动作体系）。
2. **完整 Raycast Extension**（`@raycast/api` + React/TS，官方同款技术栈）：可逐项对标官方清单；官方 package.json 已证实其全部数据获取均为 spawn CLI 所致，我们用 spawn tscli 同构替换。

另外"一组扩展"存在单扩展 vs 多扩展之分：官方为单扩展（owner `tailscale`，name `tailscale`）；多扩展会复制适配层与偏好，且菜单项/小组件需要聚合取数，拆分收益仅在 Store 命名隔离。

## 决策

- **M1 起交付单一扩展**，manifest `name: "tscli"`，title 表述为 "Tailscale via tscli" 一类可区分命名（避开官方 name 冲突与商标问题）。
- 命令入口与官方命令逐一对名/对位（见 COMPARISON.md），技术栈对齐官方：TypeScript + `@raycast/api` + `ray build/develop/publish` 工具链。
- Script Commands 不作为交付形态；若个人工作流需要零构建脚本，可作为**附带产物**由适配层同源码另出（不在 M0–M4 范围）。
- 若 M3 管理增量（FR-B 写操作）体量膨胀，允许届时拆分出第二扩展 `tscli-admin`（本文留口子，拆分本身需新 ADR）。

## 后果

- 正面：功能清单 100% 可表达；与官方实现可逐文件比对差异；一套适配层与偏好。
- 负面：需要构建链（npm + ray CLI）；扩展名/图标发布合规需自行处理（R6）。

## 备选方案

- 纯 Script Commands（`tscli list devices -o json | jq` 渲染文本）：无法满足 views/menubar/widgets 对标，违背"功能清单保持对齐"的首要需求，弃。
- 按功能域拆多扩展（devices / admin / dns…）：M0 阶段规模不支持；维护 N 份 manifest 与适配层重复，延后到 M3 再议，暂弃。
