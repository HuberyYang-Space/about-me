import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

import { checkBudget } from '../../../tooling/testing/budget.mjs'

checkBudget('react')
async function layout(browser, url) {
  const page = await browser.newPage({ deviceScaleFactor: 3, hasTouch: true, isMobile: true })
  await page.goto(url)
  await page.locator('.title').waitFor()
  for (const [width, height, zoom = 1] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [667, 375],
    [1440, 900],
    [320, 568, 2],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(async (zoom) => {
      scrollTo(0, 0)
      document.documentElement.style.fontSize = `${zoom * 100}%`
      await document.fonts.ready
    }, zoom)
    assert(await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      const title = rect('.title')
      const avatar = rect('.avatar')
      const links = rect('.social-buttons-container')
      const nav = rect('nav')
      const last = document.querySelector('.footer')
      return document.documentElement.scrollWidth <= innerWidth && links.left >= 0 && links.right <= innerWidth && title.right <= avatar.left && avatar.right <= innerWidth && nav.bottom <= title.top && rect('#intro').bottom <= links.top && (!last || last.getBoundingClientRect().top >= links.bottom)
    }), `布局越界或遮挡 ${width}x${height} @${zoom}`)
    const bottom = page.locator('.social-buttons-container')
    await bottom.scrollIntoViewIfNeeded()
    assert(await bottom.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
    await page.locator('.title').tap()
    assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
  }
  await page.close()
}

async function fallback(browser, url) {
  const page = await browser.newPage()
  await page.route('**/*avatar*.webp', route => route.abort())
  await page.route('**/*.woff2', route => route.abort())
  await page.goto(url)
  await page.locator('.circle5').getByText('HY').waitFor({ timeout: 3000 })
  assert(await page.locator('h1').isVisible())
  await page.close()
}

async function checkLayers(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 720 },
  })
  await page.goto(url)
  const card = page.locator('.info_card')
  const readMotion = (root) => {
    function motion(el) {
      const transition = el.getAnimations().find(a => a.transitionProperty === 'transform')
      if (!transition)
        return null
      const { delay, duration } = transition.effect.getComputedTiming()
      return {
        delay: Math.round(delay),
        duration: Math.round(duration),
      }
    }
    return {
      card: motion(root.querySelector('.card')),
      title: motion(root.querySelector('h1')),
      layers: [
        ...root.querySelectorAll('.logo .circle'),
      ].map(motion),
    }
  }
  const settle = () => card.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))
  await card.hover()
  const enter = await card.evaluate(readMotion)
  assert.deepEqual(enter.layers, [400, 800, 1200, 1600].map(delay => ({ delay, duration: 500 })), '应从底部大圆环到头像依次展开')
  await settle()
  await page.mouse.move(0, 0)
  const leave = await card.evaluate(readMotion)
  assert.equal(leave.card?.delay, 0, '移出时卡片应立即回正')
  assert.equal(leave.title?.delay, 0, '姓名应与卡片同步开始还原')
  assert.deepEqual(leave.layers, enter.layers, '各层还原的顺序、延迟和时长应与进场完全相同')
  await settle()
}

async function navigation(browser, url) {
  const page = await browser.newPage({ javaScriptEnabled: true, reducedMotion: 'reduce' })
  await page.goto(url)
  await page.locator('h1').waitFor({ timeout: 2500 })
  await page.locator('.avatar').evaluate(img => img.decode())
  assert.equal(await page.locator('nav a,.social-buttons-container a').count(), 6)
  assert.equal(await page.locator('.social-buttons-container a[target="_blank"][rel~="noopener"][aria-label]').count(), 4)
  assert.equal(await page.locator('[aria-current="page"]').textContent(), 'React')
  await page.locator('.info_card').hover()
  assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
  await page.close()
}

async function smoke(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(5000)
  await page.addInitScript(() => {
    let denied = true
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText() {
          if (denied) {
            denied = false
            throw new DOMException('Denied', 'NotAllowedError')
          }
        },
      },
    })
  })
  await page.goto(url)
  await page.getByRole('heading', { name: 'Hubery Yang', level: 1 }).waitFor()
  const avatar = page.locator('img.avatar')
  await avatar.waitFor()
  await avatar.evaluate(img => img.decode())
  assert(await avatar.evaluate((img) => {
    const preload = document.querySelector('link[rel="preload"][as="image"]')
    return img.currentSrc === preload?.href && performance.getEntriesByName(img.currentSrc).length === 1
  }), '头像应复用预加载请求')

  await page.evaluate(() => document.fonts.ready)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '窄屏横向溢出')
  const controls = page.locator('nav a, .contact button, .bottom a,.footer a')
  assert.equal(await controls.count(), 17)
  for (const control of await controls.all()) {
    await page.keyboard.press('Tab')
    assert(await control.evaluate(el => el === document.activeElement), 'Tab 顺序异常')
    await control.scrollIntoViewIfNeeded()
    assert(await control.evaluate((el) => {
      const target = el.closest('label') || el
      const rect = target.getBoundingClientRect()
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      return rect.left >= 0 && rect.right <= innerWidth && target.contains(hit)
    }), '窄屏操作入口不可达')
  }

  await page.getByRole('button', { name: '复制邮箱' }).press('Enter')
  const status = page.getByRole('status')
  await status.getByText('复制失败，请手动选择').waitFor()
  await page.getByRole('button', { name: '复制电话' }).press('Space')
  await status.getByText('拷贝成功').waitFor()
  assert(await status.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    const nav = document.querySelector('nav').getBoundingClientRect()
    return rect.top >= nav.bottom && Math.abs(rect.left + rect.width / 2 - innerWidth / 2) < 1
  }), '窄屏提示应在导航下方居中')
  await status.getByText('拷贝成功').waitFor({ state: 'hidden' })
  assert.equal(await status.count(), 1)
  assert.deepEqual(errors, [])
}

async function checkMessage(browser, url) {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText() {},
      },
    })
  })
  await page.goto(url)
  page.setDefaultTimeout(3500)
  const message = page.locator('.copy-feedback span')
  await message.evaluate((el) => {
    window.edges = []
    const observer = new IntersectionObserver(([entry]) => {
      const { top, height } = entry.intersectionRect
      if (height > 0)
        window.edges.push(top)
    }, {
      threshold: [0, 0.25, 0.5, 0.75, 1],
    })
    observer.observe(el)
  })
  await page.locator('.contact button').first().press('Enter')
  await message.waitFor({ state: 'visible' })
  await message.waitFor({ state: 'hidden' })
  const edges = await page.evaluate(() => window.edges)
  assert.equal(edges[0], 0, '提示应从视口顶边滑入')
  assert.equal(edges.at(-1), 0, '提示应从视口顶边滑出')
}

async function retry(browser, url) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(3500)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
  })
  await page.goto(url)
  const control = page.locator('.contact button')
  const status = page.getByRole('status')
  await control.first().press('Enter')
  await status.getByText('复制失败，请手动选择').waitFor()
  await page.evaluate(() => {
    window.values = []
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText(value) {
          window.values.push(value)
          if (window.values.length === 1)
            return new Promise((resolve, reject) => { window.deny = () => reject(new Error('Denied')) })
          return Promise.resolve()
        },
      },
    })
  })
  await control.first().press('Enter')
  await control.last().press('Enter')
  await status.getByText('拷贝成功').waitFor()
  await page.evaluate(() => window.deny())
  assert(await page.evaluate(() => Array.from(document.querySelectorAll('.mail')).every((el, i) => el.textContent === window.values[i])))
  await page.waitForTimeout(1150)
  await control.last().press('Enter')
  await page.waitForTimeout(1450)
  assert(await status.getByText('拷贝成功').isVisible())
  assert(await status.evaluate(el => getComputedStyle(el).pointerEvents === 'none' && el.getBoundingClientRect().top === 10))
  await status.getByText('拷贝成功').waitFor({ state: 'hidden' })
  await page.close()
}

async function background(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 667, height: 375 },
  })
  await page.addInitScript(() => {
    const prototype = CanvasRenderingContext2D.prototype
    const fill = prototype.fillText
    let count = 0
    window.draws = []
    prototype.fillText = function (...args) {
      count++
      fill.apply(this, args)
    }
    function sample() {
      if (count)
        window.draws.push(count)
      count = 0
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: {
      async writeText() {},
    },
  }))
  await page.goto(url)
  const canvas = page.locator('canvas')
  const node = await canvas.elementHandle({ timeout: 3000 })
  const snapshot = () => node.evaluate(el => el.toDataURL())
  const before = await snapshot()
  assert.equal(await page.locator('.base_bg canvas ~ div').count(), 2)
  await page.locator('.contact button').first().press('Enter')
  await page.getByText('拷贝成功').waitFor({ timeout: 3500 })
  await page.locator('.footer').scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  assert(await node.evaluate(el => el === document.querySelector('canvas') && el.isConnected))
  assert((await snapshot()) !== before, '字符背景应持续绘制')
  const [initial, ...updates] = await page.evaluate(() => window.draws)
  assert(updates.length > 0 && updates.every(n => n <= initial), '背景每帧最多绘制一次完整网格')
  assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, width: 667, height: 375 })
  await page.close()
}

test('首页', async (t) => {
  const server = await preview({
    configFile: false,
    preview: { host: '127.0.0.1', port: 0 },
  })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  t.after(() => browser.close())
  const url = server.resolvedUrls.local[0]
  await t.test('前景更新后保留全屏字符背景', () => background(browser, url))
  await t.test('窄屏、横屏、放大文字与触屏', () => layout(browser, url))
  await t.test('头像和字体不可用', () => fallback(browser, url))
  await t.test('原生链接和减少动态效果', () => navigation(browser, url))
  await t.test('圆环和头像按相同时序进出', () => checkLayers(browser, url))
  await t.test('首访、键盘与复制反馈', () => smoke(browser, url))
  await t.test('复制提示经过视口顶边', () => checkMessage(browser, url))
  await t.test('缺少剪贴板、乱序及续时', () => retry(browser, url))
})
