import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fillTargets, targetsIn } from '../core/semantic.mjs'

const selfCheckCode = readFileSync(new URL('../core/selfcheck.js', import.meta.url), 'utf8') + '\nreturn selfCheck'

function mount({ selectors, contexts = { app: 'shell.frame' }, dom = [], resolution = {}, window = {} }) {
  const present = new Set(dom)
  const queries = []
  const warnings = []
  const state = {
    resolved: { ...(resolution.resolved || {}) },
    pending: [...(resolution.pending || [])],
    stale: [...(resolution.stale || [])],
    ambiguous: [...(resolution.ambiguous || [])],
  }
  const resolver = {
    state: () => ({
      resolved: { ...state.resolved },
      pending: [...state.pending],
      stale: [...state.stale],
      ambiguous: [...state.ambiguous],
    }),
    selector(name) {
      const text = selectors[name].s
      const resolved = new Map(Object.entries(state.resolved))
      const blocked = [...targetsIn([{ where: name, text }]).keys()]
        .filter((ref) => !resolved.has(ref))
        .map((ref) => ({
          ref,
          status: state.stale.includes(ref) ? 'stale' : state.ambiguous.includes(ref) ? 'ambiguous' : 'pending',
        }))
      return { text: fillTargets(text, resolved), blocked }
    },
    subscribe: () => () => {},
  }
  const document = {
    querySelector(selector) {
      queries.push(selector)
      return present.has(selector) ? {} : null
    },
  }
  const console = { warn: (...parts) => warnings.push(parts.join(' ')) }
  const selfCheck = new Function('SELECTORS', 'CONTEXTS', 'resolver', 'document', 'console', 'window', selfCheckCode)(
    selectors,
    contexts,
    resolver,
    document,
    console,
    window,
  )
  let changes = 0
  selfCheck.subscribe(() => changes++)
  return {
    selfCheck,
    warnings,
    queries,
    changes: () => changes,
    add: (selector) => present.add(selector),
    remove: (selector) => present.delete(selector),
    state,
    window,
  }
}

test('a required selector misses on the second live pass, warns once and resets cleanly', () => {
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]', ctx: 'app' },
      'sidebar.root': { s: '[data-sidebar]' },
    },
    dom: ['[data-frame]'],
  })
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, [])
  assert.equal(env.warnings.length, 0)
  assert.equal(env.changes(), 1)
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, ['sidebar.root'])
  assert.deepEqual(env.warnings, ['[rhine-os] selector missing: sidebar.root → [data-sidebar]'])
  assert.equal(env.changes(), 2)
  env.selfCheck.run()
  assert.equal(env.warnings.length, 1)
  assert.equal(env.changes(), 2)

  env.selfCheck.reset()
  assert.equal(env.changes(), 3)
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, [])
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, ['sidebar.root'])
  assert.equal(env.warnings.length, 2)
  assert.equal(env.changes(), 5)
})

test('optional selectors become ok when seen, never warn, and stay ok after leaving the DOM', () => {
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]', ctx: 'app' },
      'sidebar.collapsed': { s: '[data-collapsed]', opt: true },
      'sidebar.panelActive': { s: '[data-active]', opt: true },
    },
    dom: ['[data-frame]', '[data-active]'],
  })
  env.selfCheck.run()
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().unseen, ['sidebar.collapsed'])
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'sidebar.panelActive'])
  assert.equal(env.warnings.length, 0)
  env.add('[data-collapsed]')
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'sidebar.collapsed', 'sidebar.panelActive'])
  env.remove('[data-collapsed]')
  env.remove('[data-active]')
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'sidebar.collapsed', 'sidebar.panelActive'])
  env.selfCheck.reset()
  assert.deepEqual(env.selfCheck.summary().unseen, ['sidebar.collapsed', 'sidebar.panelActive'])
})

test('an absent context idles the probe and its entries until the probe appears', () => {
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]', ctx: 'app' },
      'modal.root': { s: '[data-modal]', ctx: 'modal' },
      'modal.dialog': { s: '[data-dialog]', ctx: 'modal' },
    },
    contexts: { app: 'shell.frame', modal: 'modal.root' },
    dom: ['[data-frame]'],
  })
  env.selfCheck.run()
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame'])
  assert.deepEqual(env.selfCheck.summary().idle, ['modal.root', 'modal.dialog'])
  assert.equal(env.warnings.length, 0)
  env.add('[data-modal]')
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'modal.root'])
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, ['modal.dialog'])
  assert.deepEqual(env.warnings, ['[rhine-os] selector missing: modal.dialog → [data-dialog]'])
})

test('context probes are recognized from CONTEXTS without an implicit ctx field', () => {
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]' },
      'modal.root': { s: '[data-modal]' },
      'modal.dialog': { s: '[data-dialog]', ctx: 'modal' },
    },
    contexts: { app: 'shell.frame', modal: 'modal.root' },
    dom: ['[data-frame]'],
  })
  env.selfCheck.run()
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame'])
  assert.deepEqual(env.selfCheck.summary().idle, ['modal.root', 'modal.dialog'])
  assert.equal(env.warnings.length, 0)
})

test('a blocked context probe leaves legacy selector groups and warnings unchanged', () => {
  const target = 'ui-layout/AppFrame.frame'
  const env = mount({
    selectors: {
      'shell.frame': { s: '[class~="rl:ui-layout/AppFrame.frame"]', ctx: 'app' },
      'sidebar.root': { s: '[data-sidebar]' },
    },
    dom: ['[data-sidebar]'],
    resolution: { stale: [target] },
  })
  env.selfCheck.run()
  env.selfCheck.run()
  const summary = env.selfCheck.summary()
  assert.deepEqual(summary.ok, [])
  assert.deepEqual(summary.miss, [])
  assert.deepEqual(summary.idle, ['shell.frame', 'sidebar.root'])
  assert.deepEqual(summary.stale, [target])
  assert.equal(env.warnings.length, 0)
  assert.equal(env.queries.some((selector) => selector.includes('rl:')), false)
})

test('a blocked required entry still projects to a second-pass miss while leaving the target report intact', () => {
  const target = 'ui-layout/AppFrame.sidebarCol'
  const selector = '[class~="rl:ui-layout/AppFrame.sidebarCol"]'
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]', ctx: 'app' },
      'sidebar.root': { s: selector },
    },
    dom: ['[data-frame]'],
    resolution: { stale: [target] },
  })
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, [])
  assert.equal(env.warnings.length, 0)
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().miss, ['sidebar.root'])
  assert.deepEqual(env.selfCheck.summary().stale, [target])
  assert.deepEqual(env.warnings, ['[rhine-os] selector missing: sidebar.root → ' + selector])
  assert.equal(env.queries.some((query) => query.includes('rl:')), false)
})

test('a blocked optional entry remains unseen without a warning', () => {
  const target = 'ui-layout/AppFrame.panelActive'
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]', ctx: 'app' },
      'sidebar.panelActive': { s: '[class~="rl:ui-layout/AppFrame.panelActive"]', opt: true },
    },
    dom: ['[data-frame]'],
    resolution: { stale: [target] },
  })
  env.selfCheck.run()
  env.selfCheck.run()
  assert.deepEqual(env.selfCheck.summary().unseen, ['sidebar.panelActive'])
  assert.deepEqual(env.selfCheck.summary().stale, [target])
  assert.equal(env.warnings.length, 0)
})

test('summary keeps the legacy target fields and folds ambiguous into stale', () => {
  const env = mount({
    selectors: { 'shell.frame': { s: '[data-frame]', ctx: 'app' } },
    dom: ['[data-frame]'],
    resolution: {
      resolved: { 'ui-primitives/Foo.root': 'abc123_root' },
      pending: ['ui-primitives/Pending.root'],
      stale: ['ui-primitives/Stale.root'],
      ambiguous: ['ui-primitives/Foo.root', 'ui-primitives/Bar.root'],
    },
  })
  const summary = env.selfCheck.summary()
  assert.deepEqual(summary.stale, ['ui-primitives/Stale.root', 'ui-primitives/Foo.root', 'ui-primitives/Bar.root'])
  assert.deepEqual(summary.ambiguous, ['ui-primitives/Foo.root', 'ui-primitives/Bar.root'])
  assert.deepEqual(summary.pending, ['ui-primitives/Pending.root'])
  assert.equal(summary.resolved, 1)
})
test('start does no background work; watch scans in idle slices until done and re-arms on reset', () => {
  const idle = new Map()
  let next = 0
  const window = {
    requestIdleCallback(fn) {
      idle.set(++next, fn)
      return next
    },
    cancelIdleCallback(id) {
      idle.delete(id)
    },
    __rhineSelfCheck: undefined,
  }
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]' },
      'sidebar.root': { s: '[data-sidebar]' },
      'sidebar.collapsed': { s: '[data-collapsed]', opt: true },
    },
    dom: ['[data-frame]', '[data-sidebar]'],
    window,
  })
  const stopStart = env.selfCheck.start()
  assert.equal(idle.size, 0)
  assert.equal(env.queries.length, 0)
  assert.equal(typeof window.__rhineSelfCheck, 'function')
  const stopWatch = env.selfCheck.watch()
  assert.equal(idle.size, 1)
  const tick = () => {
    const [id, fn] = idle.entries().next().value
    idle.delete(id)
    fn({ timeRemaining: () => 20, didTimeout: false })
  }
  tick()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'sidebar.root'])
  assert.deepEqual(env.selfCheck.summary().unseen, ['sidebar.collapsed'])
  assert.equal(idle.size, 0)
  env.selfCheck.reset()
  assert.equal(idle.size, 1)
  tick()
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'sidebar.root'])
  assert.equal(idle.size, 0)
  stopWatch()
  stopStart()
  assert.equal(window.__rhineSelfCheck, undefined)
})

test('a time-boxed idle slice yields and resumes on the next callback', () => {
  const idle = new Map()
  let next = 0
  const window = {
    requestIdleCallback(fn) {
      idle.set(++next, fn)
      return next
    },
    cancelIdleCallback(id) {
      idle.delete(id)
    },
  }
  const env = mount({
    selectors: {
      'shell.frame': { s: '[data-frame]' },
      'sidebar.root': { s: '[data-sidebar]' },
    },
    dom: ['[data-frame]', '[data-sidebar]'],
    window,
  })
  const stop = env.selfCheck.watch()
  const tick = (remaining) => {
    const [id, fn] = idle.entries().next().value
    idle.delete(id)
    fn({ timeRemaining: () => remaining, didTimeout: false })
  }
  tick(0)
  assert.equal(idle.size, 1)
  assert.equal(env.queries.length, 0)
  tick(20)
  assert.equal(idle.size, 0)
  assert.deepEqual(env.selfCheck.summary().ok, ['shell.frame', 'sidebar.root'])
  stop()
})

test('stopping one watcher does not detach reset re-arming from another', () => {
  const idle = new Map()
  let next = 0
  const window = {
    requestIdleCallback(fn) {
      idle.set(++next, fn)
      return next
    },
    cancelIdleCallback(id) {
      idle.delete(id)
    },
  }
  const env = mount({
    selectors: { 'shell.frame': { s: '[data-frame]' } },
    dom: ['[data-frame]'],
    window,
  })
  const stopA = env.selfCheck.watch()
  const stopB = env.selfCheck.watch()
  while (idle.size) {
    const [id, fn] = idle.entries().next().value
    idle.delete(id)
    fn({ timeRemaining: () => 20, didTimeout: false })
  }
  stopA()
  env.selfCheck.reset()
  assert.equal(idle.size, 1)
  stopB()
})
