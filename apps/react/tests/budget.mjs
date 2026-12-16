import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const textFile = /\.(?:html|css|js)$/
const avatar = /avatar.*\.(?:jpg|webp)$/
const icon = /(?:logo|favicon).*\.(?:svg|png)$/
const font = /\.(?:woff2?|ttf|otf)$/
const style = /\.css$/
const script = /\.js$/
const all = /./

export function checkBudget() {
  const files = readdirSync('dist', { recursive: true }).filter(f => statSync(`dist/${f}`).isFile())
  const entries = files.filter(f => !f.endsWith('.gz') && !f.startsWith('licenses/')).map((file) => {
    const bytes = readFileSync(`dist/${file}`)
    return {
      file,
      size: textFile.test(file)
        ? gzipSync(bytes).length
        : bytes.length,
    }
  })
  const budget = (pattern, limit) => {
    const size = entries.filter(({ file }) => pattern.test(file)).reduce((sum, item) => sum + item.size, 0)
    assert(size > 0 && size <= limit, `${pattern} 实测 ${size} B，预算 ${limit} B`)
    return size
  }
  budget(avatar, 15000)
  budget(icon, 10000)
  budget(font, 24000)
  budget(style, 6000)
  budget(script, 75000)
  return budget(all, 120000)
}
