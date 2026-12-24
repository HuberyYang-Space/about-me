import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename } from 'node:path'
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
  let html = ''
  const entries = files.filter(f => !f.endsWith('.gz') && !f.startsWith('licenses/')).map((file) => {
    const bytes = readFileSync(`dist/${file}`)
    if (file === 'index.html')
      html = bytes.toString()
    return {
      file,
      size: textFile.test(file)
        ? gzipSync(bytes).length
        : bytes.length,
    }
  })
  return verifyBudget(app, entries, html)
}

export function verifyBudget(app, files, html = '') {
  // 仅分出指定的安装文件，favicon、脚本和其他图片仍计入网页预算。
  const prefix = new RegExp(`^assets/pwa-${app}-[a-f0-9]{12}/`)
  let installation = 0
  let startup = 0
  const entries = files.filter(({ file, size }) => {
    if (!prefix.test(file))
      return true
    const name = file.replace(prefix, '')
    if (/^startup-\d+x\d+\.png$/.test(name)) {
      assert(size > 0 && size <= 100 * 1024, `启动图 ${file} 超出预算`)
      startup += size
      return false
    }
    if (/^(?:manifest\.webmanifest|apple-touch-icon\.png|(?:icon|maskable)-(?:192|512)\.png)$/.test(name)) {
      installation += size
      return false
    }
    return true
  })
  assert(installation <= 1024 * 1024, `安装资源 ${installation} B 超出预算`)
  assert(startup <= 40 * 100 * 1024, `启动图总量 ${startup} B 超出预算`)
  const limits = {
    html: [2000, 50000],
    react: [75000, 120000],
    vue3: [60000, 100000],
  }
  const [js, total] = limits[app]
  assert.equal(entries.filter(({ file }) => avatar.test(file)).length, 1, '应只有一个头像')
  const budget = (pattern, limit, group = entries) => {
    const size = group.filter(({ file }) => pattern.test(file)).reduce((sum, item) => sum + item.size, 0)
    assert(size > 0 && size <= limit, `${pattern} 实测 ${size} B，预算 ${limit} B`)
    return size
  }
  budget(avatar, 15000)
  budget(icon, 10000)
  // 只有 Vue3 装饰分块可单列，入口直接引用的同名样式仍按首屏计。
  const scene = entries.filter(({ file }) => app === 'vue3' && /^assets\/scene-[\w-]+\.css$/.test(file) && !html.includes(basename(file)))
  budget(style, 6000, entries.filter(entry => !scene.includes(entry)))
  if (scene.length)
    budget(style, 2500, scene)
  if (app !== 'vue3')
    assert(!entries.some(({ file }) => font.test(file)), `${app} 不应包含字体`)
  if (app === 'html') {
    const lazy = entries.filter(({ file }) => /^assets\/scene-[\w-]+\.js$/.test(file))
    assert(!lazy.some(({ file }) => html.includes(basename(file))), '装饰不应预载')
    if (lazy.length)
      budget(script, 17000, lazy)
    const initial = entries.filter(item => !lazy.includes(item))
    const inline = Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), match => match[1].trim()).filter(Boolean).join('\n')
    budget(script, js, inline
      ? [
          ...initial,
          { file: 'inline.js', size: gzipSync(inline).length },
        ]
      : initial)
    budget(all, 30000, initial)
  }
  else {
    if (app === 'vue3')
      budget(font, 24000)
    budget(script, js)
  }
  return budget(all, total)
}
