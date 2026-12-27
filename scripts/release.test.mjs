import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { Script } from 'node:vm'
import { apply } from '../index.js'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const manifest = JSON.parse(read('package.json'))
test('the injected document uses a fixed operator and a valid boot script', () => {
  const entries = []
  apply({ on(event, cb) { assert.equal(event, 'webserver/index-inject'); cb(entries) } })
  assert.deepEqual(entries.map(x => x.kind), ['style', 'script'])
  assert.equal(entries[1].placement, 'body')
  const bootCss = JSON.parse(entries[1].text.match(/\}\)\((\{.*\})\)\s*$/s)?.[1] || '{}').css || ''
  assert.match(bootCss, /\.b \.lockup \.l2\s*\{[^}]*justify-content:\s*flex-start/)
  assert.match(bootCss, /\.b \.lockup \.l3\s*\{[^}]*justify-content:\s*space-between/)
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
