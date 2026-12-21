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
  prev: 'id:subject-prev',
  next: 'id:subject-next',
  day: (iso: string) => `id:subject-day-${iso}`,
  headline: 'id:subject-headline',
}

test('month and year menus navigate the shown window without touching the selection', async () => {
  const app = await openRangePicker({ value: '2026-01-15', end: '' })
  // Holding a start date, so the shown month is the held one (January 2026).
  const gridHeight = app.layout('id:subject-grid')!.height
  await app.press(RANGE.month)
  await app.waitFor(RANGE.monthMenu)
  // The pane REPLACES the grid (androidx's year selection), so its rows are hit where they draw and
  // the card keeps the grid's height; the sibling trigger and the month arrows are inert meanwhile.
  expect(app.count('id:subject-grid')).toBe(0)
  expect(app.layout(RANGE.monthMenu)!.height).toBe(gridHeight)
  expect(app.enabled(RANGE.year)).toBe(false)
  expect(app.enabled(RANGE.prev)).toBe(false)
  expect(app.enabled(RANGE.next)).toBe(false)
  await app.press(RANGE.monthItem(3))
  await app.waitFor(RANGE.monthMenu, { state: 'gone' })
  expect(app.count('id:subject-grid')).toBe(1)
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
  // Escape closes the pane the way the trigger opened it.
  await app.keyboard.press('escape')
  await app.waitFor(RANGE.monthMenu, { state: 'gone' })
})

test('the in-range band ends at the endpoint centres, centred in the 48dp cell', async () => {
  const app = await openRangePicker({ value: '2026-01-15', end: '2026-01-20' })
  const cell = (iso: string) => app.layout(RANGE.day(iso))!
  // androidx drawRangeBackground: a cell is the 48dp accessibility box, the band 40dp centred in it,
  // the start row runs from the start day's CENTRE to the row's end and the end row from the row's
  // start to the end day's CENTRE (the half-cell ends hide under the endpoint circles).
  const start = cell('2026-01-15')
  const end = cell('2026-01-20')
  expect(start.width).toBe(start.height)
  const startRow = app.layout('id:subject-band-2')!
  const endRow = app.layout('id:subject-band-3')!
  expect(startRow.height).toBeLessThan(start.height)
  expect(startRow.y).toBe(start.y + (start.height - startRow.height) / 2)
  expect(startRow.x).toBe(start.x + start.width / 2)
  expect(startRow.x + startRow.width).toBe(cell('2026-01-17').x + cell('2026-01-17').width)
  expect(endRow.y).toBe(end.y + (end.height - endRow.height) / 2)
  expect(endRow.x).toBe(cell('2026-01-18').x)
  expect(endRow.x + endRow.width).toBe(end.x + end.width / 2)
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

test('header: the compact start–end text stays inside the picker at desktop and narrow widths', async () => {
  for (const { width, height } of [
    { width: 1280, height: 900 },
    { width: 420, height: 900 },
  ]) {
    const app = await openPlayground('date-pickers', {
      component: 'range',
      value: '2026-01-15',
      end: '2026-01-20',
    }, { width, height, platform: 'web' })
    // Long month names are abbreviated for the headline; the composed a11y name keeps the long form.
    expect(app.texts()).toContain('Jan 15, 2026')
    expect(app.texts()).toContain('Jan 20, 2026')
    expect(app.shows('role:text[Start date: January 15, 2026, End date: January 20, 2026]')).toBe(true)
    const picker = app.layout('id:subject')!
    const headline = app.layout(RANGE.headline)!
    expect(headline.x).toBeGreaterThanOrEqual(picker.x)
    expect(headline.x + headline.width).toBeLessThanOrEqual(picker.x + picker.width)
    for (const text of ['Jan 15, 2026', 'Jan 20, 2026']) {
      const box = app.layout(`${RANGE.headline} >> text:${text}`)!
      expect(box.x).toBeGreaterThanOrEqual(headline.x)
      expect(box.x + box.width).toBeLessThanOrEqual(headline.x + headline.width)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    }
  }
})
