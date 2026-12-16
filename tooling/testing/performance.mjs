import assert from 'node:assert/strict'
import { log, table } from 'node:console'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import process from 'node:process'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { checkBudget } from './budget.mjs'

const app = process.argv[2]
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
}
const assets = new Map()
for (const name of readdirSync('dist', { recursive: true })) {
  if (!statSync(`dist/${name}`).isFile())
    continue
  const mime = types[extname(name)]
  if (!mime)
    continue
  const raw = readFileSync(`dist/${name}`)
  const gzip = mime.startsWith('text/')
  assets.set(`/${name}`, {
    mime,
    gzip,
    bytes: gzip
      ? gzipSync(raw)
      : raw,
  })
}

// 与基线使用同一模型：每次响应等待 80ms，所有响应共享下行带宽。
const mbps = Number(process.env.MBPS ?? 10)
assert(Number.isFinite(mbps) && mbps > 0)
const queue = new Map()
const clock = setInterval(() => {
  if (!queue.size)
    return
  const quota = Math.max(1, Math.floor(mbps * 1250 / queue.size))
  for (const [response, data] of queue) {
    response.write(data.subarray(0, quota))
    if (data.length <= quota) {
      response.end()
      queue.delete(response)
    }
    else {
      queue.set(response, data.subarray(quota))
    }
  }
}, 10).unref()
const server = createServer((req, res) => {
  const asset = assets.get(req.url === '/'
    ? '/index.html'
    : req.url)
  if (!asset) {
    res.writeHead(404).end()
    return
  }
  const timer = setTimeout(() => {
    res.writeHead(200, {
      'Content-Type': asset.mime,
      'Content-Length': asset.bytes.length,
      'Cache-Control': asset.mime === 'text/html'
        ? 'no-cache'
        : 'public,max-age=31536000',
      ...(asset.gzip
        ? { 'Content-Encoding': 'gzip' }
        : {}),
    })
    queue.set(res, asset.bytes)
  }, 80)
  res.on('close', () => {
    clearTimeout(timer)
    queue.delete(res)
  })
})

async function measure(page, url) {
  await page.goto(url)
  await page.waitForFunction(() => window.timings.avatar && window.timings.title, null, { timeout: 5000 })
  return page.evaluate(() => {
    const avatar = performance.getEntriesByType('resource').filter(e => e.name.includes('avatar'))
    const { title, avatar: paint } = window.timings
    return {
      fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
      title,
      avatar: paint,
      gap: Math.abs(title - paint),
      requests: avatar.length,
      transfer: avatar[0].transferSize,
    }
  })
}

async function main() {
  log('资源预算（字节）', checkBudget(app))
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    const url = `http://127.0.0.1:${server.address().port}/`
    const samples = []
    for (let i = 0; i < 5; i++) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      })
      await page.addInitScript(() => {
        window.timings = {}
        new PerformanceObserver(list => list.getEntries().forEach((e) => {
          if (e.identifier)
            window.timings[e.identifier] = e.startTime
        })).observe({ type: 'element', buffered: true })
        const observer = new MutationObserver(() => {
          const avatar = document.querySelector('img.avatar')
          const title = document.querySelector('h1')
          if (avatar && title) {
            avatar.setAttribute('elementtiming', 'avatar')
            title.setAttribute('elementtiming', 'title')
            observer.disconnect()
          }
        })
        observer.observe(document, { subtree: true, childList: true })
      })
      const cold = await measure(page, url)
      assert.equal(cold.requests, 1)
      samples.push(cold)
      if (!i)
        assert.equal((await measure(page, url)).transfer, 0, '热访问应复用头像')
      await page.close()
    }
    table(samples)
    const median = key => samples.map(row => row[key]).sort((a, b) => a - b)[2]
    log('中位数', Object.fromEntries(['fcp', 'avatar', 'title', 'gap'].map(key => [
      key,
      median(key),
    ])))
    if (mbps === 10) {
      const limit = app === 'html'
        ? 300
        : 500
      assert(median('fcp') <= limit && median('avatar') <= limit && median('title') <= limit, '冷启动超出预算')
      assert(median('gap') <= (app === 'html'
        ? 100
        : 150), '标题与头像绘制间隔过长')
    }
  }
  finally {
    clearInterval(clock)
    server.close()
    await browser.close()
  }
}
main()
