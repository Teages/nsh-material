# @teages/vitest-native-shell

Run the Vitest CLI with nsh's QuickJS runtime as the execution pool. Vitest
keeps everything it is good at — reporters, watch, `-t`, CI exit codes — and
nsh executes the tests, so specs can drive the real app with `nsh/test`'s
`open()` while using Vitest's full API (`describe` / `it` / `expect.soft` /
`expect.poll` / fake timers / inline snapshots / `vi.*` / `test.each` / retry).

```ts
import { nshPool } from '@teages/vitest-native-shell'
// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    pool: nshPool({ root: import.meta.dirname }),
    include: ['**/*.spec.{ts,tsx}'],
  },
})
```

```sh
vitest run            # once, CI exit code
vitest -t "counts"    # name filter (a rerun of exactly the matching tests)
vitest                # watch: a change reruns only the changed file's specs
```

## How one run goes

1. Vitest sends the pool a `run` request (the files and, via the serialized
   config, the `-t` pattern).
2. The pool generates a boot file into the app root
   (`__vitest_boot_<hash>.test.ts`) naming those specs as static `import()`s —
   nsh's bundler makes a chunk per `import()`, which is what replaces the
   module runner of a normal Vitest worker — then spawns
   `nsh test <boot> --junit <tmp>`.
3. Inside the VM, `src/worker/runner.ts` installs the worker state Vitest's
   runner expects and runs the specs with Vitest's own `TestRunner` +
   `startTests`.
4. The runner reports the projected result tree to the pool over stdout/stderr
   (marked, chunked lines); the pool rebuilds Vitest's task tree
   (`./src/node/task-utils.ts`) and feeds it back through the pool's RPC
   channel. The junit report is the fallback for runs where the boot itself
   crashed.
5. The boot file is removed; Vitest prints the results.

The approach is documented end to end in the experiments repo this was ported
from (`~/projects/nsh-test`, `ROUTE-C.md`).

## Conventions and limits

- Specs are vitest-style files (`*.spec.ts`). nsh's own `*.test.ts` files stay
  with `nsh test` (a spec's `test()` calls are Vitest's, not `nsh/test`'s).
- In a spec, `open()` paths resolve against the **app root** (the boot file
  lives there while it runs).
- Tests' `console.log/info/debug` and `warn/error` are captured and shown
  through Vitest's reporters (not attributed to individual tests — results
  arrive per file). Other console methods (`trace`, `table`, …) are not
  captured.
- `vi.mock` is a no-op: nsh's bundler resolves imports at build time.
  File snapshots need the `fs` capability (`nsh.json` `capabilities`); inline
  snapshots work.
- Results arrive once per file (not streamed per test); error stacks point at
  the QuickJS bundle (`bundle.js:LINE:COL`).
- `collect` (as in `vitest list`) runs the tests: nsh has no collect-only mode.
- Generated files are removed after every run; `stop()` sweeps leftovers of
  cancelled or crashed runs (the boot in the app root, its junit side file and
  `nsh`'s entry artifact in `.nsh/test/`).
- **Pinned to vitest 5.1.0**: `src/worker/runner.ts` imports the internal
  `dist/chunks/run.*.js` (for `startTests`), and `src/node/task-utils.ts`
  vendors that version's task utilities. The vendored copy and the import path
  are the two things to revisit on a vitest upgrade.

## Files

```
src/node/index.ts        nshPool(): the test.pool value
src/node/worker.ts       the in-process pool worker (spawn, parse, report)
src/node/boot.ts         boot file generation
src/node/junit.ts        minimal junit reader (fallback channel)
src/node/task-utils.ts   task-tree utilities vendored from vitest 5.1.0
src/worker/runner.ts     the QuickJS-side runner (runs inside `nsh test`)
```
