import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { avatarTraffic, checkBudget } from './budget.mjs'

async function layout(page, url, app) {
  await page.goto(url)
  await page.locator('.title').waitFor()
  if (app === 'react')
    await page.keyboard.press('Escape')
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
    assert(await page.evaluate((app) => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect()
      const title = rect('.title')
      const avatar = rect('.avatar')
      const links = rect('.bottom')
      const nav = rect('nav')
      const footer = document.querySelector('.footer')
      const records = [
        ...document.querySelectorAll('.bio .record'),
      ]
      if (app === 'react' && document.documentElement.style.fontSize === '200%') {
        if (Number.parseFloat(getComputedStyle(records[0]).fontSize) < 22 || records.some(el => el.scrollWidth > el.clientWidth + 1))
          return false
      }
      return document.documentElement.scrollWidth <= innerWidth
        && links.left >= 0
        && links.right <= innerWidth
        && (app !== 'vue3'
          ? (avatar.right <= title.left || avatar.bottom <= title.top) && title.right <= innerWidth
          : title.right <= avatar.left)
        && avatar.right <= innerWidth
        && nav.bottom <= title.top
        && rect('#intro').bottom <= links.top
        && (!footer || footer.getBoundingClientRect().top >= links.bottom)
    }, app), `布局越界或遮挡 ${width}x${height} @${zoom}`)
    const bottom = page.locator('.bottom')
    await bottom.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    assert(await bottom.evaluate((el) => {
      const box = el.getBoundingClientRect()
      return box.top >= 0 && box.bottom <= innerHeight
    }), `两排按钮应可完整滚入视口 ${width}x${height} @${zoom}`)
    await page.locator('.title').tap()
    assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
  }
}

async function fallback(page, url, app) {
  const blocked = new Set()
  await page.route(url => /(?:avatar[^/]*\.webp|\.woff2)$/.test(url.pathname), (route) => {
    const path = new URL(route.request().url()).pathname
    blocked.add(path.endsWith('.woff2')
      ? 'font'
      : 'avatar')
    return route.abort()
  })
  await page.goto(url)
  await page.locator(app !== 'vue3'
    ? '.portrait'
    : '.circle5').getByText('HY').waitFor({ timeout: 3000 })
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(blocked, new Set(app !== 'vue3'
    ? ['avatar']
    : ['avatar', 'font']), '拦截头像和实际使用的字体')
  assert(await page.locator('h1').isVisible())
}

async function checkLayers(page, url) {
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
      layers: Array.from(root.querySelectorAll('.logo .circle'), motion),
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

async function smoke(page, url, app) {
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
  assert.equal((await avatar.evaluate(avatarTraffic)).requests, 1)
  const preload = await page.evaluate(() => document.querySelector('link[rel="preload"][as="image"]')?.href)
  assert.equal(preload, app === 'html'
    ? undefined
    : await avatar.evaluate(img => img.currentSrc))

  await page.evaluate(() => document.fonts.ready)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '窄屏横向溢出')
  const controls = page.locator('nav a, nav button, .min, .command input, .time, .portrait, .dye button, .contact button:not(.stuck), .bottom a, .footer a')
  assert.equal(await controls.count(), { html: 19, react: 22, vue3: 15 }[app])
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

  const cursors = await page.locator('.mail').evaluateAll(items => items.map(el => getComputedStyle(el).cursor))
  assert.deepEqual(cursors, ['pointer', 'pointer'], '邮箱与电话文字均应显示手形指针')
  await page.getByRole('button', { name: /^复制邮箱/ }).press('Enter')
  const status = page.getByRole('status')
  await status.getByText('复制失败，请手动选择').waitFor()
  await page.getByRole('button', { name: /^复制电话/ }).press('Space')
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

async function checkMessage(page, url) {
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
  await page.locator('.contact button:not(.stuck)').first().press('Enter')
  await message.waitFor({ state: 'visible' })
  await message.waitFor({ state: 'hidden' })
  const edges = await page.evaluate(() => window.edges)
  assert.equal(edges[0], 0, '提示应从视口顶边滑入')
  assert.equal(edges.at(-1), 0, '提示应从视口顶边滑出')
}

async function clearance(page, url, app) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: {
      async writeText() {},
    },
  }))
  await page.goto(url)
  await page.locator(app === 'html'
    ? '.ball'
    : '[data-toy="switch"]').waitFor({ timeout: 3500 })
  await page.locator('.mail').first().click()
  const status = page.getByText('拷贝成功')
  await status.waitFor({ timeout: 1500 })
  const overlaps = await status.evaluate((el) => {
    const box = el.getBoundingClientRect()
    return Array.from(document.querySelectorAll('nav, .prop, [data-toy]')).filter((item) => {
      const rect = item.getBoundingClientRect()
      return box.left < rect.right && rect.left < box.right && box.top < rect.bottom && rect.top < box.bottom
    }).map(item => item.dataset.toy || item.className)
  })
  assert.deepEqual(overlaps, [])
}

async function retry(page, url, app) {
  page.setDefaultTimeout(3500)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
  })
  await page.goto(url)
  await page.clock.install()
  const control = page.locator('.contact button:not(.stuck)')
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
  // 先确认迟到的拒绝没有覆盖成功状态，再触发下一次复制。
  await page.clock.fastForward(1150)
  assert(await status.getByText('拷贝成功').isVisible(), '旧请求不应覆盖较新的复制结果')
  assert.deepEqual(await page.evaluate(() => window.values), await page.locator('.mail').allTextContents())
  await control.last().press('Enter')
  await page.clock.fastForward(1450)
  assert(await status.getByText('拷贝成功').isVisible())
  assert(await status.evaluate(el => getComputedStyle(el).pointerEvents === 'none'))
  const box = await status.boundingBox()
  assert.equal(box.height, app === 'react'
    ? 40
    : 44)
  assert.equal(box.y, 17)
  assert(Math.abs(box.width - { html: 131, react: 156, vue3: 129 }[app]) <= 3, `复制提示宽度 ${box.width}`)
  await page.clock.fastForward(600)
  await status.getByText('拷贝成功').waitFor({ state: 'hidden' })
}

export function testHomepage(app, extra) {
  checkBudget(app)
  test('首页', async (t) => {
    const server = await preview({
      configFile: false,
      preview: { host: '127.0.0.1', port: 0 },
    })
    t.after(() => server.close())
    const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
    t.after(() => browser.close())

    const run = (name, check, options) => t.test(name, async (ctx) => {
      const page = await browser.newPage(options)
      ctx.after(() => page.close())
      await check(page, server.resolvedUrls.local[0], app)
    })
    await run('窄屏、横屏、放大文字与触屏', layout, { deviceScaleFactor: 3, hasTouch: true, isMobile: true })
    await run('头像和字体不可用', fallback)
    if (app === 'vue3') {
      await run('圆环和头像按相同时序进出', checkLayers, {
        viewport: { width: 1000, height: 720 },
      })
    }
    await run('首访、键盘与复制反馈', smoke, {
      viewport: { width: 320, height: 568 },
    })
    await run('复制提示经过视口顶边', checkMessage)
    if (app !== 'react') {
      await run('复制提示避开窄屏上排装饰', clearance, {
        viewport: { width: 390, height: 844 },
        reducedMotion: 'reduce',
      })
    }
    await run('缺少剪贴板、乱序及续时', retry, { reducedMotion: 'reduce' })
    await run('键盘气泡随视口重排', async (page, url) => {
      await page.goto(url)
      await page.keyboard.press('Tab')
      const link = page.locator('.site-links a').first()
      await link.focus()
      const tip = link.locator('span')
      await tip.waitFor({ state: 'visible', timeout: 1800 })
      if (app === 'react')
        assert.equal(await link.evaluate(el => getComputedStyle(el.parentElement, '::after').transitionDuration), '0s')
      await page.setViewportSize({ width: 390, height: 540 })
      await link.evaluate(el => el.scrollIntoView({ block: 'end' }))
      await page.waitForFunction(() => {
        const box = document.querySelector('.site-links .is-open span').getBoundingClientRect()
        return box.top >= 0 && box.bottom <= innerHeight
      }, null, { timeout: 1200 })
    }, { reducedMotion: 'reduce' })
    await extra?.(run)
  })
}
