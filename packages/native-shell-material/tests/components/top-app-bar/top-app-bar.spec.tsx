/**
 * TopAppBar — presses, the caller-driven slots and the scroll behaviors.
 *
 * The per-size title/subtitle typography, the `comp.appBar.*` row map, the
 * bar container colors (rest / on-scroll / dark) and the override surface are
 * DECLARED in `./tokens.ts`, so nothing here replays
 * `comp.appBar.* → md.sys.* → #hex`, the row inventory or a theme override:
 * resolution and overrides are the token core's
 * (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`,
 * `material-theme.spec.tsx`) and the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`.
 *
 * EVIDENCE BOUNDARY: headless `spanStyle` never populates backgroundColor, so
 * the former color probes spoke for the resolver, not for the bar's pixels —
 * both are gone. Container pixels, shadows and the tint interpolation stay
 * with `tools/catalog-visual.mts`.
 *
 * What is left is what a declaration cannot answer: the leading/action press
 * reporting (positive control FIRST), the slot anatomy (center-aligned name
 * slot, the caller's chip row), the flexible bar's collapse cycle, the
 * adaptive-action overflow (a real width measurement), the pinned/enterAlways
 * offset math, the platform press-feedback branches and the catalog demos.
 * Frame claims use the fixture's onLayout captions (the only headless bounds
 * channel).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

/**
 * The number after a caption prefix in `app.texts()` ("enter frame: 40")
 * — the frame captions the fixture writes from real onLayout bounds. Null
 * while the frame has not landed (the caption reads "").
 */
function captionValue(texts: string[], prefix: string): number | null {
  const line = texts.find(t => t.startsWith(prefix))
  if (line === undefined)
    return null
  const value = Number(line.slice(prefix.length).trim())
  return Number.isNaN(value)
    ? null
    : value
}

function captionNumber(texts: string[], prefix: string): number {
  const value = captionValue(texts, prefix)
  if (value === null)
    throw new Error(`no numeric caption "${prefix}" in ${texts.join(', ')}`)
  return value
}

test('positive control first: the leading action is enabled and reports presses', async () => {
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
  // The enabled control reports BEFORE any visual/state probing (the
  // checkbox inert-component false-pass precedent).
  expect(app.enabled('id:tab-back')).toBe(true)
  expect(app.texts()).toContain('Presses: 0')
  await app.press('id:tab-back')
  await app.waitFor('text:Presses: 1')
  // The demo-level menu control reports too.
  await app.press('id:tab-menu')
  await app.waitFor('text:Presses: 2')
})

test('center-aligned: the merged configuration renders (title present)', async () => {
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
  // The hub merged the center-aligned variant into the small bar's
  // centered-text configuration; spanStyle cannot read textAlign, so the
  // headless check is presence (the alignment projection is reviewed with
  // the pixels in tools/catalog-visual.mts).
  expect(app.texts()).toContain('Expressive')
  // Name slots are labeled buttons (leading Back, trailing Search).
  expect(app.shows('role:button[Back]')).toBe(true)
  expect(app.shows('role:button[Search]')).toBe(true)
})

test('flexible variants and the collapse: every bar measures and the large bar yields to the small height', async () => {
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
  // The four flexible captures are the wrappers' real onLayout bounds — the
  // heights themselves are declared rows in ./tokens.ts.
  for (const prefix of [
    'medium frame:',
    'medium plain frame:',
    'large frame:',
    'large plain frame:',
  ]) {
    await app.waitUntil(() => (captionValue(app.texts(), prefix) ?? 0) > 0)
  }
  // The flexible bar collapses to the small height (the androidx
  // collapsedHeight) past expandedHeight − 64 and springs back at the top.
  const expanded = captionNumber(app.texts(), 'large frame:')
  await app.press('id:tab-scroll-down')
  await app.clock!.runFor(500)
  await app.waitUntil(() => captionNumber(app.texts(), 'large frame:') < expanded)
  await app.clock!.runFor(500)
  expect(captionNumber(app.texts(), 'large frame:')).toBeLessThan(expanded)
  await app.press('id:tab-scroll-up')
  await app.clock!.runFor(500)
  await app.waitUntil(() => captionNumber(app.texts(), 'large frame:') === expanded)
})

test('a11y: the title is the app-bar heading; leading/actions/overflow are named', async () => {
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
  // The title is the page's heading (app-bars/accessibility.md: the
  // headline has role “Title”); the bar container itself carries no header
  // role, so the heading is the title Text only.
  expect(app.shows('role:header[Your trip]')).toBe(true)
  expect(app.shows('role:header[Library]')).toBe(true)
  expect(app.shows('role:header[Collections]')).toBe(true)
  expect(app.shows('role:header[Expressive]')).toBe(true)
  // Leading and action icon buttons are named by the caller (the fixture
  // passes the labels the icon-button guidance requires).
  expect(app.shows('role:button[Back]')).toBe(true)
  expect(app.shows('role:button[Menu]')).toBe(true)
  expect(app.shows('role:button[More]')).toBe(true)
  expect(app.shows('role:button[Search]')).toBe(true)
  // The collapsed medium/large phase still renders the title as the heading.
  await app.press('id:tab-scroll-down')
  await app.waitFor('text:large frame: 64')
  expect(app.shows('role:header[Your trip]')).toBe(true)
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
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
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
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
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

test('enterAlways: the offset collapses the bar and any scroll-up re-enters it', async () => {
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
  // Both bars start expanded above a REAL Scroll (onScroll → scrollOffset).
  const pinnedAtRest = captionNumber(app.texts(), 'pinned frame:')
  const enterAtRest = captionNumber(app.texts(), 'enter frame:')
  expect(enterAtRest).toBe(pinnedAtRest)
  expect(enterAtRest).toBeGreaterThan(0)
  await app.scroll('id:scroll-pane', 160)
  const down = captionNumber(app.texts(), 'offset:')
  expect(down).toBeGreaterThan(0)
  // pinned: the bar keeps its place/frame while the content scrolls under it.
  expect(captionNumber(app.texts(), 'pinned frame:')).toBe(pinnedAtRest)
  // enterAlways: offset-LINKED — the bar yields exactly the scrolled
  // amount (androidx heightOffset += delta), floored at 0.
  const hidden = captionNumber(app.texts(), 'enter frame:')
  expect(hidden).toBe(Math.max(0, enterAtRest - down))
  expect(hidden).toBeLessThan(enterAtRest)
  // Scrolling back up re-enters IMMEDIATELY (no threshold, no snap): the
  // 40-point scrollback gives back 40 points of bar height.
  await app.scroll('id:scroll-pane', -40)
  expect(captionNumber(app.texts(), 'enter frame:')).toBe(hidden + 40)
  // pinned never moved.
  expect(captionNumber(app.texts(), 'pinned frame:')).toBe(pinnedAtRest)
})

test('custom two rows: the chrome row plus the caller\'s chip row (measured)', async () => {
  const app = await open('./tests/fixtures/top-app-bar.tsx', { clock: {} })
  // The caller's row is part of the bar: the wrapper measures both rows (the
  // chrome row's own height is the declared row in ./tokens.ts).
  await app.waitUntil(() => (captionValue(app.texts(), 'two rows frame:') ?? 0) > 0)
  expect(app.shows('text:Audio')).toBe(true)
  expect(app.shows('text:Video')).toBe(true)
  expect(app.shows('text:Docs')).toBe(true)
})

test('platforms: android (native ripple inside the slot buttons) and web (ink) render and press', async () => {
  const android = await open('./tests/fixtures/top-app-bar.tsx', { clock: {}, platform: 'android' })
  await android.press('id:tab-back')
  await android.waitFor('text:Presses: 1')

  const web = await open('./tests/fixtures/top-app-bar.tsx', { clock: {}, platform: 'web' })
  await web.press('id:tab-small-menu')
  await web.waitFor('text:Presses: 1')
  // The hover path (port ink origin tracking) must not throw on a bar.
  await web.hover('id:tab-small')
})
