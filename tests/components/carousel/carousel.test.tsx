/**
 * Targeted validation for the MD3 Carousel: the ported AndroidX keyline
 * providers / arrangement search / parallax math (pure pins with
 * hand-computed official numbers), the resolved geometry (widths, starts,
 * snap offsets, content width) for every layout, and real drives of the
 * library component in playground/fixtures/carousel.tsx — presses, scrolls,
 * Show all, width/layout reactivity and theme probes.
 *
 * EVIDENCE BOUNDARY: headless tests
 * read TEXT spans only. The item frames' rendered widths ARE observable
 * through the fixture's onLayout captions ("mb item-0 199x180"), and the
 * resolved numbers are pinned independently by the pure tests. NOT
 * observable headlessly (stated, not asserted): the native snap glide
 * (probed: the headless scroll view does not apply `snapToOffsets`), the
 * parallax translation pixels, the fade-out alpha pixels, and the 28dp corner
 * clipping. Those are covered by the pure `carouselParallax` /
 * `carouselFadeAlpha` / token pins and remain visual-platform evidence.
 *
 * Theme probes carry the resolved value as the probe text's COLOR (the
 * headless engine does not populate span backgroundColor). Resolvers are
 * never called from test code (raw calls are unthemed) — only their
 * probe-rendered values, the component-token definitions and the pure token
 * JSON are asserted.
 */

import { expect, open, test } from "nsh/test";

import {
  CAROUSEL_TOKEN_NAME,
  CAROUSEL_TOKENS,
} from "../../../src/components/carousel/tokens";
import {
  CAROUSEL_DEFAULTS,
  carouselFadeAlpha,
  carouselItemWidths,
  carouselMaskIntensity,
  carouselParallax,
  carouselSelectedIndex,
  createCenterAlignedKeylineList,
  createLeftAlignedKeylineList,
  findLowestCostArrangement,
  fullScreenKeylineList,
  heroKeylineList,
  multiBrowseKeylineList,
  resolveCarouselGeometry,
  carouselStateShadow,
  uncontainedKeylineList,
  type CarouselArrangement,
  type CarouselGeometry,
  type CarouselKeyline,
} from "../../../src/components/carousel/index";
import { blend, withAlpha } from "../../../src/foundation/theme";
import data from "../../../src/components/carousel/tokens.json";

/** The light/dark role values the theme probes pin to (the baseline color data). */
const LIGHT = { surface: "#fef7ffff", onSurface: "#1d1b20ff", outline: "#79747eff" };
const DARK = { surface: "#141218ff", onSurface: "#e6e0e9ff", outline: "#938f99ff" };

/** Float-tolerant equality for the ported math (exact formulas, float math). */
const near = (actual: number, expected: number, epsilon = 0.001) =>
  expect(Math.abs(actual - expected) <= epsilon).toBe(true);

const sizes = (keylines: CarouselKeyline[]) => keylines.map((keyline) => keyline.size);
const offsets = (keylines: CarouselKeyline[]) => keylines.map((keyline) => keyline.offset);

/** One fixture item's REAL rendered frame ("199x180"), read from the
 * onLayout caption ("<block> item-<i> <w>x<h>"). */
function frame(app: { texts(): string[] }, block: string, index: number): string {
  const prefix = `${block} item-${index} `;
  const text = app.texts().find((entry) => entry.startsWith(prefix)) ?? "";
  return text.slice(prefix.length);
}

/** The fixture block's "index N pressed M" caption. */
function caption(app: { texts(): string[] }, block: string): string {
  return app.texts().find((entry) => entry.startsWith(`${block} index `)) ?? "";
}

/** A probe's resolved color. */
const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

// ---------------------------------------------------------------------------
// Keyline providers — the ported AndroidX math, hand-computed official values
// ---------------------------------------------------------------------------

test("multi-browse: the official arrangement for a 358dp inner container is 1 large + 1 medium + 1 small", () => {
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
  });
  expect(keylines).toHaveLength(5);
  expect(keylines[0].isAnchor).toBe(true);
  expect(keylines[4].isAnchor).toBe(true);
  near(keylines[1].size, 199.4);
  near(keylines[2].size, 102.6);
  near(keylines[3].size, 40);
  const focal = keylines.filter((keyline) => keyline.isFocal);
  expect(focal).toHaveLength(1);
  expect(focal[0].isPivot).toBe(true);
  // Offsets: the pivot (first focal) at 99.7; 8dp gaps between the items;
  // the anchors sit past the edges (cutoff 18 on the trailing anchor).
  near(offsets(keylines)[1], 99.7);
  near(offsets(keylines)[2], 258.7);
  near(offsets(keylines)[3], 338);
  near(offsets(keylines)[4], 371);
  // The trailing anchor starts past the container's edge (371 - 5 = 366 >
  // 358) so it is fully off-screen — the Kotlin cutoff stays 0 (it reports
  // a bleed only while an item straddles an edge).
  near(keylines[4].cutoff, 0);
  expect(keylines[4].offset - keylines[4].size / 2).toBeGreaterThan(358);
  near(keylines[1].offset - keylines[1].size / 2, 0);
  near(keylines[3].offset + keylines[3].size / 2, 358);
});

test("multi-browse: a larger preferred width resolves to one large + one small", () => {
  // preferred 260 → the search's winners sit close together: the
  // (2 large, 1 medium, 0 small) fit costs 239.56 and the
  // (1 large, 0 medium, 1 small) fit costs 238, so the latter wins with a
  // 294dp large item and the 56dp small item (294 + 8 + 56 = 358).
  const keylines = multiBrowseKeylineList({
    carouselMainAxisSize: 358,
    preferredItemSize: 260,
    itemSpacing: 8,
    itemCount: 8,
  });
  const nonAnchor = keylines.filter((keyline) => !keyline.isAnchor);
  expect(nonAnchor).toHaveLength(2);
  near(nonAnchor[0].size, 294);
  near(nonAnchor[1].size, 56);
  // The larger target means a single focal keyline, bigger than the small.
  expect(nonAnchor[0].isFocal).toBe(true);
  expect(nonAnchor[1].isFocal).toBe(false);
});

test("uncontained: as many 280dp items as fit, then the cut-off medium item", () => {
  // largeItemSize = min(280 + 8, 374) = 288; 1 large fits; 86 remains;
  // medium = max(86 * 1.5, 10) = 129 (below the 0.85 * 288 threshold);
  // the left anchor is half the cut-off item (64.5), the right one 10.
  const keylines = uncontainedKeylineList({
    carouselMainAxisSize: 374,
    itemSize: 280,
    itemSpacing: 8,
  });
  expect(sizes(keylines)).toHaveLength(4);
  near(keylines[0].size, 64.5);
  near(keylines[1].size, 288);
  near(keylines[2].size, 129);
  near(keylines[3].size, 10);
  near(keylines[1].offset - keylines[1].size / 2, 0);
  near(keylines[2].offset + keylines[2].size / 2, 374 + keylines[2].cutoff);
  expect(keylines[2].cutoff).toBeGreaterThan(0);
});

test("hero start/center: one large + one small, or a centered large between two smalls", () => {
  const start = heroKeylineList({
    carouselMainAxisSize: 358,
    itemSpacing: 8,
    itemCount: 8,
  });
  // large = 310 (358 - the shrunk 40dp small - the 8dp gap), small = 40.
  expect(start.filter((keyline) => !keyline.isAnchor).map((keyline) => keyline.size)).toEqual([
    310, 40,
  ]);
  near(start[1].offset, 155);
  near(start[2].offset, 338);

  const center = heroKeylineList({
    carouselMainAxisSize: 358,
    itemSpacing: 8,
    itemCount: 8,
    isCentered: true,
  });
  // Centered: small 40 / large 262 / small 40; the large item's center sits
  // exactly at the container's middle (179) and the smalls touch the edges.
  const centered = center.filter((keyline) => !keyline.isAnchor);
  expect(centered.map((keyline) => keyline.size)).toEqual([40, 262, 40]);
  near(center[1].offset, 20);
  near(center[2].offset, 179);
  near(center[3].offset, 338);
  expect(center[2].isPivot).toBe(true);
  expect(center[2].isFocal).toBe(true);
  // Fewer than three items cannot center (the provider keeps the start
  // arrangement with a single small item).
  const tooFew = heroKeylineList({
    carouselMainAxisSize: 358,
    itemSpacing: 8,
    itemCount: 2,
    isCentered: true,
  });
  expect(tooFew.filter((keyline) => !keyline.isAnchor).map((keyline) => keyline.size)).toEqual([
    310, 40,
  ]);
});

test("full-screen: one edge-to-edge focal item, 16dp between items", () => {
  const keylines = fullScreenKeylineList({ carouselMainAxisSize: 358, itemSpacing: 16 });
  expect(sizes(keylines)).toEqual([10, 358, 10]);
  near(keylines[1].offset, 179);
  near(keylines[2].offset, 379);
  near(keylines[1].offset - keylines[1].size / 2, 0);
});

test("arrangement search: lowest cost wins and the fit keeps the medium flex bound", () => {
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
  });
  expect(arrangement).not.toBeNull();
  const fit = arrangement as CarouselArrangement;
  expect(fit.largeCount).toBe(1);
  expect(fit.mediumCount).toBe(1);
  expect(fit.smallCount).toBe(1);
  // The fitted items plus spacing fill the container exactly.
  near(
    fit.largeSize + fit.mediumSize + fit.smallSize + 2 * 8,
    358,
  );
});

test("createLeftAligned/CenterAlignedKeylineList: the anchors and the focal range", () => {
  const arrangement: CarouselArrangement = {
    priority: 1,
    smallSize: 40,
    smallCount: 2,
    mediumSize: 80,
    mediumCount: 0,
    largeSize: 200,
    largeCount: 1,
  };
  const left = createLeftAlignedKeylineList({
    carouselMainAxisSize: 400,
    itemSpacing: 8,
    leftAnchorSize: 10,
    rightAnchorSize: 10,
    arrangement,
  });
  expect(left.filter((keyline) => !keyline.isAnchor).map((keyline) => keyline.size)).toEqual([
    200, 40, 40,
  ]);
  near(left[1].offset - left[1].size / 2, 0);

  const centered = createCenterAlignedKeylineList({
    carouselMainAxisSize: 400,
    itemSpacing: 8,
    leftAnchorSize: 10,
    rightAnchorSize: 10,
    arrangement,
  });
  // small / large / small, with the large centered at 200.
  expect(centered.filter((keyline) => !keyline.isAnchor).map((keyline) => keyline.size)).toEqual([
    40, 200, 40,
  ]);
  const focal = centered.filter((keyline) => keyline.isFocal);
  expect(focal).toHaveLength(1);
  near(focal[0].offset, 200);
});

// ---------------------------------------------------------------------------
// Resolved geometry — the widths / starts / snap offsets the Scroll receives
// ---------------------------------------------------------------------------

test("resolved geometry (390dp container): multi-browse widths, starts, snap offsets and content width", () => {
  const geometry = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 390,
    itemCount: 8,
  });
  expect(geometry.leadingPadding).toBe(16);
  expect(geometry.trailingPadding).toBe(16);
  expect(geometry.innerWidth).toBe(358);
  expect(geometry.itemSpacing).toBe(8);
  expect(geometry.itemWidths).toEqual([199, 103, 40, 199, 103, 40, 199, 103]);
  expect(geometry.itemStarts).toEqual([16, 223, 334, 382, 589, 700, 748, 955]);
  expect(geometry.focalOffset).toBe(115.5);
  expect(geometry.focalSize).toBe(199);
  expect(geometry.focalIndex).toBe(0);
  expect(geometry.itemSnapOffsets[0]).toBe(0);
  expect(geometry.itemSnapOffsets[1]).toBe(159);
  expect(geometry.itemSnapOffsets[2]).toBe(239);
  // The tail items cannot put their center at the focal keyline (the
  // content ends): their snap offsets clamp to the maximum scroll.
  expect(geometry.itemSnapOffsets[7]).toBe(684);
  expect(geometry.snapOffsets).toEqual([0, 159, 239, 366, 525, 605, 684]);
  expect(geometry.contentWidth).toBe(1074);
  expect(geometry.maxScrollOffset).toBe(684);
  expect(geometry.snapping).toBe(true);
  // The provider's keylines are exposed alongside the rotated widths.
  expect(geometry.keylines.filter((keyline) => !keyline.isAnchor)).toHaveLength(3);
});

test("resolved geometry: the focal sequence rotates around the selected item (official rest arrangements)", () => {
  // Selecting item 2 makes it the large item: its trailing neighbours follow
  // the provider sequence (medium, small) and the leading ones take the
  // sequence's tail (small), so every snap is an official arrangement.
  const geometry = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 390,
    itemCount: 8,
    selectedIndex: 2,
  });
  expect(geometry.itemWidths).toEqual([103, 40, 199, 103, 40, 199, 103, 40]);
  expect(geometry.itemWidths[2]).toBe(199);
  const item = geometry.itemStarts[2] + geometry.itemWidths[2] / 2 - geometry.focalOffset;
  expect(geometry.itemSnapOffsets[2]).toBe(Math.round(item));
});

test("resolved geometry: uncontained is one item size (no morphing) with leading-only padding", () => {
  const geometry = resolveCarouselGeometry({
    layout: "uncontained",
    containerWidth: 390,
    itemCount: 6,
    itemWidth: 280,
  });
  expect(geometry.leadingPadding).toBe(16);
  expect(geometry.trailingPadding).toBe(0);
  expect(geometry.innerWidth).toBe(374);
  expect(geometry.itemWidths).toEqual([280, 280, 280, 280, 280, 280]);
  expect(geometry.snapping).toBe(false);
  expect(geometry.snapOffsets).toEqual([]);
  expect(geometry.contentWidth).toBe(1736);
  expect(geometry.focalOffset).toBe(203);
  expect(geometry.keylines.filter((keyline) => !keyline.isAnchor).map((keyline) => keyline.size)).toEqual([
    288, 129,
  ]);
});

test("resolved geometry: center-aligned hero centers its large item and starts selected on it", () => {
  const geometry = resolveCarouselGeometry({
    layout: "hero",
    alignment: "center",
    containerWidth: 390,
    itemCount: 8,
    itemHeight: 160,
  });
  expect(geometry.itemWidths.slice(0, 3)).toEqual([40, 262, 40]);
  expect(geometry.focalIndex).toBe(1);
  expect(geometry.focalOffset).toBe(195);
  expect(geometry.itemSnapOffsets[1]).toBe(0);
  expect(geometry.snapOffsets[0]).toBe(0);
  expect(geometry.snapOffsets).toContain(159);
  // At scroll 0 the focal (large) item is the selected one.
  expect(carouselSelectedIndex(geometry, 0)).toBe(1);
});

test("resolved geometry: multi-aspect widths come from the 9:16–16:9 aspect band", () => {
  const heights = 180;
  const geometry = resolveCarouselGeometry({
    layout: "multi-aspect",
    containerWidth: 390,
    itemCount: 5,
    itemHeight: heights,
    aspectRatios: [16 / 9, 9 / 16, 1, 3 / 4, 2],
  });
  expect(geometry.itemWidths).toEqual([320, 101, 180, 135, 320]);
  expect(geometry.leadingPadding).toBe(16);
  expect(geometry.trailingPadding).toBe(0);
  expect(geometry.snapping).toBe(false);
  // An out-of-band aspect ratio clamps to the 16:9 maximum.
  expect(geometry.itemWidths[4]).toBe(Math.round(heights * 16 / 9));
});

test("reduced motion: every item takes the focal size and stops changing (accessibility.md)", () => {
  const moving = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 390,
    itemCount: 8,
  });
  const still = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 390,
    itemCount: 8,
    reducedMotion: true,
  });
  expect(still.itemWidths).toEqual(new Array(8).fill(199));
  expect(still.itemWidths).not.toEqual(moving.itemWidths);
  expect(still.focalIndex).toBe(0);
  // The geometry still snaps to the uniform row's keyline positions.
  expect(still.itemSnapOffsets[1]).toBe(199 + 8);
  // The provider's own keylines stay exposed (the arrangement is unchanged;
  // only the rendered widths are flattened).
  expect(still.keylines).toHaveLength(5);
});

test("resolved geometry: fading reuses the multi-browse keylines and snaps", () => {
  const base = resolveCarouselGeometry({ layout: "multi-browse", containerWidth: 390, itemCount: 6 });
  const fading = resolveCarouselGeometry({ layout: "fading", containerWidth: 390, itemCount: 6 });
  expect(fading.itemWidths).toEqual(base.itemWidths);
  expect(fading.snapOffsets).toEqual(base.snapOffsets);
  expect(fading.snapping).toBe(true);
});

test("resolved geometry: a narrower container re-resolves the arrangement", () => {
  // 280dp container → 248dp inner → 1 large + 1 medium + 1 small at
  // 122 / 70 / 40 (filled with 8dp gaps), the exact values the fixture's
  // onLayout captions report.
  const geometry = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 280,
    itemCount: 6,
  });
  expect(geometry.itemWidths.slice(0, 3)).toEqual([122, 70, 40]);
  // The first three items are the arrangement: 122 + 70 + 40 + 2 gaps = 248.
  expect(
    geometry.itemWidths.slice(0, 3).reduce((sum, width) => sum + width, 0) + 2 * 8,
  ).toBe(248);
  expect(carouselItemWidths({ layout: "multi-browse", containerWidth: 280, itemCount: 6 })).toEqual(
    geometry.itemWidths,
  );
});

test("resolved geometry: empty container / no items resolve to an empty layout", () => {
  for (const options of [
    { layout: "multi-browse" as const, containerWidth: 0, itemCount: 8 },
    { layout: "hero" as const, containerWidth: 390, itemCount: 0 },
  ]) {
    const geometry = resolveCarouselGeometry(options);
    expect(geometry.itemWidths).toEqual([]);
    expect(geometry.itemSnapOffsets).toEqual([]);
    expect(geometry.contentWidth).toBe(0);
    expect(geometry.maxScrollOffset).toBe(0);
  }
});

test("selection mapping: the item nearest the focal keyline is current", () => {
  const geometry = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 390,
    itemCount: 8,
  });
  const selectedAt = (offset: number) => carouselSelectedIndex(geometry, offset);
  expect(selectedAt(0)).toBe(0);
  expect(selectedAt(40)).toBe(0);
  expect(selectedAt(120)).toBe(1);
  expect(selectedAt(200)).toBe(2);
  expect(selectedAt(400)).toBe(3);
  expect(selectedAt(500)).toBe(4);
  // At the maximum scroll the last item's center cannot reach the focal
  // keyline (the content ends), so item 6 is the last selectable one.
  expect(selectedAt(684)).toBe(6);
});

// ---------------------------------------------------------------------------
// Scroll-linked effects: the official parallax + the fading extension
// ---------------------------------------------------------------------------

test("parallax mask intensity follows the official aspect-ratio band", () => {
  near(carouselMaskIntensity(400, 200), 1 / 2); // ar 2 > 16:9
  near(carouselMaskIntensity(300, 200), 0.440476); // ar 1.5
  near(carouselMaskIntensity(150, 200), 0.285714); // ar 0.75
  near(carouselMaskIntensity(100, 200), 1 / 4); // ar 0.5 < 9:16
  // Exactly 16:9 falls through to 1/4 in the AndroidX source (ported as-is).
  near(carouselMaskIntensity(160, 90), 1 / 4);
});

test("parallax: at rest is 0; entering/leaving translates by the masked distance", () => {
  const base = { itemStart: 100, itemWidth: 280, itemHeight: 180, viewportWidth: 390 };
  const atRest = carouselParallax({ ...base, scrollOffset: 0 });
  near(atRest.parallax, 0);
  near(atRest.maskProgress, 0);
  near(atRest.maskEnd, 280);

  // The item straddles the leading edge: 100 of its 280 points are hidden.
  const leaving = carouselParallax({ ...base, scrollOffset: 200 });
  near(leaving.maskProgress, 100 / 280);
  near(leaving.parallax, (100 / 280) * 280 * 0.452381);
  near(leaving.maskStart, 280 * (1 - 0.452381) * (100 / 280));

  // An item on the trailing side translates the other way, clamped at the
  // full masked distance once it is off-screen.
  const entering = carouselParallax({
    ...base,
    itemStart: 250,
    scrollOffset: 0,
  });
  near(entering.maskProgress, 0.5);
  near(entering.parallax, -0.5 * 280 * 0.452381);
  near(entering.maskEnd, 280 - 0.5 * 280 * (1 - 0.452381));
  const offscreen = carouselParallax({ ...base, itemStart: 390, scrollOffset: 0 });
  near(offscreen.parallax, -280 * 0.452381);
  near(offscreen.maskProgress, 1);
});

test("fading alpha: 1 while visible, falling to 0 as the item leaves", () => {
  const base = { itemStart: 100, itemWidth: 280, viewportWidth: 390 };
  expect(carouselFadeAlpha({ ...base, scrollOffset: 0 })).toBe(1);
  expect(carouselFadeAlpha({ ...base, scrollOffset: 40 })).toBe(1);
  expect(carouselFadeAlpha({ ...base, scrollOffset: 170 })).toBe(1);
  // 130 of the 280 points still show: 130 / (280 / 2).
  near(carouselFadeAlpha({ ...base, scrollOffset: 250 }), 130 / 140);
  // Fully past the leading edge.
  expect(carouselFadeAlpha({ ...base, scrollOffset: 380 })).toBe(0);
  // 90 points show around the trailing edge, then none.
  near(carouselFadeAlpha({ ...base, itemStart: 300, scrollOffset: 0 }), 90 / 140);
  expect(carouselFadeAlpha({ ...base, itemStart: 500, scrollOffset: 0 })).toBe(0);
  // 70 points visible: alpha 0.5.
  near(carouselFadeAlpha({ ...base, itemStart: 320, scrollOffset: 0 }), 0.5);
});

// ---------------------------------------------------------------------------
// Token data
// ---------------------------------------------------------------------------

test("token data: the official measurements are transcribed with their sources", () => {
  const geometry = data.geometry as {
    itemSpacing: { dp: number };
    fullScreenItemSpacing: { dp: number };
    leadingPadding: { dp: number };
    trailingPaddingContained: { dp: number };
    trailingPaddingUncontained: { dp: number };
    verticalPadding: { dp: number };
    minSmallItemWidth: { dp: number };
    maxSmallItemWidth: { dp: number };
    anchorSize: { dp: number };
    mediumLargeItemDiffThreshold: { value: number };
    multiAspect: { minAspect: number; maxAspect: number };
    showAllPadding: { dp: number };
  };
  expect(geometry.itemSpacing.dp).toBe(8);
  expect(geometry.fullScreenItemSpacing.dp).toBe(16);
  expect(geometry.leadingPadding.dp).toBe(16);
  expect(geometry.trailingPaddingContained.dp).toBe(16);
  expect(geometry.trailingPaddingUncontained.dp).toBe(0);
  expect(geometry.verticalPadding.dp).toBe(8);
  expect(geometry.minSmallItemWidth.dp).toBe(40);
  expect(geometry.maxSmallItemWidth.dp).toBe(56);
  expect(geometry.anchorSize.dp).toBe(10);
  expect(geometry.mediumLargeItemDiffThreshold.value).toBe(0.85);
  near(geometry.multiAspect.minAspect, 9 / 16);
  near(geometry.multiAspect.maxAspect, 16 / 9);
  expect(geometry.showAllPadding.dp).toBe(4);
  expect(CAROUSEL_DEFAULTS.itemSpacing).toBe(8);
  expect(CAROUSEL_DEFAULTS.verticalPadding).toBe(8);
  near(CAROUSEL_DEFAULTS.minAspectRatio, 9 / 16);
});

test("token definitions: the hub's 25 modelled rows are component tokens (paths are the override keys) and the JSON lost its token columns", () => {
  // The definition is pure data — walkable without a mounted app. Role
  // leaves resolve only inside a mounted app (the fixture probes below); the
  // shape/elevation/opacity references and literals are pinned directly.
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        leafKinds[path] = kind(value);
      }
    }
  };
  walk(CAROUSEL_TOKENS as Record<string, unknown>, ["comp", CAROUSEL_TOKEN_NAME]);

  // The hub's `md.comp.carousel-item` rows, camelCased exactly (25 leaves:
  // its 27 rows minus the two recorded notExposed rows — shadow-color and the
  // deprecated surface-tint layer).
  const expected = [
    "comp.carouselItem.container.color",
    "comp.carouselItem.container.elevation",
    "comp.carouselItem.container.shape",
    "comp.carouselItem.withOutline.outline.color",
    "comp.carouselItem.withOutline.outline.width",
    "comp.carouselItem.withOutline.hover.outline.color",
    "comp.carouselItem.withOutline.focus.outline.color",
    "comp.carouselItem.withOutline.pressed.outline.color",
    "comp.carouselItem.withOutline.disabled.outline.color",
    "comp.carouselItem.withOutline.disabled.outline.opacity",
    "comp.carouselItem.hover.container.elevation",
    "comp.carouselItem.hover.stateLayer.color",
    "comp.carouselItem.hover.stateLayer.opacity",
    "comp.carouselItem.focus.indicator.color",
    "comp.carouselItem.focus.indicator.thickness",
    "comp.carouselItem.focus.indicator.outline.offset",
    "comp.carouselItem.focus.container.elevation",
    "comp.carouselItem.focus.stateLayer.color",
    "comp.carouselItem.focus.stateLayer.opacity",
    "comp.carouselItem.pressed.container.elevation",
    "comp.carouselItem.pressed.stateLayer.color",
    "comp.carouselItem.pressed.stateLayer.opacity",
    "comp.carouselItem.disabled.container.elevation",
    "comp.carouselItem.disabled.container.opacity",
    "comp.carouselItem.disabled.container.color",
  ];
  expect(paths.slice().sort()).toEqual(expected.slice().sort());
  expect(paths).toHaveLength(25);
  // No legacy row segment survives (the old flat container/content/withOutline
  // width and disabled.containerOpacity paths are gone).
  expect(paths).not.toContain("comp.carouselItem.container");
  expect(paths).not.toContain("comp.carouselItem.content");
  expect(paths).not.toContain("comp.carouselItem.withOutline.width");
  expect(paths).not.toContain("comp.carouselItem.disabled.containerOpacity");

  // Color groups are role REFERENCES; the sys dimensions are references too,
  // so a theme override flows.
  expect(leafKinds["comp.carouselItem.container.color"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.container.elevation"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.hover.stateLayer.color"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.hover.stateLayer.opacity"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.focus.indicator.color"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.focus.indicator.thickness"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.focus.indicator.outline.offset"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.focus.container.elevation"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.pressed.stateLayer.opacity"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.disabled.container.color"]).toBe("reference");
  expect(leafKinds["comp.carouselItem.disabled.container.elevation"]).toBe("reference");
  // The hub's literal LENGTH / SHAPE / OPACITY values.
  expect(leafKinds["comp.carouselItem.container.shape"]).toBe("literal");
  expect(leafKinds["comp.carouselItem.withOutline.outline.width"]).toBe("literal");
  expect(leafKinds["comp.carouselItem.withOutline.disabled.outline.opacity"]).toBe("literal");
  expect(leafKinds["comp.carouselItem.disabled.container.opacity"]).toBe("literal");
  const def = CAROUSEL_TOKENS as unknown as {
    container: { shape: string };
    withOutline: { outline: { width: number } };
    disabled: { container: { opacity: number } };
    withOutlineDisabledOpacity: number;
  };
  expect(def.container.shape).toBe("extraLarge");
  expect(def.withOutline.outline.width).toBe(1);
  expect(def.disabled.container.opacity).toBe(0.38);
  expect(
    (CAROUSEL_TOKENS as unknown as {
      withOutline: { disabled: { outline: { opacity: number } } };
    }).withOutline.disabled.outline.opacity,
  ).toBe(0.12);

  // The JSON keeps measurements/behavior and lost every token column: no
  // color block, no elevation block, no numeric corner duplicate.
  const raw = data as unknown as Record<string, unknown>;
  expect(raw.color).toBe(undefined);
  expect(raw.elevation).toBe(undefined);
  expect((raw.geometry as Record<string, unknown>).itemCorner).toBe(undefined);
  expect(raw.stateLayerOpacity).toBe(undefined);
  expect(raw.stateAndElevation).toContain("./tokens.ts");
  const notExposed = raw.notExposed as Record<string, string>;
  expect(notExposed.shadowColor).toContain("md.sys.color.shadow");
  expect(notExposed.surfaceTintLayer).toContain("DEPRECATED");
});

// ---------------------------------------------------------------------------
// The real component, driven through the fixture
// ---------------------------------------------------------------------------

test("multi-browse: the rendered frames are the resolved official widths; a press selects the item and it becomes large", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  // Real onLayout frames match the resolver exactly (199 / 103 / 40 …).
  expect(frame(app, "mb", 0)).toBe("199x180");
  expect(frame(app, "mb", 1)).toBe("103x180");
  expect(frame(app, "mb", 2)).toBe("40x180");
  expect(frame(app, "mb", 3)).toBe("199x180");
  expect(caption(app, "mb")).toContain("index 0");
  expect(caption(app, "mb")).toContain("pressed none");
  // Pressing an item selects it (and reports the press to the caller).
  await app.press("id:mb-item-2");
  await app.waitUntil(() => caption(app, "mb").includes("index 2 pressed 2"));
  // The focal sequence rotates to the pressed item: item 2 is now large.
  await app.waitUntil(() => frame(app, "mb", 2) === "199x180");
  expect(frame(app, "mb", 0)).toBe("103x180");
  expect(frame(app, "mb", 1)).toBe("40x180");
  expect(frame(app, "mb", 3)).toBe("103x180");
});

test("multi-browse: scrolling moves the selection to another item", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  await app.scroll("id:mb-scroll", 240);
  await app.waitUntil(() => !caption(app, "mb").includes("index 0"));
  const afterForward = caption(app, "mb");
  const forwardIndex = Number(afterForward.slice("mb index ".length).split(" ")[0]);
  expect(forwardIndex).toBeGreaterThan(0);
  // The press caption did not fire from scrolling.
  expect(afterForward).toContain("pressed none");
  await app.scroll("id:mb-scroll", -240);
  await app.waitUntil(() => {
    const current = caption(app, "mb");
    const index = Number(current.slice("mb index ".length).split(" ")[0]);
    return index < forwardIndex;
  });
});

test("multi-browse: the accessibility label names the item and its position", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  // The label "Item 3, 3 of 8" is a press target: the item frame carries it.
  await app.press("label:Item 3, 3 of 8");
  await app.waitUntil(() => caption(app, "mb").includes("index 2 pressed 2"));
});

test("uncontained: every item keeps its single official width; scrolling changes the selection", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:unc-scroll");
  for (let index = 0; index < 6; index++) {
    expect(frame(app, "unc", index)).toBe("280x180");
  }
  await app.scroll("id:unc-scroll", 220);
  await app.waitUntil(() => !caption(app, "unc").includes("index 0"));
  const text = caption(app, "unc");
  expect(Number(text.slice("unc index ".length).split(" ")[0])).toBeGreaterThan(0);
});

test("hero: start-aligned large + small preview; the centered variant starts on its large item", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:hero-start-scroll");
  expect(frame(app, "hero-start", 0)).toBe("310x160");
  expect(frame(app, "hero-start", 1)).toBe("40x160");
  expect(frame(app, "hero-start", 2)).toBe("310x160");
  expect(frame(app, "hero-center", 0)).toBe("40x160");
  expect(frame(app, "hero-center", 1)).toBe("262x160");
  expect(frame(app, "hero-center", 2)).toBe("40x160");
  // Centered hero initially selects the item at the focal keyline (item 1).
  expect(caption(app, "hero-center")).toContain("index 1");
  // Pressing the leading small item selects it.
  await app.press("id:hero-center-item-0");
  await app.waitUntil(() => caption(app, "hero-center").includes("index 0 pressed 0"));
  await app.waitUntil(() => frame(app, "hero-center", 0) === "262x160");
});

test("multi-aspect: items render at their configured aspect widths (measured)", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:aspect-scroll");
  // 16:9 / 9:16 / 1:1 / 3:4 of a 180dp item height, clamped to the band.
  expect(frame(app, "aspect", 0)).toBe("320x180");
  expect(frame(app, "aspect", 1)).toBe("101x180");
  expect(frame(app, "aspect", 2)).toBe("180x180");
  expect(frame(app, "aspect", 3)).toBe("135x180");
  expect(frame(app, "aspect", 4)).toBe("320x180");
  await app.scroll("id:aspect-scroll", 200);
  await app.waitUntil(() => !caption(app, "aspect").includes("index 0"));
});

test("fading: the extension reuses the multi-browse geometry and stays interactive", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:fade-scroll");
  expect(frame(app, "fade", 0)).toBe("199x160");
  expect(frame(app, "fade", 1)).toBe("103x160");
  expect(frame(app, "fade", 2)).toBe("40x160");
  // No Show all affordance without the prop.
  expect(app.shows("id:fade-show-all")).toBe(false);
  await app.press("id:fade-item-1");
  await app.waitUntil(() => caption(app, "fade").includes("index 1 pressed 1"));
});

test('Show all: the 4dp-padded button opens a dedicated page of all items, and Back returns', async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  expect(app.shows("id:mb-show-all")).toBe(true);
  await app.press("id:mb-show-all");
  await app.waitFor("id:mb:show-all-page");
  expect(app.texts()).toContain("All 8 items");
  // The dedicated page lists every item (and scrolls vertically).
  for (let index = 0; index < 8; index++) {
    expect(app.shows(`id:mb:all:item-${index}`)).toBe(true);
  }
  expect(app.shows("id:mb-scroll")).toBe(false);
  await app.scroll("id:mb:show-all-scroll", 160);
  await app.press("id:mb:back");
  await app.waitFor("id:mb-scroll");
  expect(app.shows("id:mb:show-all-page")).toBe(false);
});

test("reactivity: the viewport width re-resolves the keyline widths after mount", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  expect(frame(app, "mb", 0)).toBe("199x180");
  await app.setViewport(320, 844);
  await app.waitUntil(() => frame(app, "mb", 0) === "150x180");
  expect(frame(app, "mb", 1)).toBe("82x180");
  expect(frame(app, "mb", 2)).toBe("40x180");
  // The selection survives a resize.
  expect(caption(app, "mb")).toContain("index 0");
});

test("reactivity: changing the layout and alignment props re-resolves the arrangement", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:dyn-scroll");
  expect(app.texts()).toContain("layout multi-browse align start");
  expect(frame(app, "dyn", 0)).toBe("199x160");
  await app.press("id:dyn:layout");
  await app.waitUntil(() => app.texts().includes("layout hero align start"));
  await app.waitUntil(() => frame(app, "dyn", 0) === "310x160");
  expect(frame(app, "dyn", 1)).toBe("40x160");
  await app.press("id:dyn:align");
  await app.waitUntil(() => app.texts().includes("layout hero align center"));
  // Centered hero re-anchors on its focal (large, third-in-sequence) item:
  // item 1 is large and centered, its neighbours are the 40dp smalls.
  await app.waitUntil(() => frame(app, "dyn", 1) === "262x160");
  expect(frame(app, "dyn", 0)).toBe("40x160");
  expect(caption(app, "dyn")).toContain("index 1");
  await app.press("id:dyn:layout");
  await app.waitUntil(() => app.texts().includes("layout uncontained align center"));
  await app.waitUntil(() => frame(app, "dyn", 0) === "280x160");
  expect(frame(app, "dyn", 1)).toBe("280x160");
});

test("reduced motion: the rendered items are all the focal size (fixture, reducedMotion: true)", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx", { reducedMotion: true });
  await app.waitFor("id:mb-scroll");
  // Multi-browse flattens to the 199dp focal size; the centered hero to its
  // 262dp focal size (the small preview items become the same size too).
  await app.waitUntil(() => frame(app, "mb", 1) === "199x180");
  expect(frame(app, "mb", 0)).toBe("199x180");
  expect(frame(app, "mb", 2)).toBe("199x180");
  await app.waitUntil(() => frame(app, "hero-center", 0) === "262x160");
  expect(frame(app, "hero-center", 1)).toBe("262x160");
  expect(frame(app, "hero-center", 2)).toBe("262x160");
  // The interaction still works.
  await app.press("id:mb-item-1");
  await app.waitUntil(() => caption(app, "mb").includes("index 1 pressed 1"));
});

test("state elevation rows cancel the hover lift (level0 emits none, not undefined)", async () => {
  // The Card styles.ts rule: a state row OWNS its elevation channel, so a
  // null boxShadow (level0) must be emitted as "none" — `undefined` would be
  // a no-op and let a hovered item keep its level1 lift while focused or
  // pressed. The pure wiring first:
  expect(carouselStateShadow({ dp: 0, boxShadow: null })).toBe("none");
  const lifted = carouselStateShadow({ dp: 1, boxShadow: "0 1px 2px rgba(0,0,0,0.30)" });
  expect(lifted).toBe("0 1px 2px rgba(0,0,0,0.30)");
  // …then the fixture's resolved rows: hover is the lifting level1 row,
  // focus and pressed are level0 and MUST read "none".
  const app = await open("../../../playground/fixtures/carousel.tsx");
  const shadows = app
    .texts()
    .find((entry) => entry.split("|").length === 3 && entry.endsWith("|none|none"));
  expect(shadows === undefined).toBe(false);
  const [hover, focus, pressed] = (shadows ?? "").split("|");
  expect(hover).not.toBe("none");
  expect(hover.length > 0).toBe(true);
  expect(focus).toBe("none");
  expect(pressed).toBe("none");
});

test("theme: the item surface, content, state layers and ripple resolve through the roles (light and dark)", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  expect(probe(app, "probe-item")).toBe(LIGHT.surface);
  expect(probe(app, "probe-content")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-focus-content")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-hover")).toBe(
    `${blend(LIGHT.surface.slice(0, 7), LIGHT.onSurface.slice(0, 7), 0.08)}ff`,
  );
  expect(probe(app, "probe-focus")).toBe(
    `${blend(LIGHT.surface.slice(0, 7), LIGHT.onSurface.slice(0, 7), 0.1)}ff`,
  );
  expect(probe(app, "probe-ripple")).toBe(withAlpha(LIGHT.onSurface.slice(0, 7), 0.1));
  expect(probe(app, "probe-outline")).toBe(LIGHT.outline);

  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "probe-item") === DARK.surface);
  expect(probe(app, "probe-content")).toBe(DARK.onSurface);
  expect(probe(app, "probe-focus-content")).toBe(DARK.onSurface);
  expect(probe(app, "probe-ripple")).toBe(withAlpha(DARK.onSurface.slice(0, 7), 0.1));
  expect(probe(app, "probe-outline")).toBe(DARK.outline);
});

test("with-outline variant + per-item disabled: the rows resolve, the variant is opt-in and a disabled item ignores a press", async () => {
  const app = await open("../../../playground/fixtures/carousel.tsx");
  await app.waitFor("id:mb-scroll");
  // The variant's resolved rows (light): outline on rest/hover/pressed,
  // on-surface on focus, outline @0.12 disabled; the disabled fill is the
  // disabled container color @0.38.
  expect(probe(app, "probe-outline")).toBe(LIGHT.outline);
  expect(probe(app, "probe-outline-hover")).toBe(LIGHT.outline);
  expect(probe(app, "probe-outline-focus")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-outline-pressed")).toBe(LIGHT.outline);
  expect(probe(app, "probe-outline-disabled")).toBe(withAlpha(LIGHT.outline, 0.12));
  expect(probe(app, "probe-disabled-container")).toBe(withAlpha(LIGHT.surface, 0.38));
  // The default blocks keep the plain item set (nothing is disabled): their
  // presses still select. The outlined block's item 3 (index 2) is disabled
  // and ignores the press; its neighbour still selects and reports.
  await app.waitFor("id:states-scroll");
  expect(app.enabled("id:states-item-2")).toBe(false);
  await expect(() => app.press("id:states-item-2")).rejects.toThrow("is disabled");
  expect(caption(app, "states")).toContain("index 0 pressed none");
  expect(app.enabled("id:states-item-3")).toBe(true);
  await app.press("id:states-item-3");
  await app.waitUntil(() => caption(app, "states").includes("index 3 pressed 3"));
  // The theme flips the variant's focus row with the scheme.
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "probe-outline-focus") === DARK.onSurface);
  expect(probe(app, "probe-outline")).toBe(DARK.outline);
});

test("empty carousel: no items resolves to no geometry (nothing to scroll)", () => {
  const geometry: CarouselGeometry = resolveCarouselGeometry({
    layout: "multi-browse",
    containerWidth: 390,
    itemCount: 0,
  });
  expect(geometry.itemWidths).toEqual([]);
  expect(geometry.contentWidth).toBe(0);
  expect(geometry.maxScrollOffset).toBe(0);
});
