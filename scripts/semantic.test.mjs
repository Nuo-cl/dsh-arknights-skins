import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classesIn, fillTargets, isHashedClass, resolveTargets, targetsIn } from '../core/semantic.mjs'

const sheet = (plugin, cssPath, cssText) => ({ plugin, cssPath, cssText })

test('targetsIn collects semantic targets and unique source locations in first-seen order', () => {
  const targets = targetsIn([
    { where: 'selector modal.root', text: '[class~="rl:ui-primitives/Modal.root"]' },
    { where: 'skins/a/css/a.css', text: '[class~="rl:ui-primitives/Modal.root"] [class~="rl:ui-primitives/Button.button"] { color: red }' },
    { where: 'skins/b/css/b.css', text: '[class~="rl:ui-primitives/Modal.root"] [class~="rl:ui-primitives/Modal.root"]' },
    { where: 'selector malformed', text: '[class~="rl:bad"] [class~="Mdl001_root"] [class~="plain"]' },
  ])
  assert.deepEqual([...targets.keys()], ['ui-primitives/Modal.root', 'ui-primitives/Button.button'])
  assert.deepEqual(targets.get('ui-primitives/Modal.root'), ['selector modal.root', 'skins/a/css/a.css', 'skins/b/css/b.css'])
  assert.deepEqual(targets.get('ui-primitives/Button.button'), ['skins/a/css/a.css'])
  assert.deepEqual(classesIn('[class~="rl:bad"] [class~="Mdl001_root"] [class~="plain"]').map((entry) => entry.ref), [null, null, null])
})

test('isHashedClass recognizes plain and CSS-escaped DSH class tokens only', () => {
  assert.equal(isHashedClass('Mdl001_root'), true)
  assert.equal(isHashedClass('_7dXmda_root'), true)
  assert.equal(isHashedClass('-\\34 LnlG_root'), true)
  assert.equal(isHashedClass('rl:ui-primitives/Modal.root'), false)
  assert.equal(isHashedClass('root'), false)
})

test('resolveTargets returns all four states in target order with sorted ambiguity candidates', () => {
  const sheets = [
    sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', '.Mdl001_root .Mdl001_dialog { color: red }'),
    sheet('dsh-client-ui-primitives', 'src/client/Button.module.css', '.BtnBBB_button, .BtnCCC_primary, .BtnAAA_button {}'),
    sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Toast.module.css', '.Tst001_toast {}'),
  ]
  const targets = ['ui-primitives/Toast.root', 'ui-primitives/Modal.root', 'ui-primitives/Button.button', 'ui-primitives/Drawer.root', 'ui-primitives/Modal.dialog']
  const report = resolveTargets(sheets, targets)
  assert.deepEqual([...report.resolved], [['ui-primitives/Modal.root', 'Mdl001_root'], ['ui-primitives/Modal.dialog', 'Mdl001_dialog']])
  assert.deepEqual(report.pending, ['ui-primitives/Drawer.root'])
  assert.deepEqual(report.stale, ['ui-primitives/Toast.root'])
  assert.deepEqual([...report.ambiguous], [['ui-primitives/Button.button', ['BtnAAA_button', 'BtnBBB_button']]])
})

test('resolveTargets decodes CSS escapes before classifying class tokens', () => {
  const sheets = [sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Hero.module.css', '.-\\34 LnlG_root { color: red } .\\31 abcde_hero { color: blue }')]
  const report = resolveTargets(sheets, ['ui-primitives/Hero.root', 'ui-primitives/Hero.hero'])
  assert.deepEqual([...report.resolved], [['ui-primitives/Hero.root', '-4LnlG_root'], ['ui-primitives/Hero.hero', '1abcde_hero']])
  assert.deepEqual(report.pending, [])
  assert.deepEqual(report.stale, [])
  assert.deepEqual([...report.ambiguous], [])
})

test('fillTargets replaces resolved targets only and keeps unresolved or plain selectors intact', () => {
  const css = '[class~="rl:ui-primitives/Modal.root"][class~="rl:ui-primitives/Button.button"]:hover, [class~="plain"] {}'
  const filled = fillTargets(css, new Map([['ui-primitives/Modal.root', 'Mdl001_root']]))
  assert.equal(filled, '[class~="Mdl001_root"][class~="rl:ui-primitives/Button.button"]:hover, [class~="plain"] {}')
})

test('fillTargets with an escaper compiles resolved and blocked targets to class selectors in one pass', () => {
  const css = '[class~="rl:ui-primitives/Modal.root"] [class~="rl:ui-primitives/Button.button"] { color: red }'
  const escape = (value) => value.replace(/[:/.]/g, '\\$&')
  const filled = fillTargets(css, new Map([['ui-primitives/Modal.root', 'Mdl001_root']]), escape)
  assert.equal(filled, '.Mdl001_root .rl\\:ui-primitives\\/Button\\.button { color: red }')
})

test('resolveTargets reuses cached parses without losing duplicate-sheet ambiguity', () => {
  const sheets = [
    sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', '.Mdl001_root {}'),
    sheet('@deepseek-ai/dsh-client-ui-primitives', 'src/client/Modal.module.css', '.Mdl002_root {}'),
  ]
  const cache = new WeakMap()
  const targets = ['ui-primitives/Modal.root']
  const first = resolveTargets(sheets, targets, cache)
  const second = resolveTargets(sheets, targets, cache)
  assert.deepEqual([...first.ambiguous], [['ui-primitives/Modal.root', ['Mdl001_root', 'Mdl002_root']]])
  assert.deepEqual([...second.ambiguous], [...first.ambiguous])
  assert.equal(second.resolved.size, 0)
})
