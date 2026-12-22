/**
 * Menu — the prop combinations, driven through the menus playground.
 *
 * The playground's knobs are the menu's and its field forms' props, and its
 * examples sweep one of them with the others held, so a combination is an
 * address (`view=items&items=media`, `component=multi&label=Places`) rather
 * than a fixture row. What is asserted is the component's: which rows a preset
 * renders, a row press's payload and the close it triggers, both align values,
 * the disabled row's gate, the role a `selected` row leaves, the expressive
 * sections, the grouped surfaces, the cascading row's second surface, and the
 * three field forms' combobox names, read-only gate and multi-select set. Dismissal paths, keyboard navigation,
 * the submenu's measured placement and the Expressive variant's JSX slots stay
 * on the library's fixtures — a playground holds none of them. The
 * playground's own wiring is `playgrounds/menus/menus.test.tsx`'s.
 */

import { expect, test } from 'nsh/test'

import { events, openPlayground } from '../../playground'

/** The flat presets, with the first row a press lands on and the last one. */
const PRESETS = [
  {
    preset: 'short',
    first: 'cut',
    last: 'paste',
    rows: ['Cut', 'Copy', 'Paste'],
  },
  {
    preset: 'media',
    first: 'share',
    last: 'delete',
    rows: ['Share', 'Rename', 'Delete'],
  },
  {
    preset: 'grouped',
    first: 'cut',
    last: 'delete',
    rows: ['Cut', 'Paste', 'Rename'],
  },
  {
    preset: 'groups',
    first: 'cut',
    last: 'details',
    rows: ['Cut', 'Paste', 'Rename', 'Details'],
  },
  {
    preset: 'long',
    first: 'typeface-01',
    last: 'typeface-14',
    rows: ['Typeface 01', 'Typeface 14'],
  },
] as const

test('every items preset: its rows render, a press reports and closes the panel', async () => {
  const app = await openPlayground('menus', { view: 'items' })
  // Nothing of a panel is in the tree while it is closed.
  expect(app.shows('role:menu')).toBe(false)
  for (const { preset, first, rows } of PRESETS) {
    await app.press(`id:subject-${preset}`)
    await app.waitFor(`id:subject-${preset}-menu`)
    for (const row of rows)
      expect(app.texts()).toContain(row)
    const before = events(app, 'onPress').length
    await app.press(`id:subject-${preset}-item-${first}`)
    await app.waitFor(`id:subject-${preset}-menu`, { state: 'gone' })
    expect(events(app, 'onPress')).toHaveLength(before + 1)
    expect(events(app, 'onPress').at(-1)?.instance).toBe(preset)
  }
  // The anatomy the presets carry: a divided group, and the trailing /
  // supporting slots of a rich row.
  await app.press('id:subject-grouped')
  await app.waitFor('id:subject-grouped-menu')
  expect(app.shows('id:subject-grouped-divider')).toBe(true)
  expect(app.texts()).toContain('F2')
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-grouped-menu', { state: 'gone' })
  await app.press('id:subject-groups')
  await app.waitFor('id:subject-groups-menu')
  expect(app.shows('id:subject-groups-group-edit')).toBe(true)
  expect(app.shows('id:subject-groups-group-file')).toBe(true)
  expect(app.shows('id:subject-groups-group-view')).toBe(true)
  expect(app.shows('id:subject-groups-section-edit')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-groups-menu', { state: 'gone' })
  await app.press('id:subject-media')
  await app.waitFor('id:subject-media-menu')
  expect(app.texts()).toContain('Keep the old name as a reference')
  expect(app.texts()).toContain('⌘S')
})

test('the default variant is expressive: grouped sections render without the variant knob', async () => {
  const app = await openPlayground('menus', { items: 'grouped' })
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  expect(app.shows('id:subject-section-edit')).toBe(true)
  expect(app.shows('id:subject-section-file')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-menu', { state: 'gone' })
})

test('the variant knob: the expressive sections and gap sit on the same rows', async () => {
  const app = await openPlayground('menus', { view: 'variant', items: 'grouped' })
  await app.press('id:subject-baseline')
  await app.waitFor('id:subject-baseline-menu')
  expect(app.texts()).not.toContain('Edit')
  expect(app.shows('id:subject-baseline-section-edit')).toBe(false)
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-baseline-menu', { state: 'gone' })

  await app.press('id:subject-expressive')
  await app.waitFor('id:subject-expressive-menu')
  expect(app.shows('id:subject-expressive-section-edit')).toBe(true)
  expect(app.shows('id:subject-expressive-section-file')).toBe(true)
  expect(app.texts()).toContain('Clipboard')
  await app.press('id:subject-expressive-item-rename')
  await app.waitFor('id:subject-expressive-menu', { state: 'gone' })
  expect(events(app, 'onPress').at(-1)?.detail).toBe('Rename')
})

test('every items preset: the disabled knob\'s last row stays in the tree and rejects presses', async () => {
  for (const { preset, last } of PRESETS) {
    const app = await openPlayground('menus', { items: preset, disabled: true })
    await app.press('id:subject')
    await app.waitFor('id:subject-menu')
    expect(app.enabled(`id:subject-item-${last}`)).toBe(false)
    await expect(() => app.press(`id:subject-item-${last}`)).rejects.toThrow()
    expect(events(app, 'onPress')).toEqual([])
    // The row is dimmed, never removed (the hub asks for a disabled row).
    expect(app.shows(`id:subject-item-${last}`)).toBe(true)
  }
})

test('both align values: the panel opens on its trigger\'s side and its rows report', async () => {
  const app = await openPlayground('menus', { view: 'align' })
  for (const [align, row] of [
    ['bottom', 'copy'],
    ['top', 'cut'],
  ] as const) {
    await app.press(`id:subject-${align}`)
    await app.waitFor(`id:subject-${align}-menu`)
    await app.press(`id:subject-${align}-item-${row}`)
    await app.waitFor(`id:subject-${align}-menu`, { state: 'gone' })
  }
  // Each side's own instance reported its own row (the hang itself is
  // `./layout`'s declared placement, not a headless read).
  expect(events(app, 'onPress').map(event => event.instance)).toEqual(['bottom', 'top'])
})

test('selection: only the selected row is a menuitemradio, across the knob\'s whole domain', async () => {
  const app = await openPlayground('menus', { view: 'selection' })
  const expected = [
    { instance: 'none', radios: 0, row: '' },
    { instance: 'first', radios: 1, row: 'Cut' },
    { instance: 'second', radios: 1, row: 'Copy' },
  ] as const
  for (const { instance, radios, row } of expected) {
    await app.press(`id:subject-${instance}`)
    await app.waitFor(`id:subject-${instance}-menu`)
    expect(app.count('role:menuitemradio')).toBe(radios)
    // The preset's five rows are all the rows there are: the divider between
    // them is not one (a divider cannot receive focus).
    expect(app.count('role:menuitemradio') + app.count('role:menuitem')).toBe(5)
    if (row !== '') {
      expect(app.shows(`role:menuitemradio[${row}]`)).toBe(true)
      // Every other row stays a plain menuitem (the role carries no state).
      expect(app.shows('role:menuitem[Paste]')).toBe(true)
    }
    await app.keyboard.press('escape')
    await app.waitFor(`id:subject-${instance}-menu`, { state: 'gone' })
  }
})

test('the cascading row: its submenu is a second menu surface, and its rows report through it', async () => {
  const app = await openPlayground('menus', { items: 'cascade' })
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  expect(app.count('role:menu')).toBe(1)
  // The trigger row stays a plain row (its `expanded` is the state it passes).
  expect(app.shows('role:menuitem[Line spacing]')).toBe(true)
  await app.press('id:subject-item-spacing')
  await app.waitFor('id:subject-submenu')
  expect(app.count('role:menu')).toBe(2)
  expect(app.shows('role:menuitem[1.0]')).toBe(true)
  expect(app.shows('role:menuitemradio[1.2]')).toBe(true)
  await app.press('id:subject-submenu-1.0')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(app.shows('id:subject-submenu')).toBe(false)
  expect(events(app, 'onPress').at(-1)?.detail).toBe('1.0')
})

test('exposed dropdown: the read-only trigger opens the list, a choice reports, Escape dismisses', async () => {
  const app = await openPlayground('menus', { component: 'exposed' })
  expect(app.shows('role:combobox[Fruit]')).toBe(true)
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  // A single-select menu: every option is one radio.
  expect(app.count('role:menuitemradio')).toBe(5)
  await app.press('id:subject-opt-2')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(events(app, 'onChange').at(-1)?.detail).toBe('Banana')
  // The trigger is genuinely read-only: neither typing nor paste drifts it.
  expect(app.value('id:subject-input')).toBe('Banana')
  expect(app.enabled('id:subject-input')).toBe(false)
  await expect(() => app.type('id:subject-input', 'zzz')).rejects.toThrow()
  expect(app.value('id:subject-input')).toBe('Banana')
  await expect(() => app.paste('id:subject-input', { text: 'zzz' })).rejects.toThrow()
  expect(app.value('id:subject-input')).toBe('Banana')
  // Read-only does not break the field's job: it re-opens and dismisses.
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(app.value('id:subject-input')).toBe('Banana')
})

test('autocomplete: typing narrows the list, a choice reports, the committed value is the one radio', async () => {
  const app = await openPlayground('menus', { component: 'autocomplete', value: '' })
  expect(app.shows('role:combobox[Fruit]')).toBe(true)
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  // Nothing committed yet: five radios, none of them checked.
  expect(app.count('role:menuitemradio')).toBe(5)
  // "ap" keeps Apple + Apricot and removes Banana/Blueberry/Cherry.
  await app.type('id:subject-field', 'ap')
  await app.waitFor('text:Apricot')
  await app.waitUntil(() => !app.texts().includes('Banana'))
  expect(app.shows('id:subject-opt-2')).toBe(false)
  expect(app.texts()).toContain('Apple')
  await app.press('id:subject-opt-0')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  expect(events(app, 'onSelect').at(-1)?.detail).toBe('Apple')
  // Re-opened, the caller's committed value is the menu's one radio row.
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  expect(app.count('role:menuitemradio')).toBe(1)
  expect(app.shows('role:menuitemradio[Apple]')).toBe(true)
})

test('autocomplete forms: a query with no matches closes the panel instead of leaving an empty shell', async () => {
  for (const component of ['autocomplete', 'multi'] as const) {
    const app = await openPlayground('menus', { component, value: '' })
    await app.press('id:subject')
    await app.waitFor('id:subject-menu')
    expect(app.count('role:menu')).toBe(1)
    await app.type('id:subject-field', 'zzz')
    await app.waitFor('id:subject-menu', { state: 'gone' })
    expect(app.shows('role:menu')).toBe(false)
    // A clearing query matches again and brings the panel back.
    await app.clear('id:subject-field')
    await app.waitFor('id:subject-menu')
    expect(app.count('role:menu')).toBe(1)
  }
})

test('multi-autocomplete: the options toggle a set and the panel stays open; a chip removes one', async () => {
  const app = await openPlayground('menus', { component: 'multi' })
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  // A multi-select menu: the same shapes report as checkboxes.
  expect(app.count('role:menuitemcheckbox')).toBe(6)
  expect(app.count('role:menuitemradio')).toBe(0)
  // Toggling on adds to the set and the panel stays open (multi-select). The multi field
  // lists PLACES and starts from a place chip, not the fruit set the other fields share.
  await app.press('id:subject-opt-1')
  expect(app.shows('id:subject-menu')).toBe(true)
  await app.press('id:subject-opt-5')
  await app.waitFor('text:onChange Paris, Lisbon, Rome')
  // Toggling is idempotent per press: off, then on again.
  await app.press('id:subject-opt-2')
  await app.waitFor('text:onChange Paris, Lisbon, Rome, London')
  await app.press('id:subject-opt-2')
  await app.waitFor('text:onChange Paris, Lisbon, Rome')
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-menu', { state: 'gone' })
  // Removing the first chip reports the remaining set.
  await app.press('id:subject-chip-0-delete')
  expect(events(app, 'onChange').at(-1)?.detail).toBe('Lisbon, Rome')
})

test('the field forms: the label knob names each combobox', async () => {
  for (const component of ['exposed', 'autocomplete', 'multi'] as const) {
    const app = await openPlayground('menus', { component, label: 'Places' })
    expect(app.shows('role:combobox[Places]')).toBe(true)
  }
})
