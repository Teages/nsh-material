/**
 * Loading indicator playground tests: the wiring of its `render` — the subject's
 * test id and the knobs the accessibility tree shows (the loop's busy state, the
 * determinate value). The indicator's animation, geometry and colours are the
 * library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('an indeterminate subject is a busy progressbar', async () => {
  const app = await openPlayground('./App.tsx')
  const subject = app.accessibility('id:subject')
  expect(subject?.busy).toBe(true)
})

test('the determinate form is no longer a busy node', async () => {
  const app = await openPlayground('./App.tsx', { determinate: true, progress: 0.5 })
  const subject = app.accessibility('id:subject')
  expect(subject?.role).toBe('progressbar')
  expect(subject?.busy).toBe(false)
})

test('the contained kind is a progressbar in its own right', async () => {
  const app = await openPlayground('./App.tsx', { kind: 'contained', determinate: true })
  expect(app.accessibility('id:subject')?.role).toBe('progressbar')
})

test('the size knob is the footprint the subject lays out at', async () => {
  const app = await openPlayground('./App.tsx', { size: 96 })
  expect(app.layout('id:subject')?.width).toBe(96)
})

test('the kind example gives its two indicators distinct names', async () => {
  const app = await openPlayground('./App.tsx', { view: 'kind' })
  expect(app.accessibility('id:subject-plain')?.name).toBe('Loading indicator')
  expect(app.accessibility('id:subject-contained')?.name).toBe('Contained loading indicator')
})
