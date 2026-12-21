import type { Desk, Point } from './effects'
import { expression, smileys } from './art'
import { basketball } from './basketball'
import { move as animate, clamp, effects } from './effects'
import { reduce } from './layout'
import { skate } from './skate'
import { stickers } from './stickers'

const { abs, min, max, hypot, floor } = Math
function setup(desk: Desk) {
  const { page: scene, stage, get } = desk
  const one = (selector: string) => scene.querySelector<HTMLElement | SVGElement>(selector)!

  const status = document.createElement('div')
  status.className = 'alertbox'
  status.setAttribute('aria-live', 'polite')
  scene.append(status)
  const state = {
    shooting: false,
    printing: false,
    lifting: false,
    interrupted: false,
  }
  function finish(action: 'shooting' | 'printing') {
    state[action] = false
    if (!state.shooting && !state.printing)
      state.interrupted = false
  }
  // 中断时保留已发起的贴纸存取，静默完成余下步骤，跳过新的视觉反馈。
  function move(...args: Parameters<typeof animate>) {
    if (!state.interrupted)
      animate(...args)
  }
  const center = (el: Element): Point => {
    const a = el.getBoundingClientRect()
    const r = scene.getBoundingClientRect()
    return [a.left + a.width * 0.5 - r.left, a.top + a.height * 0.5 - r.top]
  }
  const point = (key: string) => center(get(key))
  const width = (key: string) => get(key).offsetWidth
  const pulse = (el: Element, intensity = 1.18) =>
    move(
      el,
      [
        { scale: '1' },
        {
          scale: String(intensity),
        },
        { scale: '.94' },
        { scale: '1' },
      ],
      540,
    )
  const ride = skate(desk, status, shades, center, pulse)
  const { pop: burst, reset, start } = effects(desk, ride)
  function pop(...args: Parameters<typeof burst>) {
    if (!state.interrupted)
      burst(...args)
  }
  function flight(svg: string, size: number, frames: number[][], ms: number, ease = 'linear') {
    if (reduce.matches || state.interrupted || document.hidden)
      return Promise.resolve()
    const node = document.createElement('div')
    node.className = 'flyer'
    node.setAttribute('aria-hidden', 'true')
    node.style.width = `${size}px`
    node.innerHTML = svg
    scene.append(node)
    const anim = node.animate(
      frames.map(([x, y, s = 1, r = 0, o = 1]) => ({
        transform: `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`,
        opacity: o,
      })),
      { duration: ms, easing: ease, fill: 'forwards' },
    )
    return anim.finished.catch(() => {}).then(() => node.remove())
  }
  const arc = (a: number[], b: number[], height: number, r = 0, s = 1, final = 1) =>
    Array.from({ length: 25 }, (_, i) => {
      const t = i / 24
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * height,
        s + (final - s) * t,
        r * t,
      ]
    })
  let shadesTimer = 0
  function shades(ms = 2300) {
    clearTimeout(shadesTimer)
    scene.classList.add('party')
    shadesTimer = window.setTimeout(() => scene.classList.remove('party'), ms)
  }

  function resetEffects() {
    clearTimeout(shadesTimer)
    scene.classList.remove('party')
    reset()
    ride.reset()
    state.interrupted = state.shooting || state.printing
  }
  return {
    scene,
    stage,
    get,
    one,
    status,
    state,
    finish,
    move,
    pulse,
    point,
    center,
    width,
    flight,
    arc,
    pop,
    ride,
    shades,
    start,
    resetEffects,
  }
}
export type Motion = ReturnType<typeof setup>

export function play(desk: Desk, recolor: (el: HTMLElement) => void, night: () => void) {
  const motion = setup(desk)
  const { stage, get, one, state, move, pulse, point, center, pop, ride, start, scene, resetEffects } = motion
  const { props } = desk
  const { shoot, dribble, clearScore } = basketball(motion)
  const { badge, prize, archive, swap } = stickers(motion)
  let active: HTMLButtonElement | undefined
  const star = get('star')
  const deck = get('skate')
  function race(boost = false, origin?: Point) {
    if (state.shooting || active === star)
      return
    ride.start(boost, undefined, origin)
    if (ride.busy)
      start()
  }
  const leaf = one('.mood')
  let mood = 0
  let turnTimer = 0
  function flip(rapid = false) {
    const next = Math.random() < 0.042
      ? 7
      : (mood + 1 + floor(Math.random() * 6)) % 7
    mood = next
    const speed = rapid ? 111 : 375
    const plate = get('flip')
    plate.ariaLabel = `机械表情牌，${smileys[next][0]}，长按连翻`
    leaf.innerHTML = expression(next)
    if (reduce.matches)
      return
    leaf.getAnimations().forEach(a => a.cancel())
    move(
      leaf,
      [
        { opacity: 0, transform: 'scaleY(.08)' },
        { opacity: 1, transform: 'scaleY(1.11)' },
        { opacity: 1, transform: 'scaleY(1)' },
      ],
      speed,
    )
    const flap = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    for (const [k, v] of Object.entries({
      x: 20,
      y: 31,
      width: 114,
      height: 36,
      rx: 4,
      fill: '#fff4cd',
      stroke: 'none',
    }))
      flap.setAttribute(k, String(v))
    flap.style.transformOrigin = '77px 67px'
    leaf.after(flap)
    flap
      .animate(
        [
          { transform: 'scaleY(1)' },
          { transform: 'scaleY(0)', fill: '#f2cc87' },
          { transform: 'scaleY(-1)', opacity: 0.72 },
          { transform: 'scaleY(-1)', opacity: 0 },
        ],
        { duration: speed * 0.88, easing: 'ease-in-out' },
      )
      .finished
      .catch(() => {})
      .then(() => flap.remove())
    if (!rapid)
      pulse(plate, 1.09)
    if (next === 7 && !rapid)
      pop(...point('flip'), 17)
  }
  const disk = get('floppy')
  function action(el: HTMLElement) {
    if (el === deck) {
      race()
    }
    else if (el === star) {
      void shoot(2)
    }
    else if (el === get('ball')) {
      dribble()
    }
    else if (el === get('hoop')) {
      void shoot(3)
    }
    else if (el === get('flip')) {
      flip()
    }
    else if (el === get('coin') || el === get('machine')) {
      void prize()
    }
    else if (el === disk) {
      void swap()
    }
    else if (el === badge) {
      void archive()
    }
    else if (el === get('switcher')) {
      night()
    }
    else if (el === get('pointer')) {
      recolor(el)
      pop(...point('pointer'), 20)
    }
  }
  const target = (el: HTMLElement) =>
    el === star
      ? deck
      : el === badge
        ? disk
        : el === get('ball')
          ? get('hoop')
          : el === get('coin')
            ? get('machine')
            : undefined
  function near(a: HTMLElement, b: HTMLElement) {
    const [x, y] = center(a)
    const [u, v] = center(b)
    return hypot(x - u, y - v) < a.offsetWidth * 0.3 + b.offsetWidth * 0.53
  }
  let cancel: (() => void) | undefined
  const spring = (el: HTMLElement, x: number, y: number, vx = 0, vy = 0) => {
    if (reduce.matches)
      return
    // 平移独立于初始角度，松手时位移不会被按钮自身的旋转再次旋转。
    const origin = el === badge
      ? '0px'
      : '-50%'
    const style = getComputedStyle(el)
    const originY = el === badge && style.translate === 'none'
      ? '0px'
      : '-50%'
    const angle = Number.parseFloat(style.rotate) || 0
    const frames = Array.from({ length: 52 }, (_, i) => {
      const translate = `calc(${origin} + ${x}px) calc(${originY} + ${y}px)`
      const rotate = `${clamp(x * 0.09, -14, 14) + angle * Math.min(1, i / 12)}deg`
      vx += (-89 * x - 10 * vx) / 60
      vy += (-89 * y - 10 * vy) / 60
      x += vx / 60
      y += vy / 60
      return { translate, rotate, transform: 'none' }
    })
    el.animate(frames, { duration: 866, fill: 'backwards' })
  }
  for (const el of [...props, badge]) {
    let skip = false
    el.oncontextmenu = e => e.preventDefault()
    el.onpointerdown = (e) => {
      if (
        e.button !== 0
        || !e.isPrimary
        || active
        || ((state.shooting || ride.busy) && (el === star || el === get('ball') || el === deck))
        || (state.printing && (el === badge || el === get('coin')))
      ) {
        return
      }
      const id = e.pointerId
      active = el
      skip = false
      state.lifting = el === badge
      el.classList.remove('entry')
      el.setPointerCapture(id)
      const aim = target(el)
      let vx = 0
      let vy = 0
      let x = 0
      let y = 0
      let stamp = e.timeStamp
      let long = false
      let timer = 0
      if (el === get('flip') || el === deck) {
        timer = window.setTimeout(() => {
          long = skip = true
          if (el === deck) {
            el.classList.add('wind')
            return
          }
          flip(true)
          if (!reduce.matches)
            turnTimer = window.setInterval(flip, 126, true)
        }, 365)
      }
      function drag(ev: PointerEvent) {
        if (ev.pointerId !== id || long)
          return
        const dx = ev.clientX - e.clientX
        const dy = ev.clientY - e.clientY
        if (!skip && hypot(dx, dy) < 5)
          return
        clearTimeout(timer)
        const dt = max(12, ev.timeStamp - stamp)
        vx = clamp(((dx - x) * 1000) / dt, -640, 640)
        vy = clamp(((dy - y) * 1000) / dt, -640, 640)
        x = dx
        y = dy
        stamp = ev.timeStamp
        if (!skip) {
          el.getAnimations().forEach(a => a.cancel())
          el.classList.add('held')
          skip = true
        }
        el.style.transform = `translate(${x}px,${y}px) rotate(${clamp(x * 0.09, -14, 14)}deg)`
        if (el === deck) {
          ride.sketch()
          if (ride.busy)
            start()
        }
        if (aim)
          aim.classList.toggle('aim', near(el, aim))
        if (el === get('machine')) {
          const shift = clamp(vx * 0.011, -7, 7)
          one('.balls').style.translate = `${shift}px ${-abs(shift) * 0.53}px`
        }
      }
      function end(ev?: PointerEvent) {
        if (ev && ev.pointerId !== id)
          return
        const ok = ev?.type === 'pointerup'
        if (ok && (ev.clientX - e.clientX !== x || ev.clientY - e.clientY !== y))
          drag(ev)
        clearTimeout(timer)
        clearInterval(turnTimer)
        el.onpointermove = el.onpointerup = el.onpointercancel = el.onlostpointercapture = null
        active = cancel = undefined
        state.lifting = false
        if (el.hasPointerCapture(id))
          el.releasePointerCapture(id)
        if (!ok)
          skip = true
        if (long) {
          if (el === deck) {
            el.classList.remove('wind')
            if (ok)
              race(true)
            return
          }
          if (ok)
            flip()
          return
        }
        if (!skip)
          return
        const hit = ok && aim && near(el, aim)
        const at = center(el)
        aim?.classList.remove('aim')
        el.classList.remove('held')
        el.style.transform = ''
        if (el === get('machine')) {
          one('.balls').style.translate = ''
          move(one('.balls'), [
            { translate: '0 -5px' },
            { translate: '0 3px' },
            { translate: '0 0' },
          ], 340)
        }
        if (el === deck && ride.release(ok, at)) {
          start()
          return
        }
        if (hit) {
          if (el === star) {
            race(true, at)
            return
          }
          if (el === badge)
            void archive(at)
          else if (el === get('coin'))
            void prize(at)
          else void shoot(2, at)
        }
        else if (ok) {
          spring(el, x, y, vx, vy)
        }
      }
      el.onpointermove = drag
      el.onpointerup = el.onpointercancel = el.onlostpointercapture = end
      cancel = end
    }
    el.onclick = (e) => {
      if (e.detail === 0 || (!skip && !active))
        action(el)
    }
  }
  const eyes = one('.star .pupils')
  const gloss = one('.specs .gloss')
  const diskEyes = one('.floppy .pupils')
  let eyeX = 0
  let eyeY = 0
  let look: Point | null = null
  let frame = 0
  let stamp = 0
  let origins: number[] | undefined
  let dx = 0
  let dy = 0
  function watch(t: number) {
    const dt = min(0.05, (t - stamp) / 1000)
    stamp = t
    // 装饰位置由 arrange 统一更新，每次布局只读取一次。
    if (look) {
      origins ??= [
        star.offsetLeft,
        star.offsetTop,
        disk.offsetLeft,
        disk.offsetTop,
      ]
      dx = look[0] - origins[0]
      dy = look[1] - origins[1]
      const x = look[0] - origins[2]
      const y = look[1] - origins[3]
      const scale = 3 / max(62, hypot(x, y))
      diskEyes.style.translate = `${x * scale}px ${y * scale}px`
      look = null
    }
    const k = 1 / max(86, hypot(dx, dy))
    const f = 1 - Math.exp(-16 * dt)
    const tx = dx * k * 8.2
    const ty = dy * k * 5.6
    eyeX += (tx - eyeX) * f
    eyeY += (ty - eyeY) * f
    const done = abs(tx - eyeX) + abs(ty - eyeY) < 0.01
    if (done) {
      eyeX = tx
      eyeY = ty
    }
    eyes.style.translate = `${eyeX}px ${eyeY}px`
    gloss.style.translate = `${eyeX * 0.47}px ${eyeY * 0.55}px`
    frame = done
      ? 0
      : requestAnimationFrame(watch)
  }
  const pos = (e: MouseEvent): Point => [e.clientX, e.pageY]
  scene.onpointermove = (e) => {
    if (reduce.matches || e.pointerType === 'touch')
      return
    look = pos(e)
    if (!frame)
      frame = requestAnimationFrame(watch)
  }
  scene.onpointerleave = () => {
    look = null
    dx = dy = 0
    diskEyes.style.translate = '0 0'
    if (!frame && !reduce.matches)
      frame = requestAnimationFrame(watch)
  }
  scene.onclick = (e) => {
    if (e.target === scene || e.target === one('.content'))
      pop(...pos(e), 23)
  }
  stage.reset = () => {
    cancel?.()
    resetEffects()
    clearScore()
    cancelAnimationFrame(frame)
    frame = 0
    origins = undefined
    dx = dy = eyeX = eyeY = 0
    look = null
    eyes.style.translate = gloss.style.translate = diskEyes.style.translate = ''
    const stopping = reduce.matches || document.hidden
    for (const a of scene.getAnimations({ subtree: true })) {
      const target = (a.effect as KeyframeEffect).target
      if (!(a instanceof CSSAnimation) && (target?.closest('.prop,.stuck,.flyer,.score') || (stopping && target?.closest('article'))))
        a.cancel()
    }
  }
  reduce.addEventListener('change', stage.reset)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden)
      stage.reset()
  })
  window.addEventListener('pagehide', stage.reset)
  return () =>
    props.forEach((el, i) => {
      if (active !== el && !(ride.busy && (el === star || el === deck)))
        spring(el, 0, 0, Math.cos(i * 3) * 145, -260)
    })
}
