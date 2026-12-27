/* Document effects live until Cordis disposal or a renderer remount.
   Theme changes only stop and restart the currently active features. */
function whileActive(start) {
  let stop = null
  const sync = () => {
    if (isActive() && !stop) stop = start() || (() => {})
    else if (!isActive() && stop) {
      stop()
      stop = null
    }
  }
  sync()
  const off = store.subscribe(sync)
  return () => {
    off()
    stop?.()
    stop = null
  }
}

function* attach(ctx) {
  yield ambient.dispose
  yield resolver.dispose
  yield ctx.locale.register(NS, { zh: ZH, en: EN })
  const t = ctx.locale.bind(NS)
  const theme = ctx.theme

  // Appearance remains owned by DSH across enable, disable and reload.
  const api = {
    enable() {
      store.set({ active: SKIN_ID })
    },
    disable() {
      store.set({ active: null })
    },
    set: (patch) => store.set(patch),
  }

  /* Tokens, stylesheet and the body marker. */
  yield whileActive(() => {
    /* Resolve semantic class targets (core/resolve.js): now, and again when DSH adds stylesheets. */
    const initialCss = resolver.cssForMount()
    /* Gated blocks (splitGates, core.js): each in its own sheet, media "not all" unless its condition holds. */
    const GATES = {
      booting: () => document.documentElement.classList.contains('rl-booting'),
      still: () => document.body.hasAttribute('data-rl-still'),
    }
    let gateTags = []
    const syncGates = () => {
      for (const tag of gateTags) {
        const media = GATES[tag.dataset.gate]?.() ? 'all' : 'not all'
        if (tag.media !== media) tag.media = media
      }
    }
    const installCss = (css) => {
      const { main, gates } = splitGates(css)
      const offMain = installStyle('rhine-os/style', main)
      const offGates = Object.entries(gates).map(([name, text]) => installStyle('rhine-os/gate-' + name, text))
      gateTags = Object.keys(gates).map((name) => document.getElementById('rhine-os/gate-' + name))
      for (const tag of gateTags) tag.dataset.gate = tag.id.slice('rhine-os/gate-'.length)
      syncGates()
      return () => {
        offMain()
        offGates.forEach((off) => off())
        gateTags = []
      }
    }
    let offCss = installCss(initialCss)
    const htmlMo = new MutationObserver(syncGates)
    htmlMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    let pending = 0
    const sheets = new MutationObserver(records => {
      const externalSheet = node => node?.nodeType === 1 && node.matches('style, link[rel="stylesheet"]') && node.dataset.plugin !== PKG
      const touched = records.some(r => externalSheet(r.target) || externalSheet(r.target.parentElement)
        || [...r.addedNodes, ...r.removedNodes].some(externalSheet))
      if (!touched) return
      clearTimeout(pending)
      pending = setTimeout(() => {
        const { css } = resolver.run()
        if (css !== null) {
          offCss()
          offCss = installCss(css)
        }
      }, 250)
    })
    sheets.observe(document.head, { childList: true, characterData: true, subtree: true })
    const skin = activeSkin()
    const offTokens = theme.overrideTokens(PKG, SKIN_DEFS[skin].tokens)
    document.body.dataset.dshSkin = skin
    const syncPreferences = () => {
      if (store.get().still) document.body.dataset.rlStill = ''
      else delete document.body.dataset.rlStill
      document.body.toggleAttribute('data-rl-keep-rail', store.get().keepRail)
      syncGates()
    }
    syncPreferences()
    const offPreferences = store.subscribe(syncPreferences)
    return () => {
      sheets.disconnect()
      htmlMo.disconnect()
      clearTimeout(pending)
      offPreferences()
      delete document.body.dataset.rlStill
      document.body.removeAttribute('data-rl-keep-rail')
      offTokens()
      offCss()
      delete document.body.dataset.dshSkin
    }
  })

  /* Page scripts and the selector self-check. */
  yield whileActive(() => {
    const stops = [selfCheck.start()]
    const skin = activeSkin()
    for (const f of FEATURES) {
      if (f.skin && f.skin !== skin) continue
      try {
        const stop = f.start({ ctx, t, api })
        if (stop) stops.push(stop)
      } catch (err) {
        console.error(`[rhine-os] feature ${f.id} failed`, err)
      }
    }
    /* Each feature's disposer on its own: one that throws must not leave the rest running. */
    return () =>
      stops.reverse().forEach((stop) => {
        try {
          stop()
        } catch (err) {
          console.error('[rhine-os] feature cleanup failed', err)
        }
      })
  })

  /* Slot occupants (brand pieces etc.) mount only while the skin and its decoration are on. */
  yield ctx.effect(() => {
    let disposers = []
    let mounted = false
    const sync = () => {
      const want = isActive() && store.get().decor
      if (want === mounted) return
      mounted = want
      if (want) disposers = SLOTS.filter(([, , , skin]) => !skin || skin === activeSkin()).map(([slot, options, Component]) => ctx.slots.inject(slot, () => ctx.slots.register(options, Component)))
      else {
        disposers.forEach((d) => d())
        disposers = []
      }
    }
    sync()
    const off = store.subscribe(sync)
    return () => {
      off()
      disposers.forEach((d) => d())
    }
  }, 'rhine-os: slots')

  /* The settings page's own sheet stays on even while the skin is off. */
  yield installStyle('rhine-os/page', FONT_CSS + PAGE_CSS)

  yield ctx.slots.inject('settings.section', () =>
    ctx.slots.register(
      { name: 'settings.section', id: 'arknights-skins', order: 70, label: () => t('nav'), locale: NS, inject: () => ({ t, api }) },
      SettingsPage,
    ),
  )
}
