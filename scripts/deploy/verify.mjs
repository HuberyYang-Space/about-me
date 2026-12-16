import assert from 'node:assert/strict'
import { log } from 'node:console'
import process from 'node:process'
import { chromium } from 'playwright-core'
import { userInfo, versions } from '../../packages/profile/src/index.ts'

async function verify(app) {
  const url = versions[app]
  assert(url && Object.hasOwn(versions, app))
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
  try {
    const page = await browser.newPage()
    const failures = []
    page.on('pageerror', error => failures.push(error.message))
    page.on('response', (res) => {
      if (res.status() >= 400)
        failures.push(res.status())
    })
    const response = await page.goto(url)
    assert(response.ok() && page.url() === url)
    await page.locator('.avatar').evaluate(img => img.decode())
    assert.equal(await page.locator('h1').textContent(), userInfo.name)
    assert.equal(await page.locator('nav a').count(), 2)
    assert.equal(await page.locator('.social-buttons-container a').count(), 4)
    assert.deepEqual(failures, [])
    log(app, '线上首页检查通过')
  }
  finally {
    await browser.close()
  }
}
verify(process.argv[2])
