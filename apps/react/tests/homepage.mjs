import assert from 'node:assert/strict'
import { testHomepage } from '../../../tooling/testing/homepage.mjs'

async function navigation(page, url) {
  await page.goto(url)
  await page.locator('h1').waitFor({ timeout: 2500 })
  await page.locator('.avatar').evaluate(img => img.decode())
  assert.equal(await page.locator('nav a,.social-buttons-container a').count(), 6)
  assert.equal(await page.locator('.social-buttons-container a[target="_blank"][rel~="noopener"][aria-label]').count(), 4)
  assert.equal(await page.locator('[aria-current="page"]').textContent(), 'React')
  assert.equal(await page.locator('.portrait .photo, h1 svg, .bio .record').count(), 7)
  await page.locator('.portrait').click()
  await page.getByRole('status').getByText('Hubery Yang  ·  React').waitFor({ timeout: 1500 })
  await page.locator('.info_card').hover()
  assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
}

async function background(page, url) {
  await page.addInitScript(() => {
    const prototype = CanvasRenderingContext2D.prototype
    const fill = prototype.drawImage
    let count = 0
    window.draws = []
    prototype.drawImage = function (...args) {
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
    await page.waitForFunction(({ canvas, before }) => window.draws.length >= before.frames + 2
      && canvas.isConnected && canvas.toDataURL() !== before.pixels, { canvas: node, before }, { timeout: 1500 })
    assert(await node.evaluate((el, pixels) => el.isConnected && el.toDataURL() !== pixels, before.pixels), `${stage}背景应持续更新`)
  }
  assert.equal(await page.locator('canvas.ether').count(), 1)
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
  assert(initial === 1 && updates.length > 0 && updates.every(n => n === 1), '背景每帧只合成一次字符图层')
  assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, width: 667, height: 375 })
}

testHomepage('react', async (run) => {
  await run('头像独占扫描，数字还原及透视复位', async (page, url) => {
    page.setDefaultTimeout(2600)
    await page.goto(url)
    const face = page.locator('.portrait')
    const name = page.locator('h1')
    await page.keyboard.press('Escape')
    await name.click()
    assert.equal(await page.locator('.reading').count(), 0)
    const original = await name.innerHTML()
    await face.click()
    await page.waitForSelector('.reading h1 path[fill]')
    await face.press('Enter')
    await page.locator('.reading').waitFor({ state: 'detached' })
    assert.equal(await name.innerHTML(), original)
    await face.hover()
    await page.waitForSelector('.tracking')
    await page.mouse.move(2, 2)
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.panel')).transform === 'none')
  })
  await run('跨按钮时只显示当前气泡，光标与图标联动', async (page, url) => {
    await page.goto(url)
    page.setDefaultTimeout(2300)
    await page.keyboard.press('Escape')
    const links = page.locator('.site-links a')
    await links.first().hover()
    await links.first().locator('span').waitFor()
    await links.last().hover()
    await page.waitForFunction(() => document.querySelector('.sites').style.getPropertyValue('--px') && document.querySelectorAll('.jump span').length === 11)
    assert.equal(await page.locator('.jump span:visible').textContent(), 'JS 判等')
    assert(await links.last().evaluate(el => Math.abs(Number.parseFloat(el.parentElement.style.getPropertyValue('--px')) - el.offsetLeft - el.offsetWidth / 2) < 1))
    await page.keyboard.press('Escape')
    await page.locator('.jump span:visible').waitFor({ state: 'hidden' })
  })
  await run('终端命令、输入法、最小化与返回', async (page, url) => {
    page.setDefaultTimeout(2200)
    await page.goto(url)
    const input = page.locator('.command input')
    const run = async (cmd) => {
      await input.fill(cmd)
      await input.press('Enter')
    }
    await input.fill('-h')
    await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
    assert.equal(await input.inputValue(), '-h')
    await run('/help')
    await page.getByText('Toggle rain speed').waitFor()
    assert(await page.locator('.shellEyes').isVisible())
    await input.fill('wh')
    await input.press('Tab')
    assert.equal(await input.inputValue(), 'whoami')
    await input.press('Enter')
    assert.match(await page.locator('.output').textContent(), /Frontend Dev/)
    await run('rain')
    assert.match(await page.locator('.output').textContent(), /Rain speed: fast/)
    await run('<b>xx</b>')
    assert.match(await page.locator('.output').textContent(), /Command not found/)
    await input.press('ArrowUp')
    assert.equal(await input.inputValue(), 'rain')
    await run('clear')
    assert.equal(await page.locator('.output').textContent(), '')
    await run('matrix')
    await page.locator('.restore').waitFor()
    await page.mouse.click(6, 6)
    await page.keyboard.press('Escape')
    assert(await input.evaluate(el => el === document.activeElement))
    await page.locator('.home').click()
    await page.locator('.min').click()
    await page.locator('.restore').click()
    await run('exit')
    assert(await page.locator('h1').isVisible())
    const clock = page.locator('time')
    await page.locator('.time').click()
    assert.match(await clock.getAttribute('datetime'), /^PT/)
  })
  await run('开场、跳过、重播和恢复', async (page, url) => {
    page.setDefaultTimeout(3200)
    await page.addInitScript(() => {
      window.IntersectionObserver = class {
        observe() {}
        disconnect() {}
      }
    })
    await page.goto(url)
    const boot = page.locator('.igniting')
    await boot.waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await boot.count(), 0)
    await page.locator('nav button').click()
    await boot.waitFor()
    await page.mouse.click(20, 110)
    await page.locator('input').fill('reboot')
    await page.keyboard.press('Enter')
    await boot.waitFor()
    await boot.waitFor({ state: 'detached' })
    assert.equal(await page.locator('h1 path[fill]').count(), 0)
    assert(await page.locator('.bio').isVisible())
  })
  await run('无画布时仍可访问名片', async (page, url) => {
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
    await page.goto(url)
    await page.locator('h1').waitFor({ timeout: 2000 })
    assert.equal(await page.locator('.bottom a:visible').count(), 11)
    assert.deepEqual(errors, [])
  })
  await run('原生链接和减少动态效果', navigation, { reducedMotion: 'reduce' })
  await run('前景更新后保留全屏字符背景', background, {
    viewport: { width: 667, height: 375 },
  })
})
