import type { Toy } from './art'
import { drawings, palette, pixelHeart, stars, svg } from './art'

// 两组坐标分别对应 1440×940 和 680×1450 的定稿，尺寸为插画宽度。
const layout = {
  clock: ['钟面切换昼夜', 189, 256, 199, 0, 123, 171],
  switch: ['深色主题', 478, 123, 168, 6, 331, 164],
  cmd: ['旋转指令键', 370, 422, 119, 13, 550, 162],
  heart: ['弹出爱心', 101, 460, 86, -15, 81, 323],
  vinyl: ['唱片', 218, 642, 221, -12, 249, 316],
  plane: ['放飞纸飞机', 410, 818, 133, -5, 424, 317],
  pebble: [
    '戳破泡泡，稍后自动恢复',
    93,
    843,
    73,
    8,
    590,
    322,
  ],
  hello: ['弹跳问候', 715, 96, 202, -8, 87, 1078],
  pad: ['弹出像素爱心', 719, 832, 184, -5, 252, 1104],
  bulb: ['灯泡', 1192, 144, 176, 13, 425, 1107],
  eq: ['拾音条', 1309, 341, 180, 10, 594, 1109],
  camera: ['按下快门', 1088, 390, 189, -12, 93, 1313],
  cloud: ['逗逗云朵', 1206, 578, 205, -5, 261, 1271],
  dial: [
    '切换播放节奏',
    1305,
    735,
    166,
    15,
    427,
    1276,
  ],
  play: ['播放键', 1037, 761, 113, -12, 590, 1265],
} as const satisfies Record<Toy, [string, number, number, number, number, number, number]>

export const names = Object.keys(layout) as Toy[]

export function span(parent: Element, name: string) {
  const el = document.createElement('span')
  el.className = name
  parent.append(el)
  return el
}

// 首行出现在卡片上方时只放时钟和开关，正中留给复制提示。
const secondRow = [
  'heart',
  'vinyl',
  'cmd',
  'plane',
  'pebble',
]

export function arrange(root: HTMLElement, cancelFlight: () => void) {
  const page = root.parentElement!
  const card = page.querySelector<HTMLElement>('.info_card')!
  const nav = page.querySelector<HTMLElement>('header')!
  const sky = stars()
  const art = drawings()
  const buttons = {} as Record<Toy, HTMLButtonElement>
  const items = names.map((name, i) => {
    const [title, x, y, width, tilt, mx, my] = layout[name]
    const short = [
      'eq',
      'switch',
      'hello',
      'pad',
      'cloud',
    ].includes(name)
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.ariaLabel = title
    btn.dataset.toy = name
    btn.style.setProperty('--tilt', `${tilt}deg`)
    const floating = span(btn, 'float')
    floating.ariaHidden = 'true'
    floating.style.animationDuration = `${name === 'switch'
      ? 5.2
      : 2.6 + i % 5 * 0.42}s`
    floating.style.animationDelay = `-${i * 0.57}s`
    const body = span(floating, 'body')
    body.append(svg('svg', {
      class: 'art',
      viewBox: short ? '0 33 200 134' : '0 0 200 200',
    }, ...art[name]))
    if (name === 'camera')
      span(floating, 'ticket')
    if (name === 'pad')
      floating.append(pixelHeart())
    buttons[name] = btn
    return {
      name,
      btn,
      floating,
      x,
      y,
      width,
      mx,
      my,
      short,
      amp: name === 'switch'
        ? 2
        : 5 + i % 4,
    }
  })

  function resize() {
    const w = page.clientWidth
    const left = card.offsetLeft
    const top = card.offsetTop
    const bottom = top + card.offsetHeight
    const head = nav.offsetTop + nav.offsetHeight
    const narrow = !!getComputedStyle(root).getPropertyValue('--compact')
    const h = page.clientHeight - (Number.parseFloat(page.style.getPropertyValue('--extra')) || 0)
    const baseScale = narrow
      ? Math.min(1, w / 680)
      : Math.min(left / 495, h / 940, 1.4)
    // 窄屏放不下的行移到卡片下方。
    const row = Math.max(74, 150 * baseScale)
    const above = Math.min(2, Math.floor((top - head) / row))
    page.style.setProperty('--extra', `${narrow
      ? Math.max(0, Math.ceil(bottom + (4 - above) * row - h))
      : 0}px`)
    cancelFlight()
    sky.setAttribute('preserveAspectRatio', narrow ? 'xMidYMid slice' : 'none')
    for (const { name, btn, floating, x, y, width, mx, my, short, amp } of items) {
      // 放大文字会撑高卡片，正上方和正下方只能用剩余的空间。
      const center = !narrow && (name === 'hello' || name === 'pad')
      let scale = center
        ? Math.min(baseScale, top / 207, (h - bottom) / 207)
        : baseScale
      if (name === 'hello' && center && top >= 130)
        scale = Math.min(scale, (top - 68) / 160)
      const size = (narrow
        ? Math.min(132, width * 0.5 + 35)
        : width) * scale
      let cx = x < 495
        ? x * left / 495
        : w - (1440 - x) * left / 495
      let cy = y * h / 940
      if (narrow) {
        cx = mx * w / 680
        let index = my < 695
          ? Math.round((my - 164) / 155)
          : 2 + Math.round((my - 1100) / 177)
        if (above && index < 2) {
          const slot = secondRow.indexOf(name)
          if (slot >= 0) {
            index = 1
            cx = w * (slot + 0.5) / secondRow.length
          }
          else {
            cx = w * (name === 'clock'
              ? 0.15
              : 0.85)
          }
        }
        cy = index < above
          ? (head + top) / 2 + (index + 0.5 - above / 2) * row
          : bottom + (index - above + 0.5) * row
      }
      else if (center) {
        cx = w / 2 + (x - 720) * scale
        if (name === 'pad') {
          cy = bottom + (h - bottom) * (y - 733) / 207
        }
        // 矮屏的问候与提示并排，其余视口仍居中。
        else if (top < 130) {
          cx += 82 + size / 2
          cy = top * y / 207
        }
        else {
          cy = Math.max(top * y / 207, 66 + size * 0.36)
        }
      }
      else if (name === 'switch') {
        // 超宽屏给问候留白，卡片变高时改为绕开左上角。
        cx = Math.min(cx, x * w / 1440)
        if (cy + size * 0.4 > top - 12 || cx - size / 2 < 380) {
          cx = left - size / 2 - 14
          if (cx - size / 2 < 380)
            cy = Math.max(cy, head + size * 0.34 + 15)
        }
      }
      btn.style.left = `${cx}px`
      btn.style.top = `${cy}px`
      floating.style.width = `${size}px`
      floating.style.height = `${size * (short ? 0.67 : 1)}px`
      floating.style.setProperty('--amp', `${amp * scale}px`)
    }
  }
  // 先量卡片留白，再一次性插入定位好的图形，省去未定位时的整组布局。
  resize()
  root.append(palette(), sky, ...items.map(item => item.btn))
  const observer = new ResizeObserver(resize)
  observer.observe(root)
  observer.observe(card)
  observer.observe(nav)
  return {
    buttons,
    disconnect: () => {
      observer.disconnect()
      page.style.removeProperty('--extra')
    },
  }
}
