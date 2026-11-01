// Vitest globalSetup: runs the static layout guard before the suite.
//
// `tools/test-par.sh` runs `check-structure.mjs` itself; `pnpm test` (Vitest)
// would otherwise schedule the nsh suites with no structural gate at all. The
// guard is text-based and takes ~30ms, so paying it once per run is cheap.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const GUARD = fileURLToPath(new URL('./check-structure.mjs', import.meta.url))

export default function checkStructure() {
  execFileSync(process.execPath, [GUARD], { stdio: 'inherit' })
}
