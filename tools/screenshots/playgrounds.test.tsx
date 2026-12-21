/**
 * Playground screenshots: one native PNG per playground, its knob view at the
 * entry's defaults, for comparing what the library paints with the pinned
 * design pages by eye.
 *
 * It asserts nothing and is not part of `pnpm test`: run it on demand with
 * `pnpm -C tools/screenshots screenshots` (the macOS host) or
 * `nsh test tools/screenshots --target <host>`
 * and read the PNGs under `artifacts/screenshots/` (gitignored). One test per
 * playground: each opens its own app at 1200×900, the expanded width, and
 * closes with the test.
 *
 * References:
 * - .agents/skills/material-design/references/ (the pages each entry follows)
 */

import { open, test } from 'nsh/test'
import { ALL_ENTRIES } from '../../playgrounds/registry'

for (const entry of ALL_ENTRIES) {
  test(`playground screenshot: ${entry.id}`, async () => {
    const app = await open(`../../playgrounds/${entry.id}/App.tsx`, { clock: {}, width: 1200, height: 900 })
    await app.screenshot(`artifacts/screenshots/${entry.section}-${entry.id}.png`)
  }, 120_000)
}
