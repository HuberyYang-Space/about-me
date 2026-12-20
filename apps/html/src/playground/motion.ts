import type { Desk, Point } from './effects'
import { cap, designs, expression, names, outline, smileys, sticker } from './art'
import { move as animate, clamp, effects } from './effects'
import { reduce } from './layout'
import { skate } from './skate'

const { abs, min, max, hypot, floor } = Math
export function play(desk: Desk, recolor: (el: HTMLElement) => void, night: () => void) {
  const { page: scene, stage, get, props } = desk
  const one = (selector: string) => scene.querySelector<HTMLElement | SVGElement>(selector)!

  const badge = document.createElement('button')
  badge.className = 'stuck'
  badge.type = 'button'
  badge.ariaLabel = '把贴纸放回软盘'
  one('.contact').append(badge)
  const status = document.createElement('div')
  status.className = 'alertbox'
  status.setAttribute('aria-live', 'polite')
  scene.append(status)
  let scoreTimer = 0
  // 中断时保留已发起的贴纸存取，静默完成余下步骤，跳过新的视觉反馈。
  let skipFlight = false
  function move(...args: Parameters<typeof animate>) {
    if (!skipFlight)
      animate(...args)
  }
  let score = 0
  let run = false
  let crank = false
  let current = -1
  let previous = -1
  let index = 0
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
  let active: HTMLButtonElement | undefined
  const star = get('star')
  const deck = get('skate')
  const ride = skate(desk, status, shades, center, pulse)
  const { pop: burst, reset, start } = effects(desk, ride.frame)
  function pop(...args: Parameters<typeof burst>) {
    if (!skipFlight)
      burst(...args)
  }
  function race(boost = false, origin?: Point) {
    if (run || active === star)
      return
    ride.start(boost, undefined, origin)
    if (ride.busy)
      start()
  }
  let lifting = false
  function flight(svg: string, size: number, frames: number[][], ms: number, ease = 'linear') {
    if (reduce.matches || skipFlight || document.hidden)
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
  const leaf = one('.mood')
  let mood = 0
  let turnTimer = 0
  let shadesTimer = 0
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
  function shades(ms = 2300) {
    clearTimeout(shadesTimer)
    scene.classList.add('party')
    shadesTimer = window.setTimeout(() => scene.classList.remove('party'), ms)
  }
  function dribble() {
    if (run || ride.busy)
      return
    const ball = get('ball')
    if (reduce.matches) {
      ball.style.rotate = ball.style.rotate === '80deg'
        ? '0deg'
        : '80deg'
      return
    }
    run = true
    const limit = stage.small
      ? min(22, width('ball') * 0.42)
      : width('ball') * 0.95
    const frames: Keyframe[] = []
    for (let i = 0; i <= 48; i++) {
      const t = i / 48
      const q = (t * 3) % 1
      const k = q < 0.5
        ? q * 2
        : 2 - 2 * q
      frames.push({
        translate: `-50% calc(-50% + ${limit * k * k * (1.05 - 0.6 * t)}px)`,
        scale: k > 0.88
          ? '1.11 .86'
          : '1',
        rotate: `${t * 355}deg`,
      })
    }
    ball
      .animate(frames, { duration: 1020 })
      .finished
      .catch(() => {})
      .then(() => {
        run = false
        if (!run && !crank)
          skipFlight = false
      })
  }

  function flipScore(add: number) {
    if (skipFlight)
      return
    const before = score
    score += add
    if (floor(before / 6) !== floor(score / 6)) {
      const face = floor(score / 6) % 3

      one('.grin').setAttribute(
        'd',
        ['M72 100q20 36 48 0m-52 2 7-5m41 0 8 5', 'M78 110q24 8 36-11m-5-1 10 3', 'M76 101q19 6 40 0q-20 43-40 0Z'][
          face
        ],
      )
      pulse(get('star'))
    }
    if (add === 3)
      shades(2550)
    status.textContent = `命中 ${add} 分，当前 ${score} 分`
    const b = document.createElement('div')
    const [x, y] = point('hoop')
    b.className = 'score'
    b.textContent = `+${add}`
    b.setAttribute('aria-hidden', 'true')
    b.style.left = `${x + width('hoop') * 0.43}px`
    b.style.top = `${y - width('hoop') * 0.26}px`
    scene.querySelector('.score')?.remove()
    scene.append(b)
    if (reduce.matches) {
      clearTimeout(scoreTimer)
      scoreTimer = window.setTimeout(() => b.remove(), 910)
    }
    else {
      b.animate(
        [
          { scale: 0.3, opacity: 0 },
          { scale: 1.23, opacity: 1, offset: 0.26 },
          { scale: 1, opacity: 1, offset: 0.6 },
          { scale: 1, translate: '-50% -134%', opacity: 0 },
        ],
        { duration: 960 },
      )
        .finished
        .catch(() => {})
        .then(() => b.remove())
    }
  }
  async function shoot(add = 2, drop?: Point) {
    if (run || ride.busy)
      return
    run = true
    const ball = get('ball')
    const bx = width('ball')
    const at = drop || point('ball')
    const rim = point('hoop')
    rim[0] -= width('hoop') * 0.021
    rim[1] += width('hoop') * 0.04
    const hoopScale = min(1, (width('hoop') * 0.47) / bx)
    ball.classList.add('ghost')
    move(one('.starbody'), [
      { scale: '1' },
      { scale: '1.16 .8' },
      { scale: '.92 1.11' },
      { scale: '1' },
    ], 520)
    if (!drop) {
      const [sx, sy] = center(star)
      const hand = [sx + width('star') * 0.35, sy - width('star') * 0.23]
      await flight(ball.innerHTML, bx, arc(at, hand, 14, 65), 180)
      move(star, [
        { translate: '-50% -50%' },
        { translate: '-50% -77%' },
        { translate: '-50% -50%' },
      ], 525)
      await flight(
        ball.innerHTML,
        bx,
        arc(hand, rim, min(rim[1] * 0.51, stage.small ? 36 : 87), add === 3
          ? 600
          : 345, 1, hoopScale),
        add === 3
          ? 710
          : 530,
      )
    }
    else {
      await flight(ball.innerHTML, bx, arc(at, rim, 26, 60, 1, hoopScale), 175)
    }
    move(one('.net'), [
      { scale: '1' },
      { scale: '.86 1.43' },
      { scale: '1.15 .89' },
      { scale: '1' },
    ], 585)
    flipScore(add)
    pop(...rim, add === 3
      ? 33
      : 17)
    const resting = point('ball')
    const below = [rim[0], rim[1] + width('hoop') * 0.43]
    await flight(ball.innerHTML, bx, arc(rim, below, 0, 70, hoopScale, 0.83), 140, 'ease-in')
    const ground = [resting[0], resting[1] + (stage.small
      ? 2
      : min(40, bx * 0.65))]
    await flight(ball.innerHTML, bx, arc(below, ground, 0, 160, 0.83, 1), 202, 'ease-in')
    await flight(ball.innerHTML, bx, arc(ground, resting, 14, 75), 215, 'ease-out')
    ball.classList.remove('ghost')
    pulse(ball, 1.08)
    run = false
    if (!run && !crank)
      skipFlight = false
  }
  function mount(i: number) {
    current = i
    badge.innerHTML = i < 0
      ? ''
      : sticker(i)
    if (i >= 0) {
      badge.ariaLabel = `${names[i]}，点击收回软盘`
      pulse(badge, 1.27)
      status.textContent = `已贴上${names[i]}`
    }
  }
  function record(i: number) {
    previous = i
    one('.saved').innerHTML = i < 0
      ? ''
      : `<g transform="translate(43 63) scale(.495)">${designs[i]}</g>`
    const disk = get('floppy')
    disk.ariaLabel = i < 0
      ? '软盘，抽取第一张贴纸'
      : `软盘，换回${names[i]}`
    move(one('.slide'), [
      { translate: '0' },
      { translate: '-14px 0' },
      { translate: '0' },
    ], 480)
    pulse(disk)
  }
  function landing() {
    const c = badge.getBoundingClientRect()
    const r = scene.getBoundingClientRect()
    return [c.x - r.x + c.width / 2, c.y - r.y + c.height / 2]
  }
  async function storeCard(start?: Point) {
    if (current < 0)
      return
    const i = current
    const a = start || center(badge)
    const sz = badge.offsetWidth
    mount(-1)
    await flight(sticker(i), sz, arc(a, point('floppy'), 28, 25, 1, 0.48), 366, 'ease-in-out')
    record(i)
  }
  async function swap() {
    if (crank || lifting)
      return
    if (previous < 0 && current < 0) {
      pulse(get('floppy'))
      move(one('.slide'), [
        { translate: '0px' },
        { translate: '-16px' },
        { translate: '0px' },
      ], 420)
      return
    }
    crank = true
    const i = previous
    if (current >= 0)
      await storeCard()
    else record(-1)
    if (i >= 0) {
      await flight(sticker(i), badge.offsetWidth, arc(point('floppy'), landing(), 37, -348, 0.67, 1), 408)
      mount(i)
    }
    crank = false
    if (!run && !crank)
      skipFlight = false
  }
  async function prize(drop?: Point) {
    if (crank || lifting)
      return
    crank = true
    const machine = get('machine')
    const coin = get('coin')
    const m = point('machine')
    const mw = width('machine')
    const slot = [m[0] - mw * 0.15, m[1] + mw * 0.31]
    const chute = [m[0] + mw * 0.1, m[1] + mw * 0.42]
    const sz = min(44, max(25, mw * 0.32))
    const old = storeCard()
    coin.classList.add('ghost')
    await flight(
      coin.innerHTML,
      width('coin'),
      arc(drop || point('coin'), slot, drop
        ? 8
        : stage.small ? 32 : 46, 356, 1, 0.28),
      drop ? 205 : 380,
      'ease-in',
    )
    coin.classList.remove('ghost')
    move(coin, [
      { scale: '0' },
      { scale: '1.14' },
      { scale: '1' },
    ], 480)
    await old
    move(one('.turn'), [
      { rotate: '0deg' },
      { rotate: '360deg' },
    ], 450)
    move(
      one('.balls'),
      [
        { translate: '0' },
        { translate: '-5px -8px' },
        { translate: '6px -3px' },
        { translate: '-4px -6px' },
        { translate: '0' },
      ],
      540,
      'ease-in-out',
    )
    move(
      machine,
      [
        { rotate: '5deg' },
        { rotate: '-5deg' },
        { rotate: '7deg' },
        { rotate: '1deg' },
        { rotate: '5deg' },
      ],
      465,
    )
    const stop = landing()
    const bed = [
      chute[0] + (stage.small
        ? mw * 0.58
        : -mw * 0.19),
      min(stage.h - sz * 0.64, chute[1] + mw * 0.64),
    ]
    const split = [bed[0] + (stage.small
      ? mw * 0.44
      : -mw * 0.13), bed[1] - mw * 0.23]
    await flight(
      cap,
      sz,
      [
        [...chute, 0],
        [...chute, 0.15],
        [...chute, 0.75],
        ...arc(chute, bed, 12, 218, 0.75, 1),
      ],
      506,
      'ease-in',
    )
    await flight(cap, sz, arc(bed, split, 38, 331, 1, 1.22), 362, 'ease-out')
    pop(split[0], split[1], 18)
    const i = index++ % designs.length
    for (const k of [-1, 1]) {
      const shell = outline(
        k === 1
          ? '<path fill="#fd7ba6" d="M6 47q41 24 88 0a44 44 0 1 1-88 0Z"/>'
          : '<path fill="#fff6c5" d="M6 47A44 44 0 0 1 94 47q-44 20-88 0Z"/>',
      )
      flight(
        shell,
        sz,
        [
          [...split, 1.22],
          [
            split[0] + k * 29,
            split[1] + k * 47,
            1,
            k * 110,
          ],
          [
            split[0] + k * 58,
            split[1] + k * 45 + 34,
            0.5,
            k * 199,
            0,
          ],
        ],
        466,
      )
    }
    await flight(sticker(i), badge.offsetWidth, arc(split, stop, 24, -350, 0.65, 1), 420, 'ease-in-out')
    mount(i)
    if (previous < 0) {
      pulse(get('floppy'))
      get('floppy').ariaLabel = `软盘，收纳${names[i]}`
    }
    crank = false
    if (!run && !crank)
      skipFlight = false
  }
  async function archive(start?: Point) {
    if (crank || current < 0)
      return
    crank = true
    await storeCard(start)
    crank = false
    if (!run && !crank)
      skipFlight = false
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
    const angle = Number.parseFloat(getComputedStyle(el).rotate) || 0
    const frames = Array.from({ length: 52 }, (_, i) => {
      const translate = `calc(${origin} + ${x}px) calc(-50% + ${y}px)`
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
        || ((run || ride.busy) && (el === star || el === get('ball') || el === deck))
        || (crank && (el === badge || el === get('coin')))
      ) {
        return
      }
      const id = e.pointerId
      active = el
      skip = false
      lifting = el === badge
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
        lifting = false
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
  function watch(t: number) {
    const dt = min(0.05, (t - stamp) / 1000)
    stamp = t
    const dx = look
      ? look[0] - star.offsetLeft
      : 0
    const dy = look
      ? look[1] - star.offsetTop
      : 0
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
  const pos = (e: MouseEvent): Point => [e.clientX, e.clientY + scrollY]
  scene.onpointermove = (e) => {
    if (reduce.matches || e.pointerType === 'touch')
      return
    look = pos(e)
    if (!frame)
      frame = requestAnimationFrame(watch)
    const dx = look[0] - disk.offsetLeft
    const dy = look[1] - disk.offsetTop
    const k = 3 / max(62, hypot(dx, dy))
    diskEyes.style.translate = `${dx * k}px ${dy * k}px`
  }
  scene.onpointerleave = () => {
    look = null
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
    reset()
    ride.reset()
    clearTimeout(shadesTimer)
    clearTimeout(scoreTimer)
    scene.querySelector('.score')?.remove()
    scene.classList.remove('party')
    cancelAnimationFrame(frame)
    frame = 0
    eyeX = eyeY = 0
    look = null
    eyes.style.translate = gloss.style.translate = diskEyes.style.translate = ''
    skipFlight = true
    const stopping = reduce.matches || document.hidden
    for (const a of scene.getAnimations({ subtree: true })) {
      const target = (a.effect as KeyframeEffect).target
      if (!(a instanceof CSSAnimation) && (target?.closest('.prop,.stuck,.flyer,.score') || (stopping && target?.closest('article'))))
        a.cancel()
    }
    if (!run && !crank)
      skipFlight = false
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
