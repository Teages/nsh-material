/**
 * The MD3 Carousel: the ported AndroidX keyline providers / arrangement
 * search / parallax math (pure pins with hand-computed official numbers), the
 * resolved geometry (widths, starts, snap offsets, content width) for every
 * layout, and — through tests/fixtures/carousel.tsx — the frames the engine
 * lays out: the resize and live layout/alignment probes, the reduced-motion
 * flattening, the caller-owned Show all page and the state elevation rows.
 *
 * The prop combinations (press routing per layout, the selection a scroll
 * moves, the end-of-row settle, the per-item disabled gate, the group and item
 * names, the Show all forms) are `./carousel-playground.test.tsx`'s, driven
 * through `playgrounds/carousel/`.
 *
 * COLOR and shape are not read here: the item container/state-layer/outline
 * rows are DECLARED in `./tokens.ts`, resolution is the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`),
 * the row ADDRESSES are guarded once by `tests/foundation/token-naming.test.tsx`
 * (it walks `comp.carouselItem.*`), and painted pixels stay with
 * `tools/screenshots/`.
 *
 * EVIDENCE BOUNDARY: the item frames' rendered widths ARE observable through
 * the fixture's onLayout captions ("mb item-0 199x180"), and the resolved
 * numbers are pinned independently by the pure tests. An item narrower than
 * its content's 12dp padding is clipped, so the headless text spans report
 * only the visible frames (the off-arrangement anchors stay silent). NOT
 * observable headlessly (stated, not asserted): the native snap glide (the
 * headless scroll view does not apply `snapToOffsets`), the native center
 * translation that rides the keyline lattice, the parallax translation
 * pixels, the fade-out alpha pixels and the 28dp corner clipping — those are
 * covered by `carouselFrameAt`/`carouselCenterOffset`/`carouselParallax`/
 * `carouselFadeAlpha` and remain visual-platform evidence.
 */

import type { CarouselArrangement, CarouselKeyline } from '../../../src/components/carousel'

import { expect, open, test } from 'nsh/test'
import {
  CAROUSEL_DEFAULTS,
  carouselCenterOffset,
  carouselFadeAlpha,
  carouselFrameAt,
  carouselItemAlpha,
  carouselItemWidths,
  carouselMaskIntensity,
  carouselParallax,
  carouselPosition,
  carouselSelectedIndex,
  carouselShiftProgress,
  carouselStateShadow,
  createCenterAlignedKeylineList,
  createLeftAlignedKeylineList,
  findLowestCostArrangement,
  fullScreenKeylineList,
  heroKeylineList,
  multiBrowseKeylineList,
  resolveCarouselGeometry,
  resolveCarouselOrientation,
  uncontainedKeylineList,
} from '../../../src/components/carousel'

/** Float-tolerant equality for the ported math (exact formulas, float math). */
function near(actual: number, expected: number, epsilon = 0.001) {
  return expect(Math.abs(actual - expected) <= epsilon).toBe(true)
}

const sizes = (keylines: CarouselKeyline[]) => keylines.map(keyline => keyline.size)
const offsets = (keylines: CarouselKeyline[]) => keylines.map(keyline => keyline.offset)

/**
 * One fixture item's REAL rendered frame ("199x180"), read from the
 * onLayout caption ("<block> item-<i> <w>x<h>").
 */
function frame(app: { texts: () => string[] }, block: string, index: number): string {
  const prefix = `${block} item-${index} `
  const text = app.texts().find(entry => entry.startsWith(prefix)) ?? ''
  return text.slice(prefix.length)
}

/** The fixture block's "index N pressed M" caption. */
function caption(app: { texts: () => string[] }, block: string): string {
  return app.texts().find(entry => entry.startsWith(`${block} index `)) ?? ''
}

// ---------------------------------------------------------------------------
// Keyline providers — the ported AndroidX math, hand-computed official values
// ---------------------------------------------------------------------------

test('multi-browse: the official arrangement for a 358dp inner container is 1 large + 1 medium + 1 small', () => {
  // Hand computation (Arrangement.fit, priority 5 of the search):
  //   targetLarge 215, targetSmall clamp(215/3)=56, targetMedium 135.5
  //   (1 large, 1 medium, 1 small): small shrinks to 40; large = (342-60)/1.5
  //   = 188; medium = 114; the ±10% medium flex trades 11.4 → large 199.4,
  //   medium 102.6; cost 78 beats the (2 large, 1 medium, 0 small) fit at
  //   79.45.
  const keylines = multiBrowseKeylineList({
    carouselMainAxisSize: 358,
    preferredItemSize: 215,
    itemSpacing: 8,
    itemCount: 8,
  })
  expect(keylines).toHaveLength(5)
  expect(keylines[0].isAnchor).toBe(true)
  expect(keylines[4].isAnchor).toBe(true)
  near(keylines[1].size, 199.4)
  near(keylines[2].size, 102.6)
  near(keylines[3].size, 40)
  const focal = keylines.filter(keyline => keyline.isFocal)
  expect(focal).toHaveLength(1)
  expect(focal[0].isPivot).toBe(true)
  // Offsets: the pivot (first focal) at 99.7; 8dp gaps between the items;
  // the anchors sit past the edges (cutoff 18 on the trailing anchor).
  near(offsets(keylines)[1], 99.7)
  near(offsets(keylines)[2], 258.7)
  near(offsets(keylines)[3], 338)
  near(offsets(keylines)[4], 371)
  // The trailing anchor starts past the container's edge (371 - 5 = 366 >
  // 358) so it is fully off-screen — the Kotlin cutoff stays 0 (it reports
  // a bleed only while an item straddles an edge).
  near(keylines[4].cutoff, 0)
  expect(keylines[4].offset - keylines[4].size / 2).toBeGreaterThan(358)
  near(keylines[1].offset - keylines[1].size / 2, 0)
  near(keylines[3].offset + keylines[3].size / 2, 358)
})

test('multi-browse: a larger preferred width resolves to one large + one small', () => {
  // preferred 260 → the search's winners sit close together: the
  // (2 large, 1 medium, 0 small) fit costs 239.56 and the
  // (1 large, 0 medium, 1 small) fit costs 238, so the latter wins with a
  // 294dp large item and the 56dp small item (294 + 8 + 56 = 358).
  const keylines = multiBrowseKeylineList({
    carouselMainAxisSize: 358,
    preferredItemSize: 260,
    itemSpacing: 8,
    itemCount: 8,
  })
  const nonAnchor = keylines.filter(keyline => !keyline.isAnchor)
  expect(nonAnchor).toHaveLength(2)
  near(nonAnchor[0].size, 294)
  near(nonAnchor[1].size, 56)
  // The larger target means a single focal keyline, bigger than the small.
  expect(nonAnchor[0].isFocal).toBe(true)
  expect(nonAnchor[1].isFocal).toBe(false)
})

test('uncontained: as many 280dp items as fit, then the cut-off medium item', () => {
  // largeItemSize = min(280 + 8, 374) = 288; 1 large fits; 86 remains;
  // medium = max(86 * 1.5, 10) = 129 (below the 0.85 * 288 threshold);
  // the left anchor is half the cut-off item (64.5), the right one 10.
  const keylines = uncontainedKeylineList({
    carouselMainAxisSize: 374,
    itemSize: 280,
    itemSpacing: 8,
  })
  expect(sizes(keylines)).toHaveLength(4)
  near(keylines[0].size, 64.5)
  near(keylines[1].size, 288)
  near(keylines[2].size, 129)
  near(keylines[3].size, 10)
  near(keylines[1].offset - keylines[1].size / 2, 0)
  near(keylines[2].offset + keylines[2].size / 2, 374 + keylines[2].cutoff)
  expect(keylines[2].cutoff).toBeGreaterThan(0)
})

test('hero start/center: one large + one small, or a centered large between two smalls', () => {
  const start = heroKeylineList({
    carouselMainAxisSize: 358,
    itemSpacing: 8,
    itemCount: 8,
  })
  // large = 310 (358 - the shrunk 40dp small - the 8dp gap), small = 40.
  expect(start.filter(keyline => !keyline.isAnchor).map(keyline => keyline.size)).toEqual([
    310,
    40,
  ])
  near(start[1].offset, 155)
  near(start[2].offset, 338)

  const center = heroKeylineList({
    carouselMainAxisSize: 358,
    itemSpacing: 8,
    itemCount: 8,
    isCentered: true,
  })
  // Centered: small 40 / large 262 / small 40; the large item's center sits
  // exactly at the container's middle (179) and the smalls touch the edges.
  const centered = center.filter(keyline => !keyline.isAnchor)
  expect(centered.map(keyline => keyline.size)).toEqual([40, 262, 40])
  near(center[1].offset, 20)
  near(center[2].offset, 179)
  near(center[3].offset, 338)
  expect(center[2].isPivot).toBe(true)
  expect(center[2].isFocal).toBe(true)
  // Fewer than three items cannot center (the provider keeps the start
  // arrangement with a single small item).
  const tooFew = heroKeylineList({
    carouselMainAxisSize: 358,
    itemSpacing: 8,
    itemCount: 2,
    isCentered: true,
  })
  expect(tooFew.filter(keyline => !keyline.isAnchor).map(keyline => keyline.size)).toEqual([
    310,
    40,
  ])
})

test('full-screen: one edge-to-edge focal item, 16dp between items', () => {
  const keylines = fullScreenKeylineList({ carouselMainAxisSize: 358, itemSpacing: 16 })
  expect(sizes(keylines)).toEqual([10, 358, 10])
  near(keylines[1].offset, 179)
  near(keylines[2].offset, 379)
  near(keylines[1].offset - keylines[1].size / 2, 0)
})

test('arrangement search: lowest cost wins and the fit keeps the medium flex bound', () => {
  const arrangement = findLowestCostArrangement({
    availableSpace: 358,
    itemSpacing: 8,
    targetSmallSize: 56,
    minSmallSize: 40,
    maxSmallSize: 56,
    smallCounts: [1],
    targetMediumSize: 135.5,
    mediumCounts: [1, 0],
    targetLargeSize: 215,
    largeCounts: [2, 1],
  })
  expect(arrangement).not.toBeNull()
  const fit = arrangement as CarouselArrangement
  expect(fit.largeCount).toBe(1)
  expect(fit.mediumCount).toBe(1)
  expect(fit.smallCount).toBe(1)
  // The fitted items plus spacing fill the container exactly.
  near(
    fit.largeSize + fit.mediumSize + fit.smallSize + 2 * 8,
    358,
  )
})

test('createLeftAligned/CenterAlignedKeylineList: the anchors and the focal range', () => {
  const arrangement: CarouselArrangement = {
    priority: 1,
    smallSize: 40,
    smallCount: 2,
    mediumSize: 80,
    mediumCount: 0,
    largeSize: 200,
    largeCount: 1,
  }
  const left = createLeftAlignedKeylineList({
    carouselMainAxisSize: 400,
    itemSpacing: 8,
    leftAnchorSize: 10,
    rightAnchorSize: 10,
    arrangement,
  })
  expect(left.filter(keyline => !keyline.isAnchor).map(keyline => keyline.size)).toEqual([
    200,
    40,
    40,
  ])
  near(left[1].offset - left[1].size / 2, 0)

  const centered = createCenterAlignedKeylineList({
    carouselMainAxisSize: 400,
    itemSpacing: 8,
    leftAnchorSize: 10,
    rightAnchorSize: 10,
    arrangement,
  })
  // small / large / small, with the large centered at 200.
  expect(centered.filter(keyline => !keyline.isAnchor).map(keyline => keyline.size)).toEqual([
    40,
    200,
    40,
  ])
  const focal = centered.filter(keyline => keyline.isFocal)
  expect(focal).toHaveLength(1)
  near(focal[0].offset, 200)
})

// ---------------------------------------------------------------------------
// Resolved geometry — the widths / starts / snap offsets the Scroll receives
// ---------------------------------------------------------------------------

test('resolved geometry (390dp container): multi-browse widths, slots, lattice, snap offsets and content width', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 390,
    itemCount: 8,
  })
  expect(geometry.leadingPadding).toBe(16)
  expect(geometry.trailingPadding).toBe(16)
  expect(geometry.innerWidth).toBe(358)
  expect(geometry.itemSpacing).toBe(8)
  // The provider arrangement at the focal keyline: 1 large + 1 medium + 1
  // small filling the 358dp inner width (199.4 / 102.6 / 40 rounded); every
  // item outside it takes the preview filler size, floored at the page's
  // 40dp minimum small width (see the lattice note below).
  expect(geometry.itemWidths).toEqual([199, 103, 40, 40, 40, 40, 40, 40])
  // Every item occupies a focal-size layout slot (the AndroidX pager page
  // size), so the content geometry never changes under the scroll.
  expect(geometry.slotWidth).toBe(199)
  // The contained layouts clip at the content padding, so the slots start at
  // the Scroll's viewport (the inner area) rather than at the leading padding.
  expect(geometry.itemStarts).toEqual([
    0,
    207,
    414,
    621,
    828,
    1035,
    1242,
    1449,
  ])
  expect(geometry.focalOffset).toBe(99.5)
  expect(geometry.focalSize).toBe(199)
  expect(geometry.focalIndex).toBe(0)
  expect(geometry.morphing).toBe(true)
  // The keyline lattice: the pivot (first focal) keyline is pinned at the
  // focal offset, and the neighbouring keylines continue at their sizes.
  // AndroidX's end anchors are 10dp fillers; the page's small items are
  // 40–56dp and the edge item is a partially shown small item
  // (accessibility.md), so every rendered slot floors at the 40dp minimum —
  // the visible peek is unchanged (the filler still starts one 8dp gap past
  // the small item; only its own width/corner radius changes).
  expect(geometry.lattice.pivotIndex).toBe(1)
  expect(geometry.lattice.sizes).toEqual([40, 199, 103, 40, 40])
  expect(geometry.lattice.centers).toEqual([-28, 99.5, 258.5, 338, 386])
  expect(geometry.lattice.stride).toBe(207)
  expect(geometry.initialOffset).toBe(0)
  // The provider's END SHIFT (Strategy.kt `getEndKeylineSteps`): over the
  // last 159dp the focal keyline moves to the trailing edge, so the last
  // items pin themselves there with the arrangement intact (their rest
  // offsets are the shifted, halved crossings of offset + shift = i*stride).
  expect(geometry.shiftStart).toBe(1131)
  expect(geometry.shiftEnd).toBe(159)
  expect(geometry.endLattice.sizes).toEqual([103, 199, 40, 40, 40])
  expect(geometry.endLattice.centers).toEqual([99.5, 258.5, 386, 434, 482])
  expect(geometry.itemSnapOffsets).toEqual([
    0,
    207,
    414,
    621,
    828,
    1035,
    1187,
    1290,
  ])
  // Every item reaches the focal keyline: the last one rests at the content
  // end (no unreachable tail, so the settle never bounces back).
  expect(geometry.snapOffsets).toEqual([
    0,
    207,
    414,
    621,
    828,
    1035,
    1187,
    1290,
  ])
  expect(geometry.contentWidth).toBe(1648)
  expect(geometry.maxScrollOffset).toBe(1290)
  expect(geometry.snapping).toBe(true)
  // The provider's keylines are exposed alongside the lattice.
  expect(geometry.keylines.filter(keyline => !keyline.isAnchor)).toHaveLength(3)
})

test('morph: an item\'s visible width and center ride the keyline lattice while scrolling', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 390,
    itemCount: 8,
  })
  // Half a stride in: every item sits halfway between two keylines, so each
  // width is the mean of the two (the AndroidX keyline interpolation).
  const half = 103.5
  near(carouselPosition(geometry, half), 0.5)
  const leaving = carouselFrameAt(geometry, 0, half)
  near(leaving.width, 119.5) // lerp(filler 40, focal 199, 0.5)
  near(leaving.center, 35.75) // lerp(-28, 99.5, 0.5)
  near(leaving.left, 79.5) // content space
  const approaching = carouselFrameAt(geometry, 1, half)
  near(approaching.width, 151) // lerp(199, 103, 0.5)
  near(approaching.center, 179) // lerp(99.5, 258.5, 0.5)
  near(approaching.left, 207)
  const third = carouselFrameAt(geometry, 2, half)
  near(third.width, 71.5) // lerp(103, 40, 0.5)
  near(third.center, 298.25)
  const fourth = carouselFrameAt(geometry, 3, half)
  // The leaving small slides out at the small size: the filler is a 40dp
  // small item too, so no visible frame ever renders below the 40dp minimum.
  near(fourth.width, 40)
  near(fourth.center, 362)
  // The lattice stays contiguous mid-morph: the 8dp gaps never change.
  near(approaching.left - leaving.left, leaving.width + 8)
  near(third.left - approaching.left, approaching.width + 8)
  near(fourth.left - third.left, third.width + 8)
  // The native center translation puts the visible frame on the lattice: the
  // layout slot center of item 1 is 16 + 207 + 99.5, so it moves -24 at the
  // half stride and 0 at its rest offset.
  near(carouselCenterOffset(geometry, 1, half), -24)
  near(carouselCenterOffset(geometry, 1, 207), 0)
  // At its rest offset the item is exactly at the focal keyline, at the
  // focal size.
  near(carouselFrameAt(geometry, 1, 207).width, 199)
  near(carouselFrameAt(geometry, 1, 207).center, 99.5)
  near(carouselFrameAt(geometry, 1, 207).left, 207)
})

test('end shift: the last item rests at the trailing edge with the arrangement intact', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 390,
    itemCount: 8,
  })
  const end = geometry.maxScrollOffset
  // The last item is focal at the trailing edge (its right edge is the inner
  // width), not at the leading edge with the trailing space empty.
  const last = carouselFrameAt(geometry, 7, end)
  near(last.width, 199)
  near(last.center + last.width / 2, geometry.innerWidth)
  // The arrangement survives the shift: the medium sits 8dp to its left.
  const previous = carouselFrameAt(geometry, 6, end)
  near(previous.width, 103)
  near(previous.center + previous.width / 2 + geometry.itemSpacing, last.center - last.width / 2)
  // The shift blends in over the last `shiftEnd` points of the scroll, and
  // every item's rest offset is reachable (no bounce at the end).
  near(carouselShiftProgress(geometry, geometry.shiftStart), 0)
  near(carouselShiftProgress(geometry, end), 1)
  near(carouselPosition(geometry, end), 7)
  for (const offset of geometry.itemSnapOffsets)
    expect(offset).toBeLessThanOrEqual(end)
})

test('end shift: the centered hero pins its last item to the trailing edge', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'hero',
    alignment: 'center',
    containerWidth: 390,
    itemCount: 8,
    itemHeight: 160,
  })
  const end = geometry.maxScrollOffset
  const last = carouselFrameAt(geometry, 7, end)
  near(last.width, 262)
  near(last.center + last.width / 2, geometry.innerWidth)
  // The two smalls stay on its leading side (the mirror of the start state).
  const previous = carouselFrameAt(geometry, 6, end)
  near(previous.width, 40)
  near(previous.center, last.center - last.width / 2 - geometry.itemSpacing - previous.width / 2)
})

test('morph: a non-morphing layout keeps its frame at its layout position', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'uncontained',
    containerWidth: 390,
    itemCount: 6,
    itemWidth: 280,
  })
  expect(geometry.morphing).toBe(false)
  const frame = carouselFrameAt(geometry, 1, 100)
  expect(frame.width).toBe(280)
  // `left` is the CONTENT left in every layout; the viewport position is
  // `left - scrollOffset` (204 here).
  near(frame.left, 16 + 288)
  near(frame.center, 16 + 288 + 140 - 100)
  near(carouselCenterOffset(geometry, 1, 100), 0)
})

test('orientation: full-screen defaults to vertical, other layouts to horizontal, and an explicit value overrides either', () => {
  expect(resolveCarouselOrientation('full-screen')).toBe('vertical')
  for (const layout of [
    'multi-browse',
    'uncontained',
    'hero',
    'multi-aspect',
    'fading',
  ] as const) {
    expect(resolveCarouselOrientation(layout)).toBe('horizontal')
  }
  expect(resolveCarouselOrientation('full-screen', 'horizontal')).toBe('horizontal')
  expect(resolveCarouselOrientation('multi-browse', 'vertical')).toBe('vertical')
})

test('resolved geometry: vertical full-screen stacks one viewport-height page per item with the 16dp gap', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'full-screen',
    containerWidth: 390,
    containerHeight: 844,
    itemCount: 3,
  })
  expect(geometry.orientation).toBe('vertical')
  expect(geometry.containerWidth).toBe(390)
  expect(geometry.containerHeight).toBe(844)
  expect(geometry.mainAxisSize).toBe(844)
  expect(geometry.innerWidth).toBe(844)
  expect(geometry.crossItemSize).toBe(390)
  expect(geometry.itemWidths).toEqual([844, 844, 844])
  expect(geometry.itemStarts).toEqual([0, 860, 1720])
  expect(geometry.itemSnapOffsets).toEqual([0, 860, 1720])
  expect(geometry.snapOffsets).toEqual([0, 860, 1720])
  expect(geometry.contentWidth).toBe(2564)
  expect(geometry.maxScrollOffset).toBe(1720)
  expect(geometry.snapping).toBe(true)
})

test('resolved geometry: explicit horizontal full-screen keeps the horizontal axis', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'full-screen',
    orientation: 'horizontal',
    containerWidth: 390,
    containerHeight: 844,
    itemCount: 3,
  })
  expect(geometry.orientation).toBe('horizontal')
  expect(geometry.mainAxisSize).toBe(390)
  expect(geometry.crossItemSize).toBe(180)
  expect(geometry.itemWidths).toEqual([390, 390, 390])
  expect(geometry.itemStarts).toEqual([0, 406, 812])
  expect(geometry.itemSnapOffsets).toEqual([0, 406, 812])
  expect(geometry.snapOffsets).toEqual([0, 406, 812])
  expect(geometry.contentWidth).toBe(1202)
  expect(geometry.maxScrollOffset).toBe(812)
})

test('resolved geometry: explicit vertical multi-browse uses the height as its main axis', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'multi-browse',
    orientation: 'vertical',
    containerWidth: 390,
    containerHeight: 700,
    itemCount: 6,
  })
  expect(geometry.orientation).toBe('vertical')
  expect(geometry.mainAxisSize).toBe(700)
  expect(geometry.crossItemSize).toBe(390)
  expect(geometry.innerWidth).toBe(668)
  expect(geometry.snapping).toBe(true)
  expect(geometry.snapOffsets.length).toBeGreaterThan(0)
  expect(geometry.snapOffsets).toEqual(geometry.snapOffsets.slice().sort((a, b) => a - b))
  for (const offset of geometry.snapOffsets)
    expect(offset <= geometry.maxScrollOffset).toBe(true)
})

test('resolved geometry: uncontained is one item size (no morphing) with leading-only padding', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'uncontained',
    containerWidth: 390,
    itemCount: 6,
    itemWidth: 280,
  })
  expect(geometry.leadingPadding).toBe(16)
  expect(geometry.trailingPadding).toBe(0)
  expect(geometry.innerWidth).toBe(374)
  expect(geometry.itemWidths).toEqual([280, 280, 280, 280, 280, 280])
  expect(geometry.snapping).toBe(false)
  expect(geometry.snapOffsets).toEqual([])
  expect(geometry.contentWidth).toBe(1736)
  expect(geometry.focalOffset).toBe(203)
  expect(geometry.keylines.filter(keyline => !keyline.isAnchor).map(keyline => keyline.size)).toEqual([
    288,
    129,
  ])
})

test('resolved geometry: center-aligned hero centers its large item and starts selected on it', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'hero',
    alignment: 'center',
    containerWidth: 390,
    itemCount: 8,
    itemHeight: 160,
  })
  // A small item on each side of the centered focal item; the items beyond
  // the arrangement are the preview filler (a small item, floored at 40dp).
  expect(geometry.itemWidths.slice(0, 3)).toEqual([40, 262, 40])
  expect(geometry.itemWidths[3]).toBe(40)
  expect(geometry.focalIndex).toBe(1)
  expect(geometry.focalOffset).toBe(179)
  // The mount offset pins the focal item (item 1) at the center.
  expect(geometry.initialOffset).toBe(270)
  expect(geometry.itemSnapOffsets[1]).toBe(270)
  expect(geometry.snapOffsets[0]).toBe(0)
  expect(geometry.snapOffsets).toContain(270)
  expect(geometry.lattice.pivotIndex).toBe(2)
  expect(geometry.lattice.centers).toEqual([-28, 20, 179, 338, 386])
  // The end shift moves the focal to the trailing edge (the last item cannot
  // be centred: that would need more trailing room than the content has).
  expect(geometry.shiftEnd).toBe(48)
  expect(geometry.endLattice.centers).toEqual([20, 68, 227, 386, 434])
  // At the mount offset the focal (large) item is the selected one.
  expect(carouselSelectedIndex(geometry, geometry.initialOffset)).toBe(1)
})

test('resolved geometry: multi-aspect widths come from the 9:16–16:9 aspect band', () => {
  const heights = 180
  const geometry = resolveCarouselGeometry({
    layout: 'multi-aspect',
    containerWidth: 390,
    itemCount: 5,
    itemHeight: heights,
    aspectRatios: [16 / 9, 9 / 16, 1, 3 / 4, 2],
  })
  expect(geometry.itemWidths).toEqual([320, 101, 180, 135, 320])
  expect(geometry.leadingPadding).toBe(16)
  expect(geometry.trailingPadding).toBe(0)
  expect(geometry.snapping).toBe(false)
  // An out-of-band aspect ratio clamps to the 16:9 maximum.
  expect(geometry.itemWidths[4]).toBe(Math.round(heights * 16 / 9))
})

test('reduced motion: every item takes the focal size and stops changing (accessibility.md)', () => {
  const moving = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 390,
    itemCount: 8,
  })
  const still = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 390,
    itemCount: 8,
    reducedMotion: true,
  })
  expect(still.itemWidths).toEqual(Array.from<number>({ length: 8 }).fill(199))
  expect(still.itemWidths).not.toEqual(moving.itemWidths)
  expect(still.focalIndex).toBe(0)
  // The geometry still snaps to the uniform row's keyline positions.
  expect(still.itemSnapOffsets[1]).toBe(199 + 8)
  // The provider's own keylines stay exposed (the arrangement is unchanged;
  // only the rendered widths are flattened).
  expect(still.keylines).toHaveLength(5)
})

test('resolved geometry: fading reuses the multi-browse keylines and snaps', () => {
  const base = resolveCarouselGeometry({ layout: 'multi-browse', containerWidth: 390, itemCount: 6 })
  const fading = resolveCarouselGeometry({ layout: 'fading', containerWidth: 390, itemCount: 6 })
  expect(fading.itemWidths).toEqual(base.itemWidths)
  expect(fading.snapOffsets).toEqual(base.snapOffsets)
  expect(fading.snapping).toBe(true)
})

test('resolved geometry: a narrower container re-resolves the arrangement', () => {
  // 280dp container → 248dp inner → 1 large + 1 medium + 1 small at
  // 122 / 70 / 40 (filled with 8dp gaps), the exact values the fixture's
  // onLayout captions report.
  const geometry = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 280,
    itemCount: 6,
  })
  expect(geometry.itemWidths.slice(0, 3)).toEqual([122, 70, 40])
  // The first three items are the arrangement: 122 + 70 + 40 + 2 gaps = 248.
  expect(
    geometry.itemWidths.slice(0, 3).reduce((sum, width) => sum + width, 0) + 2 * 8,
  ).toBe(248)
  expect(carouselItemWidths({ layout: 'multi-browse', containerWidth: 280, itemCount: 6 })).toEqual(
    geometry.itemWidths,
  )
})

test('resolved geometry: empty container / no items resolve to an empty layout', () => {
  for (const options of [
    { layout: 'multi-browse' as const, containerWidth: 0, itemCount: 8 },
    { layout: 'hero' as const, containerWidth: 390, itemCount: 0 },
  ]) {
    const geometry = resolveCarouselGeometry(options)
    expect(geometry.itemWidths).toEqual([])
    expect(geometry.itemSnapOffsets).toEqual([])
    expect(geometry.contentWidth).toBe(0)
    expect(geometry.maxScrollOffset).toBe(0)
  }
})

test('selection mapping: the item nearest the focal keyline is current', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'multi-browse',
    containerWidth: 390,
    itemCount: 8,
  })
  const selectedAt = (offset: number) => carouselSelectedIndex(geometry, offset)
  // One focal-size stride (207) per item: the selection flips at the half
  // stride, so it follows the finger instead of waiting for the settle.
  expect(selectedAt(0)).toBe(0)
  expect(selectedAt(40)).toBe(0)
  expect(selectedAt(120)).toBe(1)
  expect(selectedAt(200)).toBe(1)
  expect(selectedAt(400)).toBe(2)
  expect(selectedAt(500)).toBe(2)
  expect(selectedAt(828)).toBe(4)
  // The end shift carries the last item onto the focal keyline, so every
  // item is selectable (the settle has a rest offset for each).
  expect(selectedAt(geometry.maxScrollOffset)).toBe(7)
  expect(selectedAt(geometry.itemSnapOffsets[6])).toBe(6)
})

// ---------------------------------------------------------------------------
// Scroll-linked effects: the official parallax + the fading extension
// ---------------------------------------------------------------------------

test('parallax mask intensity follows the official aspect-ratio band', () => {
  near(carouselMaskIntensity(400, 200), 1 / 2) // ar 2 > 16:9
  near(carouselMaskIntensity(300, 200), 0.440476) // ar 1.5
  near(carouselMaskIntensity(150, 200), 0.285714) // ar 0.75
  near(carouselMaskIntensity(100, 200), 1 / 4) // ar 0.5 < 9:16
  // Exactly 16:9 falls through to 1/4 in the AndroidX source (ported as-is).
  near(carouselMaskIntensity(160, 90), 1 / 4)
})

test('parallax: at rest is 0; entering/leaving translates by the masked distance', () => {
  const base = {
    itemStart: 100,
    itemWidth: 280,
    itemHeight: 180,
    viewportWidth: 390,
  }
  const atRest = carouselParallax({ ...base, scrollOffset: 0 })
  near(atRest.parallax, 0)
  near(atRest.maskProgress, 0)
  near(atRest.maskEnd, 280)

  // The item straddles the leading edge: 100 of its 280 points are hidden.
  const leaving = carouselParallax({ ...base, scrollOffset: 200 })
  near(leaving.maskProgress, 100 / 280)
  near(leaving.parallax, (100 / 280) * 280 * 0.452381)
  near(leaving.maskStart, 280 * (1 - 0.452381) * (100 / 280))

  // An item on the trailing side translates the other way, clamped at the
  // full masked distance once it is off-screen.
  const entering = carouselParallax({
    ...base,
    itemStart: 250,
    scrollOffset: 0,
  })
  near(entering.maskProgress, 0.5)
  near(entering.parallax, -0.5 * 280 * 0.452381)
  near(entering.maskEnd, 280 - 0.5 * 280 * (1 - 0.452381))
  const offscreen = carouselParallax({ ...base, itemStart: 390, scrollOffset: 0 })
  near(offscreen.parallax, -280 * 0.452381)
  near(offscreen.maskProgress, 1)
})

test('fading alpha: 1 while visible, falling to 0 as the item leaves', () => {
  const base = { itemStart: 100, itemWidth: 280, viewportWidth: 390 }
  expect(carouselFadeAlpha({ ...base, scrollOffset: 0 })).toBe(1)
  expect(carouselFadeAlpha({ ...base, scrollOffset: 40 })).toBe(1)
  expect(carouselFadeAlpha({ ...base, scrollOffset: 170 })).toBe(1)
  // 130 of the 280 points still show: 130 / (280 / 2).
  near(carouselFadeAlpha({ ...base, scrollOffset: 250 }), 130 / 140)
  // Fully past the leading edge.
  expect(carouselFadeAlpha({ ...base, scrollOffset: 380 })).toBe(0)
  // 90 points show around the trailing edge, then none.
  near(carouselFadeAlpha({ ...base, itemStart: 300, scrollOffset: 0 }), 90 / 140)
  expect(carouselFadeAlpha({ ...base, itemStart: 500, scrollOffset: 0 })).toBe(0)
  // 70 points visible: alpha 0.5.
  near(carouselFadeAlpha({ ...base, itemStart: 320, scrollOffset: 0 }), 0.5)
})

// ---------------------------------------------------------------------------
// Exported measurement defaults
// ---------------------------------------------------------------------------

test('carousel defaults: the hub measurements and the library fallbacks', () => {
  expect(CAROUSEL_DEFAULTS.itemSpacing).toBe(8)
  expect(CAROUSEL_DEFAULTS.fullScreenItemSpacing).toBe(16)
  expect(CAROUSEL_DEFAULTS.leadingPadding).toBe(16)
  expect(CAROUSEL_DEFAULTS.trailingPadding).toBe(16)
  expect(CAROUSEL_DEFAULTS.verticalPadding).toBe(8)
  expect(CAROUSEL_DEFAULTS.minSmallItemWidth).toBe(40)
  expect(CAROUSEL_DEFAULTS.maxSmallItemWidth).toBe(56)
  expect(CAROUSEL_DEFAULTS.anchorSize).toBe(10)
  expect(CAROUSEL_DEFAULTS.mediumLargeItemDiffThreshold).toBe(0.85)
  // The library fallbacks for the values both sources leave to the caller.
  expect(CAROUSEL_DEFAULTS.preferredLargeRatio).toBe(0.6)
  expect(CAROUSEL_DEFAULTS.uncontainedItemRatio).toBe(0.75)
  expect(CAROUSEL_DEFAULTS.itemHeight).toBe(180)
  near(CAROUSEL_DEFAULTS.minAspectRatio, 9 / 16)
  near(CAROUSEL_DEFAULTS.maxAspectRatio, 16 / 9)
  expect(CAROUSEL_DEFAULTS.showAllPadding).toBe(4)
})

// ---------------------------------------------------------------------------
// The real component, driven through the fixture
// ---------------------------------------------------------------------------

test('multi-browse: the rendered frames are the resolved official widths; a press selects the item and it becomes large', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:mb-scroll')
  // Real onLayout frames match the resolver exactly: the provider
  // arrangement at the focal keyline (199 / 103 / 40). The items beyond it
  // are the 40dp preview filler and clipped by their own frame, so only the
  // visible arrangement reports a frame.
  await app.waitUntil(() => frame(app, 'mb', 0) === '199x180', { timeout: 3000 })
  expect(frame(app, 'mb', 1)).toBe('103x180')
  expect(frame(app, 'mb', 2)).toBe('40x180')
  expect(caption(app, 'mb')).toContain('index 0')
  expect(caption(app, 'mb')).toContain('pressed none')
  // Pressing an item selects it (and reports the press to the caller).
  await app.press('id:mb-item-2')
  await app.waitUntil(() => caption(app, 'mb').includes('index 2 pressed 2'))
  // The press pins the pressed item to the focal keyline: item 2 is now the
  // large item, with the medium and small following it.
  await app.waitUntil(() => frame(app, 'mb', 2) === '199x180')
  expect(frame(app, 'mb', 3)).toBe('103x180')
  expect(frame(app, 'mb', 4)).toBe('40x180')
})

test('uncontained: every item keeps its single official width', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:unc-scroll')
  for (let index = 0; index < 6; index++) {
    expect(frame(app, 'unc', index)).toBe('280x180')
  }
})

test('hero: start-aligned large + small preview, and the centred press lands on the large frame', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:hero-start-scroll')
  await app.waitUntil(() => frame(app, 'hero-start', 0) === '310x160', { timeout: 3000 })
  expect(frame(app, 'hero-start', 1)).toBe('40x160')
  await app.waitUntil(() => frame(app, 'hero-center', 1) === '262x160', { timeout: 3000 })
  expect(frame(app, 'hero-center', 0)).toBe('40x160')
  expect(frame(app, 'hero-center', 2)).toBe('40x160')
  // The leading small item takes the focal size once it is pressed.
  await app.press('id:hero-center-item-0')
  await app.waitUntil(() => frame(app, 'hero-center', 0) === '262x160')
  expect(frame(app, 'hero-center', 1)).toBe('40x160')
})

test('hero: the last item is at the focal size at the end of the row (both alignments)', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:hero-start-scroll')
  // A drag far past the end rests on the last item: before the end shift its
  // rest offset sat past the content end, so the settle bounced back.
  await app.scroll('id:hero-start-scroll', 4000)
  await app.waitUntil(() => frame(app, 'hero-start', 5) === '310x160', { timeout: 3000 })
  await app.scroll('id:hero-center-scroll', 4000)
  await app.waitUntil(() => frame(app, 'hero-center', 5) === '262x160', { timeout: 3000 })
})

test('multi-aspect: items render at their configured aspect widths (measured)', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:aspect-scroll')
  // 16:9 / 9:16 / 1:1 / 3:4 of a 180dp item height, clamped to the band.
  expect(frame(app, 'aspect', 0)).toBe('320x180')
  expect(frame(app, 'aspect', 1)).toBe('101x180')
  expect(frame(app, 'aspect', 2)).toBe('180x180')
  expect(frame(app, 'aspect', 3)).toBe('135x180')
  expect(frame(app, 'aspect', 4)).toBe('320x180')
  await app.scroll('id:aspect-scroll', 200)
  await app.waitUntil(() => !caption(app, 'aspect').includes('index 0'))
})

test('fading: the alpha fades only the items leaving the viewport', () => {
  const geometry = resolveCarouselGeometry({
    layout: 'fading',
    containerWidth: 390,
    itemCount: 7,
  })
  // At rest the arrangement is opaque; the off-screen tail has faded out.
  for (const index of [0, 1, 2])
    expect(carouselItemAlpha(geometry, index, 0)).toBe(1)
  expect(carouselItemAlpha(geometry, 5, 0)).toBe(0)
  // The item leaving the leading edge fades as it goes; its neighbour (the
  // focal) stays opaque.
  const leaving = carouselItemAlpha(geometry, 0, 190)
  expect(leaving).toBeLessThan(1)
  expect(leaving).toBeGreaterThan(0)
  expect(carouselItemAlpha(geometry, 1, 190)).toBe(1)
  // Deep into the scroll the VISIBLE items are still opaque: the fade reads
  // the frame's viewport position, never its (ever growing) content offset.
  const deep = geometry.itemSnapOffsets[3]
  for (const index of [3, 4, 5])
    expect(carouselItemAlpha(geometry, index, deep)).toBe(1)
})

test('fading: the extension renders the multi-browse geometry', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:fade-scroll')
  await app.waitUntil(() => frame(app, 'fade', 0) === '199x160', { timeout: 3000 })
  expect(frame(app, 'fade', 1)).toBe('103x160')
  expect(frame(app, 'fade', 2)).toBe('40x160')
})

test('full-screen defaults to a vertical feed: items are container-width pages stacked on y, and a y scroll selects them', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:full-scroll')
  await app.waitUntil(() => frame(app, 'full', 0) === '390x180', { timeout: 3000 })
  expect(frame(app, 'full', 1)).toBe('390x180')
  expect(caption(app, 'full')).toContain('index 0')
  await app.scroll('id:full-scroll', 200)
  await app.waitUntil(() => caption(app, 'full').includes('index 1'))
  expect(caption(app, 'full')).toContain('pressed none')
})

test('Show all: the 4dp-padded button opens a dedicated page of all items, and Back returns', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:mb-scroll')
  expect(app.shows('id:mb-show-all')).toBe(true)
  await app.press('id:mb-show-all')
  await app.waitFor('id:mb:show-all-page')
  expect(app.texts()).toContain('All 8 items')
  // The dedicated page lists every item (and scrolls vertically).
  for (let index = 0; index < 8; index++) {
    expect(app.shows(`id:mb:all:item-${index}`)).toBe(true)
  }
  expect(app.shows('id:mb-scroll')).toBe(false)
  await app.scroll('id:mb:show-all-scroll', 160)
  await app.press('id:mb:back')
  await app.waitFor('id:mb-scroll')
  expect(app.shows('id:mb:show-all-page')).toBe(false)
})

test('reactivity: the viewport width re-resolves the keyline widths after mount', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:mb-scroll')
  await app.waitUntil(() => frame(app, 'mb', 0) === '199x180', { timeout: 3000 })
  await app.setViewport(320, 844)
  await app.waitUntil(() => frame(app, 'mb', 0) === '150x180')
  expect(frame(app, 'mb', 1)).toBe('82x180')
  expect(frame(app, 'mb', 2)).toBe('40x180')
  // The selection survives a resize.
  expect(caption(app, 'mb')).toContain('index 0')
})

test('reactivity: changing the layout and alignment props re-resolves the arrangement', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  await app.waitFor('id:dyn-scroll')
  expect(app.texts()).toContain('layout multi-browse align start')
  await app.waitUntil(() => frame(app, 'dyn', 0) === '199x160', { timeout: 3000 })
  await app.press('id:dyn:layout')
  await app.waitUntil(() => app.texts().includes('layout hero align start'))
  await app.waitUntil(() => frame(app, 'dyn', 0) === '310x160')
  expect(frame(app, 'dyn', 1)).toBe('40x160')
  await app.press('id:dyn:align')
  await app.waitUntil(() => app.texts().includes('layout hero align center'))
  // Centered hero re-anchors on its focal (large, second-in-sequence) item:
  // item 1 is large and centered, its neighbours are the 40dp smalls.
  await app.waitUntil(() => frame(app, 'dyn', 1) === '262x160')
  expect(frame(app, 'dyn', 0)).toBe('40x160')
  await app.press('id:dyn:layout')
  await app.waitUntil(() => app.texts().includes('layout uncontained align center'))
  await app.waitUntil(() => frame(app, 'dyn', 0) === '280x160')
  expect(frame(app, 'dyn', 1)).toBe('280x160')
})

test('reduced motion: the rendered items are all the focal size (fixture, reducedMotion: true)', async () => {
  const app = await open('../../fixtures/carousel.tsx', { clock: {}, reducedMotion: true })
  await app.waitFor('id:mb-scroll')
  // Multi-browse flattens to the 199dp focal size; the centered hero to its
  // 262dp focal size (the small preview items become the same size too).
  await app.waitUntil(() => frame(app, 'mb', 1) === '199x180', { timeout: 3000 })
  expect(frame(app, 'mb', 0)).toBe('199x180')
  expect(frame(app, 'mb', 2)).toBe('199x180')
  await app.waitUntil(() => frame(app, 'hero-center', 0) === '262x160')
  expect(frame(app, 'hero-center', 1)).toBe('262x160')
  expect(frame(app, 'hero-center', 2)).toBe('262x160')
  // The interaction still works.
  await app.press('id:mb-item-1')
  await app.waitUntil(() => caption(app, 'mb').includes('index 1 pressed 1'))
})

test('state elevation rows cancel the hover lift (level0 emits none, not undefined)', async () => {
  // The Card styles.ts rule: a state row OWNS its elevation channel, so a
  // null boxShadow (level0) must be emitted as "none" — `undefined` would be
  // a no-op and let a hovered item keep its level1 lift while focused or
  // pressed. The pure wiring first:
  expect(carouselStateShadow({ dp: 0, boxShadow: null })).toBe('none')
  const lifted = carouselStateShadow({ dp: 1, boxShadow: '0 1px 2px rgba(0,0,0,0.30)' })
  expect(lifted).toBe('0 1px 2px rgba(0,0,0,0.30)')
  // …then the fixture's resolved rows: hover is the lifting level1 row,
  // focus and pressed are level0 and MUST read "none".
  const app = await open('../../fixtures/carousel.tsx', { clock: {} })
  const shadows = app
    .texts()
    .find(entry => entry.split('|').length === 3 && entry.endsWith('|none|none'))
  expect(shadows === undefined).toBe(false)
  const [hover, focus, pressed] = (shadows ?? '').split('|')
  expect(hover).not.toBe('none')
  expect(hover.length > 0).toBe(true)
  expect(focus).toBe('none')
  expect(pressed).toBe('none')
})

/* ─── R22: arrow keys and the header show-all arrow ─── */

function kbWidths(app: { texts: () => string[] }): { w0: number, w1: number } {
  const text = app.texts().find(entry => entry.startsWith('w0 ')) ?? 'w0 0 w1 0'
  const match = text.match(/^w0 (\d+) w1 (\d+)$/)
  return {
    w0: Number(match?.[1] ?? 0),
    w1: Number(match?.[2] ?? 0),
  }
}

test('keyboard arrows walk the enabled items, skip disabled ones and do not wrap', async () => {
  const app = await open('../../fixtures/carousel-keyboard.tsx', { platform: 'macos', clock: {} })
  expect(app.texts()).toContain('index 0 focus -1 pressed -1')
  // Tab reaches the first item (the page's initial focus); Right moves the
  // real focus and the focal/current index together.
  await app.keyboard.press('tab')
  await app.waitFor('text:index 0 focus 0 pressed -1')
  await app.waitUntil(() => {
    const { w0, w1 } = kbWidths(app)
    return w0 > w1 && w1 > 0
  })
  const large = kbWidths(app).w0
  await app.keyboard.press('right')
  await app.waitFor('text:index 1 focus 1 pressed -1')
  // The arrow takes the same snap path as a press: item 1 becomes the large
  // card, not only the "index" caption.
  await app.waitUntil(() => kbWidths(app).w1 === large)
  expect(kbWidths(app).w0 < large).toBe(true)
  // The next Right skips disabled item 2 and lands on 3. This only works
  // while the moved focus has re-bound the carousel keymap (a failed focus
  // leaves the keymap unbound and the index at 1).
  await app.wait(50)
  await app.keyboard.press('right')
  await app.waitFor('text:index 3 focus 3 pressed -1')
  // Left skips the disabled item back to 1.
  await app.keyboard.press('left')
  await app.waitFor('text:index 1 focus 1 pressed -1')
  // Walk to the end: 3 → 4 → 5; Right at the end does not wrap.
  for (let i = 0; i < 3; i++) await app.keyboard.press('right')
  await app.waitFor('text:index 5 focus 5 pressed -1')
  await app.keyboard.press('right')
  expect(app.texts()).toContain('index 5 focus 5 pressed -1')
})

test('vertical keyboard: Up/Down walk and skip the disabled item right after the current one, Left/Right do nothing and Down does not wrap', async () => {
  const app = await open('../../fixtures/carousel-vertical.tsx', { platform: 'macos', clock: {} })
  expect(app.texts()).toContain('index 0 focus -1 pressed -1')
  await app.keyboard.press('tab')
  await app.waitFor('text:index 0 focus 0 pressed -1')
  // Item 1 is disabled: Down must skip it and land on 2 in one press.
  await app.keyboard.press('down')
  await app.waitFor('text:index 2 focus 2 pressed -1')
  await app.wait(50)
  // Up returns to 0, skipping the disabled item again.
  await app.keyboard.press('up')
  await app.waitFor('text:index 0 focus 0 pressed -1')
  await app.wait(50)
  await app.keyboard.press('left')
  await app.keyboard.press('right')
  expect(app.texts()).toContain('index 0 focus 0 pressed -1')
  await app.keyboard.press('down')
  await app.waitFor('text:index 2 focus 2 pressed -1')
  await app.keyboard.press('down')
  await app.keyboard.press('down')
  await app.waitFor('text:index 4 focus 4 pressed -1')
  await app.keyboard.press('down')
  await app.waitFor('text:index 5 focus 5 pressed -1')
  await app.keyboard.press('down')
  expect(app.texts()).toContain('index 5 focus 5 pressed -1')
})

test('vertical scroll: a scroll across the disabled item never selects it', async () => {
  const app = await open('../../fixtures/carousel-vertical.tsx', { clock: {} })
  expect(app.texts()).toContain('index 0 focus -1 pressed -1')
  // The item snap stride is 120 + 16 = 136; scrolling one step lands on
  // disabled item 1, which must leave the current selection at 0.
  await app.scroll('id:kbv-scroll', 136)
  expect(app.texts()).toContain('index 0 focus -1 pressed -1')
})

test('keyboard up/down are not handled by the carousel keymap', async () => {
  const app = await open('../../fixtures/carousel-keyboard.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await app.waitFor('text:index 0 focus 0 pressed -1')
  await app.keyboard.press('down')
  // The carousel did not consume Down as an item move; a fresh Right still
  // walks from the same item.
  await app.keyboard.press('right')
  await app.waitFor('text:index 1 focus 1 pressed -1')
})

test('header show-all arrow: the first Tab stop opens the caller\'s all-items page', async () => {
  const app = await open('../../fixtures/carousel-header.tsx', { platform: 'macos', clock: {} })
  expect(app.texts()).toContain('Browse')
  // The arrow is the first focusable control (the header row precedes the
  // carousel); Return opens the caller's all-items page, which drops it.
  await app.keyboard.press('tab')
  await app.keyboard.press('return')
  await app.waitFor('id:hc-all-page')
  expect(app.texts()).toContain('Browse')
  expect(app.shows('id:hc-show-all-arrow')).toBe(false)
})

test('Tab keeps each successive enabled carousel item reachable, including off-screen items', async () => {
  const app = await open('../../fixtures/carousel-keyboard.tsx', { platform: 'web', width: 420, clock: {} })
  for (const index of [0, 1, 3, 4, 5]) {
    await app.keyboard.press('tab')
    await app.waitUntil(() => app.texts().some(text => text.startsWith('index ') && text.includes(`focus ${index} `)))
  }
  await app.keyboard.press('shift+tab')
  await app.waitUntil(() => app.texts().some(text => text.startsWith('index ') && text.includes('focus 4 ')))
  await app.keyboard.press('tab')
  await app.waitUntil(() => app.texts().some(text => text.startsWith('index ') && text.includes('focus 5 ')))
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:After carousel activated')
})
