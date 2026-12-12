# v1.1.0 — 界面重做 · 活跃度热力图 · 日期范围过滤

界面按 [`dsh-context`](https://github.com/bowenliang123/dsh-context) 的设计语言整版重做，同时把 Host 盘点能力扩展到「按日聚合」。

```bash
# 安装包
dist/dsh-session-cleanup-1.1.0.tar.gz   104 KB
SHA-256  7bc8240328732fb8d05729ed3e47e1fb20aa939f1a8ff277bead80aa1aeebabd
```

---

## 新增

### 页头工具条

```
会话清理  [⚙ 插件设置] [⟳ 重新扫描 刚刚]  ────  [2026-11-13 → 2026-12-12 ⌄] [今天|近7天|近30天]
```

- **插件设置** —— 保留天数、每页条数、自动清理、允许删除运行中、回收站位置，以及「关于」区块（版本 / 作者 / 协议 / DSH 支持范围）
- **重新扫描** —— 触发全量盘点，图标旋转 + 文案变「扫描中…」
- **日期范围** —— 双端点日历，选中区间实时过滤会话表与指标卡

### 六张指标卡（2×3）

| 卡片 | 说明 |
|---|---|
| 会话数 | 可删除 N · 已归档 N |
| 磁盘占用 | 日志总量 |
| 回收站 | **入口** — 点击打开汇总弹窗 |
| 孤儿残留 | **入口** — 点击打开汇总弹窗 |
| **平均每会话** | 新增，(日志 + 缓存) ÷ 会话数 |
| **实际占用** | 新增，日志 + 缓存 + 回收站（去掉可回收的孤儿） |

### 活跃度热力图

GitHub 贡献图样式，16 周 × 7 天，三种模式可切换：

| 模式 | 数据源 |
|---|---|
| 按日期 | 日志 mtime 聚合，点击某天可筛选 |
| 会话 | 同上的总量视角 |
| 回收站 | manifest createdAt，每日删除量 |

### 两张分布图

- **会话状态**（饼图）—— 可删除 / 已归档 / 有任务 / 空闲驻留 / 未落盘
- **空间分析**（环形图）—— 会话日志 / 投影缓存 / 回收站 / 孤儿残留

图例可点击筛选，显示「色块 + 名称 + 数值 + 百分比」。

### 会话表

七列：勾选 / 标题 / 工作区 / 大小 / 状态 / 最近活动 / 操作

支持状态筛选、实时搜索、标题排序、分页，行内操作按状态给不同按钮（回收 / 删除 / 取消归档 / 停止）。

### 弹窗

| 弹窗 | 内容 |
|---|---|
| 孤儿残留 | 只显示汇总（目录 N 项 / 缓存 N 项 + 总量），不展明细 |
| 回收站 | 等待中 / 已到期两行汇总 + 还原 / 删除已到期 |
| 直接删除 | 警示文案 + 待删对象 |
| 插件设置 | 六组配置 + 关于 |

---

## 改动

### Host 端新增字段

```js
// 每个会话
updatedAt: 日志文件 mtimeMs

// totals
averageSessionBytes: (日志 + 缓存) ÷ 会话数
actualBytes: 日志 + 缓存 + 回收站

// 顶层
activity:      { days: [{ date, sessions }] }   // 112 天
trashActivity: { days: [{ date, sessions }] }   // 112 天
plugin:        { name, version, author, license, repository, dshMinimum, dshTested }
```

### 元信息单一来源

版本号不再硬编码，改为启动时读 `package.json`：

```js
const here = path.dirname(new URL(import.meta.url).pathname)
const pkg = JSON.parse(readFileSync(path.join(here, 'package.json'), 'utf8'))
```

升级版本只需改 `package.json` 一处，重启插件即生效。

> 不用 `import with { type: 'json' }`（部分打包环境不支持），也不用 `createRequire`（软链安装时易解析到错目录）。读取失败有兜底，版本显示 `unknown` 但插件仍能启动。

### 视觉规范

对齐 `dsh-context` 实测值：标题 20px/500，胶囊 26px、`padding 3px 12px`、边框 `rgba(0,0,0,.16)`，顶部距离 28px，页头下边距 24px。

---

## 已知限制

> **不提供 GitHub 版本检查。**
>
> 1.0.x 尝试加这个功能时，只要新增该接口，`inventory` 在 gzip 编码下就会被连接重置（`Empty reply from server`）。试过全局 `fetch`、`node:https`、独立 exact 路由、常量返回，全部复现；回退后立即恢复正常。原因未定位，本版放弃。

- 跨页全选未实现（Host 不提供完整 id 集合，只能选当前页）
- 深色模式未实测（色值取自主题 token，理论上自动跟随）

---

## 支持范围

| 项 | 值 |
|---|---|
| DSH | ≥ 0.2.2-rc.5，< 0.3.0 |
| 已验证 | 0.2.2-rc.5 |
| 平台 | Web（macOS 实测） |

---

## 升级步骤

```bash
# 1. 备份
cp ~/.dsh/storages/workspace.json ~/.dsh/storages/workspace.json.bak

# 2. 卸载旧版
#    DSH → 插件 → 已安装 → 会话清理 → 移除

# 3. 解压安装
tar -xzf dsh-session-cleanup-1.1.0.tar.gz -C ~/plugins/
#    DSH → 插件 → 从本地目录安装 → 选择解压出的目录

# 4. 验证
#    打开侧栏「会话清理」，六张卡片应有数据，无「连不上宿主」提示
```

**数据兼容**：回收站目录结构与 0.1.0 一致（`<DSH_HOME>/trash/dsh-session-cleanup/<stamp>/manifest.json`），升级不丢已有回收站内容。

---

## 测试

| 类别 | 通过 / 总数 |
|---|---|
| 接口测试 | **16 / 16** |
| UI 结构测试 | **11 / 11** |
| 交互测试 | **16 / 16** |
| 端到端闭环 | 全部通过 |

关键验证：

- `gzip` 与 `br` 编码均返回 200
- 删除 → 工作区解绑 → 归档集移除 → 回收站保留 7 天 → 还原，字节数一致（335 = 335）
- 安装包从 tar.gz 解压后独立安装，接口 200 / gzip 200 / 正常读取 13 个会话

---

## 完整变更

**Full Changelog**: https://github.com/FelixRaySun/dsh-session-cleanup/compare/v1.0.0...v1.1.0
