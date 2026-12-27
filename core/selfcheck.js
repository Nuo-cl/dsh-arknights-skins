const selfCheck = (() => {
  const status = {} // name -> 'ok' | 'miss' | 'unseen' | 'idle'
  const suspect = new Set() // missing once; reported only if still missing on the next pass (views mount in steps)
  const listeners = new Set()
  const names = Object.keys(SELECTORS)
  const probes = new Map(Object.entries(CONTEXTS).map(([ctx, probe]) => [probe, ctx]))
  for (const name of names) status[name] = SELECTORS[name].opt ? 'unseen' : 'idle'

  function contextState(live, ctx) {
    if (ctx in live) return live[ctx]
    const probe = CONTEXTS[ctx]
    if (!probe) return (live[ctx] = 'absent')
    const view = resolver.selector(probe)
    if (view.blocked.length) return (live[ctx] = 'blocked')
    return (live[ctx] = document.querySelector(view.text) !== null ? 'present' : 'absent')
  }

  /* One entry; returns true when its status changed. */
  function check(name, live) {
    if (status[name] === 'ok') return false
    const e = SELECTORS[name]
    const view = resolver.selector(name)
    if (probes.has(name)) {
      if (view.blocked.length) {
        suspect.delete(name)
        return false
      }
      if (contextState(live, probes.get(name)) !== 'present') {
        suspect.delete(name)
        return false
      }
      return record(name, e, true, view.text)
    }
    const ownBlocked = view.blocked.length > 0
    const context = contextState(live, e.ctx || 'app')
    if (ownBlocked) {
      if (context !== 'present') {
        suspect.delete(name)
        return false
      }
      return record(name, e, false, view.text)
    }
    if (context !== 'present') {
      suspect.delete(name)
      return false
    }
    return record(name, e, document.querySelector(view.text) !== null, view.text)
  }

  function record(name, e, hit, text) {
    if (hit) suspect.delete(name)
    else if (!e.opt && !suspect.has(name)) {
      suspect.add(name)
      return false
    }
    const next = hit ? 'ok' : e.opt ? 'unseen' : 'miss'
    if (next === status[name]) return false
    if (next === 'miss') console.warn(`[rhine-os] selector missing: ${name} → ${text}`)
    status[name] = next
    return true
  }

  /* Full pass, synchronous (settings page, console). */
  function run() {
    const live = {}
    let changed = false
    for (const name of names) changed = check(name, live) || changed
    if (changed) listeners.forEach((fn) => fn())
  }

  /* Background pass: resumes where the last idle slice stopped. */
  let cursor = 0
  let live = null
  function slice(deadline) {
    if (cursor === 0) live = {}
    let changed = false
    /* A timed-out callback (page never idle, e.g. while streaming) still advances a few entries. */
    const until = performance.now() + 6
    for (let n = 0; cursor < names.length && performance.now() < until && (deadline.timeRemaining() > 2 || (deadline.didTimeout && n < 4)); n++) changed = check(names[cursor++], live) || changed
    const complete = cursor >= names.length
    if (complete) cursor = 0
    if (changed) listeners.forEach((fn) => fn())
    return complete
  }

  function summary() {
    const out = { ok: [], miss: [], unseen: [], idle: [] }
    for (const [name, st] of Object.entries(status)) out[st].push(name)
    /* Semantic class targets (core/resolve.js) the running DSH build could not resolve. */
    const live = resolver.state()
    out.stale = [...live.stale, ...live.ambiguous]
    out.pending = live.pending
    out.ambiguous = live.ambiguous
    out.resolved = Object.keys(live.resolved).length
    return out
  }

  function reset() {
    suspect.clear()
    cursor = 0
    for (const name of names) status[name] = SELECTORS[name].opt ? 'unseen' : 'idle'
    for (const resume of wakes) resume()
    listeners.forEach(fn => fn())
  }

  const wakes = new Set()
  function watch() {
    let stopped = false
    let done = false
    let idle = 0
    const arm = () => {
      if (stopped || done || idle) return
      idle = window.requestIdleCallback((deadline) => {
        idle = 0
        if (stopped) return
        done = slice(deadline)
        arm()
      }, { timeout: 10000 })
    }
    const resume = () => {
      done = false
      arm()
    }
    wakes.add(resume)
    arm()
    return () => {
      stopped = true
      wakes.delete(resume)
      if (idle) window.cancelIdleCallback(idle)
      idle = 0
    }
  }

  function start() {
    reset()
    const offResolved = resolver.subscribe(reset)
    window.__rhineSelfCheck = (fresh = false) => {
      if (fresh) { reset(); run() }
      run()
      return summary()
    }
    return () => {
      offResolved()
      delete window.__rhineSelfCheck
    }
  }

  return {
    start,
    watch,
    reset,
    run,
    summary,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
})()
