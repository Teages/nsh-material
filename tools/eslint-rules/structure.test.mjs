/**
 * Component rules: components read colours and motion through the token tree
 * and take `props` whole rather than destructuring.
 */

import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import plugin from './index.mjs'
import { ruleTester } from './rule-tester.mjs'

// `no-theme-token-import` reads the neighbours of a spec's `filename` from disk,
// from RuleTester's cwd (the process's): start from the repo root wherever
// `node --test` does (`pnpm --filter` starts in `tools/eslint-rules/`).
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))

test('no-theme-token-import: a component reads the token tree, not a theme data module', () => {
  ruleTester().run('no-theme-token-import', plugin.rules['no-theme-token-import'], {
    valid: [
      { filename: 'src/components/card/index.tsx', code: 'import { blend } from \'../../foundation/style\'\nimport { springTo } from \'../../foundation/motion\'' },
      { filename: 'src/foundation/theme/baseline.ts', code: 'import { SYS } from \'./tokens/sys\'' },
    ],
    invalid: [
      {
        filename: 'src/components/card/index.tsx',
        code: 'import { SYS_A11Y } from \'../../foundation/theme/tokens/sys\'',
        errors: [
          { messageId: 'theme' },
        ],
      },
      {
        filename: 'src/components/card/index.tsx',
        code: 'import { baseline } from \'../../foundation/theme/baseline\'',
        errors: [
          { messageId: 'theme' },
        ],
      },
      {
        filename: 'src/components/card/index.tsx',
        code: 'import { SPRING_FAST } from \'../../foundation/motion\'',
        errors: [
          { messageId: 'motion' },
        ],
      },
    ],
  })
})

test('no-prop-destructuring: a component takes its props whole', () => {
  ruleTester().run('no-prop-destructuring', plugin.rules['no-prop-destructuring'], {
    valid: [
      { filename: 'src/components/card/index.tsx', code: 'export function Card(props: CardProps) { return <View /> }' },
      { filename: 'src/components/card/index.tsx', code: 'const cardTheme = ({ label }: { label: string }) => label' },
    ],
    invalid: [
      {
        filename: 'src/components/card/index.tsx',
        code: 'export function Card({ label }: CardProps) { return <View /> }',
        errors: [
          { messageId: 'param' },
        ],
      },
    ],
  })
})
