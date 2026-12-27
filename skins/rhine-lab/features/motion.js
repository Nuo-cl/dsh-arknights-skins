/* Transitions (CSS: css/09-motion.css). The boot overlay itself
   comes from the host half (boot/boot.js); this half plays the app entrance when it leaves.
   DSH switches sessions, themes and pages instantly, so:
     session fly    the clicked row's band flies to the new header title (the title is held hidden until it lands)
     theme glitch   slices + a short jolt over the already-swapped theme
     page wipe      decorate the original navigation without delaying or replaying clicks
     page exit      leaving those pages for a conversation: the mirror in paper, right to left, with the file number */
const PAGE_CODES = {
  插件: ['PLGN', 'PLUGIN SECTION · 插件'],
  Plugins: ['PLGN', 'PLUGIN SECTION · PLUGINS'],
  自动化任务: ['SCHD', 'SCHEDULE SECTION · 自动化任务'],
  Automations: ['SCHD', 'SCHEDULE SECTION · AUTOMATIONS'],
}
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-/·'
const SNAP = 'cubic-bezier(.7,0,.2,1)'
const nextFrame = () => new Promise((r) => requestAnimationFrame(r))

/* Decode: letters resolve left to right out of noise (PV 00:13). */
function scramble(el, text, dur) {
  return new Promise((done) => {
    const t0 = performance.now()
    const step = (t) => {
      /* A frame's timestamp can precede the call: clamp, or a negative k over-slices into extra noise. */
      const k = Math.max(0, Math.min(1, (t - t0) / dur))
      const fixed = Math.floor(k * text.length)
      let s = text.slice(0, fixed)
      for (let i = fixed; i < text.length; i++) s += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]
      el.textContent = s
      if (k < 1) requestAnimationFrame(step)
      else done((el.textContent = text))
    }
    requestAnimationFrame(step)
  })
}

feature('motion', () => {
  const off = []
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts)
    off.push(() => target.removeEventListener(type, fn, opts))
  }

  /* (a) Entrance: sidebar parts deal in one after another (CSS under html.rl-entering). */
  listen(window, 'rhine:boot-exit', () => {
    const parts = [$1('sidebar.logoRow'), ...$all('sidebar.panelRow'), $1('workspace.header'), ...$all('workspace.group').slice(0, 10), $1('sidebar.footer')].filter(Boolean)
    parts.forEach((el, i) => el.style.setProperty('--rl-i', i))
    setTimeout(() => parts.forEach((el) => el.style.removeProperty('--rl-i')), 1600)
  })

  /* (e) Sent message (design: card.enter in send()): only the bubble that appears right after Enter / the send
     button wipes in, once per turn. Marked from the MutationObserver callback, i.e. before the first paint. */
  let sentAt = 0
  let sentTimer = 0
  const USER_ITEM = '[data-chat-flow-kind="user"]'
  const sentMo = new MutationObserver((records) => {
    if (!sentAt) return
    for (const r of records) {
      for (const n of r.addedNodes) {
        if (n.nodeType !== 1) continue
        /* The bubble itself must be new (not text changing inside an older one). */
        const bubbles = n.matches(sel('chat.userBubble')) ? [n] : n.querySelectorAll(sel('chat.userBubble'))
        for (const bubble of bubbles) {
          if (!bubble.closest(USER_ITEM) || isStill()) continue
          /* One per send: the optimistic copy being replaced by the stored one does not wipe in again. */
          disarmSent()
          bubble.setAttribute('data-rl-enter', '')
          bubble.addEventListener('animationend', () => bubble.removeAttribute('data-rl-enter'), { once: true })
          return
        }
      }
    }
  })
  function disarmSent() {
    sentAt = 0
    clearTimeout(sentTimer)
    sentTimer = 0
    sentMo.disconnect()
  }
  function armSent() {
    sentAt = performance.now()
    clearTimeout(sentTimer)
    sentTimer = setTimeout(disarmSent, 5100)
    sentMo.observe(document.body, { childList: true, subtree: true })
  }
  listen(document, 'keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest?.(sel('composer.root'))) armSent()
  }, true)
  listen(document, 'click', (e) => {
    if (e.target.closest?.(sel('composer.primary'))) armSent()
  }, true)
  off.push(disarmSent)

  /* (b) Session switch. The rect is taken on pointerdown; the fly starts once the header shows the new title. */
  let pending = null
  listen(document, 'pointerdown', (e) => {
    pending = null
    const row = e.button === 0 && e.target.closest?.(sel('workspace.sessionRow'))
    if (!row || row.getAttribute('aria-selected') === 'true' || isStill()) return
    const inner = e.target.closest('button, [role="button"], input')
    if (inner && inner !== row && row.contains(inner)) return
    const title = $1('conv.crumbCurrent')
    if (!title) return
    pending = { row, rect: row.getBoundingClientRect(), prev: title.textContent }
  }, true)
  listen(document, 'click', (e) => {
    if (!pending || !pending.row.contains(e.target)) return
    const p = pending
    pending = null
    fly(p)
  }, true)

  async function fly(p) {
    let to = null
    for (const t0 = performance.now(); performance.now() - t0 < 600; await nextFrame()) {
      const t = $1('conv.crumbCurrent')
      if (t && t.textContent && t.textContent !== p.prev) {
        to = t
        break
      }
    }
    if (!to) return
    const S = p.rect
    if (!to.getBoundingClientRect().width) return
    to.setAttribute('data-rl-hold', '')
    /* Transforms and opacity only, so the compositor runs it while DSH renders the new session (animating size,
       font-size, shadow and clip-path cost a layout and a paint per frame at the busiest moment). Laid out at the
       end rect; the band and the shadow are scaled down to the row, and the title is two layers (the row's 12.5px
       and the header's 19px) on the same path, crossfading. The closing wipe moves the clip window right while the
       content moves left by as much. */
    const g = document.createElement('div')
    g.className = 'rl-fly'
    g.innerHTML = '<div class="in"><i class="sh"></i><i class="bd"></i><span class="tx a"></span><span class="tx b"></span></div>'
    const [inner] = g.children
    const [sh, bd, a, b] = inner.children
    a.textContent = b.textContent = to.textContent
    const place = (E) => {
      g.style.cssText = `left:${E.left}px;top:${E.top}px;width:${E.width}px;height:${E.height}px`
      a.style.cssText = `line-height:${S.height}px;max-width:${S.width - 20}px;transform-origin:0 ${S.height / 2}px`
      b.style.cssText = `line-height:${E.height}px;max-width:${E.width - 20}px;transform-origin:0 ${E.height / 2}px`
      /* Start transforms: each layer mapped from its place in E onto the row S. */
      const dx = S.left - E.left
      const dy = S.top - E.top
      return {
        box: `translate(${dx}px,${dy}px) scale(${S.width / E.width},${S.height / E.height})`,
        a: [`translate(${dx}px,${dy}px)`, `translate(0px,${(E.height - S.height) / 2}px) scale(${19 / 12.5})`],
        b: `translate(${dx}px,${dy + (S.height - E.height) / 2}px) scale(${12.5 / 19})`,
      }
    }
    let from = place(S)
    for (const el of [sh, bd]) el.style.transform = from.box
    document.body.append(g)
    const lift = { duration: 110, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }
    const flight = { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
    try {
      await Promise.all([
        inner.animate([{ transform: 'none' }, { transform: 'translate(2px,-3px)' }], lift).finished,
        sh.animate([{ opacity: 0 }, { opacity: 1 }], lift).finished,
      ])
      /* Measured after the lift: by then the header has its FILE NUMBER line (conversation.js), which moves the title.
         Re-laid at the end rect with start transforms that keep the frame identical. */
      const tr = to.getBoundingClientRect()
      const E = { left: tr.left - 10, top: tr.top, width: Math.max(80, tr.width + 20), height: tr.height }
      from = place(E)
      await Promise.all([
        inner.animate([{ transform: 'translate(2px,-3px)' }, { transform: 'none' }], flight).finished,
        bd.animate([{ transform: from.box }, { transform: 'none' }], flight).finished,
        sh.animate([{ transform: from.box, opacity: 1 }, { transform: 'none', opacity: 0 }], flight).finished,
        a.animate([{ transform: from.a[0], opacity: 1 }, { transform: from.a[1], opacity: 0 }], flight).finished,
        b.animate([{ transform: from.b, opacity: 0 }, { transform: 'none', opacity: 1 }], flight).finished,
      ])
      to.removeAttribute('data-rl-hold')
      g.classList.add('clip')
      const wipe = { duration: 220, easing: SNAP, fill: 'forwards' }
      await Promise.all([
        g.animate([{ transform: 'none' }, { transform: `translateX(${E.width}px)` }], wipe).finished,
        inner.animate([{ transform: 'none' }, { transform: `translateX(${-E.width}px)` }], wipe).finished,
      ])
    } finally {
      to.removeAttribute('data-rl-hold')
      g.remove()
    }
  }

  /* (c) Light ↔ dark. Armed a moment after start so the first theme read does not glitch. */
  let dark = isDark()
  let armed = false
  const arm = setTimeout(() => (armed = true), 1200)
  off.push(() => clearTimeout(arm))
  const themeMo = new MutationObserver(() => {
    if (isDark() === dark) return
    dark = isDark()
    if (armed && !isStill()) glitch()
  })
  themeMo.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  off.push(() => themeMo.disconnect())

  function glitch() {
    document.querySelector('.rl-glitch')?.remove()
    const g = document.createElement('div')
    g.className = 'rl-glitch'
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i')
      const h = 1 + Math.random() * (i % 4 ? 6 : 28)
      s.style.cssText = `top:${Math.random() * 100}%;height:${h}px;--x:${(Math.random() * 70 - 35).toFixed(0)}px;--a:${(0.35 + Math.random() * 0.6).toFixed(2)};--w:${(Math.random() * 0.12).toFixed(2)}s;--d:${(0.22 + Math.random() * 0.18).toFixed(2)}s`
      if (i % 5 === 0) s.className = 'p'
      g.append(s)
    }
    document.body.append(g)
    const frame = $1('shell.frame')
    frame?.classList.remove('rl-jolt')
    void frame?.offsetWidth
    frame?.classList.add('rl-jolt')
    setTimeout(() => {
      g.remove()
      frame?.classList.remove('rl-jolt')
    }, 620)
  }

  /* Navigation belongs to DSH. Animate over the native transition; rapid or modified
     clicks, keyboard activation and assistive input keep their original event. */
  let wiping = false
  const plainClick = e => e.button === 0 && e.detail > 0 && !e.defaultPrevented &&
    !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !isStill()
  listen(document, 'click', (e) => {
    if (!plainClick(e) || wiping) return
    const row = e.target.closest?.(sel('sidebar.panelRow'))
    const code = row && PAGE_CODES[row.getAttribute('aria-label')]
    if (!code || row.matches(sel('sidebar.panelActive'))) return
    const col = $1('shell.centerCol')
    if (col) wipe(col, code)
  }, true)

  async function wipe(col, [code, label]) {
    const r = col.getBoundingClientRect()
    const w = document.createElement('div')
    w.className = 'rl-wipe'
    w.setAttribute('aria-hidden', 'true')
    Object.assign(w.style, { left: r.left+'px', top: r.top+'px', width: r.width+'px', height: r.height+'px' })
    w.innerHTML = '<div class="code"><span></span><small></small></div>'
    const c = w.firstChild
    c.lastChild.textContent = label
    document.body.append(w)
    wiping = true
    try {
      await w.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 140, easing: SNAP, fill: 'forwards' }).finished
      w.style.transformOrigin = '100% 50%'
      c.style.opacity = 1
      await scramble(c.firstChild, code, 150)
      c.style.opacity = 0
      await w.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 160, easing: SNAP, fill: 'forwards' }).finished
    } finally {
      w.remove()
      wiping = false
      page = onPage()
    }
  }

  /* (f) Page exit. A pointer click starts the sweep, other exits use the observer. */
  const onPage = () => $1('plugins.page') || $1('auto.page')
  listen(document, 'click', (e) => {
    if (!plainClick(e) || wiping) return
    const row = e.target.closest?.(sel('workspace.sessionRow'))
    const fresh = row ? null : e.target.closest?.(sel('sidebar.newSession'))
    if (!row && !fresh) return
    const inner = row && e.target.closest('button, [role="button"], input, a')
    if (inner && inner !== row && row.contains(inner)) return
    const col = onPage() && $1('shell.centerCol')
    if (!col) return
    const dest = row ? [row.dataset.rlFno || 'FILE', 'FILE · ' + ($1('workspace.title', row)?.textContent.trim() || '')] : ['NEW', 'NEW FILE · 新会话']
    sweep(col, dest, true)
  }, true)

  let page = null
  const pageMo = new MutationObserver(() => {
    if (!page || page.isConnected) return
    page = onPage()
    if (page || wiping || isStill()) return
    const col = $1('shell.centerCol')
    if (!col) return
    const id = readJSON('dsh.sessions.current')?.sessionId
    sweep(col, $1('hero.root') ? ['NEW', 'NEW FILE · 新会话'] : [id ? fileNo(String(id)) : 'FILE', 'FILE · ' + ($1('conv.crumbCurrent')?.textContent.trim() || '')])
  })
  let watched = null
  let parentMo = null
  let centerShellMo = null
  const watchPages = () => {
    const col = $1('shell.centerCol')
    if (!col && !centerShellMo) {
      centerShellMo = new MutationObserver(() => {
        if (!$1('shell.centerCol')) return
        centerShellMo.disconnect()
        centerShellMo = null
        watchPages()
      })
      centerShellMo.observe(document.body, { childList: true, subtree: true })
    }
    if (col && col !== watched) {
      pageMo.disconnect()
      parentMo?.disconnect()
      centerShellMo?.disconnect()
      centerShellMo = null
      watched = col
      pageMo.observe(col, { subtree: true, childList: true })
      parentMo = new MutationObserver(watchPages)
      if (col.parentElement) parentMo.observe(col.parentElement, { childList: true })
    }
    if (!page?.isConnected) page = onPage()
  }
  watchPages()
  off.push(() => (pageMo.disconnect(), parentMo?.disconnect(), centerShellMo?.disconnect()))

  const shown = async (max) => {
    for (const t0 = performance.now(); performance.now() - t0 < max; await nextFrame()) {
      if (!onPage() && ($1('conv.crumbCurrent')?.textContent || $1('hero.root'))) return
    }
  }
  async function sweep(col, [code, label], entering = false) {
    wiping = true
    const r = col.getBoundingClientRect()
    const box = document.createElement('div')
    box.className = 'rl-sweep'
    box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`
    box.innerHTML = '<div class="pane"><div class="code"><span></span><small></small></div></div>'
    const pane = box.firstChild
    const c = pane.firstChild
    c.lastChild.textContent = label
    box.setAttribute('aria-hidden', 'true')
    if (!entering) pane.style.transform = 'none'
    document.body.append(box)
    try {
      if (entering) await pane.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 180, easing: SNAP, fill: 'forwards' }).finished
      c.style.opacity = 1
      await Promise.all([scramble(c.firstChild, code, 200), shown(500)])
      page = onPage()
      await pane.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], { duration: 220, easing: SNAP, fill: 'forwards' }).finished
    } finally {
      box.remove()
      wiping = false
    }
  }

  /* (g) Sidebar collapse / expand. DSH animates the column width (~350ms) and swaps the layout (pane ↔ rail) in
     one step; the parts of the new layout then deal in one after another (the entrance's motion, quicker). */
  let sbRoot = null
  let sbCollapsed = null
  let sbTimer = 0
  const sbSwap = () => {
    if (!sbRoot) return
    const now = sbRoot.matches(sel('sidebar.collapsed'))
    if (now === sbCollapsed) return
    const first = sbCollapsed === null
    sbCollapsed = now
    if (first || isStill() || booting()) return
    const parts = [$1('sidebar.logoRow', sbRoot), $1('sidebar.newSession', sbRoot), ...$all('sidebar.panelRow', sbRoot), $1('workspace.header', sbRoot), ...$all('workspace.group', sbRoot).slice(0, 10), $1('sidebar.footer', sbRoot)].filter(Boolean)
    parts.forEach((el, i) => el.style.setProperty('--rl-i', i))
    const root = sbRoot
    delete root.dataset.rlSwap
    void root.offsetWidth
    root.dataset.rlSwap = ''
    clearTimeout(sbTimer)
    sbTimer = setTimeout(() => {
      delete root.dataset.rlSwap
      parts.forEach((el) => el.style.removeProperty('--rl-i'))
    }, 900)
  }
  const sbMo = new MutationObserver(sbSwap)
  let sbParentMo = null
  let sbShellMo = null
  function hookSidebar() {
    const r = $1('sidebar.root')
    if (r === sbRoot && (r ? r.isConnected : sbShellMo)) return
    sbMo.disconnect()
    sbParentMo?.disconnect()
    sbShellMo?.disconnect()
    sbShellMo = null
    sbRoot = r
    sbCollapsed = null
    if (!r) {
      sbShellMo = new MutationObserver(() => $1('sidebar.root') && hookSidebar())
      sbShellMo.observe(document.body, { childList: true, subtree: true })
      return
    }
    sbMo.observe(r, { attributes: true, attributeFilter: ['class'] })
    sbParentMo = new MutationObserver(() => (!sbRoot?.isConnected || $1('sidebar.root') !== sbRoot) && hookSidebar())
    if (r.parentElement) sbParentMo.observe(r.parentElement, { childList: true })
    sbSwap()
  }
  hookSidebar()
  off.push(() => (sbMo.disconnect(), sbParentMo?.disconnect(), sbShellMo?.disconnect(), clearTimeout(sbTimer), sbRoot && delete sbRoot.dataset.rlSwap))

  /* (i) Settings close. DSH unmounts the dialog (a portal on body) at once; a clone takes its place and plays the
     case-in backwards: the case tips back and sinks as it fades, the mask fades. Transform and opacity only.
     body is watched without its subtree, so streaming text does not reach this observer. */
  const ghostOut = (overlay) => {
    const ghost = overlay.cloneNode(true)
    ghost.dataset.rlGhost = ''
    ghost.setAttribute('aria-hidden', 'true')
    ghost.inert = true
    ghost.style.pointerEvents = 'none'
    document.body.append(ghost)
    /* The clone's own entrance animations (case-in, rows, cards) would replay: jump them to their end. */
    ghost.getAnimations({ subtree: true }).forEach((a) => a.finish())
    const panel = $1('settings.panel', ghost)
    const mask = $1('settings.mask', ghost)
    const ease = { duration: 300, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
    Promise.all([
      panel?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'perspective(1500px) translateY(26px) rotateX(9deg) rotateY(-12deg) scale(.94)' }], ease).finished,
      mask?.animate([{ opacity: 1 }, { opacity: 0 }], ease).finished,
    ]).finally(() => ghost.remove())
  }
  const setMo = new MutationObserver((recs) => {
    if (isStill()) return
    for (const r of recs)
      for (const n of r.removedNodes) {
        if (n.nodeType !== 1 || n.dataset?.rlGhost !== undefined) continue
        if (n.matches(sel('settings.overlay')) || $1('settings.panel', n)) return ghostOut(n)
      }
  })
  setMo.observe(document.body, { childList: true })
  off.push(() => setMo.disconnect())

  return () => {
    off.forEach((fn) => fn())
    document.querySelectorAll('.rl-fly, .rl-glitch, .rl-wipe, .rl-sweep, [data-rl-ghost]').forEach((el) => el.remove())
    document.querySelectorAll('[data-rl-hold], [data-rl-enter]').forEach((el) => el.removeAttribute('data-rl-hold') || el.removeAttribute('data-rl-enter'))
  }
})
