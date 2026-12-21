import type { Point } from './effects'
import type { Motion } from './motion'
import { reduce } from './layout'

const { floor, min } = Math

export function basketball(motion: Motion) {
  const { scene, stage, get, one, status, state, finish, move, pulse, point, width, flight, arc, pop, ride, shades } = motion
  const star = get('star')
  let score = 0
  let scoreTimer = 0

  function dribble() {
    if (state.shooting || ride.busy)
      return
    const ball = get('ball')
    if (reduce.matches) {
      ball.style.rotate = ball.style.rotate === '80deg'
        ? '0deg'
        : '80deg'
      return
    }
    state.shooting = true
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
        finish('shooting')
      })
  }

  function flipScore(add: number) {
    if (state.interrupted)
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
    if (state.shooting || ride.busy)
      return
    state.shooting = true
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
      const [sx, sy] = point('star')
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
    finish('shooting')
  }

  function clearScore() {
    clearTimeout(scoreTimer)
    scene.querySelector('.score')?.remove()
  }
  return { shoot, dribble, clearScore }
}
