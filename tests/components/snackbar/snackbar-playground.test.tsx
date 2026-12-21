/**
 * Snackbar — the playground's caller-side inline feedback. A snackbar that
 * auto-dismisses is transient, so the playground stage keeps a status line
 * under the trigger that names the message while it is shown and restates it
 * once the snackbar is dismissed (accessibility.md: repeat a transient message
 * in place). The component's own dismissal paths are the sibling suites'.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { openPlayground } from '../../playground'

/** The stage status line, when present. */
function status(app: App): string | undefined {
  return app.texts().find(text => text.startsWith('Snackbar '))
}

test('auto-dismissing pill: the stage status names the message, then restates it after dismissal', async () => {
  for (const duration of ['default', 'short'] as const) {
    const app = await openPlayground('snackbar', { duration })
    expect(status(app)).toBeUndefined()
    await app.press('id:subject')
    await app.waitFor('id:subject-pill')
    await app.waitFor('text:Snackbar shown: Draft saved')
    expect(app.shows('id:subject-status')).toBe(true)
    await app.clock!.runFor(4200)
    await app.waitFor('id:subject-pill', { state: 'gone' })
    await app.waitFor('text:Snackbar dismissed: Draft saved')
    expect(status(app)).toBe('Snackbar dismissed: Draft saved')
  }
})

test('auto-dismissing host: the stage status also restates the dismissed message', async () => {
  const app = await openPlayground('snackbar', { kind: 'host', duration: 'short' })
  await app.press('id:subject')
  await app.waitFor('id:subject-host')
  await app.waitFor('text:Snackbar shown: Draft saved')
  await app.clock!.runFor(4200)
  await app.waitFor('text:Snackbar dismissed: Draft saved')
  expect(status(app)).toBe('Snackbar dismissed: Draft saved')
})
