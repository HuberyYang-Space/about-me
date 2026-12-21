import type { KeyboardEvent, Ref } from 'react'
import { profile, userInfo } from '@about-me/profile'
import { useRef, useState } from 'react'

const help = {
  rain: 'Toggle rain speed',
  reboot: 'Replay startup',
  matrix: 'Enter the matrix',
  whoami: 'Show identity',
  clear: 'Clear terminal',
  exit: 'Return to profile',
}
const commands = [
  ...Object.keys(help),
  '-h',
  '/help',
  'help',
]
interface Line { id: number, kind: string, prefix: string, text: string }
interface Props {
  inputRef: Ref<HTMLInputElement>
  reboot: () => void
  open: boolean
  change: (open: boolean) => void
  minimize: () => void
  boost: (fast: boolean) => void
}

export default function Terminal({ inputRef, reboot, open, change, minimize, boost }: Props) {
  const [lines, setLines] = useState<Line[]>([])
  const historyRef = useRef({
    keys: [] as string[],
    pos: 0,
    id: 0,
    fast: false,
  })
  function input(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing)
      return
    const el = e.currentTarget
    const key = el.value.trim().toLowerCase()
    const h = historyRef.current
    if (e.key === 'Tab' && key && !e.shiftKey) {
      const options = commands.filter(cmd => cmd.startsWith(key))
      if (options.length === 1 && options[0] !== key) {
        e.preventDefault()
        el.value = options[0]
      }
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const step = e.key === 'ArrowUp'
        ? -1
        : 1
      h.pos = Math.max(0, Math.min(h.keys.length, h.pos + step))
      el.value = h.keys[h.pos] ?? ''
    }
    if (e.key !== 'Enter' || e.repeat || !key)
      return
    // 切换到骷髅视图时会同步聚焦返回按钮，不能让这次回车再次激活它。
    e.preventDefault()
    el.value = ''
    const known = commands.includes(key)
    if (known && h.keys[h.keys.length - 1] !== key) {
      h.keys.push(key)
      if (h.keys.length > 30)
        h.keys.shift()
    }
    h.pos = h.keys.length
    if (key === 'reboot') {
      reboot()
      return
    }
    change(key !== 'exit')
    const next = open
      ? lines.slice()
      : []
    function line(kind: string, prefix: string, text = '') {
      next.push({ id: ++h.id, kind, prefix, text })
    }
    line('entry', '~ $ ', known ? key : '?')
    switch (key) {
      case 'clear':
      case 'exit':
        next.length = 0
        break
      case 'help':
      case '-h':
      case '/help':
        for (const [k, v] of Object.entries(help))
          line('manual', k.padEnd(9), v)
        break
      case 'whoami':
        line('response', '', `${userInfo.name}  //  ${profile.roleEnglish}`)
        line('response', '', profile.stack.join(' / '))
        break
      case 'matrix':
        minimize()
        break
      case 'rain':
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          line('response', '', 'Reduced motion enabled.')
        }
        else {
          h.fast = !h.fast
          boost(h.fast)
          line('response', '', h.fast ? 'Rain speed: fast' : 'Rain speed: normal')
        }
        break
      default:
        line('response', '', 'Command not found. Try -h.')
    }
    setLines(next.slice(-15))
  }
  return (
    <>
      <section className="consolebox" hidden={!open}>
        <div className="output" role="log" aria-live="polite">
          {lines.map(row => (
            <div key={row.id} className={row.kind}>
              <b>{row.prefix}</b>
              {row.text}
            </div>
          ))}
        </div>
      </section>
      <div className="command">
        <label>
          <span>~</span>
          <b>$</b>
          <input ref={inputRef} aria-label="终端命令" autoCapitalize="off" autoComplete="off" spellCheck={false} maxLength={32} placeholder="  -h or /help" autoCorrect="off" enterKeyHint="go" onKeyDown={input} />
          <i />
        </label>
      </div>
    </>
  )
}
