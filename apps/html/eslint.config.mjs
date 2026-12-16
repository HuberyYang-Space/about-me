import antfu from '@antfu/eslint-config'
import { base } from '../../tooling/eslint/base.mjs'

export default antfu({ ...base, vue: false, react: false })
