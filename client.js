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
      'settings.location': 'Recycle bin',
      'settings.location.hint': 'Same volume as logs, so the move is an atomic rename.',
      'settings.pageSize': 'Page size',
      'settings.pageSize.hint': 'Rows per page in the session table',
      'settings.retention': 'Retention',
      'settings.retention.hint': 'Permanent deletion unlocks after this',
      'settings.retention.unit': 'days. 0 allows immediate deletion, not recommended.',
      'sort.hint': 'Click to sort; click again to reverse',
      'space.cache': 'Cache',
      'space.log': 'Logs',
      'space.orphan': 'Orphans',
      'space.trash': 'Recycle bin',
      'space.total': 'Total used',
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
      'status.count': '{n} session(s)',
      'activity.activeDays': '{n} active days',
      'activity.byDate': 'By date',
      'activity.sessions': 'Sessions',
      'activity.trash': 'Trash',
      'activity.filterDate': 'Filter by date',
      'activity.weekday.mon': 'Mon',
      'activity.weekday.wed': 'Wed',
      'activity.weekday.fri': 'Fri',
      'activity.tip': '{date} · {n} session(s)',
      'activity.less': 'Less',
      'activity.more': 'More',
      'section.activity': 'Activity',
      'stat.average': 'Avg. per session',
      'stat.averageTitle': 'Avg. per session',
      'stat.average.sub': '{n} sessions',
      'stat.managed': 'Managed total',
      'stat.managed.sub': 'logs + cache + recycle bin · {reclaim} reclaimable',
      'stat.reclaim': 'Reclaimable now',
      'stat.reclaim.sub': '{trash} recycle bin + {orphan} orphans',
      'stat.reclaim.share': '{percent}% of total',
      'stat.trash.value': '{n} item(s) · {size}',
      'stat.trash.sub': '{busy} busy · ready to empty',
      'stat.trash.subWarn': '{busy} busy · confirmation needed',
      'stat.trash.subEmpty': 'Empty',
      'stat.trash.subBatches': '{expired} expired · {waiting} waiting',
      'op.migrate': 'Move',
      'result.unarchived': 'Unarchived {n} session(s).',
      'trash.batchMeta': '{n} item(s) · {size}',
      'trash.purgeOne': 'Purge',
      'stat.orphan.healthy': 'Healthy',
      'stat.orphan.attention': 'Needs cleanup',
      'stat.average.formula': '(logs + cache) ÷ {n}',
      'stat.archived': 'Archived sessions',
      'stat.archived.value': '{n}',
      'stat.archived.sub': '{n} idle in memory',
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
      'purge.metaMany': '{n} sessions · {size}',
      'purge.more': 'and {n} more',
      'action.deleteMany': 'Delete {n}',
      'hint.multiPick': 'With rows selected, a row action applies to the whole selection.',
      'menu.migrate': 'Move to workspace…',
      'menu.deleteSession': 'Delete session',
      'toast.migrated': 'Moved {n} session(s) to “{title}”',
      'toast.undo': 'Undo',
      'toast.undoDone': 'Restored {n} session(s)',
      'toast.undoFailed': 'Undo failed',
      'toast.busyBlocked': '{n} session(s) have running work and were blocked',
      'toast.migrateFailed': 'Could not move {n} session(s)',
      'toast.deleted': 'Moved {n} session(s) to the recycle bin',
      'toast.deleteFailed': 'Delete failed',
      'toast.purged': 'Permanently deleted {n} session(s)',
      'picker.title': 'Move to workspace',
      'picker.meta': '{n} session(s) selected',
      'picker.search': 'Search workspaces…',
      'picker.empty': 'No matching workspace.',
      'picker.current': 'Current',
      'direct.title': 'Delete session permanently',
      'direct.confirm': 'Delete permanently',
      'direct.warning': 'Direct delete skips the recycle bin. This cannot be undone.',
      'direct.desc': '{n} session(s) · {size}',
      'settings.directDelete': 'Direct delete mode',
      'settings.directDelete.hint': 'Sidebar delete asks for confirmation and skips the recycle bin',
      'settings.group.general': 'General',
      'settings.group.automation': 'Automation',
      'settings.group.danger': 'Danger zone',
      'settings.copy': 'Copy',
      'settings.copied': 'Copied',
      'settings.saved': 'Saved',
      'settings.saveFailed': 'Could not save settings',
      'settings.loading': 'Loading settings…',
      'settings.unavailable': 'Settings are not available in this deployment.',
      'settings.readOnly': 'This deployment stores settings read-only.',
      'settings.retentionWarn': '0 lets you delete permanently at any time — not recommended.',
      'settings.directDeleteAlert': 'Direct delete mode is on: deleting removes the log directory without a recycle-bin manifest, so it cannot be restored.',
      'settings.reset': 'Reset to defaults',
      'settings.pageSize.unit': '{n} rows',
      'settings.retention.unitShort': 'days',
      'settings.autoSave': 'Changes are saved automatically',
      'settings.nativeHint': 'Open this plugin\'s page under Plugins to change its settings: the settings form now lives on the DSH plugin detail page.',
      'settings.more': 'More options',
      'drag.drop': 'Drop to move to “{title}”',
      'drag.forbidden': 'Cannot move here',
      'drag.badge': '{n} sessions selected',
      'drag.single': '1 session',
      'version.title': 'Version details',
      'version.subtitle': 'Reads the latest version from the GitHub main branch; it never changes local files.',
      'version.check': 'Check for updates',
      'version.checking': 'Checking…',
      'version.recheck': 'Check again',
      'version.checkingSub': 'Reading package.json from GitHub main…',
      'version.lastChecked': 'Last checked at {time}',
      'version.upToDate': 'You are up to date',
      'version.aheadNote': 'GitHub main has v{version} (your local copy is newer)',
      'version.updateAvailable': 'Version {version} is available',
      'version.checkFailed': 'Could not check for updates',
      'version.checkFailedSub': 'Check your network connection and try again.',
      'version.viewUpdate': 'View update v{version}',
      'version.fact.latest': 'Latest on GitHub main',
      'version.fact.author': 'Author',
      'version.fact.license': 'License',
      'version.fact.dshSupport': 'DSH support',
      'version.fact.verified': 'Verified on',
      'version.fact.artifact': 'Release artifact',
      'version.github': 'GitHub repository',
      'version.changelog': 'Changelog',
      'version.latestTag': 'Latest',
      'version.updateTitle': 'Update “Session cleanup”',
      'version.updateSource': 'Remote source',
      'version.updateSourceValue': 'GitHub main',
      'version.updatePackage': 'Release artifact',
      'version.updateNotes': 'What’s new in v{version}',
      'version.updateManualTitle': 'How to update',
      'version.updateManual': 'DSH’s native update flow only covers npm registry installs and Git installs pinned to a full commit. This plugin is currently installed from local source or a GitHub shorthand, so this page never replaces files by itself.',
      'version.updateManualSteps': 'Pull the latest source in the plugin directory (git pull), then disable and re-enable the plugin in DSH; or reinstall it from Plugins → Add plugin.',
      'version.openReleases': 'Open GitHub Releases',
      'version.unknownNotes': 'See GitHub Releases for what changed in v{version}.',
      'hub.badge.remote': 'Remote plugin',
      'hub.badge.local': 'Local source',
      'hub.badge.disabled': 'Disabled',
      'hub.action.upgrade': 'Upgrade to {version}',
      'hub.action.disable': 'Disable plugin',
      'hub.action.enable': 'Enable plugin',
      'hub.action.more': 'More actions',
      'hub.tab.settings': 'Settings',
      'hub.tab.overview': 'Overview',
      'hub.menu.recheck': 'Check for updates',
      'hub.menu.changelog': 'Changelog',
      'hub.menu.github': 'View GitHub repository',
      'hub.menu.uninstall': 'Uninstall plugin',
      'hub.banner.disabled': 'This plugin is disabled. Its sidebar entry and background cleanup tasks are paused. Enable it to edit settings again.',
      'hub.banner.reenabled': 'Plugin enabled',
      'hub.banner.busy': 'Working…',
      'hub.banner.failed': 'The action failed: {reason}',
      'hub.uninstall.title': 'Uninstall “Session cleanup”?',
      'hub.uninstall.desc': 'Uninstalling removes the sidebar entry, the sidebar migration menu and the related routes immediately.',
      'hub.uninstall.keep': 'Local session logs and recycle-bin files under ~/.dsh/trash/dsh-session-cleanup are kept and remain manageable after reinstalling.',
      'hub.uninstall.confirm': 'Uninstall',
      'hub.version.title': 'Version information',
      'hub.fact.current': 'Current version',
      'hub.fact.latest': 'Latest version',
      'hub.fact.install': 'Install mode',
      'hub.fact.channel': 'Release channel',
      'hub.fact.source': 'Code source',
      'hub.fact.package': 'Package',
      'hub.fact.author': 'Author',
      'hub.fact.license': 'License',
      'hub.fact.dshSupport': 'DSH support',
      'hub.fact.verified': 'Verified',
      'hub.fact.artifact': 'Package file',
      'hub.fact.localSource': 'Local source (link)',
      'hub.fact.remoteSource': 'Remote plugin',
      'hub.fact.channelGithub': 'GitHub',
      'hub.fact.channelLocal': 'Local development',
      'hub.overview.intro1': 'is the session management and disk cleanup plugin for DeepSeek Harness. DSH only archives sessions: the log file stays untouched. This plugin adds the real deletion layer:',
      'hub.overview.intro2': 'detach the registry via the official API',
      'hub.overview.intro3': 'move the log on the same volume into a recycle bin kept for 7 days, restore it any time, and sweep orphan log directories and projection caches. No need to quit the app or hand-edit',
      'hub.overview.tag.zero': 'Zero dependencies · pure ESM',
      'hub.overview.tag.noToken': 'No Agent tools · 0 runtime tokens',
      'hub.overview.tag.dsh': 'DSH >=0.2.2-rc.5',
      'hub.overview.tag.license': 'Apache-2.0',
      'hub.overview.core': 'Core capabilities',
      'hub.overview.feat1.k': 'Real deletion · restorable',
      'hub.overview.feat1.d': 'Detach the registry and atomically move the log to a recycle bin. Restore by batch within the retention window; permanent purge is allowed only after it expires.',
      'hub.overview.feat2.k': 'Cross-workspace migration',
      'hub.overview.feat2.d': 'Move sessions to another workspace from a context submenu or drag-and-drop. sessionId and log stay intact; a failure rolls back.',
      'hub.overview.feat3.k': 'Safety boundaries',
      'hub.overview.feat3.d': 'Block sessions with running tasks based on session-activity; every write route checks admission and same-origin.',
      'hub.overview.feat4.k': 'Cleanup panel and statistics',
      'hub.overview.feat4.d': 'Three layers of five cards on the left, session-status and space-analysis donuts, an 8-week activity heatmap and the session table.',
      'hub.overview.feat5.k': 'Orphan cleanup',
      'hub.overview.feat5.d': 'Unregistered orphan log directories go to the recycle bin first; projection caches without a matching log are removed directly.',
      'hub.overview.feat6.k': 'Multi-select and batch',
      'hub.overview.feat6.d': 'Five-column bidirectional sorting and live search; after selecting, reclaim or delete in batch, with counters on buttons and per-row pre-checks.',
      'hub.overview.ui.title': 'Interface overview',
      'hub.overview.ui.hint': 'Open from the “Session cleanup” sidebar entry',
      'hub.overview.ui.th1': 'Area',
      'hub.overview.ui.th2': 'What it does',
      'hub.overview.ui.r1.k': 'Metrics',
      'hub.overview.ui.r1.v': 'Reclaimable space now (share of total and segmented bar), recycle-bin and orphan entries, average per session, archived sessions',
      'hub.overview.ui.r2.k': 'Session status',
      'hub.overview.ui.r2.v': '96px donut + single-column vertical legend with inline counts; click a legend to filter the session table',
      'hub.overview.ui.r3.k': 'Space analysis',
      'hub.overview.ui.r3.v': 'Composition of session logs, projection caches, recycle bin and orphans, with hover linking',
      'hub.overview.ui.r4.k': 'Activity',
      'hub.overview.ui.r4.v': '8-week heatmap by default, switching between date / session / recycle-bin modes',
      'hub.overview.ui.r5.k': 'Session table',
      'hub.overview.ui.r5.v': 'Status filter, search, sort by title / workspace / size / status / last activity, pagination and row actions',
      'hub.overview.ui.r6.k': 'Sidebar context menu',
      'hub.overview.ui.r6.v': 'Session migration (submenu for ≤8 workspaces, search dialog above) and delete session',
      'hub.overview.ui.r7.k': 'Drag migration',
      'hub.overview.ui.r7.v': 'Drag one or several selected sessions to a target workspace; the drag ghost shows title and count',
      'hub.overview.state.title': 'Status rules',
      'hub.overview.state.hint': 'Based on session-activity, not on live residency',
      'hub.overview.state.th1': 'Status',
      'hub.overview.state.th2': 'Rule',
      'hub.overview.state.th3': 'Deletable',
      'hub.overview.state.r1.k': 'Deletable',
      'hub.overview.state.r1.v': 'Not resident in memory and no running task',
      'hub.overview.state.r1.a': 'Deletable',
      'hub.overview.state.r2.k': 'Archived',
      'hub.overview.state.r2.v': 'In the archive set; the log still occupies disk space',
      'hub.overview.state.r2.a': 'Deletable',
      'hub.overview.state.r3.k': 'Idle resident',
      'hub.overview.state.r3.v': 'Still in memory but currently without a running task',
      'hub.overview.state.r3.a': 'Deletable',
      'hub.overview.state.r4.k': 'Busy',
      'hub.overview.state.r4.v': 'Running turn / subagent / background job / schedule',
      'hub.overview.state.r4.a': 'Blocked',
      'hub.overview.state.r5.k': 'Not persisted',
      'hub.overview.state.r5.v': 'New and not yet written to a log; nothing to delete',
      'hub.overview.state.r5.a': 'Not deletable',
      'hub.overview.install.title': 'Install and data',
      'hub.overview.install.codeHead': 'Remote install source',
      'hub.overview.install.note1': 'Enter the address above in',
      'hub.overview.install.note2': ', or install it from the',
      'hub.overview.install.note3': 'catalog. After installing, the “Session cleanup” entry appears in the sidebar.',
      'hub.overview.data.dsh': 'Supported DSH',
      'hub.overview.data.dshValue': '>=0.2.2-rc.5 (verified 0.2.2-rc.5 · 0.3.0-rc.1 · 0.4.0-rc.1)',
      'hub.overview.data.platform': 'Platform',
      'hub.overview.data.platformValue': 'Web (tested on macOS)',
      'hub.overview.data.sessions': 'Sessions and recycle bin',
      'hub.overview.data.cache': 'Cache and registry',
      'hub.overview.data.boundary': 'Boundaries',
      'hub.overview.data.boundaryValue': 'attachments/ is excluded from statistics and never cleaned; cross-page select-all is limited by the Host to the current page',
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
      'op.migrate': '迁移',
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
      'result.unarchived': '已取消归档 {n} 个会话。',
      'search.placeholder': '搜索标题、工作区或路径…',
      'section.space': '空间分析',
      'section.status': '会话状态',
      'settings.allowRunning': '允许删除运行中',
      'settings.allowRunning.desc': '关闭时，有任务在跑的会话会被拒绝',
      'settings.allowRunning.hint': '不建议开启',
      'settings.autoSweep': '启动时自动清理',
      'settings.autoSweep.desc': '每次打开 DSH 清一次孤儿',
      'settings.autoSweep.hint': '只清孤儿，不碰真实会话',
      'settings.location': '回收站位置',
      'settings.location.hint': '与日志同卷，移动是原子 rename，不产生拷贝。',
      'settings.pageSize': '每页条数',
      'settings.pageSize.hint': '会话列表每页显示多少条',
      'settings.retention': '回收站保留',
      'settings.retention.hint': '到期后才允许永久删除',
      'settings.retention.unit': '天。设为 0 表示随时可删除，不推荐。',
      'sort.hint': '点击排序，再次点击切换方向',
      'space.cache': '投影缓存',
      'space.log': '会话日志',
      'space.orphan': '孤儿残留',
      'space.trash': '回收站',
      'space.total': '总占用',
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
      'status.count': '{n} 个',
      'activity.activeDays': '{n} 个活跃日',
      'activity.byDate': '按日期',
      'activity.sessions': '会话',
      'activity.trash': '回收站',
      'activity.filterDate': '按日期筛选',
      'activity.weekday.mon': '星期一',
      'activity.weekday.wed': '星期三',
      'activity.weekday.fri': '星期五',
      'activity.tip': '{date} · {n} 个会话',
      'activity.less': '少',
      'activity.more': '多',
      'section.activity': '活跃度',
      'stat.average': '单会话均值',
      'stat.averageTitle': '单会话均值',
      'stat.average.sub': '{n} 个会话',
      'stat.managed': '可管理占用',
      'stat.managed.sub': '日志+缓存+回收站 · 可回收 {reclaim}',
      'stat.reclaim': '立即可回收空间',
      'stat.reclaim.sub': '回收站 {trash} + 孤儿残留 {orphan}',
      'stat.reclaim.share': '占总占用 {percent}%',
      'stat.trash.value': '{n} 项 · {size}',
      'stat.trash.sub': '{busy} 个有任务 · 可清空',
      'stat.trash.subWarn': '{busy} 个有任务 · 需确认',
      'stat.trash.subEmpty': '暂无待清理批次',
      'stat.trash.subBatches': '可清空 {expired} 批 · 保留中 {waiting} 批',
      'trash.batchMeta': '{n} 项 · {size}',
      'trash.purgeOne': '清空',
      'stat.orphan.healthy': '健康',
      'stat.orphan.attention': '待清理',
      'stat.average.formula': '（日志+缓存）÷ {n}',
      'stat.archived': '已归档会话',
      'stat.archived.value': '{n} 个',
      'stat.archived.sub': '空闲驻留 {n} 个',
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
      'purge.metaMany': '{n} 个会话 · {size}',
      'purge.more': '还有 {n} 个',
      'action.deleteMany': '删除 {n} 个',
      'hint.multiPick': '选中多行后，点任意一行的操作会对整批生效。',
      'menu.migrate': '会话迁移',
      'menu.deleteSession': '删除会话',
      'toast.migrated': '已迁移 {n} 个会话至「{title}」',
      'toast.undo': '撤销',
      'toast.undoDone': '已还原 {n} 个会话',
      'toast.undoFailed': '撤销失败',
      'toast.busyBlocked': '{n} 个会话有执行中任务，已拦截',
      'toast.migrateFailed': '{n} 个会话迁移失败',
      'toast.deleted': '已将 {n} 个会话移入回收站',
      'toast.deleteFailed': '删除失败',
      'toast.purged': '已永久删除 {n} 个会话',
      'picker.title': '迁移会话',
      'picker.meta': '已选 {n} 个会话',
      'picker.search': '搜索工作区…',
      'picker.empty': '没有匹配的工作区。',
      'picker.current': '当前',
      'direct.title': '直接删除会话',
      'direct.confirm': '永久删除',
      'direct.warning': '直接删除模式会跳过回收站，此操作不可恢复。',
      'direct.desc': '{n} 个会话 · {size}',
      'settings.directDelete': '直接删除模式',
      'settings.directDelete.hint': '侧栏删除会话时弹出红色确认框并跳过回收站',
      'settings.group.general': '常规',
      'settings.group.automation': '自动化',
      'settings.group.danger': '危险操作',
      'settings.copy': '复制',
      'settings.copied': '已复制',
      'settings.saved': '已保存',
      'settings.saveFailed': '保存失败',
      'settings.loading': '正在读取设置…',
      'settings.unavailable': '当前部署没有提供这个插件的设置。',
      'settings.readOnly': '当前部署的设置为只读。',
      'settings.retentionWarn': '设为 0 表示随时可永久删除，不推荐',
      'settings.directDeleteAlert': '已开启直接删除模式：删除操作将直接移除日志目录，不会写入回收站 manifest，也无法还原。',
      'settings.reset': '恢复默认',
      'settings.pageSize.unit': '{n} 条',
      'settings.retention.unitShort': '天',
      'settings.autoSave': '改动会立即保存',
      'settings.nativeHint': '请在「插件」中找到「会话清理」的详情页修改设置：设置表单已迁到 DSH 原生插件详情页。',
      'settings.more': '更多操作',
      'drag.drop': '释放以迁移到「{title}」',
      'drag.forbidden': '不能迁移到这里',
      'drag.badge': '已选 {n} 个会话',
      'drag.single': '1 个会话',
      'version.title': '版本详情',
      'version.subtitle': '从 GitHub main 分支读取最新版本，不会修改本地文件。',
      'version.check': '检查更新',
      'version.checking': '检查中…',
      'version.recheck': '重新检查',
      'version.checkingSub': '正在读取 GitHub main 分支的 package.json…',
      'version.lastChecked': '上次检查于 {time}',
      'version.upToDate': '当前已是最新版本',
      'version.aheadNote': '远端 main 为 v{version}（本地版本较新）',
      'version.updateAvailable': '有新版本 v{version} 可用',
      'version.checkFailed': '检查更新失败',
      'version.checkFailedSub': '请检查网络连接后重试。',
      'version.viewUpdate': '查看更新 v{version}',
      'version.fact.latest': '远端最新版本',
      'version.fact.author': '作者',
      'version.fact.license': '开源协议',
      'version.fact.dshSupport': 'DSH 支持',
      'version.fact.verified': '已验证',
      'version.fact.artifact': '发布包',
      'version.github': 'GitHub 仓库',
      'version.changelog': '更新日志',
      'version.latestTag': '最新',
      'version.updateTitle': '更新「会话清理」',
      'version.updateSource': '远端来源',
      'version.updateSourceValue': 'GitHub main',
      'version.updatePackage': '发布包',
      'version.updateNotes': 'v{version} 更新摘要',
      'version.updateManualTitle': '更新方式',
      'version.updateManual': 'DSH 原生升级只覆盖 npm registry 安装与固定完整 commit 的 Git 安装；本插件当前是本地源码或 GitHub 简写安装，本页不会自行替换文件。',
      'version.updateManualSteps': '在插件源码目录拉取最新代码（git pull），然后在 DSH 中停用再启用插件；或在「插件 → 添加插件」中重新安装。',
      'version.openReleases': '打开 GitHub Releases',
      'version.unknownNotes': '请前往 GitHub Releases 查看 v{version} 的更新说明。',
      'hub.badge.remote': '远程插件',
      'hub.badge.local': '本地源码',
      'hub.badge.disabled': '已停用',
      'hub.action.upgrade': '升级到 {version}',
      'hub.action.disable': '停用插件',
      'hub.action.enable': '启用插件',
      'hub.action.more': '更多操作',
      'hub.tab.settings': '设置',
      'hub.tab.overview': '概述',
      'hub.menu.recheck': '检查更新',
      'hub.menu.changelog': '更新日志',
      'hub.menu.github': '查看 GitHub 仓库',
      'hub.menu.uninstall': '卸载插件',
      'hub.banner.disabled': '插件当前已停用，侧栏入口与后台清理任务已暂停。启用后可继续修改设置。',
      'hub.banner.reenabled': '插件已启用',
      'hub.banner.busy': '处理中…',
      'hub.banner.failed': '操作失败：{reason}',
      'hub.uninstall.title': '卸载「会话清理」？',
      'hub.uninstall.desc': '卸载后侧栏「会话清理」入口、右键迁移菜单与相关路由会立即移除。',
      'hub.uninstall.keep': '本地会话日志与 ~/.dsh/trash/dsh-session-cleanup 中的回收站文件不会被删除，重新安装后可继续管理。',
      'hub.uninstall.confirm': '卸载',
      'hub.version.title': '版本信息',
      'hub.fact.current': '当前版本',
      'hub.fact.latest': '最新版本',
      'hub.fact.install': '安装方式',
      'hub.fact.channel': '发布渠道',
      'hub.fact.source': '代码来源',
      'hub.fact.package': '包名',
      'hub.fact.author': '作者',
      'hub.fact.license': '开源协议',
      'hub.fact.dshSupport': 'DSH 支持',
      'hub.fact.verified': '已验证',
      'hub.fact.artifact': '发布包',
      'hub.fact.localSource': '本地源码（link）',
      'hub.fact.remoteSource': '远程插件',
      'hub.fact.channelGithub': 'GitHub',
      'hub.fact.channelLocal': '本地开发',
      'hub.overview.intro1': '是面向 DeepSeek Harness 的会话管理与磁盘清理插件。DSH 只提供归档：日志字节原封不动；本插件补上真正的删除层：',
      'hub.overview.intro2': '通过官方 API 热解绑注册表',
      'hub.overview.intro3': '，将日志同卷 rename 进保留 7 天的回收站，可随时还原，并清理孤儿日志目录与投影缓存。全程无需退出应用，也无需手改',
      'hub.overview.tag.zero': '零依赖 · 纯 ESM',
      'hub.overview.tag.noToken': '不注册 Agent 工具 · 运行期 0 token',
      'hub.overview.tag.dsh': 'DSH >=0.2.2-rc.5',
      'hub.overview.tag.license': 'Apache-2.0',
      'hub.overview.core': '核心能力',
      'hub.overview.feat1.k': '真删除 · 可还原',
      'hub.overview.feat1.d': '解绑注册表并原子移入回收站，保留期内支持按批次还原；到期后才允许永久清空。',
      'hub.overview.feat2.k': '跨工作区迁移',
      'hub.overview.feat2.d': '右键子菜单或拖拽会话至目标工作区，保持 sessionId 与日志不变，失败自动回滚。',
      'hub.overview.feat3.k': '安全边界',
      'hub.overview.feat3.d': '基于 session-activity 拦截运行中会话；所有写接口校验鉴权与同源。',
      'hub.overview.feat4.k': '清理面板与统计',
      'hub.overview.feat4.d': '左侧 3 层 5 卡指标、会话状态与空间分析环形图、8 周活跃度热力图与会话表。',
      'hub.overview.feat5.k': '孤儿清理',
      'hub.overview.feat5.d': '未注册的孤儿日志目录先进回收站；无对应日志的投影缓存直接清除。',
      'hub.overview.feat6.k': '多选与批量',
      'hub.overview.feat6.d': '5 列双向排序与实时搜索；多选后批量回收或删除，按钮带角标并逐条预检。',
      'hub.overview.ui.title': '界面一览',
      'hub.overview.ui.hint': '按侧栏「会话清理」入口打开',
      'hub.overview.ui.th1': '区域',
      'hub.overview.ui.th2': '作用',
      'hub.overview.ui.r1.k': '指标区',
      'hub.overview.ui.r1.v': '立即可回收空间（占总占用与分段进度条）、回收站与孤儿残留入口、单会话均值、已归档会话',
      'hub.overview.ui.r2.k': '会话状态',
      'hub.overview.ui.r2.v': '96px 环形图 + 单列纵向图例与内联数量，点击图例筛选会话表',
      'hub.overview.ui.r3.k': '空间分析',
      'hub.overview.ui.r3.v': '会话日志、投影缓存、回收站、孤儿残留的占用构成，支持悬停联动',
      'hub.overview.ui.r4.k': '活跃度',
      'hub.overview.ui.r4.v': '默认最近 8 周热力图，按日期 / 会话 / 回收站三种模式切换',
      'hub.overview.ui.r5.k': '会话表',
      'hub.overview.ui.r5.v': '状态筛选、搜索、按标题 / 工作区 / 大小 / 状态 / 最近活动排序、分页与行内操作',
      'hub.overview.ui.r6.k': '侧栏右键菜单',
      'hub.overview.ui.r6.v': '会话迁移（≤8 个工作区为子菜单，>8 个为搜索弹窗）与删除会话',
      'hub.overview.ui.r7.k': '拖拽迁移',
      'hub.overview.ui.r7.v': '单条或多选批量拖到目标工作区，Drag Ghost 显示标题与数量',
      'hub.overview.state.title': '状态判定',
      'hub.overview.state.hint': '依据 session-activity，不看 live 驻留',
      'hub.overview.state.th1': '状态',
      'hub.overview.state.th2': '判定说明',
      'hub.overview.state.th3': '可删除',
      'hub.overview.state.r1.k': '可删除',
      'hub.overview.state.r1.v': '不在内存驻留且无运行中任务',
      'hub.overview.state.r1.a': '可删',
      'hub.overview.state.r2.k': '已归档',
      'hub.overview.state.r2.v': '在归档集合中，日志仍占磁盘空间',
      'hub.overview.state.r2.a': '可删',
      'hub.overview.state.r3.k': '空闲驻留',
      'hub.overview.state.r3.v': '仍在内存中但当前没有运行中任务',
      'hub.overview.state.r3.a': '可删',
      'hub.overview.state.r4.k': '有任务',
      'hub.overview.state.r4.v': '存在运行中轮次 / 子代理 / 后台任务 / 定时任务',
      'hub.overview.state.r4.a': '拦截',
      'hub.overview.state.r5.k': '未落盘',
      'hub.overview.state.r5.v': '新建后尚未写入日志，无可删内容',
      'hub.overview.state.r5.a': '不可删',
      'hub.overview.install.title': '安装与数据',
      'hub.overview.install.codeHead': '远程安装源',
      'hub.overview.install.note1': '在',
      'hub.overview.install.note2': '中输入上述地址，或从',
      'hub.overview.install.note3': '目录安装。安装后侧栏出现「会话清理」入口。',
      'hub.overview.data.dsh': '支持 DSH',
      'hub.overview.data.dshValue': '>=0.2.2-rc.5（已验证 0.2.2-rc.5 · 0.3.0-rc.1 · 0.4.0-rc.1）',
      'hub.overview.data.platform': '运行平台',
      'hub.overview.data.platformValue': 'Web（macOS 实测）',
      'hub.overview.data.sessions': '会话与回收站',
      'hub.overview.data.cache': '缓存与注册表',
      'hub.overview.data.boundary': '边界说明',
      'hub.overview.data.boundaryValue': 'attachments/ 不纳入统计且不会被清理；跨页全选受宿主限制仅作用于当前页',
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
        for (const listener of [...hubSectionListeners]) {
          try {
            listener()
          } catch {}
        }
      },
    }

    const hubSectionListeners = new Set()
    const hubSectionEmit = () => {
      for (const listener of [...hubSectionListeners]) {
        try { listener() } catch {}
      }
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

    function ActivityIcon() {
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { flex: '0 0 auto' },
      },
      h('path', { d: 'M4.2 15.5a8.2 8.2 0 1 1 15.6 0' }),
      h('path', { d: 'M12 15.2l4.3-4.4' }),
      h('circle', { cx: 12, cy: 15.2, r: 1.2, fill: 'currentColor', stroke: 'none' }))
    }

    function StatusIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { flex: '0 0 auto' },
      },
      h('circle', { cx: 6, cy: 7, r: 2 }),
      h('circle', { cx: 6, cy: 12, r: 2 }),
      h('circle', { cx: 6, cy: 17, r: 2 }),
      h('path', { d: 'M11 7h9' }),
      h('path', { d: 'M11 12h9' }),
      h('path', { d: 'M11 17h9' }))
    }

    function SpaceIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { flex: '0 0 auto' },
      },
      h('rect', { x: 3, y: 4, width: 18, height: 7, rx: 2 }),
      h('rect', { x: 3, y: 13, width: 18, height: 7, rx: 2 }),
      h('path', { d: 'M7 7.5h.01' }),
      h('path', { d: 'M7 16.5h.01' }))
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
            if (next && next.preferences) prefsStore.hydrate(next.preferences)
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

    /* ------------------------------------------------------ 共享状态 */

    let clientContext = null

    const selectionStore = (() => {
      let ids = new Set()
      let sessions = []
      const listeners = new Set()
      const emit = () => {
        for (const listener of [...listeners]) {
          try { listener() } catch {}
        }
      }
      return {
        get() { return { ids, sessions } },
        setIds(next) {
          const candidate = [...next]
          if (candidate.length === ids.size && candidate.every((id) => ids.has(id))) return
          ids = new Set(candidate)
          emit()
        },
        setSessions(next) { sessions = Array.isArray(next) ? next : []; emit() },
        clear() { if (ids.size === 0) return; ids = new Set(); emit() },
        remove(list) {
          const next = new Set(ids)
          let changed = false
          for (const id of list) if (next.delete(String(id))) changed = true
          if (!changed) return
          ids = next
          emit()
        },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      }
    })()

    function useSelectionStore() {
      const [snapshot, setSnapshot] = useState(() => selectionStore.get())
      useEffect(() => selectionStore.subscribe(() => setSnapshot(selectionStore.get())), [])
      return snapshot
    }

    const prefsStore = (() => {
      // 默认值：Host 的 inventory.preferences 回来后会被覆盖。
      let prefs = { directDelete: false, pageSize: 10, retentionDays: 7, autoSweep: true, allowRunning: false }
      const listeners = new Set()
      const emit = () => { for (const listener of [...listeners]) { try { listener() } catch {} } }
      return {
        get() { return prefs },
        set(patch) { prefs = { ...prefs, ...patch }; emit() },
        /** 从 Host 盘点结果同步偏好（直接删除模式、每页条数等）。 */
        hydrate(next) {
          if (!next || typeof next !== 'object') return
          const merged = { ...prefs }
          let changed = false
          for (const key of ['directDelete', 'pageSize', 'retentionDays', 'autoSweep', 'allowRunning']) {
            if (next[key] !== undefined && merged[key] !== next[key]) { merged[key] = next[key]; changed = true }
          }
          if (changed) { prefs = merged; emit() }
        },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      }
    })()

    function usePrefsStore() {
      const [snapshot, setSnapshot] = useState(() => prefsStore.get())
      useEffect(() => prefsStore.subscribe(() => setSnapshot(prefsStore.get())), [])
      return snapshot
    }

    const uiStore = (() => {
      let state = { picker: null, confirmDelete: null, toast: null }
      const listeners = new Set()
      const set = (patch) => {
        state = { ...state, ...patch }
        for (const listener of [...listeners]) { try { listener() } catch {} }
      }
      return {
        get() { return state },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        openPicker(payload) { set({ picker: payload }) },
        closePicker() { set({ picker: null }) },
        openConfirmDelete(payload) { set({ confirmDelete: payload }) },
        closeConfirmDelete() { set({ confirmDelete: null }) },
        toast(next) { set({ toast: next }) },
        clearToast() { set({ toast: null }) },
      }
    })()

    function useUiStore() {
      const [snapshot, setSnapshot] = useState(() => uiStore.get())
      useEffect(() => uiStore.subscribe(() => setSnapshot(uiStore.get())), [])
      return snapshot
    }

    const panelStore = (() => {
      let mounted = 0
      const listeners = new Set()
      const notify = () => {
        for (const listener of [...listeners]) { try { listener() } catch {} }
      }
      return {
        get() { return mounted > 0 },
        mount() { mounted += 1; notify() },
        unmount() { mounted = Math.max(0, mounted - 1); notify() },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      }
    })()

    function usePanelOpen() {
      const [open, setOpen] = useState(() => panelStore.get())
      useEffect(() => panelStore.subscribe(() => setOpen(panelStore.get())), [])
      return open
    }

    const refreshBus = (() => {
      let revision = 0
      const listeners = new Set()
      return {
        get() { return revision },
        bump() {
          revision += 1
          for (const listener of [...listeners]) { try { listener() } catch {} }
        },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      }
    })()

    function useRefreshRevision() {
      const [revision, setRevision] = useState(() => refreshBus.get())
      useEffect(() => refreshBus.subscribe(() => setRevision(refreshBus.get())), [])
      return revision
    }

    let toastSeq = 0
    function showToast(text, tone = 'ok', action = null) {
      uiStore.toast({ id: ++toastSeq, text, tone, action })
    }

    function getContextMenus() {
      try {
        return clientContext && typeof clientContext.get === 'function'
          ? clientContext.get('contextMenus')
          : undefined
      } catch {
        return undefined
      }
    }

    function getWorkspaceSnapshot() {
      try {
        const service = clientContext && typeof clientContext.get === 'function'
          ? clientContext.get('workspaces')
          : undefined
        return service && service.list && typeof service.list.getSnapshot === 'function'
          ? service.list.getSnapshot()
          : null
      } catch {
        return null
      }
    }

    function useWorkspaceSnapshot() {
      const [snapshot, setSnapshot] = useState(() => getWorkspaceSnapshot())
      useEffect(() => {
        let unsubscribe = null
        let timer = null
        const attach = () => {
          try {
            const service = clientContext && typeof clientContext.get === 'function'
              ? clientContext.get('workspaces')
              : undefined
            const source = service && service.list
            if (source && typeof source.subscribe === 'function') {
              unsubscribe = source.subscribe(() => setSnapshot(getWorkspaceSnapshot()))
              setSnapshot(getWorkspaceSnapshot())
              return true
            }
          } catch {}
          return false
        }
        if (!attach()) {
          timer = setInterval(() => {
            if (attach()) { clearInterval(timer); timer = null }
          }, 500)
        }
        return () => {
          if (timer) clearInterval(timer)
          if (unsubscribe) unsubscribe()
        }
      }, [])
      return snapshot
    }

    function selectionIdsFor(sessionId) {
      const snapshot = selectionStore.get()
      return snapshot.ids.has(sessionId) && snapshot.ids.size > 1
        ? [...snapshot.ids]
        : [sessionId]
    }

    function workspaceForSession(items, sessionId) {
      return (items || []).find((workspace) => Array.isArray(workspace.sessionIds)
        && workspace.sessionIds.map(String).includes(String(sessionId)))
    }

    async function performMigrate(ids, targetWorkspaceId, targetTitle) {
      const cleanIds = [...new Set(ids.map(String).filter(Boolean))]
      if (cleanIds.length === 0) return
      try {
        const data = await postJson('migrate', { ids: cleanIds, targetWorkspaceId })
        const results = Array.isArray(data.results) ? data.results : []
        const done = results.filter((item) => item.ok)
        const busy = results.filter((item) => !item.ok && item.code === 'busy')
        const failed = results.filter((item) => !item.ok && item.code !== 'busy')
        const parts = []
        let action = null
        if (done.length > 0) {
          selectionStore.remove(done.map((item) => item.id))
          refreshBus.bump()
          const title = data.targetWorkspaceTitle || targetTitle || ''
          parts.push(t('toast.migrated', { n: done.length, title }))
          action = {
            label: t('toast.undo'),
            onClick: () => { void undoMigrate(done) },
          }
        }
        if (busy.length > 0) parts.push(t('toast.busyBlocked', { n: busy.length }))
        if (failed.length > 0) parts.push(t('toast.migrateFailed', { n: failed.length }))
        if (parts.length > 0) {
          const hasIssue = busy.length > 0 || failed.length > 0
          const tone = hasIssue ? (done.length > 0 ? 'warn' : 'error') : 'ok'
          showToast(parts.join(' · '), tone, action)
        }
      } catch (failure) {
        const suffix = failure && failure.code ? ` (${failure.code})` : ''
        showToast(t('toast.migrateFailed', { n: cleanIds.length }) + suffix, 'error')
      }
    }

    async function undoMigrate(doneResults) {
      const groups = new Map()
      for (const result of doneResults) {
        const snapshot = result && result.snapshot
        if (!snapshot || !snapshot.fromWorkspaceId) continue
        const key = String(snapshot.fromWorkspaceId)
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(String(result.id))
      }
      let restored = 0
      let failed = 0
      for (const [workspaceId, ids] of groups) {
        try {
          const data = await postJson('migrate', { ids, targetWorkspaceId: workspaceId })
          const ok = (data.results || []).filter((item) => item.ok).length
          restored += ok
          failed += ids.length - ok
        } catch {
          failed += ids.length
        }
      }
      refreshBus.bump()
      if (restored > 0) showToast(t('toast.undoDone', { n: restored }), failed > 0 ? 'warn' : 'ok')
      else showToast(t('toast.undoFailed'), 'error')
    }

    function performDeleteSessions(ids) {
      const cleanIds = [...new Set(ids.map(String).filter(Boolean))]
      if (cleanIds.length === 0) return
      if (prefsStore.get().directDelete) {
        uiStore.openConfirmDelete({ ids: cleanIds })
        return
      }
      void (async () => {
        try {
          const data = await postJson('delete', { ids: cleanIds })
          const results = Array.isArray(data.results) ? data.results : []
          const done = results.filter((item) => item.ok)
          const busy = results.filter((item) => !item.ok && item.code === 'busy')
          const parts = []
          if (done.length > 0) {
            selectionStore.remove(done.map((item) => item.id))
            refreshBus.bump()
            parts.push(t('toast.deleted', { n: done.length }))
          }
          if (busy.length > 0) parts.push(t('toast.busyBlocked', { n: busy.length }))
          if (parts.length === 0) {
            showToast(t('toast.deleteFailed'), 'error')
          } else {
            const tone = busy.length > 0 ? (done.length > 0 ? 'warn' : 'error') : 'ok'
            showToast(parts.join(' · '), tone)
          }
        } catch {
          showToast(t('toast.deleteFailed'), 'error')
        }
      })()
    }

    function buildSessionMenuActions(target) {
      const sessionId = String(target.sessionId)
      const ids = selectionIdsFor(sessionId)
      const snapshot = getWorkspaceSnapshot()
      const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
      const source = workspaceForSession(items, sessionId)
      const sourceId = source ? String(source.workspaceId) : null
      const actions = []
      const migrate = {
        id: 'migrate',
        label: t('menu.migrate'),
        icon: { key: 'workspace.fork' },
        separatorBefore: true,
      }
      if (items.length > 8) {
        migrate.run = () => { uiStore.openPicker({ ids, sourceWorkspaceId: sourceId }) }
      } else {
        migrate.children = items.map((workspace) => ({
          id: 'to-' + String(workspace.workspaceId),
          label: workspace.title || workspace.path || String(workspace.workspaceId),
          disabled: String(workspace.workspaceId) === sourceId,
          run: () => { void performMigrate(ids, String(workspace.workspaceId), workspace.title || workspace.path || '') },
        }))
        if (migrate.children.length === 0) migrate.disabled = true
      }
      actions.push(migrate)
      actions.push({
        id: 'delete-session',
        label: t('menu.deleteSession'),
        separatorBefore: true,
        icon: { key: 'workspace.delete' },
        run: () => { performDeleteSessions(ids) },
      })
      return actions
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

/* ------------------------------------------------- v1.2.2 左侧 3 层 5 卡 */
.sc-metric{
  appearance:none;font-family:inherit;text-align:left;color:var(--ink);
  border:1px solid transparent;border-radius:8px;background:var(--card);
  box-shadow:0 1px 3px rgba(16,24,40,.06),0 1px 2px rgba(16,24,40,.04);
  padding:6px 12px;display:flex;flex-direction:column;justify-content:center;gap:1px;
  min-width:0;cursor:default;
  transition:border-color .14s ease,background-color .14s ease,box-shadow .14s ease;
}
button.sc-metric{cursor:pointer}
button.sc-metric:hover{border-color:var(--line);box-shadow:0 2px 6px rgba(16,24,40,.08)}
.sc-metric--reclaim{grid-column:1 / -1;gap:4px;padding:8px 14px}
.sc-metric--plain,.sc-metric--entry{min-height:0}
.sc-metric-head{display:flex;align-items:center;gap:6px;min-width:0}
.sc-metric-k{
  font-size:12px;font-weight:600;line-height:1.35;color:var(--muted);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;
}
.sc-metric-right{margin-left:auto;display:flex;align-items:center;gap:6px;flex:0 0 auto}
.sc-metric-arrow{color:var(--faint);flex:0 0 auto;transition:color .14s ease,transform .14s ease}
button.sc-metric:hover .sc-metric-arrow{color:var(--muted);transform:translateX(1px)}
.sc-metric-v{
  font-size:17px;font-weight:600;letter-spacing:-.01em;line-height:1.15;
  font-variant-numeric:tabular-nums;color:var(--ink);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.sc-metric--reclaim .sc-metric-v{font-size:18px}
.sc-metric-v em{font-style:normal;font-size:12px;font-weight:520;color:var(--muted);letter-spacing:0;margin-left:2px}
.sc-metric-u{
  font-size:11px;color:var(--muted);line-height:1.45;
  font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.sc-metric--reclaim .sc-metric-u{white-space:normal;overflow:visible;text-overflow:clip}
.sc-metric-badge{
  font-size:10px;font-weight:600;line-height:1.5;padding:1px 7px;border-radius:999px;
  white-space:nowrap;font-variant-numeric:tabular-nums;
}
.sc-metric-badge--ok{color:var(--ok);background:var(--tint-ok)}
.sc-metric-badge--warn{color:var(--warn);background:var(--tint-warn)}
.sc-metric-badge--accent{color:var(--accent);background:var(--tint-accent)}
.sc-metric-badge--neutral{color:var(--muted);background:var(--sunk)}
.sc-metric--weak .sc-metric-v,.sc-metric--weak .sc-metric-k{opacity:.55}
.sc-metric-bar{display:flex;height:6px;border-radius:999px;background:var(--sunk);overflow:hidden;margin:0 0 1px}
.sc-metric-bar-trash{background:var(--warn)}
.sc-metric-bar-orphan{background:var(--accent)}
.sc-metric-subline{display:flex;align-items:center;gap:5px;min-width:0}
.sc-metric-dot{width:6px;height:6px;border-radius:50%;flex:0 0 auto}
@media (max-width:560px){
  .sc-metrics{grid-template-columns:minmax(0,1fr)}
  .sc-metric--reclaim{grid-column:auto}
}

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
.sc-sort-th{display:inline-flex;align-items:center;gap:4px}
.sc-sort-marks{display:inline-flex;flex-direction:column;gap:1px;margin-left:1px}
.sc-sort-mark{display:block;width:0;height:0;border-left:3px solid transparent;border-right:3px solid transparent;color:var(--faint);opacity:.45}
.sc-sort-mark--asc{border-bottom:4px solid currentColor}
.sc-sort-mark--desc{border-top:4px solid currentColor}
.sc-sort-mark--active{color:var(--accent);opacity:1}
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
  display:inline-flex;gap:5px;align-items:center;justify-content:center;
}
.sc-row-ops .sc-btn{height:22px;padding:0 7px;font-size:11px;min-width:44px;justify-content:center;white-space:nowrap}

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

/* ---------- 会话状态：参考 dsh-context Token 统计（环图 + 两列指标） ---------- */
.sc-status-title{display:flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}
.sc-status-title svg{color:var(--muted)}
.sc-status-body{display:grid;grid-template-columns:96px minmax(0,1fr);align-items:center;gap:14px;padding:1px 15px;min-width:0;flex:1 1 auto}
.sc-status-body>.sc-pie{flex:0 0 auto;margin:0}
.sc-status-body .sc-pie-v{font-size:16px;font-weight:700}
.sc-status-body .sc-pie-k{font-size:10px}
.sc-status-legend{
  display:flex;flex-direction:column;gap:4px;min-width:0;overflow:hidden;
  align-items:stretch;
}
.sc-status-row{
  appearance:none;border:0;background:transparent;color:var(--ink);font:inherit;
  text-align:left;cursor:pointer;min-width:0;display:flex;flex-direction:column;gap:1px;
  margin:0 -6px;padding:1px 6px;border-radius:6px;font-size:12px;
  transition:background-color .2s ease,opacity .2s ease;
}
.sc-status-row:hover,.sc-status-row:focus-visible{background:var(--hover);outline:none}
.sc-status-row--static{cursor:default}
.sc-status-row--on{background:var(--hover)}
.sc-status-row--dim{opacity:.55}
.sc-status-row--hover{background:color-mix(in srgb,var(--sc-row-color,var(--sc-accent)) 12%,transparent)}
.sc-status-legend--hover .sc-status-row:not(.sc-status-row--hover):not(.sc-status-row--dim){opacity:.55}
.sc-status-main{display:flex;align-items:center;gap:6px;min-width:0}
.sc-status-dot{width:8px;height:8px;border-radius:2px;flex:0 0 auto;transition:transform .2s ease}
.sc-status-row--hover .sc-status-dot{transform:scale(1.2)}
.sc-status-label{flex:1 1 auto;min-width:0;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-status-row--inline .sc-status-label{flex:0 1 auto}
.sc-status-inline-sub{
  flex:0 0 auto;margin-left:2px;color:var(--muted);font-size:10.5px;font-weight:400;
  line-height:1.25;white-space:nowrap;font-variant-numeric:tabular-nums;
}
.sc-status-pct{flex:0 0 auto;min-width:34px;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.sc-status-row--inline .sc-status-pct{margin-left:auto}
.sc-status-sub{
  color:var(--muted);font-size:11px;line-height:1.3;margin-left:14px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;
}
@media (max-width:760px){
  .sc-status-body{grid-template-columns:minmax(0,1fr);justify-items:center}
  .sc-status-legend{width:100%}
}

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
.sc-trash-list{
  border:1px solid var(--hair);border-radius:10px;overflow:auto;max-height:240px;
}
.sc-trash-row{display:flex;align-items:center;gap:10px;padding:7px 11px;border-bottom:1px solid var(--hair);min-width:0}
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

/* ---------- SVG 环形图（对齐 dsh-context 的 donut） ---------- */
.sc-ring{position:relative;flex:0 0 auto}
.sc-ring svg{display:block;overflow:visible}
.sc-ring-track{stroke:color-mix(in srgb,var(--muted) 18%,transparent)}
.sc-ring-seg{
  animation:sc-ring-in .45s cubic-bezier(.4,0,.2,1) calc(var(--sc-i,0) * 50ms) backwards;
  transform-origin:21px 21px;transform-box:view-box;transform:translate(0);
  transition:opacity .2s ease,transform .28s cubic-bezier(.22,1.25,.36,1),stroke-width .22s ease,filter .2s ease;
}
.sc-ring--dim .sc-ring-seg{opacity:.35}
.sc-ring--dim .sc-ring-seg--on{
  opacity:1;transform:translate(var(--sc-pop-x,0),var(--sc-pop-y,0));
  stroke-width:5.4px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.24));
}
@keyframes sc-ring-in{0%{stroke-dasharray:0 100}}
@media (prefers-reduced-motion:reduce){
  .sc-ring-seg{animation:none;transition:none}
}
.sc-ring-center{
  position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:1px;padding:0 7px;text-align:center;pointer-events:none;box-sizing:border-box;
}
.sc-ring-center b{
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;
  line-height:1.15;font-weight:700;font-variant-numeric:tabular-nums;
}
.sc-ring-center span{color:var(--muted);white-space:nowrap;line-height:1.15}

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
@media (min-width:1081px){
  .sc-grid3{height:270px}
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
  grid-template-rows:auto minmax(0,1fr) minmax(0,1fr);
  gap:8px;min-width:0;
}

/* 中间两图上下排 */
.sc-charts{display:flex;flex-direction:column;gap:10px;min-width:0}
.sc-charts>.sc-card{flex:1 1 0;display:flex;flex-direction:column;min-width:0;min-height:0}
.sc-charts>.sc-card>.sc-card-h{padding-top:3px;padding-bottom:3px}
.sc-charts>.sc-card>.sc-figure{flex:1 1 auto}

/* ---------- 热力图 ---------- */
.sc-card--heat{display:flex;flex-direction:column;min-width:0}
.sc-heat-head{padding:10px 14px;gap:8px;flex-wrap:wrap}
.sc-heat-title{display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}
.sc-heat-title svg{color:var(--muted)}
.sc-heat-title .sc-card-t{font-size:14px;font-weight:650}
.sc-heat-ctl{display:flex;align-items:center;gap:6px;margin-left:auto;flex-wrap:wrap}
.sc-heat-hint{font-size:12px;color:var(--muted);white-space:nowrap}
.sc-heat-modes{
  display:inline-flex;align-items:center;padding:1px;gap:2px;
  background:var(--sunk);border:1px solid var(--line);border-radius:6px;
}
.sc-heat-modes button{
  appearance:none;border:0;background:transparent;color:var(--muted);
  font:inherit;font-size:11px;line-height:1;padding:3px 8px;border-radius:5px;
  cursor:pointer;white-space:nowrap;transition:background-color .14s ease,color .14s ease;
}
.sc-heat-modes button:hover{background:var(--hover);color:var(--ink)}
.sc-heat-modes button[aria-pressed="true"]{background:var(--ink);color:var(--page);font-weight:600;box-shadow:none}
.sc-heat-body{
  padding:10px 14px 12px;display:flex;flex-direction:column;
  flex:1 1 auto;justify-content:center;min-height:0;
}
.sc-heat-wrap{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}
.sc-heat{display:flex;flex:1 1 auto;align-items:center;justify-content:center;gap:8px;min-width:0}
.sc-heat-wds,.sc-heat-col{padding-top:18px}
.sc-heat-wds{display:flex;flex-direction:column;gap:3px;flex:0 0 auto}
.sc-heat-wd{
  height:20px;display:flex;align-items:center;justify-content:center;
  flex:0 0 auto;color:var(--muted);font-size:10px;white-space:nowrap;text-align:center;
}
.sc-heat-cols{display:flex;gap:3px;min-width:0}
.sc-heat-col{display:flex;flex-direction:column;gap:3px;position:relative;flex:0 0 auto}
.sc-heat-mon{
  position:absolute;top:0;left:0;color:var(--muted);font-size:10px;line-height:18px;
  white-space:nowrap;
}
.sc-heat-cell{
  box-sizing:border-box;display:block;width:20px;height:20px;padding:0;border:0;
  border-radius:20%;background:var(--dsw-alias-bg-layer-2,var(--sunk));
  cursor:default;flex:0 0 auto;
}
.sc-heat-future{background:transparent}
.sc-heat-cell[data-level="0"]{background:color-mix(in srgb,var(--muted,var(--dsw-alias-label-secondary)) 16%,transparent)}
.sc-heat-cell[data-level="1"]{background:color-mix(in srgb,var(--sc-accent) 28%,transparent)}
.sc-heat-cell[data-level="2"]{background:color-mix(in srgb,var(--sc-accent) 50%,transparent)}
.sc-heat-cell[data-level="3"]{background:color-mix(in srgb,var(--sc-accent) 72%,transparent)}
.sc-heat-cell[data-level="4"]{background:color-mix(in srgb,var(--sc-accent) 92%,transparent)}
button.sc-heat-cell{cursor:pointer}
button.sc-heat-cell:hover{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--sc-accent) 70%,transparent)}
button.sc-heat-cell[aria-pressed="true"]{box-shadow:0 0 0 2px var(--ink)}
.sc-heat-legend{display:flex;align-items:center;justify-content:flex-end;gap:2px;padding-top:6px}
.sc-heat-legend>.sc-heat-cell{width:10px;height:10px;border-radius:20%;flex:0 0 10px}
.sc-heat-key{color:var(--muted);font-size:10px;margin:0 2px}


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


/* 插件设置：紧凑布局 */
.sc-modal--compact .sc-modal-h{padding:10px 14px 8px}
.sc-modal--compact .sc-modal-b{padding:8px 14px 10px;gap:6px}
.sc-modal--compact .sc-modal-f{padding:8px 14px}
.sc-modal--compact .sc-field{gap:10px}
.sc-modal--compact .sc-field-l{flex:0 0 108px;font-size:12px;padding-top:0;line-height:1.3}
.sc-modal--compact .sc-field-l small{font-size:10px;margin-top:0;line-height:1.25}
.sc-modal--compact .sc-field-c{gap:3px}
.sc-modal--compact .sc-input{height:26px;padding:0 8px;font-size:12px;border-radius:7px}
.sc-modal--compact .sc-help{font-size:10px;line-height:1.3}
.sc-modal--compact .sc-seg{padding:1px}
.sc-modal--compact .sc-seg button{padding:4px 9px;font-size:11.5px}
.sc-modal--compact .sc-switch{width:34px;height:20px}
.sc-modal--compact .sc-switch::after{width:14px;height:14px}
.sc-modal--compact .sc-switch[aria-checked="true"]::after{transform:translateX(14px)}
.sc-modal--compact .sc-about{margin-top:0;padding-top:6px}
.sc-modal--compact .sc-about-h{font-size:10.5px;margin-bottom:3px}
.sc-modal--compact .sc-about-list{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:14px;
}
.sc-modal--compact .sc-about-row{padding:1px 0;gap:6px;font-size:11px;line-height:15px}
.sc-modal--compact .sc-about-row>dt{flex:0 0 72px;font-size:10.5px}
.sc-modal--compact .sc-about-row code{font-size:10.5px;padding:0 4px}

/* 批量操作的按钮角标：显示本次会作用多少条 */
.sc-row-ops .sc-btn-n{
  margin-left:3px;padding:0 3px;border-radius:4px;
  font-size:9.5px;line-height:1.5;font-weight:600;
  background:rgba(255,255,255,.28);
}
.sc-row-ops .sc-btn--ghost .sc-btn-n{background:var(--sunk);color:var(--muted)}


/* ==========================================================================
   v1.2.5 插件设置页（DSH 原生插件详情 → 设置）
   参考 design/settings-center.html：单列表单、无辅助小字、只在风险状态出提示。
   所有选择器限定在 .sc-set 内，避免影响宿主页面；颜色全部用宿主 token。
   ========================================================================== */
.sc-set{
  font-family:var(--dsw-font-family-ui,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",system-ui,sans-serif);
  font-size:13px;line-height:1.45;color:var(--dsw-alias-label-primary);
  --ss-ink:var(--dsw-alias-label-primary);
  --ss-muted:var(--dsw-alias-label-secondary);
  --ss-faint:var(--dsw-alias-label-tertiary);
  --ss-line:var(--dsw-alias-border-l2);
  --ss-hair:var(--dsw-alias-border-l1);
  --ss-sunk:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-2));
  --ss-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--ss-ink) 5%,transparent));
  --ss-accent:var(--dsw-alias-state-business-primary,rgb(37,99,235));
  --ss-danger:var(--dsw-alias-state-error-primary);
  --ss-ok:var(--dsw-alias-state-success-primary);
  --ss-warn:var(--dsw-alias-state-warn-primary);
}
.sc-set *,.sc-set *::before,.sc-set *::after{box-sizing:border-box}
.sc-set button{font-family:inherit;font-size:inherit}
.sc-set :focus-visible{outline:2px solid var(--ss-accent);outline-offset:2px;border-radius:4px}
.sc-set-group{padding:0 0 6px}
.sc-set-group + .sc-set-group{
  border-top:1px solid var(--ss-hair);
  margin-top:16px;padding-top:16px;
}
.sc-set-title{
  margin:0 0 8px;font-size:14.5px;font-weight:620;letter-spacing:-.005em;line-height:1.4;
  display:flex;align-items:center;gap:7px;color:var(--ss-ink);
}
.sc-set-title--danger{color:var(--ss-danger)}
.sc-set-title svg{flex:none}
.sc-set-row{
  display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:9px 0;min-height:44px;
}
.sc-set-row + .sc-set-row{border-top:1px solid var(--ss-hair)}
.sc-set-row--stack{flex-direction:column;align-items:stretch;gap:8px}
.sc-set-label{flex:1 1 auto;min-width:0}
.sc-set-label b{display:block;font-size:13.5px;font-weight:500;color:var(--ss-ink);line-height:1.35}
.sc-set-warn{
  display:inline-block;margin-top:4px;font-size:11.5px;line-height:1.45;
  color:var(--ss-warn);
}
.sc-set-ctl{flex:0 0 auto;display:flex;align-items:center;gap:8px}

/* 数字步进器 */
.sc-set-num{
  display:inline-flex;align-items:center;height:32px;border-radius:16px;
  background:var(--ss-sunk);overflow:hidden;flex:none;
}
.sc-set-num button{
  appearance:none;border:0;background:transparent;width:30px;height:100%;cursor:pointer;
  color:var(--ss-muted);font-size:15px;line-height:1;
  transition:background-color .12s ease,color .12s ease;
}
.sc-set-num button:hover:not(:disabled){background:var(--ss-hover);color:var(--ss-ink)}
.sc-set-num button:disabled{opacity:.4;cursor:default}
.sc-set-num input{
  width:42px;height:100%;border:0;text-align:center;background:transparent;
  font-size:13px;font-weight:500;font-variant-numeric:tabular-nums;
  color:var(--ss-ink);outline:none;-moz-appearance:textfield;
}
.sc-set-num input::-webkit-outer-spin-button,.sc-set-num input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.sc-set-unit{font-size:11.5px;color:var(--ss-faint);padding-right:11px}

/* 胶囊下拉 */
.sc-set-pill{
  appearance:none;border:1px solid transparent;background:var(--ss-sunk);
  color:var(--ss-ink);cursor:pointer;height:32px;padding:0 12px;border-radius:16px;
  display:inline-flex;align-items:center;gap:8px;
  font-size:13px;font-weight:500;line-height:1;white-space:nowrap;
  transition:background-color .14s ease;
}
.sc-set-pill:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--ss-hover))}
.sc-set-pill:disabled{opacity:.5;cursor:default}
.sc-set-pill svg{color:var(--ss-muted);flex:none;transition:transform .14s ease}
.sc-set-pill[aria-expanded="true"] svg{transform:rotate(180deg)}
.sc-set-select{position:relative}
.sc-set-menu{
  position:absolute;top:calc(100% + 6px);right:0;z-index:40;min-width:116px;
  background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1));
  border:1px solid var(--dsw-alias-border-l2);border-radius:10px;padding:4px;
  box-shadow:0 12px 32px rgba(0,0,0,.16);
}
.sc-set-opt{
  appearance:none;border:0;background:transparent;cursor:pointer;width:100%;
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:7px 10px;border-radius:6px;font-size:12.5px;
  color:var(--dsw-alias-label-primary);text-align:left;
}
.sc-set-opt:hover{background:var(--dsw-alias-interactive-bg-hover,var(--ss-hover))}
.sc-set-opt[aria-selected="true"]{font-weight:600}
.sc-set-opt svg{opacity:0}
.sc-set-opt[aria-selected="true"] svg{opacity:1}

/* 只读路径 */
.sc-set-path{
  display:flex;align-items:center;gap:8px;
  padding:6px 8px 6px 11px;border-radius:9px;
  border:1px solid var(--ss-line);background:var(--dsw-alias-bg-layer-2);
}
.sc-set-path-val{
  flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size:12px;color:var(--ss-muted);
  font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace);
}

/* 开关 */
.sc-set-switch{
  appearance:none;width:38px;height:22px;border-radius:999px;
  border:1px solid var(--ss-line);background:var(--ss-sunk);
  position:relative;cursor:pointer;flex:none;padding:0;
  transition:background-color .16s ease,border-color .16s ease;
}
.sc-set-switch::after{
  content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;
  background:var(--dsw-alias-bg-layer-1,#fff);box-shadow:0 1px 2px rgba(0,0,0,.22);
  transition:transform .16s ease;
}
.sc-set-switch[aria-checked="true"]{
  background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));
  border-color:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));
}
.sc-set-switch[aria-checked="true"]::after{transform:translateX(16px)}
.sc-set-switch[aria-checked="true"].is-danger{
  background:var(--ss-danger);border-color:var(--ss-danger);
}
.sc-set-switch:disabled{opacity:.5;cursor:default}

/* 危险操作区 */
.sc-set-danger{
  margin-top:16px;border:1px solid color-mix(in srgb,var(--ss-danger) 26%,transparent);
  border-radius:12px;padding:12px 16px 6px;
  background:color-mix(in srgb,var(--ss-danger) 4%,transparent);
}
.sc-set-danger .sc-set-row{padding:8px 0 10px}
.sc-set-alert{
  margin:0 0 8px;padding:8px 10px;border-radius:8px;font-size:12px;line-height:1.5;
  color:var(--ss-danger);
  background:color-mix(in srgb,var(--ss-danger) 9%,transparent);
}

/* 底部状态栏 */
.sc-set-foot{
  margin-top:18px;padding-top:12px;border-top:1px solid var(--ss-hair);
  display:flex;align-items:center;gap:8px;
}
.sc-set-dot{
  width:6px;height:6px;border-radius:50%;flex:none;background:var(--ss-faint);
  transition:background-color .16s ease;
}
.sc-set-dot[data-tone="ok"]{background:var(--ss-ok)}
.sc-set-dot[data-tone="error"]{background:var(--ss-danger)}
.sc-set-foot-text{font-size:12px;color:var(--ss-faint)}
.sc-set-foot-text[data-tone="ok"]{color:var(--ss-ok)}
.sc-set-foot-text[data-tone="error"]{color:var(--ss-danger)}
.sc-set-reset{
  margin-left:auto;appearance:none;border:0;background:transparent;cursor:pointer;
  font-size:12px;color:var(--ss-muted);padding:4px 8px;border-radius:7px;
}
.sc-set-reset:hover{background:var(--ss-hover);color:var(--ss-ink)}
.sc-set-reset:disabled{opacity:.45;cursor:default}
.sc-set-note{
  margin:0 0 12px;font-size:12px;line-height:1.55;color:var(--ss-muted);
}
.sc-set-note[data-tone="error"]{color:var(--ss-danger)}

/* ------------------------------------------------- v1.2.1 右键菜单 / 拖拽 */
.sc-menu-item{
  appearance:none;border:0;background:transparent;color:var(--ink);
  width:100%;display:flex;align-items:center;gap:8px;padding:7px 12px;
  font-family:inherit;font-size:12.5px;text-align:left;cursor:pointer;border-radius:6px;
}
.sc-menu-item:hover,.sc-menu-item:focus-visible{background:var(--hover);outline:none}
.sc-menu-sep{height:1px;background:var(--line);margin:4px 8px}

[data-row-key^="workspace:"].sc-drop-target{
  outline:1.5px dashed rgb(37,99,235) !important;
  outline-offset:-2px;
  background:color-mix(in srgb, rgb(37,99,235) 10%, transparent) !important;
  border-radius:8px;
}
[data-row-key^="workspace:"].sc-drop-forbidden{cursor:not-allowed !important}

.sc-drag-ghost{
  position:fixed;top:-1000px;left:-1000px;z-index:1000;
  display:flex;align-items:center;gap:8px;padding:8px 12px;
  max-width:300px;border-radius:10px;
  background:var(--card,#fff);border:1px solid rgb(37,99,235);
  box-shadow:0 10px 24px rgba(0,0,0,.18);
  font-family:var(--dsw-font-family-ui,-apple-system,"PingFang SC",system-ui,sans-serif);
  font-size:12px;color:var(--ink,#111);
}
.sc-drag-ghost-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:560}
.sc-drag-ghost-badge{
  flex:0 0 auto;padding:1px 6px;border-radius:999px;
  background:rgb(37,99,235);color:#fff;font-size:10.5px;font-weight:600;
}
.sc-drag-hint{
  position:fixed;z-index:95;pointer-events:none;
  padding:4px 8px;border-radius:6px;background:rgb(37,99,235);color:#fff;
  font-size:11.5px;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.2);
  transform:translate(14px,14px);
}

/* 目标工作区选择弹窗 */
.sc-picker-list{display:flex;flex-direction:column;gap:3px;max-height:300px;overflow:auto;padding:2px 0}
.sc-picker-item{
  appearance:none;border:1px solid transparent;background:transparent;color:var(--ink);
  display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;
  font-family:inherit;font-size:12.5px;text-align:left;cursor:pointer;
}
.sc-picker-item:hover:not(:disabled){background:var(--hover);border-color:var(--line)}
.sc-picker-item:disabled{opacity:.55;cursor:not-allowed}
.sc-picker-name{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

.sc-warnbox{
  display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border-radius:10px;
  border:1px solid color-mix(in srgb,var(--danger) 35%,var(--line));
  background:var(--tint-danger);color:var(--ink);font-size:12px;line-height:1.5;
}

/* 轻量 Toast */
.sc-toast{
  position:fixed;right:20px;bottom:20px;z-index:96;
  display:flex;align-items:center;gap:10px;max-width:min(460px,calc(100vw - 40px));
  padding:10px 12px;border-radius:11px;background:var(--card);color:var(--ink);
  border:1px solid var(--line);box-shadow:0 14px 36px rgba(0,0,0,.22);
  font-size:12.5px;line-height:1.45;
}
.sc-toast[data-tone="ok"]{border-color:color-mix(in srgb,var(--ok) 45%,var(--line))}
.sc-toast[data-tone="error"]{border-color:color-mix(in srgb,var(--danger) 45%,var(--line))}
.sc-toast[data-tone="warn"]{border-color:color-mix(in srgb,var(--warn) 45%,var(--line))}
.sc-toast-text{flex:1 1 auto;min-width:0}
.sc-toast-action{
  appearance:none;border:1px solid var(--line);background:var(--card);color:var(--accent);
  padding:3px 9px;border-radius:7px;font-family:inherit;font-size:12px;font-weight:600;cursor:pointer;
}
.sc-toast-action:hover{background:var(--hover)}
.sc-toast-x{appearance:none;border:0;background:transparent;color:var(--muted);cursor:pointer;font-size:15px;line-height:1;padding:0 2px}
.sc-toast--inline{position:static;right:auto;bottom:auto;max-width:none;margin-top:12px}


/* ==========================================================================
   v1.2.5 版本信息（原生插件详情页：plugins.detail.section + detail.actions）
   参考 design/settings-center.html：README 版本状态卡、键值版本表、日志弹层。
   ========================================================================== */
.sc-ver{
  font-family:var(--dsw-font-family-ui,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",system-ui,sans-serif);
  font-size:13px;line-height:1.45;color:var(--dsw-alias-label-primary);
  --ss-ink:var(--dsw-alias-label-primary);
  --ss-muted:var(--dsw-alias-label-secondary);
  --ss-faint:var(--dsw-alias-label-tertiary);
  --ss-line:var(--dsw-alias-border-l2);
  --ss-hair:var(--dsw-alias-border-l1);
  --ss-sunk:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-2));
  --ss-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--ss-ink) 5%,transparent));
  --ss-accent:var(--dsw-alias-state-business-primary,rgb(37,99,235));
  --ss-danger:var(--dsw-alias-state-error-primary);
  --ss-ok:var(--dsw-alias-state-success-primary);
  --ss-warn:var(--dsw-alias-state-warn-primary);
  --ss-card:var(--dsw-alias-bg-layer-1);
  --ss-sunk2:var(--dsw-alias-bg-layer-2);
  margin-top:28px;padding-top:20px;border-top:1px solid var(--ss-hair);min-width:0;
}
.sc-ver *,.sc-ver *::before,.sc-ver *::after{box-sizing:border-box}
.sc-ver button{font-family:inherit;font-size:inherit}
.sc-ver :focus-visible{outline:2px solid var(--ss-accent);outline-offset:2px;border-radius:4px}
.sc-ver-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.sc-ver-title{margin:0;font-size:14.5px;font-weight:620;letter-spacing:-.005em;color:var(--ss-ink)}
.sc-ver-check{
  margin-left:auto;appearance:none;border:0;background:transparent;cursor:pointer;
  color:var(--ss-muted);font-size:12px;height:26px;padding:0 8px;border-radius:7px;
  display:inline-flex;align-items:center;gap:5px;white-space:nowrap;
}
.sc-ver-check:hover:not(:disabled){background:var(--ss-hover);color:var(--ss-ink)}
.sc-ver-check:disabled{opacity:.55;cursor:default}
.sc-ver-spin{animation:sc-ver-spin .8s linear infinite}
@keyframes sc-ver-spin{to{transform:rotate(360deg)}}
.sc-ver-status{
  display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:11px;
  border:1px solid var(--ss-line);background:var(--ss-sunk2);margin-bottom:14px;
}
.sc-ver-status[data-tone="ok"]{border-color:color-mix(in srgb,var(--ss-ok) 32%,var(--ss-line));background:color-mix(in srgb,var(--ss-ok) 5%,transparent)}
.sc-ver-status[data-tone="new"]{border-color:color-mix(in srgb,var(--ss-accent) 32%,var(--ss-line));background:color-mix(in srgb,var(--ss-accent) 6%,transparent)}
.sc-ver-status[data-tone="error"]{border-color:color-mix(in srgb,var(--ss-danger) 32%,var(--ss-line));background:color-mix(in srgb,var(--ss-danger) 5%,transparent)}
.sc-ver-ico{
  flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;
  background:color-mix(in srgb,var(--ss-ok) 14%,transparent);color:var(--ss-ok);
}
.sc-ver-status[data-tone="new"] .sc-ver-ico{background:color-mix(in srgb,var(--ss-accent) 14%,transparent);color:var(--ss-accent)}
.sc-ver-status[data-tone="error"] .sc-ver-ico{background:color-mix(in srgb,var(--ss-danger) 14%,transparent);color:var(--ss-danger)}
.sc-ver-status[data-tone="checking"] .sc-ver-ico{background:color-mix(in srgb,var(--ss-muted) 13%,transparent);color:var(--ss-muted)}
.sc-ver-st-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.sc-ver-st-title{
  appearance:none;border:0;background:transparent;padding:0;margin:0;text-align:left;cursor:pointer;
  font-size:12.5px;font-weight:600;line-height:1.35;color:var(--ss-ink);
}
.sc-ver-st-title[data-clickable="true"]{color:var(--ss-accent)}
.sc-ver-st-title[data-clickable="true"]:hover{text-decoration:underline}
.sc-ver-st-title:disabled{cursor:default;color:var(--ss-ink)}
.sc-ver-st-sub{font-size:11px;color:var(--ss-faint);line-height:1.4;font-variant-numeric:tabular-nums}
.sc-ver-facts{display:flex;flex-direction:column;margin:0;border-top:1px solid var(--ss-hair)}
.sc-ver-fact{
  display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px;align-items:baseline;
  padding:7px 0;border-bottom:1px solid var(--ss-hair);margin:0;
}
.sc-ver-fact dt{font-size:11.5px;color:var(--ss-faint);white-space:nowrap}
.sc-ver-fact dd{
  margin:0;font-size:12px;color:var(--ss-ink);overflow-wrap:anywhere;line-height:1.45;
  text-align:right;font-variant-numeric:tabular-nums;
}
.sc-ver-fact dd.mono,.sc-ver-mono{font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px}
.sc-ver-fact dd.accent{color:var(--ss-accent);font-weight:600}
.sc-ver-links{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-top:12px}
.sc-ver-link{
  display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;
  color:var(--ss-accent);text-decoration:none;border:0;background:transparent;padding:0;cursor:pointer;
}
.sc-ver-link:hover{text-decoration:underline}
.sc-ver-link svg{flex:none}
.sc-ver-note{margin:0;font-size:12px;line-height:1.55;color:var(--ss-muted)}
.sc-ver-action-wrap{display:inline-flex;align-items:center}
.sc-ver-action{
  appearance:none;border:1px solid var(--ss-line);background:var(--ss-card);color:var(--ss-ink);
  cursor:pointer;height:36px;padding:0 15px;border-radius:9px;display:inline-flex;align-items:center;gap:6px;
  font-size:13px;font-weight:500;white-space:nowrap;
}
.sc-ver-action:hover{background:var(--ss-hover)}
.sc-ver-action:disabled{opacity:.55;cursor:default}
.sc-ver-action svg{flex:none}
.sc-ver-action--primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,#fff);border-color:transparent;font-weight:590}
.sc-ver-action--primary:hover{filter:brightness(1.08)}
.sc-ver-modal-veil{
  position:fixed;inset:0;z-index:80;display:grid;place-items:center;padding:20px;
  background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.42));backdrop-filter:blur(2px);
  font-family:var(--dsw-font-family-ui,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",system-ui,sans-serif);
  --ss-accent:var(--dsw-alias-state-business-primary,rgb(37,99,235));
  --ss-ink:var(--dsw-alias-label-primary);
}
.sc-ver-dialog{
  width:min(560px,100%);max-height:82vh;display:flex;flex-direction:column;overflow:hidden;
  background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);
  border:1px solid var(--dsw-alias-border-l2);border-radius:14px;
  box-shadow:0 24px 56px rgba(0,0,0,.28),0 2px 8px rgba(0,0,0,.1);
}
.sc-ver-dialog-head{display:flex;align-items:center;gap:10px;padding:17px 20px 10px}
.sc-ver-dialog-head h3{margin:0;font-size:16.5px;font-weight:640;letter-spacing:-.01em;line-height:1.35}
.sc-ver-dialog-x{
  margin-left:auto;appearance:none;border:0;background:transparent;cursor:pointer;
  color:var(--dsw-alias-label-tertiary);width:28px;height:28px;border-radius:7px;display:grid;place-items:center;font-size:18px;line-height:1;
}
.sc-ver-dialog-x:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.sc-ver-dialog-body{padding:4px 20px 14px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;min-height:0;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.sc-ver-dialog-foot{display:flex;justify-content:flex-end;gap:8px;padding:10px 20px 18px}
.sc-ver-dialog-foot .sc-ver-action{height:34px;padding:0 16px;font-size:13px}
.sc-ver-log-list{display:flex;flex-direction:column;gap:10px}
.sc-ver-log-card{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;overflow:hidden;background:var(--dsw-alias-bg-layer-1)}
.sc-ver-log-head{display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1);font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.sc-ver-log-tag{font-size:10.5px;font-weight:600;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--ss-accent) 12%,transparent);color:var(--ss-accent)}
.sc-ver-log-date{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary);font-weight:400;font-variant-numeric:tabular-nums}
.sc-ver-log-list ul{margin:0;padding:9px 12px 10px 26px;display:flex;flex-direction:column;gap:4px}
.sc-ver-log-list li{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.sc-ver-dialog b{color:var(--dsw-alias-label-primary);font-weight:600}
.sc-ver-dialog .sc-ver-up-pill{display:flex;align-items:center;justify-content:center;gap:14px;padding:16px 14px;border-radius:12px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}
.sc-ver-up-pill .old{font-size:20px;font-weight:600;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.sc-ver-up-pill .new{font-size:20px;font-weight:700;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
.sc-ver-up-pill .chev{display:flex;color:var(--dsw-alias-label-tertiary)}
.sc-ver-up-meta{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px}
.sc-ver-up-meta .k{color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.sc-ver-up-meta .v{color:var(--dsw-alias-label-primary);text-align:right;overflow-wrap:anywhere}
.sc-ver-up-steps{margin:0;padding-left:18px;font-size:12.5px;line-height:1.6}
.sc-ver-up-steps li + li{margin-top:3px}
.sc-ver-up-note{margin:0;font-size:12.5px;line-height:1.6}



/* ==========================================================================
   v1.2.5 自定义插件详情页（DSH 官方 pluginSections + plugins.section.detail）
   视觉对齐 design/settings-center.html：顶部身份区 + 横向标签 + 双栏（主内容 + 持久化版本栏）。
   含 sc-hub 前缀，只作用于本插件自己的详情页。
   ========================================================================== */
.sc-hub{
  font-family:var(--dsw-font-family-ui,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",system-ui,sans-serif);
  font-size:13px;line-height:1.45;color:var(--dsw-alias-label-primary);
  --sh-ink:var(--dsw-alias-label-primary);
  --sh-muted:var(--dsw-alias-label-secondary);
  --sh-faint:var(--dsw-alias-label-tertiary);
  --sh-line:var(--dsw-alias-border-l2);
  --sh-hair:var(--dsw-alias-border-l1);
  --sh-sunk:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-2));
  --sh-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--sh-ink) 5%,transparent));
  --sh-accent:var(--dsw-alias-state-business-primary,rgb(37,99,235));
  --sh-danger:var(--dsw-alias-state-error-primary);
  --sh-ok:var(--dsw-alias-state-success-primary);
  --sh-warn:var(--dsw-alias-state-warn-primary);
  --sh-card:var(--dsw-alias-bg-layer-1);
  --sh-sunk2:var(--dsw-alias-bg-layer-2);
  --ss-ink:var(--sh-ink);
  --ss-muted:var(--sh-muted);
  --ss-faint:var(--sh-faint);
  --ss-line:var(--sh-line);
  --ss-hair:var(--sh-hair);
  --ss-sunk:var(--sh-sunk);
  --ss-hover:var(--sh-hover);
  --ss-accent:var(--sh-accent);
  --ss-danger:var(--sh-danger);
  --ss-ok:var(--sh-ok);
  --ss-warn:var(--sh-warn);
  --ss-card:var(--sh-card);
  --ss-sunk2:var(--sh-sunk2);
  box-sizing:border-box;max-width:960px;margin:0 auto;min-width:0;
}
.sc-hub *,.sc-hub *::before,.sc-hub *::after{box-sizing:border-box}
.sc-hub button,.sc-hub input{font-family:inherit}
.sc-hub :focus-visible{outline:2px solid var(--sh-accent);outline-offset:2px;border-radius:4px}
.sc-hub-btn{
  appearance:none;height:36px;padding:0 15px;border-radius:9px;cursor:pointer;
  border:1px solid var(--sh-line);background:var(--sh-card);color:var(--sh-ink);
  font-size:13.5px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;
  transition:background-color .14s ease,border-color .14s ease,opacity .14s ease;text-decoration:none;
}
.sc-hub-btn:hover:not(:disabled){background:var(--sh-hover)}
.sc-hub-btn:disabled{opacity:.48;cursor:not-allowed}
.sc-hub-btn svg{flex:none}
.sc-hub-btn--primary{background:var(--dsw-alias-button-primary-fill,var(--sh-ink));border-color:transparent;color:var(--dsw-alias-label-primary-foreground,#fff);font-weight:600}
.sc-hub-btn--primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-fill,var(--sh-ink));opacity:.88}
.sc-hub-btn--icon{width:36px;padding:0}
.sc-hub-btn--danger{background:var(--sh-danger);border-color:transparent;color:#fff;font-weight:600}
.sc-hub-btn--ghost{border-color:transparent;background:transparent;color:var(--sh-muted);font-size:12px;height:26px;padding:0 8px;border-radius:7px;gap:5px}
.sc-hub-btn--ghost:hover:not(:disabled){background:var(--sh-hover);color:var(--sh-ink)}
.sc-hub-btn--sm{height:30px;padding:0 12px;font-size:12.5px;border-radius:8px}
.sc-hub-id{display:flex;align-items:flex-start;gap:18px;padding-bottom:18px}
.sc-hub-icon{width:56px;height:56px;border-radius:14px;flex:none;margin-top:2px;display:grid;place-items:center;
  background:var(--dsw-icon-bg,var(--sh-sunk));color:var(--dsw-icon-fg,var(--sh-ink));border:1px solid var(--dsw-icon-border,var(--sh-hair));
  box-shadow:0 4px 12px rgba(15,17,21,.14);overflow:hidden}
.sc-hub-icon img{width:100%;height:100%;object-fit:cover;display:block}
.sc-hub-idmain{flex:1 1 auto;min-width:0}
.sc-hub-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0}
.sc-hub-title h1{margin:0;font-size:22px;font-weight:660;letter-spacing:-.015em;line-height:1.25}
.sc-hub-badge{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border-radius:6px;background:var(--sh-sunk);color:var(--sh-muted);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.sc-hub-badge--remote{background:color-mix(in srgb,var(--sh-accent) 10%,transparent);color:var(--sh-accent)}
.sc-hub-badge--local{background:var(--sh-sunk);color:var(--sh-muted)}
.sc-hub-badge--disabled{background:color-mix(in srgb,var(--sh-warn) 14%,transparent);color:var(--sh-warn)}
.sc-hub-desc{margin:6px 0 0;font-size:13px;color:var(--sh-muted);line-height:1.58;max-width:660px}
.sc-hub-actions{display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap}
.sc-hub-morewrap{position:relative;display:inline-flex}
.sc-hub-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:40;min-width:180px;background:var(--sh-card);border:1px solid var(--sh-line);border-radius:10px;padding:4px;box-shadow:0 12px 32px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.08);display:flex;flex-direction:column}
.sc-hub-moreitem{appearance:none;border:0;background:transparent;cursor:pointer;width:100%;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:7px;font-size:12.5px;line-height:1.25;color:var(--sh-ink);text-align:left;text-decoration:none}
.sc-hub-moreitem:hover{background:var(--sh-hover)}
.sc-hub-moreitem svg{flex:none;color:var(--sh-muted)}
.sc-set-copy{
  appearance:none;height:26px;padding:0 10px;border-radius:7px;flex:none;cursor:pointer;
  border:1px solid var(--ss-line);background:var(--ss-card);color:var(--ss-ink);
  font-size:12px;font-weight:500;white-space:nowrap;
  transition:background-color .14s ease,border-color .14s ease;
}
.sc-set-copy:hover{background:var(--ss-hover)}
.sc-hub[data-disabled="true"] .sc-hub-tabs,
.sc-hub[data-disabled="true"] .sc-hub-grid{opacity:.46;pointer-events:none;user-select:none}
.sc-hub-moreitem--danger{color:var(--sh-danger)}
.sc-hub-moreitem--danger svg{color:var(--sh-danger)}
.sc-hub-moreitem--danger:hover{background:color-mix(in srgb,var(--sh-danger) 10%,transparent)}
.sc-hub-keep{
  margin:0;padding:10px 12px;border-radius:10px;font-size:12px;line-height:1.55;
  background:var(--sh-sunk2);border:1px solid var(--sh-hair);color:var(--sh-muted);
}
.sc-hub-moresep{height:1px;background:var(--sh-hair);margin:4px 6px}
.sc-hub-banner{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;margin:0 0 14px;font-size:12.5px;line-height:1.5;color:var(--sh-muted);border:1px solid var(--sh-line);background:var(--sh-sunk2)}
.sc-hub-banner[data-tone="warn"]{border-color:color-mix(in srgb,var(--sh-warn) 34%,transparent);background:color-mix(in srgb,var(--sh-warn) 8%,transparent)}
.sc-hub-banner[data-tone="ok"]{border-color:color-mix(in srgb,var(--sh-ok) 34%,transparent);background:color-mix(in srgb,var(--sh-ok) 8%,transparent)}
.sc-hub-banner[data-tone="error"]{border-color:color-mix(in srgb,var(--sh-danger) 34%,transparent);background:color-mix(in srgb,var(--sh-danger) 8%,transparent)}
.sc-hub-banner svg{flex:none}
.sc-hub-banner[data-tone="warn"] svg{color:var(--sh-warn)}
.sc-hub-banner[data-tone="ok"] svg{color:var(--sh-ok)}
.sc-hub-banner .sc-hub-btn{margin-left:auto}
.sc-hub-tabs{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--sh-line);margin:0}
.sc-hub-tab{appearance:none;border:0;background:transparent;cursor:pointer;padding:9px 14px 10px;margin-bottom:-1px;font-size:13.5px;font-weight:500;color:var(--sh-muted);border-bottom:2px solid transparent;border-radius:6px 6px 0 0;white-space:nowrap;transition:color .14s ease,border-color .14s ease}
.sc-hub-tab:hover{color:var(--sh-ink)}
.sc-hub-tab[aria-selected="true"]{color:var(--sh-ink);font-weight:600;border-bottom-color:var(--sh-ink)}
.sc-hub-grid{display:grid;grid-template-columns:minmax(0,1fr) 268px;gap:32px;align-items:start;padding-top:18px}
.sc-hub-main{min-width:0}
.sc-hub-page[hidden]{display:none}
.sc-hub-page:not([hidden]){animation:sc-hub-fade .14s ease}
@keyframes sc-hub-fade{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.sc-hub-page:not([hidden]){animation:none}}
@media (max-width:740px){
  .sc-hub-grid{grid-template-columns:minmax(0,1fr);gap:24px}
  .sc-hub-rail{position:static;padding-left:0;border-left:0;border-top:1px solid var(--sh-hair);padding-top:18px}
}
.sc-hub-ovintro p{margin:0;font-size:13.5px;line-height:1.75;color:var(--sh-muted)}
.sc-hub-ovintro strong,.sc-hub-ovintro b{color:var(--sh-ink);font-weight:600}
.sc-hub-ovintro .sc-hub-mono{font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px}
.sc-hub-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px}
.sc-hub-tag{font-size:11.5px;line-height:1.5;padding:2px 9px;border-radius:999px;background:var(--sh-sunk);color:var(--sh-muted);font-weight:500}
.sc-hub-h{margin:24px 0 10px;padding-top:18px;border-top:1px solid var(--sh-hair);font-size:15px;font-weight:640;letter-spacing:-.01em;display:flex;align-items:baseline;gap:8px;color:var(--sh-ink)}
.sc-hub-h:first-of-type{margin-top:20px}
.sc-hub-h .n{font-size:11.5px;font-weight:450;color:var(--sh-faint)}
.sc-hub-feats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.sc-hub-feat{border:1px solid var(--sh-hair);border-radius:11px;padding:12px 14px;background:var(--sh-card);display:flex;flex-direction:column;gap:3px}
.sc-hub-feat-ico{display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:color-mix(in srgb,var(--sh-accent) 10%,transparent);color:var(--sh-accent);margin-bottom:5px}
.sc-hub-feat-k{font-size:13px;font-weight:600;color:var(--sh-ink)}
.sc-hub-feat-d{font-size:12px;line-height:1.58;color:var(--sh-muted)}
.sc-hub-table{border:1px solid var(--sh-hair);border-radius:11px;overflow:hidden;background:var(--sh-card)}
.sc-hub-thead,.sc-hub-tr{display:grid;grid-template-columns:104px minmax(0,1fr);gap:12px;padding:8px 13px}
.sc-hub-thead{background:var(--sh-sunk2);border-bottom:1px solid var(--sh-hair);font-size:11.5px;color:var(--sh-muted);font-weight:600}
.sc-hub-tr{padding:9px 13px;border-top:1px solid var(--sh-hair);font-size:12.5px;line-height:1.55;align-items:baseline}
.sc-hub-tr:first-of-type{border-top:0}
.sc-hub-tr .k{font-weight:500;color:var(--sh-ink)}
.sc-hub-tr .v{color:var(--sh-muted);min-width:0;overflow-wrap:anywhere}
.sc-hub-thead--3,.sc-hub-tr--3{grid-template-columns:92px minmax(0,1fr) 70px}
.sc-hub-tr--3 .a{text-align:right}
.sc-hub-badge-yes,.sc-hub-badge-no{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:550;white-space:nowrap}
.sc-hub-badge-yes{background:color-mix(in srgb,var(--sh-ok) 12%,transparent);color:var(--sh-ok)}
.sc-hub-badge-no{background:color-mix(in srgb,var(--sh-danger) 10%,transparent);color:var(--sh-danger)}
.sc-hub-code{border:1px solid var(--sh-line);border-radius:11px;overflow:hidden;background:var(--sh-sunk2)}
.sc-hub-code-h{padding:7px 13px;font-size:11.5px;color:var(--sh-muted);font-weight:580;border-bottom:1px solid var(--sh-hair)}
.sc-hub-code pre{margin:0;padding:11px 13px;font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:1.6;color:var(--sh-ink);overflow-x:auto}
.sc-hub-note{margin:10px 0 0;font-size:12.5px;line-height:1.6;color:var(--sh-muted)}
.sc-hub-kv{display:flex;flex-direction:column;gap:7px;margin-top:14px;padding-top:12px;border-top:1px solid var(--sh-hair)}
.sc-hub-kv>div{display:grid;grid-template-columns:84px minmax(0,1fr);gap:10px;font-size:12px;line-height:1.55}
.sc-hub-kv .k{color:var(--sh-faint)}
.sc-hub-kv .v{color:var(--sh-muted);overflow-wrap:anywhere}
.sc-hub-rail{min-width:0;position:sticky;top:20px;padding-left:24px;border-left:1px solid var(--sh-hair)}
.sc-hub-verhead{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.sc-hub-vertitle{margin:0;font-size:14px;font-weight:620;letter-spacing:-.005em}
.sc-hub-vercheck{margin-left:auto}
.sc-hub-status{display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:11px;border:1px solid var(--sh-line);background:var(--sh-sunk2);margin-bottom:16px}
.sc-hub-status[data-tone="new"]{border-color:color-mix(in srgb,var(--sh-accent) 32%,transparent);background:color-mix(in srgb,var(--sh-accent) 6%,transparent)}
.sc-hub-status[data-tone="ok"]{border-color:color-mix(in srgb,var(--sh-ok) 32%,transparent);background:color-mix(in srgb,var(--sh-ok) 5%,transparent)}
.sc-hub-status[data-tone="error"]{border-color:color-mix(in srgb,var(--sh-danger) 32%,transparent);background:color-mix(in srgb,var(--sh-danger) 5%,transparent)}
.sc-hub-stico{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--sh-ok) 14%,transparent);color:var(--sh-ok)}
.sc-hub-status[data-tone="new"] .sc-hub-stico{background:color-mix(in srgb,var(--sh-accent) 14%,transparent);color:var(--sh-accent)}
.sc-hub-status[data-tone="error"] .sc-hub-stico{background:color-mix(in srgb,var(--sh-danger) 14%,transparent);color:var(--sh-danger)}
.sc-hub-statustext{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.sc-hub-statustitle{appearance:none;border:0;background:transparent;padding:0;margin:0;text-align:left;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--sh-ink)}
.sc-hub-statustitle[data-clickable="true"]{cursor:pointer;color:var(--sh-accent)}
.sc-hub-statustitle[data-clickable="true"]:hover{text-decoration:underline}
.sc-hub-statustitle:disabled{cursor:default;color:var(--sh-ink)}
.sc-hub-statussub{font-size:11px;color:var(--sh-faint);line-height:1.4;font-variant-numeric:tabular-nums}
.sc-hub-facts{display:flex;flex-direction:column;margin:0 0 14px;border-top:1px solid var(--sh-hair)}
.sc-hub-fact{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--sh-hair);margin:0}
.sc-hub-fact dt{font-size:11.5px;color:var(--sh-faint);white-space:nowrap}
.sc-hub-fact dd{margin:0;font-size:12px;color:var(--sh-ink);overflow-wrap:anywhere;line-height:1.4;text-align:right;font-variant-numeric:tabular-nums}
.sc-hub-fact dd.mono{font-family:var(--dsw-font-family-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px}
.sc-hub-fact dd.accent{color:var(--sh-accent);font-weight:600}
.sc-hub-vlinks{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.sc-hub-vlink{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--sh-accent);text-decoration:none;border:0;background:transparent;padding:0;cursor:pointer}
.sc-hub-vlink:hover{text-decoration:underline}
.sc-hub-spin{animation:sc-hub-spin .8s linear infinite}
@keyframes sc-hub-spin{to{transform:rotate(360deg)}}
@media (max-width:560px){.sc-hub-feats{grid-template-columns:minmax(0,1fr)}}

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

    function Donut(props) {
      const { segments, size = 96, centerTop, centerSub, hoverKey, onHoverKey } = props
      const list = Array.isArray(segments) ? segments : []
      let total = 0
      for (const segment of list) {
        if (Number.isFinite(segment.value) && segment.value > 0) total += segment.value
      }
      const arcs = []
      let consumed = 0
      if (total > 0) {
        for (const segment of list) {
          const value = Number.isFinite(segment.value) && segment.value > 0 ? segment.value : 0
          if (value === 0) continue
          const len = value / total * 100
          const angle = (consumed + len / 2) / 100 * Math.PI * 2 - Math.PI / 2
          arcs.push({
            key: segment.key,
            color: segment.color,
            len,
            offset: 100 - consumed + 25,
            popX: Math.cos(angle) * 2,
            popY: Math.sin(angle) * 2,
          })
          consumed += len
        }
      }
      if (arcs.length > 1) {
        for (const arc of arcs) {
          const gap = Math.min(0.25, arc.len / 4)
          arc.len -= gap * 2
          arc.offset -= gap
        }
      }
      const dimmed = hoverKey !== null && hoverKey !== undefined && arcs.some((arc) => arc.key === hoverKey)
      return h('div', {
        className: `sc-ring${dimmed ? ' sc-ring--dim' : ''}`,
        style: { width: size, height: size },
        onMouseLeave: () => { if (onHoverKey) onHoverKey(null) },
        onMouseOver: (event) => {
          if (event.target === event.currentTarget && onHoverKey) onHoverKey(null)
        },
      },
        h('svg', { viewBox: '0 0 42 42', width: size, height: size, 'aria-hidden': true },
          arcs.length === 0
            ? h('circle', { className: 'sc-ring-track', cx: 21, cy: 21, r: 15.9155, fill: 'none', strokeWidth: 4 })
            : arcs.map((arc, index) => h('circle', {
              key: arc.key,
              className: `sc-ring-seg${hoverKey === arc.key ? ' sc-ring-seg--on' : ''}`,
              cx: 21, cy: 21, r: 15.9155, fill: 'none', strokeWidth: 4,
              strokeDasharray: `${arc.len} ${100 - arc.len}`,
              strokeDashoffset: arc.offset,
              style: {
                stroke: arc.color,
                '--sc-i': index,
                '--sc-pop-x': `${arc.popX.toFixed(3)}px`,
                '--sc-pop-y': `${arc.popY.toFixed(3)}px`,
              },
              onMouseEnter: () => { if (onHoverKey) onHoverKey(arc.key) },
            }))),
        h('div', { className: 'sc-ring-center' },
          h('b', { style: { fontSize: Math.max(11, Math.round(size * 0.13)) } }, centerTop),
          centerSub !== undefined
            ? h('span', { style: { fontSize: Math.max(10, Math.round(size * 0.105)) } }, centerSub)
            : null))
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

    function StatusLegend(props) {
      const { rows, activeKey, onSelect, hoverKey, onHoverKey, interactive = true, inlineSub = false } = props
      const hoverActive = hoverKey !== null && hoverKey !== undefined && rows.some((row) => row.key === hoverKey)
      return h('div', {
        className: `sc-status-legend${hoverActive ? ' sc-status-legend--hover' : ''}`,
        onMouseLeave: () => { if (onHoverKey) onHoverKey(null) },
        onMouseOver: (event) => {
          if (event.target === event.currentTarget && onHoverKey) onHoverKey(null)
        },
      },
        rows.map((row) => {
          const active = activeKey === row.key
          const dimmed = activeKey !== null && !active
          const hovered = hoverKey === row.key
          const tag = interactive ? 'button' : 'div'
          const subText = row.sub !== undefined ? row.sub : t('status.count', { n: row.value })
          return h(tag, {
            key: row.key,
            type: interactive ? 'button' : undefined,
            className: `sc-status-row${interactive ? '' : ' sc-status-row--static'}${inlineSub ? ' sc-status-row--inline' : ''}${active ? ' sc-status-row--on' : ''}${dimmed ? ' sc-status-row--dim' : ''}${hovered ? ' sc-status-row--hover' : ''}`,
            style: { '--sc-row-color': row.color },
            'aria-pressed': interactive ? (active ? 'true' : 'false') : undefined,
            tabIndex: interactive ? undefined : 0,
            onClick: interactive ? () => onSelect(active ? null : row.key) : undefined,
            onMouseEnter: () => { if (onHoverKey) onHoverKey(row.key) },
            onFocus: () => { if (onHoverKey) onHoverKey(row.key) },
            onBlur: () => { if (onHoverKey) onHoverKey(null) },
          },
          h('span', { className: 'sc-status-main' },
            h('i', { className: 'sc-status-dot', style: { background: row.color } }),
            h('span', { className: 'sc-status-label' }, row.label),
            inlineSub
              ? h('span', { className: 'sc-status-inline-sub' }, subText)
              : null,
            h('span', { className: 'sc-status-pct' }, `${row.percent}%`)),
          inlineSub
            ? null
            : h('span', { className: 'sc-status-sub' }, subText))
        }))
    }


    /* ------------------------------------------------------ 热力图 */

    /**
     * 按周分列的活动热力图（类似 GitHub 贡献图）。
     *
     * 数据来自 Host 的 activity.days（按本地日期聚合）。
     * 分档：0 / 1 / 2 / 3+ 会话，四档颜色由浅到深。
     */
    function Heatmap(props) {
      const { days, trashDays, mode, onModeChange, onPickDate, activeDate } = props

      /**
       * 三种模式的数据源：
       *   date     —— 每天「有活动」的会话数（日志 mtime 聚合），下方表格按该日筛选
       *   sessions —— 每个会话一条，横向展示该会话的活跃日分布（当前简化为按日总量）
       *   trash    —— 每天「删除进回收站」的会话数
       */
      const source = mode === 'trash' ? (trashDays || []) : (days || [])
      const HEAT_WEEKS = 8

      const weeks = useMemo(() => {
        const byDate = new Map()
        for (const day of source) byDate.set(day.date, day)
        const now = new Date()
        now.setHours(0, 0, 0, 0)
        const todayKey = formatDay(now.getTime())
        const sunday = new Date(now)
        sunday.setDate(now.getDate() - now.getDay())
        const out = []
        for (let week = HEAT_WEEKS - 1; week >= 0; week -= 1) {
          const cells = []
          for (let day = 0; day < 7; day += 1) {
            const date = new Date(sunday)
            date.setDate(sunday.getDate() - week * 7 + day)
            const key = formatDay(date.getTime())
            const future = key > todayKey
            cells.push({ key, future, entry: future ? undefined : byDate.get(key) })
          }
          out.push(cells)
        }
        return out
      }, [source])

      let max = 0
      for (const week of weeks) {
        for (const cell of week) {
          if (cell.entry && cell.entry.sessions > max) max = cell.entry.sessions
        }
      }

      const levelOf = (n) => {
        if (!n || max <= 0) return 0
        const ratio = n / max
        if (ratio <= 0.25) return 1
        if (ratio <= 0.5) return 2
        if (ratio <= 0.75) return 3
        return 4
      }

      const tipFor = (cell) => {
        if (!cell.entry) return cell.key
        if (mode === 'trash') return t('activity.tipTrash', { date: cell.key, n: cell.entry.sessions })
        return t('activity.tip', { date: cell.key, n: cell.entry.sessions })
      }

      return h('section', { className: 'sc-card sc-card--heat' },
        h('div', { className: 'sc-card-h sc-heat-head' },
          h('div', { className: 'sc-heat-title' },
            h(ActivityIcon),
            h('h2', { className: 'sc-card-t' }, t('section.activity'))),
          h('div', { className: 'sc-heat-ctl' },
            h('span', { className: 'sc-heat-hint' }, t('activity.filterDate')),
            h('div', { className: 'sc-heat-modes', role: 'group', 'aria-label': t('section.activity') },
              [['date', t('activity.byDate')], ['sessions', t('activity.sessions')], ['trash', t('activity.trash')]]
                .map(([key, label]) => h('button', {
                  key, type: 'button',
                  'aria-pressed': mode === key ? 'true' : 'false',
                  onClick: () => onModeChange(key),
                }, label))))),

        h('div', { className: 'sc-heat-body' },
          h('div', { className: 'sc-heat-wrap' },
            h('div', { className: 'sc-heat', role: 'group', 'aria-label': t('section.activity') },
              h('div', { className: 'sc-heat-wds', 'aria-hidden': true },
                [0, 1, 2, 3, 4, 5, 6].map((di) => h('span', { key: di, className: 'sc-heat-wd' },
                  di === 1 ? t('activity.weekday.mon')
                    : di === 3 ? t('activity.weekday.wed')
                      : di === 5 ? t('activity.weekday.fri') : ''))),
              h('div', { className: 'sc-heat-cols' },
                weeks.map((week, wi) => {
                  const first = week[0]
                  const last = week[6]
                  const showMonth = wi === 0
                    || first.key.slice(0, 7) !== last.key.slice(0, 7)
                    || first.key.slice(8, 10) === '01'
                  return h('div', { className: 'sc-heat-col', key: wi },
                    showMonth ? h('span', { className: 'sc-heat-mon', 'aria-hidden': true },
                      t(`month.${Number(last.key.slice(5, 7))}`)) : null,
                    week.map((cell) => {
                      if (cell.future) {
                        return h('span', {
                          key: cell.key, className: 'sc-heat-cell sc-heat-future', 'aria-hidden': true,
                        })
                      }
                      const level = cell.entry ? levelOf(cell.entry.sessions) : 0
                      const clickable = Boolean(cell.entry) && mode === 'date'
                      const tag = clickable ? 'button' : 'span'
                      return h(tag, {
                        key: cell.key,
                        type: clickable ? 'button' : undefined,
                        className: 'sc-heat-cell',
                        'data-level': String(level),
                        'aria-pressed': clickable && activeDate === cell.key ? 'true' : undefined,
                        title: tipFor(cell),
                        'aria-label': clickable ? tipFor(cell) : undefined,
                        onClick: clickable ? () => onPickDate(cell.key) : undefined,
                      })
                    }))
                })))),
          h('div', { className: 'sc-heat-legend', 'aria-hidden': true },
            h('span', { className: 'sc-heat-key' }, t('activity.less')),
            [0, 1, 2, 3, 4].map((lv) => h('span', { key: lv, className: 'sc-heat-cell', 'data-level': lv })),
            h('span', { className: 'sc-heat-key' }, t('activity.more')))))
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

    function MetricShell(props) {
      const { label, badge, badgeTone = 'neutral', onClick, expanded, weak, className, children } = props
      const Tag = onClick ? 'button' : 'div'
      const attrs = onClick
        ? { type: 'button', 'aria-expanded': expanded ? 'true' : 'false', onClick }
        : {}
      return h(Tag, {
        className: `sc-metric${className ? ` ${className}` : ''}${weak ? ' sc-metric--weak' : ''}`,
        ...attrs,
      },
      h('div', { className: 'sc-metric-head' },
        h('span', { className: 'sc-metric-k' }, label),
        (badge || onClick)
          ? h('span', { className: 'sc-metric-right' },
            badge ? h('span', { className: `sc-metric-badge sc-metric-badge--${badgeTone}` }, badge) : null,
            onClick
              ? h('svg', {
                className: 'sc-metric-arrow', width: 14, height: 14, viewBox: '0 0 24 24',
                fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
                strokeLinejoin: 'round', 'aria-hidden': true,
              }, h('path', { d: 'M9 6l6 6-6 6' }))
              : null)
          : null),
      children)
    }

    function ReclaimMetric(props) {
      const { label, value, sub, share, trashBytes, orphanBytes, totalBytes } = props
      const base = totalBytes > 0 ? totalBytes : 1
      const trashPct = Math.max(0, Math.min(100, (trashBytes / base) * 100))
      const orphanPct = Math.max(0, Math.min(100, (orphanBytes / base) * 100))
      return h(MetricShell, { label, badge: share, badgeTone: 'accent', className: 'sc-metric--reclaim' },
        h('div', { className: 'sc-metric-v' }, value),
        h('div', { className: 'sc-metric-bar', 'aria-hidden': true },
          h('span', { className: 'sc-metric-bar-trash', style: { width: `${trashPct}%` } }),
          h('span', { className: 'sc-metric-bar-orphan', style: { width: `${orphanPct}%` } })),
        h('div', { className: 'sc-metric-u' }, sub))
    }

    function EntryMetric(props) {
      const { label, value, unit, sub, badge, badgeTone, dotTone, onClick, expanded, weak } = props
      return h(MetricShell, { label, badge, badgeTone, onClick, expanded, weak, className: 'sc-metric--entry' },
        h('div', { className: 'sc-metric-v' }, value, unit ? h('em', null, unit) : null),
        dotTone
          ? h('div', { className: 'sc-metric-subline' },
            h('i', { className: 'sc-metric-dot', style: { background: dotTone } }),
            h('span', { className: 'sc-metric-u' }, sub))
          : h('div', { className: 'sc-metric-u' }, sub))
    }

    function PlainMetric(props) {
      const { label, value, unit, sub, weak } = props
      return h(MetricShell, { label, weak, className: 'sc-metric--plain' },
        h('div', { className: 'sc-metric-v' }, value, unit ? h('em', null, unit) : null),
        h('div', { className: 'sc-metric-u' }, sub))
    }


    /* ------------------------------------------------------ 会话表 */

    const OPS_BY_STATUS = {
      deletable: [{ id: 'trash', label: () => t('op.recycle'), variant: 'ghost' },
                  { id: 'migrate', label: () => t('op.migrate'), variant: 'ghost' },
                  { id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost' }],
      archived:  [{ id: 'unarchive', label: () => t('op.unarchive'), variant: 'ghost' },
                  { id: 'migrate', label: () => t('op.migrate'), variant: 'ghost' },
                  { id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost' }],
      busy:      [{ id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost', disabled: true, title: () => t('hint.live') }],
      resident:  [{ id: 'trash', label: () => t('op.recycle'), variant: 'ghost' },
                  { id: 'migrate', label: () => t('op.migrate'), variant: 'ghost' },
                  { id: 'purge', label: () => t('op.delete'), variant: 'danger-ghost' }],
      nolog:     [],
    }

    function buildPageList(current, total) {
      if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
      const pages = [1]
      const left = Math.max(2, current - 1)
      const right = Math.min(total - 1, current + 1)
      if (left > 2) pages.push('…')
      for (let p = left; p <= right; p += 1) pages.push(p)
      if (right < total - 1) pages.push('…')
      pages.push(total)
      return pages
    }

    function SessionTable(props) {
      const { sessions, selected, onToggle, onToggleAll, onRowAction, filter, onFilter,
        query, onQuery, sort, onSort, page, pageSize, onPage, rangeLabel, onClearRange, submitting } = props

      const visible = useMemo(() => {
        let list = sessions
        if (sort !== null && sort !== undefined) {
          const direction = sort.dir === 'asc' ? 1 : -1
          const statusOrder = { deletable: 0, archived: 1, busy: 2, resident: 3, nolog: 4 }
          list = [...list].sort((a, b) => {
            let result = 0
            if (sort.key === 'title') {
              result = String(a.title).localeCompare(String(b.title), 'zh')
            } else if (sort.key === 'workspace') {
              const left = String(a.workspaceTitle || '')
              const right = String(b.workspaceTitle || '')
              if (left === '' && right !== '') return 1
              if (right === '' && left !== '') return -1
              result = left.localeCompare(right, 'zh')
            } else if (sort.key === 'size') {
              result = (a.bytes || 0) - (b.bytes || 0)
            } else if (sort.key === 'status') {
              result = (statusOrder[statusKeyOf(a)] ?? 99) - (statusOrder[statusKeyOf(b)] ?? 99)
            } else if (sort.key === 'recent') {
              result = (a.updatedAt ?? a.createdAt ?? 0) - (b.updatedAt ?? b.createdAt ?? 0)
            }
            return result * direction
          })
        }
        return list
      }, [sessions, sort])

      const totalPages = Math.max(1, Math.ceil(visible.length / pageSize))
      const safePage = Math.min(page, totalPages)
      const pageRows = visible.slice((safePage - 1) * pageSize, safePage * pageSize)
      const selectableIds = pageRows.filter((s) => s.deletable).map((s) => s.id)
      const allOn = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id))
      const someOn = selectableIds.some((id) => selected.has(id)) && !allOn

      const START = (safePage - 1) * pageSize + 1
      const END = Math.min(safePage * pageSize, visible.length)
      const sortHeader = (key, label, style) => {
        const active = sort !== null && sort !== undefined && sort.key === key
        return h('th', {
          style: { cursor: 'pointer', ...style },
          onClick: () => onSort(key),
          title: t('sort.hint'),
          'aria-sort': active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none',
        }, h('span', { className: 'sc-sort-th' }, label,
          h('span', { className: 'sc-sort-marks', 'aria-hidden': true },
            h('span', {
              className: `sc-sort-mark sc-sort-mark--asc${active && sort.dir === 'asc' ? ' sc-sort-mark--active' : ''}`,
            }),
            h('span', {
              className: `sc-sort-mark sc-sort-mark--desc${active && sort.dir === 'desc' ? ' sc-sort-mark--active' : ''}`,
            }))))
      }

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
            h('col', { style: { width: 184 } })),
          h('thead', null, h('tr', null,
            h('th', { className: 'sc-td-check' },
              h('input', {
                type: 'checkbox', className: 'sc-check',
                checked: allOn, disabled: selectableIds.length === 0,
                ref: (el) => { if (el) el.indeterminate = someOn },
                onChange: () => onToggleAll(selectableIds, allOn),
                'aria-label': t('select.all'),
              })),
            sortHeader('title', t('col.title')),
            sortHeader('workspace', t('col.workspace')),
            sortHeader('size', t('col.size')),
            sortHeader('status', t('col.status')),
            sortHeader('recent', t('col.recent')),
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
                  h('td', null, h('span', { className: 'sc-num' }, timeAgo(s.updatedAt ?? s.createdAt))),
                  h('td', { className: 'sc-td-ops' },
                    h('span', { className: 'sc-row-ops' },
                      // 选中多行且这一行在选中里时，按钮作用于整批：加个角标说明数量，
                      // 并把 title 换成批量提示，避免用户以为只删这一行。
                      ops.map((op) => {
                        const batch = selected.has(s.id) && selected.size > 1
                          && (op.id === 'trash' || op.id === 'purge' || op.id === 'migrate')
                        return h('button', {
                          key: op.id, type: 'button',
                          className: `sc-btn sc-btn--sm sc-btn--${op.variant}`,
                          disabled: op.disabled === true || Boolean(submitting),
                          'data-batch': batch ? 'true' : undefined,
                          title: batch
                            ? t('hint.multiPick')
                            : (typeof op.title === 'function' ? op.title() : undefined),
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
            buildPageList(safePage, totalPages).map((item, idx) => (
              item === '…'
                ? h('span', { key: `gap-${idx}`, className: 'sc-pg-gap', 'aria-hidden': true }, '…')
                : h('button', {
                  key: item, type: 'button', className: 'sc-pg',
                  'aria-current': item === safePage ? 'page' : undefined,
                  onClick: () => onPage(item),
                }, String(item))
            )),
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


    /* ------------------------------------------------------ 版本信息与更新检查 */

    const VERSION_PLUGIN_NAME = 'dsh-session-cleanup'
    const VERSION_REPO_URL = 'https://github.com/FelixRaySun/dsh-session-cleanup'
    const VERSION_RELEASES_URL = `${VERSION_REPO_URL}/releases`
    const VERSION_RAW_SOURCES = [
      'https://raw.githubusercontent.com/FelixRaySun/dsh-session-cleanup/main/package.json',
      'https://raw.githubusercontent.com/FelixRaySun/dsh-session-cleanup/master/package.json',
    ]

    /** 版本记录：与 docs/RELEASE-*.md 同步维护，供版本信息区的更新日志弹层展示。 */
    const VERSION_CHANGELOG = [
      {
        version: '1.2.6',
        date: '2027-01-01',
        items: [
          'Host 新增 POST /unarchive 接口实现真取消归档，移除运行中会话的假「停止」按钮',
          '修复热力图按日筛选、时间范围联动指标与环形图、超过 5 页分页、切筛选隐藏选中防误删与多条 Toast 覆盖',
          '新增表格行内/批量迁移入口、工作区名/ID 搜索、三态排序、回收站按批次还原/清空与拖拽节流修复',
        ],
      },
      {
        version: '1.2.5',
        date: '2026-12-31',
        items: [
          '设置中心迁入 DSH 原生插件详情页，新增原生设置表单与版本信息区',
          '回收站保留、每页条数、自动清理、允许运行中与直接删除模式均可立即生效',
          '清理面板的「插件设置」跳转到原生详情页，概述页重整为产品文档结构',
        ],
      },
      {
        version: '1.2.4',
        date: '2026-12-31',
        items: [
          '目录统计元数据补齐：采集安装目标版本与 GitHub Release 附件下载',
          '同步 README、发布说明与目录条目',
          '不改变 Host 端删除 / 迁移安全边界',
        ],
      },
      {
        version: '1.2.3',
        date: '2026-12-30',
        items: [
          '会话表支持按标题、工作区、大小、状态、最近活动多维度排序',
          '会话状态与空间分析图例改为单列纵向排版，子信息内联展示',
          '优化插件设置弹窗排版密度与交互细节',
        ],
      },
      {
        version: '1.2.2',
        date: '2026-12-30',
        items: [
          '左侧指标区重构为 3 层 5 卡：主卡、回收站 / 孤儿残留入口、单会话均值与已归档',
          '新增占总占用徽标与分段进度条，保留状态与空间分析环形图',
        ],
      },
      {
        version: '1.2.1',
        date: '2026-12-30',
        items: [
          '侧栏会话右键菜单新增「会话迁移」与「删除会话」',
          '选中会话拖拽迁移，支持批量与目标工作区校验',
          '新增直接删除模式，适配 DSH 0.4.0 移除 Workspace.path',
        ],
      },
      {
        version: '1.2.0',
        date: '2026-12-13',
        items: [
          '适配 DSH 0.3.0 的 connection.admit 与投影缓存接口变更',
          '新增多选批量操作与指标口径修正',
        ],
      },
      {
        version: '1.1.0',
        date: '2026-12-12',
        items: [
          '按 dsh-context 设计语言重做界面：活跃度热力图与日期范围过滤',
          '回收站按批次还原 / 到期清空，孤儿日志与缓存清理',
        ],
      },
    ]

    function compareVersions(left, right) {
      const parse = (value) => String(value || '').replace(/^v/i, '').split('-')[0].split('.').map((part) => Number(part) || 0)
      const a = parse(left)
      const b = parse(right)
      for (let index = 0; index < Math.max(a.length, b.length, 3); index += 1) {
        const diff = (a[index] || 0) - (b[index] || 0)
        if (diff !== 0) return diff > 0 ? 1 : -1
      }
      return 0
    }

    function formatVersionClock(stamp) {
      if (!stamp) return ''
      const date = new Date(stamp)
      const pad = (n) => String(n).padStart(2, '0')
      return `${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    const versionStore = (() => {
      let state = { phase: 'idle', latest: null, checkedAt: null, error: null }
      const listeners = new Set()
      const emit = () => { for (const listener of [...listeners]) { try { listener() } catch {} } }
      return {
        get() { return state },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        patch(next) { state = { ...state, ...next }; emit() },
      }
    })()

    function useVersionState() {
      const [snapshot, setSnapshot] = useState(() => versionStore.get())
      useEffect(() => versionStore.subscribe(() => setSnapshot(versionStore.get())), [])
      return snapshot
    }

    /** 只读检查 GitHub main 的 package.json 版本号；不写任何本地文件。 */
    async function checkVersionRemote() {
      if (versionStore.get().phase === 'checking') return
      versionStore.patch({ phase: 'checking', error: null })
      let lastError = null
      for (const url of VERSION_RAW_SOURCES) {
        try {
          const response = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' })
          if (!response.ok) { lastError = new Error(`http-${response.status}`); continue }
          const data = await response.json()
          const latest = data && typeof data.version === 'string' ? data.version.trim() : ''
          if (!latest) { lastError = new Error('bad-payload'); continue }
          versionStore.patch({ phase: 'done', latest, checkedAt: Date.now(), error: null })
          return
        } catch (error) {
          lastError = error
        }
      }
      versionStore.patch({ phase: 'error', error: String(lastError && lastError.message ? lastError.message : lastError) })
    }

    function usePluginMetaInfo() {
      const [meta, setMeta] = useState(null)
      useEffect(() => {
        let alive = true
        fetchInventory().then((data) => {
          if (alive) setMeta(data && data.plugin ? data.plugin : null)
        }, () => {})
        return () => { alive = false }
      }, [])
      return meta
    }

    function VersionIcon(props) {
      const size = props.size || 14
      const common = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: props.strokeWidth || 1.9, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, className: props.className,
      }
      if (props.name === 'check') return h('svg', common, h('path', { d: 'M20 6L9 17l-5-5' }))
      if (props.name === 'alert') return h('svg', common, h('path', { d: 'M12 8v5' }), h('path', { d: 'M12 17h.01' }), h('circle', { cx: 12, cy: 12, r: 9 }))
      if (props.name === 'up') return h('svg', common, h('path', { d: 'M12 19V5' }), h('path', { d: 'M6 11l6-6 6 6' }))
      if (props.name === 'external') return h('svg', common, h('path', { d: 'M7 17L17 7' }), h('path', { d: 'M9 7h8v8' }))
      if (props.name === 'refresh') return h('svg', common, h('path', { d: 'M20 12a8 8 0 1 1-2.6-5.9' }), h('path', { d: 'M20 4.5V9h-4.5' }))
      if (props.name === 'chevron') return h('svg', common, h('path', { d: 'M9 6l6 6-6 6' }))
      if (props.name === 'power') return h('svg', common, h('circle', { cx: 12, cy: 12, r: 9 }), h('path', { d: 'M9.5 9.5v5' }), h('path', { d: 'M14.5 9.5v5' }))
      if (props.name === 'dots') return h('svg', { ...common, fill: 'currentColor', stroke: 'none' }, h('circle', { cx: 5, cy: 12, r: 1.6 }), h('circle', { cx: 12, cy: 12, r: 1.6 }), h('circle', { cx: 19, cy: 12, r: 1.6 }))
      if (props.name === 'document') return h('svg', common, h('path', { d: 'M6 4h12v16H6z' }), h('path', { d: 'M9 9h6' }), h('path', { d: 'M9 13h6' }), h('path', { d: 'M9 17h4' }))
      if (props.name === 'trash') return h('svg', common, h('path', { d: 'M4 7h16' }), h('path', { d: 'M9.5 7V5.2c0-.7.6-1.2 1.3-1.2h2.4c.7 0 1.3.5 1.3 1.2V7' }), h('path', { d: 'M6.4 7l.8 11.1c.05.8.7 1.4 1.5 1.4h6.6c.8 0 1.45-.6 1.5-1.4L17.6 7' }))
      return h('svg', common, h('circle', { cx: 12, cy: 12, r: 9 }), h('path', { d: 'M12 8v5' }), h('path', { d: 'M12 17h.01' }))
    }

    function VersionStatusCard(props) {
      const { phase, latest, checkedAt, hasUpdate, ahead, onUpdate } = props
      let tone = 'checking'
      let icon = 'refresh'
      let spin = false
      let title = t('version.checking')
      let sub = t('version.checkingSub')
      let clickable = false
      if (phase === 'checking') {
        spin = true
      } else if (phase === 'error') {
        tone = 'error'; icon = 'alert'; title = t('version.checkFailed'); sub = t('version.checkFailedSub')
      } else if (phase === 'idle') {
        tone = 'idle'; icon = 'refresh'; title = t('version.check'); sub = ''
      } else if (phase === 'done') {
        const timeText = checkedAt ? t('version.lastChecked', { time: formatVersionClock(checkedAt) }) : ''
        if (hasUpdate) {
          tone = 'new'; icon = 'up'; title = t('version.updateAvailable', { version: latest })
          sub = timeText; clickable = true
        } else {
          tone = 'ok'; icon = 'check'; title = t('version.upToDate')
          sub = timeText + (ahead ? ` · ${t('version.aheadNote', { version: latest })}` : '')
        }
      }
      return h('div', { className: 'sc-ver-status', 'data-tone': tone, role: 'status' },
        h('span', { className: 'sc-ver-ico', 'aria-hidden': true },
          h(VersionIcon, { name: icon, size: 15, className: spin ? 'sc-ver-spin' : undefined })),
        h('div', { className: 'sc-ver-st-text' },
          h('button', {
            type: 'button', className: 'sc-ver-st-title',
            'data-clickable': clickable ? 'true' : undefined,
            disabled: !clickable,
            onClick: clickable ? onUpdate : undefined,
          }, title),
          sub ? h('span', { className: 'sc-ver-st-sub' }, sub) : null))
    }

    function VersionFacts(props) {
      const { current, latest, phase, meta } = props
      const info = meta || {}
      const latestText = phase === 'checking' ? '…' : (latest || '—')
      const verified = Array.isArray(info.dshVerified) && info.dshVerified.length
        ? info.dshVerified.join(' · ')
        : '0.2.2-rc.5 · 0.3.0-rc.1 · 0.4.0-rc.1'
      const rows = [
        { key: 'current', label: t('version.fact.current'), value: current || '—', mono: true },
        { key: 'latest', label: t('version.fact.latest'), value: latestText, mono: true, accent: phase === 'done' && latest && current && compareVersions(latest, current) > 0 },
        { key: 'package', label: t('version.fact.package'), value: info.name || VERSION_PLUGIN_NAME, mono: true },
        { key: 'author', label: t('version.fact.author'), value: info.author || 'FelixSun' },
        { key: 'license', label: t('version.fact.license'), value: info.license || 'Apache-2.0' },
        { key: 'dshSupport', label: t('version.fact.dshSupport'), value: info.dshMinimum || '>=0.2.2-rc.5', mono: true },
        { key: 'verified', label: t('version.fact.verified'), value: verified, mono: true },
        { key: 'artifact', label: t('version.fact.artifact'), value: `${VERSION_PLUGIN_NAME}-${current || 'latest'}.tar.gz`, mono: true },
      ]
      return h('dl', { className: 'sc-ver-facts' },
        rows.map((row) => h('div', { key: row.key, className: 'sc-ver-fact' },
          h('dt', null, row.label),
          h('dd', { className: `${row.mono ? 'mono' : ''}${row.accent ? ' accent' : ''}`.trim() || undefined }, row.value))))
    }

    function useDialogDismiss(onClose) {
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') onClose() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose])
    }

    function VersionChangelogDialog(props) {
      useLocaleRevision()
      const { onClose } = props
      useDialogDismiss(onClose)
      const entries = VERSION_CHANGELOG
      return h('div', {
        className: 'sc-ver-modal-veil', role: 'presentation',
        onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() },
      },
      h('div', { className: 'sc-ver-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'scVerChangelogTitle' },
        h('div', { className: 'sc-ver-dialog-head' },
          h('h3', { id: 'scVerChangelogTitle' }, t('version.changelog')),
          h('button', { type: 'button', className: 'sc-ver-dialog-x', onClick: onClose, 'aria-label': t('action.close') }, '×')),
        h('div', { className: 'sc-ver-dialog-body' },
          h('div', { className: 'sc-ver-log-list' },
            entries.map((entry, index) => h('div', { key: entry.version, className: 'sc-ver-log-card' },
              h('div', { className: 'sc-ver-log-head' },
                h('span', null, `v${entry.version}`),
                index === 0 ? h('span', { className: 'sc-ver-log-tag' }, t('version.latestTag')) : null,
                h('span', { className: 'sc-ver-log-date' }, entry.date)),
              h('ul', null, entry.items.map((item) => h('li', { key: item }, item))))))),
        h('div', { className: 'sc-ver-dialog-foot' },
          h('button', { type: 'button', className: 'sc-ver-action sc-ver-action--primary', onClick: onClose }, t('action.close')))))
    }

    function VersionUpdateDialog(props) {
      useLocaleRevision()
      const { current, latest, onClose } = props
      useDialogDismiss(onClose)
      const entry = VERSION_CHANGELOG.find((item) => item.version === latest)
      return h('div', {
        className: 'sc-ver-modal-veil', role: 'presentation',
        onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() },
      },
      h('div', { className: 'sc-ver-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'scVerUpdateTitle' },
        h('div', { className: 'sc-ver-dialog-head' },
          h('h3', { id: 'scVerUpdateTitle' }, t('version.updateTitle')),
          h('button', { type: 'button', className: 'sc-ver-dialog-x', onClick: onClose, 'aria-label': t('action.close') }, '×')),
        h('div', { className: 'sc-ver-dialog-body' },
          h('div', { className: 'sc-ver-up-pill' },
            h('span', { className: 'old' }, current || '—'),
            h('span', { className: 'chev', 'aria-hidden': true }, h(VersionIcon, { name: 'chevron', size: 15 })),
            h('span', { className: 'new' }, latest)),
          h('div', { className: 'sc-ver-up-meta' },
            h('span', { className: 'k' }, t('version.updateSource')),
            h('span', { className: 'v sc-ver-mono' }, t('version.updateSourceValue'))),
          h('div', { className: 'sc-ver-up-meta' },
            h('span', { className: 'k' }, t('version.updatePackage')),
            h('span', { className: 'v sc-ver-mono' }, `${VERSION_PLUGIN_NAME}-${latest}.tar.gz`)),
          entry
            ? h('div', null,
              h('p', { className: 'sc-ver-up-note' }, h('b', null, t('version.updateNotes', { version: latest }))),
              h('ul', { className: 'sc-ver-up-steps' }, entry.items.map((item) => h('li', { key: item }, item))))
            : h('p', { className: 'sc-ver-up-note' }, t('version.unknownNotes', { version: latest })),
          h('div', null,
            h('p', { className: 'sc-ver-up-note' }, h('b', null, t('version.updateManualTitle'))),
            h('p', { className: 'sc-ver-up-note' }, t('version.updateManual')),
            h('p', { className: 'sc-ver-up-note' }, t('version.updateManualSteps')))),
        h('div', { className: 'sc-ver-dialog-foot' },
          h('a', {
            className: 'sc-ver-action', href: VERSION_RELEASES_URL, target: '_blank', rel: 'noreferrer',
            style: { textDecoration: 'none' },
          }, t('version.openReleases'), h(VersionIcon, { name: 'external', size: 13 })),
          h('button', { type: 'button', className: 'sc-ver-action', onClick: onClose }, t('action.close')))))
    }

    function isOurSubject(subject) {
      return Boolean(subject && subject.kind === 'bundle' && subject.pkg && subject.pkg.name === VERSION_PLUGIN_NAME)
    }

    /** 原生详情页头部动作：检查更新 / 查看更新 vX。 */
    function PluginVersionActions(props) {
      useLocaleRevision()
      const mine = isOurSubject(props.subject)
      if (mine && hubServiceStore.get().hubActive) return null
      const state = useVersionState()
      const [updateOpen, setUpdateOpen] = useState(false)
      useEffect(() => {
        if (mine && versionStore.get().phase === 'idle') void checkVersionRemote()
      }, [mine])
      if (!mine) return null
      const current = (props.subject.pkg && props.subject.pkg.version) || ''
      const latest = state.latest
      const hasUpdate = state.phase === 'done' && latest && current && compareVersions(latest, current) > 0
      const busy = state.phase === 'checking'
      const label = busy ? t('version.checking') : (hasUpdate ? t('version.viewUpdate', { version: latest }) : t('version.check'))
      const onClick = () => {
        if (busy) return
        if (hasUpdate) { setUpdateOpen(true); return }
        void checkVersionRemote()
      }
      return h('span', { className: 'sc-ver-action-wrap' },
        h('button', {
          type: 'button', className: `sc-ver-action${hasUpdate ? ' sc-ver-action--primary' : ''}`,
          disabled: busy, 'aria-busy': busy ? 'true' : undefined, onClick,
        },
        h(VersionIcon, { name: hasUpdate ? 'up' : 'refresh', size: 14, className: busy ? 'sc-ver-spin' : undefined }),
        label),
        hasUpdate && updateOpen ? h(VersionUpdateDialog, { current, latest, onClose: () => setUpdateOpen(false) }) : null)
    }

    /** 原生详情页的版本信息区（右栏样式的状态卡 + 完整事实表）。 */
    function PluginVersionSection(props) {
      useLocaleRevision()
      const mine = isOurSubject(props.subject)
      if (mine && hubServiceStore.get().hubActive) return null
      const state = useVersionState()
      const meta = usePluginMetaInfo()
      const [dialog, setDialog] = useState(null)
      useEffect(() => {
        if (mine && versionStore.get().phase === 'idle') void checkVersionRemote()
      }, [mine])
      if (!mine) return null
      const pkg = props.subject.pkg
      const current = pkg.version || (meta && meta.version) || ''
      const latest = state.latest
      const phase = state.phase
      const hasUpdate = phase === 'done' && latest && current && compareVersions(latest, current) > 0
      const ahead = phase === 'done' && latest && current && compareVersions(current, latest) > 0
      const closeDialog = () => setDialog(null)
      return h('section', { className: 'sc-ver', 'aria-label': t('version.title') },
        h('div', { className: 'sc-ver-head' },
          h('h2', { className: 'sc-ver-title' }, t('version.title')),
          h('button', {
            type: 'button', className: 'sc-ver-check', disabled: phase === 'checking',
            onClick: () => { void checkVersionRemote() },
          },
          h(VersionIcon, { name: 'refresh', size: 13, className: phase === 'checking' ? 'sc-ver-spin' : undefined }),
          phase === 'checking' ? t('version.checking') : t('version.recheck'))),
        h(VersionStatusCard, {
          phase, latest, checkedAt: state.checkedAt, hasUpdate, ahead,
          onUpdate: () => setDialog('update'),
        }),
        h(VersionFacts, { current, latest, phase, meta }),
        h('div', { className: 'sc-ver-links' },
          h('a', {
            className: 'sc-ver-link', href: VERSION_REPO_URL, target: '_blank', rel: 'noreferrer',
          }, t('version.github'), h(VersionIcon, { name: 'external', size: 12 })),
          h('button', { type: 'button', className: 'sc-ver-link', onClick: () => setDialog('changelog') }, t('version.changelog'))),
        dialog === 'changelog' ? h(VersionChangelogDialog, { onClose: closeDialog }) : null,
        dialog === 'update' && hasUpdate ? h(VersionUpdateDialog, { current, latest, onClose: closeDialog }) : null)
    }


    /* ------------------------------------------------------ 弹窗 */

    function Modal(props) {
      const { title, meta, onClose, children, footer, wide, danger, compact } = props
      useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose])

      const dialogStyle = {}
      if (wide) dialogStyle.width = 'min(780px,100%)'
      if (danger) {
        dialogStyle.borderColor = 'var(--danger)'
        dialogStyle.boxShadow = '0 0 0 2px color-mix(in srgb, var(--danger) 35%, transparent), 0 22px 52px rgba(0,0,0,.28)'
      }
      return h('div', {
        className: 'sc-veil',
        onMouseDown: (e) => { if (e.target === e.currentTarget) onClose() },
      },
      h('div', {
        className: `sc-modal${compact ? ' sc-modal--compact' : ''}`, role: 'dialog', 'aria-modal': 'true',
        style: Object.keys(dialogStyle).length > 0 ? dialogStyle : undefined,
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

    function Toast(props) {
      const { toast, onClose, inline = false } = props
      useEffect(() => {
        const timer = setTimeout(() => onClose(), toast.action ? 12000 : 5000)
        return () => clearTimeout(timer)
      }, [toast.id, onClose])
      return h('div', { className: `sc-toast${inline ? ' sc-toast--inline' : ''}`, 'data-tone': toast.tone || 'ok', role: 'status' },
        h('span', { className: 'sc-toast-text' }, toast.text),
        toast.action ? h('button', {
          type: 'button', className: 'sc-toast-action',
          onClick: () => {
            try { toast.action.onClick() } finally { onClose() }
          },
        }, toast.action.label) : null,
        h('button', { type: 'button', className: 'sc-toast-x', onClick: onClose, 'aria-label': t('action.close') }, '×'))
    }

    function MigratePickerModal(props) {
      const { ids, sourceWorkspaceId, workspaces, onClose } = props
      const [query, setQuery] = useState('')
      const [busy, setBusy] = useState(false)
      const needle = query.trim().toLowerCase()
      const list = (workspaces || []).filter((workspace) => {
        if (needle === '') return true
        return String(workspace.title || '').toLowerCase().includes(needle)
          || String(workspace.path || '').toLowerCase().includes(needle)
      })
      const choose = (workspace) => {
        if (busy) return
        if (String(workspace.workspaceId) === String(sourceWorkspaceId)) return
        const targetIds = new Set((workspace.sessionIds || []).map(String))
        const idsToMove = ids.filter((id) => !targetIds.has(String(id)))
        if (idsToMove.length === 0) return
        setBusy(true)
        onClose()
        void performMigrate(idsToMove, String(workspace.workspaceId), workspace.title || workspace.path || '')
      }
      return h(Modal, {
        title: t('picker.title'),
        meta: t('picker.meta', { n: ids.length }),
        onClose: () => { if (!busy) onClose() },
      },
      h('input', {
        className: 'sc-input', type: 'search', placeholder: t('picker.search'),
        value: query, onChange: (e) => setQuery(e.target.value), autoFocus: true,
      }),
      h('div', { className: 'sc-picker-list' },
        list.length === 0
          ? h('div', { className: 'sc-empty' }, t('picker.empty'))
          : list.map((workspace) => {
            const current = String(workspace.workspaceId) === String(sourceWorkspaceId)
            return h('button', {
              key: String(workspace.workspaceId),
              type: 'button',
              className: 'sc-picker-item',
              disabled: current || busy,
              onClick: () => choose(workspace),
            },
            h('span', { className: 'sc-picker-name' }, workspace.title || workspace.path || String(workspace.workspaceId)),
            current ? h('span', { className: 'sc-tag', 'data-tone': 'muted' }, t('picker.current')) : null)
          })))
    }

    function DirectDeleteModal(props) {
      const { ids, onClose } = props
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const [data, setData] = useState(null)
      const selection = useSelectionStore()
      useEffect(() => {
        let alive = true
        fetchInventory()
          .then((next) => { if (alive) setData(next) })
          .catch(() => {})
        return () => { alive = false }
      }, [])
      const sourceSessions = data && Array.isArray(data.sessions)
        ? data.sessions
        : (selection.sessions || [])
      const byId = new Map(sourceSessions.map((session) => [String(session.id), session]))
      const targets = ids.map((id) => byId.get(String(id)) || { id: String(id), title: String(id), bytes: 0 })
      const bytes = targets.reduce((sum, session) => sum + (session.bytes || 0), 0)
      const confirm = async () => {
        if (busy) return
        setBusy(true)
        setError(null)
        try {
          const result = await postJson('purge', { ids })
          const results = Array.isArray(result.results) ? result.results : []
          const done = results.filter((item) => item.ok)
          const blocked = results.filter((item) => item.code === 'busy')
          onClose()
          selectionStore.remove(done.map((item) => item.id))
          refreshBus.bump()
          const parts = []
          if (done.length > 0) parts.push(t('toast.purged', { n: done.length }))
          if (blocked.length > 0) parts.push(t('toast.busyBlocked', { n: blocked.length }))
          if (parts.length === 0) {
            showToast(t('toast.deleteFailed'), 'error')
          } else {
            const tone = blocked.length > 0 ? (done.length > 0 ? 'warn' : 'error') : 'ok'
            showToast(parts.join(' · '), tone)
          }
        } catch (failure) {
          setBusy(false)
          setError(failure && failure.code ? failure.code : t('toast.deleteFailed'))
        }
      }
      return h(Modal, {
        title: t('direct.title'),
        meta: t('direct.desc', { n: targets.length, size: formatBytes(bytes) }),
        onClose: () => { if (!busy) onClose() },
        danger: true,
        footer: [
          h('button', { key: 'c', type: 'button', className: 'sc-btn', disabled: busy, onClick: onClose }, t('action.cancel')),
          h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--danger', disabled: busy, onClick: () => { void confirm() } }, t('direct.confirm')),
        ],
      },
      h('div', { className: 'sc-warnbox' }, h('span', null, t('direct.warning'))),
      h('div', { className: 'sc-confirm-list' },
        targets.slice(0, 8).map((session) => h('div', { key: session.id, className: 'sc-confirm-item' },
          h('b', null, session.title || session.id),
          h('em', null, formatBytes(session.bytes || 0)))),
        targets.length > 8 ? h('div', { className: 'sc-confirm-item', style: { color: 'var(--faint)' } },
          h('b', null, t('purge.more', { n: targets.length - 8 }))) : null),
      error ? h('div', { className: 'sc-warnbox' }, h('span', null, error)) : null)
    }

    function SessionCleanupMenuLegacy(props) {
      useLocaleRevision()
      const { sessionId, useMenuOpenState } = props
      const [, setMenuOpen] = useMenuOpenState()
      const snapshot = useWorkspaceSnapshot()
      const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
      const source = workspaceForSession(items, sessionId)
      const ids = selectionIdsFor(sessionId)
      const close = () => { try { setMenuOpen(false) } catch {} }
      return h(React.Fragment, null,
        h('button', {
          type: 'button', role: 'menuitem', className: 'sc-menu-item',
          onClick: () => {
            close()
            uiStore.openPicker({ ids, sourceWorkspaceId: source ? String(source.workspaceId) : null })
          },
        }, t('menu.migrate')),
        h('div', { role: 'separator', className: 'sc-menu-sep' }),
        h('button', {
          type: 'button', role: 'menuitem', className: 'sc-menu-item',
          onClick: () => { close(); performDeleteSessions(ids) },
        }, t('menu.deleteSession')))
    }

    function createDragGhost(title, count) {
      const ghost = document.createElement('div')
      ghost.className = 'sc-drag-ghost'
      const titleEl = document.createElement('div')
      titleEl.className = 'sc-drag-ghost-title'
      titleEl.textContent = title || 'Session'
      ghost.appendChild(titleEl)
      if (count > 1) {
        const badge = document.createElement('div')
        badge.className = 'sc-drag-ghost-badge'
        badge.textContent = t('drag.badge', { n: count })
        ghost.appendChild(badge)
      }
      return ghost
    }

    function CleanupOverlay() {
      useLocaleRevision()
      const ui = useUiStore()
      const panelOpen = usePanelOpen()
      const workspaceSnapshot = useWorkspaceSnapshot()
      const [drag, setDrag] = useState(null)
      const dragRef = useRef(null)
      const workspaces = workspaceSnapshot && Array.isArray(workspaceSnapshot.items)
        ? workspaceSnapshot.items
        : []

      useEffect(() => {
        const SESSION_DRAG_TYPE = 'application/x-dsh-session'

        const clearHighlight = () => {
          document.querySelectorAll('.sc-drop-target, .sc-drop-forbidden').forEach((element) => {
            element.classList.remove('sc-drop-target', 'sc-drop-forbidden')
          })
        }
        const cleanupDrag = () => {
          dragRef.current = null
          setDrag(null)
          clearHighlight()
        }
        const menuOpen = () => {
          try {
            const menus = getContextMenus()
            return Boolean(menus && menus.active && menus.active.getSnapshot() !== null)
          } catch {
            return false
          }
        }
        const onDragStartCapture = (e) => {
          if (menuOpen()) {
            e.preventDefault()
            e.stopPropagation()
          }
        }
        const onDragStart = (e) => {
          const dataTransfer = e.dataTransfer
          if (!dataTransfer || !dataTransfer.types) return
          const types = Array.from(dataTransfer.types || [])
          if (!types.includes(SESSION_DRAG_TYPE)) return
          if (dragRef.current) return
          const id = String(dataTransfer.getData(SESSION_DRAG_TYPE) || '')
          if (id === '') return
          const row = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('[data-row-key^="session:"]')
            : null
          const titleElement = row ? row.querySelector('[class*="title"]') : null
          const title = String(titleElement ? titleElement.textContent : (row ? row.textContent : '') || '').trim()
          const selection = selectionStore.get()
          const ids = selection.ids.has(id) && selection.ids.size > 1 ? [...selection.ids] : [id]
          const snapshot = getWorkspaceSnapshot()
          const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
          const source = workspaceForSession(items, id)
          const info = {
            ids,
            anchorId: id,
            title,
            sourceWorkspaceId: source ? String(source.workspaceId) : null,
            targetWorkspaceId: null,
            targetTitle: '',
            valid: false,
            lastRender: 0,
          }
          dragRef.current = info
          setDrag({ ...info, x: e.clientX, y: e.clientY })
          try {
            const ghost = createDragGhost(title, ids.length)
            document.body.appendChild(ghost)
            dataTransfer.setDragImage(ghost, 16, 16)
            setTimeout(() => { try { ghost.remove() } catch {} }, 0)
          } catch {}
        }
        const onDragOver = (e) => {
          const info = dragRef.current
          if (!info) return
          const dataTransfer = e.dataTransfer
          if (!dataTransfer || !dataTransfer.types) return
          if (!Array.from(dataTransfer.types || []).includes(SESSION_DRAG_TYPE)) return
          const row = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('[data-row-key^="workspace:"]')
            : null
          if (!row) {
            if (info.targetWorkspaceId !== null) {
              info.targetWorkspaceId = null
              info.targetTitle = ''
              info.valid = false
              clearHighlight()
              setDrag((current) => current ? { ...current, targetWorkspaceId: null, targetTitle: '', valid: false } : current)
            }
            return
          }
          const workspaceId = String(row.getAttribute('data-row-key') || '').slice('workspace:'.length)
          if (workspaceId === '') return
          const snapshot = getWorkspaceSnapshot()
          const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
          const target = items.find((workspace) => String(workspace.workspaceId) === workspaceId)
          if (!target) return
          const targetIds = new Set((target.sessionIds || []).map(String))
          const idsToMove = info.ids.filter((id) => !targetIds.has(String(id)))
          const valid = idsToMove.length > 0 && workspaceId !== info.sourceWorkspaceId
          clearHighlight()
          row.classList.add(valid ? 'sc-drop-target' : 'sc-drop-forbidden')
          if (valid) {
            e.preventDefault()
            e.stopPropagation()
            dataTransfer.dropEffect = 'copy'
          } else {
            dataTransfer.dropEffect = 'none'
          }
          const title = target.title || target.path || workspaceId
          const moveKey = idsToMove.join(',')
          const changed = info.targetWorkspaceId !== workspaceId || info.valid !== valid || info.moveKey !== moveKey
          info.targetWorkspaceId = workspaceId
          info.targetTitle = title
          info.valid = valid
          info.idsToMove = idsToMove
          info.moveKey = moveKey
          const now = Date.now()
          if (changed || now - info.lastRender > 60) {
            info.lastRender = now
            setDrag((current) => current ? {
              ...current, targetWorkspaceId: workspaceId, targetTitle: title, valid,
              x: e.clientX, y: e.clientY,
            } : current)
          }
        }
        const onDrop = (e) => {
          const info = dragRef.current
          if (!info) return
          const dataTransfer = e.dataTransfer
          if (!dataTransfer || !dataTransfer.types) return
          if (!Array.from(dataTransfer.types || []).includes(SESSION_DRAG_TYPE)) return
          const row = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('[data-row-key^="workspace:"]')
            : null
          if (!row) return
          const workspaceId = String(row.getAttribute('data-row-key') || '').slice('workspace:'.length)
          if (workspaceId === '' || workspaceId === info.sourceWorkspaceId) return
          const snapshot = getWorkspaceSnapshot()
          const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
          const target = items.find((workspace) => String(workspace.workspaceId) === workspaceId)
          if (!target) return
          const targetIds = new Set((target.sessionIds || []).map(String))
          const idsToMove = info.ids.filter((id) => !targetIds.has(String(id)))
          if (idsToMove.length === 0) return
          e.preventDefault()
          e.stopPropagation()
          const title = target.title || target.path || workspaceId
          cleanupDrag()
          void performMigrate(idsToMove, workspaceId, title)
        }
        const onDragEnd = () => { cleanupDrag() }

        document.addEventListener('dragstart', onDragStartCapture, true)
        document.addEventListener('dragstart', onDragStart, false)
        document.addEventListener('dragover', onDragOver, true)
        document.addEventListener('drop', onDrop, true)
        document.addEventListener('dragend', onDragEnd, true)
        return () => {
          document.removeEventListener('dragstart', onDragStartCapture, true)
          document.removeEventListener('dragstart', onDragStart, false)
          document.removeEventListener('dragover', onDragOver, true)
          document.removeEventListener('drop', onDrop, true)
          document.removeEventListener('dragend', onDragEnd, true)
          clearHighlight()
          dragRef.current = null
        }
      }, [])

      return h('div', { className: 'sc' },
        h(StyleTag),
        ui.picker ? h(MigratePickerModal, {
          ids: ui.picker.ids,
          sourceWorkspaceId: ui.picker.sourceWorkspaceId,
          workspaces,
          onClose: uiStore.closePicker,
        }) : null,
        ui.confirmDelete ? h(DirectDeleteModal, {
          ids: ui.confirmDelete.ids,
          onClose: uiStore.closeConfirmDelete,
        }) : null,
        drag && drag.targetWorkspaceId !== null ? h('div', {
          className: 'sc-drag-hint',
          style: { left: drag.x, top: drag.y },
        }, drag.valid ? t('drag.drop', { title: drag.targetTitle }) : t('drag.forbidden')) : null,
        !panelOpen && ui.toast ? h(Toast, { toast: ui.toast, onClose: uiStore.clearToast }) : null)
    }



    /* ------------------------------------------------------ 插件设置页（DSH 原生插件详情 → 设置） */

    /**
     * 配置表单的字段顺序与默认值（仅供 UI 展示；真实值由 DSH settings 提供）。
     * 字段名与 Host 的 Config schema 一一对应。
     */
    const CONFIG_DEFAULTS = {
      retentionDays: 7,
      pageSize: 10,
      autoSweep: true,
      allowRunning: false,
      directDelete: false,
    }

    /**
     * 插件设置页：原生插件详情页「设置」标签里的表单。
     * 值来自 DSH 的 configForms（volatile 字段，改动立即生效，无需重启插件）。
     * 不渲染任何字段下方的小字说明；只在风险状态（保留天数为 0 / 直接删除模式开启）出现提示。
     */
    function useConfigFormState(form) {
      const [snapshot, setSnapshot] = useState(() => (
        form && typeof form.getSnapshot === 'function'
          ? form.getSnapshot()
          : { status: 'unavailable', value: undefined }
      ))
      useEffect(() => {
        if (!form || typeof form.subscribe !== 'function' || typeof form.getSnapshot !== 'function') {
          setSnapshot({ status: 'unavailable', value: undefined })
          return undefined
        }
        const sync = () => setSnapshot(form.getSnapshot())
        sync()
        return form.subscribe(sync)
      }, [form])
      return snapshot
    }

    function PluginSettingsCard(props) {
      useLocaleRevision()
      const form = props.form || props.configForm || null
      const state = useConfigFormState(form)
      const ready = state.status === 'ready' && state.value !== undefined
      const writable = ready && state.writable !== false
      const values = { ...CONFIG_DEFAULTS, ...(ready ? state.value : {}) }
      const [busyKey, setBusyKey] = useState(null)
      const [saveState, setSaveState] = useState({ tone: '', text: '' })
      const [menuOpen, setMenuOpen] = useState(false)
      const [copied, setCopied] = useState(false)
      const pageMenuRef = useRef(null)
      const saveTimer = useRef(null)
      const rootRef = useRef(null)

      const flashSaved = useCallback((key) => {
        setBusyKey(null)
        setSaveState({ tone: 'ok', text: t('settings.saved') })
        if (saveTimer.current) clearTimeout(saveTimer.current)
        saveTimer.current = setTimeout(() => {
          setSaveState({ tone: '', text: '' })
          saveTimer.current = null
        }, 2200)
      }, [])

      const saveField = useCallback((key, next) => {
        if (!writable || busyKey !== null) return
        if (values[key] === next) return
        setBusyKey(key)
        setSaveState({ tone: '', text: '' })
        let pending
        try {
          pending = form.mutate([{ op: 'set', path: [key], value: next }])
        } catch (error) {
          setBusyKey(null)
          setSaveState({ tone: 'error', text: t('settings.saveFailed') })
          return
        }
        Promise.resolve(pending).then((ok) => {
          if (ok) flashSaved(key)
          else {
            setBusyKey(null)
            setSaveState({ tone: 'error', text: t('settings.saveFailed') })
          }
        }, () => {
          setBusyKey(null)
          setSaveState({ tone: 'error', text: t('settings.saveFailed') })
        })
      }, [writable, busyKey, values, form, flashSaved])

      const resetDefaults = useCallback(() => {
        if (!writable || busyKey !== null) return
        setBusyKey('reset')
        setSaveState({ tone: '', text: '' })
        const ops = Object.keys(CONFIG_DEFAULTS).map((key) => ({ op: 'unset', path: [key] }))
        let pending
        try {
          pending = form.mutate(ops)
        } catch (error) {
          setBusyKey(null)
          setSaveState({ tone: 'error', text: t('settings.saveFailed') })
          return
        }
        Promise.resolve(pending).then((ok) => {
          if (ok) flashSaved('reset')
          else {
            setBusyKey(null)
            setSaveState({ tone: 'error', text: t('settings.saveFailed') })
          }
        }, () => {
          setBusyKey(null)
          setSaveState({ tone: 'error', text: t('settings.saveFailed') })
        })
      }, [writable, busyKey, form, flashSaved])

      useEffect(() => {
        return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
      }, [])

      useEffect(() => {
        if (!menuOpen) return
        const onDown = (event) => {
          if (pageMenuRef.current && !pageMenuRef.current.contains(event.target)) setMenuOpen(false)
        }
        const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false) }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onDown)
          document.removeEventListener('keydown', onKey)
        }
      }, [menuOpen])

      const trashPath = (typeof props.trashPath === 'string' && props.trashPath !== '')
        ? props.trashPath
        : '~/.dsh/trash/dsh-session-cleanup'

      const copyPath = useCallback(async () => {
        try { await navigator.clipboard.writeText(trashPath) } catch { /* 剪贴板不可用时仍给出反馈 */ }
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }, [trashPath])

      const retention = Number(values.retentionDays)
      const retentionNum = Number.isFinite(retention) ? Math.min(365, Math.max(0, Math.floor(retention))) : 7
      const stepRetention = (delta) => {
        if (!writable || busyKey !== null) return
        const next = Math.min(365, Math.max(0, retentionNum + delta))
        saveField('retentionDays', next)
      }
      const onRetentionInput = (event) => {
        const raw = event.target.value
        if (raw === '') return
        const num = Number(raw)
        if (!Number.isFinite(num)) return
        const next = Math.min(365, Math.max(0, Math.floor(num)))
        saveField('retentionDays', next)
      }
      const setSwitch = (key, on) => saveField(key, on)

      const disabled = !writable || busyKey !== null

      const rowLabel = (label) => h('div', { className: 'sc-set-label' }, h('b', null, label))

      const switchRow = (key, label, extra) => h('div', { className: 'sc-set-row' },
        rowLabel(label),
        h('div', { className: 'sc-set-ctl' },
          h('button', {
            type: 'button', className: `sc-set-switch${extra ? ' is-danger' : ''}`, role: 'switch',
            'aria-checked': values[key] ? 'true' : 'false', 'aria-label': label,
            disabled,
            onClick: () => setSwitch(key, !values[key]),
          })))

      const PAGE_SIZES = [5, 10, 20, 50]

      return h('div', { className: 'sc-set', ref: rootRef },

        state.status === 'unavailable'
          ? h('p', { className: 'sc-set-note', role: 'status' }, t('settings.unavailable'))
          : null,
        state.status === 'ready' && !writable
          ? h('p', { className: 'sc-set-note', role: 'status' }, t('settings.readOnly'))
          : null,
        state.status === 'loading'
          ? h('p', { className: 'sc-set-note', role: 'status' }, t('settings.loading'))
          : null,

        // ---------- 常规 ----------
        h('div', { className: 'sc-set-group', role: 'group', 'aria-label': t('settings.group.general') },
          h('div', { className: 'sc-set-title' }, t('settings.group.general')),
          h('div', { className: 'sc-set-row' },
            h('div', { className: 'sc-set-label' },
              h('b', null, t('settings.retention')),
              retentionNum === 0 ? h('span', { className: 'sc-set-warn' }, t('settings.retentionWarn')) : null),
            h('div', { className: 'sc-set-ctl' },
              h('div', { className: 'sc-set-num' },
                h('button', { type: 'button', disabled, 'aria-label': '-', onClick: () => stepRetention(-1) }, '−'),
                h('input', {
                  type: 'number', min: 0, max: 365, value: retentionNum,
                  disabled, 'aria-label': t('settings.retention'),
                  onChange: onRetentionInput,
                }),
                h('button', { type: 'button', disabled, 'aria-label': '+', onClick: () => stepRetention(1) }, '+'),
                h('span', { className: 'sc-set-unit' }, t('settings.retention.unitShort'))))),
          h('div', { className: 'sc-set-row' },
            rowLabel(t('settings.pageSize')),
            h('div', { className: 'sc-set-ctl sc-set-select' },
              h('button', {
                type: 'button', className: 'sc-set-pill', id: 'scSetPageSize',
                'aria-haspopup': 'listbox', 'aria-expanded': menuOpen ? 'true' : 'false',
                disabled,
                onClick: () => setMenuOpen((open) => !open),
              },
                h('span', null, t('settings.pageSize.unit', { n: Number(values.pageSize) })),
                h('svg', { width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M6 9l6 6 6-6' }))),
              menuOpen ? h('div', {
                ref: pageMenuRef, className: 'sc-set-menu', role: 'listbox', 'aria-label': t('settings.pageSize'),
              }, PAGE_SIZES.map((n) => h('button', {
                key: n, type: 'button', role: 'option', 'aria-selected': Number(values.pageSize) === n ? 'true' : 'false',
                className: 'sc-set-opt',
                onClick: () => { setMenuOpen(false); saveField('pageSize', n) },
              }, t('settings.pageSize.unit', { n }), Number(values.pageSize) === n
                ? h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M20 6L9 17l-5-5' }))
                : null))) : null)),
          h('div', { className: 'sc-set-row sc-set-row--stack' },
            rowLabel(t('settings.location')),
            h('div', { className: 'sc-set-path' },
              h('span', { className: 'sc-set-path-val', title: trashPath }, trashPath),
              h('button', {
                type: 'button', className: 'sc-set-copy',
                onClick: copyPath,
              }, copied ? t('settings.copied') : t('settings.copy'))))),

        // ---------- 自动化 ----------
        h('div', { className: 'sc-set-group', role: 'group', 'aria-label': t('settings.group.automation') },
          h('div', { className: 'sc-set-title' }, t('settings.group.automation')),
          switchRow('autoSweep', t('settings.autoSweep')),
          switchRow('allowRunning', t('settings.allowRunning'))),

        // ---------- 危险操作 ----------
        h('div', { className: 'sc-set-danger' },
          h('div', { className: 'sc-set-title sc-set-title--danger' },
            h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
              h('path', { d: 'M12 3l9.5 16.5h-19z' }), h('path', { d: 'M12 9v5' }), h('path', { d: 'M12 17.5h.01' })),
            t('settings.group.danger')),
          switchRow('directDelete', t('settings.directDelete'), true),
          values.directDelete
            ? h('div', { className: 'sc-set-alert' }, t('settings.directDeleteAlert'))
            : null),

        // ---------- 底部状态栏 ----------
        h('div', { className: 'sc-set-foot' },
          h('span', { className: 'sc-set-dot', 'data-tone': saveState.tone, 'aria-hidden': true }),
          h('span', { className: 'sc-set-foot-text', 'data-tone': saveState.tone, role: 'status' },
            saveState.text || (ready ? t('settings.autoSave') : '')),
          h('button', {
            type: 'button', className: 'sc-set-reset', disabled,
            onClick: resetDefaults,
          }, t('settings.reset'))))
    }

    /**
     * 读取插件自身的设置状态：inventory 里的回收站路径来自 Host，
     * 表单字段来自 DSH configForms（volatile）。
     */
    function PluginSettingsPage(props) {
      const [trashPath, setTrashPath] = useState('')
      useEffect(() => {
        let alive = true
        fetchInventory().then((data) => {
          if (!alive) return
          const path = data && data.preferences && data.preferences.trashPath
          if (typeof path === 'string') setTrashPath(path)
        }, () => {})
        return () => { alive = false }
      }, [])
      return h(PluginSettingsCard, { configForm: props.configForm, trashPath })
    }

    /* ------------------------------------------------------ 自定义插件详情页 */
    /* DSH 官方 pluginSections + plugins.section.detail 扩展点：完整对齐 demo 的双栏版本页。 */

    const HUB_SECTION_ID = 'dsh-session-cleanup-hub'
    const HUB_SECTION_ENTRY = 'detail'

    const hubServiceStore = (() => {
      let state = {
        pkg: null, plugins: null, status: 'idle', error: null,
        busy: null, notice: null,
        enabled: null, installed: null, removable: null, update: null, source: null,
        actions: null, loadedOnce: false, form: null, pm: null, nav: null, hubActive: false,
      }
      const listeners = new Set()
      const emit = () => { for (const listener of [...listeners]) { try { listener() } catch {} } }
      return {
        get() { return state },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        patch(next) {
          state = { ...state, ...next }
          emit()
          hubSectionEmit()
        },
      }
    })()

    function useHubService() {
      const [snapshot, setSnapshot] = useState(() => hubServiceStore.get())
      useEffect(() => hubServiceStore.subscribe(() => setSnapshot(hubServiceStore.get())), [])
      return snapshot
    }

    function hubRemoteOf(ctx) {
      const stored = hubServiceStore.get().pm
      if (stored && typeof stored.listBundles === 'function') return stored
      try {
        const direct = ctx && typeof ctx.get === 'function' ? ctx.get('remote:pluginManager') : undefined
        if (direct && typeof direct.listBundles === 'function') return direct
      } catch {}
      try {
        const remote = ctx && ctx.remote
        if (remote && remote.pluginManager && typeof remote.pluginManager.listBundles === 'function') return remote.pluginManager
      } catch {}
      try {
        const svc = ctx && typeof ctx.get === 'function' ? ctx.get('remote') : undefined
        if (svc && svc.pluginManager && typeof svc.pluginManager.listBundles === 'function') return svc.pluginManager
      } catch {}
      return null
    }

    async function hubRefresh(pmOverride) {
      const ctx = clientContext
      const pm = pmOverride || hubRemoteOf(ctx)
      if (!pm) { hubServiceStore.patch({ status: 'unavailable', error: 'no-remote' }); return }
      hubServiceStore.patch({ status: 'loading', error: null })
      try {
        const [bundles, plugins] = await Promise.all([
          pm.listBundles({}),
          typeof pm.listPlugins === 'function' ? pm.listPlugins() : Promise.resolve({ ok: true, value: [] }),
        ])
        if (!bundles || bundles.ok !== true) {
          hubServiceStore.patch({ status: 'error', error: bundles && bundles.error ? bundles.error.message || bundles.error.code : 'list-failed' })
          return
        }
        const list = Array.isArray(bundles.value) ? bundles.value : []
        const pkg = list.find((item) => item && item.name === VERSION_PLUGIN_NAME) || null
        hubServiceStore.patch({
          pkg, status: 'ready', loadedOnce: true,
          enabled: pkg ? Boolean(pkg.enabled) : null,
          installed: pkg ? Boolean(pkg.installed) : null,
          removable: pkg ? pkg.removable === true : null,
          update: pkg && pkg.update ? pkg.update : null,
          source: pkg && typeof pkg.source === 'string' ? pkg.source : null,
          error: pkg && pkg.error ? (pkg.error.message || pkg.error.diagnostic || pkg.error.code) : null,
        })
        const rawMeta = (pkg && pkg.meta) || {}
        const icon = typeof rawMeta.icon === 'string' ? rawMeta.icon : (rawMeta.icon && rawMeta.icon.en) || ''
        hubServiceStore.patch({
          meta: {
            icon: icon || '',
            title: hubLocalized(rawMeta.title, pkg && pkg.name) || t('panel.title'),
            description: hubLocalized(rawMeta.description, pkg && pkg.description) || '',
          },
        })
      } catch (failure) {
        hubServiceStore.patch({ status: 'error', error: failure && failure.message ? failure.message : String(failure) })
      }
    }

    function hubLocalized(value, fallback) {
      if (typeof value === 'string' && value) return value
      if (value && typeof value === 'object') {
        const zh = String(localeBridge.localeId || '').toLowerCase().startsWith('zh')
        const keys = zh ? ['zh', 'zh-CN', 'zh-cn', 'en'] : ['en', 'zh', 'zh-CN']
        for (const key of keys) if (typeof value[key] === 'string' && value[key]) return value[key]
        for (const key of Object.keys(value)) if (typeof value[key] === 'string' && value[key]) return value[key]
      }
      return fallback || ''
    }

    /** 原生启停/卸载调用：都走 DSH pluginManager Remote，与原生页面同一套实现。 */
    async function hubRunAction(action, payload) {
      if (hubServiceStore.get().busy) return
      hubServiceStore.patch({ busy: action })
      const pm = hubRemoteOf(clientContext)
      if (!pm) {
        hubServiceStore.patch({ busy: null, notice: { tone: 'error', text: t('hub.banner.failed', { reason: 'plugin manager unavailable' }) } })
        return
      }
      let result = null
      try {
        if (action === 'enable' || action === 'disable') {
          result = await pm.setBundleEnabled(VERSION_PLUGIN_NAME, action === 'enable')
        } else if (action === 'uninstall') {
          result = await pm.removeBundle(VERSION_PLUGIN_NAME)
        } else if (action === 'reinstall') {
          result = await pm.installBundle(payload && payload.spec ? payload.spec : 'github:FelixRaySun/dsh-session-cleanup')
        }
      } catch (failure) {
        result = { ok: false, error: { message: failure && failure.message ? failure.message : String(failure) } }
      }
      const ok = result && result.ok === true && result.value && result.value.application !== 'failed'
      if (ok) {
        const msgKey = action === 'enable' ? 'hub.banner.reenabled' : (action === 'disable' ? 'hub.banner.disabledSaved' : 'hub.banner.reinstalled')
        hubServiceStore.patch({ busy: null, notice: { tone: 'ok', text: t(msgKey) } })
      } else {
        const reason = result && result.error ? (result.error.message || result.error.diagnostic || result.error.code) : ''
        hubServiceStore.patch({ busy: null, notice: { tone: 'error', text: t('hub.banner.failed', { reason: reason || '—' }) } })
      }
      await hubRefresh()
    }

    function HubOverview() {
      useLocaleRevision()
      const V = 'sc-hub-ov'
      const FeatIcon = (props) => h('span', { className: 'sc-hub-feat-ico', 'aria-hidden': true }, props.children)
      const feature = (key, icon) => h('div', { key, className: 'sc-hub-feat' },
        h(FeatIcon, null, icon),
        h('div', { className: 'sc-hub-feat-k' }, t(`hub.overview.${key}.k`)),
        h('div', { className: 'sc-hub-feat-d' }, t(`hub.overview.${key}.d`)))
      const row = (key) => h('div', { key, className: 'sc-hub-tr' },
        h('span', { className: 'k' }, t(`hub.overview.${key}.k`)),
        h('span', { className: 'v' }, t(`hub.overview.${key}.v`)))
      const stateRow = (key, yes) => h('div', { key, className: 'sc-hub-tr sc-hub-tr--3' },
        h('span', { className: 'k' }, t(`hub.overview.${key}.k`)),
        h('span', { className: 'v' }, t(`hub.overview.${key}.v`)),
        h('span', { className: 'a' }, h('span', { className: `sc-hub-badge-${yes ? 'yes' : 'no'}` }, t(`hub.overview.${key}.a`))))
      const endPunct = String(localeBridge.localeId || '').toLowerCase().startsWith('zh') ? '。' : '.'
      const svg = (...children) => h('svg', {
        width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, ...children)
      return h('section', { className: 'sc-hub-page sc-hub-ov', 'aria-label': t('hub.tab.overview') },
        h('div', { className: 'sc-hub-ovintro' },
          h('p', null,
            h('strong', null, 'dsh-session-cleanup'), ' ', t('hub.overview.intro1'), ' ',
            h('b', null, t('hub.overview.intro2')), t('hub.overview.intro3'), ' ',
            h('span', { className: 'sc-hub-mono' }, 'workspace.json'), endPunct),
          h('div', { className: 'sc-hub-tags' },
            [t('hub.overview.tag.zero'), t('hub.overview.tag.noToken'), t('hub.overview.tag.dsh'), t('hub.overview.tag.license')]
              .map((tag) => h('span', { key: tag, className: 'sc-hub-tag' }, tag)))),

        h('h2', { className: 'sc-hub-h' }, t('hub.overview.core')),
        h('div', { className: 'sc-hub-feats' },
          feature('feat1', svg(h('path', { key: 'p1', d: 'M4 7h16' }), h('path', { key: 'p2', d: 'M9.5 7V5.2c0-.7.6-1.2 1.3-1.2h2.4c.7 0 1.3.5 1.3 1.2V7' }), h('path', { key: 'p3', d: 'M6.4 7l.8 11.1c.05.8.7 1.4 1.5 1.4h6.6c.8 0 1.45-.6 1.5-1.4L17.6 7' }))),
          feature('feat2', svg(h('path', { key: 'p1', d: 'M5 12h14' }), h('path', { key: 'p2', d: 'M13 6l6 6-6 6' }))),
          feature('feat3', svg(h('path', { key: 'p1', d: 'M12 3l8 4v5c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V7z' }), h('path', { key: 'p2', d: 'M9 12l2 2 4-4' }))),
          feature('feat4', svg(h('path', { key: 'p1', d: 'M4 6h16' }), h('path', { key: 'p2', d: 'M4 12h16' }), h('path', { key: 'p3', d: 'M4 18h10' }))),
          feature('feat5', svg(h('circle', { key: 'p1', cx: 12, cy: 12, r: 9 }), h('path', { key: 'p2', d: 'M12 7v5l3 2' }))),
          feature('feat6', svg(h('path', { key: 'p1', d: 'M4 7h16' }), h('path', { key: 'p2', d: 'M8 12h8' }), h('path', { key: 'p3', d: 'M10 17h4' })))),

        h('h2', { className: 'sc-hub-h' }, t('hub.overview.ui.title'), h('span', { className: 'n' }, t('hub.overview.ui.hint'))),
        h('div', { className: 'sc-hub-table' },
          h('div', { className: 'sc-hub-thead' }, h('span', null, t('hub.overview.ui.th1')), h('span', null, t('hub.overview.ui.th2'))),
          ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'].map((key) => row(`ui.${key}`))),

        h('h2', { className: 'sc-hub-h' }, t('hub.overview.state.title'), h('span', { className: 'n' }, t('hub.overview.state.hint'))),
        h('div', { className: 'sc-hub-table' },
          h('div', { className: 'sc-hub-thead sc-hub-thead--3' },
            h('span', null, t('hub.overview.state.th1')), h('span', null, t('hub.overview.state.th2')), h('span', { style: { textAlign: 'right' } }, t('hub.overview.state.th3'))),
          stateRow('state.r1', true), stateRow('state.r2', true), stateRow('state.r3', true), stateRow('state.r4', false), stateRow('state.r5', false)),

        h('h2', { className: 'sc-hub-h' }, t('hub.overview.install.title')),
        h('div', { className: 'sc-hub-code' },
          h('div', { className: 'sc-hub-code-h' }, t('hub.overview.install.codeHead')),
          h('pre', null, 'github:FelixRaySun/dsh-session-cleanup')),
        h('p', { className: 'sc-hub-note' },
          t('hub.overview.install.note1'), ' ', h('b', null, 'DSH → 插件 → 添加插件'), ' ', t('hub.overview.install.note2'), ' ',
          h('span', { className: 'sc-hub-mono' }, 'awesome-dsh-plugin'), ' ', t('hub.overview.install.note3')),
        h('div', { className: 'sc-hub-kv' },
          h('div', null, h('span', { className: 'k' }, t('hub.overview.data.dsh')), h('span', { className: 'v' }, t('hub.overview.data.dshValue'))),
          h('div', null, h('span', { className: 'k' }, t('hub.overview.data.platform')), h('span', { className: 'v' }, t('hub.overview.data.platformValue'))),
          h('div', null, h('span', { className: 'k' }, t('hub.overview.data.sessions')), h('span', { className: 'v' }, '~/.dsh/sessions · ~/.dsh/trash/dsh-session-cleanup')),
          h('div', null, h('span', { className: 'k' }, t('hub.overview.data.cache')), h('span', { className: 'v' }, '~/.dsh/storages/session_projcache · workspace.json')),
          h('div', null, h('span', { className: 'k' }, t('hub.overview.data.boundary')), h('span', { className: 'v' }, t('hub.overview.data.boundaryValue')))))
    }

    function HubVersionRail(props) {
      useLocaleRevision()
      const state = useVersionState()
      const meta = usePluginMetaInfo()
      const svc = useHubService()
      const [dialog, setDialog] = useState(null)
      useEffect(() => {
        if (versionStore.get().phase === 'idle') void checkVersionRemote()
      }, [])
      const pkg = svc.pkg || {}
      const info = meta || {}
      const current = pkg.version || info.version || ''
      const latest = state.latest
      const phase = state.phase
      const hasUpdate = phase === 'done' && latest && current && compareVersions(latest, current) > 0
      const ahead = phase === 'done' && latest && current && compareVersions(current, latest) > 0
      const isLocal = Boolean(svc.source && String(svc.source).startsWith('link:')) || (svc.update == null)
      const sourceText = svc.source || (svc.status === 'ready' ? `github:${VERSION_REPO_URL.replace(/^https?:\/\/github\.com\//, '')}` : '—')
      const artifact = `${VERSION_PLUGIN_NAME}-${latest || current || 'latest'}.tar.gz`
      const closeDialog = () => setDialog(null)
      return h('aside', { className: 'sc-hub-rail', 'aria-label': t('hub.version.title') },
        h('div', { className: 'sc-hub-verhead' },
          h('h2', { className: 'sc-hub-vertitle' }, t('hub.version.title')),
          h('button', {
            type: 'button', className: 'sc-hub-btn sc-hub-btn--ghost sc-hub-vercheck', disabled: phase === 'checking',
            onClick: () => { void checkVersionRemote() },
          },
          h(VersionIcon, { name: 'refresh', size: 13, className: phase === 'checking' ? 'sc-hub-spin' : undefined }),
          phase === 'checking' ? t('version.checking') : t('version.recheck'))),
        h(VersionStatusCard, {
          phase, latest, checkedAt: state.checkedAt, hasUpdate, ahead,
          onUpdate: () => setDialog('update'),
        }),
        h('dl', { className: 'sc-hub-facts' },
          [
            { key: 'current', label: t('hub.fact.current'), value: current || '—', mono: true },
            { key: 'latest', label: t('hub.fact.latest'), value: phase === 'checking' ? '…' : (latest || '—'), mono: true, accent: hasUpdate },
            { key: 'install', label: t('hub.fact.install'), value: isLocal ? t('hub.fact.localSource') : t('hub.fact.remoteSource') },
            { key: 'channel', label: t('hub.fact.channel'), value: isLocal ? t('hub.fact.channelLocal') : t('hub.fact.channelGithub') },
            { key: 'source', label: t('hub.fact.source'), value: sourceText, mono: true },
            { key: 'package', label: t('hub.fact.package'), value: info.name || VERSION_PLUGIN_NAME, mono: true },
            { key: 'author', label: t('hub.fact.author'), value: info.author || 'FelixSun' },
            { key: 'license', label: t('hub.fact.license'), value: info.license || 'Apache-2.0' },
            { key: 'dshSupport', label: t('hub.fact.dshSupport'), value: (info.dshMinimum && /^[<>=^~]/.test(String(info.dshMinimum)) ? info.dshMinimum : ('>=' + (info.dshMinimum || '0.2.2-rc.5'))), mono: true },
            { key: 'verified', label: t('hub.fact.verified'), value: Array.isArray(info.dshVerified) && info.dshVerified.length ? info.dshVerified.join(' · ') : '0.2.2-rc.5 · 0.3.0-rc.1 · 0.4.0-rc.1', mono: true },
            { key: 'artifact', label: t('hub.fact.artifact'), value: artifact, mono: true },
          ].map((row) => h('div', { key: row.key, className: 'sc-hub-fact' },
            h('dt', null, row.label),
            h('dd', { className: `${row.mono ? 'mono' : ''}${row.accent ? ' accent' : ''}`.trim() || undefined }, row.value))),
        ),
        h('div', { className: 'sc-hub-vlinks' },
          h('a', { className: 'sc-hub-vlink', href: VERSION_REPO_URL, target: '_blank', rel: 'noreferrer' },
            t('version.github'), h(VersionIcon, { name: 'external', size: 12 })),
          h('button', { type: 'button', className: 'sc-hub-vlink', onClick: () => setDialog('changelog') }, t('version.changelog'))),
        dialog === 'changelog' ? h(VersionChangelogDialog, { onClose: closeDialog }) : null,
        dialog === 'update' && hasUpdate ? h(VersionUpdateDialog, { current, latest, onClose: closeDialog }) : null)
    }

    function hubIsLocal(svc) {
      if (!svc || svc.status !== 'ready') return true
      return Boolean(svc.source && String(svc.source).startsWith('link:')) || svc.update == null
    }

    function HubDetailPage(props) {
      useLocaleRevision()
      const svc = useHubService()
      const [tab, setTab] = useState('settings')
      const [menuOpen, setMenuOpen] = useState(false)
      const [confirmOpen, setConfirmOpen] = useState(false)
      const [trashPath, setTrashPath] = useState('')
      const menuRef = useRef(null)
      const [updateOpen, setUpdateOpen] = useState(false)
      const [changelogOpen, setChangelogOpen] = useState(false)
      const form = svc.form || props.form || null

      useEffect(() => { void hubRefresh() }, [])

      useEffect(() => {
        let alive = true
        fetchInventory().then((data) => {
          if (!alive) return
          const path = data && data.preferences && data.preferences.trashPath
          if (typeof path === 'string') setTrashPath(path)
        }, () => {})
        return () => { alive = false }
      }, [])

      useEffect(() => {
        const ctx = clientContext
        if (!ctx) return undefined
        const disposers = []
        try {
          const pm = ctx.remote
          if (pm && typeof pm.$on === 'function') {
            disposers.push(pm.$on('plugin-manager/changed', () => { void hubRefresh() }))
          }
        } catch {}
        try {
          if (typeof ctx.on === 'function') {
            disposers.push(ctx.on('connection/reset', () => { void hubRefresh() }))
          }
        } catch {}
        return () => { for (const dispose of disposers) { try { if (typeof dispose === 'function') dispose() } catch {} } }
      }, [])

      useEffect(() => {
        if (!menuOpen && !confirmOpen) return undefined
        const onDown = (event) => {
          if (menuOpen && menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
        }
        const onKey = (event) => {
          if (event.key !== 'Escape') return
          if (confirmOpen) setConfirmOpen(false)
          else if (menuOpen) setMenuOpen(false)
        }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onDown)
          document.removeEventListener('keydown', onKey)
        }
      }, [menuOpen, confirmOpen])

      const pkg = svc.pkg || {}
      const current = pkg.version || ''
      const enabled = svc.enabled !== false
      const busy = svc.busy
      const meta = svc.meta || {}
      const title = meta.title || t('panel.title')
      const desc = meta.description || ''
      const stateValue = useVersionState()
      const latest = stateValue.latest
      const activeUpdate = stateValue.phase === 'done' && latest && current && compareVersions(latest, current) > 0

      const doToggle = () => {
        if (busy) return
        setMenuOpen(false)
        void hubRunAction(enabled ? 'disable' : 'enable')
      }
      const doUninstall = () => {
        if (busy) return
        setConfirmOpen(false)
        setMenuOpen(false)
        void hubRunAction('uninstall')
      }
      const notice = svc.notice || null
      useEffect(() => {
        if (!notice) return undefined
        const timer = setTimeout(() => { hubServiceStore.patch({ notice: null }) }, 2400)
        return () => clearTimeout(timer)
      }, [notice])
      const bannerTone = !enabled ? 'warn' : (notice ? notice.tone : '')
      const bannerText = !enabled ? t('hub.banner.disabled') : (notice ? notice.text : '')

      return h('div', { className: 'sc-hub', 'data-plugin-detail': VERSION_PLUGIN_NAME, 'data-disabled': !enabled ? 'true' : 'false' },
        h('div', { className: 'sc-hub-id' },
          h('span', { className: 'sc-hub-icon', 'aria-hidden': true },
            meta.icon ? h('img', { src: meta.icon, alt: '' }) : h(CleanupIcon, { size: 28 })),
          h('div', { className: 'sc-hub-idmain' },
            h('div', { className: 'sc-hub-title' },
              h('h1', null, title),
              h('span', { className: 'sc-hub-badge' }, current ? `v${current}` : 'v—'),
              h('span', { className: `sc-hub-badge ${hubIsLocal(svc) ? 'sc-hub-badge--local' : 'sc-hub-badge--remote'}` },
                hubIsLocal(svc) ? t('hub.badge.local') : t('hub.badge.remote')),
              !enabled ? h('span', { className: 'sc-hub-badge sc-hub-badge--disabled' }, t('hub.badge.disabled')) : null),
            desc ? h('p', { className: 'sc-hub-desc' }, desc) : null,
            h('div', { className: 'sc-hub-actions' },
              activeUpdate ? h('button', {
                type: 'button', className: 'sc-hub-btn sc-hub-btn--primary', disabled: Boolean(busy),
                onClick: () => { setUpdateOpen(true) },
              }, h(VersionIcon, { name: 'up', size: 14 }), t('hub.action.upgrade', { version: latest })) : null,
              h('button', {
                type: 'button', className: `sc-hub-btn${!enabled ? ' sc-hub-btn--primary' : ''}`, disabled: Boolean(busy),
                onClick: doToggle,
              }, h(VersionIcon, { name: 'power', size: 15 }), busy === 'enable' || busy === 'disable' ? t('hub.banner.busy') : (enabled ? t('hub.action.disable') : t('hub.action.enable'))),
              h('div', { className: 'sc-hub-morewrap', ref: menuRef },
                h('button', {
                  type: 'button', className: 'sc-hub-btn sc-hub-btn--icon', 'aria-label': t('hub.action.more'),
                  'aria-haspopup': 'menu', 'aria-expanded': menuOpen ? 'true' : 'false', disabled: Boolean(busy),
                  onClick: () => setMenuOpen((open) => !open),
                }, h(VersionIcon, { name: 'dots', size: 16 })),
                menuOpen ? h('div', { className: 'sc-hub-menu', role: 'menu' },
                  h('button', { type: 'button', className: 'sc-hub-moreitem', role: 'menuitem', onClick: () => { setMenuOpen(false); void checkVersionRemote() } },
                    h(VersionIcon, { name: 'refresh', size: 14 }), t('hub.menu.recheck')),
                  h('button', { type: 'button', className: 'sc-hub-moreitem', role: 'menuitem', onClick: () => { setMenuOpen(false); setChangelogOpen(true) } },
                    h(VersionIcon, { name: 'document', size: 14 }), t('hub.menu.changelog')),
                  h('a', { className: 'sc-hub-moreitem', href: VERSION_REPO_URL, target: '_blank', rel: 'noreferrer', role: 'menuitem', onClick: () => setMenuOpen(false) },
                    h(VersionIcon, { name: 'external', size: 14 }), t('hub.menu.github')),
                  h('div', { className: 'sc-hub-moresep', role: 'separator' }),
                  h('button', { type: 'button', className: 'sc-hub-moreitem sc-hub-moreitem--danger', role: 'menuitem', onClick: () => { setConfirmOpen(true); setMenuOpen(false) } },
                    h(VersionIcon, { name: 'trash', size: 14 }), t('hub.menu.uninstall'))) : null)))),

        bannerText ? h('div', { className: 'sc-hub-banner', 'data-tone': bannerTone, role: 'status' },
          h(VersionIcon, { name: bannerTone === 'warn' ? 'alert' : 'check', size: 15 }),
          h('span', null, bannerText),
          !enabled ? h('button', { type: 'button', className: 'sc-hub-btn sc-hub-btn--sm', disabled: Boolean(busy), onClick: doToggle }, t('hub.action.enable')) : null) : null,

        h('div', { className: 'sc-hub-tabs', role: 'tablist', 'aria-label': t('panel.title') },
          h('button', { type: 'button', role: 'tab', className: 'sc-hub-tab', id: 'scHubTabSettings', 'aria-selected': tab === 'settings' ? 'true' : 'false', 'aria-controls': 'scHubPageSettings', onClick: () => setTab('settings') }, t('hub.tab.settings')),
          h('button', { type: 'button', role: 'tab', className: 'sc-hub-tab', id: 'scHubTabOverview', 'aria-selected': tab === 'overview' ? 'true' : 'false', 'aria-controls': 'scHubPageOverview', onClick: () => setTab('overview') }, t('hub.tab.overview'))),

        h('div', { className: 'sc-hub-grid' },
          h('div', { className: 'sc-hub-main' },
            h('section', { id: 'scHubPageSettings', role: 'tabpanel', 'aria-labelledby': 'scHubTabSettings', className: 'sc-hub-page', hidden: tab !== 'settings' },
              h(PluginSettingsCard, { configForm: form, trashPath })),
            h('section', { id: 'scHubPageOverview', role: 'tabpanel', 'aria-labelledby': 'scHubTabOverview', className: 'sc-hub-page', hidden: tab !== 'overview' },
              h(HubOverview))),
          h(HubVersionRail)),

        confirmOpen ? h('div', { className: 'sc-ver-modal-veil', role: 'presentation', onMouseDown: (event) => { if (event.target === event.currentTarget) setConfirmOpen(false) } },
          h('div', { className: 'sc-ver-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('hub.uninstall.title') },
            h('div', { className: 'sc-ver-dialog-head' },
              h('h3', null, t('hub.uninstall.title')),
              h('button', { type: 'button', className: 'sc-ver-dialog-x', 'aria-label': t('action.close'), onClick: () => setConfirmOpen(false) }, '×')),
            h('div', { className: 'sc-ver-dialog-body' },
              h('p', { className: 'sc-ver-up-note' }, t('hub.uninstall.desc')),
              h('div', { className: 'sc-hub-keep' }, t('hub.uninstall.keep'))),
            h('div', { className: 'sc-ver-dialog-foot' },
              h('button', { type: 'button', className: 'sc-ver-action', onClick: () => setConfirmOpen(false) }, t('action.cancel')),
              h('button', { type: 'button', className: 'sc-ver-action', style: { background: 'var(--dsw-alias-state-error-primary)', color: '#fff', borderColor: 'transparent' }, disabled: Boolean(busy), onClick: doUninstall }, t('hub.uninstall.confirm'))))) : null,

        updateOpen && activeUpdate ? h(VersionUpdateDialog, { current, latest, onClose: () => setUpdateOpen(false) }) : null,
        changelogOpen ? h(VersionChangelogDialog, { onClose: () => setChangelogOpen(false) }) : null)
    }

    function hubRegisterSection(ctx) {
      const registerSection = (scope) => {
        try {
          hubServiceStore.patch({ hubActive: true })
          scope.effect(() => scope.pluginSections.register({
            id: HUB_SECTION_ID,
            order: 0,
            source: {
              getSnapshot: () => ({
                label: t('panel.title'),
                ownedPackages: [VERSION_PLUGIN_NAME],
                entries: [{ id: HUB_SECTION_ENTRY, label: t('panel.title'), enabled: hubServiceStore.get().enabled !== false }],
              }),
              subscribe: (listener) => {
                hubSectionListeners.add(listener)
                return () => hubSectionListeners.delete(listener)
              },
            },
          }), 'dsh-session-cleanup: hub section')
        } catch (error) {
          console.warn('[dsh-session-cleanup] registering hub plugin section failed:', error)
        }
      }
      try {
        ctx.slots.inject('plugins.section.detail', () => ctx.slots.register({
          name: 'plugins.section.detail',
          key: HUB_SECTION_ID,
          locale: NS,
        }, HubDetailPage))
      } catch (error) {
        console.warn('[dsh-session-cleanup] registering custom detail page failed:', error)
      }
      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['pluginSections'], (scope) => { registerSection(scope) })
        } else if (ctx.pluginSections) {
          registerSection(ctx)
        }
      } catch (error) {
        console.warn('[dsh-session-cleanup] waiting for pluginSections failed:', error)
      }
      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['remote', 'remote:pluginManager'], (scope) => {
            const pm = (scope.remote && scope.remote.pluginManager)
              || (typeof scope.get === 'function' ? scope.get('remote:pluginManager') : undefined)
            if (!pm || typeof pm.listBundles !== 'function') return
            hubServiceStore.patch({ pm })
            void hubRefresh(pm)
          })
        }
      } catch (error) {
        console.warn('[dsh-session-cleanup] waiting for remote pluginManager failed in hub:', error)
      }
      // 同一份 configForms 表单：原生设置页与自定义详情页共用，写入仍走 DSH 配置系统。
      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['pluginNavigation'], (scope) => {
            if (scope.pluginNavigation) hubServiceStore.patch({ nav: scope.pluginNavigation })
          })
        }
      } catch (error) {
        console.warn('[dsh-session-cleanup] waiting for pluginNavigation failed:', error)
      }
      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['configForms'], (scope) => {
            const configForms = scope.configForms || (typeof scope.get === 'function' ? scope.get('configForms') : undefined)
            if (!configForms || typeof configForms.get !== 'function') return
            const bindForm = () => {
              const form = configForms.get('dsh-session-cleanup')
              hubServiceStore.patch({ form })
              return () => hubServiceStore.patch({ form: null })
            }
            try {
              if (typeof configForms.whileServed === 'function' && typeof scope.effect === 'function') {
                scope.effect(() => configForms.whileServed(['dsh-session-cleanup'], bindForm), 'dsh-session-cleanup: hub settings form')
              } else {
                bindForm()
              }
            } catch (error) {
              console.warn('[dsh-session-cleanup] binding hub config form failed:', error)
            }
          })
        }
      } catch (error) {
        console.warn('[dsh-session-cleanup] waiting for configForms failed in hub:', error)
      }
    }


    /* ------------------------------------------------------ 主页面 */



    function CleanupPage() {
      useLocaleRevision()
      const { data, error, busy, reload } = useInventory()
      const ui = useUiStore()
      useEffect(() => {
        panelStore.mount()
        return () => panelStore.unmount()
      }, [])
      const selectionSnapshot = useSelectionStore()
      const selected = selectionSnapshot.ids
      const setSelected = useCallback((updater) => {
        const current = selectionStore.get().ids
        const next = typeof updater === 'function' ? updater(current) : updater
        selectionStore.setIds(next)
      }, [])
      const prefs = usePrefsStore()
      const refreshRevision = useRefreshRevision()
      useEffect(() => {
        if (refreshRevision > 0) void reload()
      }, [refreshRevision, reload])

      const [filter, setFilter] = useState(null)
      const [hoverStatus, setHoverStatus] = useState(null)
      const [hoverSpace, setHoverSpace] = useState(null)
      const [query, setQuery] = useState('')
      const [sort, setSort] = useState(null)
      const [page, setPage] = useState(1)
      const [dialog, setDialog] = useState(null)
      const [notice, setNotice] = useState(null)
      const [submitting, setSubmitting] = useState(false)
      const pageSize = prefs.pageSize
      const [scannedAt, setScannedAt] = useState(Date.now())
      const [heatMode, setHeatMode] = useState('sessions')
      const [rangeMode, setRangeMode] = useState('30d')
      const [showRange, setShowRange] = useState(false)
      const [customStart, setCustomStart] = useState(null)
      const [customEnd, setCustomEnd] = useState(null)

      // 当前生效的时间范围（快捷区间或自定义，统一归一化到本地 00:00）
      const { rangeStart, rangeEnd } = useMemo(() => {
        if (rangeMode === 'custom' && customStart !== null) {
          return { rangeStart: customStart, rangeEnd: customEnd ?? customStart }
        }
        const span = { today: 1, '7d': 7, '30d': 30 }[rangeMode] ?? 30
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const end = today.getTime()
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

      useEffect(() => {
        selectionStore.setSessions(data && Array.isArray(data.sessions) ? data.sessions : [])
      }, [data])

      /**
       * 按当前时间范围过滤后的会话：顶部指标卡、环形图与会话表统一按此口径联动。
       */
      const rangedSessions = useMemo(() => {
        const lo = rangeStart
        const hi = rangeEnd + 86_400_000 - 1
        return sessions.filter((s) => {
          const stamp = s.updatedAt ?? s.createdAt
          if (typeof stamp !== 'number') return true
          return stamp >= lo && stamp <= hi
        })
      }, [sessions, rangeStart, rangeEnd])

      // 与会话表完全一致的可见集合（严格保持状态筛选与上方环形图 5 状态 1:1 映射）
      const visibleSessions = useMemo(() => {
        let list = rangedSessions
        if (filter) list = list.filter((s) => statusKeyOf(s) === filter)
        if (query) {
          const q = query.trim().toLowerCase()
          if (q !== '') {
            list = list.filter((s) => `${s.title} ${s.workspaceTitle || ''} ${s.cwd || ''} ${s.id || ''}`.toLowerCase().includes(q))
          }
        }
        return list
      }, [rangedSessions, filter, query])

      // 选中项跟随当前可见集合收敛：切换筛选/搜索/时间范围或删除后，自动移除不可见 ID 防止误删
      useEffect(() => {
        setSelected((cur) => {
          if (cur.size === 0) return cur
          const alive = new Set(visibleSessions.map((s) => s.id))
          const next = new Set([...cur].filter((id) => alive.has(id)))
          return next.size === cur.size ? cur : next
        })
      }, [visibleSessions, setSelected])

      const statusRows = useMemo(() => {
        const counts = { deletable: 0, archived: 0, busy: 0, resident: 0, nolog: 0 }
        for (const s of rangedSessions) counts[statusKeyOf(s)] += 1
        const total = rangedSessions.length || 1
        return STATUS_DEFS.map((def) => ({
          key: def.key,
          label: def.label(),
          color: def.color,
          value: String(counts[def.key]),
          percent: pct(counts[def.key], total),
          count: counts[def.key],
        }))
      }, [rangedSessions])

      const statusLegendRows = useMemo(() => {
        const visible = statusRows.filter((row) => row.count > 0)
        return visible.length > 0 ? visible : statusRows
      }, [statusRows])

      const rangedSessionBytes = useMemo(() => rangedSessions.reduce((sum, s) => sum + (s.bytes || 0), 0), [rangedSessions])
      const rangedCacheBytes = useMemo(() => rangedSessions.reduce((sum, s) => sum + (s.cacheBytes || 0), 0), [rangedSessions])
      const orphanBytes = totals.orphanBytes + totals.orphanCacheBytes
      const spaceTotal = rangedSessionBytes + rangedCacheBytes + totals.trashBytes + orphanBytes

      const spaceRows = useMemo(() => {
        const items = [
          { key: 'log', label: t('space.log'), bytes: rangedSessionBytes, color: 'var(--sc-accent)' },
          { key: 'cache', label: t('space.cache'), bytes: rangedCacheBytes, color: 'var(--sc-ok)' },
          { key: 'trash', label: t('space.trash'), bytes: totals.trashBytes, color: 'var(--sc-warn)' },
          { key: 'orphan', label: t('space.orphan'), bytes: orphanBytes, color: 'var(--sc-faint)' },
        ]
        const sum = items.reduce((a, b) => a + b.bytes, 0) || 1
        return items.map((item) => ({
          ...item,
          value: formatBytes(item.bytes),
          percent: pct(item.bytes, sum),
        }))
      }, [rangedSessionBytes, rangedCacheBytes, totals.trashBytes, orphanBytes])

      const spaceLegendRows = useMemo(() => {
        const visible = spaceRows.filter((row) => row.bytes > 0)
        return (visible.length > 0 ? visible : spaceRows).map((row) => ({ ...row, sub: row.value }))
      }, [spaceRows])

      const submittingRef = useRef(false)
      const run = useCallback(async (task, describe) => {
        if (submittingRef.current) return
        submittingRef.current = true
        setSubmitting(true)
        setNotice(null)
        try {
          const result = await task()
          setNotice({ tone: 'ok', text: describe(result) })
          setSelected(new Set())
          await reload()
        } catch (failure) {
          setNotice({ tone: 'error', text: failure && failure.code ? failure.code : String(failure) })
        } finally {
          submittingRef.current = false
          setSubmitting(false)
          setDialog(null)
        }
      }, [reload, setSelected])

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
       * 行内操作。多选时以当前可见的选中集合为准：只要这一行在选中里，就对整批生效，
       * 行的操作按钮因此变成「批量操作」的入口。未选中时才只作用这一行。
       */
      const rowAction = useCallback((op, session) => {
        if (submittingRef.current) return
        const multi = selected.has(session.id) && selected.size > 1
        const targets = multi
          ? visibleSessions.filter((item) => selected.has(item.id))
          : [session]
        const ids = targets.map((item) => item.id)
        if (ids.length === 0) return
        const totalBytes = targets.reduce((sum, item) => sum + (item.bytes || 0), 0)

        if (op === 'migrate') {
          const uniqueWorkspaces = new Set(targets.map((item) => item.workspaceId ? String(item.workspaceId) : ''))
          const sourceWorkspaceId = uniqueWorkspaces.size === 1 && !uniqueWorkspaces.has('')
            ? [...uniqueWorkspaces][0]
            : null
          uiStore.openPicker({ ids, sourceWorkspaceId })
          return
        }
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
        if (op === 'unarchive') {
          void run(
            () => postJson('unarchive', { ids: [session.id] }),
            (r) => {
              const done = (r.results || []).filter((x) => x.ok)
              return done.length === 0 ? t('result.none') : t('result.unarchived', { n: done.length })
            },
          )
        }
      }, [run, selected, visibleSessions])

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

      const openPluginSettings = useCallback(() => {
        // 设置中心已迁到 DSH 原生插件详情页（plugins.bundle.config）；
        // 通过 pluginNavigation.openBundle 跳过去，不再打开旧的内嵌弹窗。
        try {
          const nav = hubServiceStore.get().nav
            || (typeof clientContext?.get === 'function' ? clientContext.get('pluginNavigation') : undefined)
          if (nav && typeof nav.openSection === 'function') { nav.openSection(HUB_SECTION_ID, HUB_SECTION_ENTRY); return }
          if (nav && typeof nav.openBundle === 'function') { nav.openBundle('dsh-session-cleanup'); return }
        } catch {}
        setDialog({ kind: 'settings', legacy: true })
      }, [])

      // v1.2.6 指标口径：会话级指标随当前时间范围联动；回收站副标反映自身批次状态
      const reclaimable = totals.trashBytes + orphanBytes
      const reclaimPercent = spaceTotal > 0 ? Math.round((reclaimable / spaceTotal) * 1000) / 10 : 0
      const archivedCount = statusRows.find((row) => row.key === 'archived')?.count ?? 0
      const idleCount = statusRows.find((row) => row.key === 'resident')?.count ?? 0
      const averageSessionBytes = rangedSessions.length > 0
        ? Math.round((rangedSessionBytes + rangedCacheBytes) / rangedSessions.length)
        : 0
      const expiredTrashCount = trash.filter((b) => b.purgeable).length
      const waitingTrashCount = trash.length - expiredTrashCount
      const activeHeatDate = rangeMode === 'custom' && customStart !== null && (customEnd ?? customStart) === customStart
        ? formatDay(customStart)
        : null
      const rangeChipLabel = rangeMode === 'custom' && customStart !== null
        ? (activeHeatDate || `${formatDay(rangeStart)} → ${formatDay(rangeEnd)}`)
        : (rangeMode !== '30d' ? t(`range.${rangeMode}`) : null)

      return h('div', { className: 'sc' },
        h(StyleTag),

        // ---------- 页头工具条 ----------
        h('div', { className: 'sc-page' },
          h('header', { className: 'sc-top' },
            h('h1', { className: 'sc-title' }, t('page.title')),

            // 左侧组：设置 / 重新扫描 / 新版本
            h('div', { className: 'sc-toolbar' },
              h('button', { type: 'button', className: 'sc-pill', onClick: openPluginSettings },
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
                    setPage(1)
                  },
                })) : null),
              h('div', { className: 'sc-seg sc-seg--range', role: 'group' },
                [['today', t('range.today')], ['7d', t('range.7d')], ['30d', t('range.30d')]]
                  .map(([key, label]) => h('button', {
                    key, type: 'button',
                    'aria-pressed': rangeMode === key ? 'true' : 'false',
                    onClick: () => { setRangeMode(key); setPage(1) },
                  }, label))))),

          notice ? h('div', { className: 'sc-banner', 'data-tone': notice.tone === 'ok' ? 'ok' : 'error', style: { marginBottom: 12 } },
            h('span', null, notice.text),
            h('button', { type: 'button', className: 'sc-banner-x', onClick: () => setNotice(null) }, '×')) : null,

          error && !data ? h('div', { className: 'sc-banner', 'data-tone': 'error' },
            h('span', null, t('error.fetch'))) : null,

          // ---------- 三栏布局：5 指标 | 2 图表 | 热力图 ----------
          h('div', { className: 'sc-grid3' },
            // 左：3 层 5 卡指标（顶部可回收主卡 + 两个动作入口 + 两个辅助指标）
            h('div', { className: 'sc-metrics' },
              h(ReclaimMetric, {
                label: t('stat.reclaim'),
                value: formatBytes(reclaimable),
                share: t('stat.reclaim.share', { percent: String(reclaimPercent) }),
                sub: t('stat.reclaim.sub', {
                  trash: formatBytes(totals.trashBytes),
                  orphan: formatBytes(orphanBytes),
                }),
                trashBytes: totals.trashBytes,
                orphanBytes,
                totalBytes: spaceTotal,
              }),
              h(EntryMetric, {
                label: t('stat.trash'),
                value: t('stat.trash.value', { n: trash.length, size: formatBytes(totals.trashBytes) }),
                sub: trash.length === 0
                  ? t('stat.trash.subEmpty')
                  : t('stat.trash.subBatches', { expired: expiredTrashCount, waiting: waitingTrashCount }),
                dotTone: expiredTrashCount > 0 ? 'var(--warn)' : 'var(--ok)',
                onClick: () => setDialog({ kind: 'trash' }),
                expanded: Boolean(dialog && dialog.kind === 'trash'),
              }),
              h(EntryMetric, {
                label: t('stat.orphan'),
                value: formatBytes(orphanBytes),
                sub: t('stat.orphan.sub', { dirs: orphans.length, caches: orphanCaches.length }),
                badge: orphanBytes > 0 ? t('stat.orphan.attention') : t('stat.orphan.healthy'),
                badgeTone: orphanBytes > 0 ? 'warn' : 'ok',
                onClick: () => setDialog({ kind: 'orphan' }),
                expanded: Boolean(dialog && dialog.kind === 'orphan'),
                weak: orphanBytes === 0,
              }),
              h(PlainMetric, {
                label: t('stat.averageTitle'),
                value: formatBytes(averageSessionBytes),
                sub: t('stat.average.formula', { n: rangedSessions.length }),
              }),
              h(PlainMetric, {
                label: t('stat.archived'),
                value: t('stat.archived.value', { n: archivedCount }),
                sub: t('stat.archived.sub', { n: idleCount }),
                weak: archivedCount === 0,
              })),

            // 中：会话状态 + 空间分析
            h('div', { className: 'sc-charts' },
              h('section', { className: 'sc-card' },
                h('div', { className: 'sc-card-h' },
                  h('div', { className: 'sc-status-title' },
                    h(StatusIcon),
                    h('h2', { className: 'sc-card-t' }, t('section.status'))),
                  h('span', { className: 'sc-card-n' }, `${rangedSessions.length}`),
                  h('span', { className: 'sc-qwrap' },
                    h('span', { className: 'sc-q', tabIndex: 0, role: 'note' }, '?'),
                    h('span', { className: 'sc-tip', role: 'tooltip' }, t('tip.status')))),
                h('div', { className: 'sc-status-body' },
                  h(Donut, {
                    segments: statusRows.filter((r) => r.count > 0).map((r) => ({
                      key: r.key, color: r.color, value: r.count,
                    })),
                    size: 96,
                    centerTop: String(rangedSessions.length),
                    centerSub: t('section.sessions'),
                    hoverKey: hoverStatus,
                    onHoverKey: setHoverStatus,
                  }),
                  h(StatusLegend, {
                    rows: statusLegendRows, activeKey: filter, inlineSub: true,
                    hoverKey: hoverStatus, onHoverKey: setHoverStatus,
                    onSelect: (key) => { setFilter(key); setPage(1) },
                  }))),

              h('section', { className: 'sc-card' },
                h('div', { className: 'sc-card-h' },
                  h('div', { className: 'sc-status-title' },
                    h(SpaceIcon),
                    h('h2', { className: 'sc-card-t' }, t('section.space'))),
                  h('span', { className: 'sc-card-n' }, formatBytes(spaceTotal))),
                h('div', { className: 'sc-status-body' },
                  h(Donut, {
                    segments: spaceRows.filter((r) => r.bytes > 0).map((r) => ({
                      key: r.key, color: r.color, value: r.bytes,
                    })),
                    size: 96,
                    centerTop: formatBytes(spaceTotal),
                    centerSub: t('space.total'),
                    hoverKey: hoverSpace,
                    onHoverKey: setHoverSpace,
                  }),
                  h(StatusLegend, {
                    rows: spaceLegendRows, activeKey: null, interactive: false, inlineSub: true,
                    hoverKey: hoverSpace, onHoverKey: setHoverSpace,
                  })))),

            // 右：活跃度热力图
            h(Heatmap, {
              days: activityDays,
              trashDays: trashActivityDays,
              sessions,
              mode: heatMode,
              activeDate: activeHeatDate,
              onModeChange: setHeatMode,
              onPickDate: (date) => {
                if (!date) return
                const [y, m, d] = String(date).split('-').map(Number)
                if (!y || !m || !d) return
                const dayStart = new Date(y, m - 1, d).getTime()
                if (activeHeatDate === date) {
                  setRangeMode('30d')
                  setCustomStart(null)
                  setCustomEnd(null)
                } else {
                  setCustomStart(dayStart)
                  setCustomEnd(dayStart)
                  setRangeMode('custom')
                }
                setPage(1)
              },
            })),

          // ---------- 会话表 ----------
          h(SessionTable, {
            sessions: visibleSessions, selected, toggle, toggleAll,
            onToggle: toggle, onToggleAll: toggleAll,
            onRowAction: rowAction,
            filter, onFilter: (v) => { setFilter(v); setPage(1) },
            query, onQuery: (v) => { setQuery(v); setPage(1) },
            sort,
            onSort: (key) => setSort((cur) => {
              if (cur === null || cur.key !== key) return { key, dir: 'asc' }
              if (cur.dir === 'asc') return { key, dir: 'desc' }
              return null
            }),
            page, pageSize, onPage: setPage,
            rangeLabel: rangeChipLabel,
            onClearRange: () => { setRangeMode('30d'); setCustomStart(null); setCustomEnd(null); setPage(1) },
            submitting,
          }),
          ui.toast ? h(Toast, { toast: ui.toast, onClose: uiStore.clearToast, inline: true }) : null),

        // ---------- 弹窗：孤儿残留 ----------
        dialog && dialog.kind === 'orphan' ? h(Modal, {
          title: t('stat.orphan'), meta: formatBytes(orphanBytes),
          onClose: () => { if (!submitting) setDialog(null) },
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', disabled: submitting, onClick: () => setDialog(null) }, t('action.cancel')),
            h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--primary',
              disabled: orphanBytes === 0 || submitting, onClick: sweepOrphans }, t('action.sweep')),
          ],
        },
        h('div', { className: 'sc-warnbox', style: { background: 'var(--sc-tint-accent)', borderColor: 'color-mix(in srgb, var(--sc-accent) 30%, transparent)' } },
          h('span', null, t('hint.orphans'))),
        h('div', { className: 'sc-kv' },
          h(KvRow, { label: t('orphan.dirs'), value: `${orphans.length} · ${formatBytes(totals.orphanBytes)}`, percent: orphans.length ? 100 : 0, color: 'var(--sc-accent)' }),
          h(KvRow, { label: t('orphan.caches'), value: `${orphanCaches.length} · ${formatBytes(totals.orphanCacheBytes)}`, percent: orphanCaches.length ? 100 : 0, color: 'var(--sc-ok)' }))) : null,

        // ---------- 弹窗：回收站（支持汇总与按批次单条还原/清空） ----------
        dialog && dialog.kind === 'trash' ? h(Modal, {
          title: t('stat.trash'), meta: `${trash.length} · ${formatBytes(totals.trashBytes)}`,
          wide: trash.length > 0,
          onClose: () => { if (!submitting) setDialog(null) },
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', disabled: submitting, onClick: () => setDialog(null) }, t('action.close')),
            h('button', { key: 'restore', type: 'button', className: 'sc-btn sc-btn--danger-ghost',
              disabled: trash.length === 0 || submitting,
              onClick: () => {
                const ids = trash.flatMap((b) => b.entries.map((e) => e.id))
                void run(() => postJson('restore', { ids }), (r) => t('result.restored', { n: (r.results || []).filter((x) => x.ok).length }))
              } }, t('action.restore')),
            h('button', { key: 'purge', type: 'button', className: 'sc-btn sc-btn--danger',
              disabled: !trash.some((b) => b.purgeable) || submitting,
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
            value: `${waitingTrashCount} · ${formatBytes(trash.filter((b) => !b.purgeable).reduce((a, b) => a + b.bytes, 0))}`,
            percent: trash.length ? pct(waitingTrashCount, trash.length) : 0,
            color: 'var(--sc-ok)',
          }),
          h(KvRow, {
            label: t('trash.expired'),
            value: `${expiredTrashCount} · ${formatBytes(trash.filter((b) => b.purgeable).reduce((a, b) => a + b.bytes, 0))}`,
            percent: trash.length ? pct(expiredTrashCount, trash.length) : 0,
            color: 'var(--sc-danger)',
          })),
        trash.length > 0 ? h('div', { className: 'sc-trash-list' },
          trash.map((batch) => {
            const batchIds = (batch.entries || []).map((e) => e.id)
            const firstTitle = batch.entries && batch.entries[0] ? (batch.entries[0].title || batch.entries[0].id) : batch.stamp
            const batchLabel = batchIds.length > 1 ? `${firstTitle} (+${batchIds.length - 1})` : firstTitle
            return h('div', { key: batch.stamp, className: 'sc-trash-row' },
              h('div', { className: 'sc-trash-main' },
                h('span', { className: 'sc-trash-t', title: batchLabel }, batchLabel),
                h('span', { className: 'sc-trash-s' }, `${batch.stamp} · ${t('trash.batchMeta', { n: batchIds.length, size: formatBytes(batch.bytes || 0) })}`)),
              h('span', { className: 'sc-days', 'data-ready': batch.purgeable ? 'true' : 'false' },
                batch.purgeable ? t('retention.purgeable') : t('retention.wait', { days: batch.remainingDays })),
              h('div', { className: 'sc-trash-a', style: { flex: '0 0 auto' } },
                h('button', {
                  type: 'button', className: 'sc-btn sc-btn--sm', disabled: submitting || batchIds.length === 0,
                  onClick: () => void run(() => postJson('restore', { ids: batchIds }), (r) => t('result.restored', { n: (r.results || []).filter((x) => x.ok).length })),
                }, t('action.restore')),
                h('button', {
                  type: 'button', className: 'sc-btn sc-btn--sm sc-btn--danger-ghost', disabled: submitting || !batch.purgeable,
                  onClick: () => void run(() => postJson('empty-trash', { stamps: [batch.stamp] }), (r) => {
                    const bytes = (r.results || []).filter((x) => x.ok).reduce((a, x) => a + (x.bytes || 0), 0)
                    return t('result.purged', { size: formatBytes(bytes) })
                  }),
                }, t('trash.purgeOne'))))
          })) : null) : null,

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
            onClose: () => { if (!submitting) setDialog(null) },
            footer: [
              h('button', { key: 'c', type: 'button', className: 'sc-btn', disabled: submitting, onClick: () => setDialog(null) }, t('action.cancel')),
              h('button', { key: 'ok', type: 'button', className: 'sc-btn sc-btn--danger', disabled: submitting,
                onClick: () => void run(
                  () => postJson('purge', { ids }),
                  (r) => {
                    const done = (r.results || []).filter((x) => x.ok)
                    const freed = done.reduce((a, x) => a + (x.bytes || 0), 0) || bytes
                    return t('result.purged', { size: formatBytes(freed) })
                  },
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

        // ---------- 弹窗：设置（旧入口，仅当无法跳转到原生插件页时兜底） ----------
        dialog && dialog.kind === 'settings' ? h(Modal, {
          title: t('action.settings'),
          onClose: () => setDialog(null),
          compact: true,
          footer: [
            h('button', { key: 'c', type: 'button', className: 'sc-btn', onClick: () => setDialog(null) }, t('action.close')),
          ],
        },
        h('p', { style: { margin: 0, fontSize: 12, lineHeight: 1.6, color: 'var(--muted)' } },
          t('settings.nativeHint'))) : null)
    }


    /* -------------------------------------------------------------- 注册 */

    return {
      inject: ['slots'],
      apply(ctx) {
        clientContext = ctx
        // 原生插件详情页 → 设置：注册 plugins.bundle.config，key 为 bundle 包名。
        // 配置表单由 DSH 的 configForms 提供（volatile 字段，改动立即生效）。
        try {
          if (typeof ctx.inject === 'function') {
            ctx.inject(['configForms'], (scope) => {
              const configForms = scope.configForms || (typeof scope.get === 'function' ? scope.get('configForms') : undefined)
              const registerCard = () => {
                const form = configForms && typeof configForms.get === 'function'
                  ? configForms.get('dsh-session-cleanup')
                  : undefined
                return scope.slots.inject('plugins.bundle.config', () => scope.slots.register({
                  name: 'plugins.bundle.config',
                  key: 'dsh-session-cleanup',
                  locale: NS,
                  inject: () => ({ configForm: form }),
                }, PluginSettingsPage))
              }
              try {
                if (configForms && typeof configForms.whileServed === 'function') {
                  scope.effect(() => configForms.whileServed(['dsh-session-cleanup'], registerCard), 'dsh-session-cleanup: plugin settings page')
                } else {
                  registerCard()
                }
              } catch (error) {
                console.warn('[dsh-session-cleanup] registering the plugin settings form failed:', error)
              }
            })
          }
        } catch (error) {
          console.warn('[dsh-session-cleanup] waiting for configForms failed:', error)
        }
        // 原生插件详情页：版本信息区、头部检查更新动作、停用徽标。
        // 仅使用 DSH 公开的 plugins.detail.* 槽位，不覆盖宿主 DOM。
        try {
          const registerDetail = (name, id, order, component) => {
            ctx.slots.inject(name, () => ctx.slots.register({
              name, id, order, locale: NS,
            }, component))
          }
          registerDetail('plugins.detail.actions', 'dsh-session-cleanup.version-actions', 100, PluginVersionActions)
          registerDetail('plugins.detail.section', 'dsh-session-cleanup.version-section', 100, PluginVersionSection)
        } catch (error) {
          console.warn('[dsh-session-cleanup] registering plugin detail contributions failed:', error)
        }

        hubRegisterSection(ctx)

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

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'session-cleanup-overlay',
          order: 900,
        }, CleanupOverlay))

        const menus = getContextMenus()
        if (menus && typeof menus.register === 'function') {
          const register = () => menus.register({
            id: 'session.session-cleanup',
            target: 'session',
            order: 500,
            observe: () => {
              try {
                const service = typeof ctx.get === 'function' ? ctx.get('workspaces') : undefined
                return service && service.list ? [service.list] : []
              } catch {
                return []
              }
            },
            resolve: (target) => buildSessionMenuActions(target),
          })
          if (typeof ctx.effect === 'function') {
            try {
              ctx.effect(register, 'dsh-session-cleanup: session menu')
            } catch (error) {
              console.warn('[dsh-session-cleanup] registering the session menu failed:', error)
            }
          } else {
            try {
              register()
            } catch (error) {
              console.warn('[dsh-session-cleanup] registering the session menu failed:', error)
            }
          }
        } else {
          // 0.2.x/0.3.x 没有 contextMenus 结构化注册时，退回旧菜单槽位。
          ctx.slots.inject('sidebar.workspaces.session.menu.item', () => ctx.slots.register({
            name: 'sidebar.workspaces.session.menu.item',
            id: 'session-cleanup-menu',
            order: 500,
          }, SessionCleanupMenuLegacy))
        }
      },
    }
  },
})
