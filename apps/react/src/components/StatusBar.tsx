import { useLayoutEffect, useRef, useState } from 'react'

const digits = Array.from('01:23:45', (key, i) => key === ':'
  ? (
      <span
        className="dot"
        key={i === 2
          ? 'a'
          : 'b'}
      >
        :
      </span>
    )
  : (
      <span className="slot" key={key}>
        <i aria-hidden="true" />
        <i />
      </span>
    ))
export default function StatusBar({ shell, paused }: { shell: boolean, paused: boolean }) {
  const [elapsed, setElapsed] = useState(false)
  const timeRef = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (paused)
      return
    const clock = timeRef.current!.querySelector('time')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let timer = 0
    function tick(animate = true) {
      clearTimeout(timer)
      if (document.hidden)
        return
      const now = new Date()
      const ms = elapsed
        ? performance.now()
        : now.getTime()
      const age = Math.floor(ms / 1000)
      const parts = elapsed
        ? [Math.floor(age / 3600) % 100, Math.floor(age / 60) % 60, age % 60]
        : [
            now.getHours(),
            now.getMinutes(),
            now.getSeconds(),
          ]
      const text = parts.map(n => String(n).padStart(2, '0')).join(':')
      clock.dateTime = elapsed
        ? `PT${age}S`
        : text
      Array.from(clock.children).forEach((slot, i) => {
        const move = animate && !reduce.matches
        if (text[i] === ':') {
          if (move) {
            slot.animate({
              opacity: [1, 0.28, 0.95],
            }, 950)
          }
          return
        }
        const [prev, current] = slot.children
        if (current.textContent === text[i])
          return
        prev.textContent = current.textContent
        current.textContent = text[i]
        if (move) {
          prev.animate({
            transform: ['none', 'translateY(-98%)'],
            opacity: [0.88, 0],
          }, 140)
          current.animate([
            { transform: 'translateY(94%)', color: '#64ffa1' },
            {
              transform: 'translateY(-12%)',
              color: '#c7ffde',
              textShadow: '0 0 7px #62ff9d',
              offset: 0.46,
            },
            { transform: 'translateY(4%)', offset: 0.72 },
            { transform: 'none' },
          ], 285)
        }
      })
      timer = window.setTimeout(tick, 1010 - ms % 1000)
    }
    const sync = () => tick(false)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [elapsed, paused])
  return (
    <footer className="status">
      <span className="mode">
        <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M1.5 2.5h13v11h-13zM4.5 5.5 7 8l-2.5 2.5M8 10.5h3.5" /></svg>
        <b>{shell ? 'SHELL' : 'PROFILE'}</b>
      </span>
      <span className="bytecode" aria-hidden="true">
        <span className="bits"><i>010010000100100001001000</i></span>
        <svg viewBox="0 0 52 20">
          <path d="M8 5 2 10l6 5m26 1 5-12m4 1 6 5-6 5" opacity=".8" />
          <g className="bug" shapeRendering="crispEdges" stroke="none" fill="currentColor">
            <path d="M14 1h2v2h-2zm2 2h2v2h-2zm10 0h2v2h-2zm2-2h2v2h-2zM14 5h16v2h2v8h-2v2H14v-2h-2V7h2z" />
            <path d="M15 8h14v6H15z" fill="var(--ink)" />
            <path className="eyes" d="M17 9h3v4h-3zm7 0h3v4h-3z" />
            <path className="shellEyes" d="M17 9h2v1h2v2h-2v1h-2v-1h2v-2h-2zm5 3h5v1h-5z" />
            <path className="visor" d="M16 10h12v2H16z" />
          </g>
        </svg>
        <span className="bits"><i>010110010101100101011001</i></span>
      </span>
      <button ref={timeRef} className="time" type="button" aria-label={elapsed ? '会话时长，点击显示本地时间' : '本地时间，点击显示会话时长'} aria-pressed={elapsed} onClick={() => setElapsed(!elapsed)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 4v4l3 1.5" />
        </svg>
        <span className="elapsed">UP</span>
        <time>{digits}</time>
      </button>
    </footer>
  )
}
