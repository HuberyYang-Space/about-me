import { execFileSync } from 'node:child_process'
import { log } from 'node:console'
import { appendFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { affected, apps, changes, git } from '../workspace/affected.mjs'
import { plan, request } from './plan.mjs'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const [action, option, tag] = process.argv.slice(2)
const expected = action === 'rollback'
  ? 3
  : action === 'verify'
    ? 2
    : 1
if (process.argv.length !== expected + 2)
  throw new Error('参数数量不符，预估范围请使用 pnpm run deploy:plan')

const repository = 'HuberyYang-Space/about-me'
function gh(...args) {
  execFileSync('gh', [...args, '--repo', repository], { stdio: 'inherit' })
}

if (action === 'plan') {
  const files = changes(process.env.BASE_SHA ?? 'origin/main')
  log('本地预估，线上以各站验收基线为准', files
    ? affected(files, true)
    : apps)
}
else if (action === 'status') {
  gh('run', 'list', '--workflow', 'deploy.yml', '--limit', '10')
}
else if (action === 'verify') {
  if (!apps.includes(option) && option !== 'all')
    throw new Error('请指定站点')
  for (const app of option === 'all'
    ? apps
    : [option])
    execFileSync('node', ['scripts/deploy/verify.mjs', app], { stdio: 'inherit' })
}
else if (action === 'ci') {
  const { GITHUB_SHA, GITHUB_REF, GITHUB_OUTPUT, TARGET, ROLLBACK, STATE } = process.env
  if (GITHUB_REF !== 'refs/heads/main' || git('rev-parse', 'HEAD') !== GITHUB_SHA)
    throw new Error('仅允许 main 的当前检出提交')
  const { target, rollback } = request(TARGET || 'affected', ROLLBACK)
  const targets = plan(target, STATE ?? '', base => changes(base, GITHUB_SHA))
  log('发布范围', targets, rollback || '发布')
  appendFileSync(GITHUB_OUTPUT, `targets=${JSON.stringify(targets)}\nrollback=${rollback}\n`)
}
else {
  if (action === 'rollback' && !tag)
    throw new Error('请指定回滚版本，例如 43-1')
  const { target, rollback } = action === 'rollback'
    ? request(option, tag)
    : request(action)
  gh('workflow', 'run', 'deploy.yml', '--ref', 'main', '-f', `target=${target}`, '-f', `rollback=${rollback}`)
}
