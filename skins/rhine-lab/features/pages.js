/* Pages script half (CSS: css/08-pages.css).
   - plugins: the EN label + count on each plugin group head (plugin icons stay as each plugin ships them)
   - automation: each task row leads with its next run time, departure-board style (data-rl-next on the
     row, data-rl-label on its content); the empty list gets a time rule centred on now
   - the custom plugin index's empty Discover tab gets the same family: empty index slots on a rule */
const GROUP_EN = { 内置插件配置: 'BUILT-IN', 实验性插件: 'EXPERIMENTAL', 已安装插件: 'INSTALLED', 我安装的: 'INSTALLED' }
const TASK_STATE = [
  [/已暂停|Paused/i, 'PAUSED'],
  [/已结束|已完成|Ended|Completed/i, 'ENDED'],
]

/* A time rule as wide as the empty list, centred on now: hour ticks with HH:00 labels and quarter ticks run
   out symmetrically both ways (the ends fade, css), and the now line carries an ink tag with the time.
   Drawn at the box's pixel width so the type keeps its size. */
const TL = { px: 84, base: 58, h: 100 }
function timelineArt(width, now = new Date()) {
  const W = Math.max(320, Math.round(width))
  const mid = W / 2
  const t = now.getHours() + now.getMinutes() / 60
  const x = (h) => (mid + (h - t) * TL.px).toFixed(1)
  let marks = ''
  for (let q = Math.floor((t - mid / TL.px) * 4); q <= Math.ceil((t + mid / TL.px) * 4); q++) {
    const h = q / 4
    if (q % 4) marks += `<path d="M${x(h)} ${TL.base}v5" stroke-width="1" opacity=".5"/>`
    else marks += `<path d="M${x(h)} ${TL.base}v11" stroke-width="1.4"/><text x="${x(h)}" y="${TL.base + 31}">${String(((h % 24) + 24) % 24).padStart(2, '0')}:00</text>`
  }
  const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
  return `<svg width="${W}" height="${TL.h}" viewBox="0 0 ${W} ${TL.h}" fill="none" stroke="currentColor">
    <path d="M0 ${TL.base}H${W}" stroke-width="1.4"/>${marks}
    <path d="M${mid} 22V${TL.base + 11}" stroke-width="2"/>
    <rect x="${mid - 29}" y="2" width="58" height="20" fill="currentColor" stroke="none"/><text class="now" x="${mid}" y="17">${hm}</text></svg>`
}
/* Three empty index slots on a rule, numbered. */
function indexArt() {
  const slot = (i) => `<rect x="${52 + i * 62}" y="10" width="40" height="28" stroke-dasharray="3 3"/><path d="M${72 + i * 62} 38v6" stroke-width="1.4"/><text x="${72 + i * 62}" y="62">${String(i + 1).padStart(2, '0')}</text>`
  return `<svg viewBox="0 0 270 70" fill="none" stroke="currentColor"><path d="M10 44h250" stroke-width="1.4"/>${[0, 1, 2].map(slot).join('')}</svg>`
}
function placeArt(box, svg, tag, cls = '') {
  if (!box || box.querySelector(':scope > .rl-empty-art')) return null
  const art = document.createElement('div')
  art.className = 'rl-empty-art ' + cls
  art.setAttribute('aria-hidden', 'true')
  art.innerHTML = `<div class="art">${svg}</div><span class="tag">${tag}</span>`
  box.prepend(art)
  return art
}

feature('pages', () => {
  let queued = false
  function plugins(page) {
    for (const title of $all('plugins.groupTitle', page)) {
      const en = GROUP_EN[title.textContent.trim()]
      const group = title.closest(sel('plugins.groupBox'))
      const n = String(group ? $all('plugins.card', group).length : 0).padStart(2, '0')
      if (en && title.dataset.rlEn !== en) title.dataset.rlEn = en
      if (title.dataset.rlCount !== n) title.dataset.rlCount = n
    }
    placeArt($1('index.empty', page), indexArt(), 'NO INDEX')
  }
  function tasks(page) {
    for (const row of $all('auto.row', page)) {
      /* The time as DSH shows it (the task's own time zone), from the next-run <time>. */
      const time = row.querySelector('time[datetime]')
      const hm = time?.textContent.match(/(\d{1,2}):(\d{2})/)
      const next = hm ? hm[1].padStart(2, '0') + ':' + hm[2] : '--:--'
      const summary = $1('auto.rowSummary', row)?.textContent || ''
      const label = hm ? 'NEXT RUN' : TASK_STATE.find(([re]) => re.test(summary))?.[1] || 'NO RUN'
      if (row.dataset.rlNext !== next) row.dataset.rlNext = next
      const content = $1('auto.rowContent', row)
      if (content && content.dataset.rlLabel !== label) content.dataset.rlLabel = label
    }
    const art = placeArt($1('auto.empty', page), '', 'NO SCHEDULE', 'rl-timeline')
    if (art) {
      timelines.add(art)
      ro.observe(art)
    }
    drawTimelines()
  }
  /* Timelines follow their box's width and the clock (redrawn each minute while one is on screen). */
  const timelines = new Set()
  const drawTimelines = () => {
    for (const art of timelines) {
      if (!art.isConnected) {
        timelines.delete(art)
        continue
      }
      const w = art.clientWidth
      if (w && (art.dataset.w !== String(w) || art.dataset.m !== String(new Date().getMinutes()))) {
        art.dataset.w = w
        art.dataset.m = new Date().getMinutes()
        art.firstChild.innerHTML = timelineArt(w)
      }
    }
  }
  const ro = new ResizeObserver(() => drawTimelines())
  const clock = setInterval(() => timelines.size && drawTimelines(), 15000)
  /* Next-run times change in place (a text node), so the task page also gets a characterData watch; the
     column-wide observer stays childList-only, or every streamed token would wake this. */
  const moTasks = new MutationObserver(() => schedule())
  let tasksPage = null
  function annotate() {
    queued = false
    const p = $1('plugins.page')
    if (p) plugins(p)
    const a = $1('auto.page')
    if (a !== tasksPage) {
      moTasks.disconnect()
      tasksPage = a
      if (a) moTasks.observe(a, { subtree: true, characterData: true })
    }
    if (a) tasks(a)
  }
  const schedule = () => {
    if (!queued) {
      queued = requestAnimationFrame(annotate)
    }
  }
  const mo = new MutationObserver((records) => {
    if (records.every((r) => r.type === 'attributes')) return
    schedule()
  })
  let observed = null
  let parentMo = null
  let shellMo = null
  /* Re-attach if DSH swapped the column; the observer covers everything else. */
  const hook = () => {
    const c = $1('shell.centerCol')
    if (c === observed && (c ? c.isConnected : shellMo)) return
    mo.disconnect()
    parentMo?.disconnect()
    shellMo?.disconnect()
    observed = c
    if (!c) {
      shellMo = new MutationObserver(() => $1('shell.centerCol') && hook())
      shellMo.observe(document.body, { childList: true, subtree: true })
      return
    }
    mo.observe(c, { subtree: true, childList: true })
    parentMo = new MutationObserver(() => (!observed?.isConnected || $1('shell.centerCol') !== observed) && hook())
    if (c.parentElement) parentMo.observe(c.parentElement, { childList: true })
    schedule()
  }
  hook()
  return () => {
    mo.disconnect()
    moTasks.disconnect()
    parentMo?.disconnect()
    shellMo?.disconnect()
    ro.disconnect()
    if (queued) cancelAnimationFrame(queued)
    clearInterval(clock)
    document.querySelectorAll('.rl-empty-art').forEach((n) => n.remove())
    for (const title of $all('plugins.groupTitle')) {
      delete title.dataset.rlEn
      delete title.dataset.rlCount
    }
    for (const n of document.querySelectorAll('[data-rl-next]')) delete n.dataset.rlNext
    for (const n of document.querySelectorAll('[data-rl-label]')) delete n.dataset.rlLabel
  }
})
