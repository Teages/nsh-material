// ---------------------------------------------------------------------------
// PullToRefresh (src/components/pull-to-refresh/index.tsx) — the wrapper over nsh's native
// pull-to-refresh host. Layers: PURE threshold/scale pins, the token
// definitions, and the CALLER's indicator slot — the AnimatedValue it receives
// (sampled in the fixture) and the transform it binds to it, which no knob
// carries. The prop combinations (the refresh a pull reports, the in-flight
// announcement, the `refreshing`/`disabled` gates and the default chrome the
// slot replaces) are `./pull-to-refresh-playground.test.tsx`'s. The native
// spinner's pixels and the resistance curve are platform-side and excluded.
// ---------------------------------------------------------------------------

import type { App } from 'nsh/test'
import { expect, open, test } from 'nsh/test'

import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import {
  pullRefreshAlphaTarget,
  pullRefreshArrow,
  pullRefreshArrowFrame,
  pullRefreshProgress,
  pullRefreshScale,
} from '../../../src/components/pull-to-refresh/index'
import {
  pullIndicatorOffsets,
  pullIndicatorStripHeight,
  pullToRefreshFocusRing,
} from '../../../src/components/pull-to-refresh/layout'
import {
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,
} from '../../../src/components/pull-to-refresh/tokens'
import { layoutNode } from '../../layout-query'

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

test('pull arrow: the pinned ArrowValues table (arc angles, head scale, over-pull)', () => {
  // Derived independently from PullToRefresh.kt:822-950: the first 40% of
  // the pull trims the arc, the over-pull tension stretches the head's turn,
  // and the angles are DEGREES (androidx multiplies the turn by 360).
  const expectArrow = (
    progress: number,
    rotation: number,
    startAngle: number,
    endAngle: number,
    scale: number,
  ) => {
    const arrow = pullRefreshArrow(progress)
    expect(arrow.rotation).toBeCloseTo(rotation, 10)
    expect(arrow.startAngle).toBeCloseTo(startAngle, 10)
    expect(arrow.endAngle).toBeCloseTo(endAngle, 10)
    expect(arrow.scale).toBeCloseTo(scale, 10)
  }
  // 0..0.4: adjusted 0 → rotation -0.125 (start = end = -45°), no head.
  expectArrow(0, -0.125, -45, -45, 0)
  expectArrow(0.4, -0.125, -45, -45, 0)
  // 0.7: adjusted 0.5, endTrim 0.4 → rotation -0.025, end 135°, scale 0.5.
  expectArrow(0.7, -0.025, -9, 135, 0.5)
  // 1 (the threshold): rotation 0.075, start 27°, end 315°, scale 1.
  expectArrow(1, 0.075, 27, 315, 1)
  // 1.5: tension 0.5 → tensionPercent 0.4375, rotation 0.29375, end 393.75°.
  expectArrow(1.5, 0.29375, 105.75, 393.75, 1)
  // 3: the tension clamps at 2 → tensionPercent 1, rotation 0.575, end 495°.
  expectArrow(3, 0.575, 207, 495, 1)
  // A negative (or non-finite) progress reads as the rest row.
  expectArrow(-1, -0.125, -45, -45, 0)
})

test('pull arrow alpha target: the pinned progress >= 1 flip', () => {
  // PullToRefresh.kt:825 `derivedStateOf progress() >= 1f` → MaxAlpha (1),
  // else MinAlpha (0.3). The component springs the AnimatedValue to this
  // target; only the detection is a poll.
  expect(pullRefreshAlphaTarget(79.9, 80)).toBe(0.3)
  expect(pullRefreshAlphaTarget(80, 80)).toBe(1)
  expect(pullRefreshAlphaTarget(200, 80)).toBe(1)
})

test('pull arrow frame: the pinned translate-then-rotate-around-CENTER order', () => {
  const frame = pullRefreshArrowFrame(1)
  // At the threshold: the path lands at the arc's edge (radius 6.75 + center
  // 8 − half arrow 5) at y = center − stroke (8 − 2.5).
  expect(frame.pivot).toEqual({ x: 8, y: 8 })
  expect(frame.points[0].x).toBeCloseTo(9.75, 10)
  expect(frame.points[0].y).toBeCloseTo(5.5, 10)
  expect(frame.points[1].x).toBeCloseTo(14.75, 10)
  expect(frame.points[1].y).toBeCloseTo(10.5, 10)
  expect(frame.points[2].x).toBeCloseTo(19.75, 10)
  expect(frame.points[2].y).toBeCloseTo(5.5, 10)
  expect(frame.arcRadius).toBeCloseTo(6.75, 10)
  expect(frame.stroke).toBeCloseTo(2.5, 10)
  expect(frame.scale).toBeCloseTo(1, 10)
  // The outer rotate receives the turn FRACTION as degrees (the pinned
  // DrawScope quirk); the head adds the END angle minus the stroke.
  expect(frame.outerRotation).toBeCloseTo(0.075 * Math.PI / 180, 12)
  expect(frame.headRotation).toBeCloseTo((0.075 + 315 - 2.5) * Math.PI / 180, 12)
  expect(frame.startAngle).toBeCloseTo(27 * Math.PI / 180, 12)
  expect(frame.endAngle).toBeCloseTo(315 * Math.PI / 180, 12)
  // The transform order: the points are the TRANSLATED path, then the
  // pinned DrawScope.rotate turns the CANVAS about its center (8,8) — not
  // about the arrow's local origin. Applying the rotation matrix by hand
  // lands the head where the pinned code draws it.
  const cos = Math.cos(frame.headRotation)
  const sin = Math.sin(frame.headRotation)
  const rotated = frame.points.map(p => ({
    x: frame.pivot.x + (p.x - frame.pivot.x) * cos - (p.y - frame.pivot.y) * sin,
    y: frame.pivot.y + (p.x - frame.pivot.x) * sin + (p.y - frame.pivot.y) * cos,
  }))
  expect(rotated[0].x).toBeCloseTo(7.343, 3)
  expect(rotated[0].y).toBeCloseTo(5.020, 3)
  expect(rotated[1].x).toBeCloseTo(14.408, 3)
  expect(rotated[1].y).toBeCloseTo(4.721, 3)
  expect(rotated[2].x).toBeCloseTo(14.109, 3)
  expect(rotated[2].y).toBeCloseTo(-2.344, 3)
})

/** A view's untransformed layout frame, including a view clipped at rest. */
function frameOf(app: App, id: string) {
  const node = layoutNode(app, id)
  if (node === undefined)
    throw new Error(`no view matches id:${id}`)
  return node.frame
}

test('pull to refresh: a custom indicator receives a nonzero pull value', async () => {
  const app = await open('../../fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-custom-caption')
  // The indicator sits clipped above the strip at rest, so 0.12's drawn texts
  // do not list its readout until a pull brings it in.
  expect(app.texts()).toContain('custom:0 refreshing:no')
  expect(layoutNode(app, 'pull-custom-indicator-content')).toBeDefined()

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
  const app = await open('../../fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-scale-caption')
  expect(app.texts()).toContain('scaling:0 refreshing:no')
  expect(layoutNode(app, 'pull-scale-indicator-content')).toBeDefined()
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

test('geometry: the indicator travels to the threshold boundary, so threshold ≠ 80 stays flush', () => {
  // nsh uses `refreshIndicator.height = threshold` for both the pull trigger and
  // the room kept above the content. The indicator's travel follows that same
  // threshold: at 40 its bottom edge ends at 40; at 160 it sits flush at 160.
  expect(pullIndicatorOffsets({ size: 40, travel: 40 })).toEqual({
    rest: -40,
    atThreshold: 0,
  })
  expect(pullIndicatorOffsets({ size: 40, travel: 80 })).toEqual({
    rest: -40,
    atThreshold: 40,
  })
  expect(pullIndicatorOffsets({ size: 40, travel: 160 })).toEqual({
    rest: -40,
    atThreshold: 120,
  })
  // A caller-drawn slot is a threshold-tall band: at rest it sits fully above
  // the strip; at the threshold its bottom edge is the content boundary.
  expect(pullIndicatorOffsets({ size: 80, travel: 80 })).toEqual({
    rest: -80,
    atThreshold: 0,
  })
  expect(pullIndicatorStripHeight(40)).toBe(56)
  expect(pullIndicatorStripHeight(80)).toBe(96)
  expect(pullIndicatorStripHeight(160)).toBe(176)
  // Without a shadow (the expressive default's Level0), the strip is the bare travel.
  expect(pullIndicatorStripHeight(80, null)).toBe(80)
})

test('focus ring: the scroll host uses the sys 3dp secondary ring 2dp outside', () => {
  const md = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))
  expect(pullToRefreshFocusRing(md)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: md.sys.color.secondary(),
    outlineStyle: 'solid',
  })
})

test('scroll host: named as a group, and the custom slot clips a threshold-tall indicator band', async () => {
  const app = await open('../../fixtures/pull-to-refresh.tsx', { clock: {}, height: 3000 })
  await app.waitFor('id:pull-custom-caption')
  expect(app.accessibility('id:pull-custom-scroll')).toMatchObject({
    role: 'group',
    label: 'Scrollable content',
  })
  const root = frameOf(app, 'pull-custom')
  const strip = frameOf(app, 'pull-custom-indicator')
  const box = frameOf(app, 'pull-custom-indicator-box')
  const indicator = frameOf(app, 'pull-custom-indicator-content')
  // The slot is the IndicatorBox equivalent: a fixed 80dp band inside the 96dp
  // clipping strip, with the caller's 60dp content bottom-aligned at the
  // threshold boundary (the band translates above the strip at rest).
  expect(strip.y).toBe(root.y)
  expect(strip.height).toBe(96)
  expect(box.y).toBe(root.y)
  expect(box.height).toBe(80)
  expect(indicator.y + indicator.height).toBe(root.y + 80)

  // After the pull starts a refresh, the band holds the threshold position and
  // the indicator still ends exactly at the 80dp boundary.
  await app.drag('id:pull-custom-scroll', { y: 400 })
  await app.waitFor('text:custom:1 refreshing:yes')
  const held = frameOf(app, 'pull-custom-indicator-content')
  expect(held.y + held.height).toBe(root.y + 80)
})

test('threshold geometry: the default strip and travel follow threshold at 40 and 160', async () => {
  const app = await open('../../fixtures/pull-to-refresh.tsx', { clock: {}, height: 3000 })
  await app.waitFor('id:pull-threshold-40-row')
  for (const threshold of [40, 160]) {
    const root = app.layout(`id:pull-threshold-${threshold}`)!
    const strip = app.layout(`id:pull-threshold-${threshold}-default-indicator`)!
    const box = app.layout(`id:pull-threshold-${threshold}-default-indicator-box`)!
    // The default is the M3 Expressive contained LoadingIndicator: a 48dp
    // box with a Level0 elevation (no shadow), so the clipping strip is the
    // bare threshold travel with no bleed.
    expect(strip.height).toBe(threshold)
    expect(box.width).toBe(48)
    expect(box.height).toBe(48)
    expect(box.x).toBe(root.x + (root.width - box.width) / 2)
  }
})

test('token definitions: the threshold is an addressable comp.pullToRefresh row', () => {
  // The family's declaration contract only: the registration name and the
  // one value channel a caller reads directly. The ROW ADDRESSES (including
  // the indicator chrome added in R25) and the every-`*.color`-leaf-is-a-role
  // form rule belong to the global guard, tests/foundation/token-naming.test.tsx
  // (it walks every registered set, this family included).
  expect(PULL_TO_REFRESH_TOKEN_NAME).toBe('pullToRefresh')
  expect(
    (PULL_TO_REFRESH_TOKENS as { threshold: number }).threshold,
  ).toBe(80)
  expect(
    (PULL_TO_REFRESH_TOKENS as { loadingIndicator: { size: number } }).loadingIndicator.size,
  ).toBe(48)
})

test('Enter refreshes the focused scroll area once while it is idle', async () => {
  const app = await open('../../fixtures/pull-to-refresh.tsx', { clock: {}, platform: 'web' })
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('role:progressbar[Refreshing inbox]')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('custom:1 refreshing:yes')
})
