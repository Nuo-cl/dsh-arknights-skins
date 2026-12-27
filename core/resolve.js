/* DSH CSS Modules scope every local class as <build-hash>_<part>. The hash is a build
   artifact that changes with every DSH release; the part name belongs to the component.
   Skin sources never contain a hash. They name a target [class~="rl:package/Sheet.part"],
   where package is the DSH package (ui-primitives) and Sheet its stylesheet file name
   (Modal.module.css → Modal). At runtime this resolver reads the DSH stylesheets already
   loaded in the page and fills in the real tokens for the running build, so one skin build
   follows every DSH build. It runs again whenever DSH adds or replaces a stylesheet. */
const sheetCache = new WeakMap()
function liveSheets(document, ownPackage, wanted) {
  const sheets = []
  for (const sheet of document.styleSheets) {
    const { plugin, path } = sheet.ownerNode?.dataset || {}
    if (!plugin || !path || plugin === ownPackage || !path.endsWith('.module.css') || !wanted.has(moduleKey(plugin, path))) continue
    let entry = sheetCache.get(sheet)
    if (!entry) {
      const selectors = []
      const walk = (rules) => {
        for (const r of rules) {
          if (r.cssRules) walk(r.cssRules)
          if (r.selectorText) selectors.push(r.selectorText)
        }
      }
      try { walk(sheet.cssRules) } catch { continue }
      entry = { plugin, cssPath: path, cssText: selectors.join('\n') }
      sheetCache.set(sheet, entry)
    }
    sheets.push(entry)
  }
  return sheets
}
/* Resolve the skin's semantic targets against the DSH build that is actually on the page. */
const resolver = (() => {
  const TEMPLATES = Object.fromEntries(Object.entries(SELECTORS).map(([k, v]) => [k, v.s]))
  const TARGETS = Object.fromEntries(Object.entries(TEMPLATES).map(([name, text]) => [name, [...targetsIn([{ where: 'selector ' + name, text }]).keys()]]))
  const USED = new Set([...Object.values(TARGETS).flat(), ...targetsIn([{ where: 'skin css', text: SKIN_CSS }]).keys()])
  const WANTED = new Set([...USED].map((ref) => ref.slice(0, ref.indexOf('.'))))
  const parsedSheets = new WeakMap()
  let resolved = new Map()
  let report = { pending: [], stale: [], ambiguous: [] }
  let cssText = ''
  let initialized = false
  let views = new Map()
  const listeners = new Set()

  function rebuildViews() {
    const stale = new Set(report.stale)
    const ambiguous = new Set(report.ambiguous)
    views = new Map(Object.entries(TEMPLATES).map(([name, template]) => [name, {
      text: fillTargets(template, resolved),
      blocked: TARGETS[name].filter((ref) => !resolved.has(ref)).map((ref) => ({
        ref,
        status: stale.has(ref) ? 'stale' : ambiguous.has(ref) ? 'ambiguous' : 'pending',
      })),
    }]))
  }
  rebuildViews()

  function run() {
    const result = resolveTargets(liveSheets(document, PKG, WANTED), USED, parsedSheets)
    const next = result.resolved
    const nextReport = { pending: result.pending, stale: result.stale, ambiguous: [...result.ambiguous.keys()] }
    const tokensChanged = !initialized || next.size !== resolved.size || [...next].some(([k, v]) => resolved.get(k) !== v)
    const stateChanged = tokensChanged || JSON.stringify(nextReport) !== JSON.stringify(report)
    report = nextReport
    if (tokensChanged) {
      resolved = next
      cssText = fillTargets(SKIN_CSS, resolved, CSS.escape)
    }
    if (stateChanged) rebuildViews()
    initialized = true
    const css = tokensChanged ? cssText : null
    if (stateChanged) {
      for (const listener of [...listeners]) {
        try { listener() } catch (err) { console.error('[rhine-os] resolver listener failed', err) }
      }
    }
    return { css, stateChanged }
  }

  const state = () => ({ resolved: Object.fromEntries(resolved), pending: [...report.pending], stale: [...report.stale], ambiguous: [...report.ambiguous] })
  window.__rhineResolved = state
  function subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  function dispose() {
    if (window.__rhineResolved === state) delete window.__rhineResolved
  }
  // A fresh mount needs the complete stylesheet even if no tokens changed.
  function cssForMount() {
    run()
    return cssText
  }
  return { dispose, run, cssForMount, selector: (name) => views.get(name), state, subscribe }
})()