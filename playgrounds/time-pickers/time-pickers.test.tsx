/**
 * Time pickers playground tests: the wiring of its `render` — the dial's phase
 * report, the input's change, the switchable's mode toggle and the dialog's
 * confirm. The pickers' own contract (their fields, dial maths, keys) is the
 * library's suite.
 */

import { test } from 'nsh/test'
import { openPlayground } from '../kit/testing'

test('a dial selection reports the phase the picker moves to', async () => {
  const app = await openPlayground('./App.tsx')
  await app.press('id:subject-dial-hour-7')
  await app.waitFor('text:onPhaseChange minute')
})

test('a stepper press reports the change, and the minuteStep knob sets its size', async () => {
  const app = await openPlayground('./App.tsx', { component: 'input', minuteStep: 5 })
  await app.press('id:subject-step-up')
  await app.waitFor('text:onChange 09:35')
})

test('the mode knob opens the switchable picker on its input, whose toggle reports the swap', async () => {
  const app = await openPlayground('./App.tsx', { component: 'switchable', mode: 'input' })
  await app.press('id:subject-toggle')
  await app.waitFor('text:onModeChange dial')
})

test('the modal opens from its trigger and reports its confirm', async () => {
  const app = await openPlayground('./App.tsx', { component: 'dialog' })
  await app.press('id:subject')
  await app.waitFor('id:subject-dialog')
  await app.press('id:subject-dialog-confirm')
  await app.waitFor('text:onConfirm')
})
