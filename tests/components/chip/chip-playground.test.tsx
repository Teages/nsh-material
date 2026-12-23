/**
 * Chip — the prop combinations, driven through the chips playground.
 *
 * The playground's knobs are the Chip's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=variant&removable=true`) rather than a fixture row. What is asserted
 * is the component's: press routing per variant, the selection cycle, the
 * remove control's own path, the `disabled` gate over every variant and the
 * remove control, the role a variant's press leaves (the checkbox / radio /
 * button split per selection model), the two-action split and the platform
 * press branches. `./chip.test.tsx` keeps what the playground cannot hold: a
 * chip with no press action at all (its knobs always wire `onPress`), the
 * element slots, the keyboard paths and the pure shape/appearance resolvers.
 * The playground's own wiring is `playgrounds/chips/chips.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = [
  'assist',
  'filter',
  'input',
  'suggestion',
] as const
const SELECTABLE = ['filter', 'input'] as const
/** The role a variant's pressable body leaves (the selectable sets vs the action sets). */
const ROLE = {
  assist: 'button',
  filter: 'checkbox',
  input: 'checkbox',
  suggestion: 'button',
} as const

function openChips(
  params: { view?: string } & Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('chips', params, options)
}

/** The instances the playground reported a callback from, in order. */
function reported(app: App, name: string): (string | undefined)[] {
  return events(app, name).map(event => event.instance)
}

test('every variant: a press lands on its own instance', async () => {
  const app = await openChips({ view: 'variant' })
  for (const variant of VARIANTS)
    await app.press(`id:subject-${variant}`)
  expect(reported(app, 'onPress')).toEqual([...VARIANTS])
})

test('the selectable sets: a press toggles the chip\'s own checked state', async () => {
  for (const variant of SELECTABLE) {
    const app = await openChips({ variant })
    const checked = () => app.accessibility('id:subject')?.checked
    expect(checked()).toBe('false')
    await app.press('id:subject')
    expect(checked()).toBe('true')
    await app.press('id:subject')
    expect(checked()).toBe('false')
  }
  // The name-icon filter shares the toggle (its leading slot swaps to the check).
  const icon = await openChips({ variant: 'filter', icon: 'star' })
  await icon.press('id:subject')
  expect(icon.accessibility('id:subject')?.checked).toBe('true')
})

test('the remove control: every variant reports onDelete and never the body\'s onPress', async () => {
  const app = await openChips({ view: 'variant', removable: true })
  for (const variant of VARIANTS)
    await app.press(`id:subject-${variant}-delete`)
  expect(reported(app, 'onDelete')).toEqual([...VARIANTS])
  expect(events(app, 'onPress')).toEqual([])
  // The body is its own action: it presses without removing.
  for (const variant of VARIANTS)
    await app.press(`id:subject-${variant}`)
  expect(reported(app, 'onPress')).toEqual([...VARIANTS])
  expect(reported(app, 'onDelete')).toEqual([...VARIANTS])
  // Each press of the control is one removal.
  await app.press('id:subject-input-delete')
  await app.press('id:subject-input-delete')
  expect(events(app, 'onDelete')).toHaveLength(VARIANTS.length + 2)
})

test('hit slop: a press outside the remove glyph inside its 48dp target deletes without pressing the body', async () => {
  const app = await openChips({ variant: 'filter', removable: true })
  // The remove glyph is 18×18dp, grown to its 48dp target by a 15dp hitSlop;
  // the expressive filter chip's 88dp minimum width keeps the two targets
  // clear. A press 6dp above the glyph's top edge is outside the drawn box
  // but inside the slop: it reaches onDelete only.
  await app.press('id:subject-delete', {
    position: { x: 9, y: -6 },
  })
  expect(events(app, 'onDelete')).toHaveLength(1)
  expect(events(app, 'onPress')).toEqual([])
  // The body still reaches onPress, with no removal from its press.
  await app.press('id:subject')
  expect(events(app, 'onPress')).toHaveLength(1)
  expect(events(app, 'onDelete')).toHaveLength(1)
})

test('a11y: the selectable sets are checkboxes and the action sets are buttons', async () => {
  for (const variant of VARIANTS) {
    const app = await openChips({ variant, label: 'On sale' })
    const role = ROLE[variant]
    const other = role === 'checkbox'
      ? 'button'
      : 'checkbox'
    expect(app.count(`role:${role}[On sale]`)).toBe(1)
    expect(app.count(`role:${other}[On sale]`)).toBe(0)
  }
  // A disabled selected filter is still a checkbox, unavailable.
  const off = await openChips({
    variant: 'filter',
    label: 'Off filter',
    selected: true,
    disabled: true,
  })
  expect(off.count('role:checkbox[Off filter]')).toBe(1)
  expect(off.enabled('id:subject')).toBe(false)
})

test('a11y: a two-action chip is two elements — the body checkbox and its own Remove button', async () => {
  const app = await openChips({ variant: 'input', label: 'ada@example.com', removable: true })
  expect(app.count('role:checkbox[ada@example.com]')).toBe(1)
  expect(app.count('role:button[Remove ada@example.com]')).toBe(1)
})

test('a11y: a single-select group is a radio group — only the selectable sets become radios', async () => {
  // chips/accessibility.md §Labeling elements: "single-select chips … should use a Radio button
  // role". The group declares the model; an assist or suggestion chip in it stays a button.
  for (const variant of VARIANTS) {
    const app = await openChips({
      group: 'group',
      variant,
      label: 'Size',
      selectionMode: 'single',
    })
    const role = ROLE[variant] === 'checkbox'
      ? 'radio'
      : 'button'
    const other = role === 'radio'
      ? 'checkbox'
      : 'radio'
    // Addressed by role alone: the group's name is the label knob's text, which its first chip shares.
    expect(app.count('role:radiogroup')).toBe(1)
    expect(app.count(`role:${role}[Size 2]`)).toBe(1)
    expect(app.count(`role:${other}[Size 2]`)).toBe(0)
  }
})

test('a11y: the default group keeps the checkbox model — a group of checkboxes, never a radio group', async () => {
  const app = await openChips({ group: 'group', variant: 'filter', label: 'Size' })
  expect(app.count('role:radiogroup')).toBe(0)
  expect(app.count('role:radio[Size 2]')).toBe(0)
  expect(app.count('role:checkbox[Size 2]')).toBe(1)
})

test('disabled gates every variant and the remove control with them', async () => {
  const app = await openChips({ view: 'variant', disabled: true })
  for (const variant of VARIANTS) {
    expect(app.enabled(`id:subject-${variant}`)).toBe(false)
    await expect(() => app.press(`id:subject-${variant}`)).rejects.toThrow()
  }
  expect(events(app)).toEqual([])
  const removable = await openChips({ view: 'variant', removable: true, disabled: true })
  for (const variant of VARIANTS) {
    expect(removable.enabled(`id:subject-${variant}-delete`)).toBe(false)
    await expect(() => removable.press(`id:subject-${variant}-delete`)).rejects.toThrow()
  }
  expect(events(removable)).toEqual([])
})

test('platforms: android and web both press every variant, the remove action and the hover path only on web', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openChips({ view: 'variant' }, { platform })
    for (const variant of VARIANTS)
      await app.press(`id:subject-${variant}`)
    expect(reported(app, 'onPress')).toEqual([...VARIANTS])
  }
  const web = await openChips({ variant: 'input', removable: true }, { platform: 'web' })
  await web.press('id:subject-delete')
  expect(events(web, 'onDelete')).toHaveLength(1)
  // The hover path (state layer + ink origin tracking) must not throw.
  await web.hover('id:subject')
})
