const glyphs: Record<string, number[]> = {
  H: [17, 17, 17, 31, 17, 17, 17],
  u: [0, 0, 17, 17, 17, 17, 15],
  b: [16, 16, 30, 17, 17, 17, 30],
  e: [0, 0, 14, 17, 31, 16, 15],
  r: [0, 0, 22, 25, 16, 16, 16],
  y: [0, 0, 17, 17, 17, 15, 1, 14],
  Y: [17, 17, 10, 4, 4, 4, 4],
  a: [0, 0, 14, 1, 15, 17, 15],
  n: [0, 0, 30, 17, 17, 17, 17],
  g: [0, 0, 15, 17, 17, 15, 1, 14],
}
const digits = [
  [14, 17, 19, 21, 25, 17, 14],
  [4, 12, 4, 4, 4, 4, 14],
  [14, 17, 1, 2, 4, 8, 31],
  [30, 1, 1, 14, 1, 1, 30],
  [2, 6, 10, 18, 31, 2, 2],
  [31, 16, 16, 30, 1, 1, 30],
  [14, 16, 16, 30, 17, 17, 14],
  [31, 1, 2, 4, 8, 8, 8],
  [14, 17, 17, 14, 17, 17, 14],
  [14, 17, 17, 15, 1, 1, 14],
]

function path(rows: number[]) {
  return rows.map((row, y) => Array.from({ length: 5 }, (_, x) => row & (16 >> x)
    ? `M${x} ${y}h1v1h-1Z`
    : '').join('')).join('')
}

export const forms = digits.map(path)
export function pixelName(name: string) {
  const paths = []
  let x = 0
  for (const char of name) {
    if (char === ' ') {
      x += 3
      continue
    }
    if (!glyphs[char])
      return null
    paths.push({
      x,
      d: path(glyphs[char]),
    })
    x += 6
  }
  return { paths, width: x - 1 }
}
