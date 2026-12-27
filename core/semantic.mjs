const QUALIFIED = /^rl:([a-z0-9-]+\/[A-Za-z][\w-]*)\.([A-Za-z]\w*)$/
const HASHED = /^(_[0-9][\w-]{5}|[\w-]{6})_([A-Za-z]\w*)$/
const CLASS_ATTR = /\[class~="([^"]+)"\]/g
const CLASS_TOKEN = /\.((?:\\[0-9a-fA-F]{1,6}[ \t]?|\\[^0-9a-fA-F]|[\w-])+)/g

const shortPackage = (name) => name.replace(/^@[^/]+\//, '').replace(/^dsh-(?:client-)?/, '')
export const moduleKey = (plugin, cssPath) => shortPackage(plugin) + '/' + cssPath.slice(cssPath.lastIndexOf('/') + 1, -'.module.css'.length)
const unescapeCss = (text) => text.replace(/\\([0-9a-fA-F]{1,6})[ \t]?|\\(.)/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch))

export function isHashedClass(value) {
  return HASHED.test(unescapeCss(value))
}

export function classesIn(text) {
  const out = []
  for (const [, value] of text.matchAll(CLASS_ATTR)) {
    const match = QUALIFIED.exec(value)
    out.push({ value, module: match?.[1] ?? null, part: match?.[2] ?? null, ref: match ? match[1] + '.' + match[2] : null })
  }
  return out
}

export function targetsIn(sources) {
  const out = new Map()
  for (const { where, text } of sources) {
    for (const { ref } of classesIn(text)) {
      if (!ref) continue
      let places = out.get(ref)
      if (!places) out.set(ref, (places = []))
      if (!places.includes(where)) places.push(where)
    }
  }
  return out
}

export function resolveTargets(sheets, targets, cache) {
  const wanted = new Set([...targets].map((ref) => ref.slice(0, ref.indexOf('.'))))
  const modules = new Map()
  for (const sheet of sheets) {
    const { plugin, cssPath, cssText } = sheet
    const name = moduleKey(plugin, cssPath)
    if (!wanted.has(name)) continue
    let parts = cache?.get(sheet)
    if (!parts) {
      parts = new Map()
      for (const [, raw] of cssText.matchAll(CLASS_TOKEN)) {
        const token = raw.includes('\\') ? unescapeCss(raw) : raw
        const match = HASHED.exec(token)
        if (!match) continue
        const part = match[2]
        let set = parts.get(part)
        if (!set) parts.set(part, (set = new Set()))
        set.add(token)
      }
      cache?.set(sheet, parts)
    }
    let merged = modules.get(name)
    if (!merged) modules.set(name, (merged = new Map()))
    for (const [part, tokens] of parts) {
      let set = merged.get(part)
      if (!set) merged.set(part, (set = new Set()))
      for (const token of tokens) set.add(token)
    }
  }
  const resolved = new Map()
  const pending = []
  const stale = []
  const ambiguous = new Map()
  for (const ref of targets) {
    const dot = ref.indexOf('.')
    const parts = modules.get(ref.slice(0, dot))
    if (!parts) { pending.push(ref); continue }
    const set = parts.get(ref.slice(dot + 1))
    if (!set) stale.push(ref)
    else if (set.size > 1) ambiguous.set(ref, [...set].sort())
    else resolved.set(ref, [...set][0])
  }
  return { resolved, pending, stale, ambiguous }
}

export function fillTargets(text, tokens, escape) {
  return text.replace(CLASS_ATTR, (whole, value) => {
    const match = QUALIFIED.exec(value)
    if (!match) return whole
    const token = tokens.get(match[1] + '.' + match[2])
    if (escape) return '.' + escape(token || value)
    return token ? '[class~="' + token + '"]' : whole
  })
}
