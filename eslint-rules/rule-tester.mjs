/**
 * The RuleTester the specs share. It parses with the TypeScript parser the
 * repo lints with (resolved through `@antfu/eslint-config`, its only
 * dependent), so a spec can write the syntax a rule guards: `as unknown as`, a
 * type annotation, or JSX.
 */

import { createRequire } from 'node:module'
import path from 'node:path'
import { Linter, RuleTester } from 'eslint'

const require = createRequire(import.meta.url)

/** The parser `@antfu/eslint-config` brings, resolved through that package. */
const fromAntfu = path.dirname(require.resolve('@antfu/eslint-config'))
const parser = require(require.resolve('@typescript-eslint/parser', {
  paths: [fromAntfu],
}))

export const languageOptions = {
  ecmaVersion: 'latest',
  sourceType: 'module',
  parser,
  parserOptions: {
    ecmaFeatures: { jsx: true },
  },
}

export function ruleTester() {
  return new RuleTester({ languageOptions })
}

/**
 * Lint one snippet with one plugin rule registered under the name the repo
 * config uses, so a spec can exercise a reasoned `eslint-disable` (the
 * RuleTester names the rule `rule-to-test/<name>`, which no disable matches).
 */
export function lintRule(name, rule, code, filename, options = []) {
  return new Linter().verify(code, [
    {
      files: ['**/*.{ts,tsx,mjs}'],
      plugins: {
        'nsh-material': {
          rules: { [name]: rule },
        },
      },
      rules: {
        [`nsh-material/${name}`]: ['error', ...options],
      },
      languageOptions,
    },
  ], { filename })
}
