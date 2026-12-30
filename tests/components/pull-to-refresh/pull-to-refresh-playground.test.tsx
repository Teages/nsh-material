/**
 * PullToRefresh — the prop combinations, driven through the pull to refresh
 * playground.
 *
 * The playground's knobs are the wrapper's props, so a combination is an
 * address (`indicator=baseline&disabled=true`) rather than a fixture row. What
 * is asserted is the component's: the refresh a pull past the threshold
 * reports, the in-flight announcement it mounts, the `refreshing` gate, the
 * `disabled` gate across every indicator, and the default chrome the slot
 * replaces. The residual curve and the pull value a caller's indicator receives
 * stay on the fixture (`tests/components/pull-to-refresh/pull-to-refresh.test.tsx`),
 * as the AnimatedValue readouts need a caller element no knob carries. The
 * playground's own wiring is `playgrounds/pull-to-refresh/pull-to-refresh.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { layoutNode } from '../../layout-query'
import { events, openPlayground } from '../../playground'

const INDICATORS = ['expressive', 'baseline', 'custom'] as const

function openPull(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('pull-to-refresh', params, options)
}

/** Drags past the 80dp threshold through the scroll's resistance. */
async function pull(app: App): Promise<void> {
  await app.drag('id:subject-scroll', { y: 400 })
  await app.wait(50)
}

/** How many refreshes the area asked the caller for. */
function refreshes(app: App): number {
  return events(app, 'onRefresh').length
}

test('drag: a pull past the threshold reports one refresh and announces it, in every indicator', async () => {
  for (const indicator of INDICATORS) {
    const app = await openPull({ indicator })
    expect(app.shows('role:progressbar[Refreshing]')).toBe(false)
    expect(app.shows('id:subject-status')).toBe(false)
    await pull(app)
    expect(refreshes(app)).toBe(1)
    // The announced in-flight refresh is a status node (role + label + busy)
    // separate from the scroll content; the default chrome's spinner is
    // decorative (`accessibilityElementsHidden` on its host).
    expect(app.shows('role:progressbar[Refreshing]')).toBe(true)
    expect(app.shows('id:subject-status')).toBe(true)
    // The gate, on the same mounted instance: a second pull while in flight
    // is not another refresh.
    await pull(app)
    expect(refreshes(app)).toBe(1)
  }
})

test('refreshing: an in-flight area refuses the pull, and clearing the flag reopens it', async () => {
  const app = await openPull({ refreshing: true })
  expect(app.shows('id:subject-status')).toBe(true)
  await pull(app)
  expect(refreshes(app)).toBe(0)

  // The caller answers: the flag goes back to false on the mounted area.
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-refreshing')
  await app.waitFor('id:subject-status', { state: 'gone' })
  await pull(app)
  expect(refreshes(app)).toBe(1)
})

test('disabled: the area refuses the refresh in every indicator', async () => {
  for (const indicator of INDICATORS) {
    const app = await openPull({ indicator, disabled: true })
    await pull(app)
    expect(refreshes(app)).toBe(0)
    expect(app.shows('id:subject-status')).toBe(false)
  }
})

test('default indicator: the Material chrome is mounted, and a caller indicator keeps precedence', async () => {
  // The default is the M3 Expressive contained LoadingIndicator: the 48dp
  // box inside the clipping strip — the caller slot is empty.
  const expressive = await openPull({ indicator: 'expressive' })
  expect(expressive.shows('id:subject-default-indicator')).toBe(true)
  // The box is translated above the clipping strip at rest, so 0.12's drawn
  // selectors and layout skip it; the layout tree still has the mounted box.
  expect(layoutNode(expressive, 'subject-default-indicator-box')).toBeDefined()
  expect(layoutNode(expressive, 'subject-default-indicator-content')).toBeDefined()
  expect(expressive.shows('id:subject-indicator')).toBe(false)
  const expressiveBox = layoutNode(expressive, 'subject-default-indicator-box')!.frame
  expect(expressiveBox.width).toBe(48)
  expect(expressiveBox.height).toBe(48)
  // The refresh path keeps the chrome mounted (the content swaps to the
  // indeterminate loop while refreshing).
  await pull(expressive)
  expect(expressive.shows('id:subject-default-indicator-content')).toBe(true)
  expect(expressive.shows('role:progressbar[Refreshing]')).toBe(true)

  // `indicatorVariant: 'baseline'` opts into the 40dp baseline box while
  // keeping the same chrome, refresh trigger and announcement.
  const baseline = await openPull({ indicator: 'baseline' })
  expect(baseline.shows('id:subject-default-indicator')).toBe(true)
  expect(layoutNode(baseline, 'subject-default-indicator-box')).toBeDefined()
  expect(layoutNode(baseline, 'subject-default-indicator-content')).toBeDefined()
  expect(baseline.shows('id:subject-indicator')).toBe(false)
  const baselineBox = layoutNode(baseline, 'subject-default-indicator-box')!.frame
  expect(baselineBox.width).toBe(40)
  expect(baselineBox.height).toBe(40)
  await pull(baseline)
  expect(refreshes(baseline)).toBe(1)
  expect(baseline.shows('id:subject-default-indicator-content')).toBe(true)
  expect(baseline.shows('role:progressbar[Refreshing]')).toBe(true)

  // A caller `indicator` replaces the default entirely: the slot mounts and
  // no default chrome does.
  const custom = await openPull({ indicator: 'custom' })
  expect(custom.shows('id:subject-indicator')).toBe(true)
  expect(custom.shows('id:subject-default-indicator')).toBe(false)
  expect(custom.shows('id:subject-default-indicator-box')).toBe(false)
})

test('custom slot: the caller band sits inside the clipped threshold strip', async () => {
  const app = await openPull({ indicator: 'custom', threshold: 40 })
  const strip = layoutNode(app, 'subject-indicator')!.frame
  const box = layoutNode(app, 'subject-indicator-box')!.frame
  // The slot carries the IndicatorBox geometry for any caller content: a
  // threshold-tall band inside the strip with the baseline shadow bleed below it.
  expect(strip.height).toBe(40 + 16)
  expect(box.height).toBe(40)
})
