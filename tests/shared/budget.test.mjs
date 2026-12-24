import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyBudget } from '../../tooling/testing/budget.mjs'

const limits = {
  'avatar.webp': 15000,
  'favicon.png': 10000,
  'font.woff2': 24000,
  'style.css': 6000,
}

// 其余资源各占 1 B，避免总预算先触发而掩盖单项上限失效。
for (const [app, script, total] of [
  ['html', 2000, 50000],
  ['react', 75000, 120000],
  ['vue3', 60000, 100000],
]) {
  test(`${app} 必需资源、单项预算与总预算边界`, () => {
    const budgets = { ...limits, 'index.js': script }
    if (app !== 'vue3')
      delete budgets['font.woff2']
    const files = Object.keys(budgets).map(file => ({ file, size: 1 }))
    for (const entry of files) {
      const others = files.filter(item => item !== entry)
      const limit = budgets[entry.file]
      const measure = size => verifyBudget(app, [
        ...others,
        { file: entry.file, size },
      ])
      assert.throws(() => verifyBudget(app, others), assert.AssertionError, entry.file)
      assert.equal(measure(limit), limit + others.length)
      assert.throws(() => measure(limit + 1), assert.AssertionError, entry.file)
    }
    assert.throws(() => verifyBudget(app, [
      ...files,
      { file: 'avatar2.webp', size: 1 },
    ]), /一个头像/)
    if (app === 'react') {
      assert.throws(() => verifyBudget(app, [
        ...files,
        { file: 'old.woff2', size: 1 },
      ]), /字体/)
    }
    const measureTotal = size => verifyBudget(app, [
      ...files,
      { file: 'other', size: size - files.length },
    ])
    if (app === 'html') {
      // 首屏和异步脚本同时达到上限时合计 47000 B。
      assert.equal(measureTotal(30000), 30000)
      assert.throws(() => measureTotal(30001), /30000 B/)
      return
    }
    assert.equal(measureTotal(total), total)
    assert.throws(() => measureTotal(total + 1), assert.AssertionError)
  })
}

test('只有 Vue3 首屏后加载的装饰样式单列预算，仍计入完整资源', () => {
  const base = Object.keys(limits).map(file => ({ file, size: limits[file] }))
  const scene = { file: 'assets/scene-abc_123.css', size: 2500 }
  const files = [
    ...base,
    { file: 'index.js', size: 40000 },
    scene,
  ]
  const total = files.reduce((sum, item) => sum + item.size, 0)
  assert.equal(verifyBudget('vue3', files), total)
  assert.throws(() => verifyBudget('vue3', [
    ...files,
    { file: 'assets/scene-more.css', size: 1 },
  ]), /2500 B/)
  assert.throws(() => verifyBudget('vue3', [
    ...files,
    { file: 'assets/other.css', size: 1 },
  ]), /6000 B/)
  assert.throws(() => verifyBudget('vue3', files, '<link rel="stylesheet" href="/assets/scene-abc_123.css">'), /6000 B/)
  assert.throws(() => verifyBudget('vue3', [
    ...files,
    { file: 'other', size: 100001 - total },
  ]), /100000 B/)
  for (const app of ['html', 'react']) {
    assert.throws(() => verifyBudget(app, [
      ...base.filter(item => app === 'vue3' || item.file !== 'font.woff2'),
      scene,
      { file: 'index.js', size: 1 },
    ]), /6000 B/)
  }
})

test('HTML 首屏含内联脚本，禁止字体和装饰预载，异步脚本合并计量', () => {
  const files = [
    { file: 'avatar.webp', size: 12000 },
    { file: 'favicon.png', size: 3000 },
    { file: 'index.js', size: 1999 },
    { file: 'index.css', size: 6000 },
    { file: 'index.html', size: 7001 },
    { file: 'assets/scene-xyz.js', size: 17000 },
  ]
  const check = (extra = [], html = '') => verifyBudget('html', [
    ...files,
    ...extra,
  ], html)
  assert.equal(check(), 47000)
  assert.throws(() => check([
    { file: 'other', size: 1 },
  ]), /30000 B/)
  assert.throws(() => check([
    { file: 'assets/scene-2.js', size: 1 },
  ]), /17000 B/)
  assert.throws(() => check([
    { file: 'font.woff2', size: 1 },
  ]), /字体/)
  assert.throws(() => check([], '<script>1</script>'), /2000 B/)
  assert.throws(() => check([], '<link rel="modulepreload" href="/assets/scene-xyz.js">'), /预载/)
})

test('安装资源单列，网页文件不能借目录绕过原预算', () => {
  const entries = [
    'avatar.webp',
    'favicon.svg',
    'index.js',
    'style.css',
  ].map(file => ({ file, size: 1 }))
  const measure = (name, size) => verifyBudget('html', [
    ...entries,
    { file: `assets/pwa-html-123456789abc/${name}`, size },
  ])
  assert.equal(measure('icon-512.png', 350000), 4)
  assert.throws(() => measure('icon-512.png', 1024 * 1024 + 1), /安装资源/)
  assert.throws(() => measure('startup-1170x2532.png', 102401), /启动图/)
  assert.throws(() => measure('page.js', 3000), /2000 B/)
  assert.throws(() => measure('photo.png', 30000), /30000 B/)
})
