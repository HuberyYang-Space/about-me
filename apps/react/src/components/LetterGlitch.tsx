import { useEffect, useRef, useState } from 'react'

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
  const animationRef = useRef<number | null>(null)
  const lettersRef = useRef<
    {
      char: string
      color: string
      targetColor: string
      colorProgress: number
    }[]
  >([])
  const gridRef = useRef({ columns: 0, rows: 0 })
  const contextRef = useRef<CanvasRenderingContext2D | null>(null)
  const [initialTime] = useState(() => Date.now())
  const lastGlitchTimeRef = useRef(initialTime)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas)
      return

    contextRef.current = canvas.getContext('2d')

    const getRandomColor = () => {
      return glitchColors[Math.floor(Math.random() * glitchColors.length)]
    }

    const initializeLetters = (columns: number, rows: number) => {
      gridRef.current = { columns, rows }
      const totalLetters = columns * rows
      lettersRef.current = Array.from({ length: totalLetters }, () => ({
        char: getRandomChar(),
        color: getRandomColor(),
        targetColor: getRandomColor(),
        colorProgress: 1,
      }))
    }

    const drawLetters = () => {
      if (!contextRef.current || lettersRef.current.length === 0)
        return
      const ctx = contextRef.current
      const { width, height } = canvas.getBoundingClientRect()
      ctx.clearRect(0, 0, width, height)
      ctx.font = `${fontSize}px monospace`
      ctx.textBaseline = 'top'

      lettersRef.current.forEach((letter, index) => {
        const x = (index % gridRef.current.columns) * charWidth
        const y = Math.floor(index / gridRef.current.columns) * charHeight
        ctx.fillStyle = letter.color
        ctx.fillText(letter.char, x, y)
      })
    }

    const resizeCanvas = () => {
      const parent = canvas.parentElement
      if (!parent)
        return

      const dpr = window.devicePixelRatio || 1
      const rect = parent.getBoundingClientRect()

      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr

      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`

      if (contextRef.current) {
        contextRef.current.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      const { columns, rows } = calculateGrid(rect.width, rect.height)
      initializeLetters(columns, rows)
      drawLetters()
    }

    const updateLetters = () => {
      if (lettersRef.current.length === 0)
        return

      const updateCount = Math.max(1, Math.floor(lettersRef.current.length * 0.05))

      for (let i = 0; i < updateCount; i++) {
        const index = Math.floor(Math.random() * lettersRef.current.length)
        if (!lettersRef.current[index])
          continue

        lettersRef.current[index].char = getRandomChar()
        lettersRef.current[index].targetColor = getRandomColor()

        if (!smooth) {
          lettersRef.current[index].color = lettersRef.current[index].targetColor
          lettersRef.current[index].colorProgress = 1
        }
        else {
          lettersRef.current[index].colorProgress = 0
        }
      }
    }

    const handleSmoothTransitions = () => {
      let needsRedraw = false
      lettersRef.current.forEach((letter) => {
        if (letter.colorProgress < 1) {
          letter.colorProgress += 0.05
          if (letter.colorProgress > 1)
            letter.colorProgress = 1

          const startRgb = hexToRgb(letter.color)
          const endRgb = hexToRgb(letter.targetColor)
          if (startRgb && endRgb) {
            letter.color = interpolateColor(
              startRgb,
              endRgb,
              letter.colorProgress,
            )
            needsRedraw = true
          }
        }
      })

      if (needsRedraw) {
        drawLetters()
      }
    }

    const animate = () => {
      const now = Date.now()
      if (now - lastGlitchTimeRef.current >= glitchSpeed) {
        updateLetters()
        drawLetters()
        lastGlitchTimeRef.current = now
      }

      if (smooth) {
        handleSmoothTransitions()
      }

      animationRef.current = requestAnimationFrame(animate)
    }

    resizeCanvas()
    animate()

    let resizeTimeout: ReturnType<typeof setTimeout> | undefined

    const handleResize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(() => {
        if (animationRef.current !== null)
          cancelAnimationFrame(animationRef.current)
        resizeCanvas()
        animate()
      }, 100)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      clearTimeout(resizeTimeout)
      if (animationRef.current !== null)
        cancelAnimationFrame(animationRef.current)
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
