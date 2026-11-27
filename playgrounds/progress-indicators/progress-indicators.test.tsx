/**
 * Progress indicators playground tests: the wiring of its `render` — the subject's
 * test id, the form the `kind` knob mounts, the determinate/indeterminate busy
 * state and the size the ring lays out at. The indicators' animation, geometry
 * and colours are the library's suite.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('the looping form is busy; the value-driven one is not', async () => {
  const looping = await openPlayground('./App.tsx')
  expect(looping.accessibility('id:subject')?.busy).toBe(true)
  const frozen = await openPlayground('./App.tsx', { determinate: true, value: 0.5 })
  expect(frozen.accessibility('id:subject')?.busy).toBe(false)
})

test('the kind knob mounts the form the subject lays out as', async () => {
  const bar = await openPlayground('./App.tsx', { barHeight: 12 })
  expect(bar.layout('id:subject')?.height).toBe(12)
  const ring = await openPlayground('./App.tsx', { kind: 'circular-wavy' })
  expect(ring.layout('id:subject')?.width).toBe(48)
  expect(ring.layout('id:subject')?.height).toBe(48)
})

test('the ring size knob is the edge the subject lays out at', async () => {
  const app = await openPlayground('./App.tsx', { kind: 'circular', size: 96 })
  expect(app.layout('id:subject')?.width).toBe(96)
  expect(app.layout('id:subject')?.height).toBe(96)
})
