import { error } from 'node:console'
import process from 'node:process'
import { ESLint } from 'eslint'

const eslint = new ESLint({
  fix: true,
  fixTypes: ['layout'],
})
async function check() {
  const files = await eslint.lintFiles(['.'])
  for (const file of files) {
    if (file.output !== undefined || file.fatalErrorCount) {
      error(file.filePath)
      process.exitCode = 1
    }
  }
}
check()
