import assert from 'node:assert/strict'
import { testHomepage } from '../../../tooling/testing/homepage.mjs'

async function theme(page, url) {
  await page.addInitScript(() => localStorage.setItem('about-theme', 'dark'))
  await page.goto(url)
  const nav = page.getByRole('navigation', { name: '主页版本' })
  await nav.waitFor()
  assert.deepEqual(await nav.locator('a').allInnerTexts(), ['HTML', 'React'])
  assert.equal((await nav.locator('[aria-current="page"]').textContent()).trim(), 'Vue3')
  assert.equal(await page.locator('#intro').evaluate(el => getComputedStyle(el).color), 'rgb(221, 255, 247)')
  await page.keyboard.press('Tab')
  assert.equal((await page.locator(':focus').textContent()).trim(), 'HTML')
  const indicator = () => nav.evaluate(el => getComputedStyle(el, '::before').transform)
  const left = await indicator()
  await page.keyboard.press('Tab')
  assert.notEqual(await indicator(), left)
}

async function noStorage(page, url) {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('不可用', 'SecurityError') },
    })
  })
  await page.goto(url)
  await page.locator('.title').waitFor()
  assert.equal(await page.locator('#intro').evaluate(el => getComputedStyle(el).color), 'rgb(25, 90, 70)')
  assert.equal(await page.locator('.bottom a').count(), 11)
  const toggle = page.getByRole('switch')
  await toggle.click({ timeout: 3000 })
  assert.equal(await toggle.isChecked(), true)
}

const toy = (page, name) => page.locator(`[data-toy="${name}"]`)

async function playground(page, url) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url)
  const toggle = page.getByRole('switch', { name: '深色主题' })
  await toggle.waitFor({ timeout: 3000 })
  const buttons = page.locator('button[data-toy]')
  assert.equal(await buttons.count(), 15)
  assert(await buttons.evaluateAll(els => els.every(el => el.ariaLabel && el.type === 'button')))
  await page.locator('.site-links a').last().focus()
  await page.keyboard.press('Tab')
  assert.equal(await page.locator(':focus').getAttribute('data-toy'), 'clock')
  await page.keyboard.press('Enter')
  assert.equal(await toggle.isChecked(), true)
  await page.reload()
  await toggle.waitFor()
  assert.equal(await toggle.isChecked(), true)
  await toggle.click()
  assert.equal(await toy(page, 'clock').getAttribute('aria-pressed'), 'false')

  const audio = ['vinyl', 'play', 'eq']
  let playing = true
  for (const name of audio) {
    await toy(page, name).click()
    playing = !playing
    for (const part of audio)
      assert.equal(await toy(page, part).getAttribute('aria-pressed'), String(playing))
  }
  for (const speed of ['轻快', '舒缓', '标准']) {
    await toy(page, 'dial').click()
    assert((await toy(page, 'dial').getAttribute('aria-label')).endsWith(speed))
  }
  for (const name of [
    'cmd',
    'heart',
    'hello',
    'bulb',
    'cloud',
    'pad',
    'plane',
  ]) {
    const el = toy(page, name)
    await el.focus()
    const before = await el.screenshot()
    await el.press('Enter')
    assert(!before.equals(await el.screenshot()), name)
  }
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0)
  assert.deepEqual(errors, [])
}

async function effects(page, url) {
  page.setDefaultTimeout(4000)
  // 让第一条指针事件落在偏好已恢复、页面尚未收到 change 通知的窗口内。
  await page.addInitScript(() => {
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (event) => {
      if (!event.matches)
        window.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, clientY: 580, pointerType: 'mouse' }))
    })
  })
  await page.goto(url)
  const camera = toy(page, 'camera')
  await camera.waitFor()
  const paper = camera.locator('.ticket')
  for (const logo of [
    'Vue',
    'Vite',
    'Nuxt',
    'Vitest',
    'Element Plus',
    'Vue',
  ]) {
    await camera.click()
    await camera.click()
    assert.equal(await paper.getAttribute('data-logo'), logo)
    assert.equal(await paper.evaluate(el => getComputedStyle(el).opacity), '1')
    await paper.evaluate(el => el.getAnimations().forEach(a => a.finish()))
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForFunction(() => document.querySelector('.turn').getAnimations().length > 0)
  assert.equal(await page.locator('.info_card').evaluate(el => getComputedStyle(el).opacity), '1', '恢复动效不应重播卡片入场')
  const pupil = page.locator('.pupil').first()
  const gaze = sign => page.waitForFunction(direction => new DOMMatrix(getComputedStyle(document.querySelector('.pupil')).transform).e * direction > 1, sign)
  await gaze(-1)
  for (const sign of [1, -1]) {
    await page.mouse.move(sign < 0
      ? 100
      : 1420, 580)
    await gaze(sign)
  }
  await toy(page, 'pebble').click()
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-toy="pebble"] .body')).opacity === '0')
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-toy="pebble"] .body')).opacity === '1' && !document.querySelector('.spray'))
  await camera.click()
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.ticket')).opacity) > 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'))
  assert.equal(await paper.evaluate(el => getComputedStyle(el).opacity), '0')
  assert.equal(await pupil.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).e), 0)
}

async function interruptions(page, url) {
  await page.goto(url)
  await toy(page, 'plane').waitFor()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForFunction(() => document.querySelector('.turn').getAnimations().length > 0)
  const drift = await toy(page, 'plane').evaluate((el) => {
    const art = el.querySelector('svg')
    const angle = () => {
      const matrix = art.getScreenCTM()
      return Math.atan2(matrix.b, matrix.a) * 180 / Math.PI
    }
    const base = angle()
    el.click()
    const flight = el.getAnimations({ subtree: true }).find(a => a.constructor === Animation)
    flight.pause()
    const end = flight.effect.getTiming().duration
    let previous = base
    let largest = 0
    // 倒放最后 600ms，连同落地瞬间一起检查，角度跨过 ±180° 时取短弧。
    for (let ms = 1; ms < 600; ms += 16) {
      flight.currentTime = end - ms
      const current = angle()
      largest = Math.max(largest, Math.abs((current - previous + 540) % 360 - 180))
      previous = current
    }
    flight.finish()
    return largest
  })
  assert(drift < 25, '返航和落地时机头不应突然翻转')
  // 无头模式保持前台，在页面内模拟可见性变化，再核对实际动画状态。
  const hide = hidden => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  const record = () => page.locator('.turn').evaluate(el => el.getAnimations()[0].playState)
  await hide(true)
  assert.equal(await record(), 'paused')
  await hide(false)
  assert.equal(await record(), 'running')
  await toy(page, 'play').click()
  assert.equal(await record(), 'paused')
  await toy(page, 'eq').click()
  assert.equal(await record(), 'running')
  const active = await toy(page, 'heart').evaluate((el) => {
    el.click()
    const first = el.querySelector('.spray').getAnimations({ subtree: true })
    el.click()
    return first.filter(a => a.playState === 'running').length
  })
  assert.equal(active, 0, '重复点击应释放上一批粒子动画')
}

async function placement(page, url) {
  await page.goto(url)
  await toy(page, 'clock').waitFor()
  for (const [width, height, zoom = 1] of [
    [320, 568],
    [390, 844],
    [667, 375],
    [1000, 720],
    [1440, 900],
    [1440, 940],
    [1440, 940, 2],
    [1920, 1080, 2],
    [2056, 1320],
  ]) {
    await page.setViewportSize({ width, height })
    const overlaps = await page.evaluate(async (zoom) => {
      document.documentElement.style.fontSize = `${zoom * 100}%`
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const elements = Array.from(document.querySelectorAll('nav, .info_card, [data-toy]'))
      const boxes = elements.map(el => el.getBoundingClientRect())
      return elements.flatMap((el, i) => {
        const a = boxes[i]
        const name = el.dataset.toy || el.tagName
        if (a.width < 44 || a.height < 44 || a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > document.documentElement.scrollHeight)
          return [name]
        return boxes.slice(0, i).flatMap((b, j) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
          ? [`${name} / ${elements[j].dataset.toy || elements[j].tagName}`]
          : [])
      })
    }, zoom)
    assert.deepEqual(overlaps, [], `${width}×${height} @${zoom}`)
  }
}

async function failure(page, url) {
  let blocked = false
  await page.route('**/assets/scene-*.js', async (route) => {
    blocked = true
    await route.abort()
  })
  await page.goto(url)
  await page.locator('.title').waitFor()
  await page.waitForFunction(() => document.querySelector('.playground button') || document.querySelector('.theme-fallback'), null, { timeout: 3000 })
  assert(blocked)
  assert.equal(await page.locator('nav a, .bottom a').count(), 13)
  await page.getByRole('switch').click()
  assert.equal(await page.locator('#intro').evaluate(el => getComputedStyle(el).color), 'rgb(221, 255, 247)')
}

testHomepage('vue3', async (run) => {
  await run('非根路径保留查询和锚点并打开首页', async (page, url) => {
    for (const path of ['index.html', 'old/page']) {
      await page.goto(`${url + path}?from=old#intro`)
      await page.waitForURL(`${url}?from=old#intro`, { timeout: 2500 })
      assert.equal(await page.locator('.bottom a').count(), 11)
    }
  })
  const reduced = { reducedMotion: 'reduce' }
  await run('互动控件、联动、记忆与减少动态效果', playground, reduced)
  await run('相纸循环、动态偏好、云朵追视及泡泡恢复', effects, {
    ...reduced,
    viewport: { width: 1440, height: 940 },
  })
  await run('纸飞机归位、前后台暂停和连按粒子清理', interruptions, {
    ...reduced,
    viewport: { width: 900, height: 580 },
  })
  await run('互动区不遮挡导航、卡片和相邻按钮', placement, reduced)
  await run('装饰加载失败后卡片和主题仍可用', failure, reduced)
  await run('恢复暗色及键盘切换版本', theme, { reducedMotion: 'reduce' })
  await run('存储不可用时仍显示亮色卡片', noStorage, reduced)
})
