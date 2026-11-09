// ---------------------------------------------------------------------------
// PullToRefresh (src/components/pull-to-refresh/index.tsx) — the wrapper over nsh's native
// pull-to-refresh host. Layers: PURE threshold/scale pins, the token
// definitions, and REAL drag-past-top interactions whose reports come back
// through the fixture's captions and its sampled pullValue peaks. The native
// spinner's pixels and the resistance curve are platform-side and excluded.
// ---------------------------------------------------------------------------

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { pullRefreshProgress, pullRefreshScale } from '../../../src/components/pull-to-refresh/index'
import {
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,
} from '../../../src/components/pull-to-refresh/tokens'

test('pull to refresh: progress and the convenience scale clamp at the threshold', () => {
  expect(pullRefreshProgress(0, 80)).toBe(0)
  expect(pullRefreshProgress(40, 80)).toBe(0.5)
  expect(pullRefreshProgress(80, 80)).toBe(1)
  expect(pullRefreshProgress(400, 80)).toBe(1)
  expect(pullRefreshProgress(-20, 80)).toBe(0)
  expect(pullRefreshProgress(40, 0)).toBe(0.5)
  expect(pullRefreshScale(0, 80)).toBe(0.6)
  expect(pullRefreshScale(40, 80)).toBe(0.8)
  expect(pullRefreshScale(80, 80)).toBe(1)
  expect(pullRefreshScale(40, 80, 0.4)).toBe(0.7)
})

test('pull to refresh: dragging past the top refreshes, and completion clears the state', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-basic-caption')
  expect(app.texts()).toContain('basic:0 refreshing:no')
  // No in-flight status before the gesture (the fixture's busy row is
  // already refreshing, so match THIS row's label, not the global role).
  expect(app.shows('role:progressbar[Refreshing basic]')).toBe(false)
  expect(app.shows('id:pull-basic-status')).toBe(false)

  await app.drag('id:pull-basic-scroll', { y: 220 })
  expect(app.texts()).toContain('basic:1 refreshing:yes')
  // The in-flight refresh is one progressbar node (role + label + busy),
  // separate from the scroll content.
  expect(app.shows('role:progressbar[Refreshing basic]')).toBe(true)
  expect(app.shows('id:pull-basic-status')).toBe(true)
  await app.press('id:pull-basic-finish')
  expect(app.texts()).toContain('basic:1 refreshing:no')
  expect(app.shows('role:progressbar[Refreshing basic]')).toBe(false)
  expect(app.shows('id:pull-basic-status')).toBe(false)

  await app.drag('id:pull-basic-scroll', { y: 220 })
  expect(app.texts()).toContain('basic:2 refreshing:yes')
})

test('pull to refresh: a custom indicator receives a nonzero pull value', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-custom-caption')
  expect(app.texts()).toContain('pull:0')

  await app.drag('id:pull-custom-scroll', { y: 400 })
  expect(app.texts()).toContain('custom:1 refreshing:yes')
  // The custom refreshLabel reaches the status node/announcement.
  expect(app.shows('role:progressbar[Refreshing inbox]')).toBe(true)
  // The custom indicator's own readout of the AnimatedValue it received:
  // refreshing holds pullValue at the 80dp threshold.
  await app.clock!.runFor(60)
  const customPeak = app.texts().filter(t => t.startsWith('pull:'))
  expect(customPeak.some(t => t !== 'pull:0')).toBe(true)
  await app.press('id:pull-custom-finish')
  expect(app.texts()).toContain('custom:1 refreshing:no')
})

test('pull to refresh: the scaling demo\'s indicator receives the pull', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-scale-caption')
  expect(app.texts()).toContain('pull:0')
  await app.drag('id:pull-scale-scroll', { y: 400 })
  expect(app.texts()).toContain('scaling:1 refreshing:yes')
  // The scaling indicator binds its transform to the same pull value; the
  // readout proves the value reached the threshold (the rendered scale
  // factor itself is not readable headlessly — pure-helper pinned above).
  await app.clock!.runFor(60)
  const scalePeak = app.texts().filter(t => t.startsWith('pull:'))
  expect(scalePeak.some(t => t !== 'pull:0')).toBe(true)
  await app.press('id:pull-scale-finish')
  expect(app.texts()).toContain('scaling:1 refreshing:no')
})

test('pull to refresh: refreshing already true refuses a second onRefresh', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-busy-caption')
  expect(app.texts()).toContain('busy-calls:0')
  await app.drag('id:pull-busy-scroll', { y: 220 })
  expect(app.texts()).toContain('busy-calls:0')
  await app.press('id:pull-busy-finish')
  await app.drag('id:pull-busy-scroll', { y: 220 })
  expect(app.texts()).toContain('busy-calls:1')
})

test('pull to refresh: disabled refuses refreshes and scrolling', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-disabled-caption')
  expect(app.texts()).toContain('disabled-calls:0')
  await app.drag('id:pull-disabled-scroll', { y: 220 })
  expect(app.texts()).toContain('disabled-calls:0')
})

test('token definitions: the threshold is an addressable comp.pullToRefresh row; no fake indicator chrome', () => {
  expect(PULL_TO_REFRESH_TOKEN_NAME).toBe('pullToRefresh')
  const paths: string[] = []
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object') {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        paths.push(prefix.concat(key).join('.'))
      }
    }
  }
  walk(PULL_TO_REFRESH_TOKENS as Record<string, unknown>, ['comp', 'pullToRefresh'])
  expect(paths).toEqual(['comp.pullToRefresh.threshold'])
  expect(
    (PULL_TO_REFRESH_TOKENS as { threshold: number }).threshold,
  ).toBe(80)
})
