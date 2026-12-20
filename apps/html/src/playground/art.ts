// 固定插画仅来自仓内定稿，不拼接用户数据。
export const artwork = `
    <button class="prop star" aria-label="星星投手，点按投篮">
      <svg aria-hidden="true" viewBox="0 0 200 218">
        <g stroke-width="4">
          <ellipse cx="101" cy="201" rx="65" ry="5" fill="currentColor" stroke="none"/>
          <path d="M82 129q-3 34-27 44m57-37q-4 26 20 47" stroke-width="12"/>
          <path fill="white" d="M43 154q16 1 29 18l-10 10-28-18zm77 17q12-2 22-12l7 11-23 13Z"/>
          <path fill="var(--red)" d="M64 175q-12-16-24-15c-8-18-26-8-31 6-6 21 21 27 42 30Z"/>
          <path fill="#fffaf0" d="M10 163q-7 19 45 27l-4 9q-61-7-41-36Z"/>
          <path fill="var(--red)" d="M122 177q21 1 24-12c18-12 38-2 39 15l-52 19Z"/>
          <path fill="#fffaf0" d="M128 191q33-5 56-20l3 10q-17 10-54 19Z"/>
          <path d="m34 166 6-6m2 11 6-8m106 9-5-8m13 4-5-8"/>
          <path d="M55 98q-30-3-28 32m113-37q27 20 38-17" stroke-width="9"/>
          <path fill="#fffdf3" d="M15 122q14-6 27 3l-3 9c17 12 3 25-1 14-5 17-31 3-21-15Zm149-47q-14-5-6-17l7-10q1-2 6 2c-7-16 5-22 9-9q14-9 13 6l-8 23 3 9-27 3Z"/>
          <path d="m170 53 2 6m11-17 1 8m-163 89-1 7m8-7v10"/>
          <g class="starbody">
            <path fill="var(--sun)" d="M81 23Q94-4 107 22l18 34 36 4q32 3 10 26l-27 26 4 35q4 32-25 17l-34-18-33 12q-25 10-20-15l9-39-21-27Q5 53 36 53l34-1Z"/>
            <g class="pupils" fill="currentColor" stroke="none"><ellipse cx="83" cy="79" rx="5.6" ry="13"/><ellipse cx="108" cy="79" rx="5.6" ry="13"/></g>
            <path class="grin" d="M72 100q20 36 48 0m-52 2 7-5m41 0 8 5"/>
            <path stroke="var(--red)" stroke-width="7" d="m58 94 5 1m64-1 6-1"/>
            <g class="specs" fill="currentColor"><path d="M63 70h67M64 71h26v10q-13 24-25 0Zm38 0h26l-1 10q-12 24-25 0Z"/><path class="gloss" stroke="white" stroke-width="3" d="m71 80 5-5m34 5 5-5"/></g>
          </g>
        </g>
      </svg>
    </button>
    <button class="prop hoop" aria-label="篮筐，远投三分球">
      <svg aria-hidden="true" viewBox="0 0 160 142" stroke-width="4">
        <rect x="10" y="11" width="144" height="90" rx="14" fill="currentColor"/>
        <rect x="5" y="5" width="144" height="90" rx="14" fill="var(--blue)"/>
        <rect x="14" y="14" width="126" height="72" rx="8" fill="var(--paper)"/>
        <path d="M52 74V40h50v34" stroke="var(--red)" stroke-width="5"/>
        <path d="M24 23h16M24 30h8"/>
        <g class="net" stroke-width="2.7">
          <path fill="#fffdf3" d="m36 78 12 51q29 11 58 0l12-51Z"/>
          <path d="M37 82l27 50m-10-51 31 53M75 80l31 48M96 82l16 20m5-20-27 50m10-51-31 53M79 80l-31 48M58 82l-16 20M45 113q32 8 64 0"/>
        </g>
        <rect x="30" y="72" width="94" height="12" rx="6" fill="var(--red)"/>
        <path d="M40 76h24" stroke="white" stroke-width="2.4"/>
      </svg>
    </button>
    <button class="prop ball" aria-label="篮球，点按运球或拖进篮筐">
      <svg aria-hidden="true" viewBox="0 0 100 100" stroke-width="4">
        <g transform="rotate(22 50 50)">
          <circle cx="50" cy="51" r="45" fill="currentColor"/>
          <circle cx="49" cy="48" r="45" fill="#ff853e"/>
          <path d="M87 27q-6 53-61 58c35 25 81-16 61-58" fill="#fa572c" stroke="none"/>
          <path d="M5 48h88M49 4v89M21 14q36 32 0 69M76 13q-33 33 0 71" stroke-width="3.6"/>
          <path d="m22 27-4 7M26 22l2-2" stroke="#ffecc0"/>
        </g>
      </svg>
    </button>
    <button class="prop flip" aria-label="机械表情牌，轻点翻页，长按连翻">
      <svg aria-hidden="true" viewBox="0 0 160 133" stroke-width="4">
        <rect x="11" y="24" width="142" height="101" rx="13" fill="currentColor"/>
        <rect x="6" y="18" width="142" height="101" rx="13" fill="var(--mint)"/>
        <rect x="18" y="29" width="118" height="79" rx="8" fill="#fffded"/>
        <g class="mood"></g>
        <path stroke-width="2.3" d="M18 67h118"/>
        <rect x="13" y="61" width="8" height="12" rx="3" fill="var(--sun)" stroke-width="3"/>
        <rect x="133" y="61" width="8" height="12" rx="3" fill="var(--sun)" stroke-width="3"/>
        <g fill="var(--lilac)">
          <rect x="34" y="8" width="11" height="29" rx="5.5"/>
          <rect x="54" y="8" width="11" height="29" rx="5.5"/>
          <rect x="98" y="8" width="11" height="29" rx="5.5"/>
          <rect x="118" y="8" width="11" height="29" rx="5.5"/>
        </g>
      </svg>
    </button>
    <button class="prop skate" aria-label="滑板，点击带星星绕场，长按加速，拖动画路线">
      <svg aria-hidden="true" viewBox="0 0 180 92" stroke-width="4">
        <g fill="var(--lilac)">
          <path d="M42 38v22h21V40m53 0v20h21V40" fill="currentColor"/>
          <circle cx="52" cy="65" r="14"/><circle cx="126" cy="65" r="14"/>
<g class="rolling"><circle cx="52" cy="65" r="5.3" fill="white"/><path d="M52 60v4" stroke-width="2.9" /></g>
<g class="rolling"><circle cx="126" cy="65" r="5.3" fill="white"/><path d="M126 60v4" stroke-width="2.9" /></g>
        </g>
        <path fill="#ff7253" d="M6 22q0-12 14-5l20 9h96l24-11q16-6 13 10-8 22-30 23H37Q14 47 6 22Z"/>
        <path fill="var(--pink)" d="M7 18Q13 7 23 14l17 7h96l22-10q12-4 15 7l-27 13H36Z"/>
        <path d="M48 32h12v14H48zm23 0h12v14H71zm23 0h12v14H94zm23 0h12v14h-12z" fill="currentColor" stroke="none"/>
      </svg>
    </button>
    <button class="prop machine" aria-label="扭蛋机，抽一枚新贴纸">
      <svg aria-hidden="true" viewBox="0 0 170 216" stroke-width="4.2">
        <path d="M33 129Q-5 101 19 50q11-25 64-25 61 0 70 41 11 48-25 66" fill="currentColor" transform="translate(4 3)"/>
        <path d="M33 129Q-5 101 19 50q11-25 64-25 61 0 70 41 11 48-25 66" fill="#cdf4fe"/>
        <g class="balls" stroke-width="3.2">
          <circle cx="84" cy="67" r="21" fill="var(--lilac)"/><path d="M65 62q23 19 39 8"/>
          <circle cx="45" cy="83" r="21" fill="var(--mint)"/><path d="M25 80q18 11 39-3"/>
          <circle cx="122" cy="84" r="21" fill="var(--sun)"/><path d="M106 71q13 19 36 18"/>
          <circle cx="83" cy="92" r="21" fill="var(--red)"/><path d="M63 91q16 15 40-4"/>
          <circle cx="52" cy="116" r="21" fill="var(--sun)"/><path d="M32 110q17-4 39 11"/>
          <circle cx="118" cy="115" r="21" fill="var(--pink)"/><path d="M98 114q18 9 39-3"/>
          <circle cx="84" cy="127" r="20" fill="var(--blue)"/>
        </g>
        <path d="M28 78q1-21 18-26m-19 39 2 5" stroke="white" stroke-width="7"/>
        <path d="M71 23V13q0-8 13-8t13 8v10" fill="var(--sun)"/>
        <path fill="var(--pink)" d="M30 40q0-21 54-21t54 21Z"/>
        <path d="M37 31h92" stroke="#fffcf4" stroke-width="3"/>
        <path fill="currentColor" d="M36 132h102l15 66v11H23v-10Z"/>
        <path fill="var(--pink)" d="M31 128h104l13 69H18Z"/>
        <rect x="24" y="124" width="119" height="13" rx="6.5" fill="var(--red)"/>
        <rect x="14" y="192" width="137" height="13" rx="6" fill="var(--red)"/>
        <circle cx="59" cy="163" r="20" fill="#fffefa"/>
        <g class="turn"><rect x="45" y="158" width="28" height="10" rx="4" fill="var(--sun)" transform="rotate(-28 59 163)"/></g>
        <path d="M88 189v-17q0-18 19-18t19 18v17Z" fill="#221d26"/>
        <path d="M95 181q11-15 24 0" stroke-width="5" stroke="var(--mint)"/>
      </svg>
    </button>
    <button class="prop coin" aria-label="投币，启动扭蛋机">
      <svg aria-hidden="true" viewBox="0 0 92 92" stroke-width="4.5">
        <circle cx="49" cy="49" r="37" fill="#f89442"/>
        <circle cx="42" cy="43" r="37" fill="var(--sun)"/>
        <circle cx="42" cy="43" r="27" stroke-width="3"/>
        <path d="m35 35 9-5v26m-8 0h16" stroke-width="6"/>
        <path d="M19 29q5-9 15-12" stroke="#fffefa" stroke-width="5"/>
      </svg>
    </button>
    <button class="prop floppy" aria-label="软盘，收纳或取回贴纸">
      <svg aria-hidden="true" viewBox="0 0 144 144" stroke-width="4">
        <path fill="currentColor" d="M15 23q0-9 8-9h89l20 20v92q0 7-7 7H24q-9-1-9-10Z"/>
        <path fill="var(--lilac)" d="M10 17q0-8 8-8h87l20 20v91q0 7-7 7H18q-8 0-8-9Z"/>
        <path fill="white" d="M32 10h63v36H32Z"/>
        <path class="slide" fill="currentColor" d="M75 15h10v26H75Z"/>
        <path fill="#fffdf1" d="M28 127V70q0-8 7-8h65q7 0 7 8v57Z"/>
        <path fill="var(--red)" d="M28 115h79v12H28Z"/>
        <g class="face"><path class="pupils" d="M55 80v8m23-8v8" stroke-width="6"/>
        <path d="M57 96q10 14 22 0m-61 19v2m98-2v2"/></g><g class="saved"/>
      </svg>
    </button>
    <button class="prop pointer" aria-label="指针换色">
      <svg aria-hidden="true" viewBox="0 0 108 112" stroke-width="4">
        <path d="M13 28 6 25m19-9-6-9m21 11 8-11M18 45 7 49"/>
        <path fill="currentColor" d="m33 36 6 65 17-16 12 22 18-10-13-23 25-2Z"/>
        <path fill="var(--mint)" d="m28 30 6 65 17-16 12 22 18-10-13-23 25-2Z"/>
      </svg>
    </button>
    <button class="prop switcher" aria-label="昼夜开关，切换到夜间" aria-pressed="false">
      <svg aria-hidden="true" viewBox="0 0 164 104" stroke-width="4">
        <rect x="11" y="20" width="148" height="78" rx="39" fill="currentColor"/>
        <rect x="7" y="13" width="148" height="78" rx="39" fill="#ff8b63"/>
        <rect x="5" y="7" width="148" height="78" rx="39" fill="#fff3cd"/>
        <rect x="15" y="17" width="128" height="58" rx="29" fill="#383463"/>
        <path d="M23 54Q13 23 49 21h61" stroke="#211d33" stroke-width="6"/>
        <g class="sunrise" stroke-width="2.9">
          <circle cx="50" cy="46" r="13" fill="#ffd64c" stroke="#ffe591"/>
          <path stroke="#ffdd75" d="M50 24v4m0 36v4m-22-22h4m36 0h4m-38-16 4 4m24 24 4 4m-32 0 4-4m24-24 4-4"/>
        </g>
        <g class="crescent" fill="#fff8cf" stroke="none">
          <path d="M113 27a19 19 0 1 0 12 32q-26-1-12-32" fill="#ffdf77"/>
          <path d="M123 30q0 8 7 8-7 0-7 9 0-9-7-9 7 0 7-8M85 29q0 6 5 6-5 0-5 6 0-6-5-6 5 0 5-6"/>
          <circle cx="81" cy="54" r="2.4"/><circle cx="126" cy="51" r="2"/>
        </g>
        <g class="knob">
          <circle cx="49" cy="50" r="32" fill="currentColor"/>
          <circle cx="45" cy="45" r="32" fill="#ff964f"/>
          <circle class="dial" cx="44" cy="42" r="30" fill="var(--sun)" stroke-width="3.4"/>
          <path d="M23 33q3-8 13-11" stroke="#fff8cf" stroke-width="5"/>
          <path class="awake" d="M36 37v6m17-6v6" stroke-width="5"/>
          <path class="sleepy" d="M28 40q5 7 12 0m8 0q6 7 12 0"/>
          <path d="M38 51q6 7 13 0" stroke-width="3.6"/>
          <path d="M23 47h4m33 0h4" stroke="#ef7549" stroke-width="4.4"/>
        </g>
      </svg>
    </button>
`

export const smileys = [
  ['开心', 'M57 47v11m40-11v11', 'M58 77Q77 102 96 77'],
  ['眨眼', 'M48 51l14 5-14 4m46-12v10', 'M60 78q14 13 28 2'],
  ['惊讶', 'M55 44v13m44-13v13', 'M77 74a9 10 0 1 0 .1 0'],
  ['困困', 'M46 52q10 10 20 0m22 0q10 10 20 0', 'M69 85q9-4 16 0'],
  ['得意', 'M47 51l16 4m30 0 14-4', 'M61 81q24 8 32-4m-8-1 11-1'],
  ['无语', 'M48 55h16m26 0h16', 'M65 82h24'],
  ['大笑', 'm46 58 10-10 9 10m23 0 10-10 10 10', 'M59 76h36q-3 19-18 19T59 76Z'],
  ['隐藏款', 'm53 43 1 18m-9-9h18m37-9v18m-9-9h18', 'M60 77q6 18 17 5 10 13 17-5'],
]
export function expression(i: number) {
  const [, eyes, mouth] = smileys[i]
  return `<g class="faceEyes"><path stroke-width="6" d="${eyes}"/></g><path stroke-width="4.5" fill="${
    i === 6 || i === 2
      ? '#ff8db7'
      : 'none'
  }" d="${mouth}"/><path d="M40 78h9m56 0h9" stroke="#ff9472" stroke-width="7"/>`
}

export const designs = [
  '<path fill="#ffae42" d="m14 47 3-33q1-6 7-2l16 12q9-2 20 0l17-12q5-4 6 2l3 32q15 39-35 41Q1 87 14 47Z"/><path d="M38 25v10m12-11v14m12-13v10M9 60l16 3m-14 9 16-3m65-9-17 3m15 9-17-3M34 48v7m32-7v7m-28 9q5 9 12 0 7 9 12 0m-14-6h4l-2 3Z"/>',
  '<path fill="#b5a0ff" d="M49 13q12-18 24-2 10 8 1 21 24-4 22 15 2 16-20 17 12 14 0 25-14 13-27-8-9 21-27 11-12-10-1-28-20-1-18-18 1-16 22-15-8-18 5-23 10-5 19 5Z"/><circle cx="50" cy="49" r="23" fill="#ffda42"/><path d="M42 42v6m16-6v6m-16 8q8 10 16 0"/>',
  '<path d="M25 61Q53 41 57 12q-4 23 16 54"/><path fill="#68e2b5" d="M56 16Q20 0 12 26q34 8 44-10Z"/><circle fill="#ff594b" cx="27" cy="66" r="22"/><circle fill="#ff7a9a" cx="72" cy="71" r="21"/><path stroke="white" d="M15 65q0-7 7-9m38 14 5-7"/>',
  '<path fill="#fffdf1" d="M13 83V46q0-37 37-37 35 0 37 37v36q-1 10-9 6l-11-8-13 9q-4 4-9 0l-11-9-13 9q-8 4-8-6Z"/><path d="M37 38v9m26-9v9" stroke-width="6"/><path d="M43 54h15q0 22-8 21-7-1-7-21Z" fill="#ff7b91"/><path stroke="#ffabc4" d="M23 53h6m43 0h6"/>',
  '<path fill="#fff3c4" d="M38 47 24 78Q20 91 50 91T76 78L62 47Z"/><path fill="#f96747" d="M14 58C-8 54 17 9 50 9s59 45 36 49Z"/><g fill="white" stroke-width="3"><circle cx="49" cy="27" r="10"/><circle cx="23" cy="42" r="6"/><circle cx="76" cy="42" r="6"/></g><path d="M40 68v5m20-5v5m-14 5q4 4 8 0" stroke-width="3"/>',
  '<path fill="#e59845" d="M10 43Q-5 10 47 9t43 32l-6 8v36q0 6-6 6H19q-6 0-6-6V50Z"/><path fill="#fff1c3" stroke-width="3" d="M19 40Q9 17 48 17t34 23l-5 6v37H22V46Z"/><path d="M36 46v8m28-8v8m-23 9q8 13 18 0"/><path d="M29 61h5m32 0h5" stroke="#ff8a67"/>',
]
export const names = [
  '奶橘猫',
  '笑脸花',
  '双樱桃',
  '小幽灵',
  '红蘑菇',
  '吐司',
]
export function outline(body: string) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#201e23" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${
    body
  }</svg>`
}
export const sticker = (i: number) => outline(designs[i])
export const cap = outline(
  '<circle cx="50" cy="50" r="44" fill="#fff6c5"/><path d="M6 47q41 24 88 0a44 44 0 1 1-88 0Z" fill="#fd7ba6"/><path stroke="#fff" stroke-width="8" d="m23 34 10-11"/>',
)
