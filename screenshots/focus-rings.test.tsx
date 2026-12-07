/**
 * Keyboard focus-ring screenshots: the resting face beside the same subject while
 * the keyboard holds the focus, for the families that grew the ring this round.
 * Radio, checkbox, switch and slider paint the ring alone (no 10% focus layer);
 * segmented buttons and the split button keep their focus fill and add the ring.
 * Each test opens the family's playground bare (`bare=1`: the subject alone, no
 * bar or knob panel), takes the resting picture, presses Tab once (the subject's
 * only stop), and takes the focused one.
 *
 * On demand only: `nsh test screenshots/focus-rings.test.tsx --target web`.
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
]

for (const scenario of SCENARIOS) {
  test(`focus ring screenshot: ${scenario.id}`, async () => {
    const app = await open(`../playgrounds/${scenario.entry}/App.tsx`, {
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
