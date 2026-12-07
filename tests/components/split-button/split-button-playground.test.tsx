/**
 * SplitButton — the prop combinations, driven through the split-button
 * playground.
 *
 * The playground's knobs are the SplitButton's props and its examples sweep one
 * of them with the others held, so a combination is an address
 * (`view=variant&disabled=true&items=with-disabled`) rather than a fixture row.
 * What is asserted is the component's: the leading action's press routing, the
 * attached menu's cycle (open → pick closes and reports → toggle closes, the
 * toggle's own press-down included), the disabled gate on both segments, the
 * icon and icon-only branches, and the platform press branches. The
 * playground's own wiring is `playgrounds/split-button/split-button.test.tsx`'s;
 * the caller-owned custom panel and its focus pass stay on
 * `tests/fixtures/split-button.tsx`.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = [
  'filled',
  'tonal',
  'elevated',
  'outlined',
] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const ICONS = [
  'none',
  'download',
  'edit',
  'favorite',
  'star',
  'share',
] as const

function openSplitButton(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' | 'macos' } = {}): Promise<App> {
  return openPlayground('split-button', params, options)
}

/** The instances the playground reported a press from, in order. */
function pressed(app: App): (string | undefined)[] {
  return events(app, 'onAction').map(event => event.instance)
}

test('every variant × every size: the leading action lands on its own instance', async () => {
  for (const variant of VARIANTS) {
    const app = await openSplitButton({ view: 'size', variant })
    for (const size of SIZES)
      await app.press(`id:subject-${size}-action`)
    expect(pressed(app)).toEqual([...SIZES])
  }
  for (const size of SIZES) {
    const app = await openSplitButton({ view: 'variant', size })
    for (const variant of VARIANTS)
      await app.press(`id:subject-${variant}-action`)
    expect(pressed(app)).toEqual([...VARIANTS])
  }
})

test('menu: open, pick closes and reports, the toggle closes again — every variant', async () => {
  const app = await openSplitButton({ view: 'variant' })
  expect(app.count('label:More options: Save')).toBe(VARIANTS.length)
  for (const variant of VARIANTS) {
    await app.press(`id:subject-${variant}-action`)
    await app.press(`id:subject-${variant}-menu`)
    await app.waitFor(`id:subject-${variant}-panel`)
    await app.waitFor('text:Save as draft')
    await app.press(`id:subject-${variant}-item-offline`)
    await app.waitFor(`id:subject-${variant}-panel`, { state: 'gone' })
    expect(events(app, 'onChange').at(-1)).toMatchObject({ detail: 'offline', instance: variant })
    await app.press(`id:subject-${variant}-menu`)
    await app.waitFor(`id:subject-${variant}-panel`)
    await app.press(`id:subject-${variant}-menu`)
    await app.waitFor(`id:subject-${variant}-panel`, { state: 'gone' })
  }
  expect(pressed(app)).toEqual([...VARIANTS])
})

test('menu: the toggle closes it on every size, and the press on it never dismisses it', async () => {
  // The toggle's press host IS the segment the menu hangs from (a small one grows to
  // the 48dp target with `hitSlop`, which adds no box), so a press anywhere on it is
  // the anchor's own and its press-down never dismisses the menu. The platforms
  // deliver a click's press-down and its press apart in time; the steps split them so
  // the press-down's answer is read first. The *ring* around the segment is
  // `split-button-web-hit.test.tsx`'s: this step cannot run on a target host
  // (`dragAndHold` is headless, Linux and iOS only, and the kit's playground opens
  // with launch handlers a target host refuses).
  const app = await openSplitButton({ view: 'size' }, { platform: 'web' })
  for (const size of SIZES) {
    const trigger = `id:subject-${size}-menu`
    const panel = `id:subject-${size}-panel`
    await app.press(trigger)
    await app.waitFor(panel)
    await app.dragAndHold(trigger, { x: 0, y: 0 })
    expect(app.shows(panel)).toBe(true)
    await app.drop()
    await app.waitFor(panel, { state: 'gone' })
  }
})

test('disabled gates both segments on every variant and every size: nothing reports', async () => {
  for (const view of ['variant', 'size'] as const) {
    const app = await openSplitButton({ view, disabled: true })
    const slugs = view === 'variant'
      ? VARIANTS
      : SIZES
    for (const slug of slugs) {
      expect(app.enabled(`id:subject-${slug}-action`)).toBe(false)
      expect(app.enabled(`id:subject-${slug}-menu`)).toBe(false)
      await expect(() => app.press(`id:subject-${slug}-action`)).rejects.toThrow()
      await expect(() => app.press(`id:subject-${slug}-menu`)).rejects.toThrow()
    }
    expect(pressed(app)).toEqual([])
    expect(events(app, 'onChange')).toEqual([])
  }
})

test('menu rows: a disabled entry is shown, not selectable, and the menu stays open', async () => {
  const app = await openSplitButton({ items: 'with-disabled' })
  await app.press('id:subject-menu')
  await app.waitFor('id:subject-panel')
  expect(app.enabled('id:subject-item-scheduled')).toBe(false)
  await expect(() => app.press('id:subject-item-scheduled')).rejects.toThrow()
  expect(app.shows('id:subject-panel')).toBe(true)
  await app.press('id:subject-item-offline')
  expect(events(app, 'onChange').at(-1)).toMatchObject({ detail: 'offline' })
  await app.waitFor('id:subject-panel', { state: 'gone' })
})

test('icon slots: every leading icon renders and the action stays pressable', async () => {
  const app = await openSplitButton({ view: 'icon' })
  for (const icon of ICONS)
    await app.press(`id:subject-${icon}-action`)
  expect(pressed(app)).toEqual([...ICONS])
})

test('icon-only: the leading action keeps its name, reports, and the menu arm opens', async () => {
  const app = await openSplitButton({ label: '' })
  expect(app.shows('id:subject-action')).toBe(true)
  expect(app.shows('label:Save')).toBe(true)
  await app.press('id:subject-action')
  expect(pressed(app)).toHaveLength(1)
  await app.press('id:subject-menu')
  await app.waitFor('id:subject-panel')
  await app.press('id:subject-item-draft')
  expect(events(app, 'onChange').at(-1)).toMatchObject({ detail: 'draft' })
  await app.waitFor('id:subject-panel', { state: 'gone' })
})

test('default menu: the panel announces a menu and the open pass focuses its first row', async () => {
  const app = await openSplitButton({}, { platform: 'macos' })
  await app.press('id:subject-menu')
  await app.waitFor('id:subject-panel')
  expect(app.count('role:menu')).toBe(1)
  await app.keyboard.press('enter')
  expect(events(app, 'onChange').at(-1)).toMatchObject({ detail: 'draft' })
  await app.waitFor('id:subject-panel', { state: 'gone' })
})

test('platforms: android and web both press and open the menu, the hover path only on web', async () => {
  for (const platform of ['android', 'web'] as const) {
    const app = await openSplitButton({ view: 'variant' }, { platform })
    for (const variant of VARIANTS)
      await app.press(`id:subject-${variant}-action`)
    expect(pressed(app)).toEqual([...VARIANTS])
    await app.press('id:subject-filled-menu')
    await app.waitFor('id:subject-filled-panel')
    if (platform === 'web')
      await app.hover('id:subject-filled-action')
  }
})
