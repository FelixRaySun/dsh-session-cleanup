# dsh-session-cleanup

**给 DeepSeek Harness 补上「彻底删除会话」。**

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.2--rc.5-green.svg)](package.json)
[![Version](https://img.shields.io/badge/version-1.2.0-blue.svg)](package.json)

作者：[FelixSun](https://github.com/FelixRaySun)

DSH 只有归档：归档只是往一个 id 数组里加一项，日志文件一个字节都不动。想真正释放磁盘、抹掉历史，官方目前没给功能。这个插件补上这一层，而且**不需要退出应用、不需要手改 `workspace.json`**。

![会话清理页面](docs/images/hero.jpg)

<sub>完整界面：六张指标卡（回收站与孤儿残留可点击进入弹窗）、会话状态与空间分析两张分布图、右侧活跃度热力图，以及带筛选、搜索与行内操作的会话表。</sub>

---

## 目录

- [为什么不用手改 `workspace.json`](#为什么不用手改-workspacejson)
- [一次删除做了什么](#一次删除做了什么)
- [界面功能](#界面功能)
- [安装](#安装)
- [接口](#接口)
- [支持范围与已知限制](#支持范围与已知限制)
- [友好链接](#友好链接)

---

## 为什么不用手改 `workspace.json`

网上流传的手工流程是：`Cmd+Q` 退出 → 编辑 `~/.dsh/storages/workspace.json` → 重启。因为 Host 内存里持有注册表状态，你在侧栏做任何操作都会把磁盘修改覆盖回去，删掉的会话又冒出来。

这个插件走官方 API：`ctx.workspaceRegistry` 的 `unarchiveSession()` 和 `detachSession()` 都是 durable 写入，写完会发 `domain/changed`，侧栏 feed 实时刷新。注册表可以热改，不存在被覆盖的问题。

---

## 一次删除做了什么

| 步骤 | 动作 | 为什么 |
|---|---|---|
| 1 | **预检** | 拒绝还有运行中轮次 / 子代理 / 后台任务 / 定时任务的会话 |
| 2 | **记录** | 在回收站写 `manifest.json`，记下 id、原路径、工作区、大小、标题 |
| 3 | **解绑** | 取消归档，再从所属工作区 `detachSession`。走 API，实时广播 |
| 4 | **移动** | 同卷 `rename` 到回收站。原子、瞬时、不拷贝 |
| 5 | **清缓存** | 删掉该会话的投影缓存文档。派生数据，删失败只记警告 |
| 6 | **广播** | `api-session/removed`，客户端立刻丢行 |
| 7 | **报告** | 逐条结果与释放字节数 |

**为什么必须同时动注册表和文件**：侧栏的行来自「live 会话 ∪ 持久化 listing」，`workspace.json` 的 `sessionIds` 只决定归到哪个工作区。只解绑不删文件，行会掉进「未分组」还在侧栏；只删文件不解绑，留下点开报 `session/not-found` 的空行。

### 可删性判据：看活动，不看 `live`

DSH **从不驱逐**打开过的会话（归档也不驱逐），所以 `ctx.sessions.list()` 里长期躺着所有历史会话。实测中一台机器上的会话全部 `live: true`——按 `live` 判断等于插件失效。

正确判据是 `ctx.waterfall('workspace/session-activity')`：报告有没有运行中的 turn / subagent / job / schedule。

---

## 界面功能

### 页头

```
会话清理  [⚙ 插件设置] [⟳ 重新扫描 刚刚]  ────  [2026-11-13 → 2026-12-12 ⌄] [今天|近7天|近30天]
```

- **插件设置** —— 配置项 + 关于（版本 / 作者 / 协议 / DSH 支持范围）
- **重新扫描** —— 触发全量盘点
- **日期范围** —— 双端点日历，选中区间实时过滤

| 插件设置 | 日期范围 |
|---|---|
| ![](docs/images/settings.png) | ![](docs/images/date-range.png) |

### 指标与图表

六张指标卡（2×3）：

| 卡片 | 说明 |
|---|---|
| 会话数 | 可删除 N · 已归档 N |
| 磁盘占用 | 日志总量 |
| **回收站** | 入口 · 点击打开汇总弹窗 |
| **孤儿残留** | 入口 · 点击打开汇总弹窗 |
| 平均每会话 | (日志 + 缓存) ÷ 会话数 |
| 实际占用 | 日志 + 缓存 + 回收站（去掉可回收的孤儿） |

右侧两张分布图：

- **会话状态**（饼图）—— 可删除 / 已归档 / 有任务 / 空闲驻留 / 未落盘
- **空间分析**（环形图）—— 会话日志 / 投影缓存 / 回收站 / 孤儿残留

图例可点击筛选会话表。

### 活跃度热力图

GitHub 贡献图样式，16 周 × 7 天，三种模式：

| 模式 | 数据源 |
|---|---|
| 按日期 | 日志 mtime 聚合，点击某天可筛选 |
| 会话 | 同上的总量视角 |
| 回收站 | manifest `createdAt`，每日删除量 |

### 会话表

![会话表](docs/images/session-table.png)

七列：勾选 / 标题 / 工作区 / 大小 / 状态 / 最近活动 / 操作

- 状态筛选（全部 / 可删除 / 已归档 / 有任务）
- 实时搜索标题与路径
- 点标题列排序
- 分页，默认 10 条（设置里可改 5 / 20 / 50）
- **行内操作按状态变化**：可删除 → 回收 / 删除；已归档 → 删除 / 取消归档；有任务 → 停止 / 删除（禁用）

### 弹窗

孤儿残留与回收站都是**只显示汇总**，不展明细：

![回收站弹窗](docs/images/trash.png)

直接删除有独立确认框，含警示文案与待删对象。

---

## 安装

### 从发布包

```bash
tar -xzf dsh-session-cleanup-1.2.0.tar.gz -C ~/plugins/
```

然后在 **DSH → 插件 → 从本地目录安装** 里选择 `~/plugins/dsh-session-cleanup-1.2.0`。

### 从源码

```bash
git clone https://github.com/FelixRaySun/dsh-session-cleanup.git
cd dsh-session-cleanup
```

同上，在 **DSH → 插件 → 从本地目录安装** 里选择克隆下来的目录。

安装后侧栏出现「会话清理」入口。

---

## 接口

所有数据来自一个端点：

```
GET /api/dsh-session-cleanup/inventory
```

返回：

```jsonc
{
  "ok": true,
  "home": "/Users/you/.dsh",
  "plugin": { "name", "version", "author", "license", "repository", "dshMinimum", "dshTested" },
  "retentionDays": 7,
  "sessions": [ { "id", "title", "bytes", "cacheBytes", "workspaceTitle", "archived", "live",
                  "activity", "deletable", "blocked", "updatedAt", "createdAt" } ],
  "orphans": [ { "id", "dir", "bytes", "cacheBytes" } ],
  "orphanCaches": [ { "id", "path", "bytes" } ],
  "trash": [ { "stamp", "createdAt", "bytes", "purgeable", "remainingDays", "entries" } ],
  "activity":      { "days": [ { "date": "2026-12-12", "sessions": 3 } ] },
  "trashActivity": { "days": [ { "date": "2026-12-12", "sessions": 0 } ] },
  "totals": {
    "sessionBytes", "sessionCacheBytes", "orphanBytes", "orphanCacheBytes",
    "trashBytes", "reclaimable", "averageSessionBytes", "actualBytes"
  }
}
```

写操作（均要求 `content-type: application/json` 且同源）：

| 端点 | 作用 |
|---|---|
| `POST /delete` | 移到回收站，body `{ ids: [] }` |
| `POST /restore` | 从回收站还原 |
| `POST /sweep` | 清理孤儿 |
| `POST /empty-trash` | 永久删除到期批次，body `{ stamps: [] }` |

---

## 支持范围与已知限制

| 项 | 值 |
|---|---|
| DSH | **≥ 0.2.2-rc.5，< 0.4.0** |
| 已验证 | 0.2.2-rc.5 · 0.3.0-rc.1 |
| 平台 | Web（macOS 实测） |
| 依赖的宿主能力 | `workspaceRegistry` · `sessionPersistence` · `sessions` · `waterfall('workspace/session-activity')` · `webServer.register` |

> **不提供 GitHub 版本检查。**
>
> 1.0.x 尝试加这个功能时，只要新增该接口，`inventory` 在 gzip 编码下就会被连接重置（`Empty reply from server`）。试过全局 `fetch`、`node:https`、独立 exact 路由、常量返回，全部复现；回退后立即恢复正常。原因未定位，本版放弃。

其他限制：

- 跨页全选未实现（Host 不提供完整 id 集合，只能选当前页）
- 深色模式未实测（色值取自主题 token，理论上自动跟随）
- `attachments/` 不计入任何指标：插件不管理附件，纳入会让人以为能清理

---

## 数据位置

| 内容 | 路径 |
|---|---|
| 会话日志 | `~/.dsh/sessions/<project>/<session-id>/` |
| 投影缓存 | `~/.dsh/storages/session-projection/` |
| 回收站 | `~/.dsh/trash/dsh-session-cleanup/<stamp>/` |
| 工作区注册表 | `~/.dsh/storages/workspace.json` |

回收站保留 7 天（可在设置里改）。`manifest.json` 记录每个批次的原始路径与工作区，还原即按原路放回。

---

## 友好链接

- 相关问题与手工流程：[DeepSeek Harness 会话历史清理](https://github.com/FelixRaySun/dsh-session-cleanup/blob/main/docs/DETAIL.md)
- 更新日志：[RELEASE-v1.2.0.md](docs/RELEASE-v1.2.0.md)
- 设计取舍：[docs/DETAIL.md](docs/DETAIL.md)

---

## License

[Apache-2.0](LICENSE)
