/**
 * Radio button — the prop combinations, driven through the radio-button
 * playground.
 *
 * The playground's knobs are the bare Radio's and the RadioGroup's props, so a
 * combination is an address (`component=group&value=beta`) rather than a fixture
 * row. What is asserted is the components': the single-select cycle with its
 * no-deselect re-press rule, the group's all-options disabled gate, the bare
 * radio reporting every press, the label as the row's target, the group's name
 * where the platform keeps its rows, and the platform press branches. The
 * fixture keeps what this playground cannot hold — the roving-focus keyboard
 * (the bar takes the first Tab stops) and one disabled option among enabled
 * siblings. The playground's own wiring is
 * `playgrounds/radio-button/radio-button.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const OPTIONS = ['alpha', 'beta', 'gamma'] as const

function openRadio(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' | 'macos' } = {},
): Promise<App> {
  return openPlayground('radio-button', params, options)
}

/** Every id the group asked the caller for, in order. */
function selected(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

test('every starting value: a press selects, a re-press of the selected row reports nothing', async () => {
  for (const start of OPTIONS) {
    const app = await openRadio({ component: 'group', value: start })
    expect(app.accessibility(`id:subject-${start}`)?.checked).toBe('true')
    // No-deselect (hub a11y: "Once a radio button is selected, the group can't
    // be deselected"): the selected row is a no-op.
    await app.press(`id:subject-${start}`)
    expect(selected(app)).toEqual([])
    // Every other option moves the value and reports its id.
    const others = OPTIONS.filter(option => option !== start)
    for (const option of others)
      await app.press(`id:subject-${option}`)
    expect(selected(app)).toEqual(others)
  }
})

test('a disabled group: every option rejects its press and reports nothing', async () => {
  const app = await openRadio({ component: 'group', disabled: true })
  for (const option of OPTIONS) {
    expect(app.enabled(`id:subject-${option}`)).toBe(false)
    await expect(() => app.press(`id:subject-${option}`)).rejects.toThrow()
  }
  expect(events(app)).toEqual([])
})

test('bare radio: every press reports, the checked state rides the tree, disabled rejects', async () => {
  const plain = await openRadio()
  expect(plain.accessibility('id:subject')?.checked).toBe('false')
  // The bare contract: every press reports (the single-select no-deselect rule
  // belongs to the group, not the bare control).
  await plain.press('id:subject')
  await plain.press('id:subject')
  expect(events(plain, 'onChange')).toHaveLength(2)

  const preset = await openRadio({ checked: true })
  expect(preset.accessibility('id:subject')?.checked).toBe('true')
  await preset.press('id:subject')
  expect(events(preset, 'onChange')).toHaveLength(1)

  const locked = await openRadio({ disabled: true })
  expect(locked.enabled('id:subject')).toBe(false)
  await expect(() => locked.press('id:subject')).rejects.toThrow()
  expect(events(locked)).toEqual([])
})

test('the label is the row\'s target, and a disabled labelled row rejects it', async () => {
  // One control for the row: the 20dp glyph inside it is not a second stop.
  const app = await openRadio({ label: 'Label plan' })
  expect(app.count('role:radio[Label plan]')).toBe(1)
  // The hub: "A radio button is successfully selected when a person clicks or
  // taps either the radio button icon or the label."
  await app.press('text:Label plan')
  await app.press('role:radio[Label plan]')
  expect(events(app, 'onChange')).toHaveLength(2)

  const locked = await openRadio({ label: 'Label plan', disabled: true })
  expect(locked.count('role:radio[Label plan]')).toBe(1)
  expect(locked.enabled('role:radio[Label plan]')).toBe(false)
  await expect(() => locked.press('text:Label plan')).rejects.toThrow()
  expect(events(locked)).toEqual([])
})

test('the group carries its name where the platform keeps its rows', async () => {
  // Headless defaults to iOS, where nsh's accessibility layer collapses a
  // labeled group (see RadioGroup's `label`); the web run is a platform that
  // expresses the group's accessible name with its rows intact.
  const app = await openRadio({ component: 'group', label: 'Trip plan' }, { platform: 'web' })
  expect(app.count('role:radiogroup[Trip plan]')).toBe(1)
  await app.press('id:subject-beta')
  expect(selected(app)).toEqual(['beta'])
})

test('platform branches: android and web select from the group and from the bare radio', async () => {
  for (const platform of ['android', 'web'] as const) {
    const group = await openRadio({ component: 'group' }, { platform })
    await group.press('id:subject-beta')
    expect(selected(group)).toEqual(['beta'])
    // The hover paths (row state layer + glyph interacted color) must not throw.
    if (platform === 'web')
      await group.hover('id:subject-alpha')

    const bare = await openRadio({}, { platform })
    await bare.press('id:subject')
    expect(events(bare, 'onChange')).toHaveLength(1)
    if (platform === 'web')
      await bare.hover('id:subject')
  }
})
