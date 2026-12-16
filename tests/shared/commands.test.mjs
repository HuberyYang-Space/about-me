import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

function commands(path) {
  return JSON.parse(readFileSync(path, 'utf8')).scripts
}

test('根入口覆盖所有模块操作', () => {
  const root = commands('package.json')
  for (const app of ['html', 'react', 'vue3']) {
    const local = commands(`apps/${app}/package.json`)
    for (const task of [
      'dev',
      'preview',
      'build',
      'lint',
      'lint:fix',
      'typecheck',
      'format',
      'format:check',
      'test',
      'test:perf',
      'check',
      'verify',
      'deploy',
      'deploy:verify',
      'rollback',
      'clean',
    ]) {
      assert(local[task], `${app} 缺少 ${task}`)
      assert.equal(root[`${task}:${app}`], `pnpm --filter @about-me/${app} run ${task}`)
    }
  }
})
