/**
 * The import boundary rules: foundation never reaches a component or the
 * barrel, a caller imports `nsh-material` and not a `src/` file, and nothing
 * comes from node_modules.
 */

import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { RuleTester } from 'eslint'
import plugin from './index.mjs'

// These rules resolve a spec's `filename` and its imports against the repo tree
// on disk, from RuleTester's cwd (the process's): start from the repo root
// wherever `node --test` does (`pnpm --filter` starts in `tools/eslint-rules/`).
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))

const languageOptions = { ecmaVersion: 'latest', sourceType: 'module' }
const ruleTester = new RuleTester({ languageOptions })

test('foundation-independent: foundation never imports a component or the barrel', () => {
  ruleTester.run('foundation-independent', plugin.rules['foundation-independent'], {
    valid: [
      { filename: 'src/foundation/style.ts', code: 'import { springTo } from \'./motion\'\nimport { View } from \'nsh\'' },
    ],
    invalid: [
      {
        filename: 'src/foundation/style.ts',
        code: 'import { Button } from \'../components/button\'',
        errors: [
          { messageId: 'component' },
        ],
      },
      {
        filename: 'src/foundation/static.ts',
        code: 'import { materialRef } from \'nsh-material\'',
        errors: [
          { messageId: 'barrel' },
        ],
      },
      {
        filename: 'src/foundation/static.ts',
        code: 'import { materialRef } from \'../index\'',
        errors: [
          { messageId: 'barrel' },
        ],
      },
    ],
  })
})

test('import-allowlist: only nsh, its presets, nsh-material or a relative path', () => {
  ruleTester.run('import-allowlist', plugin.rules['import-allowlist'], {
    valid: [
      { filename: 'playgrounds/buttons/playground.tsx', code: 'import { View } from \'nsh\'\nimport { Button } from \'nsh-material\'\nimport { useKnobs } from \'../kit\'' },
      { filename: 'tests/playground.ts', code: 'import { open } from \'nsh/test\'' },
      { filename: 'src/foundation/modal-surface.tsx', code: 'import { Dialog } from \'nsh/base\'' },
    ],
    invalid: [
      {
        filename: 'tests/library.test.tsx',
        code: 'import { expect } from \'vitest\'',
        errors: [
          { messageId: 'bare' },
        ],
      },
      {
        filename: 'src/foundation/style.ts',
        code: 'import process from \'node:process\'',
        errors: [
          { messageId: 'bare' },
        ],
      },
    ],
  })
})

test('no-src-import: a caller imports the module specifier, never a src file', () => {
  ruleTester.run('no-src-import', plugin.rules['no-src-import'], {
    valid: [
      { filename: 'playgrounds/buttons/playground.tsx', code: 'import { Button } from \'nsh-material\'' },
      { filename: 'examples/todo/App.tsx', code: 'import { Card } from \'nsh-material\'' },
    ],
    invalid: [
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: 'import { Button } from \'../../src/index\'',
        errors: [
          { messageId: 'relative' },
        ],
      },
      {
        filename: 'examples/todo/App.tsx',
        code: 'import { Button } from \'../../src/foundation/style\'',
        errors: [
          { messageId: 'relative' },
        ],
      },
    ],
  })
})
