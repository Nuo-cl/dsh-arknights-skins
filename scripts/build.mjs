// Build client.js from core/ and skins/. The DSH module loader only loads client.js, so the
// stylesheets, the selector table and the fonts all travel inside it.
//   node scripts/build.mjs
//
// core/                 the engine shared by every skin (state, selector resolution, styles, self-check,
//                       off-thread canvases, the settings page); core/selectors.mjs is the DSH selector table
// skins/<id>/skin.json  one skin: { id, name: { zh, en }, ... }; with identity.js, tokens.js, css/, features/
//
// Stylesheets (skins/<id>/css/*.css, in file-name order) use three shorthands:
//   $S        the skin scope   body[data-dsh-skin="<id>"]
//   $D        the dark scope   body[data-dsh-skin="<id>"][data-ds-dark-theme]
//   @@name    a DSH selector from core/selectors.mjs (unknown names fail the build)
// Scripts call sel('name') / $1('name') / $all('name') with the same names; the build checks them too.
// DSH classes are written [class~="rl:package/Sheet.part"] (e.g. ui-primitives/Modal.root).
// The runtime resolver (core/resolve.js) fills in the build hash of the running DSH.
// A skin's scripts run in their own closure with CURRENT_SKIN set (see core/core.js).
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { classesIn, isHashedClass } from '../core/semantic.mjs'
import { expandSkinCss } from './css-rewrite.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const core = (...p) => path.join(root, 'core', ...p)
const read = (p) => fs.readFileSync(p, 'utf8')

const { SELECTORS, CONTEXTS } = await import(pathToFileURL(core('selectors.mjs')).href + '?t=' + Date.now())

/* Skins: every skins/<dir> with a skin.json, in directory order (the first is the one the settings page turns on). */
const SKINS = fs
  .readdirSync(path.join(root, 'skins'))
  .sort()
  .filter((d) => fs.existsSync(path.join(root, 'skins', d, 'skin.json')))
  .map((d) => ({ dir: path.join(root, 'skins', d), ...JSON.parse(read(path.join(root, 'skins', d, 'skin.json'))) }))
if (!SKINS.length) throw new Error('no skins/<id>/skin.json')
const NAME = /@@([a-zA-Z][\w-]*(?:\.[a-zA-Z][\w-]*)*)/g

const errors = []
const used = new Set()
const refs = new Set()

/* Skin sources name semantic targets, never a DSH build hash. */
function checkClasses(text, where) {
  for (const { value, ref } of classesIn(text)) {
    if (value.startsWith('rl:')) {
      if (ref) refs.add(ref)
      else errors.push(`${where}: malformed semantic class ${value}`)
    } else if (isHashedClass(value)) errors.push(`${where}: hard-coded DSH build hash ${value}; write rl:package/Sheet.part instead`)
  }
}

function expandSelector(name, where) {
  const entry = SELECTORS[name]
  if (!entry) {
    errors.push(`${where}: unknown selector @@${name}`)
    return name
  }
  used.add(name)
  return entry.s.includes(',') ? `:is(${entry.s})` : entry.s
}

for (const [ctx, probe] of Object.entries(CONTEXTS)) if (!SELECTORS[probe]) errors.push(`context ${ctx}: unknown probe ${probe}`)
for (const [name, entry] of Object.entries(SELECTORS)) if (entry.ctx && !CONTEXTS[entry.ctx]) errors.push(`${name}: unknown context ${entry.ctx}`)
for (const [name, entry] of Object.entries(SELECTORS)) checkClasses(entry.s, `selector ${name}`)

/* Stylesheets: each skin's sheets under its own body[data-dsh-skin] scope. */
let css = ''
for (const skin of SKINS) {
  const SKIN = `body[data-dsh-skin="${skin.id}"]`
  const DARK = `${SKIN}[data-ds-dark-theme]`
  const dir = path.join(skin.dir, 'css')
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.css')).sort()) {
    const text = read(path.join(dir, file))
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replaceAll('$D', DARK)
      .replaceAll('$S', SKIN)
      .replace(NAME, (_, name) => expandSelector(name, `skins/${skin.id}/css/${file}`))
    checkClasses(text, `skins/${skin.id}/css/${file}`)
    css += `/* ${file} */\n` + text.replace(/^\s+/gm, '').replace(/\n{2,}/g, '\n')
  }
}

css = expandSkinCss(css)

/* The skin settings page has its own sheet, installed even while the skin is off. */
const pageCss = read(core('page.css')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s+/gm, '').replace(/\n{2,}/g, '\n')

/* Fonts: woff2 files inlined as data URIs (not scoped: font faces are global). */
const font = (file) => fs.readFileSync(path.join(root, 'fonts', file)).toString('base64')
const FONT_CSS =
  `@font-face{font-family:'RL Montserrat';font-weight:300 900;font-display:block;src:url(data:font/woff2;base64,${font('Montserrat-RL-subset.woff2')}) format('woff2')}` +
  `@font-face{font-family:'RL Inter';font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${font('Inter-400-latin.woff2')}) format('woff2')}` +
  `@font-face{font-family:'RL Inter';font-weight:500 900;font-display:swap;src:url(data:font/woff2;base64,${font('Inter-600-latin.woff2')}) format('woff2')}`

/* The bundle's wordmark (brand/, drawn by scripts/wordmark.py): ink becomes currentColor and the accent
   square the page's lime variable, so it follows the palette; sized by CSS. */
const WORDMARK_SVG = read(path.join(root, 'brand', 'wordmark-light.svg'))
  .trim()
  .replace(/ width="[\d.]+" height="[\d.]+"/, '')
  .replaceAll('fill="#0A0908"', 'fill="currentColor"')
  .replaceAll('fill="#A6DB24"', 'fill="var(--k-lime, #A6DB24)"')
const { name: PKG, version: VERSION } = JSON.parse(read(path.join(root, 'package.json')))

/* Scripts, in dependency order: the core, each skin in its own closure (identity, tokens, then its independent
   features/), then the settings page and the entry. */
const part = (label, file, transform = (text) => text) => {
  const text = transform(read(file))
  for (const m of text.matchAll(/\b(?:sel|\$1|\$all)\(\s*'([^']+)'/g)) {
    if (!SELECTORS[m[1]]) errors.push(`${label}: unknown selector '${m[1]}'`)
    else used.add(m[1])
  }
  return `\n/* ── ${label} ── */\n` + text
}
const stripExports = (text) => text.replace(/^export (?=(?:const|function)\b)/gm, '')
let js = part('core/semantic.mjs', core('semantic.mjs'), stripExports)
  + ['core.js', 'resolve.js', 'selfcheck.js'].map((f) => part('core/' + f, core(f))).join('')
for (const skin of SKINS) {
  const own = ['identity.js', 'tokens.js'].filter((f) => fs.existsSync(path.join(skin.dir, f)))
  const fdir = path.join(skin.dir, 'features')
  const features = fs.existsSync(fdir) ? fs.readdirSync(fdir).filter((f) => f.endsWith('.js')).sort().map((f) => 'features/' + f) : []
  js += `\n/* ══ skins/${skin.id} ══ */\n;(function () {\nCURRENT_SKIN = ${JSON.stringify(skin.id)}\n`
  js += [...own, ...features].map((f) => part(`skins/${skin.id}/${f}`, path.join(skin.dir, f))).join('')
  js += `\nCURRENT_SKIN = null\n})()\n`
}
js += ['settings-page.js', 'apply.js'].map((f) => part('core/' + f, core(f))).join('')

const mount = part('core/mount.js', core('mount.js'))
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}

const table = Object.fromEntries(Object.entries(SELECTORS).map(([k, v]) => [k, { s: v.s, ctx: v.ctx || null, opt: Boolean(v.opt) }]))
const out = `/* Generated by scripts/build.mjs from core/ and skins/; edit the sources, not this file. */
window.__ModuleLoader__.load({
  id: ${JSON.stringify(PKG)},
  factory(require) {
const PKG = ${JSON.stringify(PKG)}
${mount}
function createSkin(document) {
const SKINS = ${JSON.stringify(SKINS.map(({ dir, ...meta }) => meta))}
const SELECTORS = ${JSON.stringify(table)}
const CONTEXTS = ${JSON.stringify(CONTEXTS)}
const FONT_CSS = ${JSON.stringify(FONT_CSS)}
const SKIN_CSS = ${JSON.stringify(css)}
const PAGE_CSS = ${JSON.stringify(pageCss)}
const WORDMARK_SVG = ${JSON.stringify(WORDMARK_SVG)}
const VERSION = ${JSON.stringify(VERSION)}
${js}
return attach
}
return { name: PKG, inject: ['slots', 'theme', 'locale'], apply }
  },
})
`
/* This directory is the one the desktop profile links to, and a client.js that fails to load takes the whole
   app down to DSH's failure page. So: compile it (and the boot script the host half serves) first, keep the
   old file on any error, and replace it in one rename so the hot reloader never reads a half-written file. */
try {
  new vm.Script(out, { filename: 'client.js' })
  for (const skin of SKINS) {
    const boot = path.join(skin.dir, 'boot', 'boot.js')
    if (fs.existsSync(boot)) new vm.Script(`(function(CONF){${read(boot)}\n})({})`, { filename: `skins/${skin.id}/boot/boot.js` })
  }
} catch (error) {
  console.error(`build aborted, client.js left as it was:\n${error.stack.split('\n').slice(0, 5).join('\n')}`)
  process.exit(1)
}
const tmp = path.join(root, '.client.js.tmp')
fs.writeFileSync(tmp, out)
fs.renameSync(tmp, path.join(root, 'client.js'))
const unused = Object.keys(SELECTORS).filter((k) => !used.has(k) && !Object.values(CONTEXTS).includes(k))
console.log(`client.js ${Math.round(Buffer.byteLength(out) / 1024)}KB · css ${Math.round(css.length / 1024)}KB · ${Object.keys(SELECTORS).length} selectors · ${refs.size} semantic targets` + (unused.length ? ` · ${unused.length} not referenced yet` + (process.argv.includes('-v') ? `: ${unused.join(', ')}` : '') : ''))
