import { artwork, expression } from './art'

export const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export function arrange(card: HTMLElement) {
  const page = card.closest('main')!
  const box = document.createElement('template')
  box.innerHTML = artwork
  box.content.querySelector('.mood')!.innerHTML = expression(0)
  const props = [
    ...box.content.querySelectorAll('button'),
  ]
  const get = (name: string) => props.find(el => el.classList.contains(name))!
  const glints = props.map(() => document.createElement('i'))
  const stage = {
    w: 0,
    top: 0,
    foot: 0,
    h: 0,
    small: false,
    reset: () => {},
  }
  function resize() {
    const w = page.clientWidth
    const top = card.offsetTop
    const ch = card.offsetHeight
    const foot = top + ch
    const side = card.offsetLeft
    const small = w <= 750
    const lower = top < 150
    const unit = Math.min(1.17, Math.max(0.82, w / 390))
    const view = page.clientHeight - (Number.parseFloat(page.style.getPropertyValue('--extra')) || 0)
    const H = Math.max(view, Math.round(foot + (small
      ? (lower ? 389 : 258) * unit
      : 60)))
    if (stage.w === w && stage.h === H && stage.small === small && stage.top === top && stage.foot === foot)
      return
    stage.reset()
    Object.assign(stage, { w, h: H, small, top, foot })
    page.style.setProperty('--extra', `${H - view}px`)
    let decor: number[][]
    function put(name: string, x: number, y: number, z: number, a: number) {
      const el = get(name)
      const style = el.style
      style.left = `${x}px`
      style.top = `${y}px`
      style.width = `${z}px`
      style.rotate = `${a}deg`
      style.setProperty('--from', `calc(-50% + ${(w / 2 - x) * 0.34}px) calc(-50% + ${(top + ch * 0.5 - y) * 0.23}px)`)
    }
    if (!small) {
      const left = (s: number) => s * side
      const right = (s: number) => w - s * side
      const cy = top + ch / 2
      const f = Math.min(side / 270, H / 670, 1.36)
      const y = (v: number) => cy + (v - 0.5) * Math.min(830, H)
      const compact = side < 211
      put('hoop', left(0.59), y(0.22), 119 * f, 6)
      put('star', left(0.355), y(0.467), 161 * f, -8)
      put('ball', left(0.788), y(0.422), 69 * f, 3)
      put('flip', left(0.646), y(0.68), 119 * f, 7)
      put('skate', left(0.365), y(0.855), 157 * f, -13)
      put('machine', right(0.642), y(0.235), 139 * f, 5)
      put('coin', right(0.207), y(0.134), 68 * f, 17)
      put('pointer', right(0.742), y(0.595), 95 * f, -3)
      put('switcher', right(0.342), y(0.463), 132 * f, 10)
      put('floppy', right(0.493), y(0.812), 132 * f, 13)
      decor = [
        [
          left(0.157),
          y(0.204),
          7,
        ],
        [
          left(0.827),
          y(0.55),
          6,
        ],
        [
          left(0.17),
          y(0.72),
          7,
        ],
        [w * 0.294, foot + 30, 7],
        [w * 0.6, top * 0.39, 6],
        [
          right(0.848),
          y(0.083),
          7,
        ],
        [
          right(0.144),
          y(0.308),
          7,
        ],
        [
          right(0.17),
          y(0.689),
          6,
        ],
        [
          right(0.83),
          y(0.866),
          9,
        ],
        [
          right(0.158),
          y(0.929),
          6,
        ],
      ]
      if (compact)
        decor = decor.filter((_, i) => ![1, 5].includes(i))
    }
    else {
      const u = unit
      const gy = lower
        ? foot + 80 * u
        : (top + 62) / 2
      const h = lower
        ? 110 * u
        : top - 62
      const b = Math.min(1.18, u, h / 105)
      // 上排中间给票券留空，篮球靠近卡片上沿。
      const ball = lower
        ? 45 * b
        : Math.min(45 * b, (top - 124) * 0.72)
      const ballY = lower
        ? gy + 10
        : top - ball * 0.75
      put('star', w * 0.15, gy + 4, 87 * b, -8)
      put('ball', w * 0.448, ballY, ball, 0)
      put('hoop', w * 0.85, gy, 85 * b, 7)
      const dy = foot + (lower
        ? 135 * u
        : 0)
      put('flip', w * 0.164, dy + 70 * u, 85 * u, -8)
      put('skate', w * 0.495, dy + 61 * u, 98 * u, -12)
      put('switcher', w * 0.815, dy + 68 * u, 97 * u, 8)
      put('machine', w * 0.177, dy + 182 * u, 91 * u, -5)
      put('coin', w * 0.374, dy + 147 * u, 45 * u, 12)
      put('pointer', w * 0.54, dy + 198 * u, 58 * u, -5)
      put('floppy', w * 0.817, dy + 183 * u, 80 * u, 9)
      decor = [
        [w * 0.335, gy - h * 0.217, 4],
        [w * 0.59, gy - h * 0.02, 6],
        [w * 0.92, gy + h * 0.18, 4],
        [w * 0.328, dy + 78 * u, 5],
        [w * 0.663, dy + 130 * u, 6],
        [w * 0.36, dy + 220 * u, 4],
      ]
    }
    glints.forEach((glint, i) => {
      glint.className = 'glint'
      glint.hidden = !decor[i]
      if (decor[i]) {
        const [x, y, r] = decor[i]
        glint.style.cssText = `left:${x}px;top:${y}px;width:${r * 2}px;animation-delay:${-i / 3}s`
      }
    })
  }
  const delay = [2, 0, 6, 8, 4, 1, 5, 9, 3, 7]
  const start = card.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'scale')?.startTime
  const elapsed = start
    ? performance.now() - Number(start)
    : 0
  props.forEach((el, i) => {
    el.style.setProperty(
      '--delay',
      `${Math.max(0, 300 + delay[i] * 62 - elapsed)}ms`,
    )
    el.style.setProperty('--phase', String(i))
    if (!reduce.matches) {
      el.classList.add('entry')
      const finish = () => el.classList.remove('entry')
      el.addEventListener('focus', finish, { once: true })
      el.addEventListener('animationend', finish, { once: true })
      el.addEventListener('animationcancel', finish, { once: true })
    }
  })
  // 在片段中完成定位，避免读卡片几何时同步布局整组 SVG。
  resize()
  page.append(box.content, ...glints)
  const observer = new ResizeObserver(resize)
  observer.observe(page)
  observer.observe(card)
  return { page, stage, props, get }
}
