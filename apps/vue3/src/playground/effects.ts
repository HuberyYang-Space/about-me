import type { Toy } from './art'
import { prints, svg } from './art'
import { names, span } from './layout'

const effects = new WeakMap<Element, Animation>()

function draw(el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, duration: number, options: KeyframeAnimationOptions = {}) {
  effects.get(el)?.cancel()
  const animation = el.animate(frames, { duration, easing: 'cubic-bezier(.27,.67,.27,1)', ...options })
  effects.set(el, animation)
  return animation
}

export function enter(buttons: Record<Toy, HTMLButtonElement>, start: number) {
  const order = names.slice()
  let delay = Math.max(0, start + 450 - performance.now())
  while (order.length) {
    const [name] = order.splice(Math.floor(Math.random() * order.length), 1)
    const angle = (Math.random() < 0.5
      ? -1
      : 1) * (14 + Math.random() * 32)
    const btn = buttons[name]
    const intro = draw(btn, [
      { opacity: 0, pointerEvents: 'none', transform: `translateY(70px) rotate(${angle}deg) scale(.36)` },
      { pointerEvents: 'auto', offset: 0.1 },
      { opacity: 1, offset: 0.52 },
      { transform: `translateY(-4px) rotate(${-angle * 0.07}deg) scale(1.055)`, offset: 0.72 },
      { opacity: 1, transform: 'none' },
    ], 810, { delay, fill: 'backwards', easing: 'cubic-bezier(.21,.65,.28,1)' })
    btn.onfocus = () => intro.finish()
    intro.onfinish = intro.oncancel = () => {
      btn.onfocus = null
    }
    delay += 95 * (0.64 + 0.72 * Math.random())
  }
}

function spray(btn: HTMLButtonElement, bubble: boolean) {
  const count = bubble ? 14 : 10
  const width = btn.clientWidth
  const previous = btn.querySelector('.spray')
  previous?.getAnimations({ subtree: true }).forEach(a => a.cancel())
  previous?.remove()
  const group = span(btn, 'spray')
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count + Math.random() * 0.13
    const r = width * (0.56 + Math.random() * 0.3) * (bubble ? 1.25 : 1)
    const p = span(group, 'drop')
    const size = bubble
      ? 5 + Math.random() * 9
      : 9
    p.style.width = p.style.height = `${size}px`
    if (!bubble) {
      p.style.background = [
        'white',
        '#fff9e6',
        '#52f1b1',
        '#ff9dd5',
        '#ffe05b',
      ][i % 5]
    }
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    const animation = draw(p, [
      { opacity: 0, transform: `translate(${x * 0.26}px,${y * 0.26}px) scale(.2)` },
      { opacity: 1, offset: 0.18 },
      { opacity: 0.73, transform: `translate(${x * 0.88}px,${y * 0.88}px) scale(1)`, offset: 0.55 },
      { opacity: 0, transform: `translate(${x}px,${y + (bubble ? 20 : 0)}px) scale(.05)` },
    ], bubble
      ? 510 + Math.random() * 220
      : 830, {
      delay: bubble ? 86 : 0,
      fill: 'backwards',
    })
    animation.onfinish = animation.oncancel = () => {
      p.remove()
      if (!group.childElementCount)
        group.remove()
    }
  }
}

export function burst(btn: HTMLButtonElement, quiet: boolean) {
  const body = btn.querySelector('.body')!
  if (effects.get(body)?.playState === 'running')
    return
  if (quiet) {
    draw(body, [
      { opacity: 0 },
      { opacity: 0 },
    ], 1050)
    return
  }
  spray(btn, true)
  draw(body, [
    { opacity: 1, scale: 1 },
    { opacity: 1, scale: 1.18, offset: 0.07 },
    { opacity: 0, scale: 1.28, offset: 0.104 },
    { opacity: 0, scale: 0.06, offset: 0.68 },
    { opacity: 1, scale: 1.106, offset: 0.86 },
    { opacity: 1, scale: 0.94, offset: 0.94 },
    { opacity: 1, scale: 1 },
  ], 1580, { easing: 'linear' })
}

export function react(name: Toy, buttons: Record<Toy, HTMLButtonElement>) {
  const btn = buttons[name]
  const art = btn.querySelector('.art')!
  if (name === 'heart' || name === 'pad') {
    const partner = buttons[name === 'pad'
      ? 'heart'
      : 'pad']
    draw(partner.querySelector('.body')!, {
      scale: [1, 1.22, 0.93, 1.09, 1],
    }, 675, { delay: 135 })
  }
  if (name === 'pad') {
    draw(art, {
      transform: [
        'none',
        'scale(.9) rotate(-6deg)',
        'rotate(6deg)',
        'rotate(-3deg)',
        'none',
      ],
    }, 490)
    draw(btn.querySelector('.pixel')!, [
      { opacity: 0, transform: 'translateY(20%) scale(.3)' },
      { opacity: 1, transform: 'translateY(-79%) scale(1.08)', offset: 0.26 },
      { opacity: 1, transform: 'translateY(-52%) scale(.88)', offset: 0.43 },
      { opacity: 1, transform: 'translateY(-70%) scale(1.02)', offset: 0.63 },
      { opacity: 0, transform: 'translateY(-105%) scale(.85)' },
    ], 1120)
    return
  }
  const transform = name === 'cmd'
    ? [
        'rotate(0)',
        'rotate(-14deg)',
        'rotate(10deg)',
        'rotate(-4deg)',
        'rotate(0)',
      ]
    : [
        'scale(1)',
        'scale(.86,1.13)',
        'scale(1.14,.9)',
        'scale(.98,1.03)',
        'scale(1)',
      ]
  draw(art, { transform }, 730)
  if (name === 'hello') {
    btn.querySelectorAll('text').forEach((el, i) => draw(el, {
      transform: ['translateY(0)', 'translateY(-20px)', 'translateY(0)'],
    }, 420, { delay: 60 * i }))
  }
  if (name === 'heart' || name === 'bulb')
    spray(btn, false)
}

export function camera(root: HTMLElement, btn: HTMLButtonElement) {
  const ticket = btn.querySelector<HTMLElement>('.ticket')!
  const light = span(root, 'lightleak')
  const scope = span(root, 'scope')
  for (let i = 0; i < 4; i++)
    span(scope, 'corner')
  let index = 0

  return (quiet: boolean) => {
    const previous = effects.get(ticket)
    if (previous?.playState === 'running')
      return
    const [name, drawLogo] = prints[index]
    index = (index + 1) % prints.length
    ticket.dataset.logo = name
    ticket.replaceChildren(svg('svg', { viewBox: '0 0 100 100' }, svg('g', { transform: 'translate(6 6) scale(.88)' }, ...drawLogo())))
    const printed = { opacity: 1, transform: 'translateY(-87%) rotate(9deg) scale(.96)' }
    if (quiet) {
      draw(ticket, [printed, printed], 1550)
      return
    }

    const strength = document.documentElement.dataset.theme === 'dark'
      ? 0.23
      : 0.37
    draw(scope, [
      { opacity: 0, transform: 'scale(1.009)' },
      { opacity: 0.85, transform: 'scale(1)', offset: 0.26 },
      { opacity: 0.55, transform: 'scale(1)', offset: 0.54 },
      { opacity: 0, transform: 'scale(1.009)' },
    ], 810, { easing: 'ease-in-out' })
    draw(light, [
      { opacity: 0, transform: 'scale(1.115)' },
      { opacity: strength, transform: 'scale(1)', offset: 0.31 },
      { opacity: strength * 0.74, transform: 'scale(1.018)', offset: 0.49 },
      { opacity: 0, transform: 'scale(1.13)' },
    ], 890, { easing: 'cubic-bezier(.34,.02,.32,1)' })
    draw(btn.querySelector('.glint')!, [
      { opacity: 0, transform: 'scale(.25)' },
      { opacity: 0.95, transform: 'scale(1)', offset: 0.4 },
      { opacity: 0, transform: 'scale(.45)' },
    ], 470, { delay: 55 })
    draw(btn.querySelector('.snap-button')!, {
      transform: ['translateY(0)', 'translateY(9px)', 'translateY(0)'],
    }, 370)
    draw(btn.querySelector('.aperture')!, {
      transform: ['rotate(0) scale(1)', 'rotate(70deg) scale(.64)', 'rotate(180deg) scale(1)'],
    }, 690)
    draw(btn.querySelector('.art')!, {
      transform: [
        'none',
        'scale(1.045)',
        'scale(.94)',
        'scale(1.04)',
        'none',
      ],
    }, 790)
    draw(ticket, [
      { opacity: 0, transform: 'translateY(20%) rotate(0deg) scale(.58)' },
      { opacity: 1, offset: 0.15 },
      { opacity: 1, transform: 'translateY(-86%) rotate(11deg) scale(.96)', offset: 0.31 },
      { ...printed, offset: 0.80 },
      { opacity: 0, transform: 'translateY(-96%) rotate(13deg) scale(.83)' },
    ], 2100, { delay: 350, easing: 'ease-in-out' })
  }
}

export function flight(root: HTMLElement) {
  const tracer = svg('path', {
    'pathLength': 1,
    'stroke-dasharray': '.23 1',
    'stroke-width': 10,
    'stroke': 'white',
    'fill': 'none',
  })
  const path = svg('path', {
    'mask': 'url(#toy-flight)',
    'fill': 'none',
    'stroke': '#eefffe',
    'stroke-width': 3,
    'stroke-dasharray': '5 14',
    'stroke-linecap': 'round',
  })
  const trail = svg('svg', { 'class': 'trail', 'aria-hidden': 'true' }, svg('defs', {}, svg('mask', { id: 'toy-flight' }, tracer)), path)
  root.append(trail)
  let moves: Animation[] = []
  function cancel() {
    moves.forEach(a => a.cancel())
    moves = []
  }
  function launch(btn: HTMLButtonElement) {
    if (moves.some(a => a.playState === 'running'))
      return
    const x = btn.offsetLeft
    const y = btn.offsetTop
    const narrow = !!getComputedStyle(root).getPropertyValue('--compact')
    const sx = root.clientWidth / (narrow ? 680 : 1440)
    const sy = root.clientHeight / (narrow ? 1450 : 940)
    const point = (a: number, b: number) => `${a * sx} ${b * sy}`
    const [ax, ay] = narrow
      ? [646, 26]
      : [683, 564]
    const arc = narrow
      ? `${point(654, 428)} ${point(589, 590)} S${point(60, 782)} ${point(56, 497)} S${point(270, 510)}`
      : `${point(930, 338)} ${point(1214, 196)} S${point(1381, 794)} ${point(884, 844)} S${point(83, 638)} ${point(270, 575)} C${point(420, 508)} ${point(256, 950)}`
    const d = `M${x} ${y} C${point(ax, ay)} ${arc} ${x} ${y}`
    path.setAttribute('d', d)
    tracer.setAttribute('d', d)
    // 用同一条路径驱动飞机和尾迹，避免起飞时逐点读取 SVG 几何信息。
    const pose = {
      offsetPath: `path("${d}")`,
      rotate: '0deg',
      translate: `calc(50% - ${x}px) calc(50% - ${y}px)`,
    }
    // 起飞以控制点确定切线。返航仅在开始回正时取一次方向，避免小视口末段急弯造成机头翻转。
    const tilt = Number.parseFloat(btn.style.getPropertyValue('--tilt'))
    const angle = (dx: number, dy: number) => Math.atan2(dy, dx) * 180 / Math.PI
    const landing = 90 / 95
    const at = path.getTotalLength() * landing
    const p = path.getPointAtLength(at)
    const q = path.getPointAtLength(at + 2)
    const heading = angle(q.x - p.x, q.y - p.y) + 38
    const turn = (heading - tilt + 540) % 360 - 180
    const frames = [
      {
        ...pose,
        offsetDistance: '0%',
        offsetRotate: `auto ${tilt - angle(ax * sx - x, ay * sy - y)}deg`,
      },
      // 沿用定稿第 1/95 段转向、第 90/95 段开始回正的时机。
      ...Array.from({ length: 16 }, (_, i) => {
        const offset = Math.max(1, i * 6) / 95
        return {
          offset,
          offsetRotate: 'auto 38deg',
          transform: `scale(${1 - 0.57 * Math.sqrt(Math.sin(offset * Math.PI))})`,
        }
      }),
      { offset: landing, offsetRotate: `${tilt + turn}deg` },
      // 缓动曲线在末端很慢，仅在最后约 120ms 接回浮动。
      { offset: 0.999, transform: 'scale(.99)' },
      {
        ...pose,
        offsetDistance: '100%',
        offsetRotate: `${tilt}deg`,
      },
    ]
    const ease = { easing: 'cubic-bezier(.32,.05,.22,1)' }
    moves = [
      draw(btn.querySelector('.float')!, frames, 2850, ease),
      draw(tracer, {
        strokeDashoffset: [0.23, -0.77],
      }, 2850, ease),
      draw(trail, {
        opacity: [0, 0.9, 0.75, 0.8, 0],
      }, 2850),
    ]
  }
  return { launch, cancel }
}
