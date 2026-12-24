import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { siteLinks, socialLinks, userInfo, versions } from '../../packages/profile/src/index.ts'
import { avatarTraffic } from '../../tooling/testing/budget.mjs'

function testSites(name, options, check) {
  test(name, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true })
    t.after(() => browser.close())
    for (const app of Object.keys(versions)) {
      await t.test(app, async (ctx) => {
        const server = await preview({
          root: resolve('apps', app),
          configFile: false,
          preview: { host: '127.0.0.1', port: 0 },
        })
        ctx.after(() => server.close())
        const page = await browser.newPage(options)
        ctx.after(() => page.close())
        await check(page, server.resolvedUrls.local[0], app, browser)
      })
    }
  })
}

testSites('三端资料、原生入口、资源和快速折返保持一致', {
  viewport: { width: 1000, height: 720 },
}, async (page, url, app, browser) => {
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', (res) => {
    if (res.status() >= 400)
      errors.push(res.status())
  })
  await page.goto(url)
  assert.equal(await page.title(), userInfo.name)
  assert((await page.locator('meta[name="description"]').getAttribute('content')).includes(userInfo.name))
  await page.locator('.avatar').evaluate(img => img.decode())
  assert.equal(await page.locator('h1').textContent(), userInfo.name)
  const urls = selector => page.locator(selector).evaluateAll(nodes => nodes.map(node => node.href).sort())
  assert.deepEqual(await urls('nav a'), Object.values(versions).filter(href => href !== versions[app]).sort())
  assert.deepEqual(await urls('.social-buttons-container a'), socialLinks.map(link => link.url).sort())
  const sites = page.locator('.site-links a[target="_blank"][rel~="noopener"][rel~="noreferrer"]')
  assert.deepEqual(await sites.evaluateAll(links => links.map(a => [a.ariaLabel, a.href])), siteLinks.map(({ title, url }) => [title, url]))
  assert.equal(await sites.locator('svg[aria-hidden="true"]').count(), 7)
  assert.equal((await page.locator('.avatar').evaluate(avatarTraffic)).requests, 1)
  if (app === 'html') {
    const first = page.locator('.social-buttons-container a').first()
    await first.hover()
    await settle(first)
    assert.notEqual(await first.evaluate(el => getComputedStyle(el).transform), 'none')
    await page.mouse.move(980, 10)
    await settle(first)
    assert.equal(await first.evaluate(el => getComputedStyle(el).transform), 'none')
  }
  else if (app === 'react') {
    await page.keyboard.press('Escape')
    await page.locator('.site-links a').first().hover()
    await page.locator('.site-links .is-open span').waitFor()
    await page.mouse.move(0, 0)
    // 激活标记先解除，气泡仍有淡出过程。
    await page.locator('.site-links a').first().locator('span').waitFor({ state: 'hidden' })
  }
  else {
    const card = page.locator('.info_card')
    const layers = page.locator('.circle')
    const transforms = () => layers.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).transform))
    const before = await transforms()
    await card.hover()
    await checkButtonLift(page, true)
    assert.notDeepEqual(await transforms(), before)
    await checkButtonMotion(page)
    await page.mouse.move(980, 10)
    await checkButtonLift(page, false)
    await settle(card)
    await card.hover()
    await waitForMotion(page, '.logo .circle')
    await page.mouse.move(980, 10)
    await waitForMotion(page, '.site-links a')
    await card.hover()
    await page.mouse.move(980, 10)
    await settle(card)
    assert.deepEqual(await transforms(), before)
    assert(await page.locator('.bottom a').evaluateAll(links => links.every(link => getComputedStyle(link).transform === 'none')))
  }
  await checkSiteLinks(page, app)
  await checkTouchLinks(browser, page.url())
  for (const mode of ['no-preference', 'reduce'])
    await checkShortViewport(page, mode)
  assert.deepEqual(errors, [])
})

async function settle(locator) {
  await locator.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))
}

async function waitForMotion(page, selector) {
  await page.waitForFunction(selector => Array.from(document.querySelectorAll(selector)).some(el =>
    el.getAnimations().some((animation) => {
      const { progress } = animation.effect.getComputedTiming()
      return animation.transitionProperty === 'transform' && progress > 0 && progress < 1
    })), selector)
}

async function checkButtonLift(page, entering) {
  const { delays, positions } = await page.locator('.bottom a').evaluateAll(async (links) => {
    const lifts = links.map(link => link.getAnimations().find(a => a.transitionProperty === 'transform'))
    const delays = lifts.map(a => Math.round(a?.effect.getTiming().delay))
    await Promise.all(lifts.map(a => a?.finished))
    return {
      delays,
      positions: links.map(link => new DOMMatrix(getComputedStyle(link).transform).m42),
    }
  })
  // 上排中间两颗同步，下排由正中一颗起步。退场从外侧开始。
  const outward = [4, 7].flatMap(count =>
    Array.from({ length: count }, (_, i) => Math.abs(i - (count - 1) / 2) * 136))
  assert.deepEqual(delays, entering
    ? outward
    : outward.map(delay => 408 - delay))
  assert(positions.every(position => position === (entering
    ? -10
    : 0)))
  if (entering) {
    assert(await page.locator('.bottom i').evaluateAll(icons => icons.every((icon) => {
      const b = icon.getBoundingClientRect()
      return icon.parentElement.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
    })), '抬起后每个图标中心仍应命中对应链接')
  }
}

async function checkButtonMotion(page) {
  for (const selector of ['.social-buttons-container', '.site-links']) {
    const row = page.locator(selector)
    const links = row.locator('a')
    const second = links.nth(1)
    await second.hover()
    await second.locator('span').waitFor({ state: 'visible', timeout: 1500 })
    await settle(row)
    const tip = await second.locator('span').boundingBox()
    const button = await second.boundingBox()
    assert(Math.abs(tip.x + tip.width / 2 - button.x - button.width / 2) < 8, '气泡应对准按钮中心')
    assert(selector === '.site-links'
      ? tip.y > button.y
      : tip.y < button.y)

    // 首次进入直接落位，跨项才沿同一排滑动。
    const position = () => row.evaluate((el) => {
      const style = getComputedStyle(el, '::before')
      return new DOMMatrix(style.transform).m41
    })
    const pitch = await second.evaluate(el => el.offsetWidth)
    const start = await position()
    assert(Math.abs(start - pitch * 1.5) < 1)
    const end = pitch * (await links.count() - 0.5)
    await checkSweep(page, row, start, end)
    assert.equal(await position(), end)
    await second.hover()
    await settle(row)
    assert.equal(await position(), start)
    await checkInterruption(row)
    await second.hover()
    await page.keyboard.press('Escape')
    await row.locator('span:visible').first().waitFor({ state: 'hidden' })
  }
}

async function checkSweep(page, row, start, end) {
  const last = row.locator('a').last()
  const box = await last.boundingBox()
  // 在进入末项时立即采样，测试进程即使晚于动效结束才读取也能看到中间帧。
  await last.evaluate((link) => {
    link.frames = []
    link.addEventListener('pointerenter', () => {
      const tip = link.querySelector('span')
      function sample() {
        const base = getComputedStyle(link.parentElement, '::before')
        const { translate, opacity } = getComputedStyle(tip)
        link.frames.push({
          base: new DOMMatrix(base.transform).m41,
          baseOpacity: base.opacity,
          offset: Number.parseFloat(translate) || 0,
          opacity,
        })
        if (tip.getAnimations().length)
          requestAnimationFrame(sample)
      }
      sample()
    }, { once: true })
  })
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 9 })
  await settle(row)
  const frames = await last.evaluate(link => link.frames)
  assert(frames.some(f => f.base > start && f.base < end), '下缘应经过中间位置')
  assert(frames.every(f => f.baseOpacity === '1'), '快速横扫时下缘应保持可见')
  assert(frames.some(f => f.offset > frames[0].offset && f.offset < 0), '气泡应经过中间位置')
  assert(frames.every(f => f.opacity === '1'), '快速横扫时气泡底板应保持可见')
}

async function checkInterruption(row) {
  // 在气泡横移途中，同一帧内检查离开和重入是否跳位。
  const exit = await row.evaluate(async (el) => {
    el.lastElementChild.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    const tip = el.querySelector('.is-open span')
    const center = () => {
      const box = tip.getBoundingClientRect()
      return box.x + box.width / 2
    }
    const from = center()
    while (tip.getAnimations().length && center() === from)
      await new Promise(requestAnimationFrame)
    const before = center()
    const moving = before > from && Number.parseFloat(getComputedStyle(tip).translate) < 0
    const hidden = [
      ...el.querySelectorAll('a:not(.is-open) span'),
    ].flatMap(node => node.getAnimations())
    el.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
    const after = center()
    el.firstElementChild.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))
    return {
      moving,
      distance: Math.max(Math.abs(after - before), Math.abs(center() - after)),
      hidden: hidden.length,
    }
  })
  assert(exit.moving, '离开时气泡应仍在横移')
  assert(exit.distance < 2, '中途离开不应让气泡跳到终点')
  assert.equal(exit.hidden, 0, '隐藏气泡不应参与横移动画')
}

async function checkShortViewport(page, reducedMotion) {
  await page.mouse.move(0, 0)
  await page.emulateMedia({ reducedMotion })
  await page.setViewportSize({ width: 320, height: 568 })
  const last = page.locator('.site-links a').last()
  await last.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 1))
  const box = await last.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  const label = last.locator('span')
  await label.waitFor({ state: 'visible' })
  await settle(last)
  const tip = await label.boundingBox()
  assert(tip && tip.y >= 0 && tip.y + tip.height <= 568, `${reducedMotion} 下气泡应完整显示`)
}

async function checkSiteLinks(page, app) {
  const links = page.locator('.site-links a')
  const tip = page.locator('.site-links span:visible')
  assert.equal(await tip.count(), 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const forest = links.nth(1)
  await forest.hover()
  await tip.waitFor()
  assert.equal(await forest.evaluate(link => getComputedStyle(link).transform), 'none')
  assert.equal(await tip.textContent(), '前端森林')
  const icon = await forest.boundingBox()
  const label = await tip.boundingBox()
  await page.mouse.move(icon.x + icon.width / 2, icon.y + icon.height + 3)
  assert.equal(await tip.count(), 1, '指针经过图标与气泡的间隙时应保持可见')
  if (app === 'react') {
    const social = page.locator('.social-buttons-container a').nth(1)
    const rect = await social.boundingBox()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
    assert(await social.locator('span').isVisible(), '上排中心不应被下排提示遮挡')
    await forest.hover()
  }
  else {
    await page.mouse.move(label.x + label.width / 2, label.y + label.height / 2)
    assert.equal(await tip.count(), 1)
  }
  await page.keyboard.press('Escape')
  await tip.waitFor({ state: 'hidden' })
  await page.mouse.move(10, 10)
  await page.locator('.social-buttons-container a').last().focus()
  await page.keyboard.press('Tab')
  await tip.waitFor()
  assert.equal(await tip.textContent(), '博客')
  await page.keyboard.press('Shift+Tab')
  await tip.waitFor({ state: 'hidden' })
}

async function checkTouchLinks(browser, url) {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 568 },
  })
  try {
    const intercepted = []
    // Playwright 会给 https://** 补上尾斜杠，漏掉带路径的 GitHub 个人页。
    await context.route(/^https:\/\//, (route) => {
      if (route.request().isNavigationRequest())
        intercepted.push(route.request().url())
      return route.fulfill({ body: 'ok' })
    })
    const mobile = await context.newPage()
    mobile.setDefaultTimeout(3000)
    await mobile.goto(url)
    const sites = mobile.locator('.site-links a')
    await sites.last().waitFor()
    await mobile.evaluate(() => document.fonts.ready)
    const boxes = await sites.evaluateAll((nodes) => {
      // 不同字体会改变换行。仅滚动到按钮露出，不为下方气泡预留空间。
      const bottom = nodes.at(-1).getBoundingClientRect().bottom
      if (bottom > innerHeight)
        window.scrollBy(0, Math.ceil(bottom - innerHeight))
      return nodes.map(node => node.getBoundingClientRect())
    })
    assert.equal(boxes.length, 7)
    assert(boxes.every((box, i) => box.top === boxes[0].top && (!i || box.left >= boxes[i - 1].right)))
    const bubble = mobile.locator('.site-links span:visible')
    // 直接点屏幕坐标，避免 Playwright 自动滚动掩盖气泡被底边截断。
    const last = boxes.at(-1)
    const x = last.x + last.width / 2
    const y = last.y + last.height / 2
    assert(await sites.last().evaluate((link, [x, y]) => link.contains(document.elementFromPoint(x, y)), [x, y]), `末项未命中 (${x}, ${y})`)
    await mobile.touchscreen.tap(x, y)
    assert.equal(await bubble.textContent(), 'JS 判等')
    assert(await bubble.evaluate((node) => {
      const box = node.getBoundingClientRect()
      return box.left >= 0 && box.right <= innerWidth - 6 && box.bottom <= innerHeight
    }), '首次轻触气泡不应被裁切')
    await sites.first().tap()
    assert.equal(await bubble.textContent(), '博客')
    await mobile.locator('h1').tap()
    assert.equal(await bubble.count(), 0)
    await sites.last().tap()
    assert.equal(await bubble.textContent(), 'JS 判等')
    assert.equal(context.pages().length, 1)
    assert.deepEqual(intercepted, [], '首次轻触只应显示站点提示')
    const [opened] = await Promise.all([
      mobile.waitForEvent('popup'),
      bubble.tap(),
    ])
    await opened.waitForURL(siteLinks.at(-1).url)
    assert.deepEqual(intercepted, [siteLinks.at(-1).url], '应只拦截一次站点跳转')
    await opened.close()
    // 隔离连续弹窗，避免前一个站点弹窗影响社交链接的单次轻触检查。
    const socialPage = await context.newPage()
    socialPage.setDefaultTimeout(3000)
    await socialPage.goto(url)
    const [social] = await Promise.all([
      socialPage.waitForEvent('popup'),
      socialPage.locator('.social-buttons-container a').first().tap(),
    ])
    await social.waitForURL(socialLinks[0].url)
    assert.deepEqual(intercepted, [siteLinks.at(-1).url, socialLinks[0].url], '应只新增一次社交跳转')
  }
  finally {
    await context.close()
  }
}

const tabPositions = new Map()
testSites('三站导航文字对齐，卡片以首屏为中心，矮屏从 70px 开始', { reducedMotion: 'reduce' }, async (page, url, app) => {
  await page.goto(url)
  await page.locator('.info_card').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const current = page.locator('nav [aria-current="page"]')
  assert.equal((await current.textContent()).trim(), { html: 'HTML', react: 'React', vue3: 'Vue3' }[app])
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [667, 375],
    [768, 1024],
    [1280, 720],
    [1440, 940],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const w = Math.min(450, width - 32)
    const y = Math.max(70, (height - 526) / 2)
    const box = await page.locator('.info_card').boundingBox()
    assert.deepEqual(box, {
      width: w,
      height: 526,
      x: (width - w) / 2,
      y,
    }, `${width}×${height}`)
    const nav = await page.locator('nav').boundingBox()
    assert(nav.y + nav.height <= y)
    const tabs = await page.locator('nav > *').evaluateAll(items => items.map((item) => {
      // 同一行内零尺寸元素的底边就是字体基线，图标不能参与测量。
      const text = item.lastChild
      const word = document.createElement('div')
      const marker = document.createElement('i')
      marker.style.display = 'inline-block'
      item.append(word)
      word.append(text, marker)
      const box = word.getBoundingClientRect()
      const baseline = marker.getBoundingClientRect().top
      word.replaceWith(text)
      return {
        name: text.textContent.trim(),
        x: box.left + box.width / 2,
        baseline,
      }
    }))
    assert.deepEqual(tabs.map(t => t.name), ['HTML', 'Vue3', 'React'])
    assert.equal(nav.x, width <= 750
      ? 12
      : 20)
    assert.equal(nav.y, width <= 750
      ? 10
      : 16)
    const samples = [
      ...(tabPositions.get(width) ?? []),
      tabs,
    ]
    for (const [i, tab] of tabs.entries()) {
      for (const axis of ['x', 'baseline']) {
        const values = samples.map(row => row[i][axis])
        assert(Math.max(...values) - Math.min(...values) <= 1, `${width} ${tab.name} ${axis} 偏移 ${values}`)
      }
    }
    tabPositions.set(width, samples)
  }
  if (app === 'react') {
    // 模拟较宽的系统字体，确保导航换行时仍能放进预留的 70px。
    await page.setViewportSize({ width: 320, height: 568 })
    await page.addStyleTag({ content: '.versions { letter-spacing: 2px; max-width: 200px }' })
    const nav = await page.locator('nav').boundingBox()
    const card = await page.locator('.info_card').boundingBox()
    const active = await current.boundingBox()
    const last = await page.locator('nav a').last().boundingBox()
    assert(active.y >= last.y + last.height, '应覆盖导航折行')
    assert.equal(card.y, 70, '导航折行不应下推卡片')
    assert(nav.y + nav.height <= card.y)
    assert(await page.locator('nav > *').evaluateAll(els => els.every(el => el.getBoundingClientRect().bottom <= 70)))
  }
})

testSites('各站独立安装资源与横竖屏启动图', {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
}, async (page, url, app) => {
  const requested = []
  page.on('request', req => requested.push(req.url()))
  await page.goto(url)
  const manifest = page.locator('link[rel="manifest"]')
  assert.equal(await manifest.count(), 1, '需要独立 Manifest')
  const href = new URL(await manifest.getAttribute('href'), url)
  const result = await page.request.get(href.href)
  assert.equal(result.status(), 200)
  const data = await result.json()
  const name = { html: 'Hubery HTML', react: 'Hubery React', vue3: 'Hubery Vue' }[app]
  assert.equal(data.name, name)
  assert.equal(data.short_name, name)
  assert.equal(data.display, 'standalone')
  assert.deepEqual([data.id, data.scope, data.start_url], ['/', '/', '/'])
  const theme = await page.locator('meta[name="theme-color"]').getAttribute('content')
  assert.equal(theme, { html: '#FFAA6D', react: '#69C9FF', vue3: '#57D5AD' }[app])
  assert.equal(data.theme_color, theme)
  assert.equal(data.background_color, theme)
  assert.equal(await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content'), name)
  const files = new Set()
  async function checkFile(path, file) {
    const target = new URL(path, href)
    assert.equal(target.origin, href.origin)
    assert(target.pathname.startsWith(`/assets/pwa-${app}-`))
    const response = await page.request.get(target.href)
    assert.equal(response.status(), 200)
    assert.deepEqual(await response.body(), readFileSync(`packages/assets/brand/${app}/${file}`))
    files.add(file)
  }
  await checkFile(await page.locator('link[rel="icon"]').getAttribute('href'), 'favicon.svg')
  await checkFile(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'), 'apple-touch-icon.png')
  assert.equal(data.icons.length, 4)
  for (const icon of data.icons) {
    assert(['any', 'maskable'].includes(icon.purpose))
    assert(['192x192', '512x512'].includes(icon.sizes))
    const prefix = icon.purpose === 'any'
      ? 'icon'
      : 'maskable'
    await checkFile(icon.src, `${prefix}-${icon.sizes.split('x')[0]}.png`)
  }
  assert.equal(files.size, 6)
  const images = await page.locator('link[rel="apple-touch-startup-image"]').evaluateAll(links => links.map(link => ({
    href: link.href,
    media: link.media,
    matches: matchMedia(link.media).matches,
  })))
  assert.equal(new Set(images.map(image => image.href)).size, 40)
  assert.equal(new Set(images.map(image => image.media)).size, 40)
  assert.equal(images.filter(image => image.matches).length, 1)
  assert.equal(images.length, 40)
  for (const image of images) {
    assert(image.href.startsWith(new URL('.', href).href))
    const [width, height, scale] = image.media.match(/\d+/g).map(Number)
    const size = [width * scale, height * scale]
    if (image.media.includes('landscape'))
      size.reverse()
    const response = await page.request.get(image.href)
    assert.equal(response.status(), 200)
    const bytes = await response.body()
    assert.deepEqual([
      bytes.readUInt32BE(16),
      bytes.readUInt32BE(20),
    ], size)
    assert(bytes.length <= 100 * 1024)
  }
  // Chrome 可能为安装检测读取图标，页面本身不应预载安装文件或下载系统启动图。
  assert.equal(await page.locator('link[rel~="preload"][href*="/pwa-"]').count(), 0)
  assert.deepEqual(requested.filter(path => path.includes('/pwa-') && path.includes('/startup-')), [])
  const browserFiles = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(item => item.name.includes('/pwa-') && item.name.endsWith('.png'))
    .map(item => item.name))
  assert.deepEqual(browserFiles, [])
})
