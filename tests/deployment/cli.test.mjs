import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { parse } from 'yaml'

const workflow = parse(readFileSync('.github/workflows/deploy.yml', 'utf8'))

test('仅 main 自动发布，忽略文档，手动发布与自动发布串行执行', () => {
  assert.deepEqual(workflow.on.push.branches, ['main'])
  assert.deepEqual(workflow.on.push['paths-ignore'], ['**/*.md', '.docs/**'])
  assert.equal(workflow.jobs.deploy.if, 'github.ref == \'refs/heads/main\'')
  assert.equal(workflow.concurrency.queue, 'max')
  assert.notEqual(workflow.concurrency['cancel-in-progress'], true)
})

test('三个单站入口各自派发一次主仓 main 工作流', (t) => {
  const bin = mkdtempSync(join(tmpdir(), 'about-dispatch-'))
  t.after(() => rmSync(bin, { recursive: true, force: true }))
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\necho "$*"\n', { mode: 0o755 })
  const apps = ['html', 'react', 'vue3']
  assert.deepEqual(workflow.on.workflow_dispatch.inputs.target.options, apps)
  for (const app of apps) {
    const { scripts } = JSON.parse(readFileSync(`apps/${app}/package.json`, 'utf8'))
    const result = execFileSync('/bin/sh', ['-c', scripts.deploy], {
      env: { PATH: bin },
      encoding: 'utf8',
    })
    assert.equal(result.trim(), `workflow run deploy.yml --repo HuberyYang-Space/about-me --ref main -f target=${app}`)
  }
})
