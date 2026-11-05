// Vitest CLI on Node, tests executed by nsh's QuickJS runtime
// (`@teages/vitest-native-shell`). This root config only wires the projects —
// one per test-owning package, each with its own `vitest.config.ts`:
//
//   packages/native-shell-material  the component library's own suite, driving
//                                   its own fixtures; never opens the catalog app
//   playground                      the catalog app's suite: the shell, the
//                                   registry, the per-section smoke walks and
//                                   the page-level demo coverage
//
// Each project's pool anchors at its own package directory (the pool's
// generated boot file lives there), so specs' `open()` paths are
// package-relative and the projects run — and fail — independently.
// `vitest run` runs both; `--project native-shell-material` / `--project
// playground` runs one.
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['packages/*', 'playground'],
  },
})
