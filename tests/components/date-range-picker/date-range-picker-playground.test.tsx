/**
 * DateRangePicker — the prop combinations, driven through the date-pickers
 * playground.
 *
 * The playground's knobs are the pickers' props and its examples sweep one of
 * them with the others held, so a combination is an address
 * (`component=range&value=2026-01-15&min=2025-04-10`) rather than a fixture
 * row. What is asserted is the component's: the month/year menus (navigation
 * never touches the selection, min/max gate the month list) and the range
 * header (`header`, `headline`, the composed start–end name that follows the
 * range). The keyboard table, the walk that starts from the first Tab and the
 * modal range dialog — which the playground does not carry — stay on
 * `tests/fixtures/date-range-picker.tsx`. The playground's own wiring is
 * `playgrounds/date-pickers/date-pickers.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

function openRangePicker(params: Record<string, unknown> = {}): Promise<App> {
  return openPlayground('date-pickers', { component: 'range', ...params })
}

/** The ranges the subject reported through `onChange`, in order. */
function committed(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

/** The ids the range subject carries. */
const RANGE = {
  month: 'id:subject-month',
  monthMenu: 'id:subject-month-menu',
  monthItem: (index: number) => `id:subject-month-item-${index}`,
  year: 'id:subject-year',
  yearMenu: 'id:subject-year-menu',
  yearItem: (year: number) => `id:subject-year-item-${year}`,
  day: (iso: string) => `id:subject-day-${iso}`,
  headline: 'id:subject-headline',
}

test('month and year menus navigate the shown window without touching the selection', async () => {
  const app = await openRangePicker({ value: '2026-01-15', end: '' })
  // Holding a start date, so the shown month is the held one (January 2026).
  await app.press(RANGE.month)
  await app.waitFor(RANGE.monthMenu)
  await app.press(RANGE.monthItem(3))
  await app.waitFor(RANGE.monthMenu, { state: 'gone' })
  await app.waitFor(`${RANGE.month} >> text:April`)
  expect(committed(app)).toEqual([])
  await app.press(RANGE.year)
  await app.waitFor(RANGE.yearMenu)
  await app.press(RANGE.yearItem(2025))
  await app.waitFor(RANGE.yearMenu, { state: 'gone' })
  expect(app.shows(`${RANGE.year} >> text:2025`)).toBe(true)
  // The header still names the seeded start date: a menu row only navigates.
  expect(app.shows('role:text[Start date: January 15, 2026, End date: No end date selected]')).toBe(true)
  expect(committed(app)).toEqual([])
})

test('min/max gate the month menu on both ends', async () => {
  const app = await openRangePicker({
    value: '2025-06-15',
    end: '',
    min: '2025-04-10',
    max: '2025-08-20',
  })
  await app.press(RANGE.month)
  await app.waitFor(RANGE.monthMenu)
  // Shown June 2025: March is before min, September after max; the boundary
  // months stay reachable.
  expect(app.enabled(RANGE.monthItem(2))).toBe(false)
  expect(app.enabled(RANGE.monthItem(3))).toBe(true)
  expect(app.enabled(RANGE.monthItem(7))).toBe(true)
  expect(app.enabled(RANGE.monthItem(8))).toBe(false)
  await app.press(RANGE.monthItem(3))
  await app.waitFor(RANGE.monthMenu, { state: 'gone' })
  expect(app.shows(`${RANGE.month} >> text:April`)).toBe(true)
  await app.press(RANGE.month)
  await app.waitFor(RANGE.monthMenu)
  await expect(() => app.press(RANGE.monthItem(8))).rejects.toThrow()
})

test('header: the start–end row is ONE element naming both ends and follows the selection', async () => {
  const app = await openRangePicker({ value: '', end: '', headline: 'Trip dates' })
  // androidx DateRangePickerHeadline: `"$start: $verbose, $end: $verbose"` —
  // the visible texts are hidden from assistive technologies, the row carries
  // the composed name.
  expect(app.texts()).toContain('Trip dates')
  expect(app.shows('role:text[Start date: No start date selected, End date: No end date selected]')).toBe(true)
  // The visible placeholders draw (androidx's Start date / End date texts).
  expect(app.texts()).toContain('Start date')
  expect(app.texts()).toContain('End date')
  // No selection yet, so the shown month is today's: the dropdowns walk to a
  // pinned one before a day is pressed.
  await app.press(RANGE.year)
  await app.waitFor(RANGE.yearMenu)
  await app.press(RANGE.yearItem(2026))
  await app.waitFor(RANGE.yearMenu, { state: 'gone' })
  await app.press(RANGE.month)
  await app.waitFor(RANGE.monthMenu)
  await app.press(RANGE.monthItem(0))
  await app.waitFor(RANGE.monthMenu, { state: 'gone' })
  await app.press(RANGE.day('2026-01-15'))
  await app.waitUntil(() => committed(app).length === 1)
  expect(committed(app)[0]).toEqual({ start: '2026-01-15' })
  expect(app.shows('role:text[Start date: January 15, 2026, End date: No end date selected]')).toBe(true)
  await app.press(RANGE.day('2026-01-18'))
  await app.waitUntil(() => committed(app).length === 2)
  expect(committed(app)[1]).toEqual({ start: '2026-01-15', end: '2026-01-18' })
  expect(app.shows('role:text[Start date: January 15, 2026, End date: January 18, 2026]')).toBe(true)
})

test('header: the `header` prop leaves the row out and the grid in place', async () => {
  const app = await openRangePicker({ value: '', end: '', header: false })
  expect(app.count(RANGE.headline)).toBe(0)
  expect(app.shows('id:subject-grid')).toBe(true)
})
