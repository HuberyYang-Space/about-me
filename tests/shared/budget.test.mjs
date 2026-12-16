import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyBudget } from '../../tooling/testing/budget.mjs'

const files = [
  { file: 'avatar.webp', size: 12458 },
  { file: 'favicon.png', size: 3164 },
  { file: 'font.woff2', size: 15284 },
  { file: 'style.css', size: 3000 },
  { file: 'index.js', size: 1500 },
]

test('资源缺失、重复头像或超过任一应用的上限都失败', () => {
  for (const [app, size] of Object.entries({ html: 2001, react: 75001, vue3: 60001 })) {
    assert.equal(verifyBudget(app, files), 35406)
    assert.throws(() => verifyBudget(app, files.slice(1)))
    assert.throws(() => verifyBudget(app, [
      ...files,
      { file: 'avatar2.webp', size: 10 },
    ]))
    assert.throws(() => verifyBudget(app, [
      ...files.slice(0, -1),
      { file: 'index.js', size },
    ]))
    assert.throws(() => verifyBudget(app, [
      ...files,
      { file: 'other', size: 120001 },
    ]))
  }
})
