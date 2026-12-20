import { arrange, reduce } from './layout'
import { play } from './motion'

export function mount(card: HTMLElement, portrait: HTMLElement, toggle: () => void, recolor: (el: HTMLElement) => void) {
  const desk = arrange(card)
  const { get } = desk
  const switcher = get('switcher')
  let night = document.documentElement.dataset.desk?.startsWith('n')
  function sync() {
    switcher.ariaPressed = String(night)
    switcher.ariaLabel = `昼夜开关，切换到${night ? '白天' : '夜间'}`
  }
  sync()
  let wipe: ViewTransition | undefined
  const stop = () => wipe?.skipTransition()
  reduce.addEventListener('change', stop)
  document.addEventListener('visibilitychange', stop)
  const ripple = play(desk, recolor, () => {
    wipe?.skipTransition()
    night = !night
    sync()
    if (reduce.matches || !document.startViewTransition) {
      toggle()
      return
    }
    wipe = document.startViewTransition(toggle)
    switcher.animate({
      scale: [1, 0.91, 1.07, 1],
    }, { duration: 450, easing: 'cubic-bezier(.22,.86,.3,1)' })
  })
  let turn: Animation | undefined
  let shake: Animation | undefined
  const wave: Animation[] = []
  const ease = 'cubic-bezier(.22,.86,.3,1)'
  return (el?: HTMLElement) => {
    if (reduce.matches)
      return
    shake?.cancel()
    shake = card.animate({
      rotate: ['0deg', '-1.5deg', '1deg', '0deg'],
    }, { duration: 470, easing: ease })
    if (!el)
      return
    ripple()
    for (const a of wave)
      a.cancel()
    wave.length = 0
    card.querySelectorAll('.jump').forEach((a, i) => wave.push(a.animate({
      translate: ['0 0', '0 -6px', '0 0'],
    }, { duration: 355, delay: i * 27, easing: 'ease-out' })))
    el.animate({
      scale: [1, 1.1, 0.94, 1],
    }, { duration: 540, easing: ease })
    if (el === portrait) {
      const at = Number.parseFloat(getComputedStyle(el).rotate) || 0
      turn?.cancel()
      const end = Math.ceil((at + 240) / 360) * 360
      turn = el.animate({
        rotate: [`${at}deg`, `${end}deg`],
      }, { duration: 760, easing: 'cubic-bezier(.26,.72,.2,1)' })
    }
  }
}
