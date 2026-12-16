import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const files = readdirSync('dist', { recursive: true })
function budget(pattern, limit, label, compress = false) {
  const matches = files.filter(file => pattern.test(file))
  const size = matches.reduce((sum, file) => {
    const data = readFileSync(`dist/${file}`)
    return sum + (compress
      ? gzipSync(data).length
      : data.length)
  }, 0)
  assert(size > 0 && size <= limit, `${label} 实测 ${size} B，预算 ${limit} B`)
}

budget(/favicon.*\.png$/, 10000, '图标')
budget(/avatar.*\.webp$/, 15000, '头像')
budget(/\.(?:woff2?|ttf|otf)$/, 24000, '字体')
budget(/\.css$/, 6000, 'CSS gzip', true)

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
  const controls = page.locator('nav a, .contact button, .social-buttons-container a')
  assert.equal(await controls.count(), 8)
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

test('首页', async (t) => {
  const server = await preview({
    configFile: false,
    preview: { host: '127.0.0.1', port: 0 },
  })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  t.after(() => browser.close())
  const url = server.resolvedUrls.local[0]
  await t.test('首访、键盘与复制反馈', () => smoke(browser, url))
  await t.test('圆环和头像按相同时序进出', () => checkLayers(browser, url))
  await t.test('复制提示经过视口顶边', () => checkMessage(browser, url))
})
