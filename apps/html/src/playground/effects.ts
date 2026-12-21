import type { arrange } from './layout'
import { reduce } from './layout'

export type Desk = ReturnType<typeof arrange>
export type Point = [number, number]
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const { cos, sin, max, min } = Math
type Ink = CanvasRenderingContext2D
export function move(el: Element, frames: Keyframe[], duration = 640, easing = 'cubic-bezier(.22,.86,.3,1)') {
  if (!reduce.matches && !document.hidden)
    el.animate(frames, { duration, easing })
}
function canvas(c: HTMLCanvasElement, w: number, h: number) {
  const d = min(2, devicePixelRatio || 1, Math.sqrt(6000000 / (w * h)))
  c.width = Math.round(w * d)
  c.height = Math.round(h * d)
  const g = c.getContext('2d')
  g?.scale(d, d)
  return g
}
export function sparkle(g: Ink, x: number, y: number, r: number, col: string) {
  g.fillStyle = col
  g.beginPath()
  g.moveTo(x, y - r * 1.38)
  g.quadraticCurveTo(x + 0.09 * r, y - 0.1 * r, x + r, y)
  g.quadraticCurveTo(x + 0.09 * r, y + 0.1 * r, x, y + r * 1.38)
  g.quadraticCurveTo(x - 0.09 * r, y + 0.1 * r, x - r, y)
  g.quadraticCurveTo(x - 0.09 * r, y - 0.1 * r, x, y - r * 1.38)
  g.fill()
}
const palette = [
  '#f76b53',
  '#73e6bd',
  '#ffcc34',
  '#a88afb',
  '#628bfb',
  '#ff86be',
  '#1d2023',
]
export function effects({ page, stage }: Desk, ride: { frame: (ctx: Ink, dt: number) => boolean, reset: () => void }) {
  const layer = document.createElement('canvas')
  layer.ariaHidden = 'true'
  let g: Ink | null | undefined
  let bits: { x: number, y: number, l: number, vx: number, vy: number, col: string, a: number }[] = []
  let frame = 0
  let last = 0
  function draw(now: number) {
    frame = 0
    // 仿真触控切换偏好时，媒体查询结果可能先于 change 事件更新。
    if (reduce.matches || document.hidden) {
      stage.reset()
      return
    }
    if (!g) {
      g = canvas(layer, stage.w, stage.h)
      if (!g) {
        // 无画布时仅取消依赖画布的滑行，投篮和贴纸仍可继续。
        reset()
        ride.reset()
        return
      }
      page.append(layer)
    }
    const d = min(0.034, (now - last) / 1000)
    last = now
    const t = now / 1000
    g.clearRect(0, 0, stage.w, stage.h)
    const skating = ride.frame(g, d)
    bits = bits.filter(p => p.l > 0)
    for (const p of bits) {
      p.l -= d * 1.12
      p.x += p.vx * d
      p.y += p.vy * d
      p.vy += 249 * d
      g.save()
      g.translate(p.x, p.y)
      g.scale(max(0, p.l), max(0, p.l))
      g.rotate(p.a + t * 5)
      g.fillStyle = p.col
      g.strokeStyle = '#1d1a1e'
      g.lineWidth = 1.4
      if (p.a % 3 > 1.8) {
        sparkle(g, 0, 0, 9, p.col)
      }
      else {
        g.fillRect(-3, -8, 6, 14)
        g.strokeRect(-3, -8, 6, 14)
      }
      g.restore()
    }
    if (bits.length || skating)
      start()
    else reset()
  }
  function start() {
    if (g === null) {
      ride.reset()
      return
    }
    if (!frame && !document.hidden && !reduce.matches)
      frame = requestAnimationFrame(draw)
  }
  function reset() {
    cancelAnimationFrame(frame)
    frame = 0
    bits = []
    layer.remove()
    layer.width = 0
    if (g)
      g = undefined
  }
  function pop(x: number, y: number, n: number) {
    if (g === null || reduce.matches || document.hidden)
      return
    for (let i = 0; i < n; i++) {
      const a = i * 2.4
      const v = 65 + Math.random() * 148
      bits.push({
        x,
        y,
        vx: v * cos(a),
        vy: v * sin(a) - 65,
        l: 1,
        col: palette[i % 7],
        a,
      })
    }
    bits = bits.slice(-136)
    start()
  }
  return { pop, reset, start }
}
