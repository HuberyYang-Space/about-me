import assert from 'node:assert/strict'
import { table } from 'node:console'
import { resolve } from 'node:path'
import process from 'node:process'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

// 单独测量，不在 CI 共享运行器上用耗时阻断发布。
const apps = ['html', 'react', 'vue3']
const target = process.argv[2]
assert(!target || apps.includes(target))

function monitor() {
  let seed = 42
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const frames = []
  const latency = []
  const long = []
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) long.push(e.duration)
  }).observe({ type: 'longtask' })
  let last = 0
  function frame(t) {
    if (last)
      frames.push(t - last)
    last = t
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  window.addEventListener('pointermove', e => requestAnimationFrame(() => requestAnimationFrame(() => latency.push(performance.now() - e.timeStamp))))
  // 区分同一雨层的重复合成与真正的双缓冲交换。
  let layer
  let swaps = 0
  let composites = 0
  const draw = CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    if (this.canvas.isConnected && image instanceof HTMLCanvasElement) {
      if (layer !== image)
        swaps++
      layer = image
      composites++
    }
    return draw.call(this, image, ...args)
  }
  const p95 = list => list.sort((a, b) => a - b)[Math.ceil(list.length * 0.95) - 1]?.toFixed(1)
  window.sample = () => {
    const data = {
      frameP95: p95(frames),
      responseP95: p95(latency),
      long: long.length,
      swaps,
      composites,
    }
    frames.length = latency.length = long.length = last = swaps = composites = 0
    return data
  }
}

async function run(browser, app) {
  const server = await preview({
    root: resolve('apps', app),
    configFile: false,
    preview: { host: '127.0.0.1', port: 0 },
  })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  })
  const results = []
  try {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable')
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
    await page.addInitScript(monitor)
    for (const rate of [1, 4]) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate })
      await page.mouse.move(0, 0)
      await page.goto(server.resolvedUrls.local[0])
      await page.locator('.site-links').waitFor()
      await wait(3000)
      const row = await page.locator('.site-links').boundingBox()
      async function sample(phase, action) {
        await page.evaluate(() => window.sample())
        const start = await metrics()
        await action()
        const end = await metrics()
        const dt = end.Timestamp - start.Timestamp
        const { swaps, composites, ...data } = await page.evaluate(() => window.sample())
        results.push({
          app,
          rate,
          phase,
          ...data,
          layouts: end.LayoutCount - start.LayoutCount,
          taskMsPerSec: Math.round(1000 * (end.TaskDuration - start.TaskDuration) / dt),
          ...(app === 'react' && {
            rainHz: (swaps / dt).toFixed(1),
            compositeHz: (composites / dt).toFixed(1),
          }),
        })
      }
      const idle = () => wait(2500)
      await sample('idle', idle)
      await sample('sweep', async () => {
        for (let i = 0; i < 3; i++) {
          for (const x of [row.x + 6, row.x + row.width - 15])
            await page.mouse.move(x, row.y + row.height / 2, { steps: 22 })
        }
        await wait(120)
      })
      if (app === 'react') {
        await page.locator('input').fill('rain')
        await page.keyboard.press('Enter')
        await sample('rain', idle)
        await page.locator('input').fill('rain')
        await page.keyboard.press('Enter')
        await page.locator('.min').click()
        await wait(1800)
        await sample('skull', idle)
      }
      else {
        const selector = app === 'html'
          ? '.skate'
          : '[data-toy="camera"]'
        await sample('effect', async () => {
          await page.locator(selector).press('Enter')
          await idle()
        })
      }
    }
    table(results)
  }
  finally {
    await page.close()
    await server.close()
  }
}
async function main() {
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  try {
    for (const app of target
      ? [target]
      : apps)
      await run(browser, app)
  }
  finally {
    await browser.close()
  }
}
main()
