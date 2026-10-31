import antfu from '@antfu/eslint-config'

export default antfu({
  // nsh generates `.nsh/` (types, build artifacts); the rest is vendored or
  // machine output. `.gitignore` is respected on top of this.
  ignores: [
    '.nsh/**',
    'artifacts/**',
    'target/**',
    // nsh framework source, vendored as a git submodule: its own repo/lint.
    '.agents/skills/nsh-development/source-code/**',
    // Historical probe scripts, kept for reference only (see AGENTS.md).
    'tools/archive/**',
  ],
}, {
  // Node CLI tooling: process/console/top-level await are the point.
  files: ['tools/**/*.mjs'],
  rules: {
    'antfu/no-top-level-await': 'off',
    'no-console': 'off',
    'node/prefer-global/buffer': 'off',
    'node/prefer-global/process': 'off',
    'style/max-statements-per-line': 'off',
  },
}, {
  // Design-token data is hand-aligned for review, not linted as source.
  files: ['src/foundation/tokens/*.json', 'src/components/*/tokens.json'],
  rules: {
    'antfu/consistent-list-newline': 'off',
    'jsonc/key-spacing': 'off',
    'jsonc/object-curly-newline': 'off',
    'jsonc/object-property-newline': 'off',
    'style/no-multi-spaces': 'off',
  },
})
