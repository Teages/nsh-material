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
