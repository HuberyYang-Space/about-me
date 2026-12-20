import assert from 'node:assert/strict'
import { siteLinks, socialLinks, userInfo, versions } from '../../../packages/profile/src/index.ts'
import { testHomepage } from '../../../tooling/testing/homepage.mjs'

async function navigation(page, url) {
  await page.goto(url)
  await page.getByRole('heading', { name: userInfo.name, level: 1 }).waitFor({ timeout: 2500 })
  assert.equal(await page.locator('.portrait img[fetchpriority="high"]').count(), 1)
  assert(await page.locator('.avatar').isVisible(), '无脚本时应显示头像')
  await page.locator('.avatar').evaluate(img => img.decode())
  async function checkLinks(selector, urls) {
    const links = page.locator(selector)
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.href)), urls)
    for (const link of await links.all()) await link.click({ trial: true, timeout: 2500 })
  }
  await checkLinks('nav a', [versions.react, versions.vue3])
  await checkLinks(
    '.social-buttons-container a',
    socialLinks.map(link => link.url),
  )
  await checkLinks(
    '.site-links a',
    siteLinks.map(link => link.url),
  )
  assert.equal(
    await page.locator('.social-buttons-container a[target="_blank"][rel~="noopener"][aria-label]').count(),
    4,
  )
  const blog = page.getByRole('link', { name: '博客' })
  await blog.hover()
  assert(await blog.getByText('博客').isVisible())
  assert.equal(await page.locator('[aria-current="page"]').textContent(), 'HTML')
  await page.locator('.info_card').hover()
  assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
}

async function palette(page, url) {
  await page.goto(url)
  const active = page.locator('.dye [aria-pressed=true]')
  const night = page.locator('.switcher')
  await night.waitFor({ timeout: 2500 })
  for (const names of [
    ['蓝莓紫', '蜜桃粉', '薄荷绿'],
    ['星夜紫', '莓果红', '深海绿'],
  ]) {
    for (const [i, name] of names.entries()) {
      await page.locator('.dye button').nth(i).click()
      assert.equal(await active.getAttribute('aria-label'), name)
    }
    await page.locator('.portrait').click()
    assert.equal(await active.getAttribute('aria-label'), names[0])
    await night.click()
    assert.equal(await page.locator('article').evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    await page.reload()
    await night.waitFor()
    assert.equal(await night.getAttribute('aria-pressed'), String(names[0] === '蓝莓紫'))
  }
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Denied')
      },
    }),
  )
  await page.reload()
  await night.click()
  assert.equal(await active.getAttribute('aria-label'), '星夜紫')
}
async function recolor(page, url) {
  await page.goto(url)
  const avatar = page.locator('.portrait')
  await avatar.click({ timeout: 2500 })
  const timings = await page.locator('article').evaluate(el =>
    el
      .getAnimations({ subtree: true })
      .filter(a => !('transitionProperty' in a))
      .map(a => a.effect.getTiming())
      .map(t => [t.duration, t.delay]),
  )
  assert(timings.some(([d]) => d === 470) && timings.some(([d]) => d === 760))
  assert.deepEqual(
    timings
      .filter(([d]) => d === 355)
      .map(([, delay]) => delay)
      .sort((a, b) => a - b),
    Array.from({ length: 11 }, (_, i) => i * 27),
  )
  await page.locator('.switcher').press('Enter')
  await page.locator('.switcher').press('Space')
  assert.equal(await page.locator('.switcher').getAttribute('aria-pressed'), 'false')
  await page.waitForFunction(() => document.documentElement.dataset.desk === 'd1')
  assert.equal(await page.locator('h1').count(), 1)
}
async function placement(page, url) {
  await page.goto(url)
  await page.locator('.prop').first().waitFor({ timeout: 2500 })
  assert.equal(await page.locator('button.prop[aria-label]').count(), 10)
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [667, 375],
    [751, 600],
    [768, 1024],
    [1024, 768],
    [1440, 940],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const errors = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const card = document.querySelector('article').getBoundingClientRect()
      return [
        ...document.querySelectorAll('.prop'),
      ]
        .filter((el) => {
          const b = el.getBoundingClientRect()
          const x = b.left + b.width / 2
          const y = b.top + b.height / 2
          return (
            x < 0
            || x > innerWidth
            || y < 0
            || y > document.documentElement.scrollHeight
            || (x >= card.left && x <= card.right && y >= card.top && y <= card.bottom)
            || (y < innerHeight && !el.contains(document.elementFromPoint(x, y)))
          )
        })
        .map(el => el.className)
    })
    assert.deepEqual(errors, [], `${width}×${height}`)
  }
}
async function offline(page, url) {
  const failed = page.waitForEvent('requestfailed', {
    predicate: request => /\/scene-[\w-]+\.js$/.test(request.url()),
    timeout: 4000,
  })
  await page.route('**/scene-*.js', route => route.abort())
  await page.goto(url)
  await failed
  await page.locator('.portrait').click()
  assert.equal(await page.locator('.dye [aria-pressed=true]').getAttribute('aria-label'), '蜜桃粉')
  assert.equal(await page.locator('.prop').count(), 0)
  assert.equal(await page.locator('a').count(), 13)
}
async function toys(page, url) {
  page.setDefaultTimeout(3500)
  await page.goto(url)
  const click = name => page.locator(`.${name}`).click()
  await click('hoop')
  assert(await page.locator('.party').count())
  assert.match(await page.locator('.alertbox').textContent(), /3 分/)
  await click('star')
  assert.match(await page.locator('.alertbox').textContent(), /5 分/)
  await click('flip')
  assert.match(await page.locator('.flip').getAttribute('aria-label'), /长按连翻/)
  await click('pointer')
  assert.equal(await page.locator('.dye [aria-pressed=true]').getAttribute('aria-label'), '蜜桃粉')
  await click('coin')
  const sticker = page.locator('.stuck')
  assert.match(await sticker.getAttribute('aria-label'), /奶橘猫/)
  await click('machine')
  assert.match(await sticker.getAttribute('aria-label'), /笑脸花/)
  await click('floppy')
  assert.match(await sticker.getAttribute('aria-label'), /奶橘猫/)
  await click('stuck')
  assert(await sticker.isHidden())
  await click('floppy')
  assert(await sticker.isVisible())
  assert.equal(await page.locator('.flyer,.ghost').count(), 0)
}
async function drag(page, url) {
  page.setDefaultTimeout(4000)
  await page.goto(url)
  await page.locator('.prop').first().waitFor()
  await page.locator('.entry').first().waitFor({ state: 'detached' })
  const center = async (name) => {
    const r = await page.locator(`.${name}`).boundingBox()
    return [r.x + r.width / 2, r.y + r.height / 2]
  }
  await page.mouse.move(...(await center('ball')))
  await page.mouse.down()
  await page.mouse.move(...(await center('hoop')), { steps: 9 })
  assert(await page.locator('.hoop.aim').count())
  await page.mouse.up()
  await page.waitForFunction(() => document.querySelector('.alertbox').textContent.includes('2 分'))
  await page.waitForFunction(() => !document.querySelector('.flyer,.held,.aim,.ghost'))
  await page.mouse.move(100, 30)
  await page.waitForFunction(() => Number.parseFloat(document.querySelector('.star .pupils').style.translate) < -1)
  const flip = page.locator('.flip')
  const old = await flip.getAttribute('aria-label')
  await page.mouse.move(...(await center('flip')))
  await page.mouse.down()
  await page.waitForFunction(old => document.querySelector('.flip').ariaLabel !== old, old)
  await page.mouse.up()
}
async function skate(page, url) {
  page.setDefaultTimeout(4000)
  await page.goto(url)
  const deck = page.locator('.skate')
  await deck.waitFor()
  await page.waitForFunction(() => !document.querySelector('.entry'))
  const origin = await deck.evaluate(el => [el.offsetLeft, el.offsetTop])
  async function point(s) {
    const r = await page.locator(s).boundingBox()
    return [r.x + r.width / 2, r.y + r.height / 2]
  }
  const riding = () =>
    page.waitForFunction(() => document.querySelectorAll('.racing').length === 2 && document.querySelector('canvas'))
  await page.mouse.click(...(await point('.skate')))
  await riding()
  await page.waitForFunction(() => !document.querySelector('.racing,canvas'), null, { timeout: 10500 })
  assert.deepEqual(await deck.evaluate(el => [el.offsetLeft, el.offsetTop]), origin)
  await page.mouse.move(...(await point('.skate')))
  await page.mouse.down()
  await page.waitForSelector('.wind')
  await page.mouse.up()
  await riding()
  assert(await page.locator('main.party').count())
  await page.setViewportSize({ width: 1080, height: 740 })
  await page.waitForFunction(() => !document.querySelector('.racing,canvas,.wind'))
  await page.mouse.move(...(await point('.skate')))
  await page.mouse.down()
  await page.mouse.move(220, 380, { steps: 8 })
  await page.mouse.move(90, 270, { steps: 6 })
  await page.mouse.up()
  await riding()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => !document.querySelector('.held,.racing,canvas'), null, { timeout: 750 })
  await page.locator('.star').dragTo(deck)
  assert(await page.locator('main.party').count())
}
async function interrupt(page, url) {
  page.setDefaultTimeout(4000)
  await page.goto(url)
  await page.waitForSelector('.skate')
  await page.waitForFunction(() => !document.querySelector('.entry'))
  const button = page.locator('.switcher')
  const box = await button.boundingBox()
  const tap = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await tap()
  await page.waitForFunction(() => document.documentElement.dataset.desk === 'n0')
  await tap()
  await page.waitForFunction(() => document.documentElement.dataset.desk === 'd0')
  await page.evaluate(() => ['.portrait', '.machine', '.hoop'].forEach(s => document.querySelector(s).click()))
  await page.waitForSelector('.flyer')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(
    () =>
      !document.querySelector('.flyer,.ghost')
      && !document.querySelector('article').getAnimations({ subtree: true }).length,
    null,
    { timeout: 550 },
  )
  assert.equal(await page.locator('canvas,.score,.party').count(), 0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await page.locator('article').evaluate(el => el.getAnimations().length), 0)
}
async function textSize(page, url) {
  await page.goto(url)
  const measure = () =>
    page.evaluate(() =>
      ['h1', '.details', '.mail', 'nav'].map(s => Number.parseFloat(getComputedStyle(document.querySelector(s)).fontSize)),
    )
  const before = await measure()
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  assert((await measure()).every((size, i) => size > before[i]))
  await page.locator('.coin').click()
  assert(await page.locator('.stuck').isVisible())
  assert(
    await page.evaluate(() =>
      [
        'h1',
        '.details',
        '.mail',
        'nav',
        '.bar',
      ].every((s) => {
        const el = document.querySelector(s)
        const r = el.getBoundingClientRect()
        return el.scrollWidth <= el.clientWidth + 1 && r.left >= 0 && r.right <= innerWidth
      }),
    ),
  )
  const last = await page.locator('.mail').last().boundingBox()
  const badge = await page.locator('.stuck').boundingBox()
  assert(last.y + last.height <= badge.y || last.x + last.width <= badge.x)
}
testHomepage('html', async (run) => {
  await run('原生链接和减少动态效果', navigation, { javaScriptEnabled: false, reducedMotion: 'reduce' })
  await run('六套配色、存储和减少动态效果', palette, { reducedMotion: 'reduce' })
  await run('换色时序与昼夜折返', recolor)
  await run('装饰布局与命中', placement, { reducedMotion: 'reduce' })
  await run('异步分块失败仍可操作卡片', offline)
  await run('投篮、翻牌、换色和扭蛋存取', toys, { reducedMotion: 'reduce' })
  await run('拖放命中、追视和长按', drag)
  await run('滑板闭环、加速、画线、拖上板与中断', skate)
  await run('鼠标昼夜折返与中断恢复', interrupt)
  await run('200% 文字实际放大且与贴纸分离', textSize, {
    viewport: { width: 320, height: 568 },
    reducedMotion: 'reduce',
  })
})
