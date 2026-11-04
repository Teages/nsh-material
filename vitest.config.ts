// Vitest CLI on Node, tests executed by nsh's QuickJS runtime
// (`@teages/vitest-native-shell`): `vitest run` / `vitest` (watch) /
// `vitest -t <pattern>` all work; see `packages/vitest-native-shell/README.md`.
//
// Specs are vitest-style `*.spec.ts(x)`; in their `open()` calls, app paths
// resolve against this repo root (the pool's generated boot file lives here).
import { defineConfig } from 'vitest/config'
import { nshPool } from './packages/vitest-native-shell/src/node/index.ts'

export default defineConfig({
  test: {
    pool: nshPool({ root: import.meta.dirname }),
    include: ['packages/*/tests/**/*.spec.{ts,tsx}', 'playground/tests/**/*.spec.{ts,tsx}'],
  },
})
