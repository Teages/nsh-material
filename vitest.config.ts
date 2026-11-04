// Vitest CLI on Node, tests executed by nsh's QuickJS runtime
// (`@teages/vitest-native-shell`): `vitest run` / `vitest` (watch) /
// `vitest -t <pattern>` all work; see `packages/vitest-native-shell/README.md`.
//
// Two projects, one per owner of the tests — `vitest run` runs both, and
// `--project library` / `--project playground` runs one:
//
//   library     the component library's own suite (packages/*/tests), driving
//               its own fixtures; never opens the catalog app
//   playground  the catalog app's suite (playground/tests): the shell, the
//               registry, the per-section smoke walks and the page-level demo
//               coverage
//
// Both projects share the `nsh` pool below (one boot file per run request, so
// two projects running at once never collide).
//
// Specs are vitest-style `*.spec.ts(x)`; in their `open()` calls, app paths
// resolve against this repo root (the pool's generated boot file lives here).
import { defineConfig } from 'vitest/config'
import { nshPool } from './packages/vitest-native-shell/src/node/index.ts'

export default defineConfig({
  test: {
    pool: nshPool({ root: import.meta.dirname }),
    projects: [
      {
        extends: true,
        test: {
          name: 'library',
          include: ['packages/*/tests/**/*.spec.{ts,tsx}'],
        },
      },
      {
        extends: true,
        test: {
          name: 'playground',
          include: ['playground/tests/**/*.spec.{ts,tsx}'],
        },
      },
    ],
  },
})
