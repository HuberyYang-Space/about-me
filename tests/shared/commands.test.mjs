import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

function commands(path) {
  return JSON.parse(readFileSync(path, 'utf8')).scripts
}

test('根目录仅提供七个公共命令和每端六个入口', () => {
  const root = commands('package.json')
  const names = [
    'prepare',
    'build',
    'test',
    'eslint',
    'eslint:fix',
    'typecheck',
    'verify',
  ]
  for (const app of ['html', 'react', 'vue3']) {
    const local = commands(`apps/${app}/package.json`)
    for (const task of [
      'dev',
      'build',
      'test',
      'typecheck',
      'eslint',
      'deploy',
    ]) {
      const target = task === 'eslint'
        ? 'lint'
        : task
      const name = `${task}:${app}`
      names.push(name)
      assert(local[target], `${app} 缺少 ${target}`)
      assert.equal(root[name], `pnpm --filter @about-me/${app} run ${target}`)
    }
  }
  assert.deepEqual(Object.keys(root).sort(), names.sort())
})
