/**
 * FAB — the prop combinations, driven through the fab and extended-fab
 * playgrounds.
 *
 * The playgrounds' knobs are the FAB's props and their examples sweep one of
 * them with the others held, so a combination is an address (`view=variant`,
 * `view=size&disabled=true`) rather than a fixture row. What is asserted is the
 * component's: press routing per instance, the disabled gate, the icon slots,
 * the extended form's label (and the text-only form), the controlled
 * expand/collapse, the icon-only tooltip and the AnimatedFab's canvas hit
 * area. The playgrounds' own wiring is `playgrounds/fab/fab.test.tsx`'s and
 * `playgrounds/extended-fab/extended-fab.test.tsx`'s.
 */

import type { App } from 'nsh/test'
import { expect, test } from 'nsh/test'

import { events, openPlayground } from '../../playground'

const VARIANTS = [
  'primary',
  'secondary',
  'tertiary',
  'surface',
  'primaryTone',
  'secondaryTone',
  'tertiaryTone',
] as const
const ICON_ONLY_SIZES = ['small', 'regular', 'medium', 'large'] as const
const LABELED_SIZES = ['small', 'medium', 'large'] as const
const ICONS = [
  'none',
  'add',
  'edit',
  'favorite',
  'star',
  'check',
] as const

/** An instance's test id tail: the caption, lowercased (`playgrounds/kit/example.ts`). */
function slug(value: string): string {
  return value.toLowerCase()
}

/** The instances the playground reported a press from, in order. */
function pressed(app: App): (string | undefined)[] {
  return events(app, 'onPress').map(event => event.instance)
}

test('every color style and every size: a press lands on its own instance', async () => {
  const iconOnly = await openPlayground('fab', { view: 'variant' })
  for (const variant of VARIANTS)
    await iconOnly.press(`id:subject-${slug(variant)}`)
  expect(pressed(iconOnly)).toEqual([...VARIANTS])
  // Icon-only forms are labeled by the caller, none of them by a second node.
  expect(iconOnly.count('role:button[Add]')).toBe(VARIANTS.length)

  const labeled = await openPlayground('extended-fab', { view: 'variant' })
  for (const variant of VARIANTS)
    await labeled.press(`id:subject-${slug(variant)}`)
  expect(pressed(labeled)).toEqual([...VARIANTS])

  const sizes = await openPlayground('fab', { view: 'size' })
  for (const size of ICON_ONLY_SIZES)
    await sizes.press(`id:subject-${size}`)
  expect(pressed(sizes)).toEqual([...ICON_ONLY_SIZES])

  const labeledSizes = await openPlayground('extended-fab', { view: 'size' })
  for (const size of LABELED_SIZES)
    await labeledSizes.press(`id:subject-${size}`)
  expect(pressed(labeledSizes)).toEqual([...LABELED_SIZES])
})

test('the animated FAB presses through its canvas container in both silhouettes', async () => {
  const app = await openPlayground('fab', { view: 'shape' })
  // The AnimatedFab is named by its caller too, one node per instance.
  expect(app.count('role:button[Animated FAB]')).toBe(2)
  expect(app.enabled('id:subject-circle')).toBe(true)
  await app.press('id:subject-circle')
  await app.press('id:subject-cookie')
  await app.press('id:subject-cookie')
  expect(pressed(app)).toEqual(['circle', 'cookie', 'cookie'])
})

test('the icon slot: every icon renders and presses, an absent one leaves the text-only form', async () => {
  // Icon-only: the icon is the only content, so a name that failed to resolve
  // would still press — what the live flips pin is that the subject survives
  // every icon value (the slot is rebuilt, not unmounted).
  const app = await openPlayground('fab')
  await app.press('id:expand')
  await app.waitFor('id:panel')
  for (const icon of [
    'add',
    'edit',
    'favorite',
    'star',
    'settings',
  ]) {
    await app.press(`id:knob-icon-${icon}`)
    await app.press('id:subject')
  }
  expect(pressed(app)).toHaveLength(5)

  // Labeled: the label carries the form, and `none` drops the icon slot
  // (the hub's extended FAB does not require an icon).
  const labeled = await openPlayground('extended-fab', { view: 'icon' })
  for (const icon of ICONS)
    await labeled.press(`id:subject-${icon}`)
  expect(pressed(labeled)).toEqual([...ICONS])
  expect(labeled.texts().filter(text => text === 'Create')).toHaveLength(ICONS.length)
})

test('disabled gates every style, size, icon and the animated form; a live flip releases it', async () => {
  const cases = [
    {
      entry: 'fab',
      view: 'variant',
      slugs: VARIANTS.map(slug),
    },
    { entry: 'fab', view: 'size', slugs: ICON_ONLY_SIZES },
    {
      entry: 'fab',
      view: 'shape',
      slugs: ['circle', 'cookie'],
    },
    {
      entry: 'extended-fab',
      view: 'variant',
      slugs: VARIANTS.map(slug),
    },
    { entry: 'extended-fab', view: 'size', slugs: LABELED_SIZES },
    { entry: 'extended-fab', view: 'icon', slugs: ICONS },
  ] as const
  for (const { entry, view, slugs } of cases) {
    const app = await openPlayground(entry, { view, disabled: true })
    for (const slug of slugs) {
      expect(app.enabled(`id:subject-${slug}`)).toBe(false)
      await expect(() => app.press(`id:subject-${slug}`)).rejects.toThrow()
    }
    expect(pressed(app)).toEqual([])
  }

  const app = await openPlayground('fab')
  await app.press('id:subject')
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-disabled')
  expect(app.enabled('id:subject')).toBe(false)
  await expect(() => app.press('id:subject')).rejects.toThrow()
  expect(pressed(app)).toHaveLength(1)
})

test('expanded: the controlled flip collapses the label and keeps the one button named', async () => {
  const app = await openPlayground('extended-fab')
  expect(app.texts()).toContain('Create')
  expect(app.count('role:button[Create]')).toBe(1)
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-expanded-false')
  // The label fades on fast effects, then unmounts (androidx drops it once
  // fully collapsed); the manual clock does not advance during waitFor.
  await app.clock!.runFor(400)
  expect(app.texts()).not.toContain('Create')
  expect(app.count('role:button[Create]')).toBe(1)
  await app.press('id:knob-expanded-true')
  expect(app.texts()).toContain('Create')
})

test('extended FAB: a held press after hover paints the pressed layer, not the hover layer', async () => {
  const app = await openPlayground('extended-fab', {}, { platform: 'web' })
  await app.hover('id:subject')
  const hovered = app.viewStyle('id:subject')?.backgroundColor
  await app.dragAndHold('id:subject', { x: 0, y: 0 }, { hold: 140 })
  const pressed = app.viewStyle('id:subject')?.backgroundColor
  await app.drop()
  expect(hovered).toBeTruthy()
  expect(pressed).toBeTruthy()
  expect(pressed).not.toBe(hovered)
})

test('the expanded example: the collapsed square drops the label, the others keep it', async () => {
  const app = await openPlayground('extended-fab', { view: 'expanded' })
  expect(app.shows('id:subject-off')).toBe(true)
  expect(app.shows('id:subject-on')).toBe(true)
  // One label per expanded instance; the collapsed one carries none.
  expect(app.texts().filter(text => text === 'Create')).toHaveLength(2)
})

test('icon-only: hover reveals the caller label as a tooltip and the press stays on the button', async () => {
  const app = await openPlayground('fab', {}, { platform: 'web' })
  expect(app.texts()).not.toContain('Add')
  expect(app.shows('id:subject-tooltip-tooltip')).toBe(false)
  await app.hover('id:subject')
  await app.waitFor('text:Add')
  expect(app.count('role:button[Add]')).toBe(1)
  // FabTooltip's label is the FAB's own accessible name: identical text is not wired as a
  // redundant description (no "Add, Add"), while the pill still shows.
  expect(app.accessibility('id:subject')?.description).toBeUndefined()
  await app.press('id:subject')
  expect(pressed(app)).toHaveLength(1)

  // A labeled form already shows its text, so it adds no tooltip.
  const labeled = await openPlayground('extended-fab', { label: 'Save draft' }, { platform: 'web' })
  await labeled.hover('id:subject')
  expect(labeled.texts()).toContain('Save draft')
  expect(labeled.shows('id:subject-tooltip-tooltip')).toBe(false)
})
