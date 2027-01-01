# dsh-session-cleanup

**给 DeepSeek Harness 补上「彻底删除会话」与跨工作区迁移能力。**

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.2--rc.5-green.svg)](package.json)
[![Version](https://img.shields.io/badge/version-1.2.6-blue.svg)](package.json)

作者：[FelixSun](https://github.com/FelixRaySun)

> 当前版本：**v1.2.6**
> 支持 DSH `>=0.2.2-rc.5`（已验证 `0.2.2-rc.5` / `0.3.0-rc.1` / `0.4.0-rc.1`）

DSH 只有归档：归档只往一个 id 数组里加一项，日志文件一个字节都不动。这个插件补上磁盘清理层：通过官方 API 热解绑会话，把日志原子移动到保留 7 天的回收站，并清理孤儿日志目录与投影缓存。整个删除过程**不需要退出应用、不需要手改 `workspace.json`**。

![会话清理面板](docs/images/hero.jpg)

<sub>当前界面：左侧 3 层 5 卡指标区 · 中间会话状态与空间分析 SVG 环形图 · 右侧活跃度热力图 · 下方支持筛选、搜索、排序与批量操作的会话表。</sub>

---

## 目录

- [为什么不用手改 `workspace.json`](#为什么不用手改-workspacejson)
- [一次删除做了什么](#一次删除做了什么)
- [界面功能](#界面功能)
- [会话表排序](#会话表排序)
- [侧栏右键菜单与拖拽迁移](#侧栏右键菜单与拖拽迁移)
- [安装](#安装)
- [接口](#接口)
- [支持范围与已知限制](#支持范围与已知限制)
- [数据位置](#数据位置)
- [文档与更新日志](#文档与更新日志)

---

## 为什么不用手改 `workspace.json`

手工流程要求 `Cmd+Q` 退出、编辑 `~/.dsh/storages/workspace.json`、再重启。Host 内存里持有注册表状态，任何侧栏操作都可能把磁盘修改覆盖回去。

插件走官方 API：`ctx.workspaceRegistry` 的 `unarchiveSession()`、`detachSession()`、`attachSession()` 都是 durable 写入，写完会发 `domain/changed`，侧栏实时刷新。因此注册表可以热改，不存在被覆盖的问题。

---

## 一次删除做了什么

| 步骤 | 动作 | 说明 |
|---|---|---|
| 1 | **预检** | 检查 `workspace/session-activity`，有运行中的 turn / subagent / job / schedule 时拦截 |
| 2 | **记录** | 在回收站写 `manifest.json`，记录 id、原路径、工作区、大小、标题 |
| 3 | **解绑** | 取消归档，再从所属工作区 `detachSession`，走官方 API 并实时广播 |
| 4 | **移动** | 同卷 `rename` 到 `<DSH_HOME>/trash/dsh-session-cleanup/<stamp>/`，原子且不拷贝 |
| 5 | **清缓存** | 删除对应的投影缓存文档；派生数据失败只记警告 |
| 6 | **广播** | 发送 `api-session/removed`，客户端立即移除行 |
| 7 | **报告** | 返回逐条结果、释放字节数与回收站批次时间戳 |

**为什么必须同时动注册表和文件**：侧栏行来自「live 会话 ∪ 持久化 listing」，`workspace.json` 的 `sessionIds` 只决定归属哪个工作区。只解绑文件未删会掉进「未分组」；只删文件不解绑会留下打开报错的空行。

### 可删性判据：看活动，不看 `live`

DSH 从不驱逐打开过的会话，`ctx.sessions.list()` 长期包含大量历史会话。真正的判据是 `ctx.waterfall('workspace/session-activity')` 报告的活动信息，而不是 `live` 驻留状态。

---

## 界面功能

### 页头

- **插件设置** —— 跳转到自定义插件详情页的「设置」标签（回收站保留、每页条数、自动化开关、直接删除模式、回收站位置）
- **重新扫描** —— 触发全量盘点
- **日期范围** —— 双端点日历，选中区间实时过滤
- 桌面端顶排三列统一高度 **270px**，左侧指标、会话状态/空间分析环形图、活跃度热力图对齐一致

### 左侧指标区：3 层 5 卡

| 卡片 | 说明 |
|---|---|
| **立即可回收空间**（顶部整行） | 回收站 + 孤儿残留；右上徽标显示占总占用百分比，水平进度条按回收站/孤儿残留分段着色 |
| **回收站**（可点击入口） | `N 项 · 大小`；有执行中任务时切换为「N 个有任务 · 需确认」告警态；点击打开回收站汇总弹窗 |
| **孤儿残留**（可点击入口） | `0 B` 时弱化并显示绿色「健康」徽标；`> 0 B` 时高亮并显示「待清理」告警徽标；点击打开清理弹窗 |
| **单会话均值** | 展示 `(日志 + 投影缓存) ÷ 会话数` 的明确公式口径 |
| **已归档会话** | 副标显示空闲驻留数量；为 0 时弱化显示 |

所有数值/百分比使用等宽数字；窄屏（≤560px）时指标区自动变为单列。

### 会话状态与空间分析

两张卡片均采用 96px SVG 环形图（与 `dsh-context` 的 Token 统计卡片视觉对齐）：

- **会话状态** —— 可删除 / 已归档 / 有任务 / 空闲驻留 / 未落盘；图例默认单列纵向排列，子信息内联显示（如「可删除 38 个」）；点击图例可筛选会话表
- **空间分析** —— 会话日志 / 投影缓存 / 回收站 / 孤儿残留；图例默认单列纵向排列，占用大小内联显示（如「会话日志 49.1 MB」），只读不参与筛选
- 支持环形图入场绘制动画、分段间留白；悬停环段时该段沿径向弹出 2px、描边加粗并带阴影，其余分段变淡；图例与环形图悬停联动
- 支持 `prefers-reduced-motion`，系统开启减少动态效果时关闭动画

### 活跃度热力图

参考 `dsh-context` 的活跃度板块，默认展示 **最近 8 周**（当前日期下覆盖 11 月至 1 月）：

- 标题图标 + 标题 +「按日期筛选」+ 分段控件（按日期 / 会话 / 回收站）
- 周列顶部显示月份标签，左侧显示星期一/三/五标签；20px 圆角格子、3px 间距、5 档蓝色色阶
- 保留三种数据模式：
  - **按日期**：日志 mtime 聚合，点击某天可筛选会话表
  - **会话**：每日活跃会话总量视角
  - **回收站**：manifest `createdAt`，每日删除量
- 未来日期透明处理，悬停显示日期与会话数

### 会话表

![会话表](docs/images/session-table.png)

七列：勾选 / 标题 / 工作区 / 大小 / 状态 / 最近活动 / 操作

- 状态筛选（全部 / 可删除 / 已归档 / 有任务）
- 实时搜索标题与路径
- 支持按**标题 / 工作区 / 大小 / 状态 / 最近活动**排序（详见下节）
- 分页，默认 10 条（设置里可改 5 / 10 / 20 / 50）
- **行内操作按状态变化**：可删除 → 回收 / 删除；已归档 → 删除 / 取消归档；有任务 → 停止 / 删除（禁用）
- 支持多选批量操作，批量按钮显示选中数量角标

---

## 会话表排序

所有可排序表头均显示上下两个小箭头：

- 点击列头按升序排列，再次点击切换降序
- 当前排序方向箭头高亮为强调色，并设置 `aria-sort`
- **最近活动**按 `updatedAt`（日志最近活动时间）排序，缺失时回退 `createdAt`；表格该列显示同样使用 `updatedAt ?? createdAt`
- **工作区**按名称排序，未分组项始终置后
- **状态**按统一状态顺序比较：可删除 → 已归档 → 有任务 → 空闲驻留 → 未落盘
- **大小**按字节数排序
- 筛选、搜索、分页与多选状态在排序后保留

---

## 侧栏右键菜单与拖拽迁移

![侧栏会话右键菜单](docs/images/session-menu.png)

在侧栏会话行右键菜单中提供：

- **会话迁移** —— 目标工作区 ≤8 个时展开子菜单（当前工作区置灰）；>8 个时打开带搜索的选择弹窗。迁移通过 `detachSession` → `attachSession` 保持 `sessionId` 与日志内容不变，失败立即回滚源工作区；成功后 Toast 提供「撤销」入口
- **删除会话** —— 默认移入回收站（7 天可还原）；在插件设置中开启「直接删除模式」后弹出红色确认框，确认后跳过回收站永久删除
- 右键菜单打开期间禁用拖拽

**选中拖拽迁移**：

- 支持单条与清理面板多选批量拖拽；Drag Ghost 显示标题与「已选 N 个会话」角标
- 目标工作区以 `rgb(37,99,235)` 虚线高亮，悬停提示「释放以迁移到『工作区名』」；源工作区与无效区域显示禁止光标并安全取消
- 迁移后 Toast 提示并提供「撤销」

> 本版本不包含「删除功能区/分组」入口。

---

## 插件设置

设置中心在 **DSH → 插件 → 我的 → 会话清理**，使用 DSH 官方的自定义详情扩展点（`pluginSections` + `plugins.section.detail`）呈现，版式对齐 `design/settings-center.html`：顶部是插件身份区（图标、标题、版本、安装来源徽标、描述、升级/停用/更多操作）；横向标签为「设置 / 概述」；右侧是持久化的版本信息栏。

- **常规**：回收站保留（0–365 天的步进器）、每页条数（5 / 10 / 20 / 50 胶囊下拉）、回收站位置（只读路径 + 一键复制）
- **自动化**：启动时自动清理、允许删除运行中
- **危险操作**：直接删除模式（红色警戒容器 + 危险色开关，开启时显示警示条）
- 表单由 `@deepseek-ai/schemastery` 的 volatile `Config` 声明；改动由 DSH 的配置系统写入 profile 补丁，**立即生效**，无需重启插件
- 不渲染字段下方的静态辅助小字；仅在保留天数设为 0 或开启直接删除模式时显示动态提示
- 底部状态栏：保存指示点与「改动会立即保存 / 已保存 / 保存失败」，右侧「恢复默认」清除用户覆盖层
- 概述标签在自定义详情页内直接渲染卡片式版式（产品介绍、标签胶囊、2×3 核心能力卡片、界面一览表、状态判定三列表、安装与数据）；原生概述仍由 `docs/DETAIL.md` 提供，作为不支持自定义详情页时的回退

**版本信息与更新**

- 右侧版本信息栏（设置 / 概述两个标签共用、位置不动）显示状态卡与 11 项事实：当前版本、最新版本、安装方式、发布渠道、代码来源、包名、作者、开源协议、DSH 支持、已验证、发布包，底部有 GitHub 仓库与更新日志入口
- 版式对齐原型，但数据全部来自真实宿主：本机为 `link:` 安装，因此安装方式显示「本地源码（link）」、发布渠道显示「本地开发」、代码来源显示真实 `link:` 路径；只有 registry / 固定 commit Git 安装才显示「远程插件」与「GitHub Release」
- 版本检查只发出只读 GET 请求，不修改本地文件；支持「检查更新 / 重新检查」，并区分三种状态：有可用更新、当前已是最新、本地版本较新（远端 main 低于本地）。当前远端 main 为 `1.2.5`、本地 `1.2.6`，因此显示「本地版本较新」
- **更新日志**弹层列出 v1.2.6 → v1.1.0 的版本摘要
- 检测到新版本时，页头显示「升级到 vX」主按钮；弹层展示版本跃迁、远端来源、发布包与更新摘要；**不会自行替换文件**——DSH 原生自动升级只覆盖 npm registry 安装与固定完整 commit 的 Git 安装，本项目当前是本地源码 / GitHub 简写安装，插件给出 `git pull` 后重新启用或重新安装的手动步骤，并链接 GitHub Releases
- 停用 / 启用 / 卸载调用 DSH 的 `pluginManager` 接口（与原生页同一套实现）。停用后自定义页随客户端插件一起卸载，回到原生插件详情页；重新启用后自定义分区与详情页恢复
- 自定义详情页所在分区归属于「我的」插件列表中的独立分组，原「已安装」分组不再重复列出该插件

![插件设置](docs/images/settings-v1.2.5-hub.webp)

![概述](docs/images/overview-v1.2.5-hub.webp)

---

## 弹窗

孤儿残留与回收站均为汇总弹窗，本身即二次确认：

![回收站弹窗](docs/images/trash.png)

回收站支持按批次还原与到期永久清空；直接删除有独立红色确认框，包含警示文案与待删对象列表。

---

## 安装

### 从源码（当前 v1.2.6）

```bash
git clone https://github.com/FelixRaySun/dsh-session-cleanup.git
cd dsh-session-cleanup
```

在 **DSH → 插件 → 从本地目录安装** 里选择克隆下来的目录，或通过本地软链安装到目标 profile。

> `dist/` 中保留了历史版本的打包文件（1.2.5 及更早）；当前版本 v1.2.6 以本地源码软链方式安装。v1.2.5 将设置中心迁到 DSH 原生插件详情页并接入真实配置，v1.2.6 集中修复会话管理交互并新增真取消归档。

安装后在侧栏出现「会话清理」入口。

---

## 接口

所有盘点数据来自一个端点：

```
GET /api/dsh-session-cleanup/inventory
```

返回主要字段：

```jsonc
{
  "ok": true,
  "home": "/Users/you/.dsh",
  "plugin": { "name", "version", "author", "license", "repository", "dshMinimum", "dshTested" },
  "retentionDays": 7,
  "sessions": [ { "id", "title", "bytes", "cacheBytes", "workspaceId", "workspaceTitle",
                  "workspacePath", "archived", "live", "activity", "deletable", "blocked",
                  "updatedAt", "createdAt" } ],
  "orphans": [ { "id", "dir", "bytes", "cacheBytes" } ],
  "orphanCaches": [ { "id", "path", "bytes" } ],
  "trash": [ { "stamp", "createdAt", "bytes", "purgeable", "remainingDays", "entries" } ],
  "activity":      { "days": [ { "date": "2026-12-30", "sessions": 3 } ] },
  "trashActivity": { "days": [ { "date": "2026-12-30", "sessions": 0 } ] },
  "totals": {
    "sessionBytes", "sessionCacheBytes", "orphanBytes", "orphanCacheBytes",
    "trashBytes", "reclaimable", "averageSessionBytes", "managedBytes"
  }
}
```

写操作（均要求 `content-type: application/json` 且同源）：

| 端点 | 作用 |
|---|---|
| `POST /delete` | 移到回收站，body `{ ids: [] }` |
| `POST /purge` | 直接永久删除会话，body `{ ids: [] }`（跳过回收站，仅由显式确认入口调用） |
| `POST /migrate` | 迁移会话到目标工作区，body `{ ids: [], targetWorkspaceId }`，保持 `sessionId` 不变 |
| `POST /restore` | 从回收站还原，body `{ ids: [] }` |
| `POST /sweep` | 清理孤儿日志目录与孤儿投影缓存 |
| `POST /empty-trash` | 永久删除到期批次，body `{ stamps: [] }` |

所有路由统一走插件鉴权：DSH 0.2.x 使用 `connection.requestRejection()`，0.3.x+ 使用 `connection.admit()`；不可信来源返回 403，未认证返回 401/503。

---

## 支持范围与已知限制

| 项 | 值 |
|---|---|
| DSH | **≥ 0.2.2-rc.5** |
| 已验证 | `0.2.2-rc.5` · `0.3.0-rc.1` · `0.4.0-rc.1` |
| 平台 | Web（macOS 实测） |
| 依赖的宿主能力 | `workspaceRegistry` · `sessionPersistence` · `sessions` · `waterfall('workspace/session-activity')` · `webServer.register` |

其他限制：

- 版本检查只比对 GitHub main 的 `package.json` 版本号，不做语义化依赖解析；不提供自动下载或自动替换本地文件
- 自定义详情页依赖 DSH 的 `pluginSections` 与 `plugins.section.detail` 扩展点（DSH 0.4.0-rc.2 实测）；在更早的 DSH 版本上会退回原生插件详情页
- 本地 `link:` 安装不会出现自动升级按钮（没有可替换的远端安装源）；「远程插件」徽标与「GitHub Release」渠道只在真实远程安装时显示
- 跨页全选未实现（Host 不提供完整 id 集合，只能选当前页）
- 深色模式未完整实测（颜色取自宿主主题 token）
- `attachments/` 不计入任何指标：插件不管理附件
- DSH 0.4.0 移除了 `Workspace.path`，插件清单与迁移信息统一使用 `workspaceId` / `workspaceTitle`，路径通过 `workspaceRegistry.environments.mainDirectory()` 回退读取
- 存在运行中任务（turn / subagent / job / schedule）的会话禁止删除或迁移

---

## 数据位置

| 内容 | 路径 |
|---|---|
| 会话日志 | `~/.dsh/sessions/<project>/<session-id>/` |
| 投影缓存 | `~/.dsh/storages/session_projcache/sessions/` |
| 回收站 | `~/.dsh/trash/dsh-session-cleanup/<stamp>/` |
| 工作区注册表 | `~/.dsh/storages/workspace.json` |

回收站默认保留 7 天（可在设置里调整）。`manifest.json` 记录每个批次的原始路径与工作区，还原时按原路放回。

---

## 文档与更新日志

- [更新日志 v1.2.6](docs/RELEASE-v1.2.6.md)
- [更新日志 v1.2.5](docs/RELEASE-v1.2.5.md)
- [更新日志 v1.2.4](docs/RELEASE-v1.2.4.md)（已封板）
- [更新日志 v1.2.3](docs/RELEASE-v1.2.3.md)（已封板）
- [更新日志 v1.2.2](docs/RELEASE-v1.2.2.md)
- [更新日志 v1.2.1](docs/RELEASE-v1.2.1.md)
- [更新日志 v1.2.0](docs/RELEASE-v1.2.0.md)
- [设计取舍与实现细节](docs/DETAIL.md)
- [DSH 会话清理插件设计方案](</Users/sunml/笔记/TradeBook/02-技术/DSH/DSH 会话清理插件设计方案.md>)

---

## License

[Apache-2.0](LICENSE)
