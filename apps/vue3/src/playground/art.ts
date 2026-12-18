type Attributes = Record<string, string | number>
type Shapes = (SVGElement | SVGElement[])[]

export function svg<K extends keyof SVGElementTagNameMap>(name: K, attrs: Attributes, ...children: Shapes) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [attr, value] of Object.entries(attrs))
    el.setAttribute(attr, String(value))
  el.append(...children.flat())
  return el
}

// 每组使用相同的色标位置，切换主题只插值颜色。
const gradients = {
  glassBulb: [
    '#fff9 #ffffff0a #a1faff25 #ffd3ff8c #fffffe',
    '#fff8 #fff6dd0a #ffcc4b25 #ffe4aa70 #fffef0',
  ],
  pearl: [
    '#fff #fcffff #d9e3fa #a1addb #f4faff',
    '#889ac9 #5972a3 #3b5288 #203354 #7998c9',
  ],
  steel: [
    '#656588 #fafefa #adaecd #6e7290 #efeef8',
    '#283854 #b6d7ff #658ac2 #38486c #a8bbeb',
  ],
  aqua: [
    '#fff #96fff9 #21e5be #00b496 #3affda',
    '#bffff8 #5ef6e2 #15bcae #0a675f #43e6d0',
  ],
  gold: [
    '#fffde4 #fffda4 #ffda51 #ff962c #ffdd66',
    '#fffde3 #ffe48d #ffb459 #de7130 #ffd478',
  ],
  gum: [
    '#fff9f7 #ffcbdc #ff7aaa #e23377 #ff85c1',
    '#ffe3fa #ff97d2 #ed59aa #992568 #ff77af',
  ],
  lilac: [
    '#fff #ecdfff #b9a2ff #8674e3 #caacff',
    '#eedfff #b191ff #7056bf #493682 #a786fe',
  ],
  space: [
    '#beffff #77feef #618dff #4a3bcf #cb7cff',
    '#ffecff #79faed #5c96ff #463dc6 #bd85fb',
  ],
  lava: [
    '#fffbd4 #ffd98f #ff8189 #bd4289 #6c3bb7',
    '#cefaff #72e0ff #618bfe #6154c7 #a98afc',
  ],
  ice: [
    '#fff #cffbff #6fdffa #37abbf #d8fffd',
    '#cffcff #61e7ff #458bfa #3a44b7 #8accff',
  ],
  night: [
    '#9a92ea #5b61a6 #343d70 #20204a #161637',
    '#605998 #333c7b #202955 #0f153e #111435',
  ],
  iris: [
    '#fff9 #ffffff0a #a1faff25 #ffd3ff8c #fffffe',
    '#9af4ff8f #a2f2ff15 #8879ff44 #a97cff9f #94ffec',
  ],
  halo: [
    '#fffac3ee #ffff7d6b #fff29000',
    '#ffc466a1 #ffbf454f #ffc04c00',
  ],
}

export function palette() {
  const paints = Object.entries(gradients).map(([id, colors]) => {
    const [day, night] = colors.map(palette => palette.split(' '))
    const stops = day.map((color, i) => svg('stop', {
      'offset': i / (day.length - 1),
      'stop-color': color,
      'color': night[i],
    }))
    const attrs = { id: `toy-${id}` }
    if (id === 'steel')
      return svg('linearGradient', attrs, ...stops)
    const centered = ['glassBulb', 'halo', 'iris'].includes(id)
    return svg('radialGradient', {
      ...attrs,
      cx: centered ? 0.5 : 0.33,
      cy: centered ? 0.5 : 0.2,
      r: centered ? 0.51 : 0.84,
    }, ...stops)
  })
  return svg('svg', { 'aria-hidden': 'true', 'width': 0, 'height': 0 }, svg('defs', {}, ...paints))
}

function fill(name: keyof typeof gradients) {
  return `url(#toy-${name})`
}

const pearl = fill('pearl')
const aqua = fill('aqua')
const gold = fill('gold')
const gum = fill('gum')
const lilac = fill('lilac')
const ice = fill('ice')
const steel = fill('steel')
const night = fill('night')
const iris = fill('iris')
const white = '#ffffff'
const ink = '#20244e'
const mint = '#52f1b1'
const cream = '#fff9e6'

const dot = (cx: number, cy: number, r: number, fill: string, attrs: Attributes = {}) => svg('circle', { cx, cy, r, fill, ...attrs })
const shape = (d: string, fill: string, attrs: Attributes = {}) => svg('path', { d, fill, ...attrs })
function line(d: string, stroke: string, width: number, attrs: Attributes = {}) {
  return shape(d, 'none', {
    'stroke': stroke,
    'stroke-width': width,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...attrs,
  })
}
function rect(x: number, y: number, width: number, height: number, rx: number, fill: string, attrs: Attributes = {}) {
  return svg('rect', {
    x,
    y,
    width,
    height,
    rx,
    fill,
    ...attrs,
  })
}
const ellipse = (cx: number, cy: number, rx: number, ry: number, fill: string, attrs: Attributes = {}) => svg('ellipse', { cx, cy, rx, ry, fill, ...attrs })
const group = (name: string, ...children: Shapes) => svg('g', { class: name }, ...children)
const rotate = (deg: number, el: SVGElement, x = 100, y = 100) => svg('g', { transform: `rotate(${deg} ${x} ${y})` }, el)
const repeat = (n: number, draw: (i: number) => SVGElement) => Array.from({ length: n }, (_, i) => draw(i))
const ticks = (n: number, y: number, h: number, w: number, paint: string, color: string) => repeat(n, i => rotate(i * 360 / n, rect(100 - w / 2, y, w, h, w / 2, paint, { color })))
const star = (x: number, y: number, r: number, c: string) => shape('M0 -1 Q.09 -.09 1 0 Q.09 .09 0 1 Q-.09 .09 -1 0 Q-.09 -.09 0 -1', c, { transform: `translate(${x} ${y}) scale(${r})` })
const shine = (x: number, y: number, rx: number, ry: number) => rotate(-35, ellipse(x, y, rx, ry, '#ffffffb3'), x, y)
function ball(x: number, y: number, r: number, color: string) {
  return [
    dot(x, y, r, color),
    shine(x - r * 0.43, y - r * 0.56, r * 0.24, r * 0.09),
  ]
}

function label(y: number, text: string, size: number, fill: string, attrs: Attributes = {}) {
  const el = svg('text', {
    'x': 100,
    'y': y,
    'text-anchor': 'middle',
    'font-family': 'Arial,sans-serif',
    'font-weight': 900,
    'font-size': size,
    'fill': fill,
    ...attrs,
  })
  el.textContent = text
  return el
}

export function stars() {
  return svg('svg', {
    'class': 'stars',
    'aria-hidden': 'true',
    'viewBox': '0 0 1440 940',
    'preserveAspectRatio': 'none',
  }, repeat(6, j =>
    svg('g', { style: `animation-duration:${2.2 + j * 0.38}s;animation-delay:-${j * 0.87}s` }, repeat(22, (i) => {
      const x = 14 + ((i + 1) * 331.9 + j * 711.5) % 1411
      const y = 13 + ((i + 1) * 521.8 + j * 391.5) % 910
      return i % 10
        ? dot(x, y, 1 + (i % 4) * 0.39, i % 3
            ? white
            : '#9effea')
        : star(x, y, 4 + j % 5, white)
    }))))
}

const bulbPath = 'M69 147C69 123 36 118 36 78A64 64 0 0 1 164 78C164 118 131 123 131 147Z'
const shell = 'M19 79Q25 41 59 46H141Q175 41 181 79L196 136Q201 166 175 166Q160 166 139 132H61Q40 166 25 166Q-1 166 4 136Z'
const heart = 'M100 179C80 163 12 121 12 70C12 15 77 8 100 47C124 8 188 15 188 70C188 121 120 163 100 179Z'

export function drawings() {
  return {
    clock: [
      dot(100, 105, 94, '#a6b1df', { color: '#20365c' }),
      dot(100, 100, 94, pearl),
      dot(100, 100, 82, '#b8c8ea', { color: '#607fad' }),
      dot(100, 102, 81, '#f5fbff', { color: '#172749' }),
      ticks(60, 25, 5, 1.7, '#b0b8cb', '#6987ae'),
      ticks(12, 24, 12, 5, '#58608b', '#b4eeff'),
      group('star-dial', star(67, 90, 9, cream), star(132, 72, 6, white), star(117, 121, 5, mint)),
      label(146, 'TICK', 11, '#95a3cf', { 'letter-spacing': 2, 'color': '#9cc3ea' }),
      group('hands', line('M100 100V61', '#2bbfa9', 11, { color: '#48eed3' }), line('M100 100V44', '#7362c2', 7, { color: '#bbb2ff' }), line('M100 113V36', '#ff715e', 3, { color: '#ff987d' })),
      dot(100, 100, 6, '#fb7665'),
      dot(100, 100, 2, white),
    ],
    switch: [
      rect(0, 51, 200, 103, 53, pearl),
      rect(7, 58, 186, 87, 44, '#539dd6'),
      rect(9, 62, 182, 81, 40, '#8ad7ff'),
      shape('M52 137Q84 95 108 117Q117 84 144 108Q157 79 188 115Q184 143 148 143H55', white),
      group('show', rect(7, 58, 186, 87, 44, night), star(33, 105, 10, white), star(65, 79, 6, white), star(86, 111, 8, white), dot(58, 127, 2.5, white)),
      group('glide', dot(54, 105, 38, '#24337352'), ball(54, 100, 38, gold), group('show', dot(54, 100, 38, night), shape('M65 71A30 30 0 1 0 80 116A32 32 0 0 1 65 71', '#fffee6'), star(72, 89, 8, white))),
    ],
    cmd: [
      rect(13, 22, 174, 167, 39, '#7562c1', { color: '#332855' }),
      rect(13, 16, 174, 164, 39, lilac),
      rect(28, 16, 144, 141, 30, pearl),
      rect(32, 21, 136, 132, 28, '#ece4ff', { color: '#453583' }),
      group('flip', line('M77 64V116a13 13 0 1 1-13-13h72a13 13 0 1 1-13 13V64a13 13 0 1 1 13 13H64a13 13 0 1 1 13-13', '#8664ce', 10, { color: '#efe0ff' })),
    ],
    heart: [
      group('pulse tone', shape(heart, gum), shine(55, 51, 20, 7)),
    ],
    vinyl: [
      dot(100, 104, 95, '#31325f'),
      group('turn', dot(100, 100, 95, night), repeat(14, i => dot(100, 100, 40 + i * 3.7, 'none', { stroke: '#a6baff55' })), shape('M100 100L24 43Q47 15 78 8ZM100 100L176 157Q153 185 122 192Z', '#ecf7ff36'), dot(100, 100, 40, gum), dot(100, 100, 9, pearl), label(85, '33 ⅓', 10, white)),
      group('tonearm', line('M180 25L175 84L145 119', '#161e4566', 13), line('M180 22L175 81L145 116', white, 8), rotate(40, rect(137, 101, 14, 34, 4, gold), 144, 118), dot(180, 22, 15, steel)),
    ],
    plane: [
      shape('M10 85Q4 82 14 78L186 18Q196 15 193 28L152 174Q150 184 142 178L93 139L68 161Q63 166 61 155L56 105Z', '#8196dd', { color: '#353c88' }),
      shape('M8 75Q2 72 12 68L186 14Q193 12 193 18L56 105Z', pearl),
      shape('M56 105L192 15L89 126L65 159Z', lilac),
      shape('M65 159L80 116L109 131Z', '#5d6fcb'),
      shape('M79 116L192 15Q196 15 194 25L152 166Q150 175 142 171Z', ice),
      line('M83 115L187 21', white, 4),
      line('M24 80L55 100', white, 3),
    ],
    pebble: [
      ball(100, 100, 95, iris),
      star(123, 82, 40, white),
    ],
    hello: [
      group('tone', repeat(6, i => label(130 - i * 1.5, 'hello!', 84, i === 5
        ? white
        : '#a5a1dd', {
        'font-style': 'italic',
        'letter-spacing': -6,
        'color': i === 5
          ? '#b7fff4'
          : '#5d7ab9',
      }))),
      group('pulse', star(179, 54, 13, cream), star(14, 83, 8, white)),
    ],
    pad: [
      shape(shell, '#8076c3', { transform: 'translate(0 6)', color: '#353c88' }),
      shape(shell, pearl),
      shape('M15 98Q20 49 55 49H145Q180 49 185 98Q170 70 141 70H59Q30 70 15 98', '#fff9', { color: '#a6e7ff26' }),
      dot(50, 93, 32, '#b8bbdc', { color: '#849ad4' }),
      dot(50, 93, 29, '#e4e6fd', { color: '#223353' }),
      line('M50 73V113M30 93H70', '#252f55', 15),
      line('M50 71V111M30 91H70', '#4b5477', 13, { color: '#b9d2fd' }),
      dot(50, 91, 5, '#30395b'),
      dot(150, 92, 33, '#b6bdd9', { color: '#849ad4' }),
      dot(150, 92, 31, '#edf2ff', { color: '#223353' }),
      ([
        [150, 75, gold],
        [168, 92, gum],
        [150, 110, aqua],
        [132, 92, lilac],
      ] as const).map(([x, y, c]) => group('padkey', dot(x, y + 2, 9, '#797bad'), ball(x, y, 9, c))),
      rect(85, 74, 30, 12, 6, night),
      rect(91, 77, 18, 5, 3, mint, { class: 'pulse' }),
      rect(82, 104, 14, 6, 3, '#817cb1'),
      rect(104, 104, 14, 6, 3, '#817cb1'),
    ],
    bulb: [
      group('fade', dot(100, 85, 158, fill('halo')), repeat(8, i => rotate(i * 45, line('M100 17v-15', cream, 6)))),
      rect(79, 147, 42, 48, 16, night),
      rect(68, 137, 64, 49, 14, steel),
      repeat(3, i => line(`M70 ${149 + i * 12}l59 -5`, '#50537acc', 5)),
      shape(bulbPath, gold, { class: 'fade' }),
      shape(bulbPath, fill('glassBulb')),
      line('M88 144L78 74Q100 98 122 74L112 144', white, 6),
      line('M57 61Q62 43 82 39', white, 9),
    ],
    eq: [
      rect(0, 51, 200, 105, 52, pearl),
      rect(7, 58, 186, 88, 44, night),
      group('sound', repeat(15, i => rect(24 + 10.4 * i, 74, 6, 56, 3, i < 10
        ? '#74ffda'
        : '#ffafee', {
        class: 'wave',
        color: i < 10
          ? '#50fbe7'
          : '#bf92ff',
        style: `animation-delay:-${((i * 17) % 13) / 10}s`,
      }))),
      group('silence', repeat(15, i => rect(24 + 10.4 * i, 99, 6, 6, 3, i < 10
        ? '#74ffda'
        : '#ffafee', {
        color: i < 10
          ? '#50fbe7'
          : '#bf92ff',
      }))),
    ],
    camera: [
      rect(24, 30, 34, 24, 8, gum, { class: 'snap-button' }),
      rect(145, 32, 24, 22, 6, steel),
      rect(8, 46, 188, 128, 31, '#797fc2', { color: '#282b6b' }),
      rect(5, 39, 188, 129, 32, pearl),
      rect(6, 75, 186, 67, 8, fill('lava')),
      rect(7, 78, 182, 30, 4, '#ff997e', { color: '#7bafed' }),
      line('M25 54H60', white, 6),
      rect(139, 49, 33, 19, 6, night),
      rect(144, 52, 23, 12, 3, '#b7ecff'),
      dot(28, 94, 6, '#fffeef'),
      dot(102, 112, 55, '#29204866'),
      group('lens-group', dot(100, 108, 55, steel), dot(100, 108, 51, pearl), dot(100, 108, 46, night), dot(100, 108, 39, '#171c37'), group('aperture', repeat(7, i => rotate(i * 360 / 7, shape('M100 70Q119 70 130 87L100 105L82 106Z', '#535481', { stroke: '#222844' }), 100, 108))), dot(100, 108, 28, fill('space')), dot(100, 108, 22, '#172145'), dot(95, 101, 12, '#394e88'), dot(91, 98, 7, white), dot(111, 119, 4, '#6effed')),
      group('glint', star(156, 58, 23, '#fff6bc')),
    ],
    cloud: [
      group('tone', shape('M43 158a40 40 0 1 1-6-80a57 57 0 0 1 110-12a46 46 0 1 1 5 92Z', pearl, { 'stroke': 'transparent', 'stroke-width': 2.6, 'color': '#b7ebff99' })),
      group('blink', [-24, 24].flatMap(i => [
        ellipse(100 + i, 104, 18, 24, white),
        group('pupil', dot(100 + i, 104, 11, ink), dot(96 + i, 100, 3, white)),
      ])),
      ellipse(53, 126, 11, 6, '#ffaccb', { color: '#fd94bc' }),
      ellipse(147, 126, 11, 6, '#ffaccb', { color: '#fd94bc' }),
      group('show', line('M90 130q10 14 20 0', ink, 5)),
    ],
    dial: [
      dot(100, 104, 96, '#879dc8', { color: '#20365c' }),
      dot(100, 100, 97, pearl),
      ticks(25, 14, 12, 5, '#a3b2ca', '#6685b4'),
      repeat(17, i => rotate(-129.6 + i * 14.4, rect(97, 14, 5, 14, 2, '#23d3b4', { class: 'tickled', color: '#50fbe7' }))),
      dot(100, 100, 66, night),
      group('needle', dot(100, 98, 64, steel), dot(100, 95, 60, pearl), line('M100 47V66', '#51628c', 8, { color: '#d5fffc' })),
      dot(100, 95, 12, aqua),
    ],
    play: [
      dot(100, 109, 94, '#43a5be', { color: '#134d6d' }),
      ball(100, 100, 94, aqua),
      group('show', shape('M80 55Q70 50 70 63V137Q70 150 80 145L144 107Q154 100 144 93Z', white)),
      group('fade', rect(68, 60, 21, 80, 6, white), rect(111, 60, 21, 80, 6, white)),
    ],
  }
}

export type Toy = keyof ReturnType<typeof drawings>

export function pixelHeart() {
  return svg('svg', {
    'class': 'pixel',
    'aria-hidden': 'true',
    'viewBox': '0 0 11 10',
    'shape-rendering': 'crispEdges',
  }, shape('M1 0H5V1H6V0H10V1H11V5H10V6H9V7H8V8H7V9H6V10H5V9H4V8H3V7H2V6H1V5H0V1H1Z', white), shape('M2 1H4V2H5V3H6V2H7V1H9V2H10V5H9V6H8V7H7V8H6V9H5V8H4V7H3V6H2V5H1V2H2Z', '#ff4b78'), shape('M2 2H4V3H3V4H2Z', white))
}

const brackets = () => shape('M11 24C1 39 1 61 11 76H18C8 61 8 39 18 24ZM88 24H81C91 39 91 61 81 76H88C98 61 98 39 88 24Z', '#242434')
export const prints = [
  [
    'Vue',
    () => [
      shape('M4 13H22L50 61L78 13H96L50 92Z', '#42b883'),
      shape('M22 13H39L50 32L61 13H78L50 61Z', '#35495e'),
    ],
  ],
  [
    'Vite',
    () => [
      brackets(),
      shape('M34 25H66Q69 25 67 28L59 39Q58 42 61 42H74Q78 42 76 45L52 75Q50 77 50 74V63Q50 60 47 60H34Q31 60 33 57L41 45Q43 42 40 42H25Q22 42 24 39Z', '#863bff'),
    ],
  ],
  [
    'Nuxt',
    () => [
      shape('M4 75L36 19Q41 11 46 19L56 36L62 26Q67 18 72 26L99 75Q103 83 94 83H9Q0 83 4 75ZM17 72H35L50 46L41 30ZM48 72H85L67 37Z', '#00c77e', { 'fill-rule': 'evenodd', 'transform': 'translate(-2 0)' }),
    ],
  ],
  [
    'Vitest',
    () => [
      brackets(),
      shape('M24 36Q24 34 26 35L39 45Q41 46 42 44L53 26Q54 25 55 25H72Q75 25 73 28L48 71Q47 73 45 72L24 57Z', '#0adb79'),
    ],
  ],
  [
    'Element Plus',
    () => [
      line('M50 8L86 29V71L50 92L14 71V29ZM86 29L50 50M86 50L50 71', '#409eff', 9),
    ],
  ],
] as const
