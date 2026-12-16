import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import process from 'node:process'
import { apps } from '../workspace/affected.mjs'
import { request } from './plan.mjs'

function run(task) {
  execFileSync('pnpm', ['run', task], { stdio: 'inherit' })
}

const targets = JSON.parse(process.env.TARGETS)
if (!Array.isArray(targets) || !targets.length || !targets.every(app => apps.includes(app)))
  throw new Error('无效的发布范围')
if (process.env.ROLLBACK) {
  request(targets.length === 1
    ? targets[0]
    : 'all', process.env.ROLLBACK)
  run('test:deploy')
}
else {
  if (targets.length === apps.length) {
    run('verify')
  }
  else {
    run('check')
    run('test:packages')
    run('test:deploy')
    for (const app of targets)
      run(`verify:${app}`)
  }
  mkdirSync('bundles', { recursive: true })
  for (const app of targets) {
    execFileSync('tar', [
      '-czf',
      `bundles/${app}.tar.gz`,
      '-C',
      `apps/${app}/dist`,
      '.',
    ], { stdio: 'inherit' })
  }
}
