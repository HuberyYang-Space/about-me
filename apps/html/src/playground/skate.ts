import type { Desk, Point } from './effects'
import { clamp, sparkle } from './effects'
import { reduce } from './layout'

const { max, min, cos, sin, hypot, PI } = Math
const TAU = PI * 2
interface Sample { x: number, y: number, s: number }
interface Race {
  boost: boolean
  home: number[]
  rest: number[]
  back: number[]
  start: number[]
  takeoff: number[]
  path: Sample[]
  cursor: number
  age: number
  duration: number
  bw: number
  sw: number
  bank: number
  side: number
}
export function skate(
  { page, stage, get }: Desk,
  status: HTMLElement,
  shades: (ms?: number) => void,
  center: (el: Element) => Point,
  pulse: (el: Element, intensity: number) => void,
) {
  const star = get('star')
  const deck = get('skate')
  const article = page.querySelector('article')!
  const point = (name: string) => center(get(name))
  const width = (name: string) => get(name).offsetWidth
  let race: Race | undefined
  let guide: Point[] = []
  let trace: Sample[] = []
  let trailEnd = 0
  let trailLift = 0
  let tailAge = 0
  let lap = 0
  let top = 0
  let foot = 0
  let night = false
  let g: CanvasRenderingContext2D
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  const ease = (t: number) => t * t * (3 - 2 * t)
  const span = (a: number[], b: number[]) => hypot(a[0] - b[0], a[1] - b[1])
  function loop(start: number[]) {
    const [x, y] = start
    const right = stage.w - article.offsetLeft
    if (stage.small) {
      const y0 = top >= 150
        ? top - 37
        : 57
      const y1 = stage.h - 34
      const inset = max(11, article.offsetLeft * 0.47)
      const path = [
        start,
        [x - 22, y + 55],
        [stage.w * 0.14, y + 9],
        [stage.w * 0.12, y1 - 8],
        [stage.w * 0.34, y1],
        [stage.w * 0.68, y1],
        [stage.w * 0.88, y1 - 62],
        [stage.w - inset - 5, foot + 81],
        [stage.w - inset, foot - 92],
        [stage.w - inset, y0 + 122],
        [stage.w - inset - 7, y0 + 12],
        [stage.w * 0.78, y0],
      ]
      if (top < 105)
        path.push([stage.w * 0.69, 54], [stage.w * 0.57, 97])
      else path.push([stage.w * 0.43, y0 + 4], [stage.w * 0.13, y0 + 9])
      return path.concat([
        [inset, y0 + 111],
        [inset, foot - 98],
        [inset + 5, foot + 28],
        [x - 30, y - 58],
        start,
      ])
    }
    const edge = article.offsetLeft
    const hi = top - 23
    const lo = stage.h - 24
    const z = lap++ % 2 === 0
      ? 1
      : -1
    const path = [
      start,
      [edge * 0.76, lo - 8],
      [stage.w * 0.46, lo],
      [right + edge * 0.16, lo - 6],
      [stage.w - edge * 0.21, stage.h * 0.817],
      [right + edge * 0.34, stage.h * 0.655],
      [stage.w - edge * 0.16, stage.h * 0.47],
      [stage.w - edge * 0.33, stage.h * 0.225],
      [right + edge * 0.09, hi + 3],
      [stage.w * 0.53, hi - 1],
      [
        max(238, edge * 0.94),
        hi + 5,
      ],
      [
        edge * 0.61,
        max(133, stage.h * 0.175),
      ],
      [edge * 0.24, stage.h * 0.263],
      [edge * 0.53, stage.h * 0.47],
      [edge * 0.19, stage.h * 0.69],
      start,
    ]
    return z > 0
      ? path
      : path.reverse()
  }
  function curve(points: number[][], hand = false) {
    const pts = points.slice(0, -1).map(([x, y]) => [
      clamp(x, 22, stage.w - 22),
      clamp(y, 36, stage.h - 15),
    ])
    const start = pts[0]
    if (hand) {
      const end = pts[pts.length - 1]
      const len = span(end, start)
      if (len > 42) {
        const dx = (start[0] - end[0]) / len
        const dy = (start[1] - end[1]) / len
        const off = min(36, len * 0.23)
        const along = min(44, len * 0.29)
        const k = end[1] > stage.h * 0.5
          ? -1
          : 1
        const sign = dx * k >= 0
          ? 1
          : -1
        const bend = (p: number[], s: number) => [
          clamp(p[0] + dx * s - dy * off * sign, 22, stage.w - 22),
          clamp(p[1] + dy * s + dx * off * sign, 36, stage.h - 15),
        ]
        pts.push(bend(end, along), bend(start, -along))
      }
    }
    const n = pts.length
    // 周期三次 B 样条在起终点共用切线和曲率，修正首个控制点让滑板准确回到原位。
    pts[0] = start.map((v, k) => (6 * v - pts[n - 1][k] - pts[1][k]) / 4)
    const route = [
      { x: start[0], y: start[1], s: 0 },
    ]
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n]
      const b = pts[i]
      const c = pts[(i + 1) % n]
      const d = pts[(i + 2) % n]
      const count = clamp(Math.ceil(max(span(a, b), span(b, c), span(c, d)) / 3), 6, 160)
      for (let j = 1; j <= count; j++) {
        const t = j / count
        const v = t * t
        const w = v * t
        const f = (k: number) =>
          ((1 - t) ** 3 * a[k] + (4 - 6 * v + 3 * w) * b[k] + (1 + 3 * t + 3 * v - 3 * w) * c[k] + w * d[k]) / 6
        const x = f(0)
        const y = f(1)
        const prev = route[route.length - 1]
        const len = hypot(x - prev.x, y - prev.y)
        if (len > 0.001)
          route.push({ x, y, s: prev.s + len })
      }
    }
    return route
  }
  function sample(r: Race, u: number) {
    const path = r.path
    const dist = path[path.length - 1].s * u
    let j = r.cursor
    while (j < path.length - 2 && path[j + 1].s < dist) j++
    r.cursor = j
    const p = path[j]
    const q = path[j + 1]
    const v = clamp((dist - p.s) / (q.s - p.s), 0, 1)
    const a = path[max(j - 3, 0)]
    const b = path[min(j + 4, path.length - 1)]
    return [
      mix(p.x, q.x, v),
      mix(p.y, q.y, v),
      Math.atan2(b.y - a.y, b.x - a.x),
    ]
  }
  function pose(el: HTMLElement, x: number, y: number, s: number, angle: number) {
    const [left, base] = el === star
      ? race!.back
      : race!.rest
    el.style.transform
      = `translate(${x - left}px,${y - base}px) rotate(${angle}rad) scale(${s})`
  }
  function dock(x: number, y: number, size: number, theta: number) {
    const height = size * 0.46
    return [x + sin(theta) * height, y - cos(theta) * height]
  }
  function raceStart(boost = false, custom?: number[][], origin?: Point, drop?: Point) {
    if (race)
      return
    top = article.offsetTop
    foot = top + article.offsetHeight
    if (reduce.matches) {
      shades()
      status.textContent = '星星戴上墨镜'
      return
    }

    const rest = [deck.offsetLeft, deck.offsetTop]
    const home = [
      rest[0],
      stage.small
        ? max(rest[1], foot + width('skate') * 0.83 + 12)
        : rest[1],
    ]
    const back = [star.offsetLeft, star.offsetTop]
    if (custom)
      custom[0] = custom[custom.length - 1] = home
    const start = origin || point('star')
    const takeoff = drop ?? point('skate')
    const route = curve(custom || loop(home), !!custom)
    if (route.length < 2)
      return
    const duration = clamp(route[route.length - 1].s / (boost ? 865 : 650), 1.38, 5.6)

    race = {
      boost,
      home,
      rest,
      back,
      start,
      takeoff,
      path: route,
      cursor: 0,
      age: 0,
      duration,
      bw: width('skate'),
      sw: width('star'),
      bank: 0,
      side: article.offsetLeft,
    }
    guide = []
    trace = route
    trailEnd = 0
    tailAge = 0
    trailLift = min(10, race.bw * 0.07)
    for (const el of [star, deck]) {
      el.classList.remove('entry')
      el.classList.add('racing')
      el.getAnimations().forEach(a => a.cancel())
    }
    drive(0)
  }
  function park(cancel = false) {
    if (!race)
      return
    for (const el of [star, deck]) {
      el.classList.remove('racing')
      el.style.removeProperty('transform')
    }
    if (!cancel && race.boost)
      shades(1400)
    race = undefined
    if (cancel)
      return
    status.textContent = '滑板和星星已回到原位'
    pulse(star, 1.07)
    pulse(deck, 1.05)
  }
  const rampSize = (time: number, duration: number) => clamp(min(time, duration - time) * 5, 0, 1)
  function drive(dt: number) {
    if (!race)
      return
    const r = race
    r.age += dt
    const launch = 0.55
    const land = 0.59
    const travel = r.age - launch
    const [hx, hy] = r.home
    const base = min(r.bw * 0.78, stage.small ? 80 : 108)
    const ratio = 0.752
    if (travel <= 0 || travel >= r.duration) {
      const leaving = travel <= 0
      if (!leaving)
        trailEnd = trace[trace.length - 1].s
      const raw = clamp(leaving
        ? r.age / launch
        : (travel - r.duration) / land, 0, 1)
      if (!leaving && raw >= 1) {
        park()
        return
      }
      const f = leaving
        ? ease(raw)
        : 1 - ease(raw)
      const lift = sin(raw * PI)
      const [px, py] = leaving ? r.takeoff : r.rest
      const [sx, sy] = leaving ? r.start : r.back
      const [ax, ay] = dock(hx, hy, base, 0)
      const x = mix(px, hx, f)
      const y = mix(py, hy, f) - lift * base * 0.31
      const rx = mix(sx, ax, f) + lift * min(r.side * 0.3, 42)
      const ry = mix(sy, ay, f) - lift * min(95, base * 0.85)
      pose(deck, x, y, mix(1, base / r.bw, f), mix(-0.22, TAU, f))
      pose(
        star,
        rx,
        ry,
        mix(1, (base * ratio) / r.sw, f),
        mix(-0.14, 0, f) + (leaving
          ? 0.32 * lift
          : -TAU * ease(raw)),
      )

      return
    }
    const p = travel / r.duration
    const u = p - (sin(TAU * p) * 0.54) / TAU
    const [x, y, a] = sample(r, u)
    const side = clamp((min(x, stage.w - x) - r.side * 0.65) / (r.side * 0.32), 0, 1)
    const strip = stage.small
      ? min(base, max(35, (y - 48) / 0.9))
      : min(base, max(41, min(top, stage.h - foot) * 0.71))
    const nearBorder = min((stage.h - y) / 0.29, y / 0.96, x / 0.58, (stage.w - x) / 0.58)
    const fit = stage.small
      ? strip
      : mix(base, strip, ease(side))
    const size = min(nearBorder, mix(base, fit, rampSize(travel, r.duration)))
    const ramp = min(1, travel / 0.24, (r.duration - travel) / 0.24)
    r.bank += (sin(a) * 0.51 * Math.tanh(cos(a) * 4) - r.bank) * (1 - Math.exp(-12 * dt))
    const theta = (r.bank + 0.035 * sin(17 * travel)) * ramp
    const [sx, sy] = dock(x, y, size, theta)
    pose(deck, x, y, size / r.bw, theta)
    pose(star, sx, sy - 0.017 * size * sin(26 * travel), (size * ratio) / r.sw, theta + 0.07 * cos(a) * ramp)

    trailEnd = trace[trace.length - 1].s * u
    if (ramp > 0.01)
      jet(x, y, a, size, ramp, r.boost, travel)
  }
  function jet(x: number, y: number, angle: number, size: number, f: number, boost: boolean, t: number) {
    const glow = night || boost
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    const z = size / 100
    g.scale(z * f * (1 + 0.1 * sin(t * 45)), z * f)
    g.translate(-23, 0)
    g.fillStyle = glow ? '#21b8ff' : '#ff6748'
    g.strokeStyle = night ? '#bbefff' : '#282038'
    g.lineWidth = 2.5
    g.lineJoin = 'round'
    const l = (boost ? 140 : 95) + sin(t * 57) * 10
    g.beginPath()
    g.moveTo(0, -3)
    g.quadraticCurveTo(-9, -17, -l * 0.71, -12)
    g.lineTo(-l * 0.49, -6)
    g.lineTo(-l, 3)
    g.lineTo(-l * 0.42, 6)
    g.lineTo(-l * 0.65, 13)
    g.quadraticCurveTo(-25, 10, 0, 4)
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(-6, -2)
    g.lineTo(-l * 0.38, -6)
    g.lineTo(-l * 0.29, -2)
    g.lineTo(-l * 0.73, 2)
    g.lineTo(-l * 0.28, 6)
    g.lineTo(-6, 3)
    g.closePath()
    g.fillStyle = glow ? '#c3fff5' : '#ffea75'
    g.fill()
    for (let i = 0; i < 6; i++) {
      const k = (i * 0.382 + t * 2.95) % 1
      const c = i % 2
        ? (glow ? '#88f2ff' : '#ff7547')
        : '#ffd552'
      sparkle(g, -l * 0.6 - k * 81, (i % 2
        ? 1
        : -1) * (10 + 16 * k + 4 * sin(i * 3 + t * 7)), (1 - k) * 6 + 1, c)
    }
    g.restore()
  }
  function tracks(dt: number) {
    const sketch = guide.length > 1
    if (!sketch && (!trace.length || !trailEnd))
      return
    if (!sketch && (!race || race.age >= race.duration + 0.55))
      tailAge += dt
    if (tailAge >= 1.05 && !sketch) {
      trace = []
      tailAge = 0
      return
    }
    const fade = sketch
      ? 0
      : tailAge / 1.05
    const dash = stage.small ? 6 : 9
    const gap = stage.small ? 9 : 12
    g.save()
    g.lineCap = g.lineJoin = 'round'
    g.globalAlpha = sketch
      ? 0.8
      : 1 - fade
    g.setLineDash([dash, gap])
    g.beginPath()
    if (sketch) {
      g.moveTo(...guide[0])
      for (let i = 1; i < guide.length - 1; i++) {
        const a = guide[i]
        const b = guide[i + 1]
        g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
      }
      g.lineTo(...guide[guide.length - 1])
    }
    else {
      // 按实际弧长截取，回收尾线时保持每段虚线在桌面上的位置不变。
      const from = trailEnd * ease(fade)
      g.lineDashOffset = from % (dash + gap)
      g.translate(0, trailLift)
      let i = 1
      while (i < trace.length - 1 && trace[i].s < from) i++
      const cut = (s: number): Point => {
        const a = trace[i - 1]
        const b = trace[i]
        const t = (s - a.s) / (b.s - a.s)
        return [
          mix(a.x, b.x, t),
          mix(a.y, b.y, t),
        ]
      }
      g.moveTo(...cut(from))
      while (i < trace.length - 1 && trace[i].s < trailEnd) {
        g.lineTo(trace[i].x, trace[i].y)
        i++
      }
      g.lineTo(...cut(trailEnd))
    }
    g.strokeStyle = night ? '#7be2fa40' : '#e4746326'
    g.lineWidth = stage.small ? 4.5 : 5.8
    g.stroke()
    g.strokeStyle = night ? '#8dfff2' : '#ff7657'
    g.lineWidth = stage.small ? 2.2 : 2.8
    g.stroke()
    g.restore()
  }
  return {
    get busy() {
      return !!race || guide.length > 0
    },
    frame(ctx: CanvasRenderingContext2D, dt: number) {
      g = ctx
      night = document.documentElement.dataset.desk?.startsWith('n') ?? false
      // 首次获得画布后再反馈，避免降级时播报并未发生的滑行。
      if (race && race.age === 0) {
        if (race.boost)
          shades(9000)
        status.textContent = race.boost ? '星星戴上墨镜，氮气加速' : '星星踏上滑板'
      }
      tracks(dt)
      drive(dt)
      return !!race || guide.length > 0 || trace.length > 0
    },
    start: raceStart,
    sketch() {
      if (reduce.matches || race)
        return
      if (!guide.length)
        guide.push([deck.offsetLeft, deck.offsetTop])
      const at = center(deck)
      if (span(at, guide[guide.length - 1]) > 9 && guide.length < 280)
        guide.push(at)
    },
    release(ok: boolean, drop: Point) {
      const home: Point = [deck.offsetLeft, deck.offsetTop]
      const path = guide
      guide = []
      if (!ok || !path.some(p => span(p, home) > 60))
        return false
      path.push(home)
      raceStart(true, path, undefined, drop)
      return true
    },
    reset() {
      park(true)
      guide = []
      trace = []
    },
  }
}
