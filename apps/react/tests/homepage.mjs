import assert from 'node:assert/strict'
import { testHomepage } from '../../../tooling/testing/homepage.mjs'

async function navigation(page, url) {
  await page.goto(url)
  await page.locator('h1').waitFor({ timeout: 2500 })
  await page.locator('.avatar').evaluate(img => img.decode())
  assert.equal(await page.locator('nav a,.social-buttons-container a').count(), 6)
  assert.equal(await page.locator('.social-buttons-container a[target="_blank"][rel~="noopener"][aria-label]').count(), 4)
  assert.equal(await page.locator('[aria-current="page"]').textContent(), 'React')
  await page.locator('.info_card').hover()
  assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
}

async function background(page, url) {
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
  async function checkPlayback(stage) {
    const before = await node.evaluate(el => ({
      pixels: el.toDataURL(),
      frames: window.draws.length,
    }))
    await page.waitForFunction(frames => window.draws.length >= frames + 2, before.frames, { timeout: 1500 })
    assert(await node.evaluate((el, pixels) => el.isConnected && el.toDataURL() !== pixels, before.pixels), `${stage}背景应持续更新`)
  }
  assert.equal(await page.locator('.base_bg canvas ~ div').count(), 2)
  await checkPlayback('初始')
  await page.locator('.contact button').first().press('Enter')
  const notice = page.getByText('拷贝成功')
  await notice.waitFor({ timeout: 3500 })
  await checkPlayback('提示期间')
  assert(await notice.isVisible())
  await page.locator('.footer').scrollIntoViewIfNeeded()
  await checkPlayback('滚动后')
  assert(await node.evaluate(el => el === document.querySelector('canvas') && el.isConnected))
  const [initial, ...updates] = await page.evaluate(() => window.draws)
  assert(updates.length > 0 && updates.every(n => n <= initial), '背景每帧最多绘制一次完整网格')
  assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, width: 667, height: 375 })
}

testHomepage('react', async (run) => {
  await run('原生链接和减少动态效果', navigation, { reducedMotion: 'reduce' })
  await run('前景更新后保留全屏字符背景', background, {
    viewport: { width: 667, height: 375 },
  })
})
