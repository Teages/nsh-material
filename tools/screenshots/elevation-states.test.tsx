/**
 * Elevation-state screenshots: families whose elevation lifts only in an interaction state
 * (rest L0 → hover/dragged L1–L4). A resting surface cannot show the lift, so each test opens
 * the family's playground bare (`bare=1`: the subject alone, no bar or knob panel), puts the
 * subject into the state that raises its shadow, and takes the picture.
 *
 * On demand only: `nsh test tools/screenshots/elevation-states.test.tsx --target web`.
 * PNGs land in `artifacts/screenshots/elevation-<scenario>.png`.
 *
 * References:
 * - .agents/skills/material-design/references/foundations/interaction/states.md
 * - .agents/skills/nsh-development/source-code/website/docs/testing-and-trace.md
 *   (§app.hover, §app.waitFor, §app.screenshot)
 */

import { open, test } from 'nsh/test'

/**
 * One subject: its playground, the launch parameters that put it into the elevated state, the
 * selector that proves the subject mounted, and the selector to hover (none for the dragged row,
 * whose lift is a prop).
 */
interface Scenario {
  id: string
  entry: string
  params?: Record<string, unknown>
  ready: string
  hover?: string
}

const SCENARIOS: Scenario[] = [
  // The open FAB menu: each item is a resting L0 row that lifts to L4 under the pointer.
  {
    id: 'fab-menu-hover-bottom',
    entry: 'fab-menu',
    params: { open: true, items: 'three' },
    ready: 'id:subject-item-live',
    hover: 'id:subject-item-live',
  },
  {
    id: 'fab-menu-hover-top',
    entry: 'fab-menu',
    params: { open: true, items: 'three' },
    ready: 'id:subject-item-post',
    hover: 'id:subject-item-post',
  },
  // The interactive filled card rests at L0 and lifts to L1 on hover.
  {
    id: 'card-filled-hover',
    entry: 'cards',
    params: { variant: 'filled', onPress: true },
    ready: 'id:subject',
    hover: 'id:subject',
  },
  // The interactive elevated card rests at L1 and lifts to L2 on hover.
  {
    id: 'card-elevated-hover',
    entry: 'cards',
    params: { variant: 'elevated', onPress: true },
    ready: 'id:subject',
    hover: 'id:subject',
  },
  // The selected flat filter chip lifts from L0 to L1 on hover.
  {
    id: 'chip-filter-hover',
    entry: 'chips',
    params: { variant: 'filter', selected: true },
    ready: 'id:subject',
    hover: 'id:subject',
  },
  // The carousel's first item at defaults: a resting L0 item that lifts on hover.
  {
    id: 'carousel-hover',
    entry: 'carousel',
    ready: 'id:subject-item-0',
    hover: 'id:subject-item-0',
  },
  // The baseline list's dragged row: held at L4 by the prop, with no pointer involved.
  {
    id: 'list-dragged',
    entry: 'lists',
    params: { variant: 'baseline', dragged: true },
    ready: 'id:subject',
  },
  // The animated FAB: its container lifts on hover.
  {
    id: 'fab-animated-hover',
    entry: 'fab',
    params: { component: 'animated' },
    ready: 'id:subject',
    hover: 'id:subject',
  },
]

for (const scenario of SCENARIOS) {
  test(`elevation state screenshot: ${scenario.id}`, async () => {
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
    await app.waitFor(scenario.ready)
    if (scenario.hover !== undefined)
      await app.hover(scenario.hover)
    await app.screenshot(`artifacts/screenshots/elevation-${scenario.id}.png`)
  }, 120_000)
}
