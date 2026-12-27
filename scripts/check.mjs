import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolveTargets, targetsIn } from '../core/semantic.mjs'
import { installedInventory } from './installed-bundle.mjs'

const arg = process.argv[2]
if (!arg) {
  console.error('Usage: node scripts/check.mjs <@deepseek-ai packages dir | @deepseek-ai/dsh package dir>')
  process.exit(2)
}
const inventory = installedInventory(arg)
if (!inventory) {
  console.error('No DSH packages found under ' + arg)
  process.exit(2)
}
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const { SELECTORS } = await import(pathToFileURL(path.join(root, 'core', 'selectors.mjs')).href)
const sources = Object.entries(SELECTORS).map(([name, entry]) => ({ where: 'selector ' + name, text: entry.s }))
const skinsDir = path.join(root, 'skins')
for (const skin of fs.readdirSync(skinsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()) {
  const base = path.join(skinsDir, skin)
  const cssDir = path.join(base, 'css')
  if (!fs.existsSync(path.join(base, 'skin.json')) || !fs.existsSync(cssDir)) continue
  for (const file of fs.readdirSync(cssDir).filter((name) => name.endsWith('.css')).sort()) {
    sources.push({ where: `skins/${skin}/css/${file}`, text: fs.readFileSync(path.join(cssDir, file), 'utf8') })
  }
}
const targets = targetsIn(sources)
const refs = [...targets.keys()].sort()
const report = resolveTargets(inventory.sheets, refs)
console.log('DSH packages: ' + inventory.packages)
console.log(`${inventory.sheets.length} stylesheets · ${refs.length} semantic targets · ${report.resolved.size} resolved · ${report.pending.length} pending`)
const places = (ref) => targets.get(ref).slice(0, 3).join(', ')
for (const ref of report.pending) console.log(`  pending: ${ref}  (${places(ref)})`)
for (const ref of report.stale) console.log(`  stale: ${ref}  (${places(ref)})`)
for (const [ref, tokens] of report.ambiguous) console.log(`  ambiguous: ${ref}  (tokens: ${tokens.join(', ')}; used by ${places(ref)})`)
if (report.pending.length || report.stale.length || report.ambiguous.size) process.exit(1)
