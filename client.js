/**
 * dsh-session-cleanup — 浏览器半区。
 *
 * 左侧图标栏加一个「会话清理」入口，主区渲染管理面板：
 *   页头胶囊（设置 / 重新扫描 / 新版本）· 四张指标卡 · 两个分布图
 *   · 会话表（筛选 / 搜索 / 排序 / 跨页全选 / 行内操作 / 批量操作 / 分页）
 *   · 孤儿残留与回收站以汇总弹窗呈现。
 *
 * 所有数据只有一个来源：宿主的 GET /api/dsh-session-cleanup/inventory。
 * 这里不做任何判断，只把宿主算好的 deletable / blocked / purgeable 渲染出来。
 * 颜色全部取自宿主主题 token，浅色深色都能用。
 */

window.__ModuleLoader__.load({
  id: 'dsh-session-cleanup',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const useState = React.useState
    const useEffect = React.useEffect
    const useMemo = React.useMemo
    const useCallback = React.useCallback
    const useRef = React.useRef
    const useLayoutEffect = React.useLayoutEffect || React.useEffect

    const NS = 'dsh-session-cleanup'
    const PANEL_ID = 'session-cleanup'
    const STYLE_ID = 'dsh-session-cleanup-style'
    const BASE = '/api/dsh-session-cleanup'

    /* -------------------------------------------------------------- 文案 */

    const EN = {
      'panel.title': 'Session cleanup',
      'page.title': 'Session cleanup',
      'page.subtitle': 'Delete sessions for real. The registry is detached through the official API, and the log moves to a recycle bin instead of being erased.',
      'action.refresh': 'Refresh',
      'action.reload': 'Reload',
      'action.delete': 'Delete selected',
      'action.sweep': 'Clean orphans',
      'action.restore': 'Restore',
      'action.purge': 'Delete permanently',
      'action.cancel': 'Cancel',
      'action.confirm': 'Delete',
      'stat.sessions': 'Sessions',
      'stat.sessionBytes': 'Log size',
      'stat.cacheBytes': 'Projection cache',
      'stat.reclaimable': 'Reclaimable now',
      'stat.trash': 'In recycle bin',
      'section.sessions': 'Sessions',
      'section.orphans': 'Orphan log directories',
      'section.orphanCaches': 'Orphan projection caches',
      'section.trash': 'Recycle bin',
      'empty.sessions': 'No sessions.',
      'empty.orphans': 'No orphan log directories.',
      'empty.orphanCaches': 'No orphan projection caches.',
      'empty.trash': 'The recycle bin is empty.',
      'hint.orphans': 'On disk, absent from the registry: they never appear in the sidebar, so removing them cannot leave a broken row.',
      'hint.orphanCaches': 'Derived data with no matching log. A stale cache only costs a longer replay, never a wrong value.',
      'hint.trash': 'Deleted sessions stay here until the retention window passes. Restoring puts the log back and re-attaches the workspace.',
      'hint.live': 'Running a turn, a subagent, or a background job. Stop it or delete from another session.',
      'hint.resident': 'Still loaded in memory, but not working. Deleting is safe; DSH drops it on the next write.',
      'hint.noLog': 'No stored log yet.',
      'col.title': 'Title',
      'col.workspace': 'Workspace',
      'col.size': 'Size',
      'col.cache': 'Cache',
      'col.status': 'Status',
      'col.actions': 'Actions',
      'status.archived': 'Archived',
      'status.live': 'Live',
      'status.busy': 'Busy',
      'status.resident': 'Idle in memory',
      'status.ready': 'Ready',
      'status.orphan': 'Orphan',
      'confirm.title': 'Delete these sessions?',
      'confirm.body': 'The log moves to the recycle bin and the sidebar row disappears. You can restore it from this page for {days} days.',
      'confirm.live': 'Live sessions are excluded and will not be deleted.',
      'confirm.sweep': 'Clean every orphan directory and orphan cache?',
      'confirm.purge': 'Delete this batch permanently? This cannot be undone.',
      'result.deleted': 'Deleted {count} session(s), freed {size}.',
      'result.swept': 'Cleaned {count} item(s), freed {size}.',
      'result.restored': 'Restored {count} session(s).',
      'result.purged': 'Permanently deleted, freed {size}.',
      'result.none': 'Nothing to do.',
      'error.title': 'Something went wrong',
      'error.fetch': 'Could not reach the Host. Reload the page and try again.',
      'retention.days': 'Kept for {days} days',
      'retention.purgeable': 'Ready to purge',
      'retention.wait': '{days} day(s) left',
      'select.all': 'Select all',
      'unit.count': '{count}',
      'action.close': 'Close',
      'action.purgeExpired': 'Delete expired',
      'action.rescan': 'Rescan',
      'action.save': 'Save',
      'action.settings': 'Settings',
      'bulk.clear': 'Clear',
      'bulk.count': 'Selected {n} · {size}',
      'bulk.none': 'No session selected',
      'col.recent': 'Recent',
      'filter.all': 'All',
      'op.delete': 'Delete',
      'op.recycle': 'Recycle',
      'op.stop': 'Stop',
      'op.unarchive': 'Unarchive',
      'orphan.caches': 'Orphan caches',
      'orphan.dirs': 'Orphan log dirs',
      'pager.none': 'No match',
      'purge.title': 'Delete without recycle bin',
      'purge.warning': 'This cannot be undone. Unlike recycling, no copy is kept and no manifest is written.',
      'result.needHost': 'This action needs the Host to reload the session first.',
      'result.trashed': 'Moved {n} session(s) to the recycle bin, {size}.',
      'search.placeholder': 'Search title or path…',
      'section.space': 'Space analysis',
      'section.status': 'Session status',
      'settings.allowRunning': 'Allow running',
      'settings.allowRunning.desc': 'Off: sessions with running work are refused',
      'settings.allowRunning.hint': 'Not recommended',
      'settings.autoSweep': 'Sweep on startup',
      'settings.autoSweep.desc': 'Clean orphans each time DSH opens',
      'settings.autoSweep.hint': 'Orphans only, never real sessions',
      'settings.keepBackup': 'Keep a backup',
      'settings.keepBackup.hint': 'Orphans also go to the recycle bin before removal',
      'settings.location': 'Recycle bin',
      'settings.location.hint': 'Same volume as logs, so the move is an atomic rename.',
      'settings.pageSize': 'Page size',
      'settings.pageSize.hint': 'Rows per page in the session table',
      'settings.retention': 'Retention',
      'settings.retention.hint': 'Permanent deletion unlocks after this',
      'settings.retention.unit': 'days. 0 allows immediate deletion, not recommended.',
      'sort.hint': 'Click to sort by title',
      'space.cache': 'Cache',
      'space.log': 'Logs',
      'space.orphan': 'Orphans',
      'space.trash': 'Recycle bin',
      'stat.disk': 'Session logs',
      'stat.disk.sub': 'projection cache {size} counted separately',
      'stat.orphan': 'Orphans',
      'stat.orphan.sub': '{dirs} dirs · {caches} caches',
      'stat.sessions.sub': '{n} deletable · {archived} archived',
      'stat.trash.sub': '{size} · {busy} busy',
      'time.day': '{n}d ago',
      'time.hour': '{n}h ago',
      'time.min': '{n}m ago',
      'time.now': 'just now',
      'trash.expired': 'Expired',
      'trash.waiting': 'Waiting',
      'status.deletable': 'Ready',
      'status.nolog': 'Not saved',
      'activity.activeDays': '{n} active days',
      'activity.byDate': 'By date',
      'activity.sessions': 'Sessions',
      'activity.trash': 'Trash',
      'activity.tip': '{date} · {n} session(s)',
      'activity.less': 'Less',
      'activity.more': 'More',
      'section.activity': 'Activity',
      'stat.average': 'Avg. size',
      'stat.average.sub': '{n} sessions',
      'stat.managed': 'Managed total',
      'stat.managed.sub': 'logs + cache + recycle bin · {reclaim} reclaimable',
      'tip.status': 'Classified by the action each session can take right now. Click a legend row to filter the table below.',
      'month.1': '01',
      'month.2': '02',
      'month.3': '03',
      'month.4': '04',
      'month.5': '05',
      'month.6': '06',
      'month.7': '07',
      'month.8': '08',
      'month.9': '09',
      'month.10': '10',
      'month.11': '11',
      'month.12': '12',
      'activity.totalHits': '{n} total',
      'activity.trashHits': '{n} deleted',
      'activity.tipTrash': '{date} · {n} session(s) deleted',
      'update.label': 'New version',
      'update.tip': 'Version {version} is available. Open the plugin page to update.',
      'update.title': 'New version available',
      'update.current': 'Current',
      'update.latest': 'Latest',
      'update.goto': 'Open plugin page',
      'range.pick': 'Pick a date range',
      'range.today': 'Today',
      'range.7d': '7 days',
      'range.30d': '30 days',
      'range.title': 'Date range',
      'dpr.hint': 'Click to pick a start date',
      'dpr.hintEnd': 'Click to pick an end date',
      'dpr.prev': 'Previous month',
      'dpr.next': 'Next month',
      'range.clear': 'Clear range filter',
      'settings.about': 'About',
      'settings.name': 'Plugin',
      'settings.version': 'Version',
      'settings.author': 'Author',
      'settings.license': 'License',
      'settings.repo': 'Repository',
      'settings.repo.open': 'Open on GitHub',
      'settings.dshRange': 'DSH support',
      'settings.compat.deps': 'Requires DSH 0.2.2-rc.5 or newer (<0.3.0). Host half uses workspaceRegistry, sessionPersistence, the session-activity waterfall and webServer.register; it never edits workspace.json and never needs the app to restart.',
      'settings.compat.limit': 'Known limits: no GitHub version check (it broke gzip responses in 1.0.x), and select-all covers the current page only.',
      'purge.metaMany': '{n} sessions · {size}',
      'purge.more': 'and {n} more',
      'action.deleteMany': 'Delete {n}',
      'hint.multiPick': 'With rows selected, a row action applies to the whole selection.',
    }

    const ZH = {
      'panel.title': '会话清理',
      'page.title': '会话清理',
      'page.subtitle': '真正删除会话。注册表走官方 API 解绑，日志移到回收站而不是直接抹掉。',
      'action.refresh': '刷新',
      'action.reload': '重新加载',
      'action.delete': '删除所选',
      'action.sweep': '清理孤儿',
      'action.restore': '还原',
      'action.purge': '永久删除',
      'action.cancel': '取消',
      'action.confirm': '删除',
      'stat.sessions': '会话数',
      'stat.sessionBytes': '日志占用',
      'stat.cacheBytes': '投影缓存',
      'stat.reclaimable': '现在可回收',
      'stat.trash': '回收站',
      'section.sessions': '会话',
      'section.orphans': '孤儿日志目录',
      'section.orphanCaches': '孤儿投影缓存',
      'section.trash': '回收站',
      'empty.sessions': '没有会话。',
      'empty.orphans': '没有孤儿日志目录。',
      'empty.orphanCaches': '没有孤儿投影缓存。',
      'empty.trash': '回收站是空的。',
      'hint.orphans': '磁盘上有、注册表里没有：它们本来就不出现在侧栏，删掉不会留下报错的空行。',
      'hint.orphanCaches': '没有对应日志的派生数据。缓存过期只会让回放慢一点，不会算错。',
      'hint.trash': '删掉的会话先放在这里，过了保留期才允许永久删除。还原会把日志放回原位并重新挂回工作区。',
      'hint.live': '有运行中的轮次、子代理或后台任务。请先停止，或换一个会话操作。',
      'hint.resident': '还在内存里驻留，但没有在工作。可以删；下次写入时 DSH 会发现它已经不在。',
      'hint.noLog': '还没有落盘的日志。',
      'col.title': '标题',
      'col.workspace': '工作区',
      'col.size': '大小',
      'col.cache': '缓存',
      'col.status': '状态',
      'col.actions': '操作',
      'status.archived': '已归档',
      'status.live': '运行中',
      'status.busy': '有任务',
      'status.resident': '空闲驻留',
      'status.ready': '可删除',
      'status.orphan': '孤儿',
      'confirm.title': '删除这些会话？',
      'confirm.body': '日志会移到回收站，侧栏的行同时消失。{days} 天内可以在这个页面还原。',
      'confirm.live': '运行中的会话会被排除，不会删除。',
      'confirm.sweep': '清理所有孤儿目录和孤儿缓存？',
      'confirm.purge': '永久删除这一批？不可恢复。',
      'result.deleted': '已删除 {count} 个会话，释放 {size}。',
      'result.swept': '已清理 {count} 项，释放 {size}。',
      'result.restored': '已还原 {count} 个会话。',
      'result.purged': '已永久删除，释放 {size}。',
      'result.none': '没有可执行的操作。',
      'error.title': '出错了',
      'error.fetch': '连不上宿主。刷新页面再试一次。',
      'retention.days': '保留 {days} 天',
      'retention.purgeable': '可以永久删除',
      'retention.wait': '还剩 {days} 天',
      'select.all': '全选',
      'unit.count': '{count}',
      'action.close': '关闭',
      'action.purgeExpired': '删除已到期',
      'action.rescan': '重新扫描',
      'action.save': '保存',
      'action.settings': '插件设置',
      'bulk.clear': '取消选择',
      'bulk.count': '已选 {n} 个 · 共 {size}',
      'bulk.none': '未选择会话',
      'col.recent': '最近活动',
      'filter.all': '全部',
      'op.delete': '删除',
      'op.recycle': '回收',
      'op.stop': '停止',
      'op.unarchive': '取消归档',
      'orphan.caches': '孤儿投影缓存',
      'orphan.dirs': '孤儿日志目录',
      'pager.none': '没有匹配项',
      'purge.title': '直接删除，不进回收站',
      'purge.warning': '此操作不可恢复。与移到回收站不同，这里不会保留任何副本，也不会写入 manifest。',
      'result.needHost': '这个操作需要宿主先重新加载该会话。',
      'result.trashed': '已移动 {n} 个会话到回收站，{size}。',
      'search.placeholder': '搜索标题或路径…',
      'section.space': '空间分析',
      'section.status': '会话状态',
      'settings.allowRunning': '允许删除运行中',
      'settings.allowRunning.desc': '关闭时，有任务在跑的会话会被拒绝',
      'settings.allowRunning.hint': '不建议开启',
      'settings.autoSweep': '启动时自动清理',
      'settings.autoSweep.desc': '每次打开 DSH 清一次孤儿',
      'settings.autoSweep.hint': '只清孤儿，不碰真实会话',
      'settings.keepBackup': '清理时保留备份',
      'settings.keepBackup.hint': '孤儿也先移到回收站再删除',
      'settings.location': '回收站位置',
      'settings.location.hint': '与日志同卷，移动是原子 rename，不产生拷贝。',
      'settings.pageSize': '每页条数',
      'settings.pageSize.hint': '会话列表每页显示多少条',
      'settings.retention': '回收站保留',
      'settings.retention.hint': '到期后才允许永久删除',
      'settings.retention.unit': '天。设为 0 表示随时可删除，不推荐。',
      'sort.hint': '点击按标题排序',
      'space.cache': '投影缓存',
      'space.log': '会话日志',
      'space.orphan': '孤儿残留',
      'space.trash': '回收站',
      'stat.disk': '会话日志',
      'stat.disk.sub': '投影缓存 {size} 另计',
      'stat.orphan': '孤儿残留',
      'stat.orphan.sub': '{dirs} 目录 · {caches} 缓存',
      'stat.sessions.sub': '可删除 {n} · 已归档 {archived}',
      'stat.trash.sub': '{size} · {busy} 个有任务',
      'time.day': '{n} 天前',
      'time.hour': '{n} 小时前',
      'time.min': '{n} 分钟前',
      'time.now': '刚刚',
      'trash.expired': '已到期',
      'trash.waiting': '等待中',
      'status.deletable': '可删除',
      'status.nolog': '未落盘',
      'activity.activeDays': '{n} 个活跃日',
      'activity.byDate': '按日期',
      'activity.sessions': '会话',
      'activity.trash': '回收站',
      'activity.tip': '{date} · {n} 个会话',
      'activity.less': '少',
      'activity.more': '多',
      'section.activity': '活跃度',
      'stat.average': '平均每会话',
      'stat.average.sub': '{n} 个会话',
      'stat.managed': '可管理占用',
      'stat.managed.sub': '日志+缓存+回收站 · 可回收 {reclaim}',
      'tip.status': '按会话当前可执行的动作分类。点图例行可筛选下方会话表。',
      'month.1': '1月',
      'month.2': '2月',
      'month.3': '3月',
      'month.4': '4月',
      'month.5': '5月',
      'month.6': '6月',
      'month.7': '7月',
      'month.8': '8月',
      'month.9': '9月',
      'month.10': '10月',
      'month.11': '11月',
      'month.12': '12月',
      'activity.totalHits': '共 {n} 次活动',
      'activity.trashHits': '共删除 {n} 个',
      'activity.tipTrash': '{date} · 删除 {n} 个会话',
      'update.label': '新版本',
      'update.tip': '新版本 {version} 已发布，点击前往插件页更新',
      'update.title': '发现新版本',
      'update.current': '当前版本',
      'update.latest': '最新版本',
      'update.goto': '打开插件页',
      'range.pick': '选择日期范围',
      'range.today': '今天',
      'range.7d': '近 7 天',
      'range.30d': '近 30 天',
      'range.title': '日期范围',
      'dpr.hint': '点击选择开始日期',
      'dpr.hintEnd': '点击选择结束日期',
      'dpr.prev': '上个月',
      'dpr.next': '下个月',
      'range.clear': '清除时间范围',
      'settings.about': '关于',
      'settings.name': '插件名称',
      'settings.version': '插件版本',
      'settings.author': '作者',
      'settings.license': '开源协议',
      'settings.repo': '仓库地址',
      'settings.repo.open': '在 GitHub 打开',
      'settings.dshRange': 'DSH 支持范围',
      'settings.compat.deps': '需 DSH 0.2.2-rc.5 及以上（低于 0.3.0）。宿主端依赖 workspaceRegistry、sessionPersistence、session-activity 活动瀑布与 webServer.register，不改 workspace.json，也不需要重启应用。',
      'settings.compat.limit': '已知限制：不提供 GitHub 版本检查（1.0.x 曾导致 gzip 响应被重置）；全选仅作用于当前页。',
      'purge.metaMany': '{n} 个会话 · {size}',
      'purge.more': '还有 {n} 个',
      'action.deleteMany': '删除 {n} 个',
      'hint.multiPick': '选中多行后，点任意一行的操作会对整批生效。',
    }

    /* -------------------------------------------------------- 文案绑定 */

    const localeBridge = {
      translate: null,
      localeId: '',
      listeners: new Set(),
      notify() {
        for (const listener of [...this.listeners]) {
          try {
            listener()
          } catch {
            // 某个订阅者抛错不该拖垮其他订阅者。
          }
        }
      },
    }

    function format(template, vars) {
      if (!vars) return template
      return String(template).replace(/\{(\w+)\}/g, (match, key) => (vars[key] === undefined ? match : String(vars[key])))
    }

    function fallbackDict() {
      return String(localeBridge.localeId).toLowerCase().startsWith('zh') ? ZH : EN
    }

    function t(key, vars) {
      let text
      try {
        text = localeBridge.translate ? localeBridge.translate(key) : undefined
      } catch {
        text = undefined
      }
      if (!text || text === key) text = fallbackDict()[key] ?? key
      return format(text, vars)
    }

    function useLocaleRevision() {
      const [, setRevision] = useState(0)
      useEffect(() => {
        const listener = () => setRevision((value) => value + 1)
        localeBridge.listeners.add(listener)
        return () => {
          localeBridge.listeners.delete(listener)
        }
      }, [])
      return null
    }

    /**
     * 绑定文案字典。
     * @param {any} ctx - Client context。
     * @returns {boolean} 是否绑定成功（失败时调用方可等 locale 服务就绪后重试）。
     */
    function attachLocale(ctx) {
      if (localeBridge.translate) return true
      const locale = typeof ctx.get === 'function' ? ctx.get('locale') : undefined
      if (!locale) return false
      try {
        const snapshot = locale.getLocale ? locale.getLocale() : undefined
        const ids = new Set(['en', 'zh-CN'])
        if (snapshot && typeof snapshot.active === 'string') ids.add(snapshot.active)
        const languages = snapshot && Array.isArray(snapshot.locales) ? snapshot.locales : []
        for (const language of languages) {
          if (!language || typeof language.id !== 'string') continue
          if (language.id === 'en' || language.id.toLowerCase().startsWith('zh')) ids.add(language.id)
        }
        for (const id of ids) {
          const dict = id.toLowerCase().startsWith('zh') ? ZH : EN
          try {
            locale.register(NS, id, dict)
          } catch {
            // HMR 重载时同一份字典可能已注册，复用即可。
          }
        }
        localeBridge.translate = locale.bind(NS)
        if (snapshot && snapshot.active) localeBridge.localeId = snapshot.active
        if (typeof locale.subscribe === 'function') {
          locale.subscribe(() => {
            const next = locale.getLocale ? locale.getLocale() : undefined
            if (next && next.active) localeBridge.localeId = next.active
            localeBridge.notify()
          })
        }
        return true
      } catch (error) {
        // 绑定失败就退回内置字典，但要说清原因，否则只会表现为「界面是英文」。
        console.warn('[dsh-session-cleanup] binding the locale dictionaries failed:', error)
        return false
      }
    }

    /* ------------------------------------------------------------ 格式 */

    function formatBytes(bytes) {
      const value = typeof bytes === 'number' && Number.isFinite(bytes) ? bytes : 0
      if (value < 1024) return `${value} B`
      const units = ['KB', 'MB', 'GB', 'TB']
      let size = value / 1024
      let index = 0
      while (size >= 1024 && index < units.length - 1) {
        size /= 1024
        index += 1
      }
      return `${size.toFixed(size >= 100 ? 0 : 1)} ${units[index]}`
    }

    function formatCount(value) {
      const number = typeof value === 'number' && Number.isFinite(value) ? value : 0
      return String(number)
    }

    /* -------------------------------------------------------------- 样式 */



    /* -------------------------------------------------------------- 图标 */

    function CleanupIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 20
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('path', { d: 'M4 7h16' }),
      h('path', { d: 'M9.5 7V5.2c0-.7.6-1.2 1.3-1.2h2.4c.7 0 1.3.5 1.3 1.2V7' }),
      h('path', { d: 'M6.4 7l.8 11.1c.05.8.7 1.4 1.5 1.4h6.6c.8 0 1.45-.6 1.5-1.4L17.6 7' }),
      h('path', { d: 'M10.4 10.6v5.4' }),
      h('path', { d: 'M13.6 10.6v5.4' }))
    }

    function RefreshIcon() {
      return h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M20 12a8 8 0 1 1-2.6-5.9' }),
      h('path', { d: 'M20 4.5V9h-4.5' }))
    }

    function TrashIcon() {
      return h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M4 7h16' }),
      h('path', { d: 'M9.5 7V5.2c0-.7.6-1.2 1.3-1.2h2.4c.7 0 1.3.5 1.3 1.2V7' }),
      h('path', { d: 'M6.4 7l.8 11.1c.05.8.7 1.4 1.5 1.4h6.6c.8 0 1.45-.6 1.5-1.4L17.6 7' }))
    }

    function UndoIcon() {
      return h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M4 12a8 8 0 1 0 2.6-5.9' }),
      h('path', { d: 'M4 4.5V9h4.5' }))
    }

    /* ------------------------------------------------------------ 数据层 */

    async function postJson(method, payload) {
      const response = await fetch(`${BASE}/${method}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload ?? {}),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data || data.ok === false) {
        const code = data && data.code ? data.code : `http-${response.status}`
        const error = new Error(code)
        error.code = code
        error.data = data
        throw error
      }
      return data
    }

    /**
     * 拉盘点，并做一次静默重试：宿主刚装好插件时可能还没 ready。
     * @returns {Promise<any>} 快照。
     */
    async function fetchInventory() {
      const response = await fetch(`${BASE}/inventory`, { cache: 'no-store' })
      if (!response.ok) throw new Error(`http-${response.status}`)
      const data = await response.json()
      if (!data || data.ok === false) throw new Error('bad-payload')
      return data
    }

    function useInventory() {
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const [busy, setBusy] = useState(false)
      const ticket = useRef(0)

      const load = useCallback(async () => {
        ticket.current += 1
        const mine = ticket.current
        setBusy(true)
        try {
          const next = await fetchInventory()
          if (mine === ticket.current) {
            setData(next)
            setError(null)
          }
        } catch (failure) {
          if (mine === ticket.current) setError(failure)
        } finally {
          if (mine === ticket.current) setBusy(false)
        }
      }, [])

      useEffect(() => {
        void load()
      }, [load])

      return { data, error, busy, reload: load, setData }
    }

    /* ------------------------------------------------------------ 样式 */

    const CSS = `


/* ===========================================================================
   设计令牌
   浅色值取自 DSH design-platform.css（neutral-bluish / red-600 / green-500 / amber-500）。
   在 DSH 内运行时，下面的 --dsw-alias-* 会被宿主主题覆盖，自动跟随深色模式。
   =========================================================================== */
:root{
  --dsw-alias-label-primary: rgb(15,17,21);
  --dsw-alias-label-secondary: rgb(97,102,107);
  --dsw-alias-label-tertiary: rgb(129,133,140);
  --dsw-alias-bg-base: rgb(255,255,255);
  --dsw-alias-bg-layer-1: rgb(255,255,255);
  --dsw-alias-bg-layer-2: rgb(249,250,251);
  /* 画布底色：参考图用的就是这一层浅灰，卡片才是白 —— 这是凸显的根源 */
  --dsw-static-neutral-bluish-75: rgb(241,243,245);
  --dsw-alias-border-l1: rgba(0,0,0,.04);
  --dsw-alias-border-l2: rgba(0,0,0,.10);
  --dsw-alias-state-error-primary: rgb(236,19,19);
  --dsw-alias-state-success-primary: rgb(34,197,94);
  --dsw-alias-state-warn-primary: rgb(245,158,11);
  --dsw-alias-brand-primary: rgb(15,17,21);
}

/* 语义色板：只在本原型内派生，全部基于上面的 alias token */
.sc{
  /* 字体栈：优先宿主变量，回落系统 UI 字体；等宽部分单独给 code token */
  font-family: var(--dsw-font-family-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text",
               "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif);
  --ink: var(--dsw-alias-label-primary);
  --muted: var(--dsw-alias-label-secondary);
  --faint: var(--dsw-alias-label-tertiary);
  /* 画布用浅灰，卡片用纯白：靠明度差把卡片托起来，而不是靠边框 */
  --page: var(--dsw-static-neutral-bluish-75);
  --card: var(--dsw-alias-bg-layer-1);
  --sunk: var(--dsw-static-neutral-bluish-75);
  --line: var(--dsw-alias-border-l2);
  --hair: var(--dsw-alias-border-l1);

  --accent: rgb(37,99,235);          /* 唯一强调色：可交互 / 进度 */
  --danger: var(--dsw-alias-state-error-primary);
  --ok: var(--dsw-alias-state-success-primary);
  --warn: var(--dsw-alias-state-warn-primary);

  /* 状态色：与标签同一套，饼图和图例共用 */
  --sc-ok: var(--ok);
  --sc-warn: var(--warn);
  --sc-danger: var(--danger);
  --sc-accent: var(--accent);
  --sc-faint: var(--faint);
  --hover: color-mix(in srgb, var(--ink) 5%, transparent);
  --press: color-mix(in srgb, var(--ink) 9%, transparent);
  --tint-accent: color-mix(in srgb, var(--accent) 10%, transparent);
  --tint-danger: color-mix(in srgb, var(--danger) 9%, transparent);
  --tint-ok: color-mix(in srgb, var(--ok) 12%, transparent);
  --tint-warn: color-mix(in srgb, var(--warn) 14%, transparent);

  --r-card: 14px;
  --r-ctl: 9px;
  --r-pill: 999px;

  font-size: 13px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
  color: var(--ink);
  background: var(--page);
}
.sc *,.sc *::before,.sc *::after{box-sizing:border-box}
.sc button{font-family:inherit;font-size:inherit}
.sc :focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}

/* ---------------------------------------------------------------- 页头 */
.sc-page{max-width:1180px;margin:0 auto;padding:0 10px 10px;display:flex;flex-direction:column;gap:0}

.sc-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.sc-title{font-size:20px;font-weight:500;line-height:28px;letter-spacing:-.01em;margin:0;color:var(--ink)}
.sc-badge{
  display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:var(--r-pill);
  font-size:11.5px;font-weight:560;color:var(--muted);background:var(--sunk);
  border:1px solid var(--hair);
}


/* 新版本入口：整个胶囊用强调色，和参考的「新版本 ↑v0.94.0」一致 */




/* 日期范围胶囊 */
.sc-pill--range{color:var(--muted);font-variant-numeric:tabular-nums;height:26px}
.sc-range-text{letter-spacing:.01em}

/* 页头布局：标题 | 左组 | 弹性 | 右组 */
.sc-top{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:28px 0 0;margin:0 0 24px 0;flex:0 0 auto}
.sc-toolbar{display:flex;align-items:center;gap:8px;min-width:0}
.sc-toolbar--right{margin-left:auto;gap:10px}

/* 区间分段：选中药丸，未选中透明（参考 lc-ov-headctl） */
div.sc-seg.sc-seg--range{gap:0;background:transparent;padding:0;border:0;box-shadow:none;margin-left:2px}
div.sc-seg.sc-seg--range>button{
  height:26px;padding:0 12px;border-radius:999px;font-size:12px;font-weight:400;
  background:transparent;color:var(--muted);border:0;box-shadow:none;
}
div.sc-seg.sc-seg--range>button[aria-pressed="true"]{
  background:var(--ink);color:var(--card);font-weight:500;
}

/* ---------------------------------------------------- 胶囊控件（页头工具条）
   规格取自 dsh-context：border-radius 999px、1px 细边框、bg-layer-1 底、
   文字 label-secondary；强调值用 label-primary，警示值用 warn。            */
.sc button.sc-pill{
  appearance:none;font-family:inherit;
  height:26px;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;
  padding:3px 12px;border-radius:var(--r-pill);
  border:1px solid rgba(0,0,0,.16);background:var(--card);color:var(--ink);
  box-shadow:0 1px 2px rgba(16,24,40,.05);
  font-size:12px;font-weight:400;line-height:1;white-space:nowrap;cursor:pointer;
  transition:background-color .14s ease,border-color .14s ease,color .14s ease;
}
.sc-pill:hover{background:var(--hover);color:var(--ink)}
.sc-pill:active{background:var(--press)}
.sc-pill:disabled{opacity:.45;cursor:not-allowed}
.sc-pill svg{width:13px;height:13px;display:block;flex:0 0 auto}
.sc-pill kbd{
  font:inherit;font-size:10.5px;font-weight:560;line-height:1;
  padding:2px 5px;border-radius:5px;color:var(--faint);
  background:var(--sunk);border:1px solid var(--hair);
}
.sc-pill--static{cursor:default}
.sc-pill--static:hover{background:var(--card);color:var(--muted)}
/* 强调数值：账号余额这类需要被一眼看到、但不该抢标题的东西 */
.sc-pill-v{color:var(--ink);font-weight:620;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
/* 可展开：右侧带小箭头 */
.sc-pill--menu::after{
  content:"";width:6px;height:6px;margin-left:1px;
  border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;
  transform:rotate(45deg) translateY(-1px);opacity:.65;
}
/* 有新版本：整颗换成警示色，不靠小红点 */
.sc-pill--accent{color:var(--accent);border-color:color-mix(in srgb,var(--accent) 38%,var(--line));background:var(--tint-accent)}
.sc-pill--accent:hover{background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent)}
.sc-pill--warn{color:var(--warn);border-color:color-mix(in srgb,var(--warn) 42%,var(--line));background:var(--tint-warn)}
.sc-pill--warn:hover{background:color-mix(in srgb,var(--warn) 20%,transparent);color:var(--warn)}
.sc-pill--solid{background:var(--ink);border-color:transparent;color:var(--page);font-weight:590}
.sc-pill--solid:hover{background:var(--ink);color:var(--page);filter:brightness(1.12)}
.sc-pill--danger{background:var(--danger);border-color:transparent;color:#fff;font-weight:590}
.sc-pill--danger:hover{background:var(--danger);color:#fff;filter:brightness(1.08)}
.sc-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.sc-spacer{margin-left:auto}
.sc-actions{display:flex;align-items:center;gap:8px}

.sc-btn{
  appearance:none;height:32px;display:inline-flex;align-items:center;gap:6px;
  padding:0 12px;border-radius:var(--r-ctl);
  border:1px solid var(--line);background:var(--card);color:var(--ink);
  font-size:12.5px;font-weight:530;cursor:pointer;white-space:nowrap;
  transition:background-color .14s ease,border-color .14s ease,color .14s ease;
}
.sc-btn:hover{background:var(--hover)}
.sc-btn:active{background:var(--press)}
.sc-btn:disabled{opacity:.42;cursor:not-allowed;background:var(--card)}
.sc-btn svg{width:14px;height:14px;display:block}

.sc-btn--primary{background:var(--ink);border-color:transparent;color:var(--page);font-weight:590}
.sc-btn--primary:hover{background:var(--ink);filter:brightness(1.12)}
.sc-btn--primary:active{filter:brightness(.94)}

.sc-btn--danger{background:var(--danger);border-color:transparent;color:#fff;font-weight:590}
.sc-btn--danger:hover{background:var(--danger);filter:brightness(1.08)}
.sc-btn--danger:active{filter:brightness(.92)}

.sc-btn--ghost{background:transparent;border-color:transparent;color:var(--muted)}
/* 直接删除：不可逆，但默认动作仍是「移到回收站」，所以只描边不着色 */
.sc-btn--danger-ghost{
  background:transparent;border-color:color-mix(in srgb,var(--danger) 34%,var(--line));
  color:var(--danger);font-weight:530;
}
.sc-btn--danger-ghost:hover{background:var(--tint-danger);border-color:color-mix(in srgb,var(--danger) 48%,var(--line))}
.sc-btn--danger-ghost:active{background:color-mix(in srgb,var(--danger) 14%,transparent)}
.sc-btn--ghost:hover{background:var(--hover);color:var(--ink)}

.sc-btn--sm{height:24px;padding:0 9px;font-size:12px;border-radius:7px}

/* ------------------------------------------------------- 指标（可点击筛选） */
/* 指标卡：对齐参考图的三段居中结构 —— 标签 / 大数值 / 副标签，全部居中 */
.sc-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sc-stat{
  appearance:none;font-family:inherit;text-align:center;
  border:1px solid transparent;border-radius:8px;background:var(--card);
  box-shadow:0 1px 3px rgba(16,24,40,.06),0 1px 2px rgba(16,24,40,.04);
  padding:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:1px;min-width:0;cursor:pointer;
  transition:border-color .14s ease,background-color .14s ease;
}
.sc-stat:hover{border-color:var(--line);box-shadow:0 2px 6px rgba(16,24,40,.08)}
.sc-stat[aria-pressed="true"]{border-color:color-mix(in srgb,var(--accent) 62%,var(--line));background:var(--card);box-shadow:0 1px 3px rgba(16,24,40,.06),0 1px 2px rgba(16,24,40,.04)}
.sc-stat-k{
  font-size:11px;font-weight:600;line-height:16px;color:var(--muted);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;
}
.sc-stat-v{
  font-size:20px;font-weight:600;letter-spacing:-.02em;line-height:23px;
  font-variant-numeric:tabular-nums;line-height:1.1;color:var(--ink);
}
.sc-stat-v em{font-style:normal;font-size:14px;font-weight:520;color:var(--muted);letter-spacing:0;margin-left:2px}
.sc-stat-u{font-size:11px;font-weight:400;color:var(--muted);line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}

/* ---------------------------------------------------------------- 卡片 */
.sc-card{border:1px solid var(--hair);border-radius:var(--r-card);background:var(--card);box-shadow:0 1px 3px rgba(16,24,40,.06),0 1px 2px rgba(16,24,40,.04);position:relative}
.sc-card-h{display:flex;align-items:center;gap:7px;padding:7px 12px;border-bottom:1px solid var(--hair);min-width:0;flex:0 0 auto}
.sc-card-t{font-size:13px;font-weight:620;margin:0;white-space:nowrap}
.sc-card-n{font-size:11.5px;color:var(--faint);font-variant-numeric:tabular-nums}
.sc-card-a{margin-left:auto;display:flex;align-items:center;gap:7px}

/* ------------------------------------------------------------ 筛选条 */
.sc-filters{display:flex;align-items:center;gap:8px;padding:7px 13px;border-bottom:1px solid var(--hair);flex-wrap:wrap}
.sc-seg{display:inline-flex;padding:2px;gap:2px;background:var(--dsw-static-neutral-bluish-100);border-radius:8px}
.sc-seg button{
  appearance:none;border:0;background:transparent;color:var(--muted);
  height:24px;padding:0 9px;border-radius:6px;font-size:12px;font-weight:530;cursor:pointer;
  transition:background-color .14s ease,color .14s ease;
}
.sc-seg button:hover{color:var(--ink)}
.sc-seg button[aria-pressed="true"]{background:var(--card);color:var(--ink);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.07)}
.sc-search{
  flex:1 1 160px;min-width:130px;height:28px;padding:0 10px;border-radius:7px;
  border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:12.5px;font-family:inherit;
}
.sc-search::placeholder{color:var(--faint)}
.sc-search:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}

/* -------------------------------------------------------------- 表格 */
.sc-table{width:100%;border-collapse:collapse;table-layout:fixed}
/* 会话表：标题列限宽，其余列给足，避免标题独占过多 */
.sc-card--sessions .sc-table th:nth-child(2){max-width:none}
/* 会话表：表头吸顶，超出 10 条时列表区自身滚动 */
.sc-card--sessions .sc-list-body{max-height:none}
.sc-table th,.sc-table td{padding:3px 10px;text-align:left;vertical-align:middle;border-bottom:1px solid var(--hair)}
.sc-table th{font-size:11px;font-weight:560;color:var(--muted);white-space:nowrap;background:transparent;padding-top:7px;padding-bottom:6px}
.sc-table tbody tr:last-child td{border-bottom:0}
.sc-table tbody tr{transition:background-color .1s ease}
.sc-table tbody tr:hover{background:var(--hover)}
.sc-table tbody tr[data-selected="true"]{background:var(--tint-accent)}
.sc-table td{font-size:12.5px}
.sc-td-check{width:34px;padding-right:0}
.sc-check{width:15px;height:15px;accent-color:var(--accent);cursor:pointer;margin:0;vertical-align:middle}
.sc-check:disabled{cursor:not-allowed;opacity:.35}

.sc-name{display:flex;flex-direction:column;gap:0;min-width:0;line-height:1.35}
.sc-name b{font-weight:540;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3}
.sc-path{font-size:10.5px;color:var(--faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3}
/* 会话 ID 是标识符，用等宽字体 + 数字对齐，比正文更难被误读 */
.sc-path[data-mono="true"]{font-family:var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);font-size:10px;letter-spacing:-.01em}
.sc-num{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--muted)}
.sc-num--ink{color:var(--ink)}

/* 占用条：让「谁占地方」一眼可见 */
.sc-bar{display:flex;align-items:center;gap:6px;justify-content:flex-end;white-space:nowrap}
.sc-bar-track{display:block;width:38px;height:4px;border-radius:2px;background:var(--sunk);overflow:hidden;flex:0 0 auto}
.sc-bar-fill{display:block;height:100%;border-radius:2px;background:var(--accent)}


/* 行内操作：悬停时浮在行尾，不占列宽、不撑高行 */
.sc-table tbody tr{position:relative}
.sc-table td.sc-td-ops{text-align:center;padding-left:0;padding-right:0}
/* 行内操作常驻显示，不依赖悬停 */
.sc-row-ops{
  display:inline-flex;gap:6px;align-items:center;justify-content:center;
}
.sc-row-ops .sc-btn{height:22px;padding:0;font-size:11px;width:58px;justify-content:center;white-space:nowrap}

/* ---------------------------------------------------------------- 标签 */
.sc-tag{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 7px;border-radius:var(--r-pill);font-size:11px;font-weight:540;white-space:nowrap}
.sc-tag[data-tone="ok"]{color:var(--ok);background:var(--tint-ok)}
.sc-tag[data-tone="warn"]{color:var(--warn);background:var(--tint-warn)}
.sc-tag[data-tone="danger"]{color:var(--danger);background:var(--tint-danger)}
.sc-tag[data-tone="muted"]{color:var(--muted);background:var(--sunk)}
.sc-tag[data-tone="accent"]{color:var(--accent);background:var(--tint-accent)}
.sc-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}

/* ------------------------------------------------------------ 空状态 */
.sc-empty{padding:24px 15px;text-align:center;color:var(--faint);font-size:12.5px}

/* -------------------------------------------------------------- 提示条 */
.sc-banner{
  display:flex;align-items:flex-start;gap:9px;padding:10px 13px;border-radius:10px;
  font-size:12.5px;border:1px solid var(--line);background:var(--card);
}
.sc-banner[data-tone="ok"]{border-color:color-mix(in srgb,var(--ok) 38%,var(--line));background:var(--tint-ok)}
.sc-banner[data-tone="error"]{border-color:color-mix(in srgb,var(--danger) 38%,var(--line));background:var(--tint-danger)}
.sc-banner[data-tone="warn"]{border-color:color-mix(in srgb,var(--warn) 40%,var(--line));background:var(--tint-warn)}
.sc-banner b{font-weight:600}
.sc-banner-x{margin-left:auto;background:none;border:0;color:inherit;opacity:.55;cursor:pointer;font-size:15px;line-height:1;padding:0 2px}
.sc-banner-x:hover{opacity:1}

/* -------------------------------------------------------- 右侧分布面板 */
.sc-split{display:grid;grid-template-columns:minmax(0,1fr) 268px;gap:12px;align-items:stretch}
/* 会话表独占整行时用单列 */
.sc-split--full{grid-template-columns:minmax(0,1fr)}
@media (max-width:1100px){.sc-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:760px){.sc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:940px){.sc-split{grid-template-columns:minmax(0,1fr)}}

/* 空间分析面板始终可见 */
.sc-split[data-session-hidden="true"]{grid-template-columns:minmax(0,1fr)}
.sc-split--even{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
/* 等高两栏：卡片撑满行高，列表区自己滚动，分页条固定在底部 */
.sc-split--even>.sc-card{display:flex;flex-direction:column;min-height:0}
.sc-list-body{flex:1 1 auto;min-height:0;overflow:auto;border-bottom-left-radius:var(--r-card);border-bottom-right-radius:var(--r-card)}

.sc-dist{padding:8px 15px 10px;display:flex;flex-direction:column;gap:6px}
.sc-dist-row{display:flex;align-items:center;gap:8px;min-width:0;font-size:12px}
.sc-dist-row span:first-child{flex:0 0 74px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
.sc-dist-track{display:block;flex:1 1 auto;height:5px;border-radius:3px;background:var(--sunk);overflow:hidden}
.sc-dist-fill{display:block;height:100%;border-radius:3px}
.sc-dist-val{flex:0 0 62px;text-align:right;font-variant-numeric:tabular-nums;color:var(--ink);font-size:12px;font-weight:500}

/* 环形图（纯 CSS，conic-gradient） */
.sc-donut{
  width:80px;height:80px;border-radius:50%;margin:2px auto 0;
  background:conic-gradient(
    var(--accent) 0 88%,
    var(--ok) 88% 95.6%,
    var(--warn) 95.6% 100%);
  display:grid;place-items:center;position:relative;
}
.sc-donut::after{
  content:"";position:absolute;inset:13px;border-radius:50%;background:var(--card);
}
.sc-donut-in{position:relative;text-align:center;z-index:1;line-height:1.2}
.sc-donut-v{font-size:16px;font-weight:660;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.sc-donut-k{font-size:10px;color:var(--faint)}

/* ---------------------------------------------------------- 批量操作条 */



/* ------------------------------------------------- 会话状态饼图
   五种状态各自一个颜色，色板与状态标签一致，图例兼作筛选入口。  */
.sc-pie{
  width:72px;height:72px;border-radius:50%;margin:4px auto 0;
  position:relative;display:grid;place-items:center;
  background:conic-gradient(
    var(--sc-ok,#22c55e) 0 63%,          /* 可删除 17 */
    var(--sc-warn,#f59e0b) 63% 70.4%,     /* 已归档 2 */
    var(--sc-danger,#ec1313) 70.4% 77.8%,   /* 有任务 2 */
    var(--sc-accent,#2563eb) 77.8% 92.6%,   /* 空闲驻留 4 */
    var(--sc-faint,#81858c) 92.6% 100%);    /* 无日志 2 */
}
.sc-pie::after{content:"";position:absolute;inset:12px;border-radius:50%;background:var(--card)}
.sc-pie-in{position:relative;z-index:1;text-align:center;line-height:1.05;max-width:56px}
.sc-pie-v{font-size:14px;font-weight:660;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.sc-pie-k{font-size:9px;color:var(--faint)}

/* 图例：每行 = 色块 + 名称 + 数量 + 百分比 */
.sc-legend{display:flex;flex-direction:column;gap:0;margin-top:3px}
.sc-legend-row{
  display:flex;align-items:center;gap:6px;padding:0 5px;height:16px;border-radius:5px;
  font-size:11.5px;line-height:16px;min-width:0;width:100%;appearance:none;border:0;background:transparent;
  font-family:inherit;color:inherit;cursor:pointer;text-align:left;
  transition:background-color .12s ease;
}
.sc-legend-row:hover{background:var(--hover)}
.sc-legend-row[aria-pressed="true"]{background:var(--tint-accent)}
.sc-swatch{width:7px;height:7px;border-radius:2px;flex:0 0 auto}
.sc-legend-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:11.5px}
.sc-legend-row[aria-pressed="true"] .sc-legend-name{color:var(--ink);font-weight:560}
.sc-legend-n{font-variant-numeric:tabular-nums;font-weight:560;flex:0 0 auto;font-size:11px;min-width:18px;text-align:right}
.sc-legend-p{font-variant-numeric:tabular-nums;color:var(--faint);flex:0 0 36px;text-align:right;font-size:11.5px}

/* -------------------------------------------------- 直接删除确认（强确认）
   跳过回收站不可恢复，所以要求手工输入确认词，而不是点一下按钮。        */
.sc-veil{
  position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:16px;
  background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.42));
}
.sc-veil[hidden]{display:none}
.sc-confirm{
  width:min(430px,100%);background:var(--card);border:1px solid var(--line);
  border-radius:16px;box-shadow:0 22px 52px rgba(0,0,0,.28);
  display:flex;flex-direction:column;overflow:hidden;
}
.sc-confirm-h{
  display:flex;align-items:flex-start;gap:11px;padding:18px 20px 12px;
}
.sc-confirm-ico{
  flex:0 0 auto;width:32px;height:32px;border-radius:9px;display:grid;place-items:center;
  background:var(--tint-danger);color:var(--danger);
}
.sc-confirm-ico svg{width:17px;height:17px;display:block}
.sc-confirm-tt{display:flex;flex-direction:column;gap:3px;min-width:0}
.sc-confirm-t{font-size:14.5px;font-weight:640;margin:0;line-height:1.3}
.sc-confirm-sub{font-size:12px;color:var(--muted);line-height:1.5;margin:0}
.sc-confirm-b{padding:0 20px 16px;display:flex;flex-direction:column;gap:12px}
.sc-warnbox{
  display:flex;gap:8px;padding:10px 12px;border-radius:9px;font-size:12px;line-height:1.55;
  background:var(--tint-danger);border:1px solid color-mix(in srgb,var(--danger) 30%,transparent);
  color:var(--ink);
}
.sc-warnbox b{color:var(--danger);font-weight:620}
.sc-confirm-list{
  display:flex;flex-direction:column;gap:0;border:1px solid var(--hair);border-radius:10px;overflow:hidden;
}
.sc-confirm-item{
  display:flex;align-items:center;gap:8px;padding:8px 11px;font-size:12px;
  border-bottom:1px solid var(--hair);min-width:0;
}
.sc-confirm-item:last-child{border-bottom:0}
.sc-confirm-item b{font-weight:540;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto}
.sc-confirm-item em{font-style:normal;color:var(--faint);font-variant-numeric:tabular-nums;flex:0 0 auto}
.sc-confirm-f button:focus-visible{outline:none}
.sc-confirm-f{
  display:flex;justify-content:flex-end;gap:8px;padding:13px 20px;
  border-top:1px solid var(--hair);background:var(--dsw-static-neutral-bluish-75);
}


/* ----------------------------------------------- 说明图标（悬停显示）
   规格取自参考样例 .lc-stat-q：11px 圆形、1px 细边框、cursor:help。
   说明文字不再占版面，只在需要时出现。                                  */
.sc-q{
  display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;
  width:13px;height:13px;border-radius:50%;
  border:1px solid var(--line);background:var(--card);color:var(--muted);
  font-size:9px;font-weight:700;line-height:1;font-style:normal;
  cursor:help;user-select:none;margin-left:4px;
  transition:color .16s ease,border-color .16s ease,background-color .16s ease;
}
.sc-q:hover,.sc-q:focus-visible{color:var(--ink);border-color:var(--ink);background:var(--hover);outline:none}
.sc-qwrap{position:relative;display:inline-flex;align-items:center}
.sc-tip{
  position:absolute;top:calc(100% + 7px);left:50%;transform:translateX(-50%) translateY(-3px);
  z-index:40;width:max-content;max-width:264px;
  padding:7px 10px;border-radius:8px;
  background:var(--ink);color:var(--page);
  font-size:11.5px;line-height:1.5;font-weight:450;text-align:left;white-space:normal;
  box-shadow:0 8px 22px rgba(0,0,0,.22);
  opacity:0;visibility:hidden;pointer-events:none;
  transition:opacity .14s ease,transform .14s ease,visibility .14s;
}
.sc-tip::before{
  content:"";position:absolute;bottom:100%;left:50%;transform:translateX(-50%);
  border:5px solid transparent;border-bottom-color:var(--ink);
}
.sc-qwrap:hover .sc-tip,
.sc-qwrap:focus-within .sc-tip{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0)}
/* 靠右的图标：气泡左对齐，避免溢出卡片 */
.sc-tip--right{left:auto;right:-4px;transform:translateX(0) translateY(-3px)}
.sc-qwrap:hover .sc-tip--right,.sc-qwrap:focus-within .sc-tip--right{transform:translateX(0) translateY(0)}
.sc-tip--right::before{left:auto;right:4px;transform:none}

/* 卡片标题行允许放图标，内容不再换行挤 */
.sc-card-h{gap:7px}


/* 指标卡两种角色：
   ① 纯筛选（会话总数 / 可删除）—— 点击过滤列表
   ② 功能入口（日志占用 / 现在可回收 / 回收站 / 投影缓存）—— 点击展开对应面板
   入口卡用右上角箭头区分，不靠颜色（颜色留给选中态）。      */
.sc-stat[data-role="entry"]{position:relative}
.sc-stat[data-role="entry"]::after{
  content:"";position:absolute;top:11px;right:12px;width:5px;height:5px;
  border-right:1.4px solid var(--faint);border-top:1.4px solid var(--faint);
  transform:rotate(45deg);transition:border-color .14s ease,transform .14s ease;
}
.sc-stat[data-role="entry"]:hover::after{border-color:var(--muted);transform:rotate(45deg) translate(1px,-1px)}
.sc-stat[aria-pressed="true"]::after{border-color:var(--accent)}
.sc-stat[data-role="entry"] .sc-stat-k{padding-right:11px}

/* 面板：默认收起 */
.sc-panel[hidden]{display:none}
/* 面板改为弹窗：遮罩 + 居中大卡片 */
.sc-panel{
  position:fixed;inset:0;z-index:65;display:grid;place-items:center;padding:28px;
  background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.34));
  backdrop-filter:blur(1.5px);
}
.sc-panel>.sc-card{
  width:min(780px,100%);max-height:min(76vh,680px);
  border-radius:16px;box-shadow:0 24px 56px rgba(0,0,0,.26);
  display:flex;flex-direction:column;
}
.sc-panel-head{
  display:flex;align-items:center;gap:9px;padding:12px 15px;
  border-bottom:1px solid var(--hair);min-width:0;
}
.sc-panel-t{font-size:13px;font-weight:620;margin:0;white-space:nowrap}
.sc-panel-x{
  margin-left:auto;appearance:none;border:0;background:transparent;color:var(--muted);
  width:24px;height:24px;border-radius:6px;cursor:pointer;display:grid;place-items:center;font-size:15px;
}
.sc-panel-x:hover{background:var(--hover);color:var(--ink)}




/* ------------------------------ 图 + 图例 左右分布（两卡统一）
   左：圆形图  右：说明行。窄屏回退为上下。                       */
.sc-figure{
  display:flex;align-items:center;gap:12px;
  padding:8px 12px 9px;min-width:0;overflow:hidden;
}
.sc-figure>.sc-pie{flex:0 0 auto;margin:0}
.sc-figure>.sc-legend{flex:1 1 auto;min-width:0;margin-top:0}

/* 空间分析：环图在左，图例在右 */
.sc-dist--row{
  display:grid;grid-template-columns:auto minmax(0,1fr);
  align-items:center;gap:14px;padding:10px 15px 12px;
}
.sc-dist--row>.sc-donut{grid-row:1 / span 4;margin:0}
.sc-dist--row>.sc-dist-row{grid-column:2}

@media (max-width:760px){
  .sc-figure,.sc-dist--row{flex-direction:column;display:flex;gap:10px}
  .sc-dist--row>.sc-donut{grid-row:auto}
}
/* ---------------------------------------------- 两个饼图并排（指标卡之后）
   左：状态分布（数量）  右：空间分析（容量）
   高度由内容决定，两列顶部对齐。                                    */
.sc-charts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:stretch}
.sc-charts-col{display:flex;flex-direction:column;gap:12px;min-width:0}

/* 右列单卡时撑满列高，避免两列底部错位 */
.sc-charts-col>.sc-card{display:flex;flex-direction:column;height:100%}
.sc-charts-col>.sc-card:only-child .sc-legend{margin-top:auto;padding-top:10px}
/* 拉伸后内容垂直居中，避免底部留空白 */


@media (max-width:940px){.sc-charts{grid-template-columns:minmax(0,1fr)}}

/* -------------------------------------------------------------- 分页条 */
.sc-pager{
  display:flex;align-items:center;gap:8px;padding:6px 13px;
  border-top:1px solid var(--hair);background:var(--card);flex:0 0 auto;
}
.sc-pager-info{font-size:11.5px;color:var(--faint);font-variant-numeric:tabular-nums;white-space:nowrap}
.sc-pager-a{margin-left:auto;display:flex;align-items:center;gap:4px}
.sc-pg{
  appearance:none;font-family:inherit;min-width:26px;height:26px;padding:0 7px;
  border-radius:7px;border:1px solid var(--line);background:var(--card);color:var(--muted);
  font-size:12px;font-variant-numeric:tabular-nums;cursor:pointer;display:inline-flex;
  align-items:center;justify-content:center;
  transition:background-color .14s ease,color .14s ease,border-color .14s ease;
}
.sc-pg:hover:not(:disabled):not([aria-current]){background:var(--hover);color:var(--ink)}
.sc-pg[aria-current="page"]{background:var(--ink);border-color:transparent;color:var(--page);font-weight:600}
.sc-pg:disabled{opacity:.38;cursor:not-allowed}
.sc-pg svg{width:12px;height:12px;display:block}
.sc-pg-gap{color:var(--faint);font-size:12px;padding:0 1px;user-select:none}

/* -------------------------------------------------------------- 回收站 */
.sc-trash-head{
  display:flex;align-items:center;gap:11px;
  padding:7px 15px 6px;border-bottom:1px solid var(--hair);
  font-size:11px;font-weight:560;color:var(--muted);min-width:0;
  position:sticky;top:0;background:var(--card);z-index:1;
}
.sc-trash-head .sc-th-main{flex:1 1 auto;min-width:0}
.sc-trash-head .sc-th-days{flex:0 0 auto;white-space:nowrap;margin-left:auto;margin-right:11px}
.sc-trash-head .sc-th-actions{flex:0 0 170px;text-align:right}
.sc-trash-row{display:flex;align-items:center;gap:11px;padding:4.5px 15px;border-bottom:1px solid var(--hair);min-width:0}
.sc-trash-row:last-child{border-bottom:0}
.sc-trash-row:hover{background:var(--hover)}
.sc-trash-main{display:flex;flex-direction:column;gap:0;min-width:0;flex:1 1 auto;line-height:1.35}
.sc-trash-t{font-size:12.5px;font-weight:540;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:0}
.sc-trash-s{font-size:10.5px;color:var(--faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3}
.sc-trash-a{display:flex;gap:7px;flex:0 0 170px;align-items:center;justify-content:flex-end}
.sc-days{font-size:11px;color:var(--faint);font-variant-numeric:tabular-nums;white-space:nowrap;flex:0 0 auto;margin-left:auto;margin-right:11px;text-align:right}
.sc-days[data-ready="true"]{color:var(--danger)}


/* ------------------------------------------------------------ 弹窗（设置 / 明细）
   参考宿主 Settings 对话框：14px 圆角、细边框、半透明遮罩。                  */
.sc-mask{
  position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:24px;
  background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.34));
  backdrop-filter:blur(1.5px);
}
.sc-mask[hidden]{display:none}
.sc-modal{
  width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;
  background:var(--card);border:1px solid var(--line);border-radius:16px;
  box-shadow:0 20px 48px rgba(0,0,0,.22);
  display:flex;flex-direction:column;
}
.sc-modal-h{
  display:flex;align-items:center;gap:9px;padding:15px 18px 12px;
  border-bottom:1px solid var(--hair);position:sticky;top:0;background:var(--card);z-index:1;
}
.sc-modal-t{font-size:14px;font-weight:640;margin:0}
.sc-modal-x{
  margin-left:auto;appearance:none;border:0;background:transparent;color:var(--muted);
  width:26px;height:26px;border-radius:7px;cursor:pointer;display:grid;place-items:center;font-size:17px;line-height:1;
}
.sc-modal-x:hover{background:var(--hover);color:var(--ink)}
.sc-modal-b{padding:12px 18px;display:flex;flex-direction:column;gap:11px}
.sc-modal-f{
  display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;
  border-top:1px solid var(--hair);position:sticky;bottom:0;background:var(--card);
}

/* 表单行 */
.sc-field{display:flex;align-items:flex-start;gap:12px;min-width:0}
.sc-field-l{flex:0 0 128px;font-size:12.5px;color:var(--ink);font-weight:520;padding-top:5px}
.sc-field-l small{display:block;font-size:11px;color:var(--faint);font-weight:400;margin-top:1px;line-height:1.4}
.sc-field-c{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:5px}
.sc-input{
  height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--line);
  background:var(--card);color:var(--ink);font-size:12.5px;font-family:inherit;width:100%;
}
.sc-input:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}
.sc-help{font-size:11px;color:var(--faint);line-height:1.45}

/* 开关 */
.sc-switch{
  appearance:none;width:38px;height:22px;border-radius:999px;border:1px solid var(--line);
  background:var(--sunk);position:relative;cursor:pointer;flex:0 0 auto;
  transition:background-color .16s ease,border-color .16s ease;
}
.sc-switch::after{
  content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;
  background:var(--page);box-shadow:0 1px 2px rgba(0,0,0,.22);
  transition:transform .16s ease;
}
.sc-switch[aria-checked="true"]{background:var(--accent);border-color:var(--accent)}
.sc-switch[aria-checked="true"]::after{transform:translateX(16px)}

/* 明细表 */
.sc-kv{display:flex;flex-direction:column;gap:0}
.sc-kv-row{
  display:flex;align-items:center;gap:10px;padding:9px 0;
  border-bottom:1px solid var(--hair);font-size:12.5px;
}
.sc-kv-row:last-child{border-bottom:0}
.sc-kv-k{color:var(--muted);flex:0 0 88px;white-space:nowrap}
.sc-kv-track{flex:1 1 auto;min-width:0;height:6px;border-radius:3px;background:var(--sunk);overflow:hidden}
.sc-kv-fill{display:block;height:100%;border-radius:3px}
.sc-kv-v{flex:0 0 108px;text-align:right;font-variant-numeric:tabular-nums;font-weight:540;white-space:nowrap}
.sc-kv-row--total{border-top:1px solid var(--line);margin-top:2px;padding-top:10px}
.sc-kv-row--total .sc-kv-k{color:var(--ink);font-weight:560}

/* 原型说明条（真实插件里不会有） */
.sc-spec{
  margin-top:6px;border:1px dashed var(--line);border-radius:12px;
  padding:12px 15px;background:var(--sunk);font-size:12px;color:var(--muted);line-height:1.6;
}
.sc-spec b{color:var(--ink);font-weight:600}
.sc-spec code{font-family:var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);font-size:11px;background:var(--card);padding:1px 4px;border-radius:4px}



/* ---------- 饼图（原型规格：conic-gradient + 内圈遮罩） ---------- */
.sc-pie{
  border-radius:50%;position:relative;display:grid;place-items:center;
  flex:0 0 auto;
}
.sc-pie::after{
  content:"";position:absolute;inset:11px;border-radius:50%;background:var(--card);
}
.sc-pie-in{position:relative;z-index:1;text-align:center;line-height:1.15}
.sc-pie-v{font-size:15px;font-weight:660;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.sc-pie-k{font-size:9px;color:var(--faint)}

/* ---------- 图例（原型规格：色块 + 名称 + 数值 + 百分比） ---------- */
.sc-legend{display:flex;flex-direction:column;gap:0;flex:1 1 auto;min-width:0;justify-content:center}
.sc-legend-row{
  display:flex;align-items:center;gap:6px;padding:0 5px;height:15px;border-radius:4px;
  font-size:11.5px;line-height:15px;min-width:0;width:100%;appearance:none;border:0;
  background:transparent;font-family:inherit;color:inherit;text-align:left;
  transition:background-color .12s ease;
}
.sc-legend-row:disabled{cursor:default}
.sc-legend-row:not(:disabled){cursor:pointer}
.sc-legend-row:not(:disabled):hover{background:var(--hover,rgba(0,0,0,.04))}
.sc-legend-row[aria-pressed="true"]{background:var(--tint-accent,rgba(37,99,235,.10))}
.sc-swatch{width:7px;height:7px;border-radius:2px;flex:0 0 auto}
.sc-legend-name{
  flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  color:var(--muted);font-size:11.5px;
}
.sc-legend-row[aria-pressed="true"] .sc-legend-name{color:var(--ink);font-weight:560}
.sc-legend-n{font-variant-numeric:tabular-nums;font-weight:560;flex:0 0 auto;font-size:11px;min-width:18px;text-align:right}
.sc-legend-p{font-variant-numeric:tabular-nums;color:var(--faint);flex:0 0 32px;text-align:right;font-size:10.5px}


/* ---------- 三栏布局：6 指标 | 2 图表 | 热力图 ---------- */
.sc-grid3{
  margin-bottom:12px;display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);
  gap:10px;align-items:stretch;
}
@media (max-width:1080px){
  .sc-grid3{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .sc-grid3>.sc-card--heat{grid-column:1 / -1}
}
@media (max-width:820px){
  .sc-grid3{grid-template-columns:minmax(0,1fr)}
}

/* 六张指标卡：2 列 3 行 */
.sc-metrics{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
  grid-template-rows:repeat(3,minmax(0,1fr));
  gap:8px;min-width:0;
}

/* 中间两图上下排 */
.sc-charts{display:flex;flex-direction:column;gap:10px;min-width:0}
.sc-charts>.sc-card{flex:1 1 0;display:flex;flex-direction:column;min-height:0}
.sc-charts>.sc-card>.sc-figure{flex:1 1 auto}

/* ---------- 热力图 ---------- */
.sc-card--heat{display:flex;flex-direction:column;min-width:0}
.sc-heat-body{
  padding:8px 12px 10px;display:flex;flex-direction:column;gap:6px;
  flex:1 1 auto;justify-content:center;align-items:stretch;min-height:0;
}
.sc-heat-months{
  display:grid;grid-auto-flow:column;grid-auto-columns:minmax(6px,1fr);gap:3px;width:100%;
  font-size:9.5px;color:var(--faint);line-height:1;
}
.sc-heat-months>span{text-align:left;white-space:nowrap;overflow:visible;min-width:0}
.sc-heat-grid{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(6px,1fr);gap:3px;width:100%}
.sc-heat-col{display:flex;flex-direction:column;gap:3px;min-width:0;width:100%}
.sc-heat-cell{
  display:block;width:100%;aspect-ratio:1;border-radius:2px;
  background:var(--sunk,#eceff2);
}
.sc-heat-cell[data-level="0"]{background:var(--sunk,#eceff2)}
.sc-heat-cell[data-level="1"]{background:color-mix(in srgb,var(--sc-accent) 28%,var(--sunk,#eceff2))}
.sc-heat-cell[data-level="2"]{background:color-mix(in srgb,var(--sc-accent) 58%,var(--sunk,#eceff2))}
.sc-heat-cell[data-level="3"]{background:var(--sc-accent)}
.sc-heat-cell[role="button"]{cursor:pointer}
.sc-heat-cell[role="button"]:hover{outline:2px solid color-mix(in srgb,var(--sc-accent) 55%,transparent);outline-offset:1px}
.sc-heat-legend{
  display:flex;align-items:center;gap:3px;justify-content:flex-end;
  font-size:10px;color:var(--faint);
}
.sc-heat-legend>.sc-heat-cell{width:11px;height:11px;aspect-ratio:auto;flex:0 0 11px;border-radius:2px}
.sc-heat-legend>b{margin-left:4px;color:var(--muted);font-weight:600}


/* ---------------- 日期选择面板（规格取自 lc-dp-panel） ---------------- */
.sc-dp{
  width:214px;padding:8px;border-radius:6px;
  background:var(--card);border:1px solid var(--line);
  box-shadow:0 8px 24px rgba(16,24,40,.14),0 2px 6px rgba(16,24,40,.08);
  font-size:12px;
}
.sc-dp-nav{
  display:flex;align-items:center;justify-content:space-between;
  height:22px;margin-bottom:6px;
}
.sc-dp-title{font-size:12px;font-weight:600;color:var(--ink)}
.sc-dp-arrow{
  appearance:none;border:0;background:transparent;cursor:pointer;
  width:22px;height:22px;border-radius:5px;color:var(--faint);
  font-size:14px;line-height:1;display:grid;place-items:center;
  font-family:inherit;
}
.sc-dp-arrow:hover{background:var(--hover);color:var(--ink)}
.sc-dp-wds{
  display:grid;grid-template-columns:repeat(7,1fr);gap:0;
  margin-bottom:2px;
}
.sc-dp-wds>span{
  text-align:center;font-size:11px;color:var(--faint);line-height:20px;
}
.sc-dp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:0}
.sc-dp-cell{
  display:grid;place-items:center;
  width:28px;height:26px;font-size:11px;font-variant-numeric:tabular-nums;
  color:var(--ink);cursor:pointer;user-select:none;
  border-radius:5px;
}
.sc-dp-cell[data-empty="true"]{cursor:default}
.sc-dp-cell[data-in="true"]{
  background:color-mix(in srgb,var(--ink) 16%,transparent);border-radius:0;
}
.sc-dp-cell[data-edge="true"]{
  background:var(--ink);color:var(--card);border-radius:5px;font-weight:600;
}
.sc-dp-cell:not([data-empty]):hover{background:var(--hover)}
.sc-dp-cell[data-edge="true"]:hover{background:var(--ink)}
.sc-dp-foot{
  height:25px;display:flex;align-items:center;
  margin-top:6px;padding-top:6px;border-top:1px solid var(--hair);
  font-size:11.5px;color:var(--muted);
}

/* 日期面板的定位容器 */
.sc-range-wrap{position:relative}
.sc-range-pop{
  position:absolute;top:calc(100% + 6px);right:0;z-index:30;
}


/* 时间范围筛选标签 */
.sc-range-chip{
  display:inline-flex;align-items:center;gap:4px;
  height:24px;padding:0 6px 0 10px;border-radius:999px;
  background:var(--tint-accent,rgba(37,99,235,.10));
  color:var(--sc-accent);font-size:11.5px;white-space:nowrap;
}
.sc-range-chip>button{
  appearance:none;border:0;background:transparent;cursor:pointer;
  width:16px;height:16px;border-radius:50%;color:inherit;font-size:13px;line-height:1;
  display:grid;place-items:center;font-family:inherit;
}
.sc-range-chip>button:hover{background:rgba(0,0,0,.08)}


/* ---------------- 设置弹窗 · 关于区块 ---------------- */
.sc-about{
  margin-top:2px;padding-top:10px;border-top:1px solid var(--hair);
}
.sc-about-h{
  font-size:11px;font-weight:600;color:var(--muted);
  letter-spacing:.02em;margin-bottom:6px;
}
.sc-about-list{margin:0;padding:0;display:flex;flex-direction:column;gap:0}
.sc-about-row{
  display:flex;align-items:center;gap:12px;
  padding:2px 0;font-size:12px;line-height:17px;
}
.sc-about-row>dt{
  flex:0 0 92px;color:var(--faint);margin:0;
}
.sc-about-row>dd{
  flex:1 1 auto;margin:0;color:var(--ink);min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.sc-about-row code{
  font-family:var(--dsw-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size:11.5px;padding:1px 5px;border-radius:4px;
  background:var(--sunk);color:var(--ink);
}
.sc-about-row a{color:var(--sc-accent);text-decoration:none}
.sc-about-row a:hover{text-decoration:underline}


/* 兼容性说明段落 */
.sc-about-note{
  margin-top:6px;display:flex;flex-direction:column;gap:4px;
}
.sc-about-note>p{
  margin:0;font-size:10.5px;line-height:1.55;color:var(--faint);
}
.sc-about-note>p::before{
  content:'';display:inline-block;width:3px;height:3px;border-radius:50%;
  background:var(--faint);vertical-align:middle;margin-right:6px;
}


/* 批量操作的按钮角标：显示本次会作用多少条 */
.sc-row-ops .sc-btn-n{
  margin-left:3px;padding:0 3px;border-radius:4px;
  font-size:9.5px;line-height:1.5;font-weight:600;
  background:rgba(255,255,255,.28);
}
.sc-row-ops .sc-btn--ghost .sc-btn-n{background:var(--sunk);color:var(--muted)}


`

    function StyleTag() {
      useLayoutEffect(() => {
        if (typeof document === 'undefined' || !document.head) return
        let element = document.getElementById(STYLE_ID)
        if (!element) {
          element = document.createElement('style')
          element.id = STYLE_ID
          document.head.appendChild(element)
        }
        if (element.textContent !== CSS) element.textContent = CSS
      }, [])
      return null
    }


    function GearIcon() {
      return h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('circle', { cx: 12, cy: 12, r: 3 }),
      h('path', { d: 'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z' }))
    }

    function ArrowUpIcon() {
      return h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
        style: { width: 12, height: 12 },
      },
      h('path', { d: 'M12 19V5' }),
      h('path', { d: 'M6 11l6-6 6 6' }))
    }


    /* ------------------------------------------------------------ 工具 */

    function pct(part, total) {
      if (!total || total <= 0) return 0
      return Math.round((part / total) * 1000) / 10
    }

    /** 状态定义：颜色与标签一一对应，饼图与图例共用。 */
    const STATUS_DEFS = [
      { key: 'deletable', label: () => t('status.ready'), color: 'var(--sc-ok)' },
      { key: 'archived', label: () => t('status.archived'), color: 'var(--sc-warn)' },
      { key: 'busy', label: () => t('status.busy'), color: 'var(--sc-danger)' },
      { key: 'resident', label: () => t('status.resident'), color: 'var(--sc-accent)' },
      { key: 'nolog', label: () => t('status.nolog'), color: 'var(--sc-faint)' },
    ]

    /**
     * 把一个会话归到唯一状态。
     * @param {any} s - 会话记录。
     * @returns {string} 状态 key。
     */
    function statusKeyOf(s) {
      if (s.blocked === 'busy') return 'busy'
      if (s.blocked === 'no-log') return 'nolog'
      if (s.archived) return 'archived'
      if (s.live) return 'resident'
      return 'deletable'
    }

    /* -------------------------------------------------------- 饼图 */

    function Pie(props) {
      const { slices, centerValue, centerLabel, size } = props
      const px = size || 80
      let acc = 0
      const stops = slices.map((sl) => {
        const from = acc
        acc += sl.percent
        return `${sl.color} ${from}% ${acc}%`
      })
      return h('div', {
        className: 'sc-pie',
        style: {
          width: px, height: px,
          background: stops.length ? `conic-gradient(${stops.join(',')})` : 'var(--sunk)',
        },
      },
      h('div', { className: 'sc-pie-in' },
        h('div', { className: 'sc-pie-v' }, centerValue),
        centerLabel ? h('div', { className: 'sc-pie-k' }, centerLabel) : null))
    }

    function Legend(props) {
      const { rows, activeKey, onSelect, interactive } = props
      return h('div', { className: 'sc-legend' },
        rows.map((row) => h('button', {
          key: row.key,
          type: 'button',
          className: 'sc-legend-row',
          'aria-pressed': interactive ? (activeKey === row.key ? 'true' : 'false') : 'false',
          disabled: !interactive,
          onClick: interactive ? () => onSelect(activeKey === row.key ? null : row.key) : undefined,
        },
        h('span', { className: 'sc-swatch', style: { background: row.color } }),
        h('span', { className: 'sc-legend-name' }, row.label),
        h('span', { className: 'sc-legend-n' }, row.value),
        h('span', { className: 'sc-legend-p' }, `${row.percent}%`))))
    }


    /* ------------------------------------------------------ 热力图 */

    /**
     * 按周分列的活动热力图（类似 GitHub 贡献图）。
     *
     * 数据来自 Host 的 activity.days（按本地日期聚合）。
     * 分档：0 / 1 / 2 / 3+ 会话，四档颜色由浅到深。
     */
    function Heatmap(props) {
      const { days, trashDays, sessions, mode, onModeChange, onPickDate } = props

      /**
       * 三种模式的数据源：
       *   date     —— 每天「有活动」的会话数（日志 mtime 聚合），下方表格按该日筛选
       *   sessions —— 每个会话一条，横向展示该会话的活跃日分布（当前简化为按日总量）
       *   trash    —— 每天「删除进回收站」的会话数
       */
      const source = mode === 'trash' ? (trashDays || []) : (days || [])
      const list = source.slice(-112)

      const weeks = useMemo(() => {
        if (list.length === 0) return []
        const out = []
        let current = []
        const first = new Date(list[0].date)
        const lead = (first.getDay() + 6) % 7
        for (let i = 0; i < lead; i += 1) current.push(null)
        for (const day of list) {
          current.push(day)
          if (current.length === 7) { out.push(current); current = [] }
        }
        if (current.length > 0) {
          while (current.length < 7) current.push(null)
          out.push(current)
        }
        return out
      }, [list])

      const max = Math.max(1, ...list.map((d) => d.sessions))
      const levelOf = (n) => (!n ? 0 : n >= 3 ? 3 : n === 2 ? 2 : 1)

      const monthLabels = weeks.map((week, i) => {
        const firstDay = week.find(Boolean)
        if (!firstDay) return null
        const month = Number(firstDay.date.slice(5, 7))
        if (i === 0) return t(`month.${month}`)
        const prev = weeks[i - 1]?.find(Boolean)
        const prevMonth = prev ? Number(prev.date.slice(5, 7)) : month
        return month !== prevMonth ? t(`month.${month}`) : null
      })

      const activeDays = list.filter((d) => d.sessions > 0).length
      const totalHits = list.reduce((a, d) => a + d.sessions, 0)

      // 指标标题随模式变化
      const metricLabel = {
        date: t('activity.activeDays', { n: activeDays }),
        sessions: t('activity.totalHits', { n: totalHits }),
        trash: t('activity.trashHits', { n: totalHits }),
      }[mode]

      const tipFor = (day) => {
        if (mode === 'trash') return t('activity.tipTrash', { date: day.date, n: day.sessions })
        return t('activity.tip', { date: day.date, n: day.sessions })
      }

      return h('section', { className: 'sc-card sc-card--heat' },
        h('div', { className: 'sc-card-h' },
          h('h2', { className: 'sc-card-t' }, t('section.activity')),
          h('span', { className: 'sc-card-n' }, metricLabel),
          h('div', { className: 'sc-seg', style: { marginLeft: 'auto' }, role: 'group' },
            [['date', t('activity.byDate')], ['sessions', t('activity.sessions')], ['trash', t('activity.trash')]]
              .map(([key, label]) => h('button', {
                key, type: 'button',
                'aria-pressed': mode === key ? 'true' : 'false',
                onClick: () => onModeChange(key),
              }, label)))),

        h('div', { className: 'sc-heat-body' },
          h('div', { className: 'sc-heat-months' },
            monthLabels.map((label, i) => h('span', { key: i }, label || ''))),
          h('div', { className: 'sc-heat-grid' },
            weeks.map((week, wi) => h('div', { className: 'sc-heat-col', key: wi },
              week.map((day, di) => h('i', {
                key: di,
                className: 'sc-heat-cell',
                'data-level': day ? levelOf(day.sessions) : 0,
                title: day ? tipFor(day) : '',
                role: day && mode === 'date' ? 'button' : undefined,
                tabIndex: day && mode === 'date' ? 0 : undefined,
                onClick: day && mode === 'date' ? () => onPickDate(day.date) : undefined,
              }))))),
          h('div', { className: 'sc-heat-legend' },
            h('span', null, t('activity.less')),
            [0, 1, 2, 3].map((lv) => h('i', { key: lv, className: 'sc-heat-cell', 'data-level': lv })),
            h('span', null, t('activity.more')),
            h('b', null, String(max)))))
    }


    /* -------------------------------------------------- 日期选择面板 */

    /**
     * 双端点日期范围选择器（对齐 dsh-context 的 lc-dp-panel）。
     *
     * 交互：第一次点击选起点，第二次点击选终点。
     * 若第二次早于起点，则自动交换。
     */
    function DatePanel(props) {
      const { start, end, onChange, onClose } = props
      const [cursor, setCursor] = useState(() => {
        const d = new Date(start || Date.now())
        return { y: d.getFullYear(), m: d.getMonth() }
      })
      const [pending, setPending] = useState(null)   // 已选起点，等待终点

      const WD = ['日', '一', '二', '三', '四', '五', '六']
      const first = new Date(cursor.y, cursor.m, 1)
      const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate()
      const lead = first.getDay()

      const cells = []
      for (let i = 0; i < lead; i += 1) cells.push(null)
      for (let d = 1; d <= daysInMonth; d += 1) cells.push(d)

      const tsOf = (d) => new Date(cursor.y, cursor.m, d).getTime()
      const dayStart = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime() }
      const s0 = start ? dayStart(start) : null
      const e0 = end ? dayStart(end) : null

      const inside = (ts) => {
        if (s0 === null || e0 === null) return false
        const t = dayStart(ts)
        return t > Math.min(s0, e0) && t < Math.max(s0, e0)
      }
      const isEdge = (ts) => {
        const t = dayStart(ts)
        return t === s0 || t === e0
      }

      const pick = (d) => {
        const ts = tsOf(d)
        if (pending === null) {
          setPending(ts)
          onChange({ start: ts, end: ts })
          return
        }
        const a = Math.min(pending, ts)
        const b = Math.max(pending, ts)
        onChange({ start: a, end: b })
        setPending(null)
      }

      const shift = (delta) => {
        const d = new Date(cursor.y, cursor.m + delta, 1)
        setCursor({ y: d.getFullYear(), m: d.getMonth() })
      }

      const hint = pending === null ? t('dpr.hint') : t('dpr.hintEnd')

      return h('div', { className: 'sc-dp', role: 'dialog', 'aria-label': t('range.title') },
        h('div', { className: 'sc-dp-nav' },
          h('button', { type: 'button', className: 'sc-dp-arrow', onClick: () => shift(-1), 'aria-label': t('dpr.prev') }, '‹'),
          h('span', { className: 'sc-dp-title' }, `${cursor.y}年${cursor.m + 1}月`),
          h('button', { type: 'button', className: 'sc-dp-arrow', onClick: () => shift(1), 'aria-label': t('dpr.next') }, '›')),

        h('div', { className: 'sc-dp-wds' },
          WD.map((w) => h('span', { key: w }, w))),

        h('div', { className: 'sc-dp-grid' },
          cells.map((d, i) => {
            if (d === null) return h('span', { key: `b${i}`, className: 'sc-dp-cell', 'data-empty': 'true' })
            const ts = tsOf(d)
            return h('span', {
              key: `d${d}`,
              className: 'sc-dp-cell',
              'data-edge': isEdge(ts) ? 'true' : undefined,
              'data-in': inside(ts) ? 'true' : undefined,
              role: 'gridcell',
              tabIndex: 0,
              onClick: () => pick(d),
              'aria-label': `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
            }, String(d))
          })),

        h('div', { className: 'sc-dp-foot' }, hint))
    }

    /* ------------------------------------------------------ 指标卡 */

    function StatCard(props) {
      const { kind, label, value, unit, sub, entry, expanded, onClick } = props
      const Tag = entry ? 'button' : 'div'
      const attrs = entry
        ? { type: 'button', 'aria-expanded': expanded ? 'true' : 'false', onClick }
        : {}
      return h(Tag, {
        className: 'sc-stat',
        'data-role': entry ? 'entry' : undefined,
        ...attrs,
      },
      h('span', { className: 'sc-stat-k' }, label),
      h('span', { className: 'sc-stat-v' }, value,
        unit ? h('em', null, unit) : null),
      h('span', { className: 'sc-stat-u' }, sub))
    }


    /* ------------------------------------------------------ 会话表 */

    const OPS_BY_STATUS = {
      deletable: [{ id: 'trash', label: () => t('op.recycle'), variant: 'ghost' },
                  { id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost' }],
      archived:  [{ id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost' },
                  { id: 'unarchive', label: () => t('op.unarchive'), variant: 'ghost' }],
      busy:      [{ id: 'stop', label: () => t('op.stop'), variant: 'ghost' },
                  { id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost', disabled: true }],
      resident:  [{ id: 'trash', label: () => t('op.recycle'), variant: 'ghost' },
                  { id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost' }],
      nolog:     [],
    }

    function SessionTable(props) {
      const { sessions, selected, onToggle, onToggleAll, onRowAction, filter, onFilter,
        query, onQuery, sortAsc, onSort, page, pageSize, onPage, rangeLabel, onClearRange } = props

      const visible = useMemo(() => {
        let list = sessions
        if (filter) list = list.filter((s) => statusKeyOf(s) === filter)
        if (query) {
          const q = query.toLowerCase()
          list = list.filter((s) => `${s.title} ${s.cwd || ''}`.toLowerCase().includes(q))
        }
        if (sortAsc !== null) {
          list = [...list].sort((a, b) => {
            const r = String(a.title).localeCompare(String(b.title), 'zh')
            return sortAsc ? r : -r
          })
        }
        return list
      }, [sessions, filter, query, sortAsc])

      const totalPages = Math.max(1, Math.ceil(visible.length / pageSize))
      const safePage = Math.min(page, totalPages)
      const pageRows = visible.slice((safePage - 1) * pageSize, safePage * pageSize)
      const selectableIds = pageRows.filter((s) => s.deletable).map((s) => s.id)
      const allOn = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id))
      const someOn = selectableIds.some((id) => selected.has(id)) && !allOn

      const START = (safePage - 1) * pageSize + 1
      const END = Math.min(safePage * pageSize, visible.length)

      return h('section', { className: 'sc-card' },
        h('div', { className: 'sc-card-h' },
          h('h2', { className: 'sc-card-t' }, t('section.sessions')),
          h('span', { className: 'sc-card-n' }, `${visible.length}`)),

        h('div', { className: 'sc-filters' },
          h('div', { className: 'sc-seg', role: 'group', 'aria-label': t('section.sessions') },
            h('button', { type: 'button', 'aria-pressed': filter === null ? 'true' : 'false', onClick: () => onFilter(null) }, t('filter.all')),
            h('button', { type: 'button', 'aria-pressed': filter === 'deletable' ? 'true' : 'false', onClick: () => onFilter('deletable') }, t('status.ready')),
            h('button', { type: 'button', 'aria-pressed': filter === 'archived' ? 'true' : 'false', onClick: () => onFilter('archived') }, t('status.archived')),
            h('button', { type: 'button', 'aria-pressed': filter === 'busy' ? 'true' : 'false', onClick: () => onFilter('busy') }, t('status.busy'))),
          h('input', {
            className: 'sc-search', type: 'search', value: query,
            placeholder: t('search.placeholder'), 'aria-label': t('search.placeholder'),
            onChange: (e) => onQuery(e.target.value),
          }),
          rangeLabel ? h('span', { className: 'sc-range-chip' },
            rangeLabel,
            h('button', { type: 'button', onClick: onClearRange, 'aria-label': t('range.clear') }, '×')) : null),

        h('table', { className: 'sc-table' },
          h('colgroup', null,
            h('col', { style: { width: 34 } }), h('col', { style: { width: '100%' } }),
            h('col', { style: { width: 96 } }), h('col', { style: { width: 92 } }),
            h('col', { style: { width: 80 } }), h('col', { style: { width: 88 } }),
            h('col', { style: { width: 168 } })),
          h('thead', null, h('tr', null,
            h('th', { className: 'sc-td-check' },
              h('input', {
                type: 'checkbox', className: 'sc-check',
                checked: allOn, disabled: selectableIds.length === 0,
                ref: (el) => { if (el) el.indeterminate = someOn },
                onChange: () => onToggleAll(selectableIds, allOn),
                'aria-label': t('select.all'),
              })),
            h('th', { style: { cursor: 'pointer' }, onClick: onSort, title: t('sort.hint') }, t('col.title')),
            h('th', null, t('col.workspace')),
            h('th', null, t('col.size')),
            h('th', null, t('col.status')),
            h('th', null, t('col.recent')),
            h('th', { style: { textAlign: 'center' } }, t('col.actions')))),
          h('tbody', null,
            pageRows.length === 0
              ? h('tr', null, h('td', { colSpan: 7 }, h('div', { className: 'sc-empty' }, t('empty.sessions'))))
              : pageRows.map((s) => {
                const key = statusKeyOf(s)
                const ops = OPS_BY_STATUS[key] || []
                return h('tr', { key: s.id, 'data-selected': selected.has(s.id) ? 'true' : 'false' },
                  h('td', { className: 'sc-td-check' },
                    h('input', {
                      type: 'checkbox', className: 'sc-check',
                      checked: selected.has(s.id), disabled: !s.deletable,
                      onChange: () => onToggle(s.id), 'aria-label': s.title,
                    })),
                  h('td', null, h('div', { className: 'sc-name' },
                    h('b', { title: s.title }, s.title),
                    h('span', { className: 'sc-path', title: s.cwd || s.id }, s.cwd || s.id))),
                  h('td', null, h('span', { className: 'sc-num sc-num--ink' }, s.workspaceTitle || '—')),
                  h('td', null, h('div', { className: 'sc-bar' },
                    h('span', { className: 'sc-num sc-num--ink' }, formatBytes(s.bytes)))),
                  h('td', null, h('span', { className: 'sc-tag', 'data-tone': toneOf(key) }, s.title ? t(`status.${key}`) : '')),
                  h('td', null, h('span', { className: 'sc-num' }, timeAgo(s.createdAt))),
                  h('td', { className: 'sc-td-ops' },
                    h('span', { className: 'sc-row-ops' },
                      // 选中多行且这一行在选中里时，按钮作用于整批：加个角标说明数量，
                      // 并把 title 换成批量提示，避免用户以为只删这一行。
                      ops.map((op) => {
                        const batch = selected.has(s.id) && selected.size > 1
                          && (op.id === 'trash' || op.id === 'purge')
                        return h('button', {
                          key: op.id, type: 'button',
                          className: `sc-btn sc-btn--sm sc-btn--${op.variant}`,
                          disabled: op.disabled === true,
                          'data-batch': batch ? 'true' : undefined,
                          title: batch
                            ? t('hint.multiPick')
                            : undefined,
                          onClick: () => onRowAction(op.id, s),
                        },
                        op.label(),
                        batch ? h('span', { className: 'sc-btn-n' }, String(selected.size)) : null)
                      }))))
              }))),

        h('div', { className: 'sc-pager' },
          h('span', { className: 'sc-pager-info' },
            visible.length === 0 ? t('pager.none') : `${START}–${END} / ${visible.length}`),
          h('div', { className: 'sc-pager-a' },
            h('button', { type: 'button', className: 'sc-pg', disabled: safePage <= 1, onClick: () => onPage(safePage - 1) }, '‹'),
            Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const n = i + 1
              return h('button', {
                key: n, type: 'button', className: 'sc-pg',
                'aria-current': n === safePage ? 'page' : undefined,
                onClick: () => onPage(n),
              }, String(n))
            }),
            h('button', { type: 'button', className: 'sc-pg', disabled: safePage >= totalPages, onClick: () => onPage(safePage + 1) }, '›'))),

        )
    }

    function toneOf(key) {
      return { deletable: 'ok', archived: 'warn', busy: 'danger', resident: 'accent', nolog: 'muted' }[key] || 'muted'
    }


    /** YYYY-MM-DD，用于日期范围按钮。 */
    function formatDay(ts) {
      const d = new Date(ts)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    function timeAgo(createdAt) {
      if (!createdAt) return '—'
      const ms = Date.now() - createdAt
      const min = Math.round(ms / 60000)
      if (min < 1) return t('time.now')
      if (min < 60) return t('time.min', { n: min })
      const hour = Math.round(min / 60)
      if (hour < 24) return t('time.hour', { n: hour })
      return t('time.day', { n: Math.round(hour / 24) })
    }


    /* ------------------------------------------------------ 弹窗 */

    function Modal(props) {
      const { title, meta, onClose, children, footer, wide } = props
      useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose])

      return h('div', {
        className: 'sc-veil',
        onMouseDown: (e) => { if (e.target === e.currentTarget) onClose() },
      },
      h('div', {
        className: 'sc-modal', role: 'dialog', 'aria-modal': 'true',
        style: wide ? { width: 'min(780px,100%)' } : undefined,
      },
      h('div', { className: 'sc-modal-h' },
        h('h2', { className: 'sc-modal-t' }, title),
        meta ? h('span', { className: 'sc-card-n' }, meta) : null,
        h('button', { type: 'button', className: 'sc-modal-x', onClick: onClose, 'aria-label': t('action.close') }, '×')),
      h('div', { className: 'sc-modal-b' }, children),
      footer ? h('div', { className: 'sc-modal-f' }, footer) : null))
    }

    function Switch(props) {
      return h('button', {
        type: 'button', className: 'sc-switch', role: 'switch',
        'aria-checked': props.checked ? 'true' : 'false',
        'aria-label': props.label,
        onClick: () => props.onChange(!props.checked),
      })
    }

    function KvRow(props) {
      return h('div', { className: 'sc-kv-row' },
        h('span', { className: 'sc-kv-k' }, props.label),
        h('span', { className: 'sc-kv-track' },
          h('span', { className: 'sc-kv-fill', style: { width: `${Math.min(100, props.percent || 0)}%`, background: props.color || 'var(--sc-accent)' } })),
        h('span', { className: 'sc-kv-v' }, props.value))
    }


    /* ------------------------------------------------------ 主页面 */



    function CleanupPage() {
      useLocaleRevision()
      const { data, error, busy, reload } = useInventory()

      const [selected, setSelected] = useState(() => new Set())
      const [filter, setFilter] = useState(null)
      const [query, setQuery] = useState('')
      const [sortAsc, setSortAsc] = useState(null)
      const [page, setPage] = useState(1)
      const [pageSize, setPageSize] = useState(10)
      const [dialog, setDialog] = useState(null)
      const [notice, setNotice] = useState(null)
      const [settings, setSettings] = useState({ retention: 7, autoSweep: true, allowRunning: false, keepBackup: true })
      const [scannedAt, setScannedAt] = useState(Date.now())
      const [heatMode, setHeatMode] = useState('sessions')
      const [rangeMode, setRangeMode] = useState('30d')
      const [showRange, setShowRange] = useState(false)
      const [customStart, setCustomStart] = useState(null)
      const [customEnd, setCustomEnd] = useState(null)

      // 当前生效的时间范围（快捷区间或自定义）
      const { rangeStart, rangeEnd } = useMemo(() => {
        if (rangeMode === 'custom' && customStart !== null) {
          return { rangeStart: customStart, rangeEnd: customEnd ?? customStart }
        }
        const span = { today: 1, '7d': 7, '30d': 30 }[rangeMode] ?? 30
        const end = Date.now()
        return { rangeStart: end - (span - 1) * 86_400_000, rangeEnd: end }
      }, [rangeMode, customStart, customEnd])

      // 点面板外部关闭
      useEffect(() => {
        if (!showRange) return
        const onDown = (e) => {
          if (!e.target.closest('.sc-range-wrap')) setShowRange(false)
        }
        document.addEventListener('mousedown', onDown)
        return () => document.removeEventListener('mousedown', onDown)
      }, [showRange])

      const sessions = data ? data.sessions : []
      const orphans = data ? data.orphans : []
      const orphanCaches = data ? data.orphanCaches : []
      const trash = data ? data.trash : []
      const totals = data ? data.totals : { sessionBytes: 0, sessionCacheBytes: 0, orphanBytes: 0, orphanCacheBytes: 0, trashBytes: 0, reclaimable: 0 }
      const retentionDays = data ? data.retentionDays : 7
      const activityDays = data && data.activity ? data.activity.days : []
      const trashActivityDays = data && data.trashActivity ? data.trashActivity.days : []

      // 选中项跟随数据变化（被删掉的不该留在集合里）
      useEffect(() => {
        setSelected((cur) => {
          const alive = new Set(sessions.map((s) => s.id))
          const next = new Set([...cur].filter((id) => alive.has(id)))
          return next.size === cur.size ? cur : next
        })
      }, [sessions])

      const statusRows = useMemo(() => {
        const counts = { deletable: 0, archived: 0, busy: 0, resident: 0, nolog: 0 }
        for (const s of sessions) counts[statusKeyOf(s)] += 1
        const total = sessions.length || 1
        return STATUS_DEFS.map((def) => ({
          key: def.key,
          label: def.label(),
          color: def.color,
          value: String(counts[def.key]),
          percent: pct(counts[def.key], total),
          count: counts[def.key],
        }))
      }, [sessions])

      const spaceRows = useMemo(() => {
        const items = [
          { key: 'log', label: t('space.log'), bytes: totals.sessionBytes, color: 'var(--sc-accent)' },
          { key: 'cache', label: t('space.cache'), bytes: totals.sessionCacheBytes, color: 'var(--sc-ok)' },
          { key: 'trash', label: t('space.trash'), bytes: totals.trashBytes, color: 'var(--sc-warn)' },
          { key: 'orphan', label: t('space.orphan'), bytes: totals.orphanBytes + totals.orphanCacheBytes, color: 'var(--sc-faint)' },
        ]
        const sum = items.reduce((a, b) => a + b.bytes, 0) || 1
        return items.map((item) => ({
          ...item,
          value: formatBytes(item.bytes),
          percent: pct(item.bytes, sum),
        }))
      }, [totals])

      const run = useCallback(async (task, describe) => {
        setNotice(null)
        try {
          const result = await task()
          setNotice({ tone: 'ok', text: describe(result) })
          setSelected(new Set())
          await reload()
        } catch (failure) {
          setNotice({ tone: 'error', text: failure && failure.code ? failure.code : String(failure) })
        } finally {
          setDialog(null)
        }
      }, [reload])

      const toggle = useCallback((id) => {
        setSelected((cur) => {
          const next = new Set(cur)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }, [])

      const toggleAll = useCallback((ids, allOn) => {
        setSelected((cur) => {
          const next = new Set(cur)
          if (allOn || ids.length === 0) ids.forEach((id) => next.delete(id))
          else ids.forEach((id) => next.add(id))
          return next
        })
      }, [])

      /**
       * 行内操作。多选时以选中集合为准：只要这一行在选中里，就对整批生效，
       * 行的操作按钮因此变成「批量操作」的入口。未选中时才只作用这一行。
       */
      const rowAction = useCallback((op, session) => {
        // 这一行没被选中，或者只选了一行 → 单条语义
        const multi = selected.has(session.id) && selected.size > 1
        const targets = multi
          ? sessions.filter((item) => selected.has(item.id))
          : [session]
        const ids = targets.map((item) => item.id)
        const totalBytes = targets.reduce((sum, item) => sum + (item.bytes || 0), 0)

        if (op === 'purge') {
          if (multi) setDialog({ kind: 'purge-batch', sessions: targets })
          else setDialog({ kind: 'purge-one', session })
          return
        }
        if (op === 'trash') {
          void run(
            () => postJson('delete', { ids }),
            (r) => {
              const done = (r.results || []).filter((x) => x.ok)
              return done.length === 0
                ? t('result.none')
                : t('result.trashed', { n: done.length, size: formatBytes(done.reduce((a, x) => a + (x.bytes || 0), 0) || totalBytes) })
            },
          )
          return
        }
        if (op === 'unarchive') setNotice({ tone: 'ok', text: t('result.needHost') })
        else if (op === 'stop') setNotice({ tone: 'warn', text: t('result.needHost') })
      }, [run, selected, sessions])

      const sweepOrphans = useCallback(() => {
        void run(() => postJson('sweep', {}), (r) => {
          const done = (r.results || []).filter((x) => x.ok)
          return done.length === 0 ? t('result.none')
            : t('result.swept', { n: done.length, size: formatBytes(done.reduce((a, x) => a + (x.bytes || 0), 0)) })
        })
      }, [run])

      const rescan = useCallback(async () => {
        setScannedAt(Date.now())
        await reload()
      }, [reload])

      const orphanBytes = totals.orphanBytes + totals.orphanCacheBytes

      /**
       * 按当前时间范围过滤后的会话。
       * 用「createdAt 或 updatedAt 落在范围内」判定，避免把老会话误删。
       */
      const rangedSessions = useMemo(() => {
        const lo = rangeStart
        const hi = rangeEnd + 86_400_000 - 1
        return sessions.filter((s) => {
          const stamp = s.updatedAt ?? s.createdAt
          if (typeof stamp !== 'number') return true       // 无时间戳的不排除
          return stamp >= lo && stamp <= hi
        })
      }, [sessions, rangeStart, rangeEnd])

      // 六张指标卡的统一数据源
      const metricCards = useMemo(() => ([
        { key: 'sessions', label: t('stat.sessions'), value: String(rangedSessions.length),
          sub: t('stat.sessions.sub', { n: rangedSessions.filter((x) => statusKeyOf(x) === 'deletable').length,
                                         archived: rangedSessions.filter((x) => statusKeyOf(x) === 'archived').length }) },
        { key: 'disk', label: t('stat.disk'), value: formatBytes(totals.sessionBytes),
          sub: t('stat.disk.sub', { size: formatBytes(totals.sessionCacheBytes) }) },
        { key: 'trash', label: t('stat.trash'), value: String(trash.length), entry: 'trash',
          sub: t('stat.trash.sub', { size: formatBytes(totals.trashBytes), busy: statusRows[2].count }) },
        { key: 'orphan', label: t('stat.orphan'), value: formatBytes(orphanBytes), entry: 'orphan',
          sub: t('stat.orphan.sub', { dirs: orphans.length, caches: orphanCaches.length }) },
        { key: 'average', label: t('stat.average'),
          value: formatBytes(totals.averageSessionBytes ?? 0),
          sub: t('stat.average.sub', { n: sessions.length }) },
        { key: 'managed', label: t('stat.managed'),
          value: formatBytes(totals.managedBytes ?? 0),
          sub: t('stat.managed.sub', { reclaim: formatBytes(orphanBytes) }) },
      ]), [sessions.length, rangedSessions, totals, trash.length, orphanBytes, orphans.length, orphanCaches.length, statusRows])

      return h('div', { className: 'sc' },
        h(StyleTag),

        // ---------- 页头工具条 ----------
        h('div', { className: 'sc-page' },
          h('header', { className: 'sc-top' },
            h('h1', { className: 'sc-title' }, t('page.title')),

            // 左侧组：设置 / 重新扫描 / 新版本
            h('div', { className: 'sc-toolbar' },
              h('button', { type: 'button', className: 'sc-pill', onClick: () => setDialog({ kind: 'settings' }) },
                h(GearIcon), t('action.settings')),
              h('button', { type: 'button', className: 'sc-pill', onClick: rescan, disabled: busy },
                h(RefreshIcon), t('action.rescan'),
                h('span', { className: 'sc-pill-v' }, timeAgo(scannedAt)))),

            h('div', { className: 'sc-spacer' }),

            // 右侧组：日期范围 + 快捷区间
            h('div', { className: 'sc-toolbar sc-toolbar--right' },
              h('div', { className: 'sc-range-wrap' },
              h('button', {
                type: 'button', className: 'sc-pill sc-pill--range',
                onClick: () => setShowRange(v => !v),
                title: t('range.pick'),
                'aria-expanded': showRange ? 'true' : 'false',
              },
              h('span', { className: 'sc-range-text' },
                `${formatDay(rangeStart)} → ${formatDay(rangeEnd)}`),
              h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
                strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
                style: { width: 12, height: 12 } },
              h('path', { d: 'M6 9l6 6 6-6' }))),
              showRange ? h('div', { className: 'sc-range-pop' },
                h(DatePanel, {
                  start: customStart, end: customEnd,
                  onChange: ({ start, end }) => {
                    setCustomStart(start)
                    setCustomEnd(end)
                    setRangeMode('custom')
                  },
                })) : null),
              h('div', { className: 'sc-seg sc-seg--range', role: 'group' },
                [['today', t('range.today')], ['7d', t('range.7d')], ['30d', t('range.30d')]]
                  .map(([key, label]) => h('button', {
                    key, type: 'button',
                    'aria-pressed': rangeMode === key ? 'true' : 'false',
                    onClick: () => setRangeMode(key),
                  }, label))))),

          notice ? h('div', { className: 'sc-banner', 'data-tone': notice.tone === 'ok' ? 'ok' : 'error', style: { marginBottom: 12 } },
            h('span', null, notice.text),
            h('button', { type: 'button', className: 'sc-banner-x', onClick: () => setNotice(null) }, '×')) : null,

          error && !data ? h('div', { className: 'sc-banner', 'data-tone': 'error' },
            h('span', null, t('error.fetch'))) : null,

          // ---------- 三栏布局：6 指标 | 2 图表 | 热力图 ----------
          h('div', { className: 'sc-grid3' },
            // 左：六张指标卡（2 列 × 3 行）
            h('div', { className: 'sc-metrics' },
              metricCards.map((card) => h(StatCard, {
                key: card.key,
                label: card.label,
                value: card.value,
                sub: card.sub,
                entry: Boolean(card.entry),
                expanded: card.entry ? Boolean(dialog && dialog.kind === card.entry) : false,
                onClick: card.entry ? () => setDialog({ kind: card.entry }) : undefined,
              }))),

            // 中：会话状态 + 空间分析
            h('div', { className: 'sc-charts' },
              h('section', { className: 'sc-card' },
                h('div', { className: 'sc-card-h' },
                  h('h2', { className: 'sc-card-t' }, t('section.status')),
                  h('span', { className: 'sc-card-n' }, `${sessions.length}`),
                  h('span', { className: 'sc-qwrap' },
                    h('span', { className: 'sc-q', tabIndex: 0, role: 'note' }, '?'),
                    h('span', { className: 'sc-tip', role: 'tooltip' }, t('tip.status')))),
                h('div', { className: 'sc-figure' },
                  h(Pie, {
                    slices: statusRows.filter((r) => r.percent > 0).map((r) => ({ ...r, key: r.key })),
                    centerValue: String(sessions.length), size: 68,
                  }),
                  h(Legend, {
                    rows: statusRows, activeKey: filter, interactive: true,
                    onSelect: (key) => { setFilter(key); setPage(1) },
                  }))),

              h('section', { className: 'sc-card' },
                h('div', { className: 'sc-card-h' },
                  h('h2', { className: 'sc-card-t' }, t('section.space')),
                  h('span', { className: 'sc-card-n' },
                    formatBytes(totals.sessionBytes + totals.sessionCacheBytes + totals.trashBytes + orphanBytes))),
                h('div', { className: 'sc-figure' },
                  h(Pie, {
                    slices: spaceRows.filter((r) => r.percent > 0).map((r) => ({ ...r, key: r.key })),
                    centerValue: formatBytes(totals.sessionBytes).split(' ')[0],
                    centerLabel: formatBytes(totals.sessionBytes).split(' ')[1], size: 68,
                  }),
                  h(Legend, {
                    rows: spaceRows, activeKey: null, interactive: false,
                  })))),

            // 右：活跃度热力图
            h(Heatmap, {
              days: activityDays,
              trashDays: trashActivityDays,
              sessions,
              mode: heatMode,
              onModeChange: setHeatMode,
              onPickDate: (date) => {
                // 按日期：把搜索框填成该日期对应的会话标题前缀，起到筛选作用
                setQuery(date || '')
                setPage(1)
              },
            })),

          // ---------- 会话表 ----------
          h(SessionTable, {
            sessions: rangedSessions, selected, toggle, toggleAll,
            onToggle: toggle, onToggleAll: toggleAll,
            onRowAction: rowAction,
            filter, onFilter: (v) => { setFilter(v); setPage(1) },
            query, onQuery: (v) => { setQuery(v); setPage(1) },
            sortAsc, onSort: () => setSortAsc((cur) => (cur === null ? true : cur ? false : true)),
            page, pageSize, onPage: setPage,
            rangeLabel: rangeMode === 'custom' ? null : t(`range.${rangeMode}`),
            onClearRange: () => setRangeMode('30d'),
          })),

        // ---------- 弹窗：孤儿残留 ----------
        dialog && dialog.kind === 'orphan' ? h(Modal, {
          title: t('stat.orphan'), meta: formatBytes(orphanBytes),
          onClose: () => setDialog(null),
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', onClick: () => setDialog(null) }, t('action.cancel')),
            h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--primary',
              disabled: orphanBytes === 0, onClick: sweepOrphans }, t('action.sweep')),
          ],
        },
        h('div', { className: 'sc-warnbox', style: { background: 'var(--sc-tint-accent)', borderColor: 'color-mix(in srgb, var(--sc-accent) 30%, transparent)' } },
          h('span', null, t('hint.orphans'))),
        h('div', { className: 'sc-kv' },
          h(KvRow, { label: t('orphan.dirs'), value: `${orphans.length} · ${formatBytes(totals.orphanBytes)}`, percent: orphans.length ? 100 : 0, color: 'var(--sc-accent)' }),
          h(KvRow, { label: t('orphan.caches'), value: `${orphanCaches.length} · ${formatBytes(totals.orphanCacheBytes)}`, percent: orphanCaches.length ? 100 : 0, color: 'var(--sc-ok)' })),
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-c', style: { flexDirection: 'row', alignItems: 'center', gap: 9 } },
            h(Switch, { checked: settings.keepBackup, label: t('settings.keepBackup'), onChange: (v) => setSettings({ ...settings, keepBackup: v }) }),
            h('span', { className: 'sc-help' }, t('settings.keepBackup.hint'))))) : null,

        // ---------- 弹窗：回收站 ----------
        dialog && dialog.kind === 'trash' ? h(Modal, {
          title: t('stat.trash'), meta: `${trash.length} · ${formatBytes(totals.trashBytes)}`,
          onClose: () => setDialog(null),
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', onClick: () => setDialog(null) }, t('action.close')),
            h('button', { key: 'restore', type: 'button', className: 'sc-btn sc-btn--danger-ghost',
              disabled: trash.length === 0,
              onClick: () => {
                const ids = trash.flatMap((b) => b.entries.map((e) => e.id))
                void run(() => postJson('restore', { ids }), (r) => t('result.restored', { n: (r.results || []).filter((x) => x.ok).length }))
              } }, t('action.restore')),
            h('button', { key: 'purge', type: 'button', className: 'sc-btn sc-btn--danger',
              disabled: !trash.some((b) => b.purgeable),
              onClick: () => {
                const stamps = trash.filter((b) => b.purgeable).map((b) => b.stamp)
                void run(() => postJson('empty-trash', { stamps }), (r) => {
                  const bytes = (r.results || []).filter((x) => x.ok).reduce((a, x) => a + (x.bytes || 0), 0)
                  return t('result.purged', { size: formatBytes(bytes) })
                })
              } }, t('action.purgeExpired')),
          ],
        },
        h('p', { style: { margin: 0, fontSize: 12, color: 'var(--sc-muted)', lineHeight: 1.6 } },
          t('hint.trash', { days: retentionDays })),
        h('div', { className: 'sc-kv' },
          h(KvRow, {
            label: t('trash.waiting'),
            value: `${trash.filter((b) => !b.purgeable).length} · ${formatBytes(trash.filter((b) => !b.purgeable).reduce((a, b) => a + b.bytes, 0))}`,
            percent: trash.length ? pct(trash.filter((b) => !b.purgeable).length, trash.length) : 0,
            color: 'var(--sc-ok)',
          }),
          h(KvRow, {
            label: t('trash.expired'),
            value: `${trash.filter((b) => b.purgeable).length} · ${formatBytes(trash.filter((b) => b.purgeable).reduce((a, b) => a + b.bytes, 0))}`,
            percent: trash.length ? pct(trash.filter((b) => b.purgeable).length, trash.length) : 0,
            color: 'var(--sc-danger)',
          }))) : null,

        // ---------- 弹窗：直接删除 ----------
        // 直接删除确认：单条与批量共用一个弹窗，targets 为 1 时就是单条。
        dialog && (dialog.kind === 'purge-one' || dialog.kind === 'purge-batch') ? (() => {
          const targets = dialog.kind === 'purge-batch'
            ? dialog.sessions
            : [dialog.session]
          const ids = targets.map((item) => item.id)
          const bytes = targets.reduce((sum, item) => sum + (item.bytes || 0), 0)
          return h(Modal, {
            title: t('purge.title'),
            meta: targets.length > 1
              ? t('purge.metaMany', { n: targets.length, size: formatBytes(bytes) })
              : formatBytes(bytes),
            onClose: () => setDialog(null),
            footer: [
              h('button', { key: 'c', type: 'button', className: 'sc-btn', onClick: () => setDialog(null) }, t('action.cancel')),
              h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--danger',
                onClick: () => void run(
                  () => postJson('delete', { ids }),
                  () => t('result.trashed', { n: targets.length, size: formatBytes(bytes) }),
                ) }, targets.length > 1
                ? t('action.deleteMany', { n: targets.length })
                : t('action.delete')),
            ],
          },
          h('div', { className: 'sc-warnbox' }, h('span', null, t('purge.warning'))),
          h('div', { className: 'sc-confirm-list' },
            targets.slice(0, 8).map((item) => h('div', { key: item.id, className: 'sc-confirm-item' },
              h('b', null, item.title),
              h('em', null, formatBytes(item.bytes || 0)))),
            targets.length > 8
              ? h('div', { className: 'sc-confirm-item', style: { color: 'var(--faint)' } },
                h('b', null, t('purge.more', { n: targets.length - 8 })))
              : null))
        })() : null,

        // ---------- 弹窗：日期范围 ----------
        dialog && dialog.kind === 'range' ? h(Modal, {
          title: t('range.title'),
          onClose: () => setDialog(null),
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', onClick: () => setDialog(null) }, t('action.cancel')),
            h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--primary',
              onClick: () => setDialog(null) }, t('action.save')),
          ],
        },
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-l' }, t('range.title')),
          h('div', { className: 'sc-field-c' },
            h('input', { className: 'sc-input', type: 'text', readOnly: true,
              value: `${formatDay(rangeStart)} → ${formatDay(rangeEnd)}` }),
            h('span', { className: 'sc-help' },
              `${t('range.today')} / ${t('range.7d')} / ${t('range.30d')}`)))) : null,

        // ---------- 弹窗：设置 ----------
        dialog && dialog.kind === 'settings' ? h(Modal, {
          title: t('action.settings'),
          onClose: () => setDialog(null),
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', onClick: () => setDialog(null) }, t('action.cancel')),
            h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--primary', onClick: () => setDialog(null) }, t('action.save')),
          ],
        },
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-l' }, t('settings.retention'), h('small', null, t('settings.retention.hint'))),
          h('div', { className: 'sc-field-c' },
            h('input', {
              className: 'sc-input', type: 'number', min: 0, max: 365,
              value: settings.retention,
              onChange: (e) => setSettings({ ...settings, retention: Number(e.target.value) }),
            }),
            h('span', { className: 'sc-help' }, t('settings.retention.unit')))),
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-l' }, t('settings.pageSize')),
          h('div', { className: 'sc-field-c' },
            h('div', { className: 'sc-seg', role: 'group' },
              [5, 10, 20, 50].map((n) => h('button', {
                key: n, type: 'button',
                'aria-pressed': pageSize === n ? 'true' : 'false',
                onClick: () => { setPageSize(n); setPage(1) },
              }, String(n)))),
            h('span', { className: 'sc-help' }, t('settings.pageSize.hint')))),
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-l' }, t('settings.autoSweep'), h('small', null, t('settings.autoSweep.hint'))),
          h('div', { className: 'sc-field-c', style: { flexDirection: 'row', alignItems: 'center', gap: 9 } },
            h(Switch, { checked: settings.autoSweep, label: t('settings.autoSweep'), onChange: (v) => setSettings({ ...settings, autoSweep: v }) }),
            h('span', { className: 'sc-help' }, t('settings.autoSweep.desc')))),
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-l' }, t('settings.allowRunning'), h('small', null, t('settings.allowRunning.hint'))),
          h('div', { className: 'sc-field-c', style: { flexDirection: 'row', alignItems: 'center', gap: 9 } },
            h(Switch, { checked: settings.allowRunning, label: t('settings.allowRunning'), onChange: (v) => setSettings({ ...settings, allowRunning: v }) }),
            h('span', { className: 'sc-help' }, t('settings.allowRunning.desc')))),
        h('div', { className: 'sc-field' },
          h('div', { className: 'sc-field-l' }, t('settings.location')),
          h('div', { className: 'sc-field-c' },
            h('input', { className: 'sc-input', type: 'text', readOnly: true, value: data ? `${data.home}/trash/dsh-session-cleanup` : '' }),
            h('span', { className: 'sc-help' }, t('settings.location.hint')))),

        // ---- 关于：插件名 / 版本 / 作者 / 协议 ----
        h('div', { className: 'sc-about' },
          h('div', { className: 'sc-about-h' }, t('settings.about')),
          h('dl', { className: 'sc-about-list' },
            h('div', { className: 'sc-about-row' },
              h('dt', null, t('settings.name')),
              h('dd', null, (data && data.plugin ? data.plugin.name : 'dsh-session-cleanup'))),
            h('div', { className: 'sc-about-row' },
              h('dt', null, t('settings.version')),
              h('dd', null, h('code', null, `v${data && data.plugin ? data.plugin.version : '0.1.0'}`))),
            h('div', { className: 'sc-about-row' },
              h('dt', null, t('settings.author')),
              h('dd', null, (data && data.plugin ? data.plugin.author : 'FelixSun'))),
            h('div', { className: 'sc-about-row' },
              h('dt', null, t('settings.license')),
              h('dd', null, (data && data.plugin ? data.plugin.license : 'Apache-2.0'))),
            h('div', { className: 'sc-about-row' },
              h('dt', null, t('settings.repo')),
              h('dd', null,
                h('a', {
                  href: (data && data.plugin ? data.plugin.repository : 'https://github.com/FelixRaySun/dsh-session-cleanup'),
                  target: '_blank',
                  rel: 'noreferrer',
                }, t('settings.repo.open')))),
            h('div', { className: 'sc-about-row' },
              h('dt', null, t('settings.dshRange')),
              h('dd', null, h('code', null, (data && data.plugin ? data.plugin.dshTested : '>=0.2.2-rc.5 <0.3.0'))))),

          // 兼容性说明：写清依赖了哪些宿主能力、有哪些已知限制
          h('div', { className: 'sc-about-note' },
            h('p', null, t('settings.compat.deps')),
            h('p', null, t('settings.compat.limit'))) )) : null)
    }


    /* -------------------------------------------------------------- 注册 */

    return {
      inject: ['slots'],
      apply(ctx) {
        // locale 服务晚于 apply 就绪：先试一次，拿不到就等它
        if (!attachLocale(ctx) && typeof ctx.inject === 'function') {
          try {
            ctx.inject(['locale'], () => {
              attachLocale(ctx)
              localeBridge.notify()
            })
          } catch (error) {
            console.warn('[dsh-session-cleanup] waiting for the locale service failed:', error)
          }
        }

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: () => t('panel.title'),
        }, CleanupIcon))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, CleanupPage))
      },
    }
  },
})
