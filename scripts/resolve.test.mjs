import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { classesIn, isHashedClass } from '../core/semantic.mjs'
import { expandSkinCss } from './css-rewrite.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const semanticCode = readFileSync(new URL('../core/semantic.mjs', import.meta.url), 'utf8').replace(/^export (?=(?:const|function)\b)/gm, '')
const resolveCode = readFileSync(new URL('../core/resolve.js', import.meta.url), 'utf8')
globalThis.CSS ??= { escape: (s) => s.replace(/[^a-zA-Z0-9_-]/g, (ch) => '\\' + ch), supports: () => true }

const sheet = (plugin, path, selectors) => ({
  ownerNode: { dataset: { plugin, path } },
  cssRules: selectors.map((selectorText) => ({ selectorText })),
})
const modal = (hash) => sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', [
  '.' + hash + '_root .' + hash + '_dialog',
])
const button = (hash) => sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Button.module.css', [
  '.' + hash + '_button, .' + hash + '_primary',
])

function mount(sheets, options = {}) {
  const SELECTORS = options.SELECTORS ?? {
    'modal.root': { s: '[class~="rl:ui-primitives/Modal.root"]' },
    'modal.dialog': { s: '[class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"]' },
  }
  const SKIN_CSS = options.SKIN_CSS ?? '[class~="rl:ui-primitives/Modal.root"] [class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"] { color: red }'
  const document = { styleSheets: sheets }
  const window = {}
  const resolver = new Function('document', 'window', 'SELECTORS', 'SKIN_CSS', 'PKG', semanticCode + '\n' + resolveCode + '\nreturn resolver')(document, window, SELECTORS, SKIN_CSS, 'dsh-arknights-skins')
  return { SELECTORS, document, window, resolver }
}

test('one skin build resolves the same semantic targets for different DSH builds', () => {
  for (const [modalHash, buttonHash] of [['YND1Ca', 'D8qCfW'], ['_7dXmda', 'D8qCfW'], ['newA11', '-newB2']]) {
    const { SELECTORS, resolver } = mount([modal(modalHash), button(buttonHash)])
    const first = resolver.run()
    assert.equal(first.stateChanged, true)
    assert.equal(resolver.selector('modal.root').text, '[class~="' + modalHash + '_root"]')
    assert.equal(resolver.selector('modal.dialog').text, '[class~="' + modalHash + '_dialog"] [class~="' + buttonHash + '_button"]')
    assert.deepEqual(resolver.selector('modal.dialog').blocked, [])
    assert.equal(SELECTORS['modal.root'].s, '[class~="rl:ui-primitives/Modal.root"]')
    assert.equal(SELECTORS['modal.dialog'].s, '[class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"]')
    assert.match(first.css, new RegExp('\\.' + modalHash.replace(/[-]/g, '\\-') + '_root'))
    assert.doesNotMatch(first.css, /rl:/)
    assert.deepEqual(resolver.state().pending, [])
    assert.deepEqual(resolver.state().stale, [])
  }
})

test('late stylesheets resolve on the next pass and recompile CSS', () => {
  const { SELECTORS, document, resolver } = mount([modal('YND1Ca')])
  const first = resolver.run()
  assert.equal(first.stateChanged, true)
  assert.equal(resolver.selector('modal.dialog').text, '[class~="YND1Ca_dialog"] [class~="rl:ui-primitives/Button.button"]')
  assert.deepEqual(resolver.selector('modal.dialog').blocked, [{ ref: 'ui-primitives/Button.button', status: 'pending' }])
  assert.deepEqual(resolver.state().pending, ['ui-primitives/Button.button'])
  document.styleSheets.push(button('D8qCfW'))
  const second = resolver.run()
  assert.equal(second.stateChanged, true)
  assert.equal(resolver.selector('modal.dialog').text, '[class~="YND1Ca_dialog"] [class~="D8qCfW_button"]')
  assert.deepEqual(resolver.selector('modal.dialog').blocked, [])
  assert.equal(SELECTORS['modal.dialog'].s, '[class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"]')
  assert.equal(typeof second.css, 'string')
  assert.notEqual(second.css, first.css)
  assert.deepEqual(resolver.state().pending, [])
})

test('loaded modules with a removed part are stale; duplicate owners are ambiguous', () => {
  const { resolver, document } = mount([modal('YND1Ca'), button('D8qCfW')])
  resolver.run()
  const missingPart = mount([sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', ['.YND1Ca_root'])])
  missingPart.resolver.run()
  assert.deepEqual(missingPart.resolver.state().stale, ['ui-primitives/Modal.dialog'])
  assert.deepEqual(missingPart.resolver.selector('modal.dialog').blocked, [
    { ref: 'ui-primitives/Modal.dialog', status: 'stale' },
    { ref: 'ui-primitives/Button.button', status: 'pending' },
  ])
  const ambiguous = mount([
    modal('YND1Ca'), button('D8qCfW'),
    sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/other/Modal.module.css', ['.abc123_root']),
  ])
  ambiguous.resolver.run()
  assert.deepEqual(ambiguous.resolver.state().ambiguous, ['ui-primitives/Modal.root'])
  assert.match(ambiguous.SELECTORS['modal.root'].s, /^\[class~="rl:ui-primitives\/Modal.root"\]$/)
  assert.equal(ambiguous.resolver.selector('modal.root').text, '[class~="rl:ui-primitives/Modal.root"]')
  assert.deepEqual(ambiguous.resolver.selector('modal.root').blocked, [{ ref: 'ui-primitives/Modal.root', status: 'ambiguous' }])
})

test('the skin ignores its own stylesheets', () => {
  const { resolver } = mount([sheet('dsh-arknights-skins', 'skin.css', ['.own123_root'])])
  resolver.run()
  assert.deepEqual(resolver.state().pending, ['ui-primitives/Modal.root', 'ui-primitives/Modal.dialog', 'ui-primitives/Button.button'])
})

test('first run compiles CSS, marks state changed and notifies existing subscribers', () => {
  const { resolver } = mount([modal('YND1Ca'), button('D8qCfW')])
  let calls = 0
  const off = resolver.subscribe(() => {
    calls++
    assert.deepEqual(resolver.state().pending, [])
    assert.equal(resolver.state().resolved['ui-primitives/Button.button'], 'D8qCfW_button')
  })
  assert.equal(calls, 0)
  const first = resolver.run()
  assert.equal(first.stateChanged, true)
  assert.match(first.css, /\.YND1Ca_root/)
  assert.equal(calls, 1)
  off()
})

test('an unchanged pass returns no CSS and does not notify', () => {
  const { resolver } = mount([modal('YND1Ca'), button('D8qCfW')])
  resolver.run()
  let calls = 0
  resolver.subscribe(() => calls++)
  assert.deepEqual(resolver.run(), { css: null, stateChanged: false })
  assert.equal(calls, 0)
})

test('a report-only pending to stale change notifies without returning CSS', () => {
  const { resolver, document } = mount([])
  const first = resolver.run()
  assert.equal(typeof first.css, 'string')
  let calls = 0
  let seen = null
  resolver.subscribe(() => {
    calls++
    seen = resolver.state()
  })
  document.styleSheets.push(sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Button.module.css', ['.Qw3Er5_primary']))
  assert.deepEqual(resolver.run(), { css: null, stateChanged: true })
  assert.equal(calls, 1)
  assert.deepEqual(seen.stale, ['ui-primitives/Button.button'])
  assert.deepEqual(seen.pending, ['ui-primitives/Modal.root', 'ui-primitives/Modal.dialog'])
  assert.deepEqual(seen.resolved, {})
  assert.deepEqual(resolver.selector('modal.dialog').blocked, [
    { ref: 'ui-primitives/Modal.dialog', status: 'pending' },
    { ref: 'ui-primitives/Button.button', status: 'stale' },
  ])
})

test('a token change returns new CSS and notifies each distinct subscriber once with committed state', () => {
  const { resolver, document } = mount([modal('YND1Ca')])
  resolver.run()
  const seen = []
  const a = () => seen.push(['a', resolver.state().pending.length, resolver.state().resolved['ui-primitives/Button.button']])
  const b = () => seen.push(['b', resolver.state().pending.length, resolver.state().resolved['ui-primitives/Button.button']])
  resolver.subscribe(a)
  resolver.subscribe(a)
  resolver.subscribe(b)
  document.styleSheets.push(button('D8qCfW'))
  const result = resolver.run()
  assert.equal(result.stateChanged, true)
  assert.match(result.css, /\.D8qCfW_button/)
  assert.deepEqual(seen, [['a', 0, 'D8qCfW_button'], ['b', 0, 'D8qCfW_button']])
})

test('unsubscribing one listener stops its notifications only', () => {
  const { resolver, document } = mount([modal('YND1Ca')])
  resolver.run()
  let a = 0
  let b = 0
  const offA = resolver.subscribe(() => a++)
  resolver.subscribe(() => b++)
  document.styleSheets.push(button('D8qCfW'))
  assert.equal(typeof resolver.run().css, 'string')
  assert.deepEqual([a, b], [1, 1])
  offA()
  document.styleSheets[document.styleSheets.length - 1] = button('Xy9Zz8')
  const next = resolver.run()
  assert.equal(next.stateChanged, true)
  assert.match(next.css, /\.Xy9Zz8_button/)
  assert.deepEqual([a, b], [1, 2])
})

test('a throwing subscriber is isolated from other listeners and the returned record', () => {
  const { resolver, document } = mount([modal('YND1Ca')])
  resolver.run()
  const originalError = console.error
  const logged = []
  console.error = (...args) => logged.push(args)
  try {
    resolver.subscribe(() => { throw new Error('listener failed') })
    let calls = 0
    resolver.subscribe(() => calls++)
    document.styleSheets.push(button('D8qCfW'))
    const result = resolver.run()
    assert.equal(result.stateChanged, true)
    assert.match(result.css, /\.D8qCfW_button/)
    assert.equal(calls, 1)
    assert.equal(logged.length, 1)
  } finally {
    console.error = originalError
  }
})

test('runtime resolves CSS-escaped hashed class tokens from live stylesheets', () => {
  const { SELECTORS, resolver } = mount([sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Hero.module.css', ['.-\\34 LnlG_root'])], {
    SELECTORS: { 'hero.root': { s: '[class~="rl:ui-primitives/Hero.root"]' } },
    SKIN_CSS: '[class~="rl:ui-primitives/Hero.root"] { color: red }',
  })
  const result = resolver.run()
  assert.equal(result.stateChanged, true)
  assert.equal(resolver.selector('hero.root').text, '[class~="-4LnlG_root"]')
  assert.equal(SELECTORS['hero.root'].s, '[class~="rl:ui-primitives/Hero.root"]')
  assert.equal(resolver.state().resolved['ui-primitives/Hero.root'], '-4LnlG_root')
  assert.match(result.css, /\.-4LnlG_root/)
})

test('skin sources contain no DSH build hashes', () => {
  const sources = [
    ['core/selectors.mjs', readFileSync(new URL('../core/selectors.mjs', import.meta.url), 'utf8')],
    ...readdirSync(new URL('../skins/rhine-lab/css/', import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => [
      'skins/rhine-lab/css/' + f,
      readFileSync(new URL('../skins/rhine-lab/css/' + f, import.meta.url), 'utf8'),
    ]),
  ]
  for (const [name, text] of sources) {
    for (const { value, ref } of classesIn(text)) {
      assert.equal(isHashedClass(value), false, name + ': hard-coded ' + value)
      assert.ok(ref, name + ': ' + value)
    }
  }
})
test('build-time expansion splits subject lists and restores semantic placeholders', () => {
  const css = 'body[data-dsh-skin="x"] :is([class~="rl:a/B.root"], [class~="rl:a/C.root"])::after { color: red }'
  assert.equal(
    expandSkinCss(css),
    'body[data-dsh-skin="x"] [class~="rl:a/B.root"]::after, body[data-dsh-skin="x"] [class~="rl:a/C.root"]::after { color: red }',
  )
})

test('reactivation restores the stylesheet even when the CSS module tokens are unchanged', () => {
  const { resolver } = mount([modal('YND1Ca'), button('D8qCfW')])
  const initial = resolver.cssForMount()
  assert.match(initial, /\.YND1Ca_root/)
  assert.equal(resolver.run().css, null)
  assert.equal(resolver.cssForMount(), initial)
  assert.equal(resolver.run().css, null)
})
