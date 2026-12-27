/* Sidebar script half (CSS: css/02-sidebar.css).
   - roller lift: project cards rise under the pointer (Gaussian wave) and while the list scrolls
   - section count: WORKSPACE 13
   - file numbers: every session row gets data-rl-fno = X-### from its session id
   - overlay: scroll rail on the pane's left edge, the 1px divider and its lime position cursor */

/* The lockup: RHINE LAB / SYNTHESIZE INFORMATION / AGENT OS, lines 2 and 3 set to line 1's width. */
function fitLockup(el) {
  const l1 = el.querySelector('.l1')
  const l2 = el.querySelector('.l2')
  const l3 = el.querySelector('.l3')
  if (!l1 || !l2 || !l3) return
  const w1 = l1.getBoundingClientRect().width
  if (!w1) return
  l2.style.letterSpacing = '0px'
  const chars = l2.textContent.replace(/\s/g, '').length
  const ls2 = Math.max(0, (w1 - l2.scrollWidth) / chars)
  l2.style.letterSpacing = ls2.toFixed(3) + 'px'
  l2.style.marginRight = '-' + ls2.toFixed(3) + 'px'
  const word = l3.firstElementChild
  const os = l3.querySelector('b')
  word.style.letterSpacing = '0px'
  const gap = parseFloat(getComputedStyle(l3).fontSize) * 0.32
  const ls3 = Math.max(0, (w1 - word.getBoundingClientRect().width - os.getBoundingClientRect().width - gap) / word.textContent.length)
  word.style.letterSpacing = ls3.toFixed(3) + 'px'
  word.style.marginRight = '-' + ls3.toFixed(3) + 'px'
}

function Lockup({ size = 19 }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let alive = true
    const fit = () => alive && fitLockup(el)
    fit()
    document.fonts?.ready.then(fit)
    return () => {
      alive = false
    }
  }, [])
  return h(
    'span',
    { ref, className: 'rl-lockup', style: { '--s': size + 'px' }, 'aria-label': `${NAME.brand} ${NAME.welcome}` },
    h('span', { className: 'l1' }, NAME.brand),
    h('span', { className: 'l2' }, NAME.line2.map((w) => h('span', { key: w }, w))),
    h('span', { className: 'l3' }, h('span', null, NAME.os), h('b', null, 'OS')),
  )
}
slot('sidebar.brand.name', { priority: -10 }, () => h(Lockup, { size: 19 }))

/* A delayed workspace tooltip can outlive its hidden action strip. DSH may
   reuse that portal on the next hover. Leave its node and positioning alone. */
function watchPinTips(t) {
  const portal = '[role="tooltip"][data-portal][data-align="end"]:not([data-pinned]):not([data-has-shortcut])'
  const mark = 'data-rl-orphan-pin'
  const tracked = new Map()
  function check(tip) {
    const text = tip.textContent.trim()
    const name = text === t('actions.pin') ? 'menu.pinSession' : text === t('actions.unpin') ? 'menu.unpinSession' : null
    if (!name || !tip.matches(portal)) {
      tip.removeAttribute(mark)
      return
    }
    const label = t(name)
    const buttons = document.querySelectorAll(sel('workspace.sessionRow') + ' ' + sel('workspace.rowActions') + ' button:is(:hover,:focus-visible)')
    const anchor = Array.from(buttons).find(b => b.getAttribute('aria-label') === label && b.getClientRects().length)
    tip.toggleAttribute(mark, !anchor)
    const observer = tracked.get(tip)
    if (observer.anchor !== anchor) {
      observer.size.disconnect()
      observer.anchor = anchor
      if (anchor) observer.size.observe(anchor)
    }
  }
  function remove(tip) {
    const record = tracked.get(tip)
    record?.position.disconnect()
    record?.size.disconnect()
    tracked.delete(tip)
    tip.removeAttribute(mark)
  }
  function sync() {
    for (const tip of tracked.keys()) if (tip.parentElement !== document.body) remove(tip)
    for (const tip of document.body.querySelectorAll(':scope > ' + portal)) {
      if (tracked.has(tip)) continue
      const text = tip.textContent.trim()
      if (!text || (text !== t('actions.pin') && text !== t('actions.unpin'))) continue
      const refresh = () => { if (tracked.has(tip)) check(tip) }
      const position = new MutationObserver(refresh)
      position.observe(tip, { attributes: true, attributeFilter: ['style', 'data-pinned', 'data-align'], childList: true, characterData: true, subtree: true })
      tracked.set(tip, { position, size: new ResizeObserver(refresh) })
      check(tip)
    }
  }
  return { sync, dispose() { for (const tip of tracked.keys()) remove(tip) } }
}

feature('sidebar', ({ ctx }) => {
  let col = null
  let mo = null
  /* One overlay only: drop any left behind by an earlier copy of this module (a live reload). */
  document.querySelectorAll('.rl-sbx').forEach((n) => n.remove())
  const sbx = document.createElement('div')
  sbx.className = 'rl-sbx'
  sbx.setAttribute('aria-hidden', 'true')
  sbx.innerHTML = '<i class="rl-sbx-rail"></i><i class="rl-sbx-line"></i><i class="rl-sbx-cursor"></i>'
  const rail = sbx.children[0]
  const cursor = sbx.children[2]
  /* Ownership: if an older copy survived a reload (its disposer failed), it stops re-attaching its overlay. */
  window.__rhineSbx = sbx

  let hoverY = null
  let scrollTimer = 0
  let railTimer = 0
  let lastSelected = null
  let queued = false

  const list = () => col && $1('workspace.list', col)

  /* ── Lift: a Gaussian bump centred on the pointer; open cards keep a base lift. ── */
  const PEAK = 16
  const SIGMA = 40
  const BASE_OPEN = 8
  /* All reads first, then the writes (interleaving them would force a layout per card), and only values that
     moved: each write restarts the card's lift transition. */
  function roll(focusY, peak = PEAK, sigma = SIGMA) {
    if (!col) return
    const cards = []
    for (const g of $all('workspace.group', col)) {
      const head = $1('workspace.projectRow', g)
      if (!head) continue
      const r = head.getBoundingClientRect()
      const d = focusY == null ? 1e9 : r.top + r.height / 2 - focusY
      const open = head.getAttribute('aria-expanded') === 'true'
      const wave = (open ? peak * 0.55 : peak) * Math.exp(-(d * d) / (2 * sigma * sigma))
      cards.push([g, Math.max(open ? BASE_OPEN : 0, wave).toFixed(1)])
    }
    for (const [g, v] of cards) if (g.style.getPropertyValue('--rl-lift') !== v) g.style.setProperty('--rl-lift', v)
  }

  /* ── Rail and divider cursor ── */
  function placeRail() {
    const l = list()
    if (!l) return void (rail.style.height = '0')
    const ratio = l.clientHeight / l.scrollHeight
    if (!(ratio < 1)) return void (rail.style.height = '0')
    const cr = col.getBoundingClientRect()
    const lr = l.getBoundingClientRect()
    const hgt = Math.max(28, l.clientHeight * ratio)
    rail.style.top = (lr.top - cr.top + (l.scrollTop / (l.scrollHeight - l.clientHeight)) * (l.clientHeight - hgt)).toFixed(1) + 'px'
    rail.style.height = hgt.toFixed(1) + 'px'
  }
  function placeCursor() {
    const l = list()
    let target = l && l.querySelector(sel('workspace.sessionRow') + '[aria-selected="true"]')
    let off = false
    if (!target && l) {
      /* The selected session's card is folded: point at its project head, hollow. */
      const folder = $1('workspace.folderActive', l)
      target = folder && folder.closest(sel('workspace.projectRow'))
      off = true
    }
    cursor.style.display = target ? '' : 'none'
    if (!target) return
    const cr = col.getBoundingClientRect()
    const lr = l.getBoundingClientRect()
    const r = target.getBoundingClientRect()
    const y = r.top + r.height / 2 - cr.top
    const lo = lr.top - cr.top + 4
    const hi = lr.bottom - cr.top - 4
    if (y < lo || y > hi) off = true
    const ty = (Math.min(hi, Math.max(lo, y)) - 4.5).toFixed(1) + 'px'
    if (cursor.style.translate !== '0px ' + ty) cursor.style.translate = '0px ' + ty
    cursor.classList.toggle('off', off)
    if (target !== lastSelected) {
      lastSelected = target
      cursor.classList.add('moving')
      setTimeout(() => cursor.classList.remove('moving'), 480)
    }
  }

  /* ── Data written onto DSH nodes: counts and file numbers ── */
  function annotate() {
    if (!col) return
    col.toggleAttribute('data-rl-collapsed', Boolean($1('sidebar.collapsed')))
    /* Open cards with sessions draw the dotted leader. */
    for (const g of $all('workspace.group', col)) {
      const open = $1('workspace.projectRow', g)?.getAttribute('aria-expanded') === 'true' && Boolean($1('workspace.sessionRow', g))
      if (open !== g.hasAttribute('data-rl-open')) g.toggleAttribute('data-rl-open', open)
    }
    const label = $1('workspace.label', col)
    if (label) {
      const n = String($all('workspace.group', col).length).padStart(2, '0')
      if (label.dataset.rlCount !== n) label.dataset.rlCount = n
    }
    for (const row of $all('workspace.sessionRow', col)) {
      const key = row.getAttribute('data-row-key') || ''
      const id = key.startsWith('session:') ? key.slice(8) : ''
      if (!id) continue
      const no = fileNo(id)
      if (row.dataset.rlFno !== no) row.dataset.rlFno = no
    }
  }

  /* The overlay lives in the frame: the column clips its overflow, and the cursor straddles the edge. */
  function placeBox() {
    const frame = $1('shell.frame')
    if (!frame || !col || window.__rhineSbx !== sbx) return
    if (sbx.parentNode !== frame) frame.appendChild(sbx)
    const fr = frame.getBoundingClientRect()
    const cr = col.getBoundingClientRect()
    sbx.style.left = (cr.left - fr.left).toFixed(1) + 'px'
    sbx.style.width = cr.width.toFixed(1) + 'px'
    sbx.style.top = (cr.top - fr.top).toFixed(1) + 'px'
    sbx.style.height = cr.height.toFixed(1) + 'px'
  }

  function update() {
    queued = false
    if (!col || !col.isConnected || col !== $1('shell.sidebarCol')) attach()
    if (!col) return
    if (!sbx.isConnected) placeBox()
    sbx.classList.toggle('off', Boolean($1('sidebar.collapsed')))
    annotate()
    placeRail()
    placeCursor()
    roll(hoverY)
  }
  const schedule = () => {
    if (!queued) {
      queued = requestAnimationFrame(update)
    }
  }

  /* Dragging the edge only changes the frame's inline grid; a ResizeObserver callback runs after layout and
     before paint, so placing the box there keeps the ink line on the edge in the same frame. */
  /* The frame is watched too: dragging the edge rewrites its inline grid, and DSH can swap the column
     element (a page change), which would leave the ResizeObserver on a detached node. */
  let ro = null
  let frameMo = null
  let stateMo = null
  let shellMo = null
  const place = () => {
    if (!col?.isConnected || col !== $1('shell.sidebarCol')) return schedule()
    placeBox()
    placeRail()
    placeCursor()
  }
  function attach() {
    mo?.disconnect()
    ro?.disconnect()
    frameMo?.disconnect()
    stateMo?.disconnect()
    col = $1('shell.sidebarCol')
    if (!col) {
      if (!shellMo) {
        shellMo = new MutationObserver(() => {
          if (!$1('shell.sidebarCol')) return
          shellMo.disconnect()
          shellMo = null
          schedule()
        })
        shellMo.observe(document.body, { childList: true, subtree: true })
      }
      return
    }
    shellMo?.disconnect()
    shellMo = null
    ro = new ResizeObserver(place)
    ro.observe(col)
    const frame = $1('shell.frame')
    if (frame) {
      frameMo = new MutationObserver(place)
      frameMo.observe(frame, { attributes: true, attributeFilter: ['style'], childList: true })
    }
    mo = new MutationObserver((records) => {
      /* Ignore our own overlay and our own attribute writes. */
      if (records.every((r) => r.target === sbx || sbx.contains(r.target) || (r.type === 'attributes' && r.attributeName.startsWith('data-rl')))) return
      schedule()
    })
    mo.observe(col, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'aria-expanded'] })
    placeBox()
    const root = $1('sidebar.root', col)
    if (root) {
      stateMo = new MutationObserver(schedule)
      stateMo.observe(root, { attributes: true, attributeFilter: ['class'] })
    }
  }

  /* ── Pointer and scroll ── */
  const onMove = (e) => {
    if (!col || !e.target.closest?.(sel('workspace.list'))) {
      if (hoverY != null) {
        hoverY = null
        roll(null)
      }
      return
    }
    hoverY = e.clientY
    roll(hoverY)
  }
  const onScroll = (e) => {
    const l = list()
    if (!l || e.target !== l) return
    placeRail()
    placeCursor()
    rail.classList.add('moving')
    clearTimeout(railTimer)
    railTimer = setTimeout(() => rail.classList.remove('moving'), 500)
    if (hoverY != null) return roll(hoverY)
    const lr = l.getBoundingClientRect()
    roll(lr.top + lr.height * 0.5, 12, 70)
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => roll(null), 650)
  }

  /* ── Hover card: tag it with the hovered session's file number. ── */
  const pinTips = watchPinTips(ctx.locale.bind('workspace'))
  const bodyMo = new MutationObserver(() => {
    pinTips.sync()
    const content = document.querySelector(sel('hover.content') + ':not([data-rl-fno])')
    if (!content || !col) return
    const row = col.querySelector(sel('workspace.sessionRow') + ':hover')
    content.dataset.rlFno = row?.dataset.rlFno ? ' · ' + row.dataset.rlFno : ''
  })
  bodyMo.observe(document.body, { childList: true })
  pinTips.sync()

  attach()
  update()
  document.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('scroll', onScroll, { passive: true, capture: true })
  window.addEventListener('resize', schedule)

  return () => {
    mo?.disconnect()
    ro?.disconnect()
    frameMo?.disconnect()
    stateMo?.disconnect()
    shellMo?.disconnect()
    bodyMo.disconnect()
    pinTips.dispose()
    if (queued) cancelAnimationFrame(queued)
    clearTimeout(scrollTimer)
    clearTimeout(railTimer)
    if (window.__rhineSbx === sbx) delete window.__rhineSbx
    for (const tip of $all('hover.content')) delete tip.dataset.rlFno
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('scroll', onScroll, { capture: true })
    window.removeEventListener('resize', schedule)
    sbx.remove()
    if (col) {
      col.removeAttribute('data-rl-collapsed')
      for (const g of $all('workspace.group', col)) {
        g.style.removeProperty('--rl-lift')
        g.removeAttribute('data-rl-open')
      }
      for (const r of $all('workspace.sessionRow', col)) delete r.dataset.rlFno
      const label = $1('workspace.label', col)
      if (label) delete label.dataset.rlCount
    }
  }
})
