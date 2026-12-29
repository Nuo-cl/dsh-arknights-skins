/* The skin's own settings section (主题皮肤), in the RHINE OS row language (design 08, SKIN SECTION).
   Its stylesheet (core/page.css → PAGE_CSS) is installed even while the skin is off, with DSH-token
   fallbacks, so the page still reads well on the stock look. */
const ZH = {
  nav: '主题皮肤',
  title: '主题皮肤',
  lead: '明日方舟阵营皮肤 · 本插件',
  enable: '启用皮肤',
  enableDesc: '关闭后立即恢复 DSH 原生外观',
  faction: '阵营',
  factionDesc: '当前可用的阵营皮肤',
  lap: '背景 ∞ 缺口速度',
  lapDesc: '空闲时每圈秒数；工作中固定 4 秒',
  boot: '开机动画',
  bootDesc: '启动时播放莱茵生命开场，可按 Esc 跳过',
  bootPreview: '预览',
  decor: '装饰构件',
  decorDesc: '侧栏字标、首页标志与右下角落款',
  keepRail: '收起侧栏时保留图标',
  finder: '浮窗搜索（实验）',
  finderDesc: '用浮窗搜索会话和操作。需要 DSH 0.4 的历史搜索接口，查看归档时仍用侧栏。',
  findLabel: '搜索会话或操作', findAll: '全部', findSessions: '会话', findActions: '操作',
  findRecent: '最近会话', findQuick: '快捷操作', findSelect: '选择', findOpen: '打开',
  findOpenSession: '打开会话', findPreview: '预览', findBack: '返回结果',
  findEmpty: '没有匹配的结果', findReset: '清空关键词，查看全部', findClear: '清空搜索',
  findClose: '关闭搜索', findMore: '加载更多', findBusy: '正在搜索会话历史…',
  findMeta: '正文索引不可用，仅显示标题、工作区和会话 ID 匹配。', findRetry: '重试正文搜索',
  findIndexing: '正在建立索引，结果可能不完整', findUpdated: '最近更新', findUntitled: '未命名会话',
  findDefault: '默认工作区', findGroup: '未分组', findNew: '在当前工作区新建会话。', findAdd: '选择目录并添加工作区。',
  findPrevious: '上方向键', findNext: '下方向键', findEnter: '回车键',
  keepRailDesc: '在左侧保留新会话、插件、搜索等入口，关闭后恢复完全隐藏',
  still: '减弱动效',
  stillDesc: '默认跟随系统；开启后背景静止、转场改为直接切换',
  check: '选择器自检',
  checkDesc: '界面类名按当前 DSH 构建实时解析，找不到的项会列在这里',
  checkMiss: '缺失',
  checkUnseen: '尚未出现',
  checkAll: '已检查项无缺失',
  checkPending: '当前页面尚未加载的样式模块',
  checkStale: '当前 DSH 构建里找不到的部件（相关外观可能失效）',
  note: [
    '本插件是基于《明日方舟》的非官方同人作品，与鹰角网络无关，同人素材仅供非商业使用。明日方舟及各阵营的名称、标志与设定归鹰角网络所有。',
    ...SKINS.map((s) => s.credit?.zh),
    '内嵌字体 Inter 与 Montserrat 以 SIL OFL 1.1 授权；ARKNIGHTS 字标由 Montserrat 与 Noto Sans SC（同为 SIL OFL 1.1）转曲排成，非官方标志。',
  ].filter(Boolean).join(''),
}
const EN = {
  nav: 'Theme Skins',
  title: 'Theme Skins',
  lead: 'Arknights faction skins · this plugin',
  enable: 'Enable skin',
  enableDesc: 'Turning it off restores the stock DSH look at once',
  faction: 'Faction',
  factionDesc: 'Available faction skin',
  lap: 'Background ∞ lap',
  lapDesc: 'Seconds per lap while idle; 4 s while working',
  boot: 'Boot sequence',
  bootDesc: 'Plays the Rhine Lab intro on startup. Press Esc to skip.',
  bootPreview: 'Preview',
  decor: 'Decoration',
  decorDesc: 'Sidebar wordmark, home emblem and the corner signature',
  keepRail: 'Keep icons when the sidebar is collapsed',
  finder: 'Floating search (experimental)',
  finderDesc: 'Search sessions and actions in a floating panel. Requires DSH 0.4 history search. Archived views keep sidebar search.',
  findLabel: 'Search sessions or actions', findAll: 'All', findSessions: 'Sessions', findActions: 'Actions',
  findRecent: 'Recent sessions', findQuick: 'Quick actions', findSelect: 'Select', findOpen: 'Open',
  findOpenSession: 'Open session', findPreview: 'Preview', findBack: 'Back to results',
  findEmpty: 'No matching results', findReset: 'Clear and show all', findClear: 'Clear search',
  findClose: 'Close search', findMore: 'Load more', findBusy: 'Searching history…',
  findMeta: 'History unavailable. Showing title, workspace and session ID matches only.', findRetry: 'Retry history search',
  findIndexing: 'Indexing history. Results may be incomplete.', findUpdated: 'Updated', findUntitled: 'Untitled session',
  findDefault: 'Default workspace', findGroup: 'Ungrouped', findNew: 'Start a session in the current workspace.', findAdd: 'Select a directory to add a workspace.',
  findPrevious: 'Up arrow', findNext: 'Down arrow', findEnter: 'Enter',
  keepRailDesc: 'Keep New session, Plugins and Search on the left. Turn off to hide the sidebar completely.',
  still: 'Reduce motion',
  stillDesc: 'Follows the system by default; on = still background, direct transitions',
  check: 'Selector self-check',
  checkDesc: 'Interface classes are resolved against the running DSH build; missing hooks are listed here',
  checkMiss: 'Missing',
  checkUnseen: 'Not seen yet',
  checkAll: 'No misses in checked items',
  checkPending: 'Stylesheet modules not loaded on this page yet',
  checkStale: 'Parts not found in this DSH build (their styling may be off)',
  note: [
    'Unofficial fan work derived from Arknights, not affiliated with Hypergryph; Fan material is for non-commercial use only. The names, marks and lore of Arknights and its factions belong to Hypergryph.',
    ...SKINS.map((s) => s.credit?.en),
    'Embedded fonts Inter and Montserrat are licensed under the SIL OFL 1.1; the ARKNIGHTS wordmark is set from Montserrat and Noto Sans SC outlines (also SIL OFL 1.1) and is not an official logo.',
  ].filter(Boolean).join(' '),
}

function useSelfCheck() {
  const [snap, setSnap] = useState(() => selfCheck.summary())
  useEffect(() => {
    const sync = () => setSnap(selfCheck.summary())
    selfCheck.run()
    const off = selfCheck.subscribe(sync)
    const stop = selfCheck.watch()
    sync()
    return () => {
      stop()
      off()
    }
  }, [])
  return snap
}

/* A skin's mark (identity.js: defineSkin({ mark })) on its faction tile. */
const markSvg = (m) => m && h('svg', { viewBox: m.viewBox, 'aria-hidden': true }, h('path', { className: 'loop', d: m.d }))

function Switch({ on, label, onToggle }) {
  return h('button', { type: 'button', role: 'switch', className: 'rlk-switch', 'aria-checked': Boolean(on), 'aria-label': label, onClick: onToggle }, h('i'), h('span', { className: 'hit', 'aria-hidden': true }))
}
function Seg({ value, options, onPick, label }) {
  const i = Math.max(0, options.findIndex(([v]) => v === value))
  return h(
    'div',
    { className: 'rlk-seg', role: 'group', 'aria-label': label, style: { '--n': options.length, '--i': i } },
    h('i', { 'aria-hidden': true }),
    options.map(([v, text]) => h('button', { key: String(v), type: 'button', 'aria-pressed': value === v, onClick: () => onPick(v) }, text)),
  )
}
function Row({ n, title, desc, block, children }) {
  return h(
    'div',
    { className: block ? 'rlk-row block' : 'rlk-row', style: { '--i': n } },
    h('span', { className: 'ix' }, String(n).padStart(2, '0')),
    h('span', { className: 'txt' }, h('span', { className: 'tt' }, title), desc && h('span', { className: 'ds' }, desc)),
    h('span', { className: 'lead' }),
    h('span', { className: 'ctl' }, children),
  )
}

function SettingsPage({ t, api }) {
  const s = useStore()
  const check = useSelfCheck()
  const active = s.active === SKIN_ID
  let n = 0
  return h(
    'section',
    { className: 'rlk-page', 'data-on': active },
    h('h2', { className: 'rlk-h' }, t('title')),
    h('p', { className: 'rlk-p' }, t('lead')),
    h(Row, { n: ++n, title: t('enable'), desc: t('enableDesc') }, h(Switch, { on: active, label: t('enable'), onToggle: () => (active ? api.disable() : api.enable()) })),
    h(
      Row,
      { n: ++n, title: t('faction'), desc: t('factionDesc'), block: true },
      h(
        'div',
        { className: 'rlk-facs' },
        SKINS.map((sk) => h('div', { key: sk.id, className: 'rlk-fac on' }, markSvg(SKIN_DEFS[sk.id].mark), h('span', { className: 'cn' }, sk.name.zh), h('span', { className: 'en' }, sk.name.en.toUpperCase()))),
      ),
    ),
    h(Row, { n: ++n, title: t('lap'), desc: t('lapDesc') }, h(Seg, { label: t('lap'), value: s.lap, onPick: (lap) => api.set({ lap }), options: [[16000, '16S'], [12000, '12S'], [8000, '8S']] })),
    h(
      Row,
      { n: ++n, title: t('boot'), desc: t('bootDesc') },
      /* The host half's overlay (boot/boot.js) exposes a replay; absent until the host has restarted with it. */
      active && window.__rhineBoot ? h('button', { type: 'button', className: 'rlk-btn', onClick: () => window.__rhineBoot.play() }, t('bootPreview'), h('span', { className: 'en' }, 'PREVIEW')) : null,
      h(Switch, { on: s.boot !== 'off', label: t('boot'), onToggle: () => api.set({ boot: s.boot === 'off' ? 'on' : 'off' }) }),
    ),
    h(Row, { n: ++n, title: t('decor'), desc: t('decorDesc') }, h(Switch, { on: s.decor, label: t('decor'), onToggle: () => api.set({ decor: !s.decor }) })),
    document.documentElement.hasAttribute('data-windows-titlebar') &&
      h(Row, { n: ++n, title: t('keepRail'), desc: t('keepRailDesc') }, h(Switch, { on: s.keepRail, label: t('keepRail'), onToggle: () => api.set({ keepRail: !s.keepRail }) })),
    h(Row, { n: ++n, title: t('finder'), desc: t('finderDesc') }, h(Switch, { on: s.finder, label: t('finder'), onToggle: () => api.set({ finder: !s.finder }) })),
    h(Row, { n: ++n, title: t('still'), desc: t('stillDesc') }, h(Switch, { on: s.still, label: t('still'), onToggle: () => api.set({ still: !s.still }) })),
    h(
      Row,
      { n: ++n, title: t('check'), desc: t('checkDesc'), block: check.miss.length > 0 || check.unseen.length > 0 || check.stale.length > 0 || check.pending.length > 0 },
      h('span', { className: 'rlk-count', 'data-bad': check.miss.length + check.stale.length > 0 }, `${check.ok.length} / ${Object.keys(SELECTORS).length}`, (check.miss.length + check.stale.length) ? ` · ${t('checkMiss')} ${check.miss.length + check.stale.length}` : ` · ${t('checkAll')}`),
      check.miss.length ? h('code', { className: 'rlk-list bad' }, check.miss.join('  ')) : null,
      check.stale.length ? h('code', { className: 'rlk-list bad' }, `${t('checkStale')}: ${check.stale.join('  ')}`) : null,
      check.pending.length ? h('details', { className: 'rlk-more' }, h('summary', null, t('checkPending') + ' · ' + check.pending.length), h('code', { className: 'rlk-list' }, check.pending.join('  '))) : null,
      check.unseen.length ? h('details', { className: 'rlk-more' }, h('summary', null, `${t('checkUnseen')} · ${check.unseen.length}`), h('code', { className: 'rlk-list' }, check.unseen.join('  '))) : null,
    ),
    /* Colophon: the bundle's own wordmark (faction-neutral), version, credits. */
    h(
      'div',
      { className: 'rlk-colophon' },
      h('div', { className: 'rlk-brand' }, h('span', { className: 'rlk-wm', role: 'img', 'aria-label': 'Arknights · 明日方舟 · Faction skins', dangerouslySetInnerHTML: { __html: WORDMARK_SVG } }), h('span', { className: 'rlk-ver' }, 'V' + VERSION)),
      h('div', { className: 'rlk-note' }, t('note')),
    ),
  )
}
