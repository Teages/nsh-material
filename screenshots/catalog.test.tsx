/**
 * Catalog screenshots: one native PNG per catalog page, for comparing what the
 * library paints with the pinned design pages by eye.
 *
 * It asserts nothing and is not part of `pnpm test`: run it on demand with
 * `pnpm screenshots` (the macOS host) or `nsh test screenshots --target <host>`
 * and read the PNGs under `artifacts/screenshots/` (gitignored).
 *
 * The window is the expanded shell (rail + index column + detail pane), so a
 * section is left by pressing its destination again: the shell returns to that
 * section's index (`closeEntry`), which is what makes the next entry's page a
 * fresh mount worth capturing. One test per section keeps a run inside the
 * per-test timeout and names the section whose capture failed.
 *
 * References:
 * - .agents/skills/material-design/references/ (the pages each entry follows)
 */

import { open, test } from 'nsh/test'

import { entriesOf, SECTIONS } from '../playground/src/registry'

for (const section of SECTIONS) {
  test(`catalog screenshots: ${section.id}`, async () => {
    const app = await open('../playground/App.tsx', { clock: {}, width: 1200, height: 900 })
    const rail = `id:rail-${section.id}`
    await app.press(rail)
    if (app.shows('id:detail-page')) {
      await app.press(rail)
      await app.waitFor('id:detail-page', { state: 'gone' })
    }
    await app.waitFor('id:index-page')
    await app.screenshot(`artifacts/screenshots/${section.id}.png`)

    for (const entry of entriesOf(section.id)) {
      await app.press(`id:entry-${entry.id}`)
      await app.waitFor('id:detail-page')
      await app.screenshot(`artifacts/screenshots/${section.id}-${entry.id}.png`)
      await app.press(rail)
      await app.waitFor('id:detail-page', { state: 'gone' })
    }
  }, 300_000)
}
