/**
 * The family graph: component families depend on each other one way only, so a
 * cross-family import may never close a cycle. The cases run against a
 * throwaway tree, because the rule reads the neighbours from disk.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { test } from 'node:test'
import { RuleTester } from 'eslint'
import plugin from './index.mjs'

const rule = plugin.rules['family-graph']
const languageOptions = { ecmaVersion: 'latest', sourceType: 'module' }
const repo = process.cwd()

test('family-graph: a cross-family import may not close a cycle', () => {
  // `a → b → c` is a chain; `x ↔ y` is a cycle.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nsh-graph-'))
  const write = (family, code) => {
    const file = path.join(root, 'src/components', family, 'index.ts')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, code)
  }
  write('a', 'export * from \'../b\'\n')
  write('b', 'export * from \'../c\'\n')
  write('c', 'export const C = 1\n')
  write('x', 'export * from \'../y\'\n')
  write('y', 'export * from \'../x\'\n')

  process.chdir(root)
  try {
    new RuleTester({ languageOptions }).run('family-graph', rule, {
      valid: [
        { filename: 'src/components/a/index.ts', code: 'export * from \'../b\'\n' },
        // A cycle inside one family is that family's own business.
        { filename: 'src/components/c/index.ts', code: 'export * from \'./helper\'\n' },
      ],
      invalid: [
        {
          filename: 'src/components/x/index.ts',
          code: 'export * from \'../y\'\n',
          errors: [
            { messageId: 'cycle' },
          ],
        },
      ],
    })
  }
  finally {
    process.chdir(repo)
    fs.rmSync(root, { recursive: true, force: true })
  }
})
