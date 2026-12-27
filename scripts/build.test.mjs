import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = fileURLToPath(new URL('../', import.meta.url))

test('build rejects a hard-coded DSH build hash and keeps the previous client', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rhine-semantic-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const name of ['scripts', 'core', 'skins', 'brand', 'fonts']) cpSync(join(root, name), join(dir, name), { recursive: true })
  cpSync(join(root, 'package.json'), join(dir, 'package.json'))
  const built = join(dir, 'client.js')
  const good = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: dir, encoding: 'utf8' })
  assert.equal(good.status, 0, good.stderr)
  const previous = readFileSync(built, 'utf8')
  const table = JSON.parse(/const SELECTORS = (\{.*\})\nconst CONTEXTS =/.exec(previous)[1])
  assert.equal(table['shell.frame'].ctx, null)
  assert.equal(table['modal.root'].ctx, null)
  assert.equal(table['modal.dialog'].ctx, 'modal')
  const css = join(dir, 'skins/rhine-lab/css/01-controls.css')
  const original = readFileSync(css, 'utf8')
  const bs = String.fromCharCode(92)
  for (const snippet of ['[class~="YND1Ca_root"] { color: red; }', '[class~="-' + bs + '34 LnlG_root"] { color: red; }']) {
    writeFileSync(css, original + '\n' + snippet + '\n')
    const bad = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: dir, encoding: 'utf8' })
    assert.equal(bad.status, 1)
    assert.match(bad.stderr, /hard-coded DSH build hash/)
    assert.equal(readFileSync(built, 'utf8'), previous)
  }
})
