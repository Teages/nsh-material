/**
 * Tooltips playground tests: the wiring of its `render` — the subject's test id,
 * the press a controlled tooltip follows, the long press the wrapper takes when
 * the anchor leaves it to the gesture, and the rich content reported back. The
 * tooltips' own placement, motion and semantics are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a controlled tooltip follows the press on its anchor', async () => {
  const app = await openPlayground('./App.tsx', { trigger: 'controlled' })
  expect(app.shows('id:subject')).toBe(true)
  await app.press('id:subject')
  await app.waitFor('text:Loved it')
  await app.press('id:subject')
  await app.waitFor('text:Loved it', { state: 'gone' })
})

test('a gesture-driven tooltip is revealed by holding the anchor', async () => {
  const app = await openPlayground('./App.tsx', { trigger: 'longpress' })
  await app.longPress('id:subject')
  await app.waitFor('text:Loved it')
})

test('a rich action is reported and hides the tooltip it sits in', async () => {
  const app = await openPlayground('./App.tsx', { kind: 'rich', trigger: 'controlled', action: 'undo' })
  await app.press('id:subject')
  await app.waitFor('text:Moved to your archive. Changed your mind?')
  await app.press('id:subject-anchor-action')
  await app.waitFor('text:onDismiss')
  await app.waitFor('text:Moved to your archive. Changed your mind?', { state: 'gone' })
})

test('an inline link is reported and leaves the tooltip up', async () => {
  const app = await openPlayground('./App.tsx', { kind: 'rich', trigger: 'controlled', link: true })
  await app.press('id:subject')
  await app.press('id:subject-anchor-link')
  await app.waitFor('text:onLink')
  expect(app.shows('text:Moved to your archive. Changed your mind?')).toBe(true)
})
