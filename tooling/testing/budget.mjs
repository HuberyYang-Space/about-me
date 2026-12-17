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

// 在浏览器中执行。既要有实际展示的头像，也要计入同一资源带不同查询参数的重复下载。
export function avatarTraffic(img) {
  const src = new URL(img.currentSrc)
  const entries = performance.getEntriesByType('resource').filter((entry) => {
    const url = new URL(entry.name)
    return url.origin === src.origin && url.pathname === src.pathname
  })
  if (!entries.some(entry => entry.name === img.currentSrc))
    throw new Error('未记录到当前头像的请求')
  return {
    requests: entries.length,
    transfer: entries.reduce((sum, entry) => sum + entry.transferSize, 0),
  }
}

export function checkBudget(app) {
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
  return verifyBudget(app, entries)
}

export function verifyBudget(app, entries) {
  const limits = {
    html: [2000, 50000],
    react: [75000, 120000],
    vue3: [60000, 100000],
  }
  const [js, total] = limits[app]
  assert.equal(entries.filter(({ file }) => avatar.test(file)).length, 1, '应只有一个头像')
  const budget = (pattern, limit) => {
    const size = entries.filter(({ file }) => pattern.test(file)).reduce((sum, item) => sum + item.size, 0)
    assert(size > 0 && size <= limit, `${pattern} 实测 ${size} B，预算 ${limit} B`)
    return size
  }
  budget(avatar, 15000)
  budget(icon, 10000)
  budget(font, 24000)
  budget(style, 6000)
  budget(script, js)
  return budget(all, total)
}
