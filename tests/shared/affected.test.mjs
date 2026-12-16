import assert from 'node:assert/strict'
import { test } from 'node:test'
import { affected, apps } from '../../scripts/workspace/affected.mjs'

test('仅校验受影响的应用，共享变化全量，纯文档跳过', () => {
  assert.deepEqual(affected(['apps/html/src/main.ts']), ['html'])
  assert.deepEqual(affected(['apps/vue3/tests/homepage.mjs']), ['vue3'])
  assert.deepEqual(affected(['apps/vue3/tests/homepage.mjs'], true), [])
  assert.deepEqual(affected(['apps/html/README.md', '.docs/PROGRESS.md']), [])
  for (const file of ['pnpm-lock.yaml', 'packages/assets/avatar.webp', 'future.mjs'])
    assert.deepEqual(affected([file]), apps)
  assert.deepEqual(affected(['tests/shared/index.mjs'], true), [])
  assert.deepEqual(affected(['apps/react/src/App.tsx', 'apps/html/index.html'], true), ['html', 'react'])
})
