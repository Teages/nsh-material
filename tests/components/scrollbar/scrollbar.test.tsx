// ---------------------------------------------------------------------------
// Scrollbar / ScrollArea (src/components/scrollbar/index.tsx) — the androidx 2026
// non-interactive scrollbar. Layers: PURE thumb geometry pins, the theme's
// mounted leaves, the fitting-content row, the focus path (the first Tab stop
// and a finger landing) and the REAL cross-axis frames (onLayout is the only
// headless bounds channel). The prop combinations (the overlay's a11y anatomy,
// the fade timeline the visibility callback reports, `showScrollbar` and the
// horizontal axis) are `./scrollbar-playground.test.tsx`'s; the headless API
// cannot read View opacity, so the visibility callback is the component's real
// state surface and the exact fade frame is visual-only.
// ---------------------------------------------------------------------------

import { expect, open, test } from 'nsh/test'

import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import { scrollbarThumbGeometry } from '../../../src/components/scrollbar'
import { scrollAreaFocusRing } from '../../../src/components/scrollbar/layout'

import { withAlpha } from '../../../src/foundation/style'
import { BASELINE_COLOR } from '../../../src/foundation/theme/baseline'

/** A "x,y wxh" frame caption (a real onLayout frame, not a resolver value). */
function parseFrame(text: string | undefined, prefix: string) {
  if (text === undefined || !text.startsWith(prefix))
    return null
  const m = /^(\d+),(\d+) (\d+)x(\d+)$/.exec(text.slice(prefix.length))
  return m === null
    ? null
    : {
        x: Number(m[1]),
        y: Number(m[2]),
        width: Number(m[3]),
        height: Number(m[4]),
      }
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000

test('scrollbar geometry: thumb length follows the viewport/content ratio on the inset track', () => {
  const g = scrollbarThumbGeometry({
    offset: 0,
    contentSize: 1000,
    viewportSize: 200,
    crossAxisSize: 300,
  })
  expect(g).not.toBeNull()
  expect(g!.thickness).toBe(4)
  // Track = 200 - 2*2 = 196; thumb = 196 * 200/1000 = 39.2.
  expect(round3(g!.trackStart)).toBe(2)
  expect(round3(g!.trackLength)).toBe(196)
  expect(round3(g!.thumbLength)).toBe(39.2)
  expect(round3(g!.thumbStart)).toBe(2)
  // End edge uses the CROSS-axis viewport width (300), not the main-axis
  // height (200): 300 - 0 (cross inset) - 4 (thickness) = 296.
  expect(g!.crossStart).toBe(296)
  expect(g!.orientation).toBe('vertical')
})

test('scrollbar geometry: min/max clamps, offset fraction, and no bar when content fits', () => {
  // Huge content → the 24dp minimum.
  expect(scrollbarThumbGeometry({
    offset: 0,
    contentSize: 100000,
    viewportSize: 200,
    crossAxisSize: 300,
  })!.thumbLength).toBe(24)
  // Barely overflowing → 0.9 of the track maximum (196 * 0.9).
  expect(round3(scrollbarThumbGeometry({
    offset: 0,
    contentSize: 200.5,
    viewportSize: 200,
    crossAxisSize: 300,
  })!.thumbLength)).toBe(176.4)
  // Halfway through the scrollable range moves the thumb halfway through
  // the free track (196 - thumbLength).
  const mid = scrollbarThumbGeometry({
    offset: 400,
    contentSize: 1000,
    viewportSize: 200,
    crossAxisSize: 300,
  })!
  expect(round3(mid.fraction)).toBe(0.5)
  expect(round3(mid.thumbStart)).toBe(round3(2 + 0.5 * (196 - 39.2)))
  // Offsets outside the range clamp.
  expect(scrollbarThumbGeometry({
    offset: -50,
    contentSize: 1000,
    viewportSize: 200,
    crossAxisSize: 300,
  })!.fraction).toBe(0)
  expect(scrollbarThumbGeometry({
    offset: 5000,
    contentSize: 1000,
    viewportSize: 200,
    crossAxisSize: 300,
  })!.fraction).toBe(1)
  // Fits exactly → nothing (androidx requires content > viewport).
  expect(scrollbarThumbGeometry({
    offset: 0,
    contentSize: 200,
    viewportSize: 200,
    crossAxisSize: 300,
  })).toBeNull()
  // A track shorter than the minimum thumb → nothing.
  expect(scrollbarThumbGeometry({
    offset: 0,
    contentSize: 1000,
    viewportSize: 20,
    crossAxisSize: 300,
  })).toBeNull()
})

test('scrollbar geometry: horizontal orientation puts the track at the bottom edge', () => {
  const g = scrollbarThumbGeometry({
    offset: 100,
    contentSize: 1000,
    viewportSize: 300,
    crossAxisSize: 100,
    orientation: 'horizontal',
  })!
  expect(g.orientation).toBe('horizontal')
  // Horizontal end edge is the viewport HEIGHT (100), not its width (300).
  expect(g.crossStart).toBe(96)
  expect(g.trackLength).toBe(296)
})

test('scrollbar geometry: RTL moves a vertical bar to the inline-END (left) edge; LTR is unchanged', () => {
  // Scrollbar.kt:50-52 — the bar is "drawn at the end edge (respecting layout
  // direction)". The cross axis is the only axis that flips for a vertical bar:
  // its near edge sits at the cross inset (the LEFT edge in RTL) where LTR
  // puts it at `crossAxisSize - crossInset - thickness` (the RIGHT edge).
  const base = {
    offset: 0,
    contentSize: 1000,
    viewportSize: 200,
    crossAxisSize: 300,
    crossAxisInset: 6,
    thickness: 8,
  }
  const ltr = scrollbarThumbGeometry(base)!
  const rtl = scrollbarThumbGeometry({ ...base, direction: 'rtl' })!
  expect(ltr.crossStart).toBe(300 - 6 - 8)
  expect(rtl.crossStart).toBe(6)
  // Everything else on a vertical bar is direction-independent: the main axis
  // (top→bottom) and the track/thumb geometry do not mirror.
  expect(rtl.trackStart).toBe(ltr.trackStart)
  expect(rtl.trackLength).toBe(ltr.trackLength)
  expect(rtl.thumbStart).toBe(ltr.thumbStart)
  expect(rtl.thumbLength).toBe(ltr.thumbLength)
  expect(rtl.fraction).toBe(ltr.fraction)
  // Explicit 'ltr' is the default and produces the same numbers.
  expect(scrollbarThumbGeometry({ ...base, direction: 'ltr' })).toEqual(ltr)
})

test('scrollbar geometry: RTL mirrors a horizontal thumb inside its track and keeps the bottom edge', () => {
  // The horizontal bar's cross axis is the BOTTOM edge in both directions
  // (Scrollbar.kt:50-52); RTL mirrors the MAIN axis instead: the thumb starts
  // at the track's right end and advances left as the content scrolls.
  const base = {
    contentSize: 1000,
    viewportSize: 300,
    crossAxisSize: 100,
    orientation: 'horizontal' as const,
  }
  // Track = 300 - 2*2 = 296; thumb = 296 * 300/1000 = 88.8; travel = 207.2.
  const atStart = scrollbarThumbGeometry({ ...base, offset: 0, direction: 'rtl' })!
  const ltrStart = scrollbarThumbGeometry({ ...base, offset: 0 })!
  expect(ltrStart.thumbStart).toBe(2)
  expect(round3(atStart.thumbStart)).toBe(2 + 207.2)
  expect(round3(atStart.trackStart)).toBe(2)
  expect(round3(atStart.trackLength)).toBe(296)
  expect(atStart.crossStart).toBe(ltrStart.crossStart)
  // Mid-fraction: RTL's distance from the track's right end equals LTR's
  // distance from its left end — the mirror is exact, not an offset.
  const mid = { ...base, offset: 350 }
  const ltrMid = scrollbarThumbGeometry(mid)!
  const rtlMid = scrollbarThumbGeometry({ ...mid, direction: 'rtl' })!
  expect(round3(rtlMid.fraction)).toBe(0.5)
  // RTL: the gap AFTER the thumb (thumb→track end) equals LTR's gap BEFORE it
  // (track start→thumb) at the same offset — the exact mirror.
  expect(round3(rtlMid.trackStart + rtlMid.trackLength - rtlMid.thumbStart - rtlMid.thumbLength))
    .toBe(round3(ltrMid.thumbStart - ltrMid.trackStart))
  // …and RTL's leading gap mirrors LTR's trailing gap the other way round.
  expect(round3(rtlMid.thumbStart - rtlMid.trackStart))
    .toBe(round3(ltrMid.trackStart + ltrMid.trackLength - ltrMid.thumbStart - ltrMid.thumbLength))
  // At the very end RTL sits at the track's leading (left) edge, the mirror of
  // LTR's trailing-edge position.
  const atEnd = scrollbarThumbGeometry({ ...base, offset: 700, direction: 'rtl' })!
  expect(atEnd.fraction).toBe(1)
  expect(round3(atEnd.thumbStart)).toBe(2)
})

test('scrollbar geometry: thumbMaxLengthFraction outside 0..1 throws like androidx require', () => {
  const input = {
    offset: 0,
    contentSize: 1000,
    viewportSize: 200,
    crossAxisSize: 300,
  }
  // androidx's Modifier.nonInteractiveScrollbar requires 0f..1f at call time,
  // before the draw-time "content fits" check. The old resolver clamped.
  for (const value of [-0.01, 1.01, Number.NaN]) {
    expect(() => scrollbarThumbGeometry({ ...input, thumbMaxLengthFraction: value }))
      .toThrow('thumbMaxLengthFraction must be between 0f and 1f')
  }
  expect(() => scrollbarThumbGeometry({
    ...input,
    contentSize: 100,
    viewportSize: 200,
    thumbMaxLengthFraction: 2,
  })).toThrow('thumbMaxLengthFraction must be between 0f and 1f')
})

test('scroll area focus ring: the sys 3dp secondary ring 2dp outside', () => {
  const md = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))
  expect(scrollAreaFocusRing(md)).toEqual({
    outlineWidth: 3,
    outlineOffset: 2,
    outlineColor: md.sys.color.secondary(),
    outlineStyle: 'solid',
  })
})

test('theme: the mounted scrollbar resolves outline @0.7 and the transparent track', async () => {
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {}, height: 2000 })
  await app.waitFor('id:sb-colors')
  const light: Record<string, string> = BASELINE_COLOR.light
  const outline = `${light.outline.toLowerCase()}ff`
  const text = app.texts().find(entry => entry.startsWith('thumb:')) ?? ''
  expect(text).toBe(`thumb:${withAlpha(outline, 0.7)} track:transparent`)
})

/** The fixture's one-line caption under a built scroll area. */
function captionText(texts: string[], prefix: string): string | undefined {
  return texts.find(t => t.startsWith(prefix))
}

test('scroll area: Tab lands on the scroll view so the platform can scroll it', async () => {
  // Headless does not simulate the platform's arrow / page scrolling. What it
  // does simulate is the Tab stop: once the scroll view holds the focus, web
  // and the desktops scroll it (arrows 40pt, page keys, home / end).
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {}, platform: 'macos' })
  await app.waitFor('id:sb-focus')
  expect(app.accessibility('id:sb-area-scroll')).toMatchObject({
    role: 'group',
    label: 'Scrollable content',
  })
  expect(app.texts().find(t => t.startsWith('focus:'))).toBe('focus:no')
  await app.keyboard.press('tab')
  expect(app.texts().find(t => t.startsWith('focus:'))).toBe('focus:yes')
})

test('scroll area: no scrollbar while the content fits, and scrolling cannot move it', async () => {
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {} })
  await app.waitFor('id:sb-short-caption')
  expect(app.shows('id:sb-short-bar')).toBe(false)
  expect(captionText(app.texts(), 'offset:0 visible:no') !== undefined).toBe(true)
  // A short content cannot scroll; a real drag leaves the offset at 0 and
  // no bar appears.
  await app.drag('id:sb-short-area', { y: 200 })
  expect(captionText(app.texts(), 'offset:0 visible:no') !== undefined).toBe(true)
  expect(app.shows('id:sb-short-bar')).toBe(false)
})

test('scroll area: a touch moves keyboard focus onto the scroll view', async () => {
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {}, platform: 'macos' })
  await app.waitFor('id:sb-focus')
  expect(app.texts().find(t => t.startsWith('focus:'))).toBe('focus:no')
  // `scroll` moves the offset without a touch. A drag is a finger landing
  // inside the area, which is what focuses it.
  await app.drag('id:sb-area-scroll', { y: -40 })
  expect(app.texts().find(t => t.startsWith('focus:'))).toBe('focus:yes')
})

/** Wait for a real frame caption to have been written (not the empty prefix). */
async function waitFrame(app: Awaited<ReturnType<typeof open>>, testID: string, prefix: string) {
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith(prefix))
    return parseFrame(text, prefix) !== null
  })
  return parseFrame(app.texts().find(t => t.startsWith(prefix)), prefix)!
}

test('scroll area real frames: non-square vertical viewport puts thumb/track on the true right edge', async () => {
  // Tall viewport so the frame probe rows appended below the fade rows are
  // on screen (real layout of the same fixture; their own boxes stay fixed).
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {}, height: 2000 })
  const thumb = await waitFrame(app, 'sb-frame-v-thumb', 'vthumb:')
  const track = await waitFrame(app, 'sb-frame-v-track', 'vtrack:')
  // 300 wide × 200 tall viewport: right = 300 - 0 - 4 = 296.
  expect(thumb.x).toBe(296)
  expect(thumb.width).toBe(4)
  expect(thumb.x + thumb.width).toBe(300)
  expect(track.x).toBe(296)
  expect(track.width).toBe(4)
  expect(track.x + track.width).toBe(300)
  expect(track.y).toBe(2)
  expect(track.height).toBe(196)
})

test('scroll area real frames: non-square horizontal viewport puts thumb/track on the true bottom edge', async () => {
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {}, height: 2000 })
  const thumb = await waitFrame(app, 'sb-frame-h-thumb', 'hthumb:')
  const track = await waitFrame(app, 'sb-frame-h-track', 'htrack:')
  // 300 wide × 100 tall viewport: top = 100 - 0 - 4 = 96.
  expect(thumb.y).toBe(96)
  expect(thumb.height).toBe(4)
  expect(thumb.y + thumb.height).toBe(100)
  expect(track.y).toBe(96)
  expect(track.height).toBe(4)
  expect(track.y + track.height).toBe(100)
  expect(track.x).toBe(2)
  expect(track.width).toBe(296)
})

test('scroll area real frames: resizing the SAME mounted instance moves the cross-axis end edge', async () => {
  const app = await open('../../fixtures/scrollbar.tsx', { clock: {}, height: 2000 })
  const before = await waitFrame(app, 'sb-frame-v-thumb', 'vthumb:')
  expect(before.x + before.width).toBe(300)
  const beforeTrack = await waitFrame(app, 'sb-frame-v-track', 'vtrack:')
  expect(beforeTrack.x + beforeTrack.width).toBe(300)

  await app.press('id:sb-frame-resize')
  await app.waitUntil(() => {
    const text = app.texts().find(t => t.startsWith('vthumb:'))
    return parseFrame(text, 'vthumb:')?.x === 336
  })
  const after = parseFrame(app.texts().find(t => t.startsWith('vthumb:')), 'vthumb:')!
  const afterTrack = parseFrame(app.texts().find(t => t.startsWith('vtrack:')), 'vtrack:')!
  // The same instance is now 340 wide: right = 340 - 4 = 336.
  expect(after.x).toBe(336)
  expect(after.x + after.width).toBe(340)
  expect(afterTrack.x).toBe(336)
  expect(afterTrack.x + afterTrack.width).toBe(340)
})
