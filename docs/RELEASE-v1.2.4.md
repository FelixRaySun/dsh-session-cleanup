# v1.2.4 — 插件目录统计元数据与文档同步

> 状态：**已封板**（2026-12-31）

本版不改变 Host 端删除/迁移逻辑与安全边界，主要同步目录统计元数据和文档。

## 一、目录统计字段

- 配合 `awesome-dsh-plugin` 的纯 GitHub 条目统计补齐：目录现在可为无 npm 包的插件采集**安装目标版本**与 **GitHub Release 附件累计下载**，详情页和 `dshmarket` 卡片可在星数之外显示版本与下载数。
- 插件仍不依赖 npm 发布；`downloads` 保持 npm 30 天口径为 `null`，GitHub Release 下载使用独立字段。

## 二、文档与版本

- `package.json` 版本升至 `1.2.4`；`engines.dsh` 保持 `>=0.2.2-rc.5`。
- 更新 `README.md` 版本徽标、当前版本说明与更新日志链接；新增本发布说明。
- `docs/DETAIL.md` 版本变更指向本版发布说明。
- 目录条目（awesome-dsh-plugin `data/plugins/FelixRaySun__dsh-session-cleanup.yml`）随本版同步。

## 三、安装包

```bash
# 安装包
dist/dsh-session-cleanup-1.2.4.tar.gz
SHA-256  95b259dbca03c53b7c20db0e9c12528204bf6f7ce8a14362692282e1f0b3b94d
```

## 四、验证

- `node --check index.js`、`node --check client.js` 通过。
- `package.json` 为合法 JSON。
- 目录侧：`node --test scripts/github-source-stats.test.mjs` 通过（5/5），`node --check scripts/build-site.mjs` 通过。
