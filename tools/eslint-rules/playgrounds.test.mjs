/**
 * Playground rules: a playground imports no sibling entry, `entry.ts` uses
 * type-only imports, and the subject stays inside `render` carrying `ctx.testID`.
 */

import process from 'node:process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { RuleTester } from 'eslint'
import plugin from './playgrounds.mjs'

// These rules resolve a spec's `filename` and its imports against the repo tree
// on disk, from RuleTester's cwd (the process's): start from the repo root
// wherever `node --test` does (`pnpm --filter` starts in `tools/eslint-rules/`).
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))

const languageOptions = {
  ecmaVersion: 'latest',
  sourceType: 'module',
  parserOptions: {
    ecmaFeatures: { jsx: true },
  },
}
const ruleTester = new RuleTester({ languageOptions })

test('no-sibling-entry-imports: a playground imports its own directory, the kit and the registry only', () => {
  ruleTester.run('no-sibling-entry-imports', plugin.rules['no-sibling-entry-imports'], {
    valid: [
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: 'import { Button } from \'nsh-material\'\nimport { definePlayground } from \'../kit\'\nimport { entry } from \'./entry\'\nimport { findEntry } from \'../registry/index\'',
      },
      {
        filename: 'playgrounds/registry/index.ts',
        code: 'import { entry } from \'../buttons/entry\'',
      },
    ],
    invalid: [
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: 'import { entry } from \'../cards/entry\'',
        errors: [
          {
            messageId: 'sibling',
            data: { spec: '../cards/entry', other: 'cards' },
          },
        ],
      },
    ],
  })
})

test('entry-type-imports: entry.ts carries import type only', () => {
  ruleTester.run('entry-type-imports', plugin.rules['entry-type-imports'], {
    valid: [
      {
        filename: 'playgrounds/buttons/entry.ts',
        code: 'export const entry = { id: \'buttons\' }',
      },
    ],
    invalid: [
      {
        filename: 'playgrounds/buttons/entry.ts',
        code: 'import { choice } from \'../kit\'',
        errors: [
          {
            messageId: 'runtime',
            data: { spec: '../kit' },
          },
        ],
      },
      {
        filename: 'playgrounds/buttons/entry.ts',
        code: 'import { View } from \'nsh\'',
        errors: [
          {
            messageId: 'runtime',
            data: { spec: 'nsh' },
          },
        ],
      },
    ],
  })
})

test('render-scope: the subject is declared inside render, and a knob that seeds a signal remounts', () => {
  ruleTester.run('render-scope', plugin.rules['render-scope'], {
    valid: [
      {
        filename: 'playgrounds/switch/playground.tsx',
        code: [
          'export const playground = definePlayground(entry, {',
          '  knobs: { checked: toggle(false, { remount: true }), label: text(\'Switch\') },',
          '  render: (props, ctx) => {',
          '    const checked = signal(props.checked)',
          '    return <Switch checked={checked()} label={props.label} testID={ctx.testID} />',
          '  },',
          '})',
        ].join('\n'),
      },
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: [
          'const ICONS = [\'none\', \'check\']',
          'export const playground = definePlayground(entry, {',
          '  knobs: { icon: choice(ICONS, \'none\') },',
          '  render: (props) => <Button icon={props.icon} />,',
          '})',
        ].join('\n'),
      },
    ],
    invalid: [
      {
        filename: 'playgrounds/switch/playground.tsx',
        code: [
          'export const playground = definePlayground(entry, {',
          '  knobs: { checked: toggle(false) },',
          '  render: (props, ctx) => {',
          '    const checked = signal(props.checked)',
          '    return <Switch checked={checked()} testID={ctx.testID} />',
          '  },',
          '})',
        ].join('\n'),
        errors: [
          {
            messageId: 'liveSignal',
            data: { name: 'checked' },
          },
        ],
      },
      {
        filename: 'playgrounds/switch/playground.tsx',
        code: [
          'export const playground = definePlayground(entry, {',
          '  knobs: { checked: toggle(false, { remount: true }) },',
          '  render: ({ checked }, ctx) => <Switch checked={checked} testID={ctx.testID} />,',
          '})',
        ].join('\n'),
        errors: [
          { messageId: 'destructured' },
        ],
      },
      {
        filename: 'playgrounds/switch/playground.tsx',
        code: [
          'const runs = signal(0)',
          'export const playground = definePlayground(entry, {',
          '  knobs: {},',
          '  render: (_props, ctx) => <Switch testID={ctx.testID} />,',
          '})',
        ].join('\n'),
        errors: [
          { messageId: 'topSignal' },
        ],
      },
      {
        filename: 'playgrounds/switch/playground.tsx',
        code: [
          'const row = <View />',
          'export const playground = definePlayground(entry, {',
          '  knobs: {},',
          '  render: (_props, ctx) => <Switch testID={ctx.testID} />,',
          '})',
        ].join('\n'),
        errors: [
          { messageId: 'topJsx' },
        ],
      },
    ],
  })
})

test('render-test-id: the subject carries ctx.testID', () => {
  ruleTester.run('render-test-id', plugin.rules['render-test-id'], {
    valid: [
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: 'export const playground = definePlayground(entry, {\n  knobs: {},\n  render: (_props, ctx) => <Button testID={ctx.testID} />,\n})',
      },
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: 'export const playground = definePlayground(entry, {\n  knobs: {},\n  render: (props, ctx) => {\n    const rows = rowsOf(props)\n    return <List testID={ctx.testID}>{rows}</List>\n  },\n})',
      },
    ],
    invalid: [
      {
        filename: 'playgrounds/buttons/playground.tsx',
        code: 'export const playground = definePlayground(entry, {\n  knobs: {},\n  render: (_props, ctx) => <Button onPress={() => ctx.emit(\'onPress\')} />,\n})',
        errors: [
          {
            messageId: 'missing',
            data: { id: 'buttons' },
          },
        ],
      },
    ],
  })
})
