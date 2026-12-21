/**
 * List — the prop combinations, driven through the lists playground.
 *
 * The playground's knobs are the family's props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`view=selection-mode&variant=baseline&selected=true`) rather than a fixture
 * row. What is asserted is the component's: the press routing per variant, the
 * selection model a mode turns every row into, the disabled gate, the split
 * multi-action row, the swipe direction gate and its visible alternative, the
 * composed accessible name and the expand group's reveal. The playground's own
 * wiring is `playgrounds/lists/lists.test.tsx`'s.
 *
 * The keyboard walk (`./list.test.tsx`'s, from the first Tab),
 * `./list-multi-action-keyboard.test.tsx`'s flat run, the caller-owned
 * long-press selection MODE and the swipe's offset reader need a screen of
 * their own and stay on `tests/fixtures/list.tsx`.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['standard', 'segmented', 'baseline'] as const
const MODES = ['none', 'single', 'multiple'] as const
const DIRECTIONS = ['either', 'starttoend', 'endtostart'] as const

function openLists(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' | 'macos', width?: number, height?: number } = {}): Promise<App> {
  return openPlayground('lists', params, options)
}

/** The instances the playground reported a callback from, in order. */
function reported(app: App, name: string): (string | undefined)[] {
  return events(app, name).map(event => event.instance)
}

/** What each callback of that name carried, in order. */
function payloads(app: App, name: string): unknown[] {
  return events(app, name).map(event => event.detail)
}

test('presses: every variant\'s row reports its own press; the controlled selection follows it', async () => {
  const app = await openLists({ view: 'variant' })
  for (const variant of VARIANTS)
    await app.press(`id:subject-${variant}`)
  expect(reported(app, 'onPress')).toEqual([...VARIANTS])

  // The row's `selected` is the caller's: the press is its path, so the state
  // flips and the press is reported.
  const selected = await openLists({ view: 'selected', selectionMode: 'single' })
  expect(selected.accessibility('id:subject-on')?.checked).toBe('true')
  expect(selected.accessibility('id:subject-off')?.checked).toBe('false')
  await selected.press('id:subject-off')
  expect(selected.accessibility('id:subject-off')?.checked).toBe('true')
  await selected.press('id:subject-on')
  expect(selected.accessibility('id:subject-on')?.checked).toBe('false')
  expect(reported(selected, 'onPress')).toEqual(['Off', 'On'])
})

test('selection: the mode decides every row\'s role and the container\'s, in every variant', async () => {
  // hub accessibility §Platform-specific labels: "Single-select lists … Role:
  // List item: Radio button" / "Multi-select lists … Role: List item:
  // Checkbox". The baseline set keeps the same model.
  for (const variant of VARIANTS) {
    const app = await openLists({ view: 'selection-mode', variant, selected: true })
    expect(app.accessibility('id:subject-none')?.role).toBe('button')
    expect(app.accessibility('id:subject-single')?.role).toBe('radio')
    expect(app.accessibility('id:subject-multiple')?.role).toBe('checkbox')
    expect(app.accessibility('id:subject-single')?.checked).toBe('true')
    expect(app.accessibility('id:subject-multiple')?.checked).toBe('true')
    expect(app.count('role:radiogroup')).toBe(1)
    expect(app.count('role:group')).toBe(1)
    expect(app.count('role:list')).toBe(1)
  }
})

test('disabled: the enabled row reports first, the disabled one rejects every mode', async () => {
  for (const mode of MODES) {
    const app = await openLists({ view: 'disabled', selectionMode: mode })
    await app.press('id:subject-off')
    expect(reported(app, 'onPress')).toEqual(['Off'])
    expect(app.enabled('id:subject-on')).toBe(false)
    await expect(() => app.press('id:subject-on')).rejects.toThrow()
    expect(reported(app, 'onPress')).toEqual(['Off'])
  }
})

test('long press: the row reports the long press and never the press with it', async () => {
  const app = await openLists({ view: 'variant' })
  for (const variant of VARIANTS)
    await app.longPress(`id:subject-${variant}`)
  expect(reported(app, 'onLongPress')).toEqual([...VARIANTS])
  expect(reported(app, 'onPress')).toEqual([])
  await app.press('id:subject-standard')
  expect(reported(app, 'onPress')).toEqual(['standard'])
  expect(reported(app, 'onLongPress')).toEqual([...VARIANTS])
})

test('selection: the other rows press, toggle and join the roving arrow walk', async () => {
  const pointer = await openLists({ view: 'props', selectionMode: 'single', selected: true })
  expect(pointer.accessibility('id:subject-starred')?.role).toBe('radio')
  expect(pointer.accessibility('id:subject-archive')?.role).toBe('radio')
  await pointer.press('id:subject-starred')
  expect(pointer.accessibility('id:subject-starred')?.checked).toBe('true')
  // Single selection: selecting Starred clears the previously selected first row.
  expect(pointer.accessibility('id:subject')?.checked).toBe('false')

  const arrows = await openLists({ view: 'props', bare: '1', selectionMode: 'single' }, { platform: 'macos' })
  await arrows.keyboard.press('tab')
  await arrows.keyboard.press('down')
  await arrows.keyboard.press('space')
  expect(arrows.accessibility('id:subject-starred')?.checked).toBe('true')
})

test('trailing text at a narrow width keeps the headline single-line and the two-line row height', async () => {
  const app = await openLists({ view: 'trailing-text' }, { width: 420 })
  for (const slug of ['9-41', 'yesterday']) {
    const row = app.layout(`id:subject-${slug}`)
    expect(row).not.toBeNull()
    expect(Math.abs(row!.height - 72)).toBeLessThan(0.5)
  }
})

test('multi-action: the row leaves the tree and its primary and each action are their own button', async () => {
  const app = await openLists({ view: 'actions', actions: 'archive-delete' })
  // hub accessibility §Multi-action lists: "The list item as a whole isn't
  // selectable; only the individual actions are."
  expect(app.accessibility('id:subject-archive-delete')?.role).toBeUndefined()
  expect(app.accessibility('id:subject-archive-delete-primary')?.role).toBe('button')
  expect(app.count('id:subject-archive-delete >> role:button[Inbox, Unread messages]')).toBe(1)
  expect(app.accessibility('id:subject-archive-delete-action-0')?.label).toBe('Archive')
  expect(app.accessibility('id:subject-archive-delete-action-1')?.label).toBe('Delete')
  expect(app.accessibility('id:subject-none')?.role).toBe('button')
  await app.press('id:subject-archive-delete-action-0')
  await app.press('id:subject-archive-delete-action-1')
  await app.press('id:subject-archive-delete-primary')
  expect(payloads(app, 'onAction')).toEqual(['Archive', 'Delete'])
  expect(reported(app, 'onPress')).toEqual(['archive-delete'])
})

test('swipe: the visible actions fire what the swipe hides, and the direction gate decides the drags', async () => {
  // hub accessibility §Swipe: "List items that can be swiped should include
  // alternative ways to access hidden actions, such as a more icon."
  const alternatives = await openLists({ view: 'direction', component: 'swipe-to-dismiss', actions: 'archive-delete' })
  for (const direction of DIRECTIONS) {
    await alternatives.press(`id:subject-${direction}-row-action-1`)
    await alternatives.waitFor(`id:subject-${direction}-row`)
  }
  expect(payloads(alternatives, 'onAction')).toEqual(['Delete', 'Delete', 'Delete'])

  const app = await openLists({ view: 'direction', component: 'swipe-to-dismiss' })
  // The start-to-end row blocks the leftward drag: no dismissal, and it SPRANG
  // BACK to rest — a row still displaced off its frame would not report a press.
  await app.drag('id:subject-starttoend', { x: -300 })
  await app.clock!.runFor(800)
  expect(events(app, 'onDismiss')).toEqual([])
  await app.press('id:subject-starttoend-row')
  expect(reported(app, 'onPress')).toEqual(['startToEnd'])

  for (const direction of ['either', 'endtostart'] as const) {
    await app.drag(`id:subject-${direction}`, { x: -300 })
    await app.clock!.runFor(800)
  }
  expect(events(app, 'onDismiss').map(event => [event.instance, event.detail])).toEqual([
    ['either', 'endToStart'],
    ['endToStart', 'endToStart'],
  ])
})

test('naming: a row is ONE element named by the visible text, in reading order', async () => {
  // accessibility.md §Labeling elements: "The accessibility label for a list
  // item is typically the same as the label text and supporting text."
  const twoLines = await openLists({ view: 'supporting', headline: 'Alpha', trailingText: '9:41' })
  expect(twoLines.count('role:button[Alpha, 9:41]')).toBe(1)
  expect(twoLines.count('role:button[Alpha, Unread messages, 9:41]')).toBe(1)

  const threeLines = await openLists({ view: 'overline', headline: 'Charlie' })
  expect(threeLines.count('role:button[Charlie, Unread messages]')).toBe(1)
  expect(threeLines.count('role:button[Updates, Charlie, Unread messages]')).toBe(1)
})

test('slots: every variant mounts its row with the text slots, meta text and icon names in it', async () => {
  const app = await openLists({
    view: 'variant',
    headline: 'Charlie',
    supporting: 'Unread messages',
    overline: 'Updates',
    trailingText: 'ALT',
    leading: 'star',
    trailing: 'check-circle',
  })
  for (const variant of VARIANTS) {
    expect(app.shows(`id:subject-${variant}`)).toBe(true)
    expect(app.accessibility(`id:subject-${variant}`)?.label).toBe('Updates, Charlie, Unread messages, ALT')
  }
})

test('expand: the header reveals its rows through the caller, and a row press reports', async () => {
  const app = await openLists({ view: 'expanded' })
  expect(app.shows('id:subject-off-head')).toBe(true)
  expect(app.shows('id:subject-off-documents')).toBe(false)
  expect(app.shows('id:subject-on-documents')).toBe(true)
  await app.press('id:subject-off-head')
  await app.waitFor('id:subject-off-documents')
  expect(events(app, 'onExpandedChange').map(event => event.detail)).toEqual([true])
  await app.press('id:subject-off-documents')
  expect(payloads(app, 'onPress')).toEqual(['Documents'])
  await app.press('id:subject-off-head')
  await app.waitFor('id:subject-off-documents', { state: 'gone' })
})
