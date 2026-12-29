/* Settings dialog script half (CSS: css/06-settings.css).
   - EN codes on the nav cells (data-rl-code), the lime cursor position (--rl-nav-y on the panel)
   - FILE NUMBER: CFG-00N on the header
   - the section block (card + typed title + DSH's own intro line) and the nav foot sticker,
     both small nodes added next to DSH's own nodes */

const SECTION_META = {
  账号: ['AC', 'CT', 'ACCOUNT SECTION', '身份、余额与登录状态'],
  账号与余额: ['AC', 'CT', 'ACCOUNT SECTION', '身份、余额与登录状态'],
  Account: ['AC', 'CT', 'ACCOUNT SECTION'],
  通用设置: ['GE', 'NR', 'GENERAL SECTION', '权限、外观、字号与会话行为'],
  General: ['GE', 'NR', 'GENERAL SECTION'],
  远程连接: ['RE', 'MT', 'REMOTE ACCESS'],
  'Remote access': ['RE', 'MT', 'REMOTE ACCESS'],
  模型: ['MO', 'DL', 'MODELS SECTION'],
  Models: ['MO', 'DL', 'MODELS SECTION'],
  网络代理: ['PR', 'XY', 'PROXY SECTION', '本地代理与连接状态'],
  'Network proxy': ['PR', 'XY', 'PROXY SECTION'],
  'Agent 预设': ['AG', 'NT', 'AGENT PRESETS'],
  'Agent presets': ['AG', 'NT', 'AGENT PRESETS'],
  会话模式: ['MO', 'DE', 'SESSION MODES'],
  'Session modes': ['MO', 'DE', 'SESSION MODES'],
  浏览器: ['BR', 'WS', 'BROWSER SECTION', '浏览器引擎、侧栏桥接与智能体权限'],
  Browser: ['BR', 'WS', 'BROWSER SECTION', 'Browser engine, sidebar bridge and agent permissions'],
  主题皮肤: ['SK', 'IN', 'SKIN SECTION', '明日方舟阵营皮肤 · 本插件'],
  'Theme Skins': ['SK', 'IN', 'SKIN SECTION', 'Arknights faction skins · this plugin'],
}
const MINI_INF = `<svg viewBox="60 70 970 455" aria-hidden="true"><path class="loop" d="${INF_PATH}"/></svg>`

feature('settings', () => {
  let panel = null
  let lastLabel = ''
  let typing = 0 // -1 once disposed
  let queued = false
  /* Our own writes (data-rl-* attributes, the decorations' text) must not wake decorate() again: a text
     write inside the panel is a childList mutation, and re-running on it looped at frame rate. */
  const ours = (n) => (n.nodeType === 1 ? n : n.parentElement)?.closest?.('.rl-sblock, .rl-xfoot')
  const panelMo = new MutationObserver((records) => {
    if (records.every((r) => (r.type === 'attributes' && r.attributeName.startsWith('data-rl')) || ours(r.target))) return
    schedule()
  })

  /* Typed title; the element's data-target is the truth, so a newer section always wins a race. */
  async function typeTitle(el, text) {
    el.dataset.target = text
    if (isStill()) return void (el.textContent = text)
    el.textContent = ''
    for (let i = 1; i <= text.length; i++) {
      if (el.dataset.target !== text || typing < 0) return
      el.textContent = text.slice(0, i)
      await new Promise((r) => setTimeout(r, 1000 / 22))
    }
  }

  // Browser dropdowns are absolute children of a scrollable settings column.
  // Measure the open menu only. Never move the button or steal keyboard focus.
  let menu = null
  let menuHost = null
  function fitMenu() {
    if (!menu?.isConnected) return
    const host = menuHost
    const trigger = menu.parentElement?.querySelector('.dsh-bb-dd-btn')
    if (!host || !trigger) return
    const frame = host.getBoundingClientRect()
    const button = trigger.getBoundingClientRect()
    const below = Math.min(window.innerHeight, frame.bottom) - button.bottom - 8
    const above = button.top - Math.max(0, frame.top) - 8
    const flip = below < menu.scrollHeight + 2 && above > below
    menu.toggleAttribute('data-rl-above', flip)
    menu.style.setProperty('--rl-dd-room', Math.max(0, Math.floor(flip ? above : below)) + 'px')
    const row = menu.querySelector('[data-active="true"]')
    if (row) {
      const delta = row.offsetTop - menu.scrollTop
      if (delta < 0) menu.scrollTop += delta
      else if (delta + row.offsetHeight > menu.clientHeight) menu.scrollTop += delta + row.offsetHeight - menu.clientHeight
    }
  }
  const menuObserver = new MutationObserver(fitMenu)
  function watchMenu(next) {
    if (menu !== next) {
      menuObserver.disconnect()
      menu?.removeAttribute('data-rl-above')
      menu?.style.removeProperty('--rl-dd-room')
      menuHost?.removeEventListener('scroll', fitMenu)
      menuHost = next?.closest(sel('settings.options')) || null
      menu = next
      if (menu) {
        menuObserver.observe(menu, { subtree: true, attributes: true, attributeFilter: ['data-active'] })
        menuHost?.addEventListener('scroll', fitMenu, { passive: true })
      }
    }
    fitMenu()
  }

  function decorate() {
    queued = false
    if (typing < 0) return
    /* Not the closing clone (motion.js (i)): that one is on its way out. */
    let p = $1('settings.panel')
    if (p?.closest('[data-rl-ghost]')) p = null
    if (p !== panel) {
      panelMo.disconnect()
      panel = p
      lastLabel = ''
      if (panel) panelMo.observe(panel, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-current'] })
    }
    watchMenu(panel?.querySelector('.dsh-bb-settings .dsh-bb-dd-list') || null)
    if (!panel) return
    const cells = $all('settings.navCell', panel)
    let index = 0
    let label = ''
    cells.forEach((cell, i) => {
      const text = $1('settings.navLabel', cell)?.textContent.trim() || ''
      const meta = SECTION_META[text]
      const code = meta ? meta[0] + meta[1] : ''
      if (code && cell.dataset.rlCode !== code) cell.dataset.rlCode = code
      if (!code && cell.dataset.rlCode) delete cell.dataset.rlCode
      if (cell.matches(sel('settings.navActive'))) {
        index = i
        label = text
      }
    })
    const active = cells[index]
    if (active) {
      const pr = panel.getBoundingClientRect()
      const ar = active.getBoundingClientRect()
      const y = (ar.top + ar.height / 2 - pr.top).toFixed(1) + 'px'
      if (panel.style.getPropertyValue('--rl-nav-y') !== y) panel.style.setProperty('--rl-nav-y', y)
    }
    const meta = SECTION_META[label] || ['SE', 'CT', 'SECTION']
    const header = $1('settings.header', panel)
    const fno = 'CFG-' + String(index + 1).padStart(3, '0')
    if (header && header.dataset.rlFno !== fno) header.dataset.rlFno = fno

    /* Nav foot: section line, access line, sticker. */
    const nav = $1('settings.nav', panel)
    let foot = nav && nav.querySelector(':scope > .rl-xfoot')
    if (nav && !foot) {
      foot = document.createElement('div')
      foot.className = 'rl-xfoot'
      foot.setAttribute('aria-hidden', 'true')
      foot.innerHTML = `<div class="sect"></div><div class="acc">[ ADMIN ACCESS ]</div><div class="rl-sticker"><span>RHINE LAB LLC</span><b>NO.001</b>${MINI_INF}</div>`
      nav.appendChild(foot)
    }
    const sect = foot?.querySelector('.sect')
    if (sect && sect.textContent !== meta[2]) sect.textContent = meta[2]

    /* Section block at the top of the options. */
    const opts = $1('settings.options', panel)
    if (!opts || !label) return
    if (label !== lastLabel) opts.scrollTop = 0
    let block = opts.querySelector(':scope > .rl-sblock')
    if (!block) {
      block = document.createElement('div')
      block.className = 'rl-sblock'
      block.innerHTML = `<div class="rl-scard" aria-hidden="true"><span class="tab">SECTION</span><i class="led"></i><div class="logo"><span class="a"></span>${MINI_INF}<span class="b"></span></div><div class="full"></div></div>
        <div class="rl-stitle"><h2></h2><p></p></div><i class="rl-srule"></i>`
      opts.prepend(block)
      lastLabel = ''
    } else if (opts.firstElementChild !== block) opts.prepend(block)
    /* DSH's own intro line wins over the fallback description. */
    const section = $1('settings.sectionRoot', opts)
    // Some sections add a header container or another factory. Only replace a matching page title.
    const title = section?.querySelector('h2, h3')
    const heading = title?.textContent.trim() === label ? title : null
    const intro = heading?.nextElementSibling?.matches('p:not([role]):not(:has(a,button,input))') ? heading.nextElementSibling : null
    const box = heading?.parentElement
    const replaceBox = box?.matches(sel('settings.sectionHeader')) && box.children.length === (intro ? 2 : 1)
    const hide = replaceBox ? [box] : [heading, intro].filter(Boolean)
    for (const node of opts.querySelectorAll('[data-rl-heading]')) if (!hide.includes(node)) node.removeAttribute('data-rl-heading')
    for (const node of hide) node.toggleAttribute('data-rl-heading', true)
    const desc = intro?.textContent.trim() || meta[3] || ''
    const p2 = block.querySelector('.rl-stitle p')
    if (p2.textContent !== desc) p2.textContent = desc
    const h2 = block.querySelector('h2')
    if (label !== lastLabel || h2.dataset.target !== label) {
      lastLabel = label
      block.querySelector('.a').textContent = meta[0]
      block.querySelector('.b').textContent = meta[1]
      block.querySelector('.full').textContent = meta[2]
      block.classList.remove('in')
      void block.offsetWidth
      block.classList.add('in')
      typeTitle(h2, label)
    }
  }
  const schedule = () => {
    if (!queued) {
      queued = true
      requestAnimationFrame(decorate)
    }
  }

  const finishLayout = (e) => {
    if (e.target === panel) schedule()
  }
  document.addEventListener('animationend', finishLayout)
  const bodyMo = new MutationObserver(schedule)
  bodyMo.observe(document.body, { childList: true })
  schedule()
  window.addEventListener('resize', schedule)
  return () => {
    document.removeEventListener('animationend', finishLayout)
    bodyMo.disconnect()
    panelMo.disconnect()
    window.removeEventListener('resize', schedule)
    watchMenu(null)
    typing = -1
    if (panel) {
      panel.style.removeProperty('--rl-nav-y')
      for (const cell of $all('settings.navCell', panel)) delete cell.dataset.rlCode
      $1('settings.header', panel)?.removeAttribute('data-rl-fno')
    }
    document.querySelectorAll('[data-rl-heading]').forEach(n => n.removeAttribute('data-rl-heading'))
    document.querySelectorAll('.rl-sblock, .rl-xfoot').forEach((n) => n.remove())
  }
})
