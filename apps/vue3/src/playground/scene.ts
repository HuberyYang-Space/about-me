import type { Toy } from './art'
import { burst, camera, enter, flight, react } from './effects'
import { followPointer } from './gaze'
import { arrange, names } from './layout'
import './scene.css'

const players = ['vinyl', 'eq', 'play'] as const
const tempos = [
  ['舒缓', 0.65, -72, 5],
  ['标准', 1, 0, 10],
  ['轻快', 1.55, 86.4, 16],
] as const

function clockTime(clock: HTMLButtonElement, signal: AbortSignal) {
  const hands = clock.querySelectorAll('.hands path')
  let timer: ReturnType<typeof setInterval>
  function update() {
    const date = new Date()
    const angles = [date.getHours() * 30 + date.getMinutes() * 0.5, date.getMinutes() * 6 + date.getSeconds() * 0.1, date.getSeconds() * 6]
    hands.forEach((hand, i) => hand.setAttribute('transform', `rotate(${angles[i]} 100 100)`))
  }
  function sync() {
    clearInterval(timer)
    if (!document.hidden && !signal.aborted) {
      update()
      timer = setInterval(update, 1000)
    }
  }
  signal.addEventListener('abort', sync, { once: true })
  document.addEventListener('visibilitychange', sync, { signal })
  sync()
}

function player(root: HTMLElement, buttons: Record<Toy, HTMLButtonElement>) {
  let tempo = 1
  let playing = true
  function sync(updateSpeed = false) {
    const [name, speed, angle, count] = tempos[tempo]
    buttons.dial.style.setProperty('--dial-angle', `${angle}deg`)
    buttons.dial.ariaLabel = `切换播放节奏，当前${name}`
    buttons.dial.querySelectorAll('.tickled').forEach((tick, i) => tick.classList.toggle('lit', i < count))
    root.classList.toggle('muted', !playing)
    for (const part of players)
      buttons[part].ariaPressed = String(playing)
    // 默认就是标准速度，挂载时读取动画会提前触发布局。
    if (!updateSpeed)
      return
    root.querySelectorAll('.turn,.wave').forEach((node) => {
      for (const a of node.getAnimations()) {
        if (a instanceof CSSAnimation)
          a.updatePlaybackRate(speed)
      }
    })
  }
  for (const key of players) {
    buttons[key].onclick = () => {
      playing = !playing
      sync()
    }
  }
  buttons.dial.onclick = () => {
    tempo = (tempo + 1) % tempos.length
    sync(true)
  }
  sync()
  return sync
}

export function mount(root: HTMLElement, start: number, switchTheme: () => boolean) {
  const controller = new AbortController()
  const { signal } = controller
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const plane = flight(root)
  const { buttons, disconnect } = arrange(root, plane.cancel)

  function dispose() {
    controller.abort()
    disconnect()
    root.getAnimations({ subtree: true }).forEach(a => a.cancel())
    root.replaceChildren()
  }

  function theme(dark: boolean) {
    buttons.switch.ariaChecked = String(dark)
    buttons.clock.ariaPressed = String(dark)
  }

  try {
    buttons.switch.role = 'switch'
    theme(document.documentElement.dataset.theme === 'dark')
    buttons.clock.onclick = buttons.switch.onclick = () => theme(switchTheme())
    const sync = player(root, buttons)
    const photo = camera(root, buttons.camera)
    buttons.camera.onclick = () => photo(reduced.matches)
    buttons.pebble.onclick = () => burst(buttons.pebble, reduced.matches)
    buttons.plane.onclick = () => {
      if (reduced.matches)
        buttons.plane.classList.toggle('on')
      else
        plane.launch(buttons.plane)
    }
    buttons.bulb.ariaPressed = 'true'
    for (const name of names) {
      const btn = buttons[name]
      if (btn.onclick)
        continue
      btn.onclick = () => {
        const active = btn.classList.toggle('on')
        if (name === 'bulb') {
          root.classList.toggle('lampoff', active)
          btn.ariaPressed = String(!active)
        }
        if (!reduced.matches)
          react(name, buttons)
      }
    }
    clockTime(buttons.clock, signal)
    followPointer(buttons.cloud.querySelector('svg')!, reduced, signal)
    if (!reduced.matches)
      enter(buttons, start)

    let paused: Animation[] = []
    function visibility() {
      // 直接对 CSS 动画调用 play() 会覆盖播放器和星空各自的暂停规则。
      root.classList.toggle('sleeping', document.hidden)
      if (document.hidden) {
        paused = root.getAnimations({ subtree: true }).filter(a => !(a instanceof CSSAnimation) && a.playState === 'running')
        paused.forEach(a => a.pause())
      }
      else {
        paused.forEach((a) => {
          if (a.playState === 'paused')
            a.play()
        })
        paused = []
      }
    }
    document.addEventListener('visibilitychange', visibility, { signal })
    if (document.hidden)
      visibility()
    reduced.addEventListener('change', () => {
      plane.cancel()
      if (reduced.matches)
        root.getAnimations({ subtree: true }).forEach(a => a.cancel())
      sync(true)
    }, { signal })
    return dispose
  }
  catch (error) {
    dispose()
    throw error
  }
}
