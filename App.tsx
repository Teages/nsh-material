/**
 * MD3 Expressive catalog — the app's entry stub.
 *
 * The nsh toolchain resolves the app entry next to the root `nsh.json`
 * (`nsh test` walks up from a test file to the nearest `nsh.json`/`App.tsx`),
 * so this file must stay at the repo root even though the app itself lives
 * in the `playground/` workspace package (its `src/`: shell, registry,
 * entries, pages). It only forwards to the real entry there.
 */

import './playground/src/App'
