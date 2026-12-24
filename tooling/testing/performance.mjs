import assert from 'node:assert/strict'
import { log, table } from 'node:console'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import process from 'node:process'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { avatarTraffic, checkBudget } from './budget.mjs'

const app = process.argv[2]
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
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
  const traffic = await page.locator('img.avatar').evaluate(avatarTraffic)
  assert.equal(traffic.requests, 1, '每次访问只应请求一次头像')
  return page.evaluate((traffic) => {
    const { title, avatar: paint } = window.timings
    return {
      fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime,
      title,
      avatar: paint,
      gap: Math.abs(title - paint),
      ...traffic,
    }
  }, traffic)
}

// 默认模式另测开场。命中测试会经过父级裁剪，光有布局框无法证明内容已显现。
async function opening(browser, url) {
  const rows = []
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    await page.addInitScript(() => {
      const marks = { cls: 0 }
      window.opening = marks
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput)
            marks.cls += entry.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((list) => {
        marks.lcp = list.getEntries().at(-1).startTime
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      const visible = (el) => {
        const r = el.getBoundingClientRect()
        return el.checkVisibility({ opacityProperty: true }) && el.contains(document.elementFromPoint(r.left + 4, r.top + 5))
      }
      function sample() {
        const host = document.querySelector('main')
        if (host?.classList.contains('igniting')) {
          const img = host.querySelector('.avatar')
          const name = host.querySelector('h1')
          if (!marks.light && Number.parseFloat(getComputedStyle(host.querySelector('.ignition i')).opacity) > 0.1)
            marks.light = performance.now()
          if (!marks.avatar && img.naturalWidth && visible(img))
            marks.avatar = performance.now()
          if (!marks.title && visible(name))
            marks.title = performance.now()
          if (name.querySelector('path[fill]'))
            marks.scrambled = true
          else if (marks.title && marks.scrambled)
            marks.decoded ??= performance.now()
        }
        else if (marks.light) {
          marks.end = performance.now()
          marks.fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime
          return
        }
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    await page.goto(url)
    await page.waitForFunction(() => window.opening.end, null, { timeout: 5000 })
    // LCP 条目可能比最后一帧晚到，不把等待回调的时间计入动画时长。
    await page.waitForFunction(() => window.opening.lcp, null, { timeout: 1500 })
    const sample = await page.evaluate(() => window.opening)
    assert(sample.scrambled && sample.decoded && sample.avatar && sample.title && sample.cls === 0, JSON.stringify(sample))
    assert.equal((await page.locator('img.avatar').evaluate(avatarTraffic)).requests, 1)
    rows.push(sample)
    await page.close()
  }
  table(rows)
  if (mbps === 10) {
    for (const [key, limit] of Object.entries({
      light: 500,
      avatar: 1100,
      title: 1200,
      decoded: 1700,
      end: 2250,
    })) {
      const median = rows.map(row => row[key]).sort((a, b) => a - b)[2]
      assert(median <= limit, `开场 ${key} ${median}ms 超过 ${limit}ms`)
    }
  }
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
        reducedMotion: app === 'react'
          ? 'reduce'
          : 'no-preference',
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
            // SVG 路径不产生文字 Element Timing，取可见字形提交绘制后的下一帧作为保守估计。
            const glyph = title.querySelector('svg path')
            if (glyph) {
              const check = () => {
                if (glyph.checkVisibility({ opacityProperty: true }) && glyph.getBoundingClientRect().width)
                  requestAnimationFrame(() => { window.timings.title = performance.now() })
                else
                  requestAnimationFrame(check)
              }
              requestAnimationFrame(check)
            }
            else {
              title.setAttribute('elementtiming', 'title')
            }
            observer.disconnect()
          }
        })
        observer.observe(document, { subtree: true, childList: true })
      })
      samples.push(await measure(page, url))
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
    if (app === 'react')
      await opening(browser, url)
  }
  finally {
    clearInterval(clock)
    server.close()
    await browser.close()
  }
}
main()
