import antfu from '@antfu/eslint-config'
import { base } from '../../tooling/eslint/base.mjs'

export default antfu({
  ...base,
  vue: true,
  unocss: true,
  ignores: [
    ...base.ignores,
    'auto-imports.d.ts',
    'components.d.ts',
    'typed-router.d.ts',
  ],
})
