import fs from 'node:fs'
import path from 'node:path'

const REGISTRY = /"([^"]+\.module\.css)":\{text:context=>`([\s\S]*?)`\}/g
const SIMPLE_ESCAPES = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' }

function cookTemplate(raw) {
  let out = ''
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch !== '\\') { out += ch; continue }
    const next = raw[++i]
    if (next === undefined) break
    if (next === '\n') continue
    if (next === '\r') { if (raw[i + 1] === '\n') i++; continue }
    if (Object.hasOwn(SIMPLE_ESCAPES, next)) { out += SIMPLE_ESCAPES[next]; continue }
    if (next === 'x') { out += String.fromCharCode(parseInt(raw.slice(i + 1, i + 3), 16)); i += 2; continue }
    if (next === 'u') {
      if (raw[i + 1] === '{') {
        const end = raw.indexOf('}', i + 2)
        out += String.fromCodePoint(parseInt(raw.slice(i + 2, end), 16))
        i = end
      } else {
        out += String.fromCharCode(parseInt(raw.slice(i + 1, i + 5), 16))
        i += 4
      }
      continue
    }
    out += next
  }
  return out
}

const hasPackages = (dir) => fs.existsSync(dir) && fs.statSync(dir).isDirectory() && fs.readdirSync(dir).some((name) => name.startsWith('dsh-client-ui-'))

export function installedInventory(arg) {
  const packages = [arg, path.join(arg, 'node_modules', '@deepseek-ai'), path.join(arg, 'node_modules', '@deepseek-ai', 'dsh', 'node_modules', '@deepseek-ai')].find(hasPackages)
  if (!packages) return null
  const sheets = []
  for (const plugin of fs.readdirSync(packages).sort()) {
    const lib = path.join(packages, plugin, 'lib')
    if (!fs.existsSync(lib)) continue
    for (const file of fs.readdirSync(lib).filter((name) => name.endsWith('.js')).sort()) {
      const source = fs.readFileSync(path.join(lib, file), 'utf8')
      if (!source.includes('.module.css')) continue
      for (const [, cssPath, css] of source.matchAll(REGISTRY)) sheets.push({ plugin, cssPath, cssText: cookTemplate(css) })
    }
  }
  return { packages, sheets }
}
