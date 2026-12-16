import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validate } from '../../scripts/workspace/dependencies.mjs'

const config = {
  catalog: { typescript: '6.0.3', vite: '8.4.4' },
}
const app = {
  name: 'app',
  devDependencies: { vite: 'catalog:', typescript: 'catalog:' },
}
test('允许已登记的精确版本', () => validate(config, [app]))
test('拒绝绕过 Catalog、错误分组与伪造内部包', () => {
  for (const vite of ['8.4.4', 'catalog:html', 'workspace:*']) {
    assert.throws(() => validate(config, [
      {
        ...app,
        dependencies: { vite },
      },
    ]), /vite/)
  }
})
test('拒绝重复版本、非常规版本和 TS 越界', () => {
  assert.throws(() => validate({
    ...config,
    catalogs: {
      html: { vite: '7.3.6' },
    },
  }, [app]), /vite/)
  for (const typescript of ['7.0.2', '^6.0.3', '6.1.0-beta.1']) {
    assert.throws(() => validate({
      catalog: { ...config.catalog, typescript },
    }, [app]), /typescript/)
  }
})
