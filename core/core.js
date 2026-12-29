/* Core: React handles, identity, persisted state, DOM helpers. Every other part builds on these. */
// The renderer owns this document. Use its animation clock, dimensions and
// event targets even if our module was instantiated in a different realm.
const window = document.defaultView
const { performance, ResizeObserver, MutationObserver } = window
const requestAnimationFrame = window.requestAnimationFrame.bind(window)
const cancelAnimationFrame = window.cancelAnimationFrame.bind(window)
const getComputedStyle = window.getComputedStyle.bind(window)
const React = require('react')
const h = React.createElement
const { useState, useEffect, useRef } = React

const NS = 'arknights-skins'
const STATE_KEY = 'dsh.arknights-skins.state.v1'

/* ── Skins in this bundle ────────────────────────────────────────────────
   SKINS comes from skins/<id>/skin.json (scripts/build.mjs). Each skin's scripts run in their own closure with
   CURRENT_SKIN set, so feature(), slot() and defineSkin() record whose they are, and two skins may use the same
   names. SKIN_ID is the skin the settings page turns on (the first one, while the bundle has one). */
const SKIN_DEFS = Object.fromEntries(SKINS.map((s) => [s.id, { ...s, tokens: {} }]))
const SKIN_ID = SKINS[0].id
let CURRENT_SKIN = null
const defineSkin = (patch) => Object.assign(SKIN_DEFS[CURRENT_SKIN], patch)

/* ── Persisted state ─────────────────────────────────────────────────────
   { active: 'rhine-lab' | null, decor, boot: 'on' | 'off', lap: idle ms per ∞ lap, still, keepRail, finder }.
   The host half's boot script reads the same key, so keep the shape flat. */
function readJSON(key) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}
function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private mode or quota: settings stay session-only */
  }
}

const LAPS = [16000, 12000, 8000]
const DEFAULT_STATE = { active: SKIN_ID, decor: true, boot: 'on', lap: 12000, still: false, keepRail: true, finder: false }
function readState() {
  const raw = readJSON(STATE_KEY)
  const s = { ...DEFAULT_STATE }
  if (raw && typeof raw === 'object') {
    s.active = raw.active === null ? null : raw.active in SKIN_DEFS ? raw.active : DEFAULT_STATE.active
    s.decor = raw.decor !== false
    /* Older versions stored 'always' / 'first': both mean on. */
    s.boot = raw.boot === 'off' ? 'off' : 'on'
    s.lap = LAPS.includes(raw.lap) ? raw.lap : DEFAULT_STATE.lap
    s.still = raw.still === true
    s.keepRail = raw.keepRail !== false
    s.finder = raw.finder === true
  }
  return s
}

const store = (() => {
  let state = readState()
  const listeners = new Set()
  return {
    get: () => state,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    set(patch) {
      state = { ...state, ...patch }
      writeJSON(STATE_KEY, state)
      listeners.forEach((fn) => fn())
      return state
    },
  }
})()
const isActive = () => store.get().active in SKIN_DEFS
/* The skin that is on (null when off). */
const activeSkin = () => (isActive() ? store.get().active : null)

function useStore() {
  const [snap, setSnap] = useState(store.get())
  useEffect(() => store.subscribe(() => setSnap(store.get())), [])
  return snap
}

/* ── DOM helpers over the selector table ─────────────────────────────── */
const sel = (name) => resolver.selector(name).text
const $1 = (name, root = document) => root.querySelector(resolver.selector(name).text)
const $all = (name, root = document) => Array.from(root.querySelectorAll(resolver.selector(name).text))
const isDark = () => document.body.hasAttribute('data-ds-dark-theme')
/* Reduced motion: the system preference, or the skin's own switch. */
const isStill = () => store.get().still || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* The host half's boot overlay (boot/boot.js) holds html.rl-booting until it leaves; page motion that
   would otherwise play unseen underneath (home typing, entrance) waits for this. */
const booting = () => document.documentElement.classList.contains('rl-booting')
const booted = () =>
  booting()
    ? new Promise((resolve) => window.addEventListener('rhine:boot-exit', () => resolve(), { once: true }))
    : Promise.resolve()

/* Ambient canvases (the background ∞ loop, the home 3D mark) animate forever, so they draw off the main
   thread: the renderer runs in a Worker on an OffscreenCanvas, where page work cannot delay its frames
   and its frames cost the page nothing. Where a Worker is unavailable it runs in-page on the canvas itself.
   A renderer is a self-contained function, serialised with toString (it must not close over bundle
   scope), that talks through `self`: self.onmessage gets { type: 'init', canvas, ...init } and later
   messages, self.requestAnimationFrame schedules frames, self.postMessage({ type: 'ready' }) confirms.
   Every renderer also gets { type: 'rate', fps }: up to 60 while the window is focused, 20 while it is
   visible but unfocused, 0 while hidden or under the boot overlay. */
const ambient = (() => {
  const ports = new Set()
  const fps = () => (document.visibilityState !== 'visible' || booting() ? 0 : document.hasFocus() ? 60 : 20)
  let current = -1
  const push = () => {
    const f = fps()
    if (f === current) return
    current = f
    for (const port of ports) port.post({ type: 'rate', fps: f })
  }
  window.addEventListener('focus', push)
  window.addEventListener('blur', push)
  window.addEventListener('rhine:boot-exit', push)
  document.addEventListener('visibilitychange', push)
  /* Diagnostics: which canvases run where ('worker' | 'page'). */
  const inspect = () => [...ports].map((p) => `${p.cls}: ${p.mode}`)
  window.__rhineAmbient = inspect
  return {
    dispose() {
      window.removeEventListener('focus', push)
      window.removeEventListener('blur', push)
      window.removeEventListener('rhine:boot-exit', push)
      document.removeEventListener('visibilitychange', push)
      if (window.__rhineAmbient === inspect) delete window.__rhineAmbient
      for (const port of ports) port.stop()
    },
    add(port) {
      ports.add(port)
      port.post({ type: 'rate', fps: (current = fps()) })
    },
    delete: (port) => ports.delete(port),
  }
})()

/* Mount a canvas (class `cls`, first child of `parent`) driven by `renderer`. Returns { post, stop }. */
function canvasWorker(parent, cls, renderer, init) {
  let canvas = null
  let port = null
  const fresh = () => {
    canvas?.remove()
    canvas = document.createElement('canvas')
    canvas.className = cls
    canvas.setAttribute('aria-hidden', 'true')
    parent.prepend(canvas)
    return canvas
  }
  const inPage = () => {
    const shim = { onmessage: null, postMessage() {}, requestAnimationFrame, cancelAnimationFrame }
    renderer(shim)
    const cv = fresh()
    let dead = false
    const send = (m) => !dead && shim.onmessage?.({ data: m })
    send({ ...init, type: 'init', canvas: cv })
    mode = 'page'
    /* On the main thread the frames do cost the page: at most 30 a second. */
    const post = (m) => send(m.type === 'rate' ? { ...m, fps: Math.min(30, m.fps) } : m)
    return { post, stop: () => (send({ type: 'stop' }), (dead = true)) }
  }
  const queue = []
  let ready = false
  let mode = 'starting'
  let stopped = false
  let url
  let worker
  try {
    if (typeof window.OffscreenCanvas === 'undefined') throw new Error('no OffscreenCanvas')
    url = URL.createObjectURL(new Blob([`(${renderer})(self)`], { type: 'text/javascript' }))
    worker = new window.Worker(url)
    const off = fresh().transferControlToOffscreen()
    worker.postMessage({ ...init, type: 'init', canvas: off }, [off])
    /* Until the worker confirms, messages are kept; a worker that fails to start (a CSP, say) hands over to
       the in-page renderer on a new canvas and replays them. */
    worker.onmessage = (e) => {
      if (stopped || e.data?.type !== 'ready' || ready) return
      ready = true
      queue.length = 0
      mode = 'worker'
      URL.revokeObjectURL(url)
    }
    worker.onerror = (e) => {
      e.preventDefault?.()
      if (stopped) return
      if (ready) return console.error('[rhine-os] ambient worker failed', e.message)
      worker.terminate()
      URL.revokeObjectURL(url)
      port = inPage()
      queue.splice(0).forEach((m) => port.post(m))
    }
    port = {
      post: (m) => {
        if (!ready) queue.push(m)
        worker.postMessage(m)
      },
      stop: () => worker.terminate(),
    }
  } catch {
    worker?.terminate()
    if (url) URL.revokeObjectURL(url)
    port = inPage()
  }
  const handle = {
    cls,
    get mode() {
      return mode
    },
    post: (m) => { if (!stopped) port.post(m) },
    stop() {
      if (stopped) return
      stopped = true
      if (url && !ready) URL.revokeObjectURL(url)
      ambient.delete(handle)
      port.stop()
      canvas?.remove()
    },
    /* Hand the canvas over (it keeps showing what the renderer draws, wherever it is put); stop() then only
       ends the renderer. Used by the home → session hand-off (home.js). */
    release() {
      const c = canvas
      canvas = null
      return c
    },
  }
  ambient.add(handle)
  return handle
}

/* Stable decoration number from a session id (FNV-1a, 3 digits): X-014. Collisions are cosmetic. */
function fileNo(id) {
  let x = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    x ^= id.charCodeAt(i)
    x = Math.imul(x, 0x01000193) >>> 0
  }
  return 'X-' + String(x % 1000).padStart(3, '0')
}

/* Install a <style> tag; returns its disposer. Later tags win at equal specificity. */
function installStyle(id, text) {
  document.getElementById(id)?.remove()
  const tag = document.createElement('style')
  tag.id = id
  tag.dataset.plugin = PKG
  tag.textContent = text
  document.head.appendChild(tag)
  return () => tag.remove()
}

/* Gated CSS: blocks written `@media rl-gate-<name> { … }` (an unknown media type, so inert if left in place)
   are cut out of the sheet and returned by name; apply.js gives each its own sheet, switched on only while its
   condition holds. A rule in a sheet whose media does not match is not in the engine's rule set at all. */
function splitGates(text) {
  const gates = {}
  let main = ''
  let from = 0
  const re = /@media rl-gate-([\w-]+)\s*\{/g
  let m
  while ((m = re.exec(text))) {
    let depth = 1
    let i = re.lastIndex
    for (let q = ''; i < text.length && depth; i++) {
      const ch = text[i]
      if (q) {
        if (ch === '\\') i++
        else if (ch === q) q = ''
      } else if (ch === '"' || ch === "'") q = ch
      else if (ch === '{') depth++
      else if (ch === '}') depth--
    }
    gates[m[1]] = (gates[m[1]] || '') + text.slice(re.lastIndex, i - 1)
    main += text.slice(from, m.index)
    from = re.lastIndex = i
  }
  return { main: main + text.slice(from), gates }
}

/* Features: page scripts that run only while the skin is active. Each start() returns a disposer. */
const FEATURES = []
const feature = (id, start) => FEATURES.push({ id, start, skin: CURRENT_SKIN })

/* Slot occupants: [slot name, registration options, component]; mounted while skin + decoration are on. */
const SLOTS = []
const slot = (name, options, Component) => SLOTS.push([name, { name, ...options }, Component, CURRENT_SKIN])
