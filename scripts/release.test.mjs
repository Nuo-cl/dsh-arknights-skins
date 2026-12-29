import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { Script } from 'node:vm'
import { apply } from '../index.js'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const manifest = JSON.parse(read('package.json'))

test('plugin selection, enablement and reported errors have independent treatments', () => {
  const css = read('skins/rhine-lab/css/13-plugin-status.css')
  assert.match(css, /@@plugins\.workspace [^{]*\[data-enabled="true"\][^{]*::after\s*\{\s*content: 'ON'/)
  assert.match(css, /data-plugin-status="problem".*data-plugin-status="not-running"[^{]*::after\s*\{\s*content: '!'/)
  assert.match(css, /data-state="failed".*data-plugin-runtime-error.*data-tone="danger".*data-package-error.*\{\s*--rl-package-signal: var\(--rl-orange\)/)
  assert.match(css, /data-plugin-runtime-error\]\s*\{[^}]*overflow-wrap: anywhere/)
  assert.match(css, /\$D \[data-plugin-panel\] \[data-plugin-detail\]\s*\{[^}]*--rl-on-bed:/)
})

test('plugin controls stay scoped to native package and component switches', () => {
  const css = read('skins/rhine-lab/css/13-plugin-status.css')
  const switches = css.split('\n').filter(line => line.startsWith('$S') && /@@switch|\[role="switch"\]/.test(line))
  assert.ok(switches.length >= 10)
  for (const line of switches) {
    assert.ok(line.startsWith('$S @@plugins.info'), line)
    assert.match(line, /data-plugin-row|_actions/, line)
  }
  assert.match(css, /aria-busy="true".*::after\s*\{\s*content: var\(--rl-master-busy\)/)
  assert.match(css, /button\[role="switch"\].*:disabled\s*\{[^}]*cursor: not-allowed/)
  assert.match(css, /@@switch:enabled\[aria-checked="true"\] @@switch.thumb \{ background: var\(--rl-orange\)/)
})

test('dark switches outline the enabled lime thumb without resizing it or changing plugin rows', () => {
  const controls = read('skins/rhine-lab/css/01-controls.css')
  const browser = read('skins/rhine-lab/css/11-browser.css')
  for (const [css, selector] of [
    [controls, '$D @@switch:enabled[aria-checked="true"]:not([data-plugin-row] *) @@switch.thumb'],
    [controls, '$D .rlk-switch:enabled[aria-checked="true"] i'],
    [browser, '$D .dsh-bb-settings .dsh-bb-switch:enabled:checked::after'],
  ]) {
    const rule = css.split(selector)[1]?.split('}')[0].split('{')[1]
    assert.equal(rule?.trim(), 'box-shadow: 0 0 0 1px #000;', selector)
  }
})

test('upgrading keeps the Windows rail by default and remembers a deliberate opt-out', () => {
  const core = read('core/core.js')
  const start = core.indexOf('function readJSON(')
  const end = core.indexOf('const isActive =')
  const load = value => {
    let saved = value
    const localStorage = {
      getItem: () => saved,
      setItem: (key, next) => { saved = next },
    }
    const store = new Script(core.slice(start, end) + '\nstore').runInNewContext({
      window: { localStorage }, SKIN_ID: 'rhine-lab', STATE_KEY: 'v1', SKIN_DEFS: { 'rhine-lab': {} },
    })
    return { store, saved: () => saved }
  }
  for (const value of [null, 'bad data', '{}', '{"keepRail":null}']) assert.equal(load(value).store.get().keepRail, true)
  const legacy = { active: 'rhine-lab', boot: 'off', lap: 8000, decor: false, still: true }
  const instance = load(JSON.stringify(legacy))
  assert.deepEqual({ ...instance.store.get() }, { ...legacy, keepRail: true, finder: false })
  instance.store.set({ keepRail: false, finder: true })
  assert.deepEqual({ ...load(instance.saved()).store.get() }, { ...legacy, keepRail: false, finder: true })
  assert.equal(load('{"finder":"false"}').store.get().finder, false)
})

test('only the Windows rail overrides the caption menu offset on the menu host', () => {
  const css = read('skins/rhine-lab/css/02-sidebar.css')
  const offsets = css.match(/[^{}]*\{[^{}]*--dsh-windows-menu-start:[^{}]*\}/g) || []
  assert.equal(offsets.length, 1)
  assert.match(offsets[0], /html\[data-windows-titlebar\] \$S\[data-rl-keep-rail\] \[data-windows-menu\]\s*\{\s*--dsh-windows-menu-start:\s*48px;\s*\}/)
  assert.doesNotMatch(css, /--dsh-windows-menu-start:\s*84px/)
})

test('Windows rail leaves host grid and drawer geometry alone and clears its marker on disposal', () => {
  const css = read('skins/rhine-lab/css/02-sidebar.css')
  const rail = css.slice(css.indexOf('/* On Windows the host keeps'))
  assert.match(rail, /html\[data-windows-titlebar\] \$S\[data-rl-keep-rail\] @@shell\.frame\[data-sidebar-collapsed\]:not\(\[data-sidebar-drawer\]\)/)
  assert.match(rail, /@@shell\.centerCol\s*\{\s*margin-inline-start: var\(--rl-rail-width, 0px\)/)
  assert.doesNotMatch(rail, /grid-template-columns:|pointer-events:\s*none/)
  assert.match(css, /@@sidebar\.collapsed @@sidebar\.newSession\s*\{[^}]*box-shadow:\s*none/)
  assert.match(read('core/apply.js'), /removeAttribute\('data-rl-keep-rail'\)/)
  assert.match(read('core/settings-page.js'), /hasAttribute\('data-windows-titlebar'\) &&\s*h\(Row, .*t\('keepRail'\)/)
})

test('glass dialogs leave viewport positioning to inline DSH tooltips', () => {
  for (const [file, name] of [['06-settings.css', 'settings.panel'], ['01-controls.css', 'modal.dialog']]) {
    const css = read('skins/rhine-lab/css/' + file)
    const rules = selector => css.split(selector + ' {')[1]?.split('}')[0]
    const shell = rules('$S @@' + name)
    assert.ok(shell, name)
    assert.doesNotMatch(shell, /backdrop-filter:|\b(?:transform|filter|will-change):|animation:[^;]*\b(?:both|forwards)\b/)
    const glass = rules('$S @@' + name + '::before')
    assert.match(glass, /backdrop-filter:\s*var\(--rl-glass-blur\)/)
    assert.match(glass, /pointer-events:\s*none/)
  }
})

test('worktree controls have their own flow space when the composer is split', () => {
  const css = read('skins/rhine-lab/css/05-home.css')
  assert.match(css, /@@hero\.workspaceRow:has\(\[data-forge-worktree\]\)\s*\{[^}]*flex-wrap:\s*wrap/)
  assert.match(css, /heroOptions"\]:has\(\[data-forge-worktree\]\)\s*\{[^}]*position:\s*static/)
  assert.match(css, /@container rl-home[^{}]*\{[^}]*data-forge-worktree[^}]*flex-basis:\s*100%/)
})

test('worktree tooltip keeps viewport positioning after the home controls enter', () => {
  const css = read('skins/rhine-lab/css/05-home.css')
  const row = css.split('$S @@hero.workspaceRow {')[1].split('}')[0]
  assert.doesNotMatch(row, /animation:[^;]*\b(?:both|forwards)\b|(?:transform|filter|will-change):/)
  assert.match(css, /\[data-forge-worktree\].*label:has\(input:focus-visible\)/)
  assert.match(css, /forced-colors: active[^}]+appearance: auto/)
})

test('worktree request swaps the readout for a single menu with a keyboard-accessible cancel action', () => {
  const css = read('skins/rhine-lab/css/05-home.css')
  assert.match(css, /\[data-forge-current-branch\]:has\(~ label > input\[type="checkbox"\]\)\s*\{\s*display:\s*none/)
  assert.doesNotMatch(css, /\[data-forge-base-branch\]\s*\{[^}]*display:\s*none/)
  const cancel = css.split('> label:has(input:checked) {')[1].split('}')[0]
  assert.match(cancel, /flex:\s*0 0 28px/)
  assert.doesNotMatch(cancel, /display:\s*none|pointer-events:\s*none|visibility:\s*hidden/)
})

test('worktree text fades only on overflow and leaves the menu and cancel icons outside the mask', () => {
  const css = read('skins/rhine-lab/css/05-home.css')
  assert.match(css, /\[data-forge-worktree\]\s*\{[^}]*width:\s*fit-content;[^}]*max-width:\s*100%/)
  assert.match(css, /\[data-forge-base-branch\] > span\s*\{[^}]*text-overflow:\s*ellipsis/)
  assert.match(css, /@supports \(animation-timeline: scroll\(self inline\)\) \{\s*\$S \[data-forge-base-branch\] > span\s*\{[^}]*animation-timeline:\s*scroll\(self inline\)/)
  assert.match(css, /@keyframes rl-ref-edge\s*\{\s*from, to\s*\{[^}]*mask-image:\s*linear-gradient/)
})

test('both preset names keep their section identity in Chinese and English', () => {
  const src = read('skins/rhine-lab/features/settings.js')
  const section = new Script(src.slice(src.indexOf('const SECTION_META'), src.indexOf('const MINI_INF')) + '\nSECTION_META').runInNewContext()
  for (const [zh, en, code] of [['Agent 预设', 'Agent presets', 'AGNT'], ['会话模式', 'Session modes', 'MODE']]) {
    assert.equal(section[zh].slice(0, 2).join(''), code)
    assert.deepEqual(section[zh], section[en])
  }
})

test('turn errors fit legacy codes without overriding the native diagnostic disclosure', () => {
  const css = read('skins/rhine-lab/css/03-conversation.css')
  assert.doesNotMatch(css, /MessageItem\.turnErrorCode/)
  assert.match(css, /@@chat\.turnError:has\(> code\)\s*\{[^}]*fit-content\(36%\)/)
  assert.match(css, /@@chat\.turnError > code\s*\{[^}]*grid-column: 2/)
  assert.match(css, /button\[aria-expanded\]\[aria-controls\] \+ div\[id\]:not\(\[hidden\]\)\s*\{[^}]*overflow-wrap: anywhere/)
})

test('the injected document uses a fixed operator and a valid boot script', () => {
  const entries = []
  apply({ on(event, cb) { assert.equal(event, 'webserver/index-inject'); cb(entries) } })
  assert.deepEqual(entries.map(x => x.kind), ['style', 'script'])
  assert.equal(entries[1].placement, 'body')
  const bootCss = JSON.parse(entries[1].text.match(/\}\)\((\{.*\})\)\s*$/s)?.[1] || '{}').css || ''
  for (const line of ['l2', 'l3']) {
    const row = bootCss.split('.b .lockup .' + line + ' {')[1]?.split('}')[0]
    assert.match(row, /justify-content:\s*space-between/)
  }
  assert.match(entries[1].text, /var operator = 'OPERATOR'/)
  assert.doesNotMatch(read('index.js'), /node:os|userInfo|process\.env/)
  new Script(entries[1].text)
})
test('the packaged client matches the version and preserves native theme and navigation', () => {
  const client = read('client.js')
  new Script(client)
  assert.ok(client.includes('const VERSION = ' + JSON.stringify(manifest.version)))
  assert.doesNotMatch(client, /theme\.setTheme\s*\(/)
  assert.doesNotMatch(read('skins/rhine-lab/features/motion.js'), /stopImmediatePropagation|\.click\(\)/)
})

test('a delayed session pin tooltip hides without a visible anchor and recovers on portal reuse', () => {
  const callbacks = new Map()
  class Observer {
    constructor(fn) { this.fn = fn }
    observe(node) { this.node = node; callbacks.set(node, this.fn) }
    disconnect() { callbacks.delete(this.node) }
  }
  const tips = []
  const body = { querySelectorAll: () => tips.filter(tip => tip.parentElement === body && tip.matches()) }
  const label = { 'actions.pin': 'Pin', 'actions.unpin': 'Unpin', 'menu.pinSession': 'Pin session', 'menu.unpinSession': 'Unpin session' }
  let visible = false
  const button = { getAttribute: () => 'Pin session', getClientRects: () => visible ? [{}] : [] }
  const document = { body, querySelectorAll: () => [button] }
  const fixture = textContent => ({
    textContent, parentElement: body, matches() { return !this.pinned },
    toggleAttribute(key, hidden) { this[key] = hidden }, removeAttribute(key) { delete this[key] },
  })
  const pin = fixture('Pin')
  const other = fixture('Preview')
  const pinned = Object.assign(fixture('Pin'), { pinned: true })
  tips.push(pin, other, pinned)
  const source = read('skins/rhine-lab/features/sidebar.js')
  const watch = new Script(source + '\nwatchPinTips').runInNewContext({
    slot() {}, feature() {}, document, sel: key => key, MutationObserver: Observer, ResizeObserver: Observer,
  })
  const tracker = watch(key => label[key])
  const mark = 'data-rl-orphan-pin'
  tracker.sync()
  assert.equal(pin[mark], true)
  assert.equal(other[mark], undefined)
  assert.equal(pinned[mark], undefined)
  visible = true
  callbacks.get(pin)()
  assert.equal(pin[mark], false)
  visible = false
  callbacks.get(button)()
  assert.equal(pin[mark], true)
  pin.parentElement = null
  tracker.sync()
  assert.equal(pin[mark], undefined)
  assert.equal(callbacks.size, 0)
  const unpin = fixture('Unpin')
  tips.push(unpin)
  tracker.sync()
  assert.equal(unpin[mark], true)
  tracker.dispose()
  assert.equal(unpin[mark], undefined)
  assert.equal(callbacks.size, 0)
})
test('both READMEs refer to an installable version and checked-in assets', () => {
  for (const file of ['README.md', 'README.en.md']) {
    const doc = read(file)
    assert.ok(doc.includes(manifest.name + '-' + manifest.version + '.tgz'))
    for (const [, name] of doc.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
      assert.ok(existsSync(new URL('../' + name, import.meta.url)), name)
    }
  }
  assert.ok(read(manifest.dsh.bundle.patch).includes(manifest.name))
})

test('storefront screenshots, icon and demo are present in the source tree', () => {
  const shots = JSON.parse(read('screenshots.json'))
  assert.ok(Array.isArray(shots) && shots.length >= 1 && shots.length <= 8)
  assert.equal(new Set(shots).size, shots.length)
  for (const shot of shots) {
    assert.match(shot, /^docs\/screenshots\/[a-z0-9-]+\.jpg$/)
    assert.ok(existsSync(new URL('../' + shot, import.meta.url)), shot)
  }
  assert.ok(existsSync(new URL('../docs/media/icon.png', import.meta.url)))
  const demo = 'docs/media/rhine-os-720p60.mp4'
  assert.ok(existsSync(new URL('../' + demo, import.meta.url)))
  for (const doc of ['README.md', 'README.en.md']) {
    assert.ok(read(doc).includes('](' + demo + '?raw=1)'))
  }
})

test('the client is a normal consumer and loads without a page at factory time', () => {
  assert.equal(Object.hasOwn(manifest.dsh.client, 'immediately'), false)
  let registered
  const win = { __ModuleLoader__: { load(entry) { registered = entry } } }
  new Script(read('client.js')).runInNewContext({ window: win })
  assert.equal(registered.id, manifest.name)
  const plugin = registered.factory(() => { throw new Error('premature module access') })
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'theme', 'locale'])
  assert.doesNotMatch(read('client.js'), /\bnew\s+Function\s*\(/)
})

test('skin uses the render target and releases its document on remount', () => {
  const calls = []
  let slot, layout, directCleanup
  const React = {
    useRef: () => ({ current: null }),
    useLayoutEffect: fn => { layout = fn },
    createElement: (type, props) => ({ type, ...props }),
  }
  const ctx = {
    slots: {
      inject(name, register) { assert.equal(name, 'shell.overlay'); register() },
      register(opts, component) { assert.equal(opts.name, 'shell.overlay'); slot = component },
    },
    effect(fn) {
      const result = fn()
      if (typeof result === 'function') return directCleanup = result
      const stops = Array.from(result)
      return () => { while (stops.length) stops.pop()() }
    },
  }
  const page = { defaultView: {} }
  const run = (win, doc) => new Script(read('core/mount.js') + '\napply(ctx)').runInNewContext({
    PKG: manifest.name, ctx, window: win, document: doc, require: () => React,
    createSkin: target => function* () {
      assert.equal(target, page)
      calls.push('mount')
      yield () => calls.push('dispose')
    },
  })

  run({}, {})
  const anchor = slot()
  assert.equal(anchor.type, 'template')
  assert.deepEqual(calls, [])
  anchor.ref.current = { ownerDocument: page }
  const stale = layout()
  assert.deepEqual(calls, ['mount'])
  // A new renderer replaces the first one before the old React effect cleans up.
  page.defaultView.__rhineBoot = { on: false }
  run(page.defaultView, page)
  stale()
  assert.deepEqual(calls, ['mount', 'dispose', 'mount'])
  assert.equal(typeof page.defaultView.__rhineKill, 'function')
  directCleanup()
  assert.deepEqual(calls, ['mount', 'dispose', 'mount', 'dispose'])
  assert.equal(page.defaultView.__rhineKill, undefined)
})
