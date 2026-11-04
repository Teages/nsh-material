// `@teages/vitest-native-shell`: run Vitest's CLI with nsh's QuickJS runtime
// as the execution pool. Zero dependencies; requires the `nsh` CLI on PATH.
//
//   // vitest.config.ts
//   import { defineConfig } from "vitest/config";
//   import { nshPool } from "@teages/vitest-native-shell";
//
//   export default defineConfig({
//     test: {
//       pool: nshPool({ root: import.meta.dirname }),
//       include: ["**/*.spec.{ts,tsx}"],   // vitest-style specs; `*.test.ts` stays nsh-native
//     },
//   });
//
// How one `run` request executes (see `./worker.ts`): a boot file naming the
// request's specs is generated into the app root, `nsh test <boot> --junit`
// runs them with Vitest's own runner inside nsh's QuickJS VM, and the runner's
// result tree is rebuilt here and reported to the CLI through the pool's RPC
// channel — reporters, watch, `-t` and exit codes all stay Vitest's own.
import type { PoolRunnerInitializer } from 'vitest/node'
import { NshPoolWorker } from './worker.ts'

export interface NshPoolOptions {
  /** The nsh app root (where `nsh.json` lives). */
  root: string
  /** The nsh CLI to spawn (default `"nsh"`). */
  nshCommand?: string
  /** Kill a run after this long (default 10 minutes). */
  timeoutMs?: number
}

/** The `test.pool` value wiring Vitest's CLI to nsh. */
export function nshPool(options: NshPoolOptions): PoolRunnerInitializer {
  return {
    name: 'nsh',
    createPoolWorker: poolOptions =>
      new NshPoolWorker({
        root: options.root,
        nshCommand: options.nshCommand,
        timeoutMs: options.timeoutMs,
        project: poolOptions.project,
      }) as any,
  }
}

export { parseJunit } from './junit.ts'
export { NshPoolWorker } from './worker.ts'
