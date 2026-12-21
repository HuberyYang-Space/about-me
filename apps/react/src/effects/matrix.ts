const tau = Math.PI * 2
export function clamp(x: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, x))
}
type Point = [number, number, number, number, string]
interface Drop {
  x: number
  font: string
  spacing: number
  rows: number
  color: number
  fade: number[]
  fall: number
  rate: number
  len: number
  f: number
  front: number
  code: string[]
}

export function createMatrix(canvas: HTMLCanvasElement, reduce: MediaQueryList) {
  const c = canvas.getContext('2d', { alpha: false })!
  let layer = document.createElement('canvas')
  let back = document.createElement('canvas')
  if (!c || !layer.getContext('2d') || !back.getContext('2d'))
    return
  const events = new AbortController()
  const { signal } = events
  const hue = ['100,255,161', '57,236,155']
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  const rgba = (n: number, k: number) => `rgba(${hue[n]},${clamp(k)})`
  let w = 0
  let h = 0
  let dpr = 1
  let frame = 0
  let then = 0
  let t = 0
  let lastTexture = -1
  let drops: Drop[] = []
  let launched = -10000
  const cloud: [number, number, number, string][] = Array.from({ length: 195 }, (_, i) => [
    i * 2.39996,
    Math.random(),
    Math.random(),
    chars[i % chars.length],
  ])
  function burst(ms: number) {
    if (ms < 110 || ms > 1440)
      return
    const reach = Math.hypot(w, h) * 0.6
    const progress = clamp((ms - 110) / 1330)
    const strength = Math.sin(progress * Math.PI)
    c.save()
    c.translate(w / 2, h / 2)
    c.globalCompositeOperation = 'lighter'
    c.scale(1, 0.69)
    lightSpot(c, 0, 0, reach * 0.85, 0, 0.115 * strength)
    const path = (1 - (1 - progress) ** 2.2) * reach
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = rgba(0, (0.25 - i * 0.067) * strength)
      c.lineWidth = i ? 1 : 1.4
      c.beginPath()
      c.arc(0, 0, path * (1 - i * 0.035), 0, tau)
      c.stroke()
    }
    c.scale(1, 1 / 0.69)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 12px monospace'
    for (const [angle, lag, depth, letter] of cloud) {
      const q = clamp((progress - lag * 0.21) / 0.79)
      if (q === 0 || q === 1)
        continue
      const r = reach * (0.64 + depth * 0.6) * (1 - (1 - q) ** 2.6)
      const u = angle + 0.44 * q
      const ax = Math.cos(u)
      const ay = Math.sin(u) * 0.74
      const x = r * ax
      const y = r * ay
      const light = Math.sin(q * Math.PI)
      const length = (1 - q) ** 2 * (25 + 100 * depth)
      c.strokeStyle = rgba(0, light * 0.4 * depth)
      c.lineWidth = 1
      c.beginPath()
      c.moveTo(x - ax * length, y - ay * length)
      c.lineTo(x, y)
      c.stroke()
      c.fillStyle = rgba(0, light * (0.36 + depth * 0.58))
      if (depth > 0.65)
        c.fillText(letter, x, y)
      else c.fillRect(x - 1, y - 1, 2.3, 2.3)
    }
    c.restore()
  }
  let mx = -900
  let my = -900
  let dx = 0
  let dy = 0
  let tx = 0
  let ty = 0
  let trail: number[][] = []
  let ripples: number[][] = []
  let lastActive = 0
  let flash = -9
  let hovered = 0
  let over = 0
  let focusIcon: Point[] | null = null
  let iconAt = 0
  let iconEnd = -1
  let side = 1
  let requestId = 0
  const cache = new WeakMap<SVGSVGElement, Point[]>()
  const rnd = Math.random
  function glow(ctx: CanvasRenderingContext2D, r: number, color: number, opacity: number) {
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    grd.addColorStop(0, rgba(color, opacity))
    grd.addColorStop(0.32, rgba(color, opacity * 0.38))
    grd.addColorStop(1, rgba(color, 0))
    return grd
  }
  function lightSpot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: number | CanvasGradient, opacity = 1, stretch = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, stretch)
    ctx.fillStyle = typeof color === 'number'
      ? glow(ctx, r, color, opacity)
      : color
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
  }
  function spark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: number, alpha: number) {
    lightSpot(ctx, x, y, r * 7, col, 0.37 * alpha)
    ctx.fillStyle = rgba(col, alpha)
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
    ctx.fillStyle = `rgba(245,255,255,${clamp(alpha)})`
    ctx.beginPath()
    ctx.arc(x, y, r * 0.51, 0, tau)
    ctx.fill()
    if (r > 2) {
      ctx.fillStyle = rgba(col, 0.68 * alpha)
      ctx.fillRect(x - r * 4.5, y - 0.38, 9 * r, 0.76)
      ctx.fillRect(x - 0.38, y - r * 3, 0.76, 6 * r)
    }
  }
  function project(svg: SVGSVGElement | null, dir = 1) {
    const request = ++requestId
    if (!svg) {
      if (iconEnd === Infinity)
        iconEnd = t
      return
    }
    if (reduce.matches)
      return
    const show = (points: Point[]) => {
      if (request !== requestId || reduce.matches)
        return
      focusIcon = points
      iconAt = t
      iconEnd = Infinity
      side = dir
      lastActive = performance.now()
      invalidate()
    }
    if (cache.has(svg)) {
      show(cache.get(svg)!)
      return
    }
    const src = svg.cloneNode(true) as SVGSVGElement
    src.setAttribute('width', '120')
    src.setAttribute('height', '120')
    src.style.color = 'white'
    const im = new Image()
    im.onload = () => {
      if (signal.aborted || request !== requestId || reduce.matches)
        return
      const sampled = document.createElement('canvas')
      sampled.width = sampled.height = 120
      const ctx = sampled.getContext('2d')
      if (!ctx)
        return
      ctx.drawImage(im, 0, 0)
      const pixels = ctx.getImageData(0, 0, 120, 120).data
      const points: Point[] = []
      for (let y = 2; y < 120; y += 4) {
        for (let x = 2; x < 120; x += 4) {
          if (pixels[4 * (120 * y + x) + 3] > 60) {
            points.push([
              x - 60,
              y - 60,
              rnd() - 0.5,
              rnd() - 0.5,
              chars[Math.floor(rnd() * chars.length)],
            ])
          }
        }
      }
      cache.set(svg, points)
      show(points)
    }
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(src))}`
  }
  function projectFrame() {
    if (!focusIcon || reduce.matches)
      return
    const age = t - iconAt
    const loss = clamp((t - iconEnd) / 0.39)
    if (loss === 1) {
      focusIcon = null
      return
    }
    const mobile = w < 654
    const space = (w - 450) / 2
    const scale = mobile
      ? 0.385
      : Math.min(1.1, space / 215)
    const x = mobile
      ? w - 54
      : w / 2 + side * (w + 450) / 4
    const y = mobile
      ? 51
      : h * 0.49 + Math.sin(t * 1.8) * 3
    const strength = clamp(age / 0.22) * (1 - loss)
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    const spread = (1 - clamp(age / 0.5)) ** 3 + loss * loss
    c.fillStyle = `rgba(0,6,14,${0.62 * strength})`
    c.beginPath()
    c.arc(0, 0, 87, 0, tau)
    c.fill()
    lightSpot(c, 0, 0, 121, 0, 0.19 * strength)
    c.font = '5px monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [x0, y0, sx, sy, symbol] of focusIcon) {
      const x1 = x0 + spread * 155 * sx
      const y1 = y0 + spread * 270 * sy
      c.fillStyle = rgba(sx > 0.34
        ? 1
        : 0, (0.96 + 0.2 * sy) * strength)
      if (!mobile && sx < 0.18)
        c.fillText(symbol, x1, y1)
      else c.fillRect(x1 - 1.6, y1 - 1.6, 3.15, 3.15)
    }
    c.rotate(t * 0.27)
    c.lineWidth = 0.8
    c.setLineDash([1, 4])
    c.strokeStyle = rgba(0, 0.67 * strength)
    c.beginPath()
    c.arc(0, 0, 83, 0, tau)
    c.stroke()
    c.setLineDash([])
    c.strokeStyle = rgba(0, 0.87 * strength)
    c.lineWidth = 1.5
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.beginPath()
      c.arc(0, 0, 78, -0.17, 0.17)
      c.stroke()
    }
    c.restore()
  }
  let topLight: CanvasGradient
  let bottomLight: CanvasGradient
  let vignette: CanvasGradient
  let foot: CanvasGradient
  const pixelRatio = () => Math.min(devicePixelRatio || 1, 1.65)
  function fit(el: HTMLCanvasElement) {
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
  }
  function resize() {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height)
      return
    const scale = pixelRatio()
    const sameSize = width === w && height === h
    if (sameSize && dpr === scale)
      return
    w = width
    h = height
    dpr = scale
    fit(canvas)
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    topLight = glow(c, w * 0.68, 0, 0.052)
    bottomLight = glow(c, w * 0.47, 1, 0.061)
    vignette = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.33, w / 2, h / 2, Math.hypot(w, h) * 0.52)
    vignette.addColorStop(0, '#00000000')
    vignette.addColorStop(1, '#01040195')
    foot = c.createLinearGradient(0, h - 75, 0, h)
    foot.addColorStop(0, '#00000000')
    foot.addColorStop(1, '#00040be5')

    lastTexture = -1
    if (sameSize)
      return
    drops = []
    for (let i = 0; i < 2; i++) {
      const compact = i && w < 535
      const step = compact
        ? (w - 16) / Math.round((w - 16) / 17)
        : i ? 19 : 12
      for (let x = compact
        ? 8
        : rnd() * step; x < w + 20; x += step) {
        const size = (i ? 13 : 9) + rnd() * 3
        const edge = compact && (x < 16 || x > w - 16)
        drops.push({
          x,
          font: `${(i ? '600 ' : '400 ') + size}px Menlo,monospace`,
          spacing: size * 1.2,
          rows: Math.ceil(h / (size * 1.2)),
          color: Math.floor(x / 19) % 5 === 1
            ? 1
            : 0,
          fade: [],
          fall: edge
            ? (x < 16
                ? 0.44
                : 0.85) * h
            : rnd() * (h + 600),
          rate: 36 + rnd() * 64,
          len: edge
            ? 37
            : 14 + Math.floor(rnd() * 26),
          f: edge
            ? 1.18
            : (i ? 0.47 : 0.11) + rnd() * (i ? 0.68 : 0.36),
          front: i,
          code: Array.from({ length: 128 }, () => chars[Math.floor(rnd() * chars.length)]),
        })
      }
    }
  }
  let flow = 0
  let surge = false
  // 每批画连续几列，整张纹理画好再交换，避免分帧时屏幕出现接缝。
  let column = 0
  let behind = false
  let sample = 0
  function rain(active: boolean) {
    // 等新纹理完成再交换，跨屏重建时保留上一帧。
    if (back.width !== canvas.width || back.height !== canvas.height)
      fit(back)
    const g = back.getContext('2d')!
    if (!column || lastTexture < 0) {
      column = 0
      behind = false
      lastTexture = t
      sample = flow
      // 页面变焦时位图尺寸可能没变，仍需按新的像素比绘制。
      g.resetTransform()
      g.clearRect(0, 0, back.width, back.height)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const still = reduce.matches
    const batches = still
      ? 1
      : active
        ? surge ? 4 : 6
        : 3
    const end = Math.min(column + Math.ceil(drops.length / batches), drops.length)
    // 限制慢设备每帧的纹理工作量，留出交互、合成和布局时间。
    const deadline = performance.now() + (active || still
      ? 4
      : 4.5)
    for (let start = column; column < end; column++) {
      if (column > start && performance.now() >= deadline) {
        behind = true
        break
      }
      const { x, font, spacing, rows, color, fade, fall, rate, len, f, front, code } = drops[column]
      const span = len * spacing
      const head = (fall + sample * rate) % (h + span)
      const k = Math.floor(head / spacing)
      const ink = color ? '#39ec9b' : '#64ffa1'
      g.font = font
      g.globalAlpha = 1
      if (front && f > 0.5)
        lightSpot(g, x, k * spacing, 16, color, 0.27 * f, 1.9)
      g.fillStyle = ink
      const scale = f * (front ? 1.24 : 0.68) * (surge ? 1.24 : 1)
      const faint = w < 535
        ? 0.16
        : 0.09
      const last = front
        ? 0
        : Math.max(0, k - len + 1)
      for (let j = front
        ? rows
        : Math.min(k, rows); j >= last; j--) {
        const dist = k - j
        const dim = dist < 0 || dist >= len
        if (dim && (!front || j % 4 === 0))
          continue
        const strength = scale * (dim
          ? faint
          : (fade[dist] ??= (1 - dist / len) ** 1.62))
        const index = j % code.length
        if (!still && rnd() < 0.025)
          code[index] = chars[Math.floor(rnd() * chars.length)]
        const headPixel = dist === 0 && front
        if (headPixel)
          g.fillStyle = '#dffff6'
        g.globalAlpha = clamp(strength + (headPixel ? 0.1 : 0))
        g.fillText(code[index], x, j * spacing)
        if (headPixel)
          g.fillStyle = ink
      }
    }
    if (column === drops.length) {
      column = 0
      ;[layer, back] = [back, layer]
      if (still)
        back.width = 0
    }
  }
  const mask = [
    '       XXXXX',
    '     XXXXXXX',
    '   XXXXXXXXX',
    '  XXXXXXXXXX',
    ' XXXXXXXXXXX',
    ' XXXXXXXXXXX',
    'XXXXXXXXXXXX',
    'XXXXXXXXXXXX',
    'XXXXXXXXXXXX',
    'XXXXXXXXXXXX',
    'XXX   XXXXXX',
    'XX      XXXX',
    'XX       XXX',
    ' X        XX',
    ' X        XX',
    ' XX      XXX',
    '  XXX  XXXX ',
    '  XXXXXXXX  ',
    '   XXXXXXX  ',
    '    XXXXXXXX',
    '     XXXXXXX',
    '     XX XX X',
    '     XX XX X',
    '     XX XX X',
  ]
  const dots: number[][] = []
  function prepareSkull() {
    mask.forEach((line, j) => [...line].forEach((v, i) => {
      if (v !== 'X')
        return
      for (let d = 0; d < 3; d++) {
        for (let e = 0; e < 2; e++) {
          for (const side of [-1, 1]) {
            dots.push([
              side * (35.5 - i * 3 - d),
              2 * j + e - 24,
              rnd(),
              rnd() * 300,
            ])
          }
        }
      }
    }))
  }
  let dreaming = false
  let began = 0
  function skull() {
    if (!dots.length)
      prepareSkull()
    const still = reduce.matches
    const p = still
      ? 1
      : clamp((t - began) / 0.96)
    const size = Math.min(410, w * 0.83)
    const step = size / 72
    c.save()
    c.translate(w / 2 + dx * 16, h / 2 - 18 + dy * 12)
    lightSpot(c, 0, 0, size * 0.78, 0, 0.115 * p)
    c.font = `bold ${step * 1.55}px monospace`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const scan = (t * 17) % 64
    for (const [x, y, r, seed] of dots) {
      const prog = p === 1
        ? 1
        : 1 - (1 - clamp(p * 1.65 - r * 0.65)) ** 3
      if (!prog)
        continue
      const offset = (1 - prog) * (seed + 180)
      const band = Math.abs(y + 24 - scan)
      const brightness = band < 1.5
        ? 1
        : 0.35 + 0.65 * r
      c.fillStyle = r > 0.52
        ? '#64ffa1'
        : '#39ec9b'
      // 与原 rgba() 解析后的 8 位透明度一致，避免逐点构造、解析颜色字符串。
      c.globalAlpha = Math.round(brightness * prog * 255) / 255
      c.fillText(chars[(Math.floor(seed) + Math.floor(t * (1 + r * 8))) % 52], x * step, y * step * 1.5 - offset)
    }
    c.restore()
  }
  function atom(blast: number, opening: number) {
    const a = w < 570
      ? Math.min(390, h * 0.51)
      : Math.min(w * 0.472, 484)
    const b = a * 0.368
    const fade = 0.98 * clamp(opening * 1.5)
    if (fade <= 0.01)
      return
    c.save()
    c.translate(w / 2 + dx * 13, h / 2 + dy * 10)
    c.rotate((w < 570
      ? Math.PI / 2
      : 0) + 0.055 * Math.sin(t * 0.27) + dx * 0.055 + blast * 0.42 - 0.52 * (1 - opening))
    const zoom = (0.18 + opening * 0.82) * (1 + blast * 0.07)
    c.scale(zoom, zoom)
    c.globalCompositeOperation = 'lighter'
    for (let j = 0; j < 3; j++) {
      c.save()
      c.rotate(j * Math.PI / 3)
      const col = j === 0
        ? 0
        : 1
      const edge = c.createLinearGradient(-a, -b, a, b)
      edge.addColorStop(0, rgba(col, 0.79))
      edge.addColorStop(0.34, rgba(0, 0.16))
      edge.addColorStop(0.75, rgba(1, 0.4))
      edge.addColorStop(1, rgba(1 - col, 0.9))
      c.strokeStyle = edge
      c.beginPath()
      c.ellipse(0, 0, a, b, 0, 0, tau)
      for (const [lw, alpha] of [
        [24, 0.034],
        [9, 0.072],
        [3, 0.13],
        [1, 0.86],
      ]) {
        c.globalAlpha = clamp(alpha * fade)
        c.lineWidth = lw
        c.stroke()
      }
      c.globalAlpha = 0.48 * fade
      c.lineWidth = 0.6
      c.beginPath()
      c.ellipse(0, 0, a - 5, b + 6, 0, 0, tau)
      c.stroke()
      c.setLineDash([1, 6])
      c.lineDashOffset = -t * 9
      c.globalAlpha = 0.7 * fade
      c.lineWidth = 1.1
      c.beginPath()
      c.ellipse(0, 0, a + 9, b + 13, 0, 0, tau)
      c.stroke()
      c.restore()
      for (let e = 0; e < 2; e++) {
        const u = (t * (0.28 + 0.027 * j) + j * 0.8 + e * Math.PI + blast * 1.1)
        const x = a * Math.cos(u)
        const y = b * Math.sin(u)
        const z = j * Math.PI / 3
        const xx = x * Math.cos(z) - y * Math.sin(z)
        const yy = x * Math.sin(z) + y * Math.cos(z)
        spark(c, xx, yy, e ? 2.2 : 3.5, (e + j) % 2, fade)
      }
    }
    c.restore()
  }
  let dirty = true
  function render(now: number) {
    frame = 0
    if (dirty || pixelRatio() !== dpr) {
      dirty = false
      resize()
    }
    const ms = reduce.matches
      ? 9999
      : now - launched
    if (!w || !canvas.isConnected || document.hidden)
      return
    const stopped = reduce.matches
    const dt = Math.min(0.075, (now - then) / 1000 || 0.016)
    const active = ms < 1850 || now - lastActive < 1250 || ripples.length || flash + 1.8 > t
    if (lastTexture >= 0 && !stopped && dt < (active ? 0.013 : 0.032)) {
      // 静置时用两次合成之间的空帧续画，避免慢设备一张雨层等待几百毫秒。
      if (column && behind && !active)
        rain(false)
      frame = requestAnimationFrame(render)
      return
    }
    then = now
    if (!stopped) {
      t += dt
      flow += dt * (surge ? 3 : 1)
    }
    dx += (tx - dx) * 0.1
    dy += (ty - dy) * 0.1
    over += (hovered - over) * 0.09
    const delta = t - flash
    const blast = delta < 1.7
      ? Math.sin(delta * Math.PI / 1.7)
      : 0
    c.fillStyle = '#010504'
    c.fillRect(0, 0, w, h)
    lightSpot(c, w * 0.5, h * 0.22, w * 0.68, topLight, 1, 1.1)
    lightSpot(c, w * 0.72, h * 0.78, w * 0.47, bottomLight, 1, 1.1)
    if (column || lastTexture < 0 || t - lastTexture > (surge ? 0.055 : 0.088))
      rain(Boolean(active))
    const reveal = clamp((ms - 130) / 1080)
    c.globalAlpha = (dreaming ? 0.32 : 0.83) * (0.05 + 0.95 * reveal)
    c.drawImage(layer, 0, 0, w, h)
    c.globalAlpha = 1
    if (dreaming) {
      skull()
    }
    else {
      atom(blast, 1 - (1 - clamp((ms - 135) / 1130)) ** 3)
      burst(ms)
    }
    if (over > 0.01 || blast > 0.01)
      lightSpot(c, w * 0.5, h * 0.5, Math.min(560, w * 0.72), 0, 0.11 * over + blast * 0.24)
    if (!stopped) {
      trail = trail.filter(p => t - p[2] < 0.68)
      for (const [x, y, born] of trail) {
        const q = 1 - (t - born) / 0.68
        lightSpot(c, x, y, 70 * q + 24, 0, 0.045 * q)

        c.fillStyle = rgba(0, q * 0.78)
        c.font = 'bold 15px monospace'
        c.textAlign = 'center'
        c.fillText(chars[Math.floor(born * 91) % chars.length], Math.round(x / 15) * 15, Math.round(y / 16) * 16)
      }
      if (mx > 0)
        lightSpot(c, mx, my, 114, 0, 0.15)
      ripples = ripples.filter(v => t - v[2] < 1.25)
      for (const [x, y, start, mag] of ripples) {
        const p = (t - start) / 1.25
        const q = 1 - p
        const r = mag * (1 - q * q)
        c.save()
        c.translate(x, y)
        c.globalCompositeOperation = 'lighter'
        for (let j = 0; j < 3; j++) {
          c.strokeStyle = rgba(j % 2, q * (j === 0
            ? 0.8
            : 0.32))
          c.lineWidth = j === 0
            ? 1.2
            : 2.5
          c.beginPath()
          c.arc(0, 0, r * (1 - j * 0.045), 0, tau)
          c.stroke()
        }
        c.fillStyle = rgba(0, q * 0.88)
        c.font = '12px monospace'
        c.textAlign = 'center'
        const n = Math.max(16, Math.floor(r / 3))
        for (let j = 0; j < n; j++) {
          const u = j * tau / n
          const rr = r + Math.sin(j * 24 + p * 5) * 17
          const ax = Math.cos(u) * rr
          const ay = Math.sin(u) * rr
          if (j % 6 === 0)
            c.fillText(chars[(j * 17 + Math.floor(p * 17)) % chars.length], ax, ay)
          else c.fillRect(ax, ay, 1.8, 1.8)
        }
        c.restore()
      }
    }
    c.fillStyle = vignette
    c.fillRect(0, 0, w, h)
    c.fillStyle = foot
    c.fillRect(0, h - 75, w, 75)
    if (!dreaming)
      projectFrame()
    if (!stopped || column)
      frame = requestAnimationFrame(render)
  }
  function invalidate() {
    if (!frame && !document.hidden && !signal.aborted)
      frame = requestAnimationFrame(render)
  }
  // 跨屏时 CSS 尺寸可能不变，每次切换后重新监听当前分辨率。
  function watchResolution() {
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => {
      watchResolution()
      invalidate()
    }, { once: true, signal })
  }
  watchResolution()
  const observer = new ResizeObserver(() => {
    dirty = true
    invalidate()
  })
  observer.observe(canvas)
  invalidate()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame)
      frame = 0
      // 高分屏单张纹理可达数十 MiB，后台只保留当前可见的雨层。
      back.width = 0
      column = 0
      lastTexture = -1
    }
    else {
      invalidate()
    }
  }, { signal })
  reduce.addEventListener('change', () => {
    lastTexture = -1
    trail = []
    ripples = []
    focusIcon = null
    flash = -9
    invalidate()
  }, { signal })
  function ripple(x: number, y: number, mag: number) {
    if (reduce.matches)
      return
    ripples.push([x, y, t, mag])
    if (ripples.length > 4)
      ripples.shift()
    lastActive = performance.now()
    invalidate()
  }
  window.addEventListener('pointermove', (e) => {
    if (reduce.matches)
      return
    mx = e.clientX
    my = e.clientY
    tx = (mx / w - 0.5) * 2
    ty = (my / h - 0.5) * 2
    lastActive = performance.now()
    const prev = trail[trail.length - 1]
    if ((!prev || Math.hypot(mx - prev[0], my - prev[1]) > 8)) {
      trail.push([mx, my, t])
      if (trail.length > 17)
        trail.shift()
    }
  }, { signal })
  document.addEventListener('pointerleave', () => {
    mx = my = -900
    tx = ty = 0
  }, { signal })
  window.addEventListener('click', (e) => {
    if (e.target instanceof Element && !e.target.closest('article,nav,button,a'))
      ripple(e.clientX, e.clientY, Math.min(410, w * 0.64))
  }, { signal })
  return {
    dispose() {
      events.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      requestId++
    },
    launch(at: number) {
      launched = at
      trail = []
      ripples = []
      flash = -9
      focusIcon = null
      requestId++
      invalidate()
    },
    project,
    matrix(on: boolean) {
      dreaming = on
      began = t
      lastTexture = -1
      invalidate()
    },
    boost(value: boolean) {
      surge = value
      lastTexture = -1
      invalidate()
    },
    excite(x: number, y: number) {
      if (!reduce.matches) {
        flash = t
        ripple(x, y, Math.max(480, w * 0.66))
      }
    },
    wave() { ripple(w / 2, h * 0.69, Math.min(w * 0.56, 367)) },
    focus(v: number) {
      hovered = v
      lastActive = performance.now()
    },
  }
}
export type Matrix = ReturnType<typeof createMatrix>
