/**
 * TopAppBar — presses, the caller-driven slots and the scroll behaviors.
 *
 * The per-size title/subtitle typography, the `comp.appBar.*` row map, the
 * bar container colors (rest / on-scroll / dark) and the override surface are
 * DECLARED in `./tokens.ts`, so nothing here replays
 * `comp.appBar.* → md.sys.* → #hex`, the row inventory or a theme override:
 * resolution and overrides are the token core's
 * (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`,
 * `material-theme.test.tsx`) and the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`.
 *
 * EVIDENCE BOUNDARY: headless `spanStyle` never populates backgroundColor, so
 * the former color probes spoke for the resolver, not for the bar's pixels —
 * both are gone. Container pixels, shadows and the tint interpolation stay
 * with `tools/screenshots/`.
 *
 * What is left is what a declaration cannot answer and a playground cannot
 * hold: the adaptive-action overflow (a real width measurement of the bar's
 * own frame, which the stage's fixed width cannot drive), the trigger's name,
 * the badge slots (the caller's elements and the descriptors' spoken names),
 * and an ELEMENT title (placed once by the visible cell while both invisible
 * text probes are mounted — the fixture counts its builds and disposals — and
 * not measured). The prop combinations (press routing, the STRING title as the
 * heading at every size and phase, the center-aligned name slots, the flexible sizes'
 * collapse, the pinned/enterAlways offset math, the caller's second row and the
 * platform press branches) are `./top-app-bar-playground.test.tsx`'s.
 */

import { expect, open, test } from 'nsh/test'
import {
  appBarBottomTitleAlpha,
  appBarCenterTitleOffset,
  appBarCollapsedFraction,
  appBarCollapsedHeight,
  appBarTopTitleAlpha,
} from '../../../src/components/top-app-bar/geometry'
import { flexibleTitlePadding } from '../../../src/components/top-app-bar/layout'
import { appBarTakesOnScroll } from '../../../src/components/top-app-bar/scroll'

test('flexible title box: the expanded headline starts 16dp in and ends 4dp from the edge, centered on both insets', () => {
  // androidx TopAppBarLayout: the expanded row has no navigation icon, so
  // `start = TopAppBarTitleInset (12)` plus the title's own 4dp padding; the
  // bottom padding is the fit-clamped size row.
  expect(flexibleTitlePadding(24)).toEqual({
    paddingLeft: 16,
    paddingRight: 4,
    paddingBottom: 24,
  })
  expect(flexibleTitlePadding(0, true)).toEqual({
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 0,
  })
})

test('center-aligned title: centered on the full bar, then clamped between the leading slot and actions', () => {
  // androidx placeTopAppBar centers the title on the entire bar width, not the
  // leading↔actions span; a 254dp bar with a 48dp leading control and 96dp of
  // actions puts a 40dp title at x=107 (offset 55 from the 52dp start boundary).
  const bar = {
    barWidth: 254,
    leadingWidth: 48,
    actionWidth: 96,
    leadingSpace: 4,
    trailingSpace: 4,
  }
  expect(appBarCenterTitleOffset({ ...bar, titleWidth: 40 })).toBe(55)
  // The same title's span midpoint would be x=83, 24dp left of the bar center.
  expect(appBarCenterTitleOffset({ ...bar, titleWidth: 40 })).not.toBe(31)
  // A wider title whose centered box would cross the actions clamps to their edge
  // (right edge 154 = 254 - 4 - 96), leaving the leading side slack.
  expect(appBarCenterTitleOffset({ ...bar, titleWidth: 80 })).toBe(22)
  // A title that fills the whole span starts at the start boundary; one wider than
  // the span is capped to it and starts there too.
  expect(appBarCenterTitleOffset({ ...bar, titleWidth: 102 })).toBe(0)
  expect(appBarCenterTitleOffset({ ...bar, titleWidth: 200 })).toBe(0)
  // Clamp the other way: a wide title with small actions gives way to the leading slot.
  expect(appBarCenterTitleOffset({
    ...bar,
    actionWidth: 0,
    titleWidth: 190,
  })).toBe(0)
  // Without a leading slot the 12dp TopAppBarTitleInset still bounds the start (x=16).
  expect(appBarCenterTitleOffset({
    ...bar,
    leadingWidth: 0,
    titleWidth: 40,
  })).toBe(91)
})

test('scroll fill: only a behavior that reacts to scrolling takes the on-scroll face', () => {
  // androidx AppBar.kt ~2691: a null scrollBehavior keeps overlappedFraction
  // at 0, so the scrolled color and elevation never show, however far the
  // page has scrolled.
  for (const offset of [0, 8, 120, 400]) {
    expect(appBarTakesOnScroll({ offset, behavior: 'none' })).toBe(false)
    expect(appBarTakesOnScroll({ offset, behavior: undefined })).toBe(false)
  }
  expect(appBarTakesOnScroll({ offset: 0, behavior: 'pinned' })).toBe(false)
  expect(appBarTakesOnScroll({ offset: 7, behavior: 'pinned' })).toBe(false)
  expect(appBarTakesOnScroll({ offset: 8, behavior: 'pinned' })).toBe(true)
  expect(appBarTakesOnScroll({ offset: 120, behavior: 'enterAlways' })).toBe(true)
})

test('exitUntilCollapsed geometry: collapse fraction, clamped height and title alphas', () => {
  // Fraction: expanded 112, chrome 64, travel 48. Negative and zero stay at
  // rest; the travel midpoint is half collapsed; the range end and beyond pin at 1.
  expect(appBarCollapsedFraction(-10, 112, 64)).toBe(0)
  expect(appBarCollapsedFraction(0, 112, 64)).toBe(0)
  expect(appBarCollapsedFraction(24, 112, 64)).toBe(0.5)
  expect(appBarCollapsedFraction(48, 112, 64)).toBe(1)
  expect(appBarCollapsedFraction(200, 112, 64)).toBe(1)
  // Subtitle expanded height 136 leaves a 72 range: 36 is halfway.
  expect(appBarCollapsedFraction(36, 136, 64)).toBe(0.5)
  // No travel (64/64) never collapses, whatever the offset.
  expect(appBarCollapsedFraction(24, 64, 64)).toBe(0)

  // Height clamps between chrome and expanded at both ends.
  expect(appBarCollapsedHeight(112, 64, 0)).toBe(112)
  expect(appBarCollapsedHeight(112, 64, 0.5)).toBe(88)
  expect(appBarCollapsedHeight(112, 64, 1)).toBe(64)
  expect(appBarCollapsedHeight(112, 64, 2)).toBe(64)
  expect(appBarCollapsedHeight(112, 64, -1)).toBe(112)
  expect(appBarCollapsedHeight(64, 64, 0.5)).toBe(64)

  // The chrome row's small title/subtitle fade IN with the cubic-bezier easing,
  // clamped at both ends; the expanded row's title/subtitle fade linearly OUT.
  expect(appBarTopTitleAlpha(0)).toBe(0)
  expect(appBarTopTitleAlpha(1)).toBe(1)
  expect(appBarTopTitleAlpha(-1)).toBe(0)
  expect(appBarTopTitleAlpha(2)).toBe(1)
  expect(appBarBottomTitleAlpha(0)).toBe(1)
  expect(appBarBottomTitleAlpha(0.25)).toBe(0.75)
  expect(appBarBottomTitleAlpha(0.5)).toBe(0.5)
  expect(appBarBottomTitleAlpha(1)).toBe(0)
  expect(appBarBottomTitleAlpha(-1)).toBe(1)
  expect(appBarBottomTitleAlpha(2)).toBe(0)
  expect(appBarTopTitleAlpha(0.5)).toBeGreaterThan(0)
  expect(appBarTopTitleAlpha(0.5)).toBeLessThan(appBarTopTitleAlpha(0.8))
  expect(appBarTopTitleAlpha(0.8)).toBeLessThanOrEqual(1)
  expect(appBarTopTitleAlpha(1)).toBe(1)
})

test('a11y: the adaptive overflow trigger is named', async () => {
  const app = await open('../../fixtures/top-app-bar.tsx', { clock: {} })
  // The adaptive overflow trigger is named, and it reports its open state:
  // `expanded={overflowOpen()}` on the app bar's IconButton feeds
  // `accessibilityState.expanded` (button/index.tsx's IconButton block). The
  // headless harness exposes no accessibilityState reader (test.d.ts has
  // count/shows/texts/value only), so, like the list family's states, that
  // channel is pinned by the source and this suite pins the trigger's name,
  // role and press path.
  await app.setViewport(320, 844)
  await app.waitFor('label:More options')
  expect(app.shows('role:button[More options]')).toBe(true)
})

test('badge slot: a descriptor action is ONE element whose name carries the badge text after it', async () => {
  const app = await open('../../fixtures/top-app-bar.tsx', { clock: {} })
  // badges/accessibility.md §Labeling elements: "The accessibility label for
  // a badge item will be read after its navigation destination. Any numerical
  // badges will have their number read, while non-counting badges will simply
  // announce New notification." A descriptor makes the app bar own the
  // control, so the action stays ONE button whose name carries the text.
  expect(app.count('role:button[Notifications, 7]')).toBe(1)
  expect(app.count('role:button[Updates, New notification]')).toBe(1)
  // A badge whose `badgeLabel` is omitted is decoration to screen readers —
  // the action's name stays its own.
  expect(app.count('role:button[Inbox]')).toBe(1)
  // The drawn badges are the caller's elements: their count/mark renders…
  expect(app.shows('id:tab-badge-count-dot')).toBe(true)
  expect(app.shows('id:tab-badge-dot-mark')).toBe(true)
  expect(app.shows('id:tab-badge-silent-mark')).toBe(true)
  expect(app.texts()).toContain('7')
  // …and the descriptor carries the press (the badge does not intercept it).
  await app.press('id:tab-badge-count')
  await app.waitFor('text:Badge presses: 1')
  await app.press('id:tab-badge-dot')
  await app.waitFor('text:Badge presses: 2')
})

test('badge slot: the overflow row keeps the badge text after the row name (and the descriptor handler)', async () => {
  const app = await open('../../fixtures/top-app-bar.tsx', { clock: {} })
  // Wide: all eight descriptor actions fit, so the badge action is inline.
  // The title keeps its width, so "wide" is a viewport the row actually
  // fits in — the phone default is not that once the headline is reserved.
  await app.setViewport(1000, 844)
  await app.waitUntil(() => app.count('role:button[Notifications, 12]') === 1)
  expect(app.count('role:button[Notifications, 12]')).toBe(1)
  await app.setViewport(320, 844)
  await app.waitFor('id:tab-badge-adaptive-overflow')
  await app.press('id:tab-badge-adaptive-overflow')
  await app.waitFor('id:tab-badge-adaptive-overflow-panel')
  // The overflowed action is a menu row (one element) whose name composes
  // the same badge text — the row keeps parity with the inline control.
  expect(app.count('role:menuitem[Notifications, 12]')).toBe(1)
  // Choosing the row runs the DESCRIPTOR's own handler (the app bar owns the
  // control, so the index channel is not needed).
  await app.press('id:tab-badge-adaptive-overflow-item-7')
  await app.waitFor('text:Badge presses: 10')
})

test('adaptive actions: narrow width moves actions into the overflow menu and back', async () => {
  const app = await open('../../fixtures/top-app-bar.tsx', { clock: {} })
  // Wide: all eight actions fit, so no overflow indicator (AppBarRow shows
  // the indicator only when visible < total).
  await app.setViewport(1000, 800)
  await app.waitUntil(() => !app.shows('label:More options'))
  expect(app.shows('text:Settings')).toBe(false)
  // Narrow: the bar measures itself through onLayout, the reserved
  // indicator space drops the trailing actions into the Menu.
  await app.setViewport(320, 800)
  await app.waitFor('label:More options')
  await app.press('id:tab-adaptive-overflow')
  await app.waitFor('id:tab-adaptive-overflow-panel')
  // The headline keeps a full word (the bar reserves the title before
  // fitting actions). Search stays inline; the tail (Mail onward) is in
  // the menu, and choosing Photos still reports its index.
  expect(app.shows('role:header[Files]')).toBe(true)
  expect(app.shows('id:tab-adaptive-action-0')).toBe(true)
  expect(app.shows('id:tab-adaptive-overflow-item-0')).toBe(false)
  await app.waitFor('text:Mail')
  expect(app.shows('id:tab-adaptive-overflow-item-8')).toBe(true)
  expect(app.shows('text:Phone')).toBe(true)
  expect(app.shows('text:Camera')).toBe(true)
  expect(app.shows('text:Photos')).toBe(true)
  await app.press('id:tab-adaptive-overflow-item-11')
  await app.waitFor('text:Overflow: 12')
  // "These actions become visible again at larger sizes" (guidelines):
  // widening removes the indicator (the menu closes with it).
  await app.setViewport(1000, 800)
  await app.waitUntil(() => !app.shows('label:More options'))
})

test('element title: the caller\'s content sits in the title\'s place, interactive and placed once under both probes, and is let go when it leaves', async () => {
  const app = await open('../../fixtures/top-app-bar.tsx', { clock: {} })
  const stats = () => app.texts().find(text => text.startsWith('builds:')) ?? 'missing stats'
  const barHeight = () => app.layout('id:tab-element')?.height
  // The large size and `adaptiveActions` mount the two invisible text probes. The element is
  // placed ONCE — by the visible title cell — and no probe has built a copy of it to measure.
  expect(stats()).toBe('builds:1 disposed:0 presses:0')
  // It is the caller's own content: no header text wraps it, and its control takes a press.
  expect(app.count('id:tab-element >> role:header')).toBe(0)
  expect(app.count('id:tab-element >> role:button[Save]')).toBe(1)
  await app.press('id:tab-title-press')
  await app.waitFor('text:builds:1 disposed:0 presses:1')
  // A change INSIDE the title updates it in place: nothing rebuilds it.
  await app.press('id:dx-title-tick')
  await app.waitUntil(() => app.texts().includes('Saved 1'))
  expect(stats()).toBe('builds:1 disposed:0 presses:1')
  // The bar is not measured for an element: trading it for a string title leaves the height.
  const withElement = barHeight()
  await app.press('id:dx-title-kind')
  await app.waitFor('role:header[Inbox]')
  expect(app.count('id:tab-element >> role:header')).toBe(1)
  expect(barHeight()).toBe(withElement)
  // The element that left is let go — disposed once, never rebuilt while it was away.
  expect(stats()).toBe('builds:1 disposed:1 presses:1')
  // Traded back, it is built anew: once.
  await app.press('id:dx-title-kind')
  await app.waitFor('id:tab-title-press')
  expect(app.count('role:header[Inbox]')).toBe(0)
  expect(stats()).toBe('builds:2 disposed:1 presses:1')
})
