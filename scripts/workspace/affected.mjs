import { execFileSync } from 'node:child_process'

export const apps = ['html', 'react', 'vue3']

export function affected(files, publishing = false) {
  const changed = new Set()
  for (const file of files) {
    if (/^(?:\.docs|artwork|\.vscode)\//.test(file) || /(?:^|\/)(?:README|AGENTS)\.md$/.test(file) || file.includes('/.docs/'))
      continue
    if (publishing && /^(?:apps\/[^/]+\/)?(?:tests\/|tooling\/testing\/|eslint\.config\.|lint-staged\.config\.)/.test(file))
      continue
    const [, app] = file.match(/^apps\/([^/]+)\//) ?? []
    if (!apps.includes(app))
      return apps
    changed.add(app)
  }
  return apps.filter(app => changed.has(app))
}

export function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trimEnd()
}

export function changes(base, head) {
  if (!base)
    return null
  try {
    const paths = git('diff', '--no-renames', '--name-only', '-z', base, ...head
      ? [head]
      : [], '--')
    const extra = head
      ? ''
      : git('ls-files', '--others', '--exclude-standard', '-z')
    return (paths + extra).split('\0').filter(Boolean)
  }
  catch {
    return null
  }
}
