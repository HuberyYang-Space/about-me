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
    return sum + (compress ? gzipSync(data).length : data.length)
  }, 0)
  assert(size > 0 && size <= limit, `${label} 实测 ${size} B，预算 ${limit} B`)
}

budget(/favicon.*\.png$/, 10000, '图标')
budget(/avatar.*\.webp$/, 15000, '头像')
budget(/\.(?:woff2?|ttf|otf)$/, 24000, '字体')
budget(/\.css$/, 6000, 'CSS gzip', true)

async function smoke(browser, url) {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } })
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

test('首页首访、键盘与复制反馈', async (t) => {
  const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
  t.after(() => server.close())
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  t.after(() => browser.close())
  await smoke(browser, server.resolvedUrls.local[0])
})
