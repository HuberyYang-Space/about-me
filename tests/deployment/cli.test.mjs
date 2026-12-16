import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { test } from 'node:test'
import { parse } from 'yaml'

test('误用发布命令必须在派发前失败，合法单站只向 main 派发一次', (t) => {
  const bin = mkdtempSync(join(tmpdir(), 'about-dispatch-'))
  t.after(() => rmSync(bin, { recursive: true, force: true }))
  const trace = join(bin, 'trace')
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\necho "$*" >> "$TRACE"\n', { mode: 0o755 })
  const dispatch = (...args) => spawnSync(process.execPath, ['scripts/deploy/cli.mjs', ...args], {
    env: { ...process.env, PATH: bin, TRACE: trace },
  })
  for (const args of [
    ['affected', '--dry-run'],
    ['react', '--help'],
    ['affected', 'react'],
    ['rollback', 'html'],
    ['rollback', 'html', '3-1', 'extra'],
  ]) {
    assert.notEqual(dispatch(...args).status, 0, args.join(' '))
    assert(!existsSync(trace))
  }
  assert.equal(dispatch('react').status, 0)
  assert.equal(readFileSync(trace, 'utf8').trim(), 'workflow run deploy.yml --ref main -f target=react -f rollback= --repo HuberyYang-Space/about-me')
})

test('手工任务不得替换等待中的主线发布', () => {
  const workflow = parse(readFileSync('.github/workflows/deploy.yml', 'utf8'))
  assert.equal(workflow.concurrency.queue, 'max')
  assert.notEqual(workflow.concurrency['cancel-in-progress'], true)
})
