/**
 * Example screenshots: one native PNG per playground example, the row of the
 * subject the example sweeps. On demand only, like `playgrounds.test.tsx`:
 * `nsh test tools/screenshots/examples.test.tsx --target macos`.
 *
 * References:
 * - .agents/skills/material-design/references/ (the pages each entry follows)
 */

import { open, test } from 'nsh/test'
import { ALL_ENTRIES } from '../../playgrounds/registry'

for (const entry of ALL_ENTRIES) {
  for (const example of entry.examples) {
    test(`example screenshot: ${entry.id} / ${example.id}`, async () => {
      const app = await open(`../../playgrounds/${entry.id}/App.tsx`, {
        clock: {},
        width: 1200,
        height: 900,
        host: {
          params: { view: example.id },
        },
      })
      await app.screenshot(`artifacts/screenshots/${entry.section}-${entry.id}-${example.id}.png`)
    }, 120_000)
  }
}
