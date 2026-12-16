import { execFileSync } from 'node:child_process'
import { log } from 'node:console'
import { readFileSync, rmSync } from 'node:fs'
import process from 'node:process'
import { affected, apps, changes } from './affected.mjs'

const [task, ...args] = process.argv.slice(2)
function run(...commands) {
  execFileSync('pnpm', commands, { stdio: 'inherit' })
}

if (task === 'help') {
  for (const [name, cmd] of Object.entries(JSON.parse(readFileSync('package.json', 'utf8')).scripts))
    log(name.padEnd(25), cmd)
}
else if (task === 'clean') {
  const { name } = JSON.parse(readFileSync('package.json', 'utf8'))
  if (!apps.some(app => name === `@about-me/${app}`))
    throw new Error('仅允许在应用目录清理产物')
  for (const dir of ['dist', 'node_modules/.tmp', 'node_modules/.vite'])
    rmSync(dir, { recursive: true, force: true })
}
else if (['verify', 'test', 'build'].includes(task)) {
  const files = changes(process.env.BASE_SHA ?? 'origin/main')
  const targets = files
    ? affected(files)
    : apps
  log('受影响应用', targets)
  if (targets.length && task !== 'build') {
    if (task === 'verify')
      run('run', 'check')
    run('run', 'test:packages')
    run('run', 'test:deploy')
  }
  for (const app of targets)
    run('run', `${task}:${app}`, ...args)
  if (targets.length === apps.length && task !== 'build')
    run('run', 'test:integration')
}
else {
  throw new Error('未知工作区操作')
}
