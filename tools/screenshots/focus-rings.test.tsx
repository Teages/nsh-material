/**
 * Keyboard focus-ring screenshots: the resting face beside the same subject while
 * the keyboard holds the focus, for the families that grew the ring this round.
 * Radio, checkbox, switch and slider paint the ring alone (no 10% focus layer);
 * segmented buttons and the split button keep their focus fill and add the ring.
 * The FAB forms, the tooltip-wrapped icon button and the date picker's month/year
 * triggers draw their own sys ring: the tooltip wrapper draws none.
 * Each test opens the family's playground bare (`bare=1`: the subject alone, no
 * bar or knob panel), takes the resting picture, presses Tab once (the subject's
 * only stop), and takes the focused one.
 *
 * On demand only: `nsh test tools/screenshots/focus-rings.test.tsx --target web`.
 * PNGs land in `artifacts/screenshots/focus-rings-<scenario>-{rest,focus}.png`.
 *
 * References:
 * - .agents/skills/material-design/references/foundations/interaction/states.md
 * - .agents/skills/nsh-development/source-code/website/docs/testing-and-trace.md
 *   (§app.keyboard.press, §app.screenshot)
 */

import { open, test } from 'nsh/test'

/**
 * One subject: its playground and the launch parameters that put it alone in
 * the stage.
 */
interface Scenario {
  id: string
  entry: string
  params?: Record<string, unknown>
}

const SCENARIOS: Scenario[] = [
  // The bare radio: the ring frames its 20dp icon box through `group-focus-visible/md-radio:`.
  {
    id: 'radio',
    entry: 'radio-button',
    params: { component: 'radio' },
  },
  // The checkbox host: the ring follows `focusVisibleStyle`, and no layer fills the circle.
  { id: 'checkbox', entry: 'checkbox' },
  // The switch track: the ring frames the track while the handle stays halo-less.
  { id: 'switch', entry: 'switch' },
  // The single slider: the root is the stop, the 4dp bar's frame carries the ring.
  { id: 'slider', entry: 'sliders' },
  // Range mode: the root is not a stop; the first thumb's a11y box groups its own ring.
  {
    id: 'slider-range',
    entry: 'sliders',
    params: { range: true },
  },
  // The segmented group: one roving stop, the ring drawn on the focused segment's shell.
  { id: 'segmented', entry: 'segmented-buttons' },
  // A family that took the ring this round: the leading action is the first stop.
  { id: 'split-button', entry: 'split-button' },
  // The Expressive FAB: its only label is the tooltip, which draws no ring, so the face draws its
  // own sys ring.
  {
    id: 'fab-animated',
    entry: 'fab',
    params: { component: 'animated' },
  },
  // The labeled (Extended) form: its sets publish no focus rows either, so the sys ring again.
  { id: 'extended-fab', entry: 'extended-fab' },
  // The baseline color set: the one set publishing `focus.indicator` rows.
  {
    id: 'fab-surface',
    entry: 'fab',
    params: { component: 'fab', variant: 'surface' },
  },
  // A tonal-container set: no `focus.indicator` rows, so the sys ring again.
  {
    id: 'fab-primary',
    entry: 'fab',
    params: { component: 'fab', variant: 'primary' },
  },
  // A tooltip-wrapped icon button: the wrapper draws no ring, the face its own circular one.
  {
    id: 'icon-button-tooltip',
    entry: 'icon-buttons',
    params: { tooltip: 'Add to favorites' },
  },
  // The docked picker's month trigger is its first stop: the ring sits on the trigger itself.
  {
    id: 'date-picker-nav',
    entry: 'date-pickers',
    params: { component: 'docked' },
  },
  // The labelled checkbox: the row is the one 48dp control and its projected 40dp circle draws
  // the ring through `group-focus-visible/md-checkbox:`.
  {
    id: 'checkbox-row',
    entry: 'checkbox',
    params: { label: 'Checkbox' },
  },
  // The bar's first destination: the ring and the focus layer ride the item's indicator overlay
  // through `group-focus-visible/md-nav-bar-item:`.
  { id: 'nav-bar', entry: 'navigation-bar' },
  // The carousel's first item: the state layer above the media follows
  // `group-focus-visible/md-carousel-item:`.
  { id: 'carousel', entry: 'carousel' },
]

for (const scenario of SCENARIOS) {
  test(`focus ring screenshot: ${scenario.id}`, async () => {
    const app = await open(`../../playgrounds/${scenario.entry}/App.tsx`, {
      clock: {},
      width: 1200,
      height: 900,
      host: {
        params: {
          view: 'props',
          // A string: `readLaunch` reads `bare` from the parameters as `'1'` or `'true'`.
          bare: '1',
          ...scenario.params,
        },
      },
    })
    await app.screenshot(`artifacts/screenshots/focus-rings-${scenario.id}-rest.png`)
    await app.keyboard.press('tab')
    await app.screenshot(`artifacts/screenshots/focus-rings-${scenario.id}-focus.png`)
  }, 120_000)
}

/**
 * The range picker's day cell, which is not the picker's first stop: the inline picker's stops
 * come in the order its keyboard suite documents (month, year, previous, next, then the grid's
 * ONE active day), so five Tabs land on the range's anchor day. Its 40dp circle draws the ring
 * and the focus layer through `group-focus-visible/md-range-day:`.
 */
test('focus ring screenshot: date-range-day', async () => {
  const app = await open('../../playgrounds/date-pickers/App.tsx', {
    clock: {},
    width: 1200,
    height: 900,
    host: {
      params: {
        view: 'props',
        bare: '1',
        component: 'range',
      },
    },
  })
  await app.screenshot('artifacts/screenshots/focus-rings-date-range-day-rest.png')
  for (let i = 0; i < 5; i++)
    await app.keyboard.press('tab')
  await app.screenshot('artifacts/screenshots/focus-rings-date-range-day-focus.png')
}, 120_000)
