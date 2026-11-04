import antfu from '@antfu/eslint-config'

export default antfu({
  ignores: [
    '.agents/skills/**/*',
  ],
  gitignore: { recursive: true },
  typescript: true,
}, {
  // Node CLI tooling: process/console/top-level await are the point.
  files: ['tools/**/*.mjs', 'tools/**/*.mts'],
  rules: {
    'antfu/no-top-level-await': 'off',
    'no-console': 'off',
    'node/prefer-global/buffer': 'off',
    'node/prefer-global/process': 'off',
    'style/max-statements-per-line': 'off',
  },
}, {
  // The workspace file only says where the packages are; the pnpm-plugin
  // defaults it wants (trustPolicy, shellEmulator, …) are supply-chain policy
  // for a published workspace, not for this repo's tooling-only root.
  files: ['pnpm-workspace.yaml'],
  rules: {
    'pnpm/yaml-enforce-settings': 'off',
  },
}, {
  // Keep JSX text and its interpolations on one line: splitting them drops
  // the literal space between them ("Level: {n}" would render "Level:n").
  rules: {
    'style/jsx-one-expression-per-line': 'off',
  },
}, {
  // The token tree and its resolvers are the ONLY place a colour may live.
  // A hex literal in a renderer (or in a definition that should read a role)
  // drops that row out of the theme silently, and the headless suite no longer
  // probes rendered colours to catch it (AGENTS.md: never test the wiring).
  files: [
    'packages/*/src/components/**/index.tsx',
    'packages/*/src/components/**/tokens.ts',
    'packages/*/src/components/**/icon-button-tokens.ts',
  ],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
        message: 'Hard-coded colour: read it from the token tree (md.sys.color.* / md.comp.* / colorRef) instead.',
      },
    ],
  },
}, {
  // Foundation design data is hand-aligned for review, not linted as source.
  files: ['packages/*/src/foundation/tokens/*.json'],
  rules: {
    'antfu/consistent-list-newline': 'off',
    'jsonc/key-spacing': 'off',
    'jsonc/object-curly-newline': 'off',
    'jsonc/object-property-newline': 'off',
    'style/no-multi-spaces': 'off',
  },
})
