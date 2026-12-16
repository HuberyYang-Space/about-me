import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plan, request } from '../../scripts/deploy/plan.mjs'

const old = 'a'.repeat(40)
const current = 'b'.repeat(40)
const state = `ABOUT html ${old}
ABOUT react ${current}
ABOUT vue3 ${old}`
function diff(base) {
  return base === old
    ? ['apps/html/src/main.ts', 'apps/react/src/App.tsx']
    : []
}

test('按各站在用 SHA 补发，跳过已成功的站点', () => {
  assert.deepEqual(plan('affected', state, diff), ['html'])
  assert.deepEqual(plan('affected', state, () => ['packages/styles/src/index.css']), ['html', 'react', 'vue3'])
  assert.deepEqual(plan('affected', state, () => ['.docs/README.md']), [])
  assert.deepEqual(plan('affected', state, () => ['tests/new.mjs']), [])
  assert.deepEqual(plan('affected', '', diff), ['html', 'react', 'vue3'])
  assert.deepEqual(plan('react', state, diff), ['react'])
})

test('回滚仅接受单站和明确的版本号', () => {
  assert.throws(() => request('all', '1-1'))
  assert.throws(() => request('react', 'invalid'))
  assert.throws(() => request('other'))
  assert.deepEqual(request('vue3', '12-1'), { target: 'vue3', rollback: '12-1' })
})
