/* Home (new session) script half (CSS: css/05-home.css).
   The 3D ∞ fills DSH's conversation.hero.brand.mark slot: square light-grey plates travel along the
   mark's centre-line through static angle fields (Canvas 2D, painter's order). A key light drifts on
   its own; a fixed point light hangs centred above the mark and a brighter one follows the pointer. Drawn
   off the main thread (heroRenderer). Under the mark:
   R·H·I·N·E·L·A·B and the typed welcome. */

/* Centre-line lookup table: M samples of the ∞ path, with a ±H depth wave so the loop crosses itself in 3D.
   INF_PATH is three straight runs and two ±166-radius arcs. Sampling that outline directly avoids 2400
   SVG getPointAtLength calls (about a second on the boot path). */
const MARK = { lut: null, len: 0, M: 2400, H: 50 }
function markFields() {
  if (MARK.lut) return
  const R = 166, half = 121, dx = Math.sqrt(R * R - half * half)
  const arc = R * (2 * Math.PI - 2 * Math.atan2(half, dx))
  const line = (x0, y0, x1, y1) => ({ len: Math.hypot(x1 - x0, y1 - y0), at: (u) => [x0 + ((x1 - x0) * u) / Math.hypot(x1 - x0, y1 - y0), y0 + ((y1 - y0) * u) / Math.hypot(x1 - x0, y1 - y0)] })
  const turn = (cx, start, dir) => ({ len: arc, at: (u) => { const a = start + (dir * u) / R; return [cx + R * Math.cos(a), 297 + R * Math.sin(a)] } })
  const runs = [line(527.5, 297, 656.3, 176), turn(656.3 + dx, Math.atan2(-half, -dx), 1), line(656.3, 418, 398.7, 176), turn(398.7 - dx, Math.atan2(-half, dx), -1), line(398.7, 418, 527.5, 297)]
  MARK.len = runs.reduce((n, run) => n + run.len, 0)
  MARK.lut = new Float32Array(MARK.M * 3)
  let run = 0, from = 0
  for (let j = 0; j < MARK.M; j++) {
    const s = (j / MARK.M) * MARK.len
    while (run < runs.length - 1 && s >= from + runs[run].len) from += runs[run++].len
    const p = runs[run].at(s - from)
    MARK.lut.set([p[0] - 527.5, -(p[1] - 297), MARK.H * Math.cos((2 * Math.PI * s) / MARK.len)], j * 3)
  }
}

/* The 3D mark's renderer, off the main thread (canvasWorker, core.js), so self-contained. Messages: init
   { lut, len, M, dark, still }, size, pointer { x, y } | { off }, dark, still, rate, stop. The reveal
   starts on the first frame it may draw (after the boot overlay). Reduced motion draws until the point
   light settles, then waits for the next message. */
function heroRenderer(self) {
  const norm3 = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1
    return [x / l, y / l, z / l]
  }
  const FACE_IDX = [0, 1, 3, 2, 4, 6, 7, 5, 0, 4, 5, 1, 2, 3, 7, 6, 0, 2, 6, 4, 1, 5, 7, 3]
  const FILL_LIGHT = norm3(0.8, -0.15, 0.55)
  const N = 104
  const W = 80
  const D = 10.5
  const LAP = 70
  const PITCH = -0.36
  const FOCAL = 1500
  const DIST = 1500
  const PL_Z = 200
  const PL_R = 280
  /* The fixed point light (view space): centred, above the mark's top edge (y ±166) and in front of it, with
     a wider falloff than the pointer light and about two thirds of its strength. */
  const FIX_P = [0, 230, 220]
  const FIX_R = 380
  let lut = null
  let M = 1
  let L = 1
  let ctx = null
  let Wc = 0
  let Hc = 0
  let dpr = 1
  let scale = 1
  let dark = false
  let still = false
  let fps = 0
  let raf = 0
  let last = 0
  let t0 = -1
  let travel = 0
  let lt = 0
  let lightAz = -0.62
  let lightEl = 0.78
  const PL = { s: [0, 0], t: [0, 0], on: 0, onT: 0 }
  const plV = new Float64Array([0, 0, PL_Z])
  const L1A = new Float64Array(3)
  const cp = Math.cos(PITCH)
  const sp = Math.sin(PITCH)
  const twistAt = (s) => 0.6 * Math.sin(((2 * Math.PI * s) / L) * 2)
  const basisBuf = new Float64Array(12)
  const vbuf = new Float64Array(24)
  const pxs = new Float64Array(4)
  const pys = new Float64Array(4)
  const pzs = new Float64Array(4)
  const FL0 = FILL_LIGHT[0]
  const FL1 = FILL_LIGHT[1]
  const FL2 = FILL_LIGHT[2]
  let glOff = 0
  function basisAt(s, out) {
    const u = ((((s / L) * M) % M) + M) % M
    const j = Math.floor(u)
    const f = u - j
    const ia = j * 3, ib = ((j + 1) % M) * 3, ic = ((j + 3) % M) * 3, id = ((j - 2 + M) % M) * 3
    out[0] = lut[ia] + (lut[ib] - lut[ia]) * f
    out[1] = lut[ia + 1] + (lut[ib + 1] - lut[ia + 1]) * f
    out[2] = lut[ia + 2] + (lut[ib + 2] - lut[ia + 2]) * f
    const dx = lut[ic] - lut[id], dy = lut[ic + 1] - lut[id + 1], dz = lut[ic + 2] - lut[id + 2]
    const l = Math.hypot(dx, dy, dz) || 1
    out[3] = dx / l
    out[4] = dy / l
    out[5] = dz / l
  }
  function rotInto(vx, vy, vz, kx, ky, kz, c, s, out, off) {
    const kvx = ky * vz - kz * vy, kvy = kz * vx - kx * vz, kvz = kx * vy - ky * vx
    const kd = kx * vx + ky * vy + kz * vz
    out[off] = vx * c + kvx * s + kx * kd * (1 - c)
    out[off + 1] = vy * c + kvy * s + ky * kd * (1 - c)
    out[off + 2] = vz * c + kvz * s + kz * kd * (1 - c)
  }
  function cuboid(d, hx, hy, hz, out, L1) {
    const c0 = d[0], c1 = d[1], c2 = d[2]
    const ax0 = d[3], ax1 = d[4], ax2 = d[5]
    const ay0 = d[6], ay1 = d[7], ay2 = d[8]
    const az0 = d[9], az1 = d[10], az2 = d[11]
    for (let i = 0; i < 8; i++) {
      const sx = i & 4 ? 1 : -1
      const sy = i & 2 ? 1 : -1
      const sz = i & 1 ? 1 : -1
      const wx = c0 + ax0 * hx * sx + ay0 * hy * sy + az0 * hz * sz
      const wy = c1 + ax1 * hx * sx + ay1 * hy * sy + az1 * hz * sz
      const wz = c2 + ax2 * hx * sx + ay2 * hy * sy + az2 * hz * sz
      const b = i * 3
      vbuf[b] = wx
      vbuf[b + 1] = wy * cp - wz * sp
      vbuf[b + 2] = wy * sp + wz * cp
    }
    const faces = gl ? null : []
    const dk = dark
    for (let f = 0; f < 6; f++) {
      const wn0 = f < 2 ? (f & 1 ? ax0 : -ax0) : f < 4 ? (f & 1 ? ay0 : -ay0) : (f & 1 ? az0 : -az0)
      const wn1 = f < 2 ? (f & 1 ? ax1 : -ax1) : f < 4 ? (f & 1 ? ay1 : -ay1) : (f & 1 ? az1 : -az1)
      const wn2 = f < 2 ? (f & 1 ? ax2 : -ax2) : f < 4 ? (f & 1 ? ay2 : -ay2) : (f & 1 ? az2 : -az2)
      const v0 = wn0
      const v1 = wn1 * cp - wn2 * sp
      const v2 = wn1 * sp + wn2 * cp
      const fi = f * 4
      const i0 = FACE_IDX[fi] * 3, i2 = FACE_IDX[fi + 2] * 3
      const fc0 = (vbuf[i0] + vbuf[i2]) / 2, fc1 = (vbuf[i0 + 1] + vbuf[i2 + 1]) / 2, fc2 = (vbuf[i0 + 2] + vbuf[i2 + 2]) / 2
      if (v0 * (-fc0) + v1 * (-fc1) + v2 * (DIST - fc2) <= 0) continue
      const k = Math.max(0, wn0 * L1[0] + wn1 * L1[1] + wn2 * L1[2])
      const fl = Math.max(0, wn0 * FL0 + wn1 * FL1 + wn2 * FL2)
      const q0 = FIX_P[0] - fc0, q1 = FIX_P[1] - fc1, q2 = FIX_P[2] - fc2
      const ql = Math.hypot(q0, q1, q2) || 1
      const q = Math.max(0, (v0 * q0 + v1 * q1 + v2 * q2) / ql) / (1 + (ql / FIX_R) ** 2)
      let p = 0
      if (PL.on > 0.01) {
        const d0 = plV[0] - fc0, d1 = plV[1] - fc1, d2 = plV[2] - fc2
        const dl = Math.hypot(d0, d1, d2) || 1
        p = (Math.max(0, (v0 * d0 + v1 * d1 + v2 * d2) / dl) / (1 + (dl / PL_R) ** 2)) * PL.on
      }
      const b = Math.min(1.08, (dk ? 0.72 : 0.86) + (dk ? 0.26 : 0.11) * k + (dk ? 0.05 : 0.03) * fl + (dk ? 0.24 : 0.17) * q + (dk ? 0.34 : 0.24) * p)
      const colByte = Math.min(255, (dk ? 0.78 : 0.885) * b * 255) | 0
      for (let j = 0; j < 4; j++) {
        const vi = FACE_IDX[fi + j] * 3
        const z = vbuf[vi + 2]
        const kk = FOCAL / (DIST - z)
        pxs[j] = Wc / 2 + vbuf[vi] * kk * scale
        pys[j] = Hc * 0.47 - vbuf[vi + 1] * kk * scale
        pzs[j] = z
      }
      if (gl) {
        if (glOff + 36 > glData.length) glData = new Float32Array(Math.max(65536, glData.length * 2))
        const col = colByte / 255
        const sx = 2 / Wc, sy = 2 / Hc
        let o = glOff
        for (let t = 0; t < 6; t++) {
          const ti = TRI[t]
          glData[o++] = pxs[ti] * sx - 1
          glData[o++] = 1 - pys[ti] * sy
          glData[o++] = -pzs[ti] / 2000
          glData[o++] = col
          glData[o++] = UV[ti][0]
          glData[o++] = UV[ti][1]
        }
        glOff = o
      } else {
        faces.push({
          pts: [[pxs[0], pys[0]], [pxs[1], pys[1]], [pxs[2], pys[2]], [pxs[3], pys[3]]],
          z: [pzs[0], pzs[1], pzs[2], pzs[3]],
          c: colByte,
        })
      }
    }
    if (!gl) out.push({ z: c1 * sp + c2 * cp, faces })
  }
  const smooth = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)
  }
  /* One frame; returns whether there is more to animate. */
  function frame(now, dt) {
    if (t0 < 0) t0 = now
    const reveal = still ? 1.2 : Math.min(1.2, ((now - t0) / 1100) * 1.2)
    if (!still) {
      travel = (travel + (dt / LAP) * L) % L
      lt += dt
    }
    lightAz = -0.62 + 0.85 * Math.sin((lt * 2 * Math.PI) / 14)
    lightEl = 0.72 + 0.2 * Math.sin((lt * 2 * Math.PI) / 21 + 1)
    /* Easing tuned per 60Hz frame, scaled to the actual step. */
    const ease = (k) => 1 - Math.pow(1 - k, dt * 60)
    PL.s[0] += (PL.t[0] - PL.s[0]) * ease(0.2)
    PL.s[1] += (PL.t[1] - PL.s[1]) * ease(0.2)
    PL.on += (PL.onT - PL.on) * ease(0.08)
    const kp = (FOCAL / (DIST - PL_Z)) * scale
    plV[0] = (PL.s[0] - Wc / 2) / kp
    plV[1] = (Hc * 0.47 - PL.s[1]) / kp
    plV[2] = PL_Z
    const l0 = Math.sin(lightAz) * Math.cos(lightEl), l1 = Math.sin(lightEl), l2 = Math.cos(lightAz) * Math.cos(lightEl)
    const ll = Math.hypot(l0, l1, l2) || 1
    L1A[0] = l0 / ll
    L1A[1] = l1 / ll
    L1A[2] = l2 / ll
    const L1 = L1A
    const list = gl ? null : []
    glOff = 0
    for (let i = 0; i < N; i++) {
      const k = smooth(i / N - 0.04, i / N + 0.05, reveal)
      if (k < 0.02) continue
      const s = (i / N) * L + travel
      basisAt(s, basisBuf)
      const tx = basisBuf[3], ty = basisBuf[4], tz = basisBuf[5]
      const tw = twistAt(((s % L) + L) % L)
      let ax = 0 * tz - 1 * ty, ay = 1 * tx - 0 * tz, az = 0 * ty - 0 * tx
      const al = Math.hypot(ax, ay, az) || 1
      ax /= al
      ay /= al
      az /= al
      const bx = ty * az - tz * ay, by = tz * ax - tx * az, bz = tx * ay - ty * ax
      const cw = Math.cos(tw), sw = Math.sin(tw)
      rotInto(ax, ay, az, tx, ty, tz, cw, sw, basisBuf, 6)
      rotInto(bx, by, bz, tx, ty, tz, cw, sw, basisBuf, 9)
      cuboid(basisBuf, D / 2, (W / 2) * k, (W / 2) * k, list, L1)
    }
    if (gl) drawGL(list)
    else draw2d(list)
    return !still || reveal < 1.2 || Math.abs(PL.onT - PL.on) > 0.01 || Math.hypot(PL.t[0] - PL.s[0], PL.t[1] - PL.s[1]) > 0.5
  }
  /* Canvas 2D fallback: painter's order, one path per face. */
  function draw2d(list) {
    list.sort((a, b) => a.z - b.z)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, Wc, Hc)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 0.6
    ctx.strokeStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.3)'
    for (const it of list) {
      for (const f of it.faces) {
        ctx.beginPath()
        ctx.moveTo(f.pts[0][0], f.pts[0][1])
        for (let j = 1; j < 4; j++) ctx.lineTo(f.pts[j][0], f.pts[j][1])
        ctx.closePath()
        ctx.fillStyle = `rgb(${f.c},${f.c},${f.c})`
        ctx.fill()
        ctx.stroke()
      }
    }
  }
  /* WebGL 2: every face in one draw call, the depth buffer instead of the sort, and the pale edge drawn in
     the fragment shader (distance to the face's border in screen pixels). The 2D path issued ~600 fills and
     strokes a frame, several ms of GPU time each frame on an integrated GPU at 175%. */
  let gl = null
  let glData = new Float32Array(0)
  let glEdge = null
  let glLw = null
  const VS = `#version 300 es
in vec3 p; in float c; in vec2 uv;
out float vc; out vec2 vuv;
void main() { gl_Position = vec4(p, 1.0); vc = c; vuv = uv; }`
  const FS = `#version 300 es
precision mediump float;
in float vc; in vec2 vuv;
uniform vec4 edge; uniform float lw;
out vec4 o;
void main() {
  vec2 d = min(vuv, 1.0 - vuv) / max(fwidth(vuv), vec2(1e-5));
  float e = 1.0 - smoothstep(lw - 0.5, lw + 0.5, min(d.x, d.y));
  o = vec4(mix(vec3(vc), edge.rgb, edge.a * e), 1.0);
}`
  function initGL(canvas) {
    const g = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, depth: true })
    if (!g) return null
    const shader = (type, src) => {
      const sh = g.createShader(type)
      g.shaderSource(sh, src)
      g.compileShader(sh)
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh))
      return sh
    }
    const prog = g.createProgram()
    g.attachShader(prog, shader(g.VERTEX_SHADER, VS))
    g.attachShader(prog, shader(g.FRAGMENT_SHADER, FS))
    g.linkProgram(prog)
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog))
    g.useProgram(prog)
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
    const attr = (name, size, off) => {
      const loc = g.getAttribLocation(prog, name)
      g.enableVertexAttribArray(loc)
      g.vertexAttribPointer(loc, size, g.FLOAT, false, 24, off * 4)
    }
    attr('p', 3, 0)
    attr('c', 1, 3)
    attr('uv', 2, 4)
    glEdge = g.getUniformLocation(prog, 'edge')
    glLw = g.getUniformLocation(prog, 'lw')
    g.enable(g.DEPTH_TEST)
    g.depthFunc(g.LEQUAL)
    g.clearColor(0, 0, 0, 0)
    return g
  }
  const UV = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const TRI = [0, 1, 2, 0, 2, 3]
  function drawGL() {
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(glEdge, 1, 1, 1, dark ? 0.2 : 0.3)
    gl.uniform1f(glLw, 0.35 * dpr)
    gl.bufferData(gl.ARRAY_BUFFER, glData.subarray(0, glOff), gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.TRIANGLES, 0, glOff / 6)
  }
  function tick(now) {
    raf = 0
    if (!fps || !Wc) return
    /* Skip vsyncs until a step has passed (4ms slack so 60fps lands on each 60Hz frame). */
    if (last && now - last < 1000 / fps - 4) return void (raf = self.requestAnimationFrame(tick))
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / fps
    last = now
    if (frame(now, dt)) raf = self.requestAnimationFrame(tick)
  }
  const kick = () => {
    if (!raf && fps && Wc) {
      last = 0
      raf = self.requestAnimationFrame(tick)
    }
  }
  self.onmessage = ({ data: m }) => {
    if (m.type === 'init') {
      try {
        gl = initGL(m.canvas)
      } catch (err) {
        console.error('[rhine-os] hero WebGL unavailable', err)
      }
      if (!gl) ctx = m.canvas.getContext('2d')
      lut = m.lut
      M = m.M
      L = m.len
      dark = m.dark
      still = m.still
      self.postMessage({ type: 'ready' })
    } else if (m.type === 'size') {
      dpr = m.dpr
      Wc = m.w
      Hc = m.h
      const cv = (gl || ctx).canvas
      cv.width = Math.round(Wc * dpr)
      cv.height = Math.round(Hc * dpr)
      scale = Math.min(Wc / 1120, Hc / 600)
    } else if (m.type === 'pointer') {
      if (m.off) PL.onT = 0
      else {
        PL.t = [m.x, m.y]
        if (PL.on < 0.02) PL.s = [m.x, m.y]
        PL.onT = 1
      }
    } else if (m.type === 'dark') dark = m.on
    else if (m.type === 'still') still = m.on
    else if (m.type === 'rate') fps = m.fps
    else if (m.type === 'stop') {
      if (raf) self.cancelAnimationFrame(raf)
      raf = 0
      fps = 0
      return
    }
    kick()
  }
}

/* Mount the mark into `fig`; `zone` receives the pointer for the point light. Returns a disposer. */
function mountMark3d(fig, zone) {
  markFields()
  const mark = canvasWorker(fig, 'rl-hero-cv', heroRenderer, { lut: MARK.lut, len: MARK.len, M: MARK.M, dark: isDark(), still: isStill() })
  const ro = new ResizeObserver(([e]) => {
    mark.post({ type: 'size', w: e.contentRect.width, h: e.contentRect.height, dpr: Math.min(2, window.devicePixelRatio || 1) })
  })
  ro.observe(fig)
  /* Pointer positions are posted at most once a frame. */
  let pending = null
  let raf = 0
  const onMove = (e) => {
    pending = e
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0
        const r = fig.getBoundingClientRect()
        mark.post({ type: 'pointer', x: pending.clientX - r.left, y: pending.clientY - r.top })
      })
  }
  const onLeave = () => mark.post({ type: 'pointer', off: true })
  zone.addEventListener('pointermove', onMove, { passive: true })
  zone.addEventListener('pointerleave', onLeave)
  const themeMo = new MutationObserver(() => mark.post({ type: 'dark', on: isDark() }))
  themeMo.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  const offStore = store.subscribe(() => mark.post({ type: 'still', on: isStill() }))
  const unhook = () => {
    offStore()
    themeMo.disconnect()
    ro.disconnect()
    cancelAnimationFrame(raf)
    zone.removeEventListener('pointermove', onMove)
    zone.removeEventListener('pointerleave', onLeave)
  }
  /* stop(): everything off. keep(): the page hooks off, the renderer left running for handOff(). */
  return { stop: () => (unhook(), mark.stop()), keep: () => (unhook(), mark) }
}

/* Home → session hand-off: when the first message leaves the home page, the running 3D mark (its canvas, still
   drawn by the worker) is lifted out of the unmounted hero and flown onto the session's background ∞, shrinking
   and fading into it. Geometry: the hero ∞ is centred at (50%, 47%) of its canvas and ~896 units × scale wide
   (lobes ±408 plus the plate width); the background ∞ is centred at (482‰, 398‰) of its SVG (viewBox 60 70 970
   570, centre 527.5 297) and ~893 / 970 of its width (path plus stroke). Transform and opacity only. */
function handOff(mark, rect) {
  const cv = mark.release()
  if (!cv) return mark.stop()
  const box = document.createElement('div')
  box.className = 'rl-handoff'
  box.setAttribute('aria-hidden', 'true')
  box.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;transform-origin:${rect.width / 2}px ${rect.height * 0.47}px`
  box.append(cv)
  document.body.append(box)
  const done = () => {
    mark.stop()
    box.remove()
  }
  ;(async () => {
    let to = null
    for (const t0 = performance.now(); performance.now() - t0 < 900; await new Promise((r) => requestAnimationFrame(r))) {
      const svg = document.querySelector('.rl-bg svg')
      const r = svg?.getBoundingClientRect()
      if (r && r.width > 40) {
        to = r
        break
      }
    }
    const sc = Math.min(rect.width / 1120, rect.height / 600)
    let end = { transform: 'scale(.9)', opacity: 0 }
    if (to) {
      const s = (to.width * (893 / 970)) / (896 * sc)
      const dx = to.left + to.width * ((527.5 - 60) / 970) - (rect.left + rect.width / 2)
      const dy = to.top + to.height * ((297 - 70) / 570) - (rect.top + rect.height * 0.47)
      end = { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: 0 }
    }
    try {
      await box.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.4 }, end], { duration: 760, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished
    } finally {
      done()
    }
  })()
}

/* Typewriter for the welcome line (steady rate). Resolves early when `alive()` turns false. */
async function typeInto(el, text, cps, alive) {
  if (isStill()) return void (el.textContent = text)
  for (let i = 1; i <= text.length; i++) {
    if (!alive()) return
    el.textContent = text.slice(0, i)
    await new Promise((r) => setTimeout(r, 1000 / cps))
  }
}

function HeroMark() {
  const ref = useRef(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const fig = root.querySelector('.rl-hero-fig')
    const zone = root.closest(sel('conv.scrollBody')) || root
    const mounted = mountMark3d(fig, zone)
    let alive = true
    /* A send from the home composer (Enter, or the send button) arms the hand-off for the unmount that follows. */
    let armed = 0
    let armedRect = null
    const arm = () => {
      armedRect = fig.querySelector('.rl-hero-cv')?.getBoundingClientRect() || null
      armed = performance.now()
    }
    const onKey = (e) => e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest?.(sel('composer.root')) && arm()
    const onClick = (e) => e.button === 0 && e.target.closest?.(sel('composer.primary')) && arm()
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('click', onClick, true)
    const w1 = root.querySelector('.w1')
    const w2 = root.querySelector('.w2')
    const w3 = root.querySelector('.w3')
    ;(async () => {
      await booted()
      await new Promise((r) => setTimeout(r, 480))
      await typeInto(w1, 'WELCOME TO', 34, () => alive)
      if (!alive) return
      w2.classList.add('on')
      await new Promise((r) => setTimeout(r, 200))
      await typeInto(w3, NAME.welcome, 38, () => alive)
    })()
    return () => {
      alive = false
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('click', onClick, true)
      if (armed && performance.now() - armed < 2500 && armedRect?.width && !isStill()) handOff(mounted.keep(), armedRect)
      else mounted.stop()
    }
  }, [])
  return h(
    'div',
    { ref, className: 'rl-hero', 'aria-hidden': true },
    h(
      'div',
      { className: 'rl-hero-fig' },
      h('div', { className: 'rl-hero-word' }, ...['R', 'H', 'I', 'N', 'E'].map((c) => h('span', { key: c }, c)), h('i', { key: 'dot' }), ...['L', 'A', 'B'].map((c) => h('span', { key: 'b' + c }, c))),
    ),
    h('div', { className: 'rl-hero-welcome' }, h('span', { className: 'w1' }), h('span', { className: 'w2' }, 'RHINE LAB.LLC.'), h('span', { className: 'w3' })),
  )
}
slot('conversation.hero.brand.mark', { priority: -10 }, HeroMark)
