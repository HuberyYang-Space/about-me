import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { socialLinks, userInfo, versions } from '../../packages/profile/src/index.ts'

test('三端资料、原生入口、资源和快速折返保持一致', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  t.after(() => browser.close())
  for (const [app, current] of Object.entries(versions)) {
    await t.test(app, async (ctx) => {
      const server = await preview({
        root: resolve('apps', app),
        configFile: false,
        preview: { host: '127.0.0.1', port: 0 },
      })
      ctx.after(() => server.close())
      const page = await browser.newPage({
        viewport: { width: 1000, height: 720 },
      })
      ctx.after(() => page.close())
      page.setDefaultTimeout(6000)
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      page.on('response', (res) => {
        if (res.status() >= 400)
          errors.push(res.status())
      })
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`)
      await page.locator('.avatar').evaluate(img => img.decode())
      assert.equal(await page.locator('h1').textContent(), userInfo.name)
      const urls = selector => page.locator(selector).evaluateAll(nodes => nodes.map(node => node.href).sort())
      assert.deepEqual(await urls('nav a'), Object.values(versions).filter(url => url !== current).sort())
      assert.deepEqual(await urls('.social-buttons-container a'), socialLinks.map(link => link.url).sort())
      assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('avatar')).length), 1)
      const card = page.locator('.info_card')
      const layers = page.locator('.circle')
      const transforms = () => layers.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transform))
      const before = await transforms()
      await card.hover()
      await page.waitForTimeout(850)
      assert.notDeepEqual(await transforms(), before)
      await page.mouse.move(980, 10)
      await page.waitForTimeout(150)
      await card.hover()
      await page.mouse.move(980, 10)
      await page.waitForTimeout(2250)
      assert.deepEqual(await transforms(), before)
      assert.deepEqual(errors, [])
    })
  }
})
