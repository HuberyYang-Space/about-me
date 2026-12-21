import type { Point } from './effects'
import type { Motion } from './motion'
import { cap, designs, names, outline, sticker } from './art'

const { min, max } = Math

export function stickers(motion: Motion) {
  const { stage, get, one, status, state, finish, move, pulse, point, center, width, flight, arc, pop } = motion
  const badge = document.createElement('button')
  badge.className = 'stuck'
  badge.type = 'button'
  badge.ariaLabel = '把贴纸放回软盘'
  one('.contact').append(badge)
  let current = -1
  let previous = -1
  let index = 0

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
    if (state.printing || state.lifting)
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
    state.printing = true
    const i = previous
    if (current >= 0)
      await storeCard()
    else record(-1)
    if (i >= 0) {
      await flight(sticker(i), badge.offsetWidth, arc(point('floppy'), center(badge), 37, -348, 0.67, 1), 408)
      mount(i)
    }
    finish('printing')
  }
  async function prize(drop?: Point) {
    if (state.printing || state.lifting)
      return
    state.printing = true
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
    const stop = center(badge)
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
    finish('printing')
  }
  async function archive(start?: Point) {
    if (state.printing || current < 0)
      return
    state.printing = true
    await storeCard(start)
    finish('printing')
  }

  return { badge, prize, archive, swap }
}
