import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { parse } from 'yaml'

const workflow = parse(readFileSync('.github/workflows/deploy.yml', 'utf8'))
const apps = ['html', 'react', 'vue3']

function stubCommand(t, name) {
  const bin = mkdtempSync(join(tmpdir(), 'about-dispatch-'))
  t.after(() => rmSync(bin, { recursive: true, force: true }))
  writeFileSync(join(bin, name), '#!/bin/sh\necho "$*"\n', { mode: 0o755 })
  return (script, env) => execFileSync('/bin/sh', ['-ec', script], {
    env: { PATH: bin, ...env },
    encoding: 'utf8',
  }).trim()
}

test('仅 main 自动发布，忽略文档，手动发布与自动发布串行执行', () => {
  assert.deepEqual(workflow.on.push.branches, ['main'])
  assert.deepEqual(workflow.on.push['paths-ignore'], ['**/*.md', '.docs/**'])
  assert.equal(workflow.jobs.deploy.if, 'github.ref == \'refs/heads/main\'')
  const checkout = workflow.jobs.deploy.steps.find(step => step.uses?.startsWith('actions/checkout@'))
  assert.equal(checkout?.with?.ref, 'main', '排队任务应检出执行时的 main')
  assert.equal(workflow.concurrency.group, 'deploy-about-me')
  assert.equal(workflow.concurrency.queue, 'max')
  assert.notEqual(workflow.concurrency['cancel-in-progress'], true)
})

test('三个单站入口各自派发一次主仓 main 工作流', (t) => {
  const run = stubCommand(t, 'gh')
  assert.deepEqual(workflow.on.workflow_dispatch.inputs.target.options, apps)
  for (const app of apps) {
    const { scripts } = JSON.parse(readFileSync(`apps/${app}/package.json`, 'utf8'))
    assert.equal(run(scripts.deploy), `workflow run deploy.yml --repo HuberyYang-Space/about-me --ref main -f target=${app}`)
  }
})

test('发布前只验证目标应用，全量发布执行根目录验证', (t) => {
  const { env, steps } = workflow.jobs.deploy
  const run = stubCommand(t, 'pnpm')
  const script = steps.find(step => step.name === '构建并验证').run
  assert.equal(env.DEPLOY_SITE, `\${{ inputs.target || 'all' }}`)
  assert.equal(run(script, { DEPLOY_SITE: 'all' }), 'run verify')
  for (const app of apps)
    assert.equal(run(script, { DEPLOY_SITE: app }), `--filter @about-me/${app} run verify`)
  assert.throws(() => run(script, { DEPLOY_SITE: 'unknown' }))
})

test('SSH 发布沿用构建站点，避开 ssh-action 的内部 TARGET 变量', () => {
  const { env, steps } = workflow.jobs.deploy
  const ssh = steps.find(step => step.uses?.startsWith('appleboy/ssh-action@')).with
  const site = Object.keys(env).find(key => env[key].includes('inputs.target'))
  assert.notEqual(site, 'TARGET')
  assert(ssh.envs.split(',').includes(site))
  assert(ssh.script.includes(`activate.py "$${site}"`))
})
