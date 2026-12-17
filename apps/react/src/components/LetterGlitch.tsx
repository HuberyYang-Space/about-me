import { useEffect, useRef } from 'react'

const defaultGlitchColors: string[] = ['#2b4539', '#61dca3', '#61b3dc']

const fontSize = 16
const charWidth = 10
const charHeight = 20

const lettersAndSymbols = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
  'U',
  'V',
  'W',
  'X',
  'Y',
  'Z',
  '!',
  '@',
  '#',
  '$',
  '&',
  '*',
  '(',
  ')',
  '-',
  '_',
  '+',
  '=',
  '/',
  '[',
  ']',
  '{',
  '}',
  ';',
  ':',
  '<',
  '>',
  ',',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
]

function getRandomChar() {
  return lettersAndSymbols[
    Math.floor(Math.random() * lettersAndSymbols.length)
  ]
}

function hexToRgb(hex: string) {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i
  hex = hex.replace(shorthandRegex, (_m, r, g, b) => {
    return r + r + g + g + b + b
  })

  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: Number.parseInt(result[1], 16),
        g: Number.parseInt(result[2], 16),
        b: Number.parseInt(result[3], 16),
      }
    : null
}

function interpolateColor(start: { r: number, g: number, b: number }, end: { r: number, g: number, b: number }, factor: number) {
  const result = {
    r: Math.round(start.r + (end.r - start.r) * factor),
    g: Math.round(start.g + (end.g - start.g) * factor),
    b: Math.round(start.b + (end.b - start.b) * factor),
  }
  return `rgb(${result.r}, ${result.g}, ${result.b})`
}

function calculateGrid(width: number, height: number) {
  const columns = Math.ceil(width / charWidth)
  const rows = Math.ceil(height / charHeight)
  return { columns, rows }
}

interface Props {
  glitchColors?: string[]
  glitchSpeed: number
  centerVignette: boolean
  outerVignette: boolean
  smooth: boolean
}

function LetterGlitch({
  glitchColors = defaultGlitchColors,
  glitchSpeed = 50,
  centerVignette = false,
  outerVignette = true,
  smooth = true,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx)
      return

    let animation: number
    let lastUpdate: number
    let columns = 0
    let rows = 0
    let dpr = 1
    let partial = false
    const changed = new Set<number>()
    const getRandomColor = () => glitchColors[Math.floor(Math.random() * glitchColors.length)]
    const createLetter = () => ({
      char: getRandomChar(),
      color: getRandomColor(),
      targetColor: getRandomColor(),
      tinted: false,
    })
    let letters: ReturnType<typeof createLetter>[] = []

    const drawLetter = (index: number) => {
      const x = (index % columns) * charWidth
      const y = Math.floor(index / columns) * charHeight
      const letter = letters[index]
      ctx.fillStyle = letter.color
      ctx.fillText(letter.char, x, y)
    }

    const clearGrid = () => ctx.clearRect(0, 0, columns * charWidth, rows * charHeight)
    const drawAll = () => {
      clearGrid()
      for (let i = 0; i < letters.length; i++)
        drawLetter(i)
    }

    const drawChanges = () => {
      // 抗锯齿笔画可能越过字形边界，裁剪后按原顺序补绘左右相邻字符。
      const repaint = new Set<number>()
      ctx.save()
      ctx.beginPath()
      for (const index of changed) {
        const col = index % columns
        const y = Math.floor(index / columns) * charHeight
        const left = Math.floor((col * charWidth - 1) * dpr)
        const right = Math.ceil(((col + 1) * charWidth + 1) * dpr)
        ctx.rect(left / dpr, y, (right - left) / dpr, charHeight)
        if (col > 0)
          repaint.add(index - 1)
        repaint.add(index)
        if (col < columns - 1)
          repaint.add(index + 1)
      }
      ctx.clip()
      clearGrid()
      for (const index of [...repaint].sort((a, b) => a - b))
        drawLetter(index)
      ctx.restore()
    }

    const resizeCanvas = () => {
      const parent = canvas.parentElement
      if (!parent)
        return

      dpr = window.devicePixelRatio || 1
      const rect = parent.getBoundingClientRect()

      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr

      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `${fontSize}px monospace`
      ctx.textBaseline = 'top'

      // 分数像素边界或字体越过格线时，局部清除可能残留笔画。
      partial = Number.isInteger(charHeight * dpr)
        && lettersAndSymbols.every((char) => {
          const m = ctx.measureText(char)
          return m.actualBoundingBoxLeft <= 0 && m.actualBoundingBoxRight <= charWidth
            && m.actualBoundingBoxAscent <= 0 && m.actualBoundingBoxDescent <= charHeight
        })
      const grid = calculateGrid(rect.width, rect.height)
      columns = grid.columns
      rows = grid.rows
      letters = Array.from({ length: columns * rows }, createLetter)
      drawAll()
      lastUpdate = Date.now()
    }

    const updateLetters = () => {
      if (!letters.length)
        return
      changed.clear()
      const count = Math.max(1, Math.floor(letters.length * 0.05))
      for (let i = 0; i < count; i++) {
        const index = Math.floor(Math.random() * letters.length)
        const letter = letters[index]
        letter.char = getRandomChar()
        letter.targetColor = getRandomColor()
        changed.add(index)
      }

      for (const index of changed) {
        const letter = letters[index]
        if (!smooth) {
          letter.color = letter.targetColor
        }
        else if (!letter.tinted) {
          // 保持原版实际显示的初次 5% 混色，此后只更换字符。
          const start = hexToRgb(letter.color)
          const end = hexToRgb(letter.targetColor)
          if (start && end) {
            letter.color = interpolateColor(start, end, 0.05)
            letter.tinted = true
          }
        }
      }
      if (partial)
        drawChanges()
      else
        drawAll()
    }

    const animate = () => {
      const now = Date.now()
      if (now - lastUpdate >= glitchSpeed) {
        updateLetters()
        lastUpdate = now
      }
      animation = requestAnimationFrame(animate)
    }

    resizeCanvas()
    animation = requestAnimationFrame(animate)

    let resizeTimeout: ReturnType<typeof setTimeout> | undefined

    const handleResize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(resizeCanvas, 100)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(resizeTimeout)
      cancelAnimationFrame(animation)
      window.removeEventListener('resize', handleResize)
    }
  }, [glitchColors, glitchSpeed, smooth])

  const containerStyle = {
    position: 'relative',
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
    overflow: 'hidden',
  }

  const canvasStyle = {
    display: 'block',
    width: '100%',
    height: '100%',
  }

  const outerVignetteStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    background:
      'radial-gradient(circle, rgba(0,0,0,0) 60%, rgba(0,0,0,1) 100%)',
  }

  const centerVignetteStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    background:
      'radial-gradient(circle, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 60%)',
  }

  return (
    <div style={containerStyle as React.CSSProperties}>
      <canvas ref={canvasRef} style={canvasStyle} />
      {outerVignette && (
        <div style={outerVignetteStyle as React.CSSProperties}></div>
      )}
      {centerVignette && (
        <div style={centerVignetteStyle as React.CSSProperties}></div>
      )}
    </div>
  )
}

export default LetterGlitch
