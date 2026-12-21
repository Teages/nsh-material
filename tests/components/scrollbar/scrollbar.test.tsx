// ---------------------------------------------------------------------------
// Scrollbar / ScrollArea (src/components/scrollbar/index.tsx) — the androidx 2026
// non-interactive and interactive scrollbars. Layers: PURE thumb geometry pins
// (the min/max clamp included), the interactive bar's PURE pointer math and
// gesture state machine, the token rows, the theme's mounted leaves, the
// fitting-content row, the focus path (the first Tab stop and a finger landing)
// and the REAL cross-axis frames (onLayout is the only headless bounds channel).
// The interactive flows a CALLER owns (a standalone bar over a host, the press
// it takes or declines) run through the fixture; the prop combinations (the
// overlay's a11y anatomy, the fade timeline the visibility callback reports,
// `showScrollbar`, the horizontal axis, the interactive drag and hover) are
// `./scrollbar-playground.test.tsx`'s. The headless API cannot read View
// opacity or a hover colour, so the visibility callback and the bar's reported
// interaction are its real state surfaces and the exact fade frame is
// visual-only.
// ---------------------------------------------------------------------------

import type { GestureResponderEvent, MouseEvent } from 'nsh'
import type { App, TouchAction } from 'nsh/test'
import type { ScrollbarThumbInteraction } from '../../../src'

import { signal } from 'nsh'
import { describe, expect, open, test } from 'nsh/test'

import {
  createThemeSource,
  lightSys,
  materialRef,
  themeOf,
} from '../../../src'
import {
  scrollbarIsOnThumb,
  scrollbarOffsetForFraction,
  scrollbarThumbDragFraction,
  scrollbarThumbGeometry,
  scrollbarThumbGrabOffset,
  scrollbarThumbStartOnTrack,
  scrollbarThumbTravel,
  scrollbarTrackBox,
  scrollbarTrackDistance,
  scrollbarTrackJumpFraction,
  scrollbarTrackLocalDistance,
  scrollbarTrackLocalPosition,
  scrollbarTrackLocalToViewport,
  scrollbarTrackPosition,
} from '../../../src/components/scrollbar'
import { createScrollbarGesture } from '../../../src/components/scrollbar/gesture'
import { scrollAreaFocusRing } from '../../../src/components/scrollbar/layout'
import { SCROLLBAR_TOKENS } from '../../../src/components/scrollbar/tokens'

import { withAlpha } from '../../../src/foundation/style'
import { BASELINE_COLOR } from '../../../src/foundation/theme/baseline'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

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

// ---------------------------------------------------------------------------
// Interactive scrollbar (androidx InteractiveScrollbar.kt)
// ---------------------------------------------------------------------------

/**
 * 980 of content in a 200 viewport: a 40pt thumb (196 x 200 / 980) on the 196pt
 * track (the 2pt inset at each end), 156 of travel, so every point along the
 * track is 5 points of scroll — the numbers the fixture's interactive rows use.
 */
const LONG = { contentSize: 980, viewportSize: 200, crossAxisSize: 300 } as const
const thumbAt = (offset = 0) => scrollbarThumbGeometry({ offset, ...LONG })!
/** A point `onTrack` along the vertical track (x inside the 4pt thumb at the end edge). */
function at(onTrack: number): { x: number, y: number } {
  return { x: 296, y: 2 + onTrack }
}
/** The caption a log signal renders (`i-log:`), by its prefix. */
function caption(app: App, prefix: string): string | undefined {
  return app.texts().find(text => text.startsWith(prefix))
}
/** One finger's next action on the bar it went down on (`touch` names its target; positions are its own). */
function finger(app: App, actions: TouchAction[]) {
  return app.touch([
    { id: 1, actions },
  ])
}
/** The finger lands on `target` at `position` in its own box. */
function downOn(target: string, position: { x: number, y: number }): TouchAction[] {
  return [
    { type: 'down', target, position },
  ]
}
/** The finger already down moves to `position` in the box it went down on. */
function moveTo(position: { x: number, y: number }): TouchAction[] {
  return [
    { type: 'move', position },
  ]
}
const UP: TouchAction[] = [
  { type: 'up' },
]
/** The interactive rows sit at the foot of the fixture: a tall, wide window keeps every caption on screen. */
const INTERACTIVE = { clock: {}, width: 1560, height: 1900 } as const

describe('scrollbar geometry: the min/max clamp', () => {
  test('the maximum never undercuts the minimum on a track shorter than min / maxFraction', () => {
    // Scrollbar.kt lifts the maximum to the minimum BEFORE coercing the length
    // into [min, max] (a crossed range throws there). A 25pt track (a 29pt
    // viewport) at 0.9 tops out at 22.5: below the 24pt minimum.
    const short = scrollbarThumbGeometry({
      offset: 0,
      contentSize: 1000,
      viewportSize: 29,
      crossAxisSize: 300,
    })!
    expect(short.trackLength).toBe(25)
    expect(short.thumbLength).toBe(24)
    // At the minimum track length itself the thumb fills the track: no travel,
    // whatever the offset (half the scrollable range here: 486 of 972).
    const tight = scrollbarThumbGeometry({
      offset: 486,
      contentSize: 1000,
      viewportSize: 28,
      crossAxisSize: 300,
    })!
    expect(tight.thumbLength).toBe(24)
    expect(tight.thumbStart).toBe(2)
    expect(tight.fraction).toBe(0.5)
    // The minimum takes precedence over the fraction: a zero fraction still keeps it.
    expect(scrollbarThumbGeometry({
      offset: 0,
      contentSize: 1000,
      viewportSize: 200,
      crossAxisSize: 300,
      thumbMaxLengthFraction: 0,
    })!.thumbLength).toBe(24)
    // One point shorter than the minimum track there is still no bar at all.
    expect(scrollbarThumbGeometry({
      offset: 0,
      contentSize: 1000,
      viewportSize: 27,
      crossAxisSize: 300,
    })).toBeNull()
    // A long track is untouched by the lift: the fraction bound still wins.
    expect(round3(scrollbarThumbGeometry({
      offset: 0,
      contentSize: 200.5,
      viewportSize: 200,
      crossAxisSize: 300,
    })!.thumbLength)).toBe(176.4)
  })
})

describe('interactive scrollbar pointer math', () => {
  test('the track box, and a viewport point on it (half-open, both axes) or off it', () => {
    const g = thumbAt()
    expect(scrollbarTrackBox(g)).toEqual({ x: 296, y: 2, width: 4, height: 196 })
    expect(scrollbarTrackPosition(g, at(0))).toBe(0)
    expect(scrollbarTrackPosition(g, at(195.9))).toBe(round3(195.9))
    // The end edge and the far side of the thumb are off the track.
    expect(scrollbarTrackPosition(g, at(196))).toBeNull()
    expect(scrollbarTrackPosition(g, { x: 300, y: 100 })).toBeNull()
    expect(scrollbarTrackPosition(g, { x: 295.9, y: 100 })).toBeNull()
    expect(scrollbarTrackPosition(g, { x: 296, y: 1.9 })).toBeNull()
    // The unclamped distance a captured pointer keeps reporting off the track.
    expect(scrollbarTrackDistance(g, { x: 296, y: 0 })).toBe(-2)
    expect(scrollbarTrackDistance(g, { x: 296, y: 300 })).toBe(298)
  })

  test('track-local coordinates (the hit surface\'s own box) answer the same', () => {
    const g = thumbAt()
    expect(scrollbarTrackLocalToViewport(g, 1, 1)).toEqual({ x: 297, y: 3 })
    expect(scrollbarTrackLocalPosition(g, 3.9, 0)).toBe(0)
    expect(scrollbarTrackLocalPosition(g, 0, 195.9)).toBe(round3(195.9))
    expect(scrollbarTrackLocalPosition(g, 4, 0)).toBeNull()
    expect(scrollbarTrackLocalPosition(g, -1, 0)).toBeNull()
    expect(scrollbarTrackLocalPosition(g, 0, 196)).toBeNull()
    expect(scrollbarTrackLocalDistance(g, 0, -5)).toBe(-5)
    expect(scrollbarTrackLocalDistance(g, 0, 300)).toBe(300)
  })

  test('a horizontal track runs left to right; a right-to-left one reads from its right end', () => {
    const base = {
      offset: 0,
      contentSize: 980,
      viewportSize: 200,
      crossAxisSize: 100,
      orientation: 'horizontal' as const,
    }
    const ltr = scrollbarThumbGeometry(base)!
    const rtl = scrollbarThumbGeometry({ ...base, direction: 'rtl' })!
    // The track along the bottom edge (100 - 4), starting at the 2pt inset.
    expect(scrollbarTrackBox(ltr)).toEqual({ x: 2, y: 96, width: 196, height: 4 })
    expect(scrollbarTrackPosition(ltr, { x: 102, y: 97 })).toBe(100)
    expect(scrollbarTrackPosition(ltr, { x: 102, y: 95.9 })).toBeNull()
    // LTR: the offset-0 thumb sits at the left; RTL: at the right, mirrored.
    expect(ltr.thumbStart).toBe(2)
    expect(rtl.thumbStart).toBe(158)
    expect(scrollbarTrackPosition(rtl, { x: 102, y: 97 })).toBe(96)
    // The track's own box is half-open: y 3 is inside its 4pt width, y 4 is the far edge.
    expect(scrollbarTrackLocalPosition(rtl, 176, 3)).toBe(20)
    expect(scrollbarTrackLocalPosition(rtl, 176, 4)).toBeNull()
    expect(scrollbarTrackLocalDistance(rtl, 116, 4)).toBe(80)
    // In both the offset-0 thumb is the first 40 points of the track's reading.
    expect(scrollbarIsOnThumb(ltr, 20)).toBe(true)
    expect(scrollbarIsOnThumb(ltr, 60)).toBe(false)
    expect(scrollbarIsOnThumb(rtl, 20)).toBe(true)
    expect(scrollbarIsOnThumb(rtl, 60)).toBe(false)
  })

  test('the thumb\'s start, its travel and the grab offset follow the scroll fraction', () => {
    const g = thumbAt()
    expect(scrollbarThumbTravel(g)).toBe(156)
    expect(scrollbarThumbStartOnTrack(g)).toBe(0)
    expect(scrollbarThumbStartOnTrack(thumbAt(390))).toBe(78)
    // On the thumb: the start edge and the end edge both count.
    expect(scrollbarIsOnThumb(g, 0)).toBe(true)
    expect(scrollbarIsOnThumb(g, 40)).toBe(true)
    expect(scrollbarIsOnThumb(g, 40.5)).toBe(false)
    expect(scrollbarIsOnThumb(thumbAt(390), 78)).toBe(true)
    expect(scrollbarIsOnThumb(thumbAt(390), 60)).toBe(false)
    // The grab offset is the pointer\'s distance from the start edge, inside the thumb.
    expect(scrollbarThumbGrabOffset(g, 20)).toBe(20)
    expect(scrollbarThumbGrabOffset(g, 5)).toBe(5)
    expect(scrollbarThumbGrabOffset(thumbAt(390), 60)).toBe(0)
    expect(scrollbarThumbGrabOffset(thumbAt(390), 130)).toBe(40)
  })

  test('a drag keeps the grab offset under the pointer and a press centers the thumb, both clamped', () => {
    const g = thumbAt()
    expect(round3(scrollbarThumbDragFraction(g, 80, 20))).toBe(round3(60 / 156))
    expect(scrollbarThumbDragFraction(g, 500, 20)).toBe(1)
    expect(scrollbarThumbDragFraction(g, -50, 20)).toBe(0)
    expect(round3(scrollbarTrackJumpFraction(g, 100))).toBe(round3(80 / 156))
    // A press near an end cannot center the thumb beyond the track.
    expect(scrollbarTrackJumpFraction(g, 5)).toBe(0)
    expect(scrollbarTrackJumpFraction(g, 20)).toBe(0)
    expect(scrollbarTrackJumpFraction(g, 176)).toBe(1)
    expect(scrollbarTrackJumpFraction(g, 195)).toBe(1)
    // A thumb as long as its track has nowhere to go: both ask for 0, never NaN.
    const stuck = { ...g, trackLength: 100, thumbLength: 100 }
    expect(scrollbarThumbDragFraction(stuck, 60, 20)).toBe(0)
    expect(scrollbarTrackJumpFraction(stuck, 60)).toBe(0)
    // The fraction is a share of the scrollable distance.
    expect(scrollbarOffsetForFraction(0.5, 980, 200)).toBe(390)
    expect(scrollbarOffsetForFraction(1, 980, 200)).toBe(780)
    expect(scrollbarOffsetForFraction(1, 200, 200)).toBe(0)
  })
})

/** A gesture over the 980-in-200 track, with the host\'s part played by the test. */
function gestureHarness(opts: { reportsBack?: boolean } = {}) {
  const offset = signal(0)
  const content = signal<number>(LONG.contentSize)
  const pressable = signal(true)
  const requested: number[] = []
  const states: ScrollbarThumbInteraction[] = []
  const gesture = createScrollbarGesture({
    geometry: () => scrollbarThumbGeometry({
      offset: offset(),
      contentSize: content(),
      viewportSize: LONG.viewportSize,
      crossAxisSize: LONG.crossAxisSize,
    }),
    contentSize: () => content(),
    viewportSize: () => LONG.viewportSize,
    pressable: () => pressable(),
    onScrollTo: (next) => {
      // Rounded: 80 of the 156 travel is 399.999… points of scroll.
      requested.push(Math.round(next))
      // A host that reports the offset back at once; a real one a frame later.
      if (opts.reportsBack !== false)
        offset.set(next)
    },
    onThumbInteractionChange: next => states.push(next),
  })
  return {
    gesture,
    requested,
    states,
    offset,
    content,
    pressable,
  }
}

describe('interactive scrollbar gesture', () => {
  test('a thumb grab presses, drags with its grab offset kept, clamps at both ends, and releases to idle', () => {
    const { gesture, requested, states } = gestureHarness()
    expect(gesture.interaction()).toBe('idle')
    expect(gesture.held()).toBe(false)
    expect(gesture.down(20)).toBe(true)
    expect(gesture.captured()).toBe(true)
    expect(gesture.held()).toBe(true)
    // Pressing without moving asks for nothing: the drag callback runs once the pointer moves.
    expect(requested).toEqual([])
    expect(gesture.interaction()).toBe('press')
    // 60 along the track with the grab offset (20) kept: the thumb start moves 60.
    gesture.move(80)
    expect(requested).toEqual([300])
    expect(gesture.interaction()).toBe('drag')
    // Off the track the pointer still drags, clamped to the travel.
    gesture.move(500)
    gesture.move(-40)
    expect(requested).toEqual([300, 780, 0])
    // The last request holds; nothing repeats on a release.
    gesture.up()
    expect(requested).toEqual([300, 780, 0])
    expect(gesture.captured()).toBe(false)
    expect(gesture.dragged()).toBe(false)
    expect(gesture.held()).toBe(false)
    // One report per transition: press, drag, idle.
    expect(states).toEqual(['press', 'drag', 'idle'])
    // A move with no pointer down is nothing.
    gesture.move(100)
    expect(requested).toEqual([300, 780, 0])
  })

  test('a track press centers the thumb on the pointer, clamped, and is no thumb interaction', () => {
    const { gesture, requested, states } = gestureHarness()
    expect(gesture.down(100)).toBe(true)
    expect(requested).toEqual([400])
    expect(gesture.interaction()).toBe('idle')
    expect(gesture.held()).toBe(true)
    gesture.up()
    // The thumb is at 80..120 now: 5 is off it, and the jump clamps at the start.
    expect(gesture.down(5)).toBe(true)
    expect(requested).toEqual([400, 0])
    gesture.up()
    expect(gesture.down(195)).toBe(true)
    expect(requested).toEqual([400, 0, 780])
    gesture.up()
    expect(states).toEqual([])
  })

  test('a track press scrubs on only once its jump put the thumb under the pressed point', () => {
    // The host reports back: the jump lands the thumb (80..120) under the point (100).
    const live = gestureHarness()
    live.gesture.down(100)
    expect(live.requested).toEqual([400])
    live.gesture.move(150)
    // The grab offset comes from where the thumb really landed: 100 - 80.
    expect(live.requested).toEqual([400, 650])
    expect(live.gesture.interaction()).toBe('drag')
    live.gesture.up()

    // A host that never reports back leaves the thumb at 0..40: the point is
    // never on it, so the same move stays a jump.
    const stuck = gestureHarness({ reportsBack: false })
    stuck.gesture.down(100)
    stuck.gesture.move(150)
    stuck.gesture.move(60)
    expect(stuck.requested).toEqual([400])
    expect(stuck.gesture.interaction()).toBe('idle')
    stuck.gesture.up()
    expect(stuck.states).toEqual([])
  })

  test('a track press that clamped at an end grabs the thumb where it landed', () => {
    const { gesture, requested } = gestureHarness()
    // The press at 195 jumps to the end: the thumb is at 156..196, under the point.
    gesture.down(195)
    expect(requested).toEqual([780])
    // The grab offset from the landing (195 - 156 = 39), not from a centered thumb.
    gesture.move(176)
    expect(requested).toEqual([780, 780 - round3(19 * 5)])
    gesture.up()
  })

  test('the bar declines a press it should not take: off the track, hidden, or while the content fits', () => {
    const { gesture, requested, states, pressable, offset } = gestureHarness()
    expect(gesture.down(null)).toBe(false)
    expect(gesture.canPress(20)).toBe(true)
    expect(gesture.takesPresses()).toBe(true)
    // Faded out or disabled: the touch goes on to the content.
    pressable.set(false)
    expect(gesture.canPress(20)).toBe(false)
    expect(gesture.takesPresses()).toBe(false)
    expect(gesture.down(20)).toBe(false)
    expect(gesture.down(100)).toBe(false)
    expect(gesture.captured()).toBe(false)
    pressable.set(true)
    // Content that fits the viewport has no bar to press.
    offset.set(0)
    const fitting = createScrollbarGesture({
      geometry: () => scrollbarThumbGeometry({
        offset: 0,
        contentSize: 200,
        viewportSize: 200,
        crossAxisSize: 300,
      }),
      contentSize: () => 200,
      viewportSize: () => 200,
      pressable: () => true,
      onScrollTo: (next) => {
        requested.push(next)
      },
    })
    expect(fitting.canPress(20)).toBe(false)
    expect(fitting.down(20)).toBe(false)
    expect(requested).toEqual([])
    expect(states).toEqual([])
  })

  test('a cancelled press (the system took the touch) drops the drag and the track hover', () => {
    const { gesture, requested, states } = gestureHarness()
    gesture.hoverMove(at(20))
    expect(states).toEqual(['hover'])
    gesture.down(20)
    gesture.move(80)
    expect(states).toEqual(['hover', 'press', 'drag'])
    gesture.cancel()
    expect(gesture.captured()).toBe(false)
    expect(gesture.dragged()).toBe(false)
    expect(gesture.hovering()).toBe(false)
    expect(gesture.held()).toBe(false)
    expect(states).toEqual(['hover', 'press', 'drag', 'idle'])
    // The lifted pointer\'s later moves are nothing, and the next press starts
    // clean: beside the thumb (60..100 after the drag) it is a track press.
    gesture.move(100)
    expect(requested).toEqual([300])
    expect(gesture.interaction()).toBe('idle')
    gesture.down(120)
    expect(requested).toEqual([300, 500])
    gesture.up()
  })

  test('hover: the track holds the bar, the thumb under the pointer colors it, leaving releases it', () => {
    const { gesture, states, offset, content } = gestureHarness()
    gesture.hoverMove(at(20))
    expect(gesture.hovering()).toBe(true)
    expect(gesture.held()).toBe(true)
    expect(gesture.interaction()).toBe('hover')
    // Beside the thumb, still on the track: held, but no thumb interaction.
    gesture.hoverMove(at(100))
    expect(gesture.hovering()).toBe(true)
    expect(gesture.held()).toBe(true)
    expect(gesture.interaction()).toBe('idle')
    // The viewport beside the track: nothing held.
    gesture.hoverMove({ x: 100, y: 100 })
    expect(gesture.hovering()).toBe(false)
    expect(gesture.held()).toBe(false)
    gesture.hoverLeave()
    expect(states).toEqual(['hover', 'idle'])

    // A stationary pointer is re-checked as the thumb scrolls under it.
    gesture.hoverMove(at(100))
    expect(gesture.interaction()).toBe('idle')
    offset.set(390)
    gesture.refreshHover()
    expect(gesture.interaction()).toBe('hover')
    offset.set(0)
    gesture.refreshHover()
    expect(gesture.interaction()).toBe('idle')
    // Content that comes to fit the viewport takes the bar: the pointer is
    // still over where the track was, but holds nothing and reaches no thumb.
    content.set(LONG.viewportSize)
    expect(gesture.takesPresses()).toBe(false)
    expect(gesture.held()).toBe(false)
    gesture.refreshHover()
    expect(gesture.interaction()).toBe('idle')
    expect(gesture.hovering()).toBe(true)
    expect(gesture.canPress(20)).toBe(false)
    // …and back: the same pointer holds the returned track again.
    content.set(LONG.contentSize)
    expect(gesture.held()).toBe(true)
    expect(states).toEqual(['hover', 'idle', 'hover', 'idle'])
  })

  test('a press outranks the hover, a drag the press, and a release hands back to the hover', () => {
    const { gesture, states } = gestureHarness()
    gesture.hoverMove(at(20))
    gesture.down(20)
    expect(gesture.interaction()).toBe('press')
    gesture.move(80)
    expect(gesture.interaction()).toBe('drag')
    expect(gesture.held()).toBe(true)
    // The mouse followed the drag (a desktop reports its moves as mouse moves
    // too): the thumb (60..100) is under it, so the release hands straight
    // back to the hover, with no idle in between.
    gesture.hoverMove(at(80))
    expect(gesture.interaction()).toBe('drag')
    gesture.up()
    expect(gesture.interaction()).toBe('hover')
    expect(gesture.held()).toBe(true)
    expect(states).toEqual(['hover', 'press', 'drag', 'hover'])
    gesture.hoverLeave()
    expect(gesture.held()).toBe(false)
    expect(states.at(-1)).toBe('idle')
  })

  test('the event adapters feed the same machine: the responder (track-local) and the mouse handlers', () => {
    const { gesture, requested, states } = gestureHarness()
    const responder = gesture.responderProps
    const event = (x: number, y: number) => ({ locationX: x, locationY: y }) as GestureResponderEvent
    /** The claim question, as the responder system asks it (its gesture state plays no part here). */
    const asks = (x: number, y: number) =>
      (responder.onStartShouldSetResponder as (e: GestureResponderEvent) => boolean)(event(x, y))
    // The claim and the grant agree on the same point: on the thumb (the 4pt
    // track's own box, x 2; its y IS the on-track position: 22 is on the thumb).
    expect(asks(2, 22)).toBe(true)
    expect(responder.onResponderGrant!(event(2, 22))).toBe(true)
    responder.onResponderMove!(event(2, 82))
    responder.onResponderRelease!(event(2, 82))
    expect(requested).toEqual([300])
    // Off the track's box the claim is declined: past its 4pt width, or past its end.
    expect(asks(4, 22)).toBe(false)
    expect(asks(2, 196)).toBe(false)
    // The host reported 300 back: the thumb is at 60..100, so the next press at
    // 22 is a track press (a jump of 2 along → 10) that puts the thumb (2..42)
    // under the point; the move then drags, and a captured pointer may leave
    // the box: its distance keeps counting, clamped to the travel.
    responder.onResponderGrant!(event(2, 22))
    expect(requested).toEqual([300, 10])
    responder.onResponderMove!(event(2, 400))
    responder.onResponderTerminate!(event(2, 400))
    expect(requested).toEqual([300, 10, 780])
    expect(states).toEqual([
      'press',
      'drag',
      'idle',
      'drag',
      'idle',
    ])

    // The track's own mouse handlers add the track's origin; the viewport's do not.
    const mouse = gestureHarness()
    mouse.gesture.trackHoverProps.onMouseEnter({
      position: { x: 2, y: 22 },
    } as MouseEvent)
    expect(mouse.gesture.hovering()).toBe(true)
    expect(mouse.gesture.interaction()).toBe('hover')
    mouse.gesture.trackHoverProps.onMouseLeave()
    expect(mouse.gesture.hovering()).toBe(false)
    mouse.gesture.viewportHoverProps.onMouseMove({
      position: at(22),
    } as MouseEvent)
    expect(mouse.gesture.interaction()).toBe('hover')
    mouse.gesture.viewportHoverProps.onMouseMove({
      position: at(120),
    } as MouseEvent)
    expect(mouse.gesture.interaction()).toBe('idle')
    expect(mouse.gesture.hovering()).toBe(true)
  })
})

test('tokens: the interactive rows are androidx InteractiveScrollbarDefaults; the visual rows are unchanged', () => {
  const tokens = componentTokenTree(SCROLLBAR_TOKENS, createThemeSource({ reference: materialRef, system: lightSys }), 'scrollbar')
  const interactive = tokens.interactive.thumb
  // InteractiveScrollbarDefaults: 8dp thick, 2dp in from the edge, and one
  // opacity per state (0.70 resting, 0.80 hovered, 0.95 pressed and dragged).
  expect(interactive.thickness()).toBe(8)
  expect(interactive.crossAxisInset()).toBe(2)
  expect(interactive.mainAxisInset()).toBe(2)
  expect(interactive.minLength()).toBe(24)
  expect(interactive.maxLengthFraction()).toBe(0.9)
  expect(interactive.opacity()).toBe(0.7)
  expect(interactive.hovered.opacity()).toBe(0.8)
  expect(interactive.pressed.opacity()).toBe(0.95)
  expect(interactive.dragged.opacity()).toBe(0.95)
  // Every state is the `outline` role, as the defaults read it.
  for (const row of [
    interactive,
    interactive.hovered,
    interactive.pressed,
    interactive.dragged,
  ])
    expect(row.color()).toBe(tokens.thumb.color())
  expect(tokens.track.color()).toBe('transparent')
  // NonInteractiveScrollbarDefaults stay their own: 4dp at the edge, 0.7.
  expect(tokens.thumb.thickness()).toBe(4)
  expect(tokens.thumb.crossAxisInset()).toBe(0)
  expect(tokens.thumb.opacity()).toBe(0.7)
})

describe('interactive scrollbar (the fixture\'s standalone bars)', () => {
  test('a thumb grab presses, drags five points per track point, clamps at both ends, and releases to idle', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-i-track')
    expect(caption(app, 'i-log:')).toBe('i-log:')
    // The thumb rests at the track's start (0..40 of 196): the grab lands on its middle.
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 22 }))
    // Pressing without moving asks for nothing.
    expect(caption(app, 'i-log:')).toBe('i-log:')
    expect(caption(app, 'i-state:')).toBe('i-state:press')
    await finger(app, moveTo({ x: 4, y: 82 }))
    expect(caption(app, 'i-log:')).toBe('i-log:300')
    expect(caption(app, 'i-state:')).toBe('i-state:drag')
    // A captured pointer that wanders off the thumb's line still drags along the axis.
    await finger(app, moveTo({ x: -40, y: 142 }))
    expect(caption(app, 'i-log:')).toBe('i-log:300,600')
    // Past either end of the track the thumb stops at the scrollable range.
    await finger(app, moveTo({ x: 4, y: 400 }))
    await finger(app, moveTo({ x: 4, y: -60 }))
    expect(caption(app, 'i-log:')).toBe('i-log:300,600,780,0')
    await finger(app, UP)
    expect(caption(app, 'i-log:')).toBe('i-log:300,600,780,0')
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
  })

  test('a track press centers the thumb on the pointer, clamped at the ends, and is no thumb interaction', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-i-track')
    // Beside the thumb (0..40): a press at 100 jumps the thumb so its center
    // lands there → (100 - 20) x 5.
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 100 }))
    await finger(app, UP)
    expect(caption(app, 'i-log:')).toBe('i-log:400')
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    // Beside the thumb again (80..120): the track's last point cannot center
    // the thumb any further → the end of the scroll.
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 195 }))
    await finger(app, UP)
    expect(caption(app, 'i-log:')).toBe('i-log:400,780')
    // The thumb is at 156..196 now: a press at 7 clamps to the start.
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 7 }))
    await finger(app, UP)
    expect(caption(app, 'i-log:')).toBe('i-log:400,780,0')
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
  })

  test('a track press scrubs on once its jump put the thumb under the pointer; a host that never moves leaves it a jump', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-i-track')
    await app.waitFor('id:sb-f-track')
    // `sb-i`: the fixture host reports the offset back, so the thumb (80..120)
    // lands under the pressed point (100) and the move drags it on.
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 100 }))
    expect(caption(app, 'i-log:')).toBe('i-log:400')
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    await finger(app, moveTo({ x: 4, y: 150 }))
    expect(caption(app, 'i-log:')).toBe('i-log:400,650')
    expect(caption(app, 'i-state:')).toBe('i-state:drag')
    await finger(app, UP)
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    // `sb-f`: the host never reports back, so the thumb stays at 0..40 and the
    // same moves never find it under the pointer.
    await finger(app, downOn('id:sb-f-track', { x: 4, y: 100 }))
    await finger(app, moveTo({ x: 4, y: 150 }))
    await finger(app, moveTo({ x: 4, y: 62 }))
    await finger(app, UP)
    expect(caption(app, 'f-log:')).toBe('f-log:400')
    expect(caption(app, 'f-state:')).toBe('f-state:idle')
  })

  test('a cancelled drag drops the grab: the next press grabs afresh where it lands', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-i-track')
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 22 }))
    await finger(app, moveTo({ x: 4, y: 82 }))
    expect(caption(app, 'i-log:')).toBe('i-log:300')
    expect(caption(app, 'i-state:')).toBe('i-state:drag')
    await finger(app, [
      { type: 'cancel' },
    ])
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    // The system lifted the finger. A fresh press at the thumb's end edge
    // (60..100 after the drag) grabs it THERE (an offset of 40): moving to 140
    // asks for (140 - 40) x 5. The cancelled grab (an offset of 22) would ask 590.
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 100 }))
    expect(caption(app, 'i-state:')).toBe('i-state:press')
    await finger(app, moveTo({ x: 4, y: 140 }))
    await finger(app, UP)
    expect(caption(app, 'i-log:')).toBe('i-log:300,500')
  })

  test('a disabled bar takes no press; enabled, the same press drags', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-id-track')
    await app.press('id:sb-id-toggle')
    await finger(app, downOn('id:sb-id-track', { x: 4, y: 22 }))
    await finger(app, moveTo({ x: 4, y: 82 }))
    await finger(app, UP)
    expect(caption(app, 'd-log:')).toBe('d-log:')
    expect(caption(app, 'd-state:')).toBe('d-state:idle')
    await app.press('id:sb-id-toggle')
    await finger(app, downOn('id:sb-id-track', { x: 4, y: 22 }))
    await finger(app, moveTo({ x: 4, y: 82 }))
    await finger(app, UP)
    expect(caption(app, 'd-log:')).toBe('d-log:300')
  })

  test('a right-to-left horizontal track reads from its right end', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-ir-track')
    // The offset-0 thumb sits at the track\'s RIGHT (its own x 156..196): a
    // grab 20 from that end, dragged 60 leftwards (reading right to left).
    await finger(app, downOn('id:sb-ir-track', { x: 176, y: 4 }))
    expect(caption(app, 'r-log:')).toBe('r-log:')
    await finger(app, moveTo({ x: 116, y: 4 }))
    await finger(app, UP)
    expect(caption(app, 'r-log:')).toBe('r-log:300')
    // A press 140 from the right end (the thumb now at 96..136 from the left):
    // it jumps to center there → (140 - 20) x 5.
    await finger(app, downOn('id:sb-ir-track', { x: 56, y: 4 }))
    await finger(app, UP)
    expect(caption(app, 'r-log:')).toBe('r-log:300,600')
  })

  test('a mouse hovering the thumb, then the viewport beside the track, then leaving it', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', { ...INTERACTIVE, clock: {}, platform: 'macos' })
    await app.waitFor('id:sb-i-track')
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    // Over the thumb (its middle).
    await app.hover('id:sb-i-thumb')
    expect(caption(app, 'i-state:')).toBe('i-state:hover')
    // Over the track beside the thumb (its middle, on-track 98): no thumb
    // interaction. The track was already entered, so this one is an
    // `onMouseMove` — delivered at most once a frame, hence the frame.
    await app.hover('id:sb-i-track')
    await app.wait(20)
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    await app.hover('id:sb-i-thumb')
    await app.wait(20)
    expect(caption(app, 'i-state:')).toBe('i-state:hover')
    // Out of the track, into the viewport: the hover ends.
    await app.hover('id:sb-i-wrap')
    expect(caption(app, 'i-state:')).toBe('i-state:idle')
    // A press under the mouse outranks the hover, and the release hands back to it.
    await app.hover('id:sb-i-thumb')
    await finger(app, downOn('id:sb-i-track', { x: 4, y: 22 }))
    expect(caption(app, 'i-state:')).toBe('i-state:press')
    await finger(app, moveTo({ x: 4, y: 22 }))
    expect(caption(app, 'i-state:')).toBe('i-state:drag')
    await finger(app, UP)
    expect(caption(app, 'i-state:')).toBe('i-state:hover')
  })
})

describe('interactive scroll area (the fixture\'s areas)', () => {
  test('a finger drag on the thumb scrolls by the track ratio, on both axes', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-ia-bar-thumb')
    await app.waitFor('id:sb-iah-bar-thumb')
    expect(caption(app, 'ia-offset:')).toBe('ia-offset:none')
    // A finger lands on the thumb's middle (the track's own 0..40 at rest) and
    // drags 60: the thumb start moves 60 of its 156 of travel → 60 x 5 = 300 of
    // content, five times the finger.
    await finger(app, downOn('id:sb-ia-bar-track', { x: 4, y: 22 }))
    await finger(app, moveTo({ x: 4, y: 82 }))
    await finger(app, UP)
    await app.waitUntil(() => caption(app, 'ia-offset:') === 'ia-offset:300')
    await finger(app, downOn('id:sb-iah-bar-track', { x: 22, y: 4 }))
    await finger(app, moveTo({ x: 82, y: 4 }))
    await finger(app, UP)
    await app.waitUntil(() => caption(app, 'iah-offset:') === 'iah-offset:300')
  })

  test('a track press jumps the content and scrubs on from there', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-ia-bar-track')
    await app.waitFor('id:sb-iah-bar-track')
    await finger(app, downOn('id:sb-ia-bar-track', { x: 4, y: 100 }))
    await finger(app, UP)
    await app.waitUntil(() => caption(app, 'ia-offset:') === 'ia-offset:400')
    await finger(app, downOn('id:sb-iah-bar-track', { x: 100, y: 4 }))
    await finger(app, UP)
    await app.waitUntil(() => caption(app, 'iah-offset:') === 'iah-offset:400')
    // A press HELD on the track: its jump lands the thumb under the pointer
    // (600 puts it at 120..160 around 140), and the same gesture scrubs on.
    await finger(app, downOn('id:sb-ia-bar-track', { x: 4, y: 140 }))
    await app.waitUntil(() => caption(app, 'ia-offset:') === 'ia-offset:600')
    await finger(app, moveTo({ x: 4, y: 170 }))
    await app.waitUntil(() => caption(app, 'ia-offset:') === 'ia-offset:750')
    await finger(app, UP)
  })

  test('the bar over the content leaves a finger drag on the content a scroll', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-ia-scroll')
    // The interactive overlay is no hit target outside its track: a finger on
    // the content under it still scrolls (it moved at all — the bar took
    // nothing — and stayed short of the end of the 780 of content).
    await app.drag('id:sb-ia-scroll', { y: -120 })
    await app.waitUntil(() => {
      const text = caption(app, 'ia-offset:')
      return text !== undefined && text !== 'ia-offset:none' && text !== 'ia-offset:0'
    })
    const moved = Number(caption(app, 'ia-offset:')!.slice('ia-offset:'.length))
    expect(moved).toBeGreaterThan(0)
    expect(moved).toBeLessThan(780)
  })

  test('a faded-out bar takes no press; once a scroll shows it, it does', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-if-bar-track')
    // Hidden (fading is on, nothing scrolled): the press on its track is not the bar's.
    await finger(app, downOn('id:sb-if-bar-track', { x: 4, y: 122 }))
    await finger(app, UP)
    expect(caption(app, 'if-offset:')).toBe('if-offset:none')
    // A finger scroll shows the bar (the thumb moves to 60..100); while it is
    // shown the track takes a press beside the thumb.
    await app.scroll('id:sb-if-scroll', 300)
    await finger(app, downOn('id:sb-if-bar-track', { x: 4, y: 120 }))
    await finger(app, UP)
    await app.waitUntil(() => caption(app, 'if-offset:') === 'if-offset:500')
  })

  test('content the host cannot scroll leaves the bar a drawing', async () => {
    const app = await open('../../fixtures/scrollbar.tsx', INTERACTIVE)
    await app.waitFor('id:sb-is-bar-thumb')
    await finger(app, downOn('id:sb-is-bar-track', { x: 4, y: 122 }))
    await finger(app, moveTo({ x: 4, y: 152 }))
    await finger(app, UP)
    expect(caption(app, 'is-offset:')).toBe('is-offset:none')
  })
})
