# v1.2.1 — 侧栏右键菜单与会话拖拽迁移

本版在 v1.2.0 的清理面板基础上，把删除与迁移能力接到侧栏会话行上，并适配 DSH 0.4.0-rc.1 移除 `Workspace.path` 后的环境 API。

## 一、侧栏会话右键菜单

会话行右键菜单在「归档会话」之前插入：

```text
├─ 会话迁移 ›
├─ ──────────────────
├─ 删除会话
├─ ──────────────────
├─ 归档会话
```

- **会话迁移**：目标工作区 ≤ 8 个时以子菜单展开，当前所在工作区置灰；> 8 个时打开带搜索的目标选择弹窗。
- **删除会话**：默认移入回收站（保留 N 天可还原）。若在插件设置中开启「直接删除模式」，改为弹出红色描边确认框，确认后跳过回收站直接永久删除。

## 二、会话迁移（Host 事务）

1. 预检目标工作区存在且与源工作区不同。
2. 检查 `activityOf(ctx, id)`，有执行中任务直接拦截。
3. 记录快照 `{ sessionId, fromWorkspaceId, toWorkspaceId, fromWorkspaceTitle, toWorkspaceTitle }`。
4. 调用源工作区 `detachSession(id)`，再调用目标工作区 `attachSession(id)`；`sessionId` 与日志内容保持不变。
5. 绑定目标失败时立即把同一 `sessionId` 重新 `attachSession` 回源工作区，避免掉进「未分组」。
6. 工作区 API 自身广播 `domain/changed`，侧栏与管理面板同步刷新。
7. 客户端 Toast 提示迁移结果，并提供「撤销」入口，按快照把成功的会话迁回原工作区。

## 三、选中拖拽迁移

- 拖起侧栏任一会话行即可迁移；如果该行属于清理面板的选中集合，则携带全部已选会话批量迁移。
- Drag Ghost 显示会话标题与「已选 N 个会话」角标。
- 目标工作区以 `rgb(37,99,235)` 虚线高亮，悬停提示「释放以迁移到『工作区名』」；源工作区与无效区域显示禁止光标并安全取消。
- 右键菜单打开期间禁用拖拽。
- 拖拽阈值遵循原生 HTML5 拖拽阈值（约 5px），避免点击误触发。

## 四、Host 路由

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/dsh-session-cleanup/migrate` | `{ ids, targetWorkspaceId }`，保持 `sessionId` 不变迁移 |
| POST | `/api/dsh-session-cleanup/purge` | `{ ids }`，直接永久删除（跳过回收站） |

## 五、DSH 0.4.0-rc.1 适配

- 新增 `workspacePathOf()`：优先读 `workspace.path`，否则通过 `ctx.workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)` 读取主目录，旧宿主保持兼容。
- `engines.dsh` 保持 `>=0.2.2-rc.5`；已验证 0.2.2-rc.5、0.3.0-rc.1、0.4.0-rc.1。
- 右键菜单使用 `ctx.contextMenus.register` 结构化注册；旧宿主没有该服务时退回 `sidebar.workspaces.session.menu.item` 槽位。
- 弹窗与 Toast 挂载在 `shell.overlay`，不随清理面板卸载。

## 验证

- Host 侧用模拟上下文覆盖：`Workspace.path` 缺失时的路径回退、迁移成功、迁移失败回滚、忙碌会话拦截、永久删除。
- 运行中的 DSH 0.4.0-rc.1 界面核对：侧栏右键菜单出现新入口；迁移子菜单展开且当前工作区禁用；插件设置显示「直接删除模式」与版本 v1.2.1。
