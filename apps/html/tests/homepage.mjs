import assert from 'node:assert/strict'
import { siteLinks, socialLinks, userInfo, versions } from '../../../packages/profile/src/index.ts'
import { testHomepage } from '../../../tooling/testing/homepage.mjs'

async function navigation(page, url) {
  await page.goto(url)
  await page.getByRole('heading', { name: userInfo.name, level: 1 }).waitFor({ timeout: 2500 })
  assert(await page.locator('.avatar').isVisible(), '无脚本时应显示头像')
  await page.locator('.avatar').evaluate(img => img.decode())
  async function checkLinks(selector, urls) {
    const links = page.locator(selector)
    assert.deepEqual(await links.evaluateAll(nodes => nodes.map(a => a.href)), urls)
    for (const link of await links.all())
      await link.click({ trial: true, timeout: 2500 })
  }
  await checkLinks('nav a', [versions.react, versions.vue3])
  await checkLinks('.social-buttons-container a', socialLinks.map(link => link.url))
  await checkLinks('.site-links a', siteLinks.map(link => link.url))
  assert.equal(await page.locator('.social-buttons-container a[target="_blank"][rel~="noopener"][aria-label]').count(), 4)
  const blog = page.getByRole('link', { name: '博客' })
  await blog.hover()
  assert(await blog.getByText('博客').isVisible())
  assert.equal(await page.locator('[aria-current="page"]').textContent(), 'Html')
  await page.locator('.info_card').hover()
  assert.equal(await page.locator('.card').evaluate(el => getComputedStyle(el).transform), 'none')
}

testHomepage('html', run => run('原生链接和减少动态效果', navigation, { javaScriptEnabled: false, reducedMotion: 'reduce' }))
