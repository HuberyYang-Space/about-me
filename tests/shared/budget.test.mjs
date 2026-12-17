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
    const measureTotal = size => verifyBudget(app, [
      ...files,
      { file: 'other', size: size - files.length },
    ])
    assert.equal(measureTotal(total), total)
    assert.throws(() => measureTotal(total + 1), assert.AssertionError)
  })
}
