// ---------------------------------------------------------------------------
// PullToRefresh (src/components/pull-to-refresh/index.tsx) — the wrapper over nsh's native
// pull-to-refresh host. Layers: PURE threshold/scale pins, the token
// definitions, and REAL drag-past-top interactions whose reports come back
// through the fixture's captions and its sampled pullValue peaks. The native
// spinner's pixels and the resistance curve are platform-side and excluded.
// ---------------------------------------------------------------------------

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import {
  pullRefreshAlphaTarget,
  pullRefreshArrow,
  pullRefreshArrowFrame,
  pullRefreshProgress,
  pullRefreshScale,
} from '../../../src/components/pull-to-refresh/index'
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

test('pull to refresh: dragging past the top refreshes, and completion clears the state', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-basic-caption')
  expect(app.texts()).toContain('basic:0 refreshing:no')
  // No in-flight status before the gesture (the fixture's busy row is
  // already refreshing, so match THIS row's label, not the global role).
  expect(app.shows('role:progressbar[Refreshing basic]')).toBe(false)
  expect(app.shows('id:pull-basic-status')).toBe(false)

  // The default Material indicator drives the app-drawn pull mode (the
  // native spinner is hidden), so the gesture travels the pinned 80dp
  // threshold through the scroll's resistance — the same 400pt drag the
  // custom-indicator rows already use (a 220pt one no longer reaches it).
  await app.drag('id:pull-basic-scroll', { y: 400 })
  expect(app.texts()).toContain('basic:1 refreshing:yes')
  // The announced in-flight refresh is this 1×1 status node (role + label
  // + busy), separate from the scroll content; the default chrome's
  // spinner is decorative (`accessibilityElementsHidden` on its host).
  expect(app.shows('role:progressbar[Refreshing basic]')).toBe(true)
  expect(app.shows('id:pull-basic-status')).toBe(true)
  await app.press('id:pull-basic-finish')
  expect(app.texts()).toContain('basic:1 refreshing:no')
  expect(app.shows('role:progressbar[Refreshing basic]')).toBe(false)
  expect(app.shows('id:pull-basic-status')).toBe(false)

  await app.drag('id:pull-basic-scroll', { y: 400 })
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
  await app.drag('id:pull-busy-scroll', { y: 400 })
  expect(app.texts()).toContain('busy-calls:0')
  await app.press('id:pull-busy-finish')
  await app.drag('id:pull-busy-scroll', { y: 400 })
  expect(app.texts()).toContain('busy-calls:1')
})

test('pull to refresh: disabled refuses refreshes and scrolling', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-disabled-caption')
  expect(app.texts()).toContain('disabled-calls:0')
  await app.drag('id:pull-disabled-scroll', { y: 400 })
  expect(app.texts()).toContain('disabled-calls:0')
})

test('token definitions: the threshold is an addressable comp.pullToRefresh row', () => {
  // The family's declaration contract only: the registration name and the
  // one value channel a caller reads directly. The ROW ADDRESSES (including
  // the indicator chrome added in R25) and the every-`*.color`-leaf-is-a-role
  // form rule belong to the global guard, tests/foundation/token-naming.spec.tsx
  // (it walks every registered set, this family included).
  expect(PULL_TO_REFRESH_TOKEN_NAME).toBe('pullToRefresh')
  expect(
    (PULL_TO_REFRESH_TOKENS as { threshold: number }).threshold,
  ).toBe(80)
})

test('default indicator: the Material chrome is mounted, and a caller indicator keeps precedence', async () => {
  const app = await open('./tests/fixtures/pull-to-refresh.tsx', { clock: {} })
  await app.waitFor('id:pull-basic-caption')
  // The wrapper draws the androidx PullToRefreshDefaults chrome (the 80dp
  // strip, the 40dp box and its content) — no caller indicator on this row,
  // and the native spinner is hidden.
  expect(app.shows('id:pull-basic-default-indicator')).toBe(true)
  expect(app.shows('id:pull-basic-default-indicator-box')).toBe(true)
  expect(app.shows('id:pull-basic-default-indicator-content')).toBe(true)
  // The refresh path keeps the chrome mounted (the content swaps to the
  // pinned circular indicator while refreshing).
  await app.drag('id:pull-basic-scroll', { y: 400 })
  expect(app.texts()).toContain('basic:1 refreshing:yes')
  expect(app.shows('id:pull-basic-default-indicator-content')).toBe(true)
  await app.press('id:pull-basic-finish')
  await app.waitFor('text:basic:1 refreshing:no')
  // A caller `indicator` replaces the default entirely (the existing custom
  // path): its row has its own overlay and NO default chrome.
  expect(app.shows('id:pull-custom-indicator')).toBe(true)
  expect(app.shows('id:pull-custom-default-indicator')).toBe(false)
  expect(app.shows('id:pull-custom-default-indicator-box')).toBe(false)
})
