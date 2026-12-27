import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { installedInventory } from './installed-bundle.mjs'
import { resolveTargets } from '../core/semantic.mjs'

const here = (name) => fileURLToPath(new URL(name, import.meta.url))
const bs = String.fromCharCode(92)
const temp = (t) => { const dir = mkdtempSync(join(tmpdir(), 'rhine-check-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir }

function writePackage(packages, name, sheets) {
  const entries = Object.entries(sheets).map(([cssPath, css]) => JSON.stringify(cssPath) + ':{text:context=>`' + css + '`}')
  const lib = join(packages, name, 'lib')
  mkdirSync(lib, { recursive: true })
  writeFileSync(join(lib, 'client.js'), 'const registry={' + entries.join(',') + '}\n')
}

function writeProject(dir, { selectors, skinCss, sheets }) {
  mkdirSync(join(dir, 'scripts'), { recursive: true })
  cpSync(here('./check.mjs'), join(dir, 'scripts', 'check.mjs'))
  cpSync(here('./installed-bundle.mjs'), join(dir, 'scripts', 'installed-bundle.mjs'))
  mkdirSync(join(dir, 'core'), { recursive: true })
  cpSync(here('../core/semantic.mjs'), join(dir, 'core', 'semantic.mjs'))
  writeFileSync(join(dir, 'core', 'selectors.mjs'), 'export const SELECTORS = ' + JSON.stringify(selectors) + '\nexport const CONTEXTS = {}\n')
  mkdirSync(join(dir, 'skins', 'demo', 'css'), { recursive: true })
  writeFileSync(join(dir, 'skins', 'demo', 'skin.json'), '{"id":"demo"}\n')
  writeFileSync(join(dir, 'skins', 'demo', 'css', 'theme.css'), skinCss)
  const packages = join(dir, 'packages')
  mkdirSync(packages, { recursive: true })
  writePackage(packages, 'dsh-client-ui-primitives', sheets)
  return packages
}

test('installedInventory reads registry sheets and decodes JS template escapes', (t) => {
  const dir = temp(t)
  const packages = join(dir, 'node_modules', '@deepseek-ai', 'dsh', 'node_modules', '@deepseek-ai')
  writePackage(packages, 'dsh-client-ui-primitives', {
    'src/client/Hero.module.css': '.-' + bs + bs + '34 LnlG_root { color: red }',
    'src/client/Modal.module.css': '.Mdl001_root .Mdl001_dialog { color: red }',
  })
  writePackage(packages, 'dsh-client-ui-button', { 'src/client/Button.module.css': '.BtnAAA_button { color: red }' })
  const inventory = installedInventory(join(dir, 'node_modules', '@deepseek-ai', 'dsh'))
  assert.equal(inventory.packages, packages)
  assert.equal(inventory.sheets.length, 3)
  const report = resolveTargets(inventory.sheets, ['ui-primitives/Hero.root', 'ui-primitives/Modal.root', 'ui-button/Button.button'])
  assert.deepEqual([...report.resolved], [['ui-primitives/Hero.root', '-4LnlG_root'], ['ui-primitives/Modal.root', 'Mdl001_root'], ['ui-button/Button.button', 'BtnAAA_button']])
})

test('check reports pending, stale and ambiguous targets with exit 1', (t) => {
  const dir = temp(t)
  const packages = writeProject(dir, {
    selectors: {
      'modal.root': { s: '[class~="rl:ui-primitives/Modal.root"]' },
      'modal.dialog': { s: '[class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"]' },
      'toast.root': { s: '[class~="rl:ui-primitives/Toast.root"]' },
      'drawer.root': { s: '[class~="rl:ui-primitives/Drawer.root"]' },
    },
    skinCss: '[class~="rl:ui-primitives/Modal.dialog"] [class~="rl:ui-primitives/Button.button"] { color: red }',
    sheets: {
      'src/client/Modal.module.css': '.Mdl001_root .Mdl001_dialog { color: red }',
      'src/client/Button.module.css': '.BtnBBB_button, .BtnAAA_button { color: red }',
      'src/client/Toast.module.css': '.Tst001_toast { color: red }',
    },
  })
  const run = spawnSync(process.execPath, [join(dir, 'scripts', 'check.mjs'), packages], { encoding: 'utf8' })
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /3 stylesheets · 5 semantic targets · 2 resolved · 1 pending/)
  assert.match(run.stdout, /pending: ui-primitives\/Drawer\.root  \(selector drawer\.root\)/)
  assert.match(run.stdout, /stale: ui-primitives\/Toast\.root  \(selector toast\.root\)/)
  assert.match(run.stdout, /ambiguous: ui-primitives\/Button\.button  \(tokens: BtnAAA_button, BtnBBB_button; used by selector modal\.dialog, skins\/demo\/css\/theme\.css\)/)
})

test('check exits 0 when every semantic target resolves', (t) => {
  const dir = temp(t)
  const packages = writeProject(dir, {
    selectors: { 'modal.root': { s: '[class~="rl:ui-primitives/Modal.root"]' } },
    skinCss: 'body {}',
    sheets: { 'src/client/Modal.module.css': '.Mdl001_root { color: red }' },
  })
  const run = spawnSync(process.execPath, [join(dir, 'scripts', 'check.mjs'), packages], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr || run.stdout)
  assert.match(run.stdout, /1 stylesheets · 1 semantic targets · 1 resolved · 0 pending/)
  assert.doesNotMatch(run.stdout, /^\s+(pending|stale|ambiguous):/m)
})

test('check uses exit 2 for missing arguments or packages', (t) => {
  const noArg = spawnSync(process.execPath, [here('./check.mjs')], { encoding: 'utf8' })
  assert.equal(noArg.status, 2)
  assert.match(noArg.stderr, /Usage: node scripts\/check\.mjs/)
  const noPackages = spawnSync(process.execPath, [here('./check.mjs'), temp(t)], { encoding: 'utf8' })
  assert.equal(noPackages.status, 2)
  assert.match(noPackages.stderr, /No DSH packages found under/)
})
