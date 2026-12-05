/**
 * Runtime correctness rules: `LayoutAnimation` stays behind
 * `layoutAnimationAllowed()`, and every test opens on the manual clock.
 */

import { test } from 'node:test'
import { RuleTester } from 'eslint'
import plugin from './index.mjs'

const languageOptions = { ecmaVersion: 'latest', sourceType: 'module' }
const ruleTester = new RuleTester({ languageOptions })

test('layout-animation-guard: LayoutAnimation stays behind layoutAnimationAllowed()', () => {
  ruleTester.run('layout-animation-guard', plugin.rules['layout-animation-guard'], {
    valid: [
      {
        filename: 'src/components/list/expand-group.tsx',
        code: 'export function f() { if (layoutAnimationAllowed()) { LayoutAnimation.configureNext(config) } }',
      },
    ],
    invalid: [
      {
        filename: 'src/components/list/expand-group.tsx',
        code: 'export function f() { LayoutAnimation.configureNext(config) }',
        errors: [
          { messageId: 'unguarded' },
        ],
      },
    ],
  })
})

test('manual-clock: every test opens its app on the manual clock', () => {
  ruleTester.run('manual-clock', plugin.rules['manual-clock'], {
    valid: [
      { filename: 'tests/library.test.tsx', code: 'open(\'./fixtures/library.tsx\', { clock: {} })' },
      { filename: 'tests/library.test.tsx', code: 'open(FIXTURE, OPTIONS)' },
      { filename: 'playgrounds/buttons/buttons.test.tsx', code: 'openPlayground(\'./App.tsx\', { view: \'size\' })' },
    ],
    invalid: [
      {
        filename: 'tests/library.test.tsx',
        code: 'open(\'./fixtures/library.tsx\')',
        errors: [
          { messageId: 'missing' },
        ],
      },
      {
        filename: 'tests/library.test.tsx',
        code: 'open(\'./fixtures/library.tsx\', { platform: \'macos\' })',
        errors: [
          { messageId: 'noClock' },
        ],
      },
    ],
  })
})
