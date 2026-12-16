import { affected, apps } from '../workspace/affected.mjs'

export function request(target, rollback = '') {
  if (![...apps, 'all', 'affected'].includes(target))
    throw new Error('未知部署目标')
  if (rollback && (!apps.includes(target) || !/^[1-9]\d*-[1-9]\d*$/.test(rollback)))
    throw new Error('回滚需要单个站点和明确的目标编号')
  return { target, rollback }
}

export function plan(target, state, diff) {
  request(target)
  if (target !== 'affected') {
    return target === 'all'
      ? apps
      : [target]
  }
  const known = new Map()
  for (const match of state.matchAll(/^ABOUT (html|react|vue3) ([a-f0-9]{40})$/gm))
    known.set(match[1], match[2])
  return apps.filter((app) => {
    const base = known.get(app)
    const files = base && diff(base)
    return !files || affected(files, true).includes(app)
  })
}
