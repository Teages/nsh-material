import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { defineConfig } from 'vitest/config'

const RUNNER = pathToFileURL(fileURLToPath(new URL('./tools/nsh-junit.mjs', import.meta.url))).href

/**
 * Runs the `nsh test` suite under Vitest's own `forks` pool.
 *
 * `nsh/test` is served by the native engine of `nsh test` only, so a Vitest
 * worker cannot execute a `.test.tsx` file itself. This plugin replaces each
 * nsh test module with a bridge: the worker spawns `nsh test <file> --junit`
 * (one engine process per file, on the pool's worker), then registers every
 * `<testcase>` as a Vitest test. Sources, names, skips and failure stacks all
 * come from nsh; Vitest owns scheduling, the reporter, watch mode and exit
 * codes. `tools/test-par.sh` stays the no-Node parallel runner.
 */
function nshTestBridge() {
  return {
    name: 'nsh-test-bridge',
    enforce: 'pre',
    load(id) {
      const file = id.split('?')[0]
      if (!/\.test\.tsx?$/.test(file))
        return
      return {
        code: `
import { test } from 'vitest'
import { runNshFile } from ${JSON.stringify(RUNNER)}

const file = ${JSON.stringify(file)}
const result = await runNshFile(file, { cwd: ${JSON.stringify(process.cwd())} })

if (result.tests.length === 0) {
  test(file, () => {
    throw new Error('nsh test reported no results' + (result.fileErrors[0] ? ': ' + result.fileErrors[0].message : ''))
  })
}

for (const t of result.tests) {
  if (t.status === 'skipped') {
    test.skip(t.name)
  }
  else if (t.status === 'todo') {
    test.todo(t.name)
  }
  else {
    test(t.name, { timeout: 300_000 }, () => {
      if (t.status === 'failed') {
        const error = new Error(t.message)
        // nsh's stack carries the test-file frame (and its code frame).
        if (t.detail)
          error.stack = t.detail
        throw error
      }
    })
  }
}
`,
        map: null,
      }
    },
  }
}

export default defineConfig({
  plugins: [
    nshTestBridge(),
  ],
  // Bridge modules are plain ESM; nsh does the TSX compilation, so Vite's
  // transform has nothing to do (and must not read .nsh/tsconfig.json).
  oxc: false,
  test: {
    // Same static layout guard `tools/test-par.sh` runs first: gate the Vitest
    // path too, so `pnpm test` cannot go green on a broken layout (~30ms).
    globalSetup: ['./tools/vitest-global-setup.mjs'],
    include: ['**/*.test.tsx', '**/*.test.ts'],
    exclude: [
      '**/node_modules/**',
      '.nsh/**',
      '.agents/**',
      'artifacts/**',
      'target/**',
    ],
    pool: 'forks',
    // Matches tools/test-par.sh's default; the longest file (library.test.tsx)
    // floors the run at ~56s.
    maxWorkers: 8,
    minWorkers: 1,
  },
})
