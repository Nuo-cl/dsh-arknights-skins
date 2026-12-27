/* RHINE OS boot overlay, script half (CSS: boot.css).
   Injected by index.js as a body `script` row: on the web it runs right after <body> opens, before
   DSH's entry module; on the desktop it runs when the preload hands the rows over (DSH's boot card
   may already be up; boot.css hides it). Plain browser script: no modules, no skin code.
   index.js prepends `var CONF = { css }`.

   DSH is watched through its own boot card ([data-dsh-boot]):
     spinner --dsh-boot-arc 72°→288°   real plugin progress
     card without spinner              failed (its items are listed in our WARNING)
     #root filled, card gone           mounted
   The sequence holds at START PROCESSING until DSH has mounted, then authorises and exits.
   The overlay hangs off <html>, not <body>: a DSH chat rule (`:not(…:is(:empty, :has(> …:empty)))`)
   matches nearly every element, so any change among body's children restyles the whole page.
   One sequence, always played in full (SPEED × the design's timing); only Esc skips.
   Dev: ?rl-boot=full | still | fail | off. Replay later: __rhineBoot.play(). */
;(function () {
  'use strict'
  if (window.__rhineBoot) return
  var STATE_KEY = 'dsh.arknights-skins.state.v1'
  var CAP_MS = 20000
  /* The design's full sequence runs at this speed (waits / SPEED, typing × SPEED; boot.css reads --k = 1 / SPEED). */
  var SPEED = 1.5
  var T = function (ms) { return ms / SPEED }
  var C = function (cps) { return cps * SPEED }
  var html = document.documentElement
  var store = function (k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k)
      localStorage.setItem(k, v)
    } catch (e) {}
    return null
  }
  var st = {}
  try { st = JSON.parse(store(STATE_KEY) || '{}') || {} } catch (e) {}
  var forced = new URLSearchParams(location.search).get('rl-boot')
  var operator = 'OPERATOR'

  var INF = 'M527.5 297L656.3 176A166 166 0 1 1 656.3 418L398.7 176A166 166 0 1 0 398.7 418Z'
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms) }) }
  var ABORT = {}
  var $ = function (s, r) { return (r || root).querySelector(s) }

  function infinity() {
    var letters = 'RHINE·LAB'.split('')
    var word = letters.map(function (ch, i) {
      var x = 146 + i * 96
      return ch === '·' ? '<circle class="sign" cx="' + x + '" cy="603" r="6.5"/>' : '<text class="word" x="' + x + '" y="617" text-anchor="middle">' + ch + '</text>'
    }).join('')
    return '<svg class="inf" viewBox="60 70 970 570" aria-hidden="true"><path class="loop" pathLength="1000" d="' + INF + '"/>' +
      '<path class="sign" d="M279.5 225h46v48h47v46h-47v48h-46v-48h-47v-46h47z"/><rect class="sign" x="701" y="275" width="128" height="46"/>' + word + '</svg>'
  }
  function helix(x, y, len, amp, period, angle, rungs) {
    var pts = function (ph) {
      var d = ''
      for (var s = 0; s <= len; s += 6) d += (s ? 'L' : 'M') + s.toFixed(1) + ' ' + (amp * Math.sin((s / period) * 2 * Math.PI + ph)).toFixed(1)
      return d
    }
    var r = ''
    for (var i = 0; i < rungs; i++) {
      var s = (i + 0.5) * (len / rungs)
      r += 'M' + s.toFixed(1) + ' ' + (amp * Math.sin((s / period) * 2 * Math.PI)).toFixed(1) + 'L' + s.toFixed(1) + ' ' + (amp * Math.sin((s / period) * 2 * Math.PI + Math.PI)).toFixed(1)
    }
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ')"><path d="' + pts(0) + '"/><path d="' + pts(Math.PI) + '"/><path d="' + r + '" stroke-width="1"/></g>'
  }

  /* ── DSH's side ── */
  var simulated = 0
  function probe() {
    var card = document.querySelector('[data-dsh-boot]')
    if (forced === 'fail' && simulated && performance.now() - simulated > 380) {
      return { phase: 'failed', title: 'Failed to load plugins', items: ['dsh-arknights-skins'], error: 'web boot: 1 entry did not activate\ndsh-arknights-skins: import failed (simulated with ?rl-boot=fail)' }
    }
    if (card) {
      var spin = card.querySelector('[data-dsh-boot-spinner]')
      if (spin) {
        var arc = parseFloat(spin.style.getPropertyValue('--dsh-boot-arc'))
        return { phase: 'loading', k: isNaN(arc) ? 0 : Math.max(0, Math.min(1, (arc - 72) / 216)) }
      }
      /* The card renders its failure as wordmark + a list: title, failed entries, then the error. */
      var box = card.firstElementChild && card.firstElementChild.lastElementChild
      var rows = box ? Array.prototype.map.call(box.children, function (c) { return c.textContent.trim() }) : []
      var items = rows.slice(1).filter(function (t) { return t.indexOf('\n') < 0 && t.length < 90 })
      var errs = rows.slice(1).filter(function (t) { return items.indexOf(t) < 0 })
      return { phase: 'failed', title: rows[0] || 'Failed to load plugins', items: items, error: errs.join('\n') }
    }
    var app = document.getElementById('root')
    if (app && app.childElementCount > 0) return { phase: 'mounted', k: 1 }
    return { phase: 'wait', k: 0 }
  }
  function total() {
    var b = window.__DSH_BOOT__
    return (b && b.entries && b.entries.length) || 0
  }
  function version() {
    var b = window.__DSH_BOOT__
    return (b && b.release && b.release.version) || ''
  }

  /* ── Overlay ── */
  /* host: the #rl-boot box on <html>; root: the overlay (.b) inside its shadow root, so the sequence's
     DOM changes never reach the document's :has() rules (see boot.css). */
  var host, root, logo, loop, letters, ring, auth, wel, line, cnt, status, warn, flash
  var run = 0, flowRAF = 0, still = false, exiting = false, failing = false, t0 = 0

  function build(dark) {
    host = document.createElement('div')
    host.id = 'rl-boot'
    host.setAttribute('aria-hidden', 'true')
    var shadow = host.attachShadow({ mode: 'open' })
    var style = document.createElement('style')
    style.textContent = (typeof CONF !== 'undefined' && CONF.css) || ''
    root = document.createElement('div')
    root.className = 'b'
    if (dark) root.classList.add('dk')
    shadow.append(style, root)
    root.innerHTML =
      '<svg class="ghost"></svg>' +
      '<div class="lock"><div class="lockup"><span class="l1">RHINE LAB</span><span class="l2"><span>SYNTHESIZE</span><span>INFORMATION</span></span><span class="l3"><span>AGENT</span><b>OS</b></span></div></div>' +
      '<span class="ver"></span><span class="pw">POWERED BY <b>RHINE LAB</b></span>' +
      '<div class="access"></div><div class="logo">' + infinity() + '</div>' +
      '<div class="status"><span class="bl"></span><span class="cnt"></span></div>' +
      '<svg class="ring" viewBox="-210 -210 420 420"></svg><div class="auth"></div><div class="wel"></div>' +
      '<div class="warn"><svg class="tri" viewBox="0 0 22 20"><path d="M11 1.5L21 18.5H1z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 7v6M11 15.2v1.4" stroke="currentColor" stroke-width="1.8"/></svg>' +
      '<div class="bar">WARNING</div><ul></ul>' +
      '<div class="acts"><button class="btn pri" data-b="retry">重试<span class="en">RETRY</span></button><button class="btn" data-b="dismiss">关闭遮罩<span class="en">DISMISS</span></button></div></div>' +
      '<span class="skip">ESC · SKIP</span><div class="flash"></div>'
    logo = $('.logo'); loop = $('.loop', logo); letters = logo.querySelectorAll('.word')
    ring = $('.ring'); auth = $('.auth'); wel = $('.wel'); status = $('.status'); line = $('.bl'); cnt = $('.cnt'); warn = $('.warn'); flash = $('.flash')
    html.appendChild(host)
    ghost()
    root.style.setProperty('--k', String(1 / SPEED))
    /* Only the ESC · SKIP label itself skips by pointer. */
    $('.skip').addEventListener('pointerdown', skip)
    warn.addEventListener('click', function (e) {
      var b = e.target.closest('[data-b]')
      if (!b) return
      if (b.dataset.b === 'retry') location.reload()
      else exit('reveal')
    })
  }

  function ghost() {
    var w = innerWidth, h = innerHeight, g = $('.ghost')
    g.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
    g.innerHTML =
      '<g transform="translate(' + -w * 0.08 + ' ' + h * 0.08 + ') scale(.9) rotate(-6 527 297)"><path class="outline" d="' + INF + '"/><path class="knock" d="' + INF + '"/></g>' +
      '<g transform="translate(' + w * 0.62 + ' ' + h * 0.55 + ') scale(.7) rotate(8 527 297)"><path class="outline" d="' + INF + '"/><path class="knock" d="' + INF + '"/></g>' +
      helix(w - 110, -40, h + 80, 40, 320, 90, 16)
  }


  function reset() {
    /* win: the desktop's Windows caption strip (the shadow tree cannot see html[data-windows-titlebar]). */
    // A finished fill-forwards fade from the previous run must not hide the replay.
    root.getAnimations().forEach(function (animation) { animation.cancel() })
    flash.getAnimations().forEach(function (animation) { animation.cancel() })
    root.className = 'b on' + (root.classList.contains('dk') ? ' dk' : '') + (html.hasAttribute('data-windows-titlebar') ? ' win' : '')
    $('.access').textContent = ''
    logo.className = 'logo'; logo.style.opacity = 1
    loop.style.transition = 'none'; loop.style.strokeDashoffset = 1000; loop.style.strokeDasharray = ''
    letters.forEach(function (l) { l.style.opacity = 0 })
    line.textContent = ''; cnt.textContent = ''; status.style.opacity = 1
    ring.innerHTML = ''; ring.classList.remove('shrink'); ring.style.opacity = 1
    auth.innerHTML = ''; auth.className = 'auth'; auth.style.opacity = 1
    wel.innerHTML = ''; warn.classList.remove('on'); flash.style.opacity = 0
    cancelAnimationFrame(flowRAF)
  }

  /* ── Steps (each await re-checks that this run is still the live one) ── */
  function chk(id) { if (id !== run) throw ABORT }
  async function wait(id, ms) { await sleep(ms); chk(id) }
  async function ty(id, el, text, cps, bullets) {
    var pre = bullets ? '• ' : '', post = bullets ? ' •' : ''
    for (var i = 0; i <= text.length; i++) {
      chk(id)
      el.textContent = pre + text.slice(0, i)
      await sleep(1000 / cps)
    }
    chk(id)
    el.textContent = pre + text + post
  }
  async function drawLogo(id, dur) {
    loop.getBoundingClientRect()
    loop.style.transition = 'stroke-dashoffset ' + dur + 'ms cubic-bezier(.65,0,.35,1)'
    loop.style.strokeDashoffset = 0
    await wait(id, dur * 0.8)
    logo.classList.add('drawn')
    for (var i = 0; i < letters.length; i++) {
      letters[i].style.opacity = 1
      await wait(id, dur / 16)
    }
  }
  /* The ∞ keeps flowing (one gap travelling the loop) while DSH loads. */
  function flowGap() {
    loop.style.transition = 'none'; logo.classList.add('flow')
    var off = 929.7, last = performance.now()
    var step = function (t) {
      off += (t - last) * (1000 / 2600); last = t
      loop.style.strokeDashoffset = off
      flowRAF = requestAnimationFrame(step)
    }
    flowRAF = requestAnimationFrame(step)
  }
  function count(k) {
    var n = total()
    cnt.textContent = n
      ? 'PLUGINS · ' + String(Math.round(k * n)).padStart(2, '0') + ' / ' + n + ' ACTIVE'
      : 'PLUGINS · ' + String(Math.round(k * 100)).padStart(2, '0') + '% ACTIVE'
  }
  /* Holds here until DSH has mounted: the count follows the real progress, never faster than `span`. */
  async function processing(id, span) {
    var ts = performance.now(), shown = 0
    if (forced === 'fail') simulated = ts
    for (;;) {
      chk(id)
      var s = probe(), now = performance.now()
      if (s.phase === 'failed') return fail(id, s)
      var tk = Math.min(1, (now - ts) / span)
      shown = Math.max(shown, Math.min(s.k, tk))
      line.textContent = '• START PROCESSING' + '.'.repeat(1 + (((now / 260) | 0) % 3))
      count(shown)
      if ((s.phase === 'mounted' && tk >= 1) || now - t0 > CAP_MS) break
      await sleep(30)
    }
    count(1)
    return true
  }
  function buildRing() {
    var L = function (r) { return 2 * Math.PI * r }
    ring.innerHTML = '<g class="g"><g class="spin1"><circle class="a1" r="170" stroke-dasharray="' + L(170) * 0.72 + ' ' + L(170) + '" transform="rotate(-40)"/><circle class="dot" r="6" cx="' + 170 * Math.cos(0.72 * 2 * Math.PI - 0.7) + '" cy="' + 170 * Math.sin(0.72 * 2 * Math.PI - 0.7) + '"/></g>' +
      '<g class="spin2"><circle class="a2" r="148" stroke-dasharray="' + L(148) * 0.58 + ' ' + L(148) + '" transform="rotate(130)"/><circle class="dot2" r="4" cx="' + 148 * Math.cos(0.58 * 2 * Math.PI + 2.27) + '" cy="' + 148 * Math.sin(0.58 * 2 * Math.PI + 2.27) + '"/></g>' +
      '<g class="inner"><circle class="a3" r="38" stroke-dasharray="' + L(38) * 0.3 + ' ' + L(38) * 0.2 + '"/></g><g class="orbit"><circle class="od" r="4.5" cx="0" cy="-92"/><circle class="od" r="4.5" cx="0" cy="92"/></g></g>'
  }
  async function authorize(id, dur) {
    auth.innerHTML = 'PERMISSION AUTHORIZED'.split('').map(function (c) { return '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>' }).join('')
    var spans = auth.querySelectorAll('span')
    var order = Array.prototype.map.call(spans, function (_, i) { return i }).sort(function () { return Math.random() - 0.5 })
    for (var j = 0; j < order.length; j++) {
      spans[order[j]].classList.add(Math.random() < 0.3 ? 'dim' : 'on')
      await wait(id, dur / order.length)
    }
    spans.forEach(function (s) { s.classList.remove('dim'); s.classList.add('on') })
    auth.classList.add('tight')
  }
  async function welcome(id) {
    wel.innerHTML = '<div class="w1"><span>WELCOME TO</span><i class="blk"></i></div><div class="w2">RHINE LAB.LLC.</div><div class="w3"></div><div class="wm">' + infinity() + '</div>'
    var blk = $('.blk', wel), w2 = $('.w2', wel)
    if (still) {
      w2.classList.add('on'); $('.wm', wel).classList.add('on'); $('.w3', wel).textContent = 'AGENT OS'; blk.remove()
      return
    }
    w2.style.visibility = 'hidden'
    await blk.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: T(340), easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).finished
    chk(id)
    w2.style.visibility = ''; w2.classList.add('on')
    await wait(id, T(220))
    $('.wm', wel).classList.add('on')
    await ty(id, $('.w3', wel), 'AGENT OS', C(42))
  }

  /* One sequence, always complete (the design's full run at SPEED): access → ∞ → ID → processing (holds
     until DSH has mounted) → authorised → welcome → exit. */
  async function play(id) {
    if (still) {
      root.classList.add('lk'); status.style.opacity = 0
      await welcome(id)
      if ((await processing(id, 600)) === true) return exit('enter')
      return
    }
    await wait(id, T(100))
    await ty(id, $('.access'), 'ACCESS PERMISSION REQUIRED', C(38))
    await wait(id, T(220))
    $('.access').textContent = ''
    await drawLogo(id, T(600))
    root.classList.add('lk'); await wait(id, T(260))
    logo.classList.add('left'); await wait(id, T(300))
    await ty(id, line, 'ID-CONFIRMED · ' + operator, C(34), true); await wait(id, T(220))
    await ty(id, line, 'REQUEST RECEIVED', C(40), true); await wait(id, T(200))
    $('.ver').textContent = version() ? 'HARNESS ' + version().toUpperCase() : ''
    flowGap()
    await ty(id, line, 'START PROCESSING', C(40), true)
    if ((await processing(id, T(700))) !== true) return
    await wait(id, T(160))
    logo.style.opacity = 0; status.style.opacity = 0; cancelAnimationFrame(flowRAF)
    await wait(id, T(190))
    buildRing()
    await authorize(id, T(520))
    await wait(id, T(420))
    ring.classList.add('shrink'); await wait(id, T(380))
    auth.style.opacity = 0; ring.style.opacity = 0
    await welcome(id)
    await wait(id, T(520))
    exit('enter')
  }

  /* PV 05:00 WARNING with DSH's own failed entries; stays until RETRY / DISMISS, or until DSH mounts after all. */
  async function fail(id, s) {
    failing = true
    cancelAnimationFrame(flowRAF)
    logo.style.opacity = 0; status.style.opacity = 0
    root.classList.add('failed')
    var list = $('ul', warn)
    list.innerHTML = ''
    warn.classList.add('on')
    var shown = ''
    for (;;) {
      var key = JSON.stringify([s.title, s.items, s.error])
      if (key !== shown) {
        shown = key
        list.innerHTML = ''
        ;[s.title].concat(s.items).forEach(function (t) {
          var li = document.createElement('li')
          li.textContent = t
          list.appendChild(li)
        })
        if (s.error) {
          var err = document.createElement('li')
          err.className = 'err'; err.textContent = s.error
          list.appendChild(err)
        }
      }
      await wait(id, 250)
      var next = probe()
      if (next.phase === 'mounted') return exit('enter')
      if (next.phase === 'failed') s = next
    }
  }

  /* Skipping before DSH has mounted freezes the frame and leaves as soon as it has. */
  async function skip() {
    if (exiting || failing || !root.classList.contains('on')) return
    var id = ++run
    for (;;) {
      var s = probe()
      if (s.phase === 'failed') {
        try { await fail(id, s) } catch (e) { if (e !== ABORT) throw e }
        return
      }
      if (s.phase === 'mounted' || performance.now() - t0 > CAP_MS) return exit('enter')
      await sleep(60)
      if (id !== run) return
    }
  }

  async function exit(how) {
    if (exiting) return
    exiting = true
    run++
    cancelAnimationFrame(flowRAF)
    removeEventListener('keydown', onKey, true)
    removeEventListener('resize', onResize)
    var done = function () {
      host.remove()
      root.classList.remove('on')
      exiting = false; failing = false
    }
    if (still || how === 'reveal') {
      html.classList.remove('rl-booting', 'rl-dk')
      dispatchEvent(new CustomEvent('rhine:boot-exit', { detail: { how: how } }))
      await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished
      return done()
    }
    await flash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-in', fill: 'forwards' }).finished
    root.classList.add('out')
    html.classList.remove('rl-booting', 'rl-dk')
    html.classList.add('rl-entering')
    dispatchEvent(new CustomEvent('rhine:boot-exit', { detail: { how: how } }))
    await flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).finished
    done()
    setTimeout(function () { html.classList.remove('rl-entering') }, 1100)
  }

  /* Only Esc skips (clicking the window to focus it, or typing early, must not cut the sequence short). */
  function onKey(e) {
    if (!root.classList.contains('on') || failing || e.key !== 'Escape') return
    e.preventDefault(); e.stopPropagation()
    skip()
  }
  var resizeT = 0
  function onResize() {
    clearTimeout(resizeT)
    resizeT = setTimeout(ghost, 120)
  }

  function start(opts) {
    opts = opts || {}
    if (!document.body || (host && host.isConnected)) return false
    var prefs = st
    try { prefs = JSON.parse(store(STATE_KEY) || '{}') || st } catch (e) {}
    still = opts.still === undefined ? Boolean(prefs.still) || matchMedia('(prefers-reduced-motion: reduce)').matches : opts.still
    var dark = document.body.hasAttribute('data-ds-dark-theme')
    html.classList.add('rl-booting')
    html.classList.toggle('rl-dk', dark)
    if (!root) build(dark)
    else { root.classList.toggle('dk', dark); html.appendChild(host); ghost() }
    reset()
    exiting = false; failing = false; simulated = 0
    t0 = performance.now()
    addEventListener('keydown', onKey, true)
    addEventListener('resize', onResize)
    var id = ++run
    play(id).catch(function (e) {
      if (e === ABORT) return
      console.error('[rhine-os boot]', e)
      exit('reveal')
    })
    return true
  }

  window.__rhineBoot = {
    /* Replay from the skin's settings page (DSH is mounted by then, so it runs straight through). */
    play: function () { return start({ still: forced === 'still' ? true : undefined }) },
    get on() { return Boolean(host && host.isConnected) },
    /* Tooling (timing scripts) reads the sequence state through this. */
    get el() { return root },
  }

  if (forced === 'off') return
  if (!forced) {
    /* On unless switched off ('always' / 'first' from older versions count as on). */
    var active = st.active === undefined ? true : st.active === 'rhine-lab'
    if (!active || st.boot === 'off') return
  }
  start({ still: forced === 'still' ? true : forced ? false : undefined })
})()
