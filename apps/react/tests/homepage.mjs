import assert from 'node:assert/strict'
import { test } from 'node:test'
import { testHomepage } from '../../../tooling/testing/homepage.mjs'
import { pixelName } from '../src/effects/pixel-name.ts'

test('缺字时完整回退到文本姓名', () => {
  assert.equal(pixelName('Hubery 杨'), null)
})

async function navigation(page, url) {
  await page.goto(url)
  await page.locator('h1').waitFor({ timeout: 2500 })
  await page.locator('.avatar').evaluate(img => img.decode())
  assert.equal(await page.locator('nav a,.social-buttons-container a').count(), 6)
  assert.equal(await page.locator('.social-buttons-container a[target="_blank"][rel~="noopener"][aria-label]').count(), 4)
  assert.equal(await page.locator('[aria-current="page"]').textContent(), 'React')
  assert.equal(await page.locator('.portrait .photo, h1 svg, .bio .record').count(), 7)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: () => new Promise(resolve => window.confirmCopy = resolve),
      },
    })
  })
  await page.locator('.contact button').first().click()
  await page.locator('.portrait').click()
  await page.getByRole('status').getByText('Hubery Yang  ·  React').waitFor({ timeout: 1500 })
  await page.evaluate(() => window.confirmCopy())
  await page.locator('.info_card').hover()
  assert.match(await page.getByRole('status').textContent(), /React/)
  assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
}

async function observeRain(page) {
  await page.addInitScript(() => {
    const prototype = CanvasRenderingContext2D.prototype
    const fill = prototype.drawImage
    let count = 0
    window.draws = []
    window.scales = []
    window.composites = 0
    prototype.drawImage = function (image, ...args) {
      if (this.canvas.isConnected && image instanceof HTMLCanvasElement) {
        count++
        window.composites++
        if (window.rain !== image) {
          window.rain = image
          window.scales.push(image.getContext('2d').getTransform().a)
        }
      }
      return fill.call(this, image, ...args)
    }
    function sample() {
      if (count)
        window.draws.push(count)
      count = 0
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
}

async function background(page, url) {
  await observeRain(page)
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: {
      async writeText() {},
    },
  }))
  await page.goto(url)
  const canvas = page.locator('canvas')
  const node = await canvas.elementHandle({ timeout: 3000 })
  // 轨道和光晕始终在动，主画布有变化不能证明雨层仍在更新。
  async function checkPlayback(stage) {
    const before = await page.evaluate(() => ({
      swaps: window.scales.length,
      pixels: window.rain?.toDataURL(),
    }))
    await page.waitForFunction(n => window.scales.length >= n + 2, before.swaps, { timeout: 3000 })
    const rain = await page.evaluate(() => window.rain.toDataURL())
    assert.notEqual(rain, before.pixels, `${stage}雨层应持续更新`)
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
  const input = page.locator('.command input')
  await input.fill('rain')
  await input.press('Enter')
  await checkPlayback('加速后')
  await page.locator('.min').click()
  await checkPlayback('最小化后')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const paused = await page.evaluate(() => window.composites)
  await page.evaluate(() => new Promise((resolve) => {
    let frames = 0
    function tick() {
      if (++frames < 20)
        requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  }))
  assert.equal(await page.evaluate(() => window.composites), paused)
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await checkPlayback('恢复后')
  assert(await node.evaluate(el => el === document.querySelector('canvas') && el.isConnected))
  const [initial, ...updates] = await page.evaluate(() => window.draws)
  assert(initial === 1 && updates.length > 0 && updates.every(n => n === 1), '背景每帧只合成一次字符图层')
  assert.deepEqual(await canvas.boundingBox(), { x: 0, y: 0, width: 667, height: 375 })
}

testHomepage('react', async (run) => {
  await run('开场尚未显现的站点不能误触', async (page, url) => {
    await page.goto(url)
    const last = page.locator('.sites a').last()
    const hit = await last.evaluate((link) => {
      for (const a of document.getAnimations()) {
        a.pause()
        a.currentTime = 850
      }
      const r = link.getBoundingClientRect()
      return getComputedStyle(link).opacity === '0' && !link.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    })
    assert(hit)
  })
  await run('画布首帧前移动指针后坐标仍有效', async (page, url) => {
    await page.addInitScript(() => {
      const add = window.addEventListener
      window.addEventListener = function (...args) {
        add.apply(this, args)
        if (args[0] === 'pointermove' && document.querySelector('.ether'))
          queueMicrotask(() => window.dispatchEvent(new PointerEvent('pointermove', { clientX: 87, clientY: 120 })))
      }
      const translate = CanvasRenderingContext2D.prototype.translate
      window.invalid = false
      CanvasRenderingContext2D.prototype.translate = function (x, y) {
        window.invalid ||= !Number.isFinite(x + y)
        translate.call(this, x, y)
      }
    })
    await page.goto(url)
    await page.keyboard.press('Escape')
    await page.locator('.min').click()
    await page.mouse.move(100, 200)
    assert(!await page.evaluate(() => window.invalid))
  })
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
    await page.mouse.move(0, 0)
    await page.keyboard.press('Tab')
    await links.last().focus()
    for (const width of [1000, 390, 320]) {
      await page.setViewportSize({ width, height: 680 })
      await links.last().evaluate(async (link) => {
        const row = link.parentElement
        row.getBoundingClientRect()
        await Promise.all(row.getAnimations({ subtree: true }).map(a => a.finished))
        const style = getComputedStyle(row, '::after')
        const x = Number.parseFloat(style.left) + new DOMMatrix(style.transform).m41
        if (Math.abs(x - link.offsetLeft - link.offsetWidth / 2) > 1 || document.documentElement.scrollWidth > innerWidth)
          throw new Error('高光未对齐')
      })
      assert.equal(await page.locator('.jump span:visible').textContent(), 'JS 判等')
    }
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
  await run('跨屏和缩放时同步主画布与两张雨层的像素比', async (page, url) => {
    const session = await page.context().newCDPSession(page)
    await observeRain(page)
    await page.goto(url)
    for (const [width, height, deviceScaleFactor] of [
      [800, 600, 1],
      [800, 600, 2],
      [800, 600, 1],
      // 变焦前后物理宽高相同，仍需更新两张纹理的绘制变换。
      [640, 480, 1.25],
      [800, 600, 1],
    ]) {
      await session.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor,
        mobile: false,
      })
      const scale = Math.min(1.65, deviceScaleFactor)
      await page.waitForFunction(({ width, height, scale }) => {
        const canvas = document.querySelector('canvas.ether')
        return canvas?.clientWidth === width && canvas.width === width * scale && canvas.height === height * scale
      }, { width, height, scale }, { timeout: 2000 })
      const swaps = await page.evaluate(() => window.scales.length)
      await page.waitForFunction(n => window.scales.length >= n + 3, swaps, { timeout: 3000 })
      const actual = await page.evaluate(() => window.scales.slice(-2))
      assert(actual.every(value => Math.abs(value - scale) < 0.001), `雨层缩放应为 ${scale}，实际为 ${actual}`)
    }
  }, {
    viewport: { width: 800, height: 600 },
  })
  await run('原生链接和减少动态效果', navigation, { reducedMotion: 'reduce' })
  await run('前景更新后保留全屏字符背景', background, {
    viewport: { width: 667, height: 375 },
  })
})
