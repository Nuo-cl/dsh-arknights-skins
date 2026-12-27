/* Conversation script half (CSS: css/03-conversation.css, css/04-composer.css).
   - the background ∞: one node in the conversation root; its dash gap laps 12s idle / 4s working,
     parks at the logo frame while waiting for approval, glitches once on a turn error. The loop is a
     canvas drawn off the main thread (bgLoopRenderer); the signs and the word stay SVG.
   - header data: FILE NUMBER, project index · name, live state (written on the title row)
   - EN micro labels on the view tabs, INPUT · 01 numbers on user messages */

function infinitySvg() {
  const letters = ['R', 'H', 'I', 'N', 'E', '·', 'L', 'A', 'B']
  const word = letters
    .map((ch, i) => {
      const x = 146 + i * 96
      return ch === '·' ? `<circle class="sign" cx="${x}" cy="603" r="6.5"/>` : `<text class="word" x="${x}" y="617" text-anchor="middle">${ch}</text>`
    })
    .join('')
  return `<svg viewBox="60 70 970 570" aria-hidden="true">
    <path class="sign" d="M279.5 225h46v48h47v46h-47v48h-46v-48h-47v-46h47z"/><rect class="sign" x="701" y="275" width="128" height="46"/>${word}</svg>`
}

/* The loop itself is drawn by this renderer, off the main thread (canvasWorker, core.js). Same geometry
   as the SVG around it (viewBox 60 70 970 570, stroke 76); the dash pattern is in pathLength-1000 units
   like the old SVG stroke: 970 on, 30 off, offset CANON = the gap in the PV logo frame. */
function bgLoopRenderer(self) {
  const VB = [60, 70, 970]
  const CANON = 929.7
  let ctx = null
  let path = null
  let k = 1
  let color = '#000'
  let w = 0
  let dpr = 1
  let fps = 0
  let shown = true
  let still = false
  let raf = 0
  let last = 0
  let off = CANON
  let speed = 0
  let target = 0
  let park = null
  let flash = null
  function draw(now) {
    if (!ctx || !w) return
    const c = ctx.canvas
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    const s = (w * dpr) / VB[2]
    ctx.setTransform(s, 0, 0, s, -VB[0] * s, -VB[1] * s)
    ctx.lineWidth = 76
    ctx.lineJoin = 'round'
    ctx.setLineDash([970 * k, 30 * k])
    ctx.lineDashOffset = (still ? CANON : off) * k
    /* The error glitch (css .rl-bg.err): orange 0–248ms and 372–620ms, like its colour keyframes. */
    const ft = flash ? now - flash.t0 : -1
    if (ft > 620) flash = null
    ctx.strokeStyle = flash && (ft < 248 || ft >= 372) ? flash.color : color
    ctx.stroke(path)
  }
  function tick(now) {
    raf = 0
    if (!fps || !shown) return
    if (last && now - last < 1000 / fps - 4) return void (raf = self.requestAnimationFrame(tick))
    const dt = last ? Math.min(64, now - last) : 1000 / fps
    last = now
    if (!still) {
      if (park) {
        const q = Math.min(1, (now - park.t0) / park.dur)
        off = park.from + park.dist * (1 - Math.pow(1 - q, 3))
        if (q === 1) {
          park = null
          speed = 0
          target = 0
        }
      } else {
        speed += (target - speed) * Math.min(1, dt / 350)
        off += speed * dt
      }
    }
    draw(now)
    if ((!still && (speed > 0.0001 || target > 0 || park)) || flash) raf = self.requestAnimationFrame(tick)
  }
  const kick = () => {
    if (!raf && fps && shown) {
      last = 0
      raf = self.requestAnimationFrame(tick)
    }
  }
  self.onmessage = ({ data: m }) => {
    if (m.type === 'init') {
      ctx = m.canvas.getContext('2d')
      path = new Path2D(m.d)
      k = m.len / 1000
      color = m.color
      speed = target = 1000 / m.lap
      still = m.still
      self.postMessage({ type: 'ready' })
    } else if (m.type === 'size') {
      w = m.w
      dpr = m.dpr
      ctx.canvas.width = Math.round(m.w * m.dpr)
      ctx.canvas.height = Math.round(m.h * m.dpr)
      draw(performance.now())
    } else if (m.type === 'color') {
      color = m.color
      draw(performance.now())
    } else if (m.type === 'lap') {
      park = null
      target = 1000 / m.ms
    } else if (m.type === 'park') {
      if (park || target === 0) return
      let d = (((CANON - off) % 1000) + 1000) % 1000
      if (d < 120) d += 1000
      park = { t0: performance.now(), from: off, dist: d, dur: 1400 + d * 0.6 }
    } else if (m.type === 'still') {
      still = m.on
      draw(performance.now())
    } else if (m.type === 'flash') {
      flash = { color: m.color, t0: performance.now() }
    } else if (m.type === 'show') {
      shown = m.on
    } else if (m.type === 'rate') {
      fps = m.fps
    } else if (m.type === 'stop') {
      if (raf) self.cancelAnimationFrame(raf)
      raf = 0
      fps = 0
      return
    }
    kick()
  }
}

/* Geometric length of the ∞ centre-line (the canvas dash needs real units). */
let infLength = 0
function infPathLength() {
  if (!infLength) {
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    probe.setAttribute('d', INF_PATH)
    infLength = probe.getTotalLength()
  }
  return infLength
}

const RUN_LABELS = new Set([
  '停止生成', 'Stop generating', '排队发送', 'Queue message', '插话发送', 'Steer message',
  '生成を停止', 'メッセージをキューに追加', '実行中の指示にメッセージを追加',
  'Detener generación', 'mensaje de cola', 'Redirigir mensaje',
  'Arrêter la génération', "Message de file d'attente", 'Guider avec ce message',
])
const TAB_EN = { 对话: 'CHAT', 轨迹: 'TRAJECTORY', 变更: 'CHANGES', 计划: 'PLAN', Chat: 'CHAT', Trajectory: 'TRAJECTORY' }

/* Session title → file number, remembered while the sidebar shows the row (a folded card hides it). */
const fnoByTitle = new Map()

/* DSH fits trigger menus to the window. Our taller header clips them at the
   conversation scrollport instead. Observe only while a list is mounted. */
function fitTriggerList(list) {
  const card = list?.closest(sel('composer.card'))
  const body = card?.closest(sel('conv.scrollBody'))
  const draft = card && $1('composer.scroll', card)
  if (!body || !draft) return
  const menu = list.parentElement
  const seat = card.closest(sel('conv.composerSeat'))
  let frame = 0
  let draftHeight = draft.clientHeight
  let listHeight = list.clientHeight
  // Only scroll the pane that shrank. Moving the transcript would shift the
  // anchor, and scrolling on every fit would fight the user's wheel input.
  const reveal = (pane, target) => {
    if (!target) return
    const rect = target.getBoundingClientRect()
    const box = pane.getBoundingClientRect()
    if (!rect.height) return
    const bottom = box.bottom - (pane === draft ? 4 : 0)
    if (rect.bottom > bottom) pane.scrollTop += Math.ceil(rect.bottom - bottom)
    else if (rect.top < box.top) pane.scrollTop -= Math.ceil(box.top - rect.top)
  }
  const fit = () => {
    frame = 0
    if (!list.isConnected) return
    if (draft.clientHeight < draftHeight) {
      const selection = document.getSelection()
      if (selection?.isCollapsed && selection.rangeCount && draft.contains(selection.anchorNode)) {
        reveal(draft, selection.getRangeAt(0))
      }
    }
    if (list.clientHeight < listHeight) reveal(list, list.querySelector('[aria-selected="true"]'))
    draftHeight = draft.clientHeight
    listHeight = list.clientHeight
    const bounds = body.getBoundingClientRect()
    const top = card.getBoundingClientRect().top
    const menuInsets = menu.offsetHeight - list.offsetHeight
    // 8px on either side of the menu. Let long drafts scroll internally
    // before they crowd out the group heading and first two options.
    const room = Math.floor(top - Math.max(0, bounds.top) - 16) - menuInsets
    const fixed = card.offsetHeight - draft.offsetHeight
    // Both the hero foot and the dock below an active card use about 32px.
    const draftRoom = Math.floor(bounds.height) - fixed - 32 - 16 - menuInsets - 100
    list.style.setProperty('--rl-list-room', Math.max(0, room) + 'px')
    draft.style.setProperty('--rl-draft-room', Math.max(56, draftRoom) + 'px')
  }
  const scheduleFit = () => { if (!frame) frame = requestAnimationFrame(fit) }
  const resize = new ResizeObserver(scheduleFit)
  for (const box of [body, seat, card, menu, list, draft]) if (box) resize.observe(box)
  body.addEventListener('scroll', scheduleFit, { passive: true })
  fit()
  return () => {
    resize.disconnect()
    body.removeEventListener('scroll', scheduleFit)
    cancelAnimationFrame(frame)
    list.style.removeProperty('--rl-list-room')
    draft.style.removeProperty('--rl-draft-room')
  }
}

feature('conversation', () => {
  /* ── Background ∞ ── */
  const bg = document.createElement('div')
  bg.className = 'rl-bg'
  bg.setAttribute('aria-hidden', 'true')
  bg.innerHTML = infinitySvg()
  let state = 'idle'
  let errors = 0
  const loop = canvasWorker(bg, 'rl-bg-loop', bgLoopRenderer, {
    d: INF_PATH,
    len: infPathLength(),
    color: '#000',
    lap: store.get().lap,
    still: isStill(),
  })
  /* Size and colour follow the box and the palette; the loop is drawn in the mark's own colour. */
  const ro = new ResizeObserver(([e]) => {
    loop.post({ type: 'size', w: e.contentRect.width, h: e.contentRect.height, dpr: Math.min(2, window.devicePixelRatio || 1) })
  })
  ro.observe(bg)
  let shownColor = ''
  const syncColor = () => {
    if (!bg.isConnected) return
    const c = getComputedStyle(bg).color
    if (c !== shownColor) loop.post({ type: 'color', color: (shownColor = c) })
  }
  /* Color changes outside body's two theme attributes (Dark Reader <head><style> churn, <html> class,
     stylesheet re-install) or a detach during syncColor must still reach the canvas. Coalesce observer
     bursts to one check per frame; kick() also checks on every pass since syncColor dedups by value. */
  let colorFrame = 0
  const scheduleColorSync = () => {
    if (!colorFrame) colorFrame = requestAnimationFrame(() => { colorFrame = 0; syncColor() })
  }
  const themeMo = new MutationObserver(scheduleColorSync)
  themeMo.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'data-dsh-skin', 'class', 'style'] })
  themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  themeMo.observe(document.head, { childList: true, subtree: true, characterData: true })
  /* Pure CSSOM edits (sheet.insertRule / rule.style) fire no DOM mutations. */
  const colorTimer = setInterval(() => { if (!document.hidden) syncColor() }, 1000)
  const setLap = (ms) => loop.post({ type: 'lap', ms })
  const parkMark = () => loop.post({ type: 'park' })
  let shown = null
  const kick = () => {
    const on = bg.isConnected && !bg.classList.contains('off')
    if (on !== shown) loop.post({ type: 'show', on: (shown = on) })
    syncColor()
  }

  /* Queries stay inside the conversation column (`col`): a full-document miss walks every node of a long
     transcript, and this runs on every batch of mutations. */
  function sessionState(col, running) {
    if (col.querySelector([sel('approval.root'), sel('question.card'), sel('plan.card')].join(', '))) return 'wait'
    if (running) return 'run'
    return 'idle'
  }

  /* ── Header data ── */
  function headerData(col, side) {
    const titleRow = $1('conv.titleRow', col)
    if (!titleRow) return
    const title = $1('conv.crumbCurrent', col)?.textContent.trim() || ''
    let fno = ''
    let proj = ''
    const selRow = side.querySelector(sel('workspace.sessionRow') + '[aria-selected="true"]')
    const group = (selRow || $1('workspace.folderActive', side))?.closest(sel('workspace.group'))
    if (selRow?.dataset.rlFno) fno = selRow.dataset.rlFno
    else if (fnoByTitle.has(title)) fno = fnoByTitle.get(title)
    else {
      /* Not in the sidebar list (archived, or past the loaded rows): DSH's own current-session record. */
      const id = readJSON('dsh.sessions.current')?.sessionId
      if (id) fno = fileNo(String(id))
    }
    if (group) {
      const groups = $all('workspace.group', side)
      const name = $1('workspace.title', group)?.textContent.trim() || ''
      proj = String(groups.indexOf(group) + 1).padStart(2, '0') + ' · ' + name.toUpperCase()
    }
    const set = (k, v) => {
      if (v) titleRow.getAttribute(k) !== v && titleRow.setAttribute(k, v)
      else titleRow.removeAttribute(k)
    }
    set('data-rl-fno', fno)
    set('data-rl-proj', proj)
    set('data-rl-state', state === 'idle' ? '' : state)
  }

  function annotate(col, side) {
    if (sideDirty) {
      sideDirty = false
      for (const row of $all('workspace.sessionRow', side)) {
        const t = $1('workspace.title', row)?.textContent.trim()
        if (t && row.dataset.rlFno) fnoByTitle.set(t, row.dataset.rlFno)
      }
    }
    for (const label of col.querySelectorAll(sel('conv.tab') + ' ' + sel('conv.tabLabel'))) {
      const en = TAB_EN[label.textContent.trim()]
      if (en && label.dataset.rlEn !== en) label.dataset.rlEn = en
    }
    /* Only bubbles not numbered yet: one query, instead of a lookup per turn. */
    for (const bubble of col.querySelectorAll(`[data-chat-flow-kind="user"][data-chat-turn] ${sel('chat.userBubble')}:not([data-rl-in])`)) {
      const item = bubble.closest('[data-chat-turn]')
      bubble.dataset.rlIn = String(item.dataset.chatTurn).padStart(2, '0')
    }
  }

  /* ── Sync: one pass on every batch of mutations ── */
  let queued = 0
  let sideDirty = true
  let triggerList = null
  let stopFit
  function update() {
    queued = 0
    observe()
    const col = frameEl()
    const side = $1('shell.sidebarCol') || document
    const root = $1('conv.root', col)
    if (root && bg.parentNode !== root) root.prepend(bg)
    bg.classList.toggle('off', !root || Boolean($1('hero.root', root)) || !$1('chat.root', root))
    const running = Boolean($1('chat.running', col))
    let hasAction = false
    let currentList = null
    for (const card of $all('composer.card', col)) {
      currentList ??= card.querySelector('[data-trigger-menu] > [role="listbox"]')
      let run = running
      for (const btn of $all('composer.primary', card)) {
        const active = RUN_LABELS.has(btn.getAttribute('aria-label'))
        btn.toggleAttribute('data-rl-running-action', active)
        if (active) run = hasAction = true
      }
      card.toggleAttribute('data-rl-run', run)
    }
    if (currentList !== triggerList) {
      stopFit?.()
      triggerList = currentList
      stopFit = fitTriggerList(triggerList)
    }
    const next = sessionState(col, running || hasAction)
    if (next !== state) {
      state = next
      if (state === 'run') setLap(4000)
      else if (state === 'wait') parkMark()
      else setLap(store.get().lap)
    }
    const errs = root ? $all('chat.turnError', root).length : 0
    if (errs > errors && errors !== -1) {
      bg.classList.remove('err')
      void bg.offsetWidth
      bg.classList.add('err')
      loop.post({ type: 'flash', color: getComputedStyle(bg).getPropertyValue('--rl-orange').trim() || '#EE8822' })
      setTimeout(() => bg.classList.remove('err'), 700)
    }
    errors = errs
    annotate(col, side)
    headerData(col, side)
    kick()
  }
  const schedule = () => {
    if (!queued) queued = requestAnimationFrame(update)
  }
  /* Our own data-rl-* writes in the column must not wake the pass again; in the sidebar they are the
     file numbers (features/sidebar.js) the header reads. */
  const mo = new MutationObserver((records) => {
    if (records.every((r) => r.type === 'attributes' && r.attributeName.startsWith('data-rl'))) return
    schedule()
  })
  const moSide = new MutationObserver(() => {
    sideDirty = true
    schedule()
  })
  const frameEl = () => $1('shell.centerCol') || document.body
  let observed = null
  let parentMo = null
  let shellMo = null
  function observe() {
    const target = $1('shell.centerCol')
    if (target === observed && (target ? target.isConnected : shellMo)) return
    mo.disconnect()
    moSide.disconnect()
    parentMo?.disconnect()
    shellMo?.disconnect()
    observed = target
    if (!target) {
      shellMo = new MutationObserver(() => $1('shell.centerCol') && schedule())
      shellMo.observe(document.body, { childList: true, subtree: true })
      return
    }
    mo.observe(target, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label', 'aria-selected', 'class'] })
    /* The sidebar selection (and its rows' file numbers) drive the header too. */
    const side = $1('shell.sidebarCol')
    if (side) moSide.observe(side, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'data-rl-fno'] })
    parentMo = new MutationObserver(() => (!observed?.isConnected || $1('shell.centerCol') !== observed) && schedule())
    if (target.parentElement) parentMo.observe(target.parentElement, { childList: true })
    sideDirty = true
  }
  errors = -1
  observe()
  update()
  errors = $all('chat.turnError', frameEl()).length
  /* The idle lap and the still switch come from the skin settings. */
  const offStore = store.subscribe(() => {
    if (state === 'idle') setLap(store.get().lap)
    loop.post({ type: 'still', on: isStill() })
  })

  return () => {
    offStore()
    cancelAnimationFrame(queued)
    cancelAnimationFrame(colorFrame)
    clearInterval(colorTimer)
    stopFit?.()
    mo.disconnect()
    moSide.disconnect()
    parentMo?.disconnect()
    shellMo?.disconnect()
    ro.disconnect()
    themeMo.disconnect()
    loop.stop()
    bg.remove()
    for (const label of $all('conv.tabLabel')) delete label.dataset.rlEn
    for (const bubble of document.querySelectorAll('[data-rl-in]')) delete bubble.dataset.rlIn
    const titleRow = $1('conv.titleRow')
    for (const k of ['data-rl-fno', 'data-rl-proj', 'data-rl-state']) titleRow?.removeAttribute(k)
    for (const btn of $all('composer.primary')) btn.removeAttribute('data-rl-running-action')
    for (const card of $all('composer.card')) card.removeAttribute('data-rl-run')
  }
})
