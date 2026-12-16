import { globSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { validate } from './dependencies.mjs'

const workspace = parse(readFileSync('pnpm-workspace.yaml', 'utf8'))
const files = [
  'package.json',
  ...globSync(workspace.packages.map(dir => `${dir}/package.json`)),
]
validate(workspace, files.map(file => JSON.parse(readFileSync(file, 'utf8'))))
