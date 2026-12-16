import antfu from '@antfu/eslint-config'
import hooks from 'eslint-plugin-react-hooks'
import { base } from '../../tooling/eslint/base.mjs'

export default antfu({ ...base, react: true }, {
  files: ['**/*.{jsx,tsx,ts}'],
  plugins: { 'react-hooks': hooks },
  rules: {
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'error',
  },
})
