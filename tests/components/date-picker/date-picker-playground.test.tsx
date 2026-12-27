/**
 * DatePicker / DatePickerDialog — the prop combinations, driven through the
 * date-pickers playground.
 *
 * The playground's knobs are the pickers' props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`component=dialog&value=2025-06-15&min=2025-03-10`) rather than a fixture
 * row. What is asserted is the component's: the month/year menus (navigation
 * never commits, min/max gate the month list), the modal calendar↔input edit
 * switch over the shared draft, and the docked field's commit rules. The
 * keyboard table — and every walk that starts from the first Tab, the
 * playground's bar taking those stops — stays on
 * `tests/fixtures/date-picker-keyboard.tsx`. The playground's own wiring is
 * `playgrounds/date-pickers/date-pickers.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

function openDatePicker(params: Record<string, unknown> = {}, platform?: 'android' | 'web' | 'macos'): Promise<App> {
  return openPlayground('date-pickers', params, platform === undefined
    ? {}
    : { platform })
}

/** The dates the subject reported through `onChange`, in order. */
function committed(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

/** The ids one picker instance inside the playground's subject carries. */
function ids(testID: string) {
  return {
    month: `id:${testID}-month`,
    monthMenu: `id:${testID}-month-menu`,
    monthItem: (index: number) => `id:${testID}-month-item-${index}`,
    year: `id:${testID}-year`,
    yearMenu: `id:${testID}-year-menu`,
    yearItem: (year: number) => `id:${testID}-year-item-${year}`,
    prev: `id:${testID}-prev`,
    grid: `id:${testID}-grid`,
  }
}

test('month and year menus navigate the shown month without committing a date', async () => {
  const app = await openDatePicker({ value: '2025-06-15' })
  const picker = ids('subject')
  await app.press(picker.month)
  await app.waitFor(picker.monthMenu)
  // The year control and the month arrows are inert while the month pane
  // replaces the grid (specs.md "Year selection (disabled)").
  expect(app.enabled(picker.year)).toBe(false)
  expect(app.enabled(picker.prev)).toBe(false)
  expect(app.count(picker.grid)).toBe(0)
  await app.press(picker.monthItem(7))
  await app.waitFor(picker.monthMenu, { state: 'gone' })
  expect(app.texts()).toContain('August')
  expect(committed(app)).toEqual([])
  await app.press(picker.year)
  await app.waitFor(picker.yearMenu)
  await app.press(picker.yearItem(2026))
  await app.waitFor(picker.yearMenu, { state: 'gone' })
  expect(app.shows(`${picker.year} >> text:2026`)).toBe(true)
  expect(committed(app)).toEqual([])
  // Escape dismisses without changing the shown month.
  await app.press(picker.month)
  await app.waitFor(picker.monthMenu)
  await app.keyboard.press('escape')
  await app.waitFor(picker.monthMenu, { state: 'gone' })
  expect(app.texts()).toContain('August')
})

test('min/max gate the month menu on both ends, in the docked and the modal calendar', async () => {
  for (const component of ['docked', 'dialog'] as const) {
    const app = await openDatePicker({
      component,
      value: '2025-06-15',
      min: '2025-03-10',
      max: '2025-09-20',
    })
    if (component === 'dialog') {
      await app.press('id:subject')
      await app.waitFor('id:subject-dialog')
    }
    const picker = ids(component === 'dialog'
      ? 'subject-dialog-picker'
      : 'subject')
    await app.press(picker.month)
    await app.waitFor(picker.monthMenu)
    // Shown June 2025: February is before min, October after max; the
    // boundary months stay reachable.
    expect(app.enabled(picker.monthItem(1))).toBe(false)
    expect(app.enabled(picker.monthItem(2))).toBe(true)
    expect(app.enabled(picker.monthItem(8))).toBe(true)
    expect(app.enabled(picker.monthItem(9))).toBe(false)
    await app.press(picker.monthItem(2))
    await app.waitFor(picker.monthMenu, { state: 'gone' })
    expect(app.shows(`${picker.month} >> text:March`)).toBe(true)
    await app.press(picker.month)
    await app.waitFor(picker.monthMenu)
    await expect(() => app.press(picker.monthItem(9))).rejects.toThrow()
  }
})

test('modal edit switch: the input shares the draft, and switching back keeps it', async () => {
  const app = await openDatePicker({ component: 'dialog', value: '2025-06-15' })
  const dialog = 'id:subject-dialog'
  await app.press('id:subject')
  await app.waitFor(dialog)
  expect(app.count(`${dialog} >> role:grid`)).toBe(1)
  expect(app.count('role:button[Switch to date input]')).toBe(1)
  await app.press(`${dialog}-mode`)
  await app.waitFor(`${dialog}-field`)
  expect(app.count('role:button[Switch to calendar]')).toBe(1)
  expect(app.count(`${dialog} >> role:grid`)).toBe(0)
  expect(app.value(`${dialog}-field`)).toBe('06/15/2025')
  // A complete valid typed date updates the shared draft headline.
  await app.clear(`${dialog}-field`)
  await app.type(`${dialog}-field`, '07152025')
  await app.waitFor('text:July 15, 2025')
  // Back to the calendar: the draft survived the switch and confirm commits it.
  await app.press(`${dialog}-mode`)
  await app.waitFor(`${dialog} >> role:grid`)
  expect(app.texts()).toContain('July 15, 2025')
  await app.press(`${dialog}-confirm`)
  await app.waitFor(dialog, { state: 'gone' })
  expect(committed(app)).toEqual(['2025-07-15'])
})

test('modal edit switch: an invalid typed date still gates confirm', async () => {
  const app = await openDatePicker({ component: 'dialog', value: '2025-06-15' })
  const dialog = 'id:subject-dialog'
  await app.press('id:subject')
  await app.waitFor(dialog)
  await app.press(`${dialog}-mode`)
  await app.waitFor(`${dialog}-field`)
  await app.clear(`${dialog}-field`)
  await app.type(`${dialog}-field`, '02302025')
  await app.waitFor('text:Enter a valid date: MM/DD/YYYY.')
  expect(app.enabled(`${dialog}-confirm`)).toBe(false)
  await expect(() => app.press(`${dialog}-confirm`)).rejects.toThrow()
  // Switching back does not launder the invalid text into the draft.
  await app.press(`${dialog}-mode`)
  await app.waitFor(`${dialog} >> role:grid`)
  expect(app.enabled(`${dialog}-confirm`)).toBe(true)
})

test('docked field: Enter and blur commit only a complete valid date', async () => {
  const app = await openDatePicker({ value: '', field: true }, 'macos')
  // accessibility.md §Labeling elements: the field name states its purpose and
  // the helper text names the format.
  expect(app.count('label:Date, MM/DD/YYYY')).toBe(1)
  expect(app.texts()).toContain('MM/DD/YYYY')
  const field = 'id:subject-field'
  // Typing alone commits nothing, even when the digits already form a date;
  // the docked field also defers formatting (no input mask while typing).
  await app.clear(field)
  await app.type(field, '06152025')
  expect(app.value(field)).toBe('06152025')
  expect(committed(app)).toEqual([])
  await app.keyboard.press('enter')
  await app.waitUntil(() => committed(app).length === 1)
  expect(committed(app)).toEqual(['2025-06-15'])
  expect(app.value(field)).toBe('06/15/2025')
  // The calendar is the other live entry: picking a day updates the field.
  await app.press('id:subject-day-2025-06-20')
  await app.waitUntil(() => committed(app).length === 2)
  expect(committed(app)[1]).toBe('2025-06-20')
  expect(app.value(field)).toBe('06/20/2025')
  // A partial is not committable on Enter or blur.
  await app.clear(field)
  await app.type(field, '0615')
  await app.keyboard.press('enter')
  await app.keyboard.press('tab')
  expect(committed(app)).toEqual(['2025-06-15', '2025-06-20'])
  // A complete date commits on blur.
  await app.clear(field)
  await app.type(field, '07042025')
  await app.keyboard.press('tab')
  await app.waitUntil(() => committed(app).length === 3)
  expect(committed(app)[2]).toBe('2025-07-04')
  expect(app.value(field)).toBe('07/04/2025')
  // An impossible date never commits.
  await app.clear(field)
  await app.type(field, '02302025')
  expect(app.texts()).toContain('Enter a valid date: MM/DD/YYYY.')
  await app.keyboard.press('tab')
  expect(committed(app)).toHaveLength(3)
})

test('modal open from pointer: the previous-month arrow takes silent focus (no tooltip)', async () => {
  const app = await openDatePicker({ component: 'dialog', value: '2025-06-15' }, 'web')
  const dialog = 'id:subject-dialog'
  await app.press('id:subject')
  await app.waitFor(dialog)
  // The open pass moves focus as the library's act: no tooltip on the control it lands on.
  expect(app.shows('text:Previous month (Page Up)')).toBe(false)
  // That control is the previous-month arrow: Enter navigates the month instead of switching modes.
  await app.keyboard.press('enter')
  await app.waitFor(`${dialog}-picker-month >> text:May`)
  expect(app.count(`${dialog} >> role:grid`)).toBe(1)
})

test('Escape dismisses the modal calendar while its month navigation holds focus', async () => {
  const app = await openDatePicker({ component: 'dialog' }, 'web')
  await app.press('id:subject')
  await app.waitFor('id:subject-dialog')
  await app.keyboard.press('escape')
  await app.waitFor('id:subject-dialog', { state: 'gone' })
  expect(events(app, 'onDismiss')).toHaveLength(1)
})

test('docked field card hugs the field row and clears the floating label in both calendar states', async () => {
  for (const calendar of [false, true]) {
    const app = await openDatePicker({ field: true, calendar }, 'macos')
    const card = app.layout('id:subject')!
    const host = app.layout('id:subject-field-host')!
    expect(card.height).toBeGreaterThanOrEqual(host.height + 16)
    expect(host.y - card.y).toBeGreaterThanOrEqual(8)
  }
})

test('docked field click to focus: the box focuses the input and reports focus; the input press reports focus again', async () => {
  const app = await openDatePicker({ value: '', field: true }, 'macos')
  const reported = () => events(app, 'onFocusChange').map(event => event.detail)
  const box = 'id:subject-field-field'
  const input = 'id:subject-field-input'
  // 4pt inside the box: its padding. The box focuses the input (its onFocusChange reports true)
  // and then DatePicker's onPress reports true through the same callback: two events.
  await app.press(box, {
    position: { x: 4, y: 4 },
  })
  await app.waitUntil(() => reported().length === 2)
  expect(reported()).toEqual([true, true])
  // The focus is real: the next key lands in the input.
  await app.keyboard.press('1')
  await app.waitUntil(() => app.value(input) === '1')
  // Already focused: the input's own press adds exactly one more focus report.
  await app.press(input)
  await app.waitUntil(() => reported().length === 3)
  expect(reported()).toEqual([true, true, true])
})
