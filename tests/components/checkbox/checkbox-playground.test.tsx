/**
 * Checkbox — the prop combinations, driven through the checkbox playground.
 *
 * The playground's knobs are the Checkbox's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=states&disabled=true`) rather than a fixture row. What is asserted is
 * the component's: the tri-state press cycle (the error set is visual only), the
 * disabled gate on all three selection states, the label as the row's target,
 * the mark branch the rounded strokes pick, and the platform press branches. The
 * playground's own wiring is `playgrounds/checkbox/checkbox.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { hasView } from '../../layout-query'
import { events, openPlayground } from '../../playground'

const STATES = ['unchecked', 'mixed', 'checked'] as const

function openCheckbox(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('checkbox', params, options)
}

/** Every state the subject asked the caller for, in order. */
function reported(app: App): (boolean | undefined)[] {
  return events(app, 'onChange').map(event => event.detail as boolean)
}

test('the tri-state cycle: a press reports the next state, from unchecked and from mixed', async () => {
  const plain = await openCheckbox()
  expect(plain.accessibility('id:subject')?.checked).toBe('false')
  await plain.press('id:subject')
  await plain.press('id:subject')
  expect(reported(plain)).toEqual([true, false])

  // The mixed box starts in the third selection state and selects all.
  const mixed = await openCheckbox({ checked: 'mixed' })
  expect(mixed.accessibility('id:subject')?.checked).toBe('mixed')
  await mixed.press('id:subject')
  await mixed.press('id:subject')
  expect(reported(mixed)).toEqual([true, false])
})

test('error is visual only: every selection state under the error set still toggles', async () => {
  const app = await openCheckbox({ view: 'states', error: true })
  for (const state of STATES)
    await app.press(`id:subject-${state}`)
  expect(events(app, 'onChange').map(event => [event.instance, event.detail])).toEqual([
    ['unchecked', true],
    ['mixed', true],
    ['checked', false],
  ])
})

test('disabled gates every selection state: no press and no report', async () => {
  const app = await openCheckbox({ view: 'states', disabled: true })
  for (const state of STATES) {
    expect(app.enabled(`id:subject-${state}`)).toBe(false)
    await expect(() => app.press(`id:subject-${state}`)).rejects.toThrow()
  }
  expect(events(app)).toEqual([])
})

test('the label is the row\'s target in every selection state, and a disabled row rejects it', async () => {
  // One control for the row: the 18dp box inside it is not a second stop.
  const plain = await openCheckbox({ label: 'Accept terms' })
  expect(plain.count('role:checkbox[Accept terms]')).toBe(1)
  await plain.press('text:Accept terms')
  await plain.press('role:checkbox[Accept terms]')
  expect(reported(plain)).toEqual([true, false])

  // The hub: a mixed row selects all from its label too.
  const mixed = await openCheckbox({ label: 'Accept terms', checked: 'mixed' })
  await mixed.press('text:Accept terms')
  expect(reported(mixed)).toEqual([true])

  const locked = await openCheckbox({ label: 'Accept terms', disabled: true })
  expect(locked.count('role:checkbox[Accept terms]')).toBe(1)
  expect(locked.enabled('role:checkbox[Accept terms]')).toBe(false)
  await expect(() => locked.press('text:Accept terms')).rejects.toThrow()
  expect(events(locked)).toEqual([])
})

test('rounded strokes: the knob swaps the mark branch in every state, and the box still toggles', async () => {
  // The mark branches carry `-mark-icon` / `-mark-canvas` testIDs — a Canvas
  // mark renders no text, so structural presence IS the branch evidence here.
  // A checked-out mark is scaled to zero, which 0.12's drawn selectors treat
  // as off screen; the layout tree still lists the mounted branch.
  const example = await openCheckbox({ view: 'rounded-strokes' })
  expect(hasView(example, 'subject-off-mark-icon')).toBe(true)
  expect(hasView(example, 'subject-off-mark-canvas')).toBe(false)
  expect(hasView(example, 'subject-on-mark-canvas')).toBe(true)
  expect(hasView(example, 'subject-on-mark-icon')).toBe(false)
  // The treatment is visual only: the rounded box toggles like any other and
  // keeps its Canvas mark across the toggle.
  await example.press('id:subject-on')
  expect(reported(example)).toEqual([true])
  expect(hasView(example, 'subject-on-mark-canvas')).toBe(true)

  // …and the round-ended dash of a mixed box is the same branch.
  for (const state of STATES) {
    const app = await openCheckbox({ checked: state, roundedStrokes: true })
    expect(hasView(app, 'subject-mark-canvas')).toBe(true)
    expect(hasView(app, 'subject-mark-icon')).toBe(false)
  }
})

test('platform branches: android and web press every state of the error set and hover it', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openCheckbox({ view: 'states', error: true }, { platform })
    for (const state of STATES)
      await app.press(`id:subject-${state}`)
    expect(reported(app)).toEqual([true, true, false])
    // The hover + interaction-signal paths (state layer + outline swap) must
    // not throw; a phone has no pointer, so only the web run hovers.
    if (platform === 'web') {
      await app.hover('id:subject-unchecked')
      await app.hover('id:subject-mixed')
    }
  }
})
