/**
 * MD3 Carousel for nsh — the public API plus a faithful port of the
 * AndroidX Material3 keyline geometry (L1 ./tokens/carousel.json + sys.json
 * → L2 ./theme.ts → this renderer; ./button.tsx is the reference
 * implementation this follows).
 *
 * ── Sources ───────────────────────────────────────────────────────────
 * Requirements: the hub's components/carousel/{overview,specs,guidelines,
 * accessibility}.md snapshot (2026-05-18) — the six layouts, the measurement
 * tables (16dp leading/trailing, 8dp between items, 28dp item corner, small
 * items 40–56dp, dynamic large/medium widths, uncontained bleeds to the
 * container edges, multi-aspect only leading padding, snap vs default
 * scrolling, and the Show all requirement on vertically-scrolling pages).
 * Implementation: androidx-material3 carousel/ at the pinned commit
 * fee45fa42fcd938da8c54fc9252e6a5af6709746 — `Keylines.kt`
 * (multiBrowseKeylineList, uncontainedKeylineList, heroKeylineList,
 * createLeftAligned/CenterAlignedKeylineList, calculateMediumChildSize),
 * `KeylineList.kt` (the pivot math that turns keyline sizes into offsets /
 * unadjusted offsets / cutoffs), `Arrangement.kt` (the
 * findLowestCostArrangement heuristic) and `CarouselParallaxScrollEffect.kt`
 * (getMaskIntensity + calculateItemInfo). Every numeric constant lives in
 * ./tokens/carousel.json with its row cited; the port lives below.
 *
 * ── What is geometry-real and what is approximated ────────────────────
 * REAL: the keyline providers and the arrangement search are ported
 * line-for-line (pure exports, pinned by ./carousel.test.tsx with
 * hand-computed arrangements); the resolved per-item widths, starts, snap
 * offsets and the content width are the official measurements for the
 * measured container width (the component measures itself through
 * `onLayout`, so rotation / adaptive surfaces re-resolve); items are real
 * pressable Views at corner 28 on the surface container, with the native
 * ripple / state layers; the horizontal scroll is a real native Scroll with
 * `snapToOffsets` on the keyline-derived offsets (the official snap
 * layouts), `disableIntervalMomentum` for hero (one item per fling,
 * CarouselDefaults.singleAdvanceFlingBehavior); the Scroll's offset is bound
 * to an AnimatedValue that feeds the official multi-aspect parallax
 * (`ctx.parallax`, a native translateX) and the fade-out alpha of the
 * library's `fading` extension.
 *
 * APPROXIMATED / NOT VERIFIABLE HEADLESSLY (recorded, not hidden):
 * 1. SIZE MORPHING. AndroidX lays every Pager page out at the focal size and
 *    masks/clips it to an interpolated keyline every frame, so an item grows
 *    and shrinks as it travels. nsh's native Scroll offers no per-item mask
 *    rect and no per-frame width binding (only opacity/color/transform are
 *    animatable — `.nsh/types/nsh/types.d.ts`, animation.md "What can be
 *    bound"), so this component keeps the official keyline WIDTHS and
 *    reassigns them around the selected item when a scroll settles: at every
 *    rest position the arrangement is an official one (focal item large, the
 *    provider's trailing sequence beside it), but the growth happens on the
 *    snap instead of continuously. The pure `resolveCarouselGeometry`
 *    exposes the exact widths so tests pin the geometry independently of the
 *    animation.
 * 2. PARALLAX PIXELS. The value and its binding are official and native, but
 *    a headless test reads text only — the rendered translation is visual
 *    evidence (`docs/tokens.md` evidence boundary); the pure
 *    `carouselParallax` math is pinned instead.
 * 3. SNAP. `snapToOffsets` is passed natively on the real platforms; the
 *    headless engine's scroll view does not apply it (probed: a drag that
 *    ends between offsets stays there), so tests assert the offsets and the
 *    selection derived from the settled offset, not the engine's glide.
 * 4. `fading` is NOT a hub layout (the hub has six layouts and none fades) —
 *    it is a labelled library extension: the official multi-browse keylines
 *    plus a scroll-linked opacity as items leave the viewport.
 * 5. REDUCED MOTION is implemented (accessibility.md): `reduceMotion()` flattens
 *    every keyline-sized item to the focal size, so nothing expands while
 *    scrolling, and removes the parallax/fading bindings. Pinned by the pure
 *    resolver and the reduced-motion fixture test.
 *
 * ── Reactivity ────────────────────────────────────────────────────────
 * Component bodies run once. The measured width, the selected index and the
 * scroll offset are signals/animated values created here; every component-token
 * read lives in a JSX expression or in `carouselColors(tokens)`, which the JSX
 * calls with the tree bound in the body.
 */

import type { AnimatedNode, Bounds, JSX, YNode } from "nsh";
import {
  Scroll,
  View,
  computed,
  createAnimatedValue,
  effect,
  platform,
  reduceMotion,
  signal,
} from "nsh";

import { Button } from "../button";
import { CAROUSEL_TOKENS, type CarouselTokenTree } from "./tokens";
import { useComponentTokens } from "../../foundation/component-tokens";
import { createRipple } from "../../foundation/ripple";
import data from "../../tokens/carousel.json";
import {
  STATE_LAYER_OPACITY,
  blend,
  cornerRadius,
  type CornerToken,
  withAlpha,
} from "../../foundation/theme";

export * from "./tokens";

// ---------------------------------------------------------------------------
// Token data (typed view over ./tokens/carousel.json — the schema is ours
// and reviewed by tests; JSON values arrive widened to string).
// ---------------------------------------------------------------------------

interface CarouselTokenGeometry {
  itemCorner: { shape: string; dp: number };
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
  preferredLargeRatio: { value: number };
  uncontainedItemRatio: { value: number };
  defaultItemHeight: { dp: number };
  multiAspect: { minAspect: number; maxAspect: number };
  showAllPadding: { dp: number };
}
interface CarouselTokenData {
  geometry: CarouselTokenGeometry;
}

const DATA = data as unknown as CarouselTokenData;
const GEO = DATA.geometry;

/** The provider defaults (also the defaults of the exported pure helpers). */
export const CAROUSEL_DEFAULTS = {
  /** specs.md measurement tables: 8dp between items. */
  itemSpacing: GEO.itemSpacing.dp,
  /** specs.md Full-screen table: 16dp between items. */
  fullScreenItemSpacing: GEO.fullScreenItemSpacing.dp,
  /** specs.md: leading/trailing padding of the contained layouts. */
  leadingPadding: GEO.leadingPadding.dp,
  trailingPadding: GEO.trailingPaddingContained.dp,
  /** specs.md: top/bottom padding of the container. */
  verticalPadding: GEO.verticalPadding.dp,
  /** specs.md + CarouselDefaults: small item clamp. */
  minSmallItemWidth: GEO.minSmallItemWidth.dp,
  maxSmallItemWidth: GEO.maxSmallItemWidth.dp,
  /** CarouselDefaults.AnchorSize. */
  anchorSize: GEO.anchorSize.dp,
  /** CarouselDefaults.MediumLargeItemDiffThreshold. */
  mediumLargeItemDiffThreshold: GEO.mediumLargeItemDiffThreshold.value,
  /** Library default for the caller-supplied large size (recorded delta). */
  preferredLargeRatio: GEO.preferredLargeRatio.value,
  /** Library default for the caller-supplied uncontained item width. */
  uncontainedItemRatio: GEO.uncontainedItemRatio.value,
  /** Library default for the item height (the hub fixes none). */
  itemHeight: GEO.defaultItemHeight.dp,
  /** guidelines.md: 9:16 … 16:9. */
  minAspectRatio: GEO.multiAspect.minAspect,
  maxAspectRatio: GEO.multiAspect.maxAspect,
  /** accessibility.md: the Show all button's 4dp padding. */
  showAllPadding: GEO.showAllPadding.dp,
} as const;

// ---------------------------------------------------------------------------
// Keyline types + pure geometry (the AndroidX port)
// ---------------------------------------------------------------------------

/** One keyline: a fixed position along the scroll axis and the state an item
 * has when its center sits there (KeylineList.kt's `Keyline`). */
export interface CarouselKeyline {
  /** The item's size in the main axis at this keyline. */
  size: number;
  /** Where the item's center is when it is at this keyline. */
  offset: number;
  /** The keyline's position in the end-to-end layout model. */
  unadjustedOffset: number;
  /** The item here is focal / fully unmasked. */
  isFocal: boolean;
  /** The keyline cannot be shifted (the off-screen fillers). */
  isAnchor: boolean;
  /** The keyline all offsets were calculated from. */
  isPivot: boolean;
  /** How much the item bleeds past the container (0 when fully in or out). */
  cutoff: number;
}

/** A resolved large/medium/small arrangement (Arrangement.kt). */
export interface CarouselArrangement {
  priority: number;
  smallSize: number;
  smallCount: number;
  mediumSize: number;
  mediumCount: number;
  largeSize: number;
  largeCount: number;
}

export interface CarouselArrangementSearch {
  availableSpace: number;
  itemSpacing: number;
  targetSmallSize: number;
  minSmallSize: number;
  maxSmallSize: number;
  smallCounts: readonly number[];
  targetMediumSize: number;
  mediumCounts: readonly number[];
  targetLargeSize: number;
  largeCounts: readonly number[];
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/** Kotlin's `%` for positive moduli (always non-negative). */
const modulo = (value: number, modulus: number): number =>
  ((value % modulus) + modulus) % modulus;

const lerp = (from: number, to: number, fraction: number): number =>
  from + (to - from) * fraction;

/**
 * Arrangement.kt `fit`: sizes the arrangement into the available space,
 * growing/shrinking small items within their clamp first, then solving the
 * large size with media fixed at `(large + small) / 2`, then trading the
 * ±10% medium flex against the large items.
 */
function fitArrangement(
  priority: number,
  search: CarouselArrangementSearch,
  smallCount: number,
  mediumCount: number,
  largeCount: number,
): CarouselArrangement {
  const totalItemCount = largeCount + mediumCount + smallCount;
  const availableSpaceWithoutSpacing =
    search.availableSpace - Math.max(0, totalItemCount - 1) * search.itemSpacing;
  let arrangedSmallSize = clamp(search.targetSmallSize, search.minSmallSize, search.maxSmallSize);
  let arrangedMediumSize = search.targetMediumSize;
  let arrangedLargeSize = search.targetLargeSize;

  const totalSpaceTaken =
    arrangedLargeSize * largeCount +
    arrangedMediumSize * mediumCount +
    arrangedSmallSize * smallCount;
  const delta = availableSpaceWithoutSpacing - totalSpaceTaken;

  if (smallCount > 0 && delta > 0) {
    arrangedSmallSize += Math.min(
      delta / smallCount,
      search.maxSmallSize - arrangedSmallSize,
    );
  } else if (smallCount > 0 && delta < 0) {
    arrangedSmallSize += Math.max(
      delta / smallCount,
      search.minSmallSize - arrangedSmallSize,
    );
  }
  if (smallCount === 0) arrangedSmallSize = 0;

  // Solve availableSpace = large*largeCount + ((large+small)/2)*mediumCount
  // + small*smallCount for large.
  arrangedLargeSize =
    (availableSpaceWithoutSpacing -
      (smallCount + mediumCount / 2) * arrangedSmallSize) /
    (largeCount + mediumCount / 2);
  arrangedMediumSize = (arrangedLargeSize + arrangedSmallSize) / 2;

  // Counter a large-size adjustment with the medium item's ±10% flex.
  if (mediumCount > 0 && arrangedLargeSize !== search.targetLargeSize) {
    const targetAdjustment = (search.targetLargeSize - arrangedLargeSize) * largeCount;
    const availableMediumFlex = arrangedMediumSize * 0.1 * mediumCount;
    const distribute = Math.min(Math.abs(targetAdjustment), availableMediumFlex);
    if (targetAdjustment > 0) {
      arrangedMediumSize -= distribute / mediumCount;
      arrangedLargeSize += distribute / largeCount;
    } else {
      arrangedMediumSize += distribute / mediumCount;
      arrangedLargeSize -= distribute / largeCount;
    }
  }

  return {
    priority,
    smallSize: arrangedSmallSize,
    smallCount,
    mediumSize: arrangedMediumSize,
    mediumCount,
    largeSize: arrangedLargeSize,
    largeCount,
  };
}

function arrangementCost(
  arrangement: CarouselArrangement,
  targetLargeSize: number,
): number {
  const valid =
    arrangement.largeCount > 0 &&
    arrangement.smallCount > 0 &&
    arrangement.mediumCount > 0
      ? arrangement.largeSize > arrangement.mediumSize &&
        arrangement.mediumSize > arrangement.smallSize
      : arrangement.largeCount > 0 && arrangement.smallCount > 0
        ? arrangement.largeSize > arrangement.smallSize
        : true;
  if (!valid) return Number.MAX_VALUE;
  return Math.abs(targetLargeSize - arrangement.largeSize) * arrangement.priority;
}

/**
 * Arrangement.kt `findLowestCostArrangement`: every permutation of the given
 * counts, fitted, keeping the lowest cost (closest to the target large size,
 * earlier priorities winning ties). Stops at the first zero-cost fit.
 */
export function findLowestCostArrangement(
  search: CarouselArrangementSearch,
): CarouselArrangement | null {
  let lowest: CarouselArrangement | null = null;
  let priority = 1;
  for (const largeCount of search.largeCounts) {
    for (const mediumCount of search.mediumCounts) {
      for (const smallCount of search.smallCounts) {
        const arrangement = fitArrangement(priority, search, smallCount, mediumCount, largeCount);
        if (
          lowest === null ||
          arrangementCost(arrangement, search.targetLargeSize) <
            arrangementCost(lowest, search.targetLargeSize)
        ) {
          lowest = arrangement;
          if (arrangementCost(arrangement, search.targetLargeSize) === 0) return lowest;
        }
        priority++;
      }
    }
  }
  return lowest;
}

interface KeylineInput {
  size: number;
  isAnchor: boolean;
}

/** Returns whether an item straddles the leading edge of the container. */
function isCutoffLeft(size: number, offset: number): boolean {
  return offset - size / 2 < 0 && offset + size / 2 > 0;
}

/** Returns whether an item straddles the trailing edge of the container. */
function isCutoffRight(size: number, offset: number, mainAxisSize: number): boolean {
  return offset - size / 2 < mainAxisSize && offset + size / 2 > mainAxisSize;
}

/**
 * KeylineList.kt `keylineListOf(carouselMainAxisSize, itemSpacing,
 * carouselAlignment)`: turns sizes into offsets/unadjusted offsets/cutoffs
 * around a pivot keyline placed for the requested alignment.
 */
function keylineListOf(
  inputs: readonly KeylineInput[],
  carouselMainAxisSize: number,
  itemSpacing: number,
  alignment: "start" | "center" | "end",
): CarouselKeyline[] {
  let firstFocalIndex = -1;
  let focalItemSize = 0;
  inputs.forEach((input, index) => {
    if (!input.isAnchor && input.size > focalItemSize) {
      firstFocalIndex = index;
      focalItemSize = input.size;
    }
  });
  if (firstFocalIndex < 0 || focalItemSize <= 0) return [];

  let lastFocalIndex = firstFocalIndex;
  while (
    lastFocalIndex < inputs.length - 1 &&
    inputs[lastFocalIndex + 1].size === focalItemSize
  ) {
    lastFocalIndex++;
  }
  const focalItemCount = lastFocalIndex - firstFocalIndex;

  let pivotOffset: number;
  if (alignment === "center") {
    const itemSpacingSplit =
      itemSpacing === 0 || focalItemCount % 2 === 0 ? 0 : itemSpacing / 2;
    const itemSpaceCounts = Math.trunc(focalItemCount / 2) * itemSpacing;
    pivotOffset =
      carouselMainAxisSize / 2 -
      (focalItemSize / 2) * focalItemCount -
      itemSpacingSplit -
      itemSpaceCounts;
  } else if (alignment === "end") {
    pivotOffset = carouselMainAxisSize - focalItemSize / 2;
  } else {
    pivotOffset = focalItemSize / 2;
  }

  const isFocal = (index: number) => index >= firstFocalIndex && index <= lastFocalIndex;
  const pivot = inputs[firstFocalIndex];
  const keylines: CarouselKeyline[] = [];

  const pivotCutoff = isCutoffLeft(pivot.size, pivotOffset)
    ? pivotOffset - pivot.size / 2
    : isCutoffRight(pivot.size, pivotOffset, carouselMainAxisSize)
      ? pivotOffset + pivot.size / 2 - carouselMainAxisSize
      : 0;
  keylines.push({
    size: pivot.size,
    offset: pivotOffset,
    unadjustedOffset: pivotOffset,
    isFocal: true,
    isAnchor: pivot.isAnchor,
    isPivot: true,
    cutoff: pivotCutoff,
  });

  // Keylines before the pivot, prepended in their original order.
  let offset = pivotOffset - focalItemSize / 2 - itemSpacing;
  let unadjustedOffset = offset;
  for (let index = firstFocalIndex - 1; index >= 0; index--) {
    const input = inputs[index];
    const itemOffset = offset - input.size / 2;
    const itemUnadjustedOffset = unadjustedOffset - focalItemSize / 2;
    const cutoff = isCutoffLeft(input.size, itemOffset)
      ? Math.abs(itemOffset - input.size / 2)
      : 0;
    keylines.unshift({
      size: input.size,
      offset: itemOffset,
      unadjustedOffset: itemUnadjustedOffset,
      isFocal: isFocal(index),
      isAnchor: input.isAnchor,
      isPivot: false,
      cutoff,
    });
    offset -= input.size + itemSpacing;
    unadjustedOffset -= focalItemSize + itemSpacing;
  }

  // Keylines after the pivot, appended in their original order.
  offset = pivotOffset + focalItemSize / 2 + itemSpacing;
  unadjustedOffset = offset;
  for (let index = firstFocalIndex + 1; index < inputs.length; index++) {
    const input = inputs[index];
    const itemOffset = offset + input.size / 2;
    const itemUnadjustedOffset = unadjustedOffset + focalItemSize / 2;
    const cutoff = isCutoffRight(input.size, itemOffset, carouselMainAxisSize)
      ? itemOffset + input.size / 2 - carouselMainAxisSize
      : 0;
    keylines.push({
      size: input.size,
      offset: itemOffset,
      unadjustedOffset: itemUnadjustedOffset,
      isFocal: isFocal(index),
      isAnchor: input.isAnchor,
      isPivot: false,
      cutoff,
    });
    offset += input.size + itemSpacing;
    unadjustedOffset += focalItemSize + itemSpacing;
  }

  return keylines;
}

/** Keylines.kt `createLeftAlignedKeylineList`. */
export function createLeftAlignedKeylineList(options: {
  carouselMainAxisSize: number;
  itemSpacing: number;
  leftAnchorSize: number;
  rightAnchorSize: number;
  arrangement: CarouselArrangement;
}): CarouselKeyline[] {
  const inputs: KeylineInput[] = [{ size: options.leftAnchorSize, isAnchor: true }];
  for (let i = 0; i < options.arrangement.largeCount; i++) {
    inputs.push({ size: options.arrangement.largeSize, isAnchor: false });
  }
  for (let i = 0; i < options.arrangement.mediumCount; i++) {
    inputs.push({ size: options.arrangement.mediumSize, isAnchor: false });
  }
  for (let i = 0; i < options.arrangement.smallCount; i++) {
    inputs.push({ size: options.arrangement.smallSize, isAnchor: false });
  }
  inputs.push({ size: options.rightAnchorSize, isAnchor: true });
  return keylineListOf(inputs, options.carouselMainAxisSize, options.itemSpacing, "start");
}

/** Keylines.kt `createCenterAlignedKeylineList`. */
export function createCenterAlignedKeylineList(options: {
  carouselMainAxisSize: number;
  itemSpacing: number;
  leftAnchorSize: number;
  rightAnchorSize: number;
  arrangement: CarouselArrangement;
}): CarouselKeyline[] {
  const { arrangement } = options;
  const inputs: KeylineInput[] = [{ size: options.leftAnchorSize, isAnchor: true }];
  for (let i = 0; i < Math.trunc(arrangement.smallCount / 2); i++) {
    inputs.push({ size: arrangement.smallSize, isAnchor: false });
  }
  for (let i = 0; i < Math.trunc(arrangement.mediumCount / 2); i++) {
    inputs.push({ size: arrangement.mediumSize, isAnchor: false });
  }
  for (let i = 0; i < arrangement.largeCount; i++) {
    inputs.push({ size: arrangement.largeSize, isAnchor: false });
  }
  for (let i = 0; i < Math.trunc(arrangement.mediumCount / 2); i++) {
    inputs.push({ size: arrangement.mediumSize, isAnchor: false });
  }
  for (let i = 0; i < Math.trunc(arrangement.smallCount / 2); i++) {
    inputs.push({ size: arrangement.smallSize, isAnchor: false });
  }
  inputs.push({ size: options.rightAnchorSize, isAnchor: true });
  return keylineListOf(inputs, options.carouselMainAxisSize, options.itemSpacing, "center");
}

export interface MultiBrowseKeylineOptions {
  carouselMainAxisSize: number;
  preferredItemSize: number;
  itemSpacing: number;
  itemCount: number;
  minSmallItemSize?: number;
  maxSmallItemSize?: number;
}

/**
 * Keylines.kt `multiBrowseKeylineList`: finds the lowest-cost arrangement of
 * large/medium/small items that fits the container, trims it to the item
 * count, and builds the start-aligned keyline list.
 */
export function multiBrowseKeylineList(
  options: MultiBrowseKeylineOptions,
): CarouselKeyline[] {
  const size = options.carouselMainAxisSize;
  const preferred = options.preferredItemSize;
  if (size === 0 || preferred === 0) return [];
  const minSmall = options.minSmallItemSize ?? CAROUSEL_DEFAULTS.minSmallItemWidth;
  const maxSmall = options.maxSmallItemSize ?? CAROUSEL_DEFAULTS.maxSmallItemWidth;
  const itemSpacing = options.itemSpacing;
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize;

  let smallCounts: number[] = [1];
  const mediumCounts = [1, 0];

  const targetLargeSize = Math.min(preferred, size);
  // A small item aims at 1/3 the large size, clamped into 40–56dp.
  const targetSmallSize = clamp(targetLargeSize / 3, minSmall, maxSmall);
  const targetMediumSize = (targetLargeSize + targetSmallSize) / 2;

  if (size < minSmall * 2) smallCounts = [0];

  const minAvailableLargeSpace =
    size - targetMediumSize * Math.max(...mediumCounts) - maxSmall * Math.max(...smallCounts);
  const minLargeCount = Math.max(1, Math.floor(minAvailableLargeSpace / targetLargeSize));
  const maxLargeCount = Math.ceil(size / targetLargeSize);
  const largeCounts: number[] = [];
  for (let count = maxLargeCount; count >= minLargeCount; count--) largeCounts.push(count);
  if (largeCounts.length === 0) largeCounts.push(1);

  const search = (small: readonly number[], medium: readonly number[]) =>
    findLowestCostArrangement({
      availableSpace: size,
      itemSpacing,
      targetSmallSize,
      minSmallSize: minSmall,
      maxSmallSize: maxSmall,
      smallCounts: small,
      targetMediumSize,
      mediumCounts: medium,
      targetLargeSize,
      largeCounts,
    });

  let arrangement = search(smallCounts, mediumCounts);

  // More keylines than items: drop smalls first, then mediums (keeping at
  // least one medium), and re-find the arrangement.
  if (arrangement !== null && arrangementItemCount(arrangement) > options.itemCount) {
    let surplus = arrangementItemCount(arrangement) - options.itemCount;
    let smallCount = arrangement.smallCount;
    let mediumCount = arrangement.mediumCount;
    while (surplus > 0) {
      if (smallCount > 0) smallCount -= 1;
      else if (mediumCount > 1) mediumCount -= 1;
      surplus -= 1;
    }
    arrangement = search([smallCount], [mediumCount]);
  }

  if (arrangement === null) return [];
  return createLeftAlignedKeylineList({
    carouselMainAxisSize: size,
    itemSpacing,
    leftAnchorSize: anchorSize,
    rightAnchorSize: anchorSize,
    arrangement,
  });
}

function arrangementItemCount(arrangement: CarouselArrangement): number {
  return arrangement.largeCount + arrangement.mediumCount + arrangement.smallCount;
}

/** Keylines.kt `calculateMediumChildSize`. */
function calculateMediumChildSize(
  minimumMediumSize: number,
  largeItemSize: number,
  remainingSpace: number,
): number {
  let mediumItemSize = Math.max(remainingSpace * 1.5, minimumMediumSize);
  // A medium item too similar to the large one creates no motion between
  // them: cap it, keeping at most a 20% cut-off.
  const largeItemThreshold =
    largeItemSize * CAROUSEL_DEFAULTS.mediumLargeItemDiffThreshold;
  if (mediumItemSize > largeItemThreshold) {
    const sizeWithFifthCutOff = remainingSpace * 1.2;
    mediumItemSize = Math.min(
      Math.max(largeItemThreshold, sizeWithFifthCutOff),
      largeItemSize,
    );
  }
  return mediumItemSize;
}

export interface UncontainedKeylineOptions {
  carouselMainAxisSize: number;
  itemSize: number;
  itemSpacing: number;
}

/**
 * Keylines.kt `uncontainedKeylineList`: as many large items as fit, then the
 * cut-off medium item that keeps enough motion when items scroll off-screen.
 */
export function uncontainedKeylineList(
  options: UncontainedKeylineOptions,
): CarouselKeyline[] {
  const size = options.carouselMainAxisSize;
  if (size === 0 || options.itemSize === 0) return [];
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize;
  const largeItemSize = Math.min(options.itemSize + options.itemSpacing, size);
  const largeCount = Math.max(1, Math.floor(size / largeItemSize));
  const remainingSpace = size - largeCount * largeItemSize;
  const mediumCount = remainingSpace > 0 ? 1 : 0;
  const mediumItemSize = calculateMediumChildSize(anchorSize, largeItemSize, remainingSpace);
  const arrangement: CarouselArrangement = {
    priority: 0,
    smallSize: 0,
    smallCount: 0,
    mediumSize: mediumItemSize,
    mediumCount,
    largeSize: largeItemSize,
    largeCount,
  };
  const xSmallSize = Math.min(anchorSize, options.itemSize);
  const leftAnchorSize = Math.max(xSmallSize, mediumItemSize * 0.5);
  return createLeftAlignedKeylineList({
    carouselMainAxisSize: size,
    itemSpacing: options.itemSpacing,
    leftAnchorSize,
    rightAnchorSize: anchorSize,
    arrangement,
  });
}

export interface HeroKeylineOptions {
  carouselMainAxisSize: number;
  /** The large size to aim for; undefined targets the whole viewport. */
  preferredItemSize?: number;
  itemSpacing: number;
  itemCount: number;
  isCentered?: boolean;
  minSmallItemSize?: number;
  maxSmallItemSize?: number;
}

/**
 * Keylines.kt `heroKeylineList`: one large item plus (usually) one small
 * preview item; centered arrangements add the second small item and center
 * the focal range. Fewer than three items cannot center (the provider falls
 * back to the start-aligned arrangement).
 */
export function heroKeylineList(options: HeroKeylineOptions): CarouselKeyline[] {
  const size = options.carouselMainAxisSize;
  if (size === 0) return [];
  const minSmall = options.minSmallItemSize ?? CAROUSEL_DEFAULTS.minSmallItemWidth;
  const maxSmall = options.maxSmallItemSize ?? CAROUSEL_DEFAULTS.maxSmallItemWidth;
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize;
  const shouldCenter = options.isCentered === true && options.itemCount >= 3;

  let smallCounts =
    options.itemCount <= 1 ? [0] : shouldCenter ? [2] : [1];

  const targetLargeSize = Math.min(options.preferredItemSize ?? size, size);
  const targetSmallSize = clamp(targetLargeSize / 3, minSmall, maxSmall);

  // Enough room for the small items plus a large item 25% bigger than them.
  const fullscreenThreshold = minSmall * Math.max(...smallCounts) + minSmall * 1.25;
  if (size < fullscreenThreshold) smallCounts = [0];

  const minAvailableLargeSpace = size - minSmall * Math.max(...smallCounts);
  const minLargeCount = Math.max(
    1,
    Math.floor(minAvailableLargeSpace / targetLargeSize),
  );
  const maxLargeCount = Math.ceil(size / targetLargeSize);
  const largeCounts: number[] = [];
  for (let count = maxLargeCount; count >= minLargeCount; count--) largeCounts.push(count);
  if (largeCounts.length === 0) largeCounts.push(1);

  const arrangement = findLowestCostArrangement({
    availableSpace: size,
    itemSpacing: options.itemSpacing,
    targetSmallSize,
    minSmallSize: minSmall,
    maxSmallSize: maxSmall,
    smallCounts,
    targetMediumSize: 0,
    mediumCounts: [0],
    targetLargeSize,
    largeCounts,
  });
  if (arrangement === null) return [];

  if (shouldCenter && options.itemCount >= arrangementItemCount(arrangement)) {
    return createCenterAlignedKeylineList({
      carouselMainAxisSize: size,
      itemSpacing: options.itemSpacing,
      leftAnchorSize: anchorSize,
      rightAnchorSize: anchorSize,
      arrangement,
    });
  }
  return createLeftAlignedKeylineList({
    carouselMainAxisSize: size,
    itemSpacing: options.itemSpacing,
    leftAnchorSize: anchorSize,
    rightAnchorSize: anchorSize,
    arrangement,
  });
}

/**
 * The full-screen layout: one edge-to-edge focal item per viewport, no
 * content padding, 16dp between items (specs.md Full-screen table). The
 * pinned AndroidX snapshot exposes no full-screen keyline provider, so this
 * is the measurement table expressed through the same pivot math.
 */
export function fullScreenKeylineList(options: {
  carouselMainAxisSize: number;
  itemSpacing: number;
}): CarouselKeyline[] {
  const size = options.carouselMainAxisSize;
  if (size === 0) return [];
  const anchorSize = CAROUSEL_DEFAULTS.anchorSize;
  return keylineListOf(
    [
      { size: anchorSize, isAnchor: true },
      { size, isAnchor: false },
      { size: anchorSize, isAnchor: true },
    ],
    size,
    options.itemSpacing,
    "start",
  );
}

// ---------------------------------------------------------------------------
// Resolved layout for a measured container
// ---------------------------------------------------------------------------

export type CarouselLayout =
  | "multi-browse"
  | "uncontained"
  | "hero"
  | "multi-aspect"
  | "fading"
  | "full-screen";
export type CarouselAlignment = "start" | "center";

const SNAP_LAYOUTS: ReadonlySet<CarouselLayout> = new Set<CarouselLayout>([
  "multi-browse",
  "hero",
  "fading",
  "full-screen",
]);

export interface CarouselGeometryOptions {
  layout: CarouselLayout;
  alignment?: CarouselAlignment;
  /** The measured container width in points (0 before the first layout). */
  containerWidth: number;
  itemCount: number;
  /** The item/cross-axis height (needed for multi-aspect widths). */
  itemHeight?: number;
  /** The item currently at the focal keyline (drives the width rotation). */
  selectedIndex?: number;
  itemSpacing?: number;
  preferredItemWidth?: number;
  itemWidth?: number;
  minSmallItemWidth?: number;
  maxSmallItemWidth?: number;
  /** Per-item aspect ratios for the multi-aspect layout (16:9 max, 9:16 min). */
  aspectRatios?: readonly number[];
  /** The user asked for less motion (accessibility.md: the parallax is
   * removed and the items stop changing size — all become the focal size). */
  reducedMotion?: boolean;
}

export interface CarouselGeometry {
  layout: CarouselLayout;
  alignment: CarouselAlignment;
  containerWidth: number;
  /** `containerWidth` minus the leading/trailing content padding. */
  innerWidth: number;
  leadingPadding: number;
  trailingPadding: number;
  itemSpacing: number;
  itemWidths: number[];
  itemStarts: number[];
  itemCenters: number[];
  /** The snap offset (scroll x) that puts item i at the focal keyline. */
  itemSnapOffsets: number[];
  /** The unique, ascending offsets handed to the native Scroll. */
  snapOffsets: number[];
  /** The content-space x of the focal keyline (selection reference). */
  focalOffset: number;
  /** The index of the first focal item of the provider's arrangement. */
  focalIndex: number;
  /** The large/focal item size of the arrangement. */
  focalSize: number;
  /** The raw (unrotated) provider keylines, for inspection and tests. */
  keylines: CarouselKeyline[];
  contentWidth: number;
  maxScrollOffset: number;
  /** The layout uses snap scrolling (guidelines.md). */
  snapping: boolean;
}

const EMPTY_GEOMETRY = (
  layout: CarouselLayout,
  alignment: CarouselAlignment,
  containerWidth: number,
  innerWidth: number,
  leadingPadding: number,
  trailingPadding: number,
  itemSpacing: number,
): CarouselGeometry => ({
  layout,
  alignment,
  containerWidth,
  innerWidth,
  leadingPadding,
  trailingPadding,
  itemSpacing,
  itemWidths: [],
  itemStarts: [],
  itemCenters: [],
  itemSnapOffsets: [],
  snapOffsets: [],
  focalOffset: leadingPadding + innerWidth / 2,
  focalIndex: 0,
  focalSize: 0,
  keylines: [],
  contentWidth: 0,
  maxScrollOffset: 0,
  snapping: SNAP_LAYOUTS.has(layout),
});

/**
 * Resolves the official geometry for one measured container: paddings, the
 * provider's keyline arrangement, the per-item widths (the focal sequence
 * rotated around the selected item — see the header's size-morph note), the
 * item starts, the snap offsets and the content width.
 */
export function resolveCarouselGeometry(
  options: CarouselGeometryOptions,
): CarouselGeometry {
  const layout = options.layout;
  const alignment = options.alignment ?? "start";
  const containerWidth = Math.max(0, options.containerWidth);
  const itemCount = Math.max(0, Math.trunc(options.itemCount));
  const leadingPadding =
    layout === "full-screen" ? 0 : CAROUSEL_DEFAULTS.leadingPadding;
  const trailingPadding =
    layout === "full-screen" || layout === "uncontained" || layout === "multi-aspect"
      ? 0
      : CAROUSEL_DEFAULTS.trailingPadding;
  const itemSpacing =
    options.itemSpacing ??
    (layout === "full-screen"
      ? CAROUSEL_DEFAULTS.fullScreenItemSpacing
      : CAROUSEL_DEFAULTS.itemSpacing);
  const innerWidth = Math.max(0, containerWidth - leadingPadding - trailingPadding);
  const empty = EMPTY_GEOMETRY(
    layout,
    alignment,
    containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
  );
  if (containerWidth <= 0 || itemCount <= 0 || innerWidth <= 0) return empty;

  const itemHeight = Math.max(1, options.itemHeight ?? CAROUSEL_DEFAULTS.itemHeight);
  const minSmall = options.minSmallItemWidth ?? CAROUSEL_DEFAULTS.minSmallItemWidth;
  const maxSmall = options.maxSmallItemWidth ?? CAROUSEL_DEFAULTS.maxSmallItemWidth;
  const requestedSelected = options.selectedIndex;

  let keylines: CarouselKeyline[] = [];
  let widths: number[] = [];
  let focalIndex = 0;
  let focalSize = 0;

  if (layout === "uncontained") {
    const itemSize = Math.max(
      1,
      Math.round(options.itemWidth ?? innerWidth * CAROUSEL_DEFAULTS.uncontainedItemRatio),
    );
    keylines = uncontainedKeylineList({
      carouselMainAxisSize: innerWidth,
      itemSize,
      itemSpacing,
    });
    widths = new Array<number>(itemCount).fill(itemSize);
    focalSize = itemSize;
  } else if (layout === "multi-aspect") {
    // 9:16 … 16:9 band around the item height (specs.md / guidelines.md).
    const minWidth = Math.max(1, Math.round(itemHeight * CAROUSEL_DEFAULTS.minAspectRatio));
    const maxWidth = Math.max(1, Math.round(itemHeight * CAROUSEL_DEFAULTS.maxAspectRatio));
    widths = [];
    for (let index = 0; index < itemCount; index++) {
      const aspectRatio = options.aspectRatios?.[index] ?? 1;
      widths.push(clamp(Math.round(itemHeight * aspectRatio), minWidth, maxWidth));
    }
    focalSize = widths[0] ?? 0;
  } else if (layout === "full-screen") {
    const itemSize = Math.max(1, Math.round(innerWidth));
    keylines = fullScreenKeylineList({ carouselMainAxisSize: innerWidth, itemSpacing });
    widths = new Array<number>(itemCount).fill(itemSize);
    focalSize = itemSize;
  } else {
    keylines =
      layout === "hero"
        ? heroKeylineList({
            carouselMainAxisSize: innerWidth,
            preferredItemSize: options.preferredItemWidth,
            itemSpacing,
            itemCount,
            isCentered: alignment === "center",
            minSmallItemSize: minSmall,
            maxSmallItemSize: maxSmall,
          })
        : multiBrowseKeylineList({
            carouselMainAxisSize: innerWidth,
            preferredItemSize:
              options.preferredItemWidth ??
              Math.round(innerWidth * CAROUSEL_DEFAULTS.preferredLargeRatio),
            itemSpacing,
            itemCount,
            minSmallItemSize: minSmall,
            maxSmallItemSize: maxSmall,
          });
    const nonAnchor = keylines.filter((keyline) => !keyline.isAnchor);
    if (nonAnchor.length === 0) return empty;
    const firstFocal = nonAnchor.findIndex((keyline) => keyline.isFocal);
    focalIndex = firstFocal < 0 ? 0 : firstFocal;
    // With no explicit selection, default to the provider's first focal item
    // (a centered hero therefore starts with its large item at the focal
    // keyline rather than item 0).
    const selectedIndex = clamp(
      Math.trunc(requestedSelected ?? focalIndex),
      0,
      itemCount - 1,
    );
    // The provider's trailing sequence after the focal item (the focal item
    // first): the focal is large, its neighbours follow the arrangement.
    const sequence = [
      nonAnchor[focalIndex].size,
      ...nonAnchor.slice(focalIndex + 1).map((keyline) => keyline.size),
    ].map((size) => Math.max(1, Math.round(size)));
    focalSize = sequence[0];
    if (options.reducedMotion === true) {
      // accessibility.md reduced motion: "carousel items should no longer
      // expand as they come into view. All items are the same size." The
      // uniform row keeps the focal (large) size and starts at item 0.
      widths = new Array<number>(itemCount).fill(focalSize);
      focalIndex = 0;
    } else if (itemCount < sequence.length) {
      widths = sequence.slice(0, itemCount);
    } else {
      widths = new Array<number>(itemCount);
      for (let index = 0; index < itemCount; index++) {
        widths[index] = sequence[modulo(index - selectedIndex, sequence.length)];
      }
    }
  }

  const itemWidths = widths.map((width) => Math.max(1, Math.round(width)));
  const itemStarts: number[] = [];
  const itemCenters: number[] = [];
  let cursor = leadingPadding;
  for (const width of itemWidths) {
    itemStarts.push(cursor);
    itemCenters.push(cursor + width / 2);
    cursor += width + itemSpacing;
  }
  const contentWidth =
    itemCount > 0 ? cursor - itemSpacing + trailingPadding : 0;
  const maxScrollOffset = Math.max(0, contentWidth - containerWidth);
  const snapping = SNAP_LAYOUTS.has(layout);
  // Start-aligned snap layouts center the focal slot at the leading edge;
  // centered layouts and the free-scrolling layouts reference the middle of
  // the carousel (an item crossing the middle is the current one).
  const focalOffset = snapping
    ? leadingPadding +
      (alignment === "center" ? innerWidth / 2 : (focalSize || itemWidths[0] || 0) / 2)
    : leadingPadding + innerWidth / 2;

  const itemSnapOffsets = itemCenters.map((center) =>
    clamp(Math.round(center - focalOffset), 0, Math.round(maxScrollOffset)),
  );
  const snapOffsets: number[] = [];
  if (snapping) {
    for (const offset of itemSnapOffsets.slice().sort((a, b) => a - b)) {
      if (snapOffsets[snapOffsets.length - 1] !== offset) snapOffsets.push(offset);
    }
  }

  return {
    layout,
    alignment,
    containerWidth,
    innerWidth,
    leadingPadding,
    trailingPadding,
    itemSpacing,
    itemWidths,
    itemStarts,
    itemCenters,
    itemSnapOffsets,
    snapOffsets,
    focalOffset,
    focalIndex,
    focalSize,
    keylines,
    contentWidth,
    maxScrollOffset,
    snapping,
  };
}

/** The resolved item widths for a container (the pure width oracle tests pin). */
export function carouselItemWidths(options: CarouselGeometryOptions): number[] {
  return resolveCarouselGeometry(options).itemWidths;
}

/** The item whose center is nearest the focal reference at `scrollOffset`. */
export function carouselSelectedIndex(geometry: CarouselGeometry, scrollOffset: number): number {
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  const reference = scrollOffset + geometry.focalOffset;
  for (let index = 0; index < geometry.itemCenters.length; index++) {
    const distance = Math.abs(geometry.itemCenters[index] - reference);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return bestIndex;
}

/** The item's intrinsic aspect ratio, when it declares one. */
export function carouselItemAspectRatio(item: unknown): number | undefined {
  if (typeof item === "object" && item !== null && "aspectRatio" in item) {
    const aspectRatio = (item as { aspectRatio?: unknown }).aspectRatio;
    if (typeof aspectRatio === "number" && Number.isFinite(aspectRatio) && aspectRatio > 0) {
      return aspectRatio;
    }
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Scroll-linked effects (the official multi-aspect parallax + the fading
// extension)
// ---------------------------------------------------------------------------

/**
 * CarouselParallaxScrollEffect.kt `getMaskIntensity`: the share of an item's
 * width it may translate as it enters/leaves, by aspect ratio.
 */
export function carouselMaskIntensity(itemWidth: number, itemHeight: number): number {
  if (itemWidth <= 0 || itemHeight <= 0) return 0;
  const aspectRatio = itemWidth / itemHeight;
  const maxAspect = 16 / 9;
  const minAspect = 9 / 16;
  // Ported branch-for-branch (the exact bounds included: exactly 16:9 falls
  // through to 1/4 in the AndroidX source).
  if (aspectRatio > maxAspect) return 1 / 2;
  if (aspectRatio < maxAspect && aspectRatio > 1) {
    return lerp(1 / 3, 1 / 2, (aspectRatio - 1) / (maxAspect - 1));
  }
  if (aspectRatio < 1 && aspectRatio > minAspect) {
    return lerp(1 / 4, 1 / 3, (aspectRatio - minAspect) / (1 - minAspect));
  }
  return 1 / 4;
}

export interface CarouselParallaxInput {
  itemStart: number;
  itemWidth: number;
  itemHeight: number;
  viewportWidth: number;
  scrollOffset: number;
}

export interface CarouselParallaxState {
  /** The distance (points) to translate the item's content, main axis. */
  parallax: number;
  /** 0 when fully visible, 1 when it left the viewport by its own width. */
  maskProgress: number;
  /** The masked spans of the item (the effect's clipping window). */
  maskStart: number;
  maskEnd: number;
}

/**
 * CarouselParallaxScrollEffect.kt `calculateItemInfo`: the item enters with
 * negative parallax and leaves with positive parallax, scaled by
 * [[carouselMaskIntensity]].
 */
export function carouselParallax(input: CarouselParallaxInput): CarouselParallaxState {
  const size = input.itemWidth;
  const height = input.itemHeight;
  if (size <= 0 || height <= 0 || input.viewportWidth <= 0) {
    return { parallax: 0, maskProgress: 0, maskStart: 0, maskEnd: Math.max(0, size) };
  }
  const intensity = carouselMaskIntensity(size, height);
  const distance = size * intensity;
  const itemOffset = input.itemStart - input.scrollOffset; // relative to the viewport start
  const viewportEnd = input.viewportWidth;

  if (itemOffset < 0) {
    const progress = clamp(-itemOffset / size, 0, 1);
    return {
      parallax: lerp(0, distance, progress),
      maskProgress: progress,
      maskStart: lerp(0, size * (1 - intensity), progress),
      maskEnd: size,
    };
  }
  if (itemOffset > viewportEnd - size) {
    const progress = clamp((size - (viewportEnd - itemOffset)) / size, 0, 1);
    return {
      parallax: -lerp(0, distance, progress),
      maskProgress: progress,
      maskStart: 0,
      maskEnd: lerp(size, size * intensity, progress),
    };
  }
  return { parallax: 0, maskProgress: 0, maskStart: 0, maskEnd: size };
}

/**
 * The library's `fading` extension: alpha 1 while the item is comfortably
 * visible, falling linearly to 0 as it leaves (fading over its trailing
 * half), so items dissolve instead of being cut by the viewport edge.
 */
export function carouselFadeAlpha(input: {
  itemStart: number;
  itemWidth: number;
  viewportWidth: number;
  scrollOffset: number;
}): number {
  const width = input.itemWidth;
  if (width <= 0 || input.viewportWidth <= 0) return 1;
  const start = input.itemStart - input.scrollOffset;
  const visible = Math.max(
    0,
    Math.min(start + width, input.viewportWidth) - Math.max(start, 0),
  );
  return clamp(visible / (width / 2), 0, 1);
}

// ---------------------------------------------------------------------------
// Colors (resolved through the theme; call inside JSX/computed)
// ---------------------------------------------------------------------------

export interface CarouselColors {
  /** The item's container (md.comp.carousel-item.container.color). */
  item: string;
  /** The item's content / state-layer color. */
  content: string;
  hoverLayer: string;
  focusLayer: string;
  /** The ripple/ink input color (non-Android). */
  pressedBase: string;
  /** The Android native ripple color (pressed @ the state-layer alpha). */
  pressedRipple: string;
  /** The item corner radius in points (28dp, extra-large). */
  corner: number;
  /** The optional with-outline variant's rule (not rendered by default). */
  outline: string;
  outlineWidth: number;
}

/** Resolves the carousel item's colors from the component token tree
 * (md.comp.carousel.*). `tokens` is REQUIRED — the component passes the tree
 * it bound in its body, so a caller can never observe a different value than
 * the one painted. Exported for probe-based tests (the headless API reads
 * text spans only). */
export function carouselColors(tokens: CarouselTokenTree): CarouselColors {
  const item = tokens.container();
  const content = tokens.content();
  return {
    item,
    content,
    hoverLayer: blend(item, content, STATE_LAYER_OPACITY.hover),
    focusLayer: blend(item, content, STATE_LAYER_OPACITY.focus),
    pressedBase: content,
    pressedRipple: withAlpha(content, STATE_LAYER_OPACITY.pressed),
    corner: cornerRadius(GEO.itemCorner.shape as CornerToken, 0),
    outline: tokens.withOutline.outline(),
    outlineWidth: tokens.withOutline.width(),
  };
}

// ---------------------------------------------------------------------------
// The component
// ---------------------------------------------------------------------------

/** What `renderItem` is given besides the item. */
export interface CarouselItemContext {
  index: number;
  count: number;
  /** The item's resolved main-axis size (the official keyline width). */
  width: number;
  height: number;
  /** This item is the one at the focal keyline. */
  selected: boolean;
  /** The keyline size the item occupies in the arrangement. */
  keylineSize: number;
  /** The official per-item parallax translation (translateX, points),
   * normally applied to media that is allowed to move inside the item. */
  parallax?: AnimatedNode;
  /** Scroll-linked opacity for the `fading` layout (1 → 0 as it leaves). */
  alpha?: AnimatedNode;
}

/** The Show all affordance (accessibility.md): 4dp padding, opens a page. */
export interface CarouselShowAll {
  label: string;
  onPress: () => void;
}

export interface CarouselProps<T = unknown> {
  /** The items, in display order. */
  items: readonly T[];
  /** One of the hub's layouts (plus the library's `fading` extension). */
  layout: CarouselLayout;
  /** Start-aligned (the default) or centered (center-aligned hero). */
  alignment?: CarouselAlignment;
  /** Renders one item's content inside the pressable, clipped item frame. */
  renderItem: (item: T, ctx: CarouselItemContext) => JSX.Element;
  /** A press on an item: it is also moved to the focal keyline first. */
  onItemPress?: (item: T, index: number) => void;
  /** The item at the focal keyline changed (scroll settle or press). */
  onIndexChange?: (index: number) => void;
  showAll?: CarouselShowAll;
  /** The item height in points (the carousel adds the 8dp top/bottom
   * padding); default 180. Multi-aspect widths derive from it. */
  itemHeight?: number;
  /** The large item's desired width (multi-browse/hero); defaults to 60% of
   * the inner width for multi-browse and the whole viewport for hero. */
  preferredItemWidth?: number;
  /** The uncontained layout's item width; defaults to 75% of the inner width. */
  itemWidth?: number;
  /** Overrides the 8dp between-items spacing (8dp is the spec value). */
  itemSpacing?: number;
  minSmallItemWidth?: number;
  maxSmallItemWidth?: number;
  /** Scroll-linked alpha as items leave (the `fading` extension). Implied by
   * `layout: "fading"`. */
  fading?: boolean;
  /** The accessibility label of the carousel container. */
  accessibilityLabel?: string;
  /** The item label used in its accessibility label ("…, 2 of 8"). */
  itemLabel?: (item: T, index: number) => string;
  /** Layout-only classes for the caller. */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

const IS_ANDROID = platform.os === "android";

/** One pressable carousel item: the surface frame (radius 28, clipped), the
 * caller's content, the single press-feedback strategy and its accessibility
 * label. A component of its own so only the selection-dependent JSX
 * re-evaluates when the focal item changes. */
function CarouselItemFrame(props: {
  index: number;
  count: number;
  item: unknown;
  label: string;
  width: number;
  height: number;
  selected: () => number;
  colors: CarouselColors;
  parallax?: AnimatedNode;
  alpha?: AnimatedNode;
  renderItem: (item: unknown, ctx: CarouselItemContext) => JSX.Element;
  onPress: () => void;
  testID?: string;
}) {
  const ripple = createRipple();
  const isSelected = () => props.selected() === props.index;
  const opacity = () => (props.alpha === undefined ? undefined : props.alpha);
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ selected: isSelected() }}
      onPress={props.onPress}
      onTouchStart={ripple.touchProps.onTouchStart}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={ripple.touchProps.onPressDown}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={
        IS_ANDROID
          ? { ripple: { color: props.colors.pressedRipple, foreground: true } }
          : undefined
      }
      style={{
        width: props.width,
        height: props.height,
        borderRadius: props.colors.corner,
        overflow: "hidden",
        backgroundColor: props.colors.item,
        // The carousel's own item surfaces draw no outline (the hub's
        // default set has only the with-outline variant's rows).
        flexShrink: 0,
        opacity: opacity(),
      }}
      hoverStyle={{ backgroundColor: props.colors.hoverLayer }}
      focusStyle={{ backgroundColor: props.colors.focusLayer }}
    >
      {props.renderItem(props.item, {
        index: props.index,
        count: props.count,
        width: props.width,
        height: props.height,
        selected: isSelected(),
        keylineSize: props.width,
        parallax: props.parallax,
        alpha: props.alpha,
      })}
      {/* The ink sits above the content (a carousel item is a visual, so its
          ripple reads across the whole item — accessibility.md). */}
      {IS_ANDROID ? null : ripple.ink(props.colors.pressedBase)}
    </View>
  );
}

/**
 * MD3 Carousel: a native horizontal Scroll over pressable item frames whose
 * widths, padding, spacing and snap offsets are the official keyline
 * geometry for the measured container (see the header for the ported
 * providers and the recorded approximations).
 */
export function Carousel<T = unknown>(props: CarouselProps<T>) {
  /** The Carousel's own component tokens (md.comp.carousel.*), bound to the
   * nearest theme in the body (a context lookup happens once). */
  const tokens = useComponentTokens(CAROUSEL_TOKENS);
  /** The measured container width (0 before the first layout). */
  const measuredWidth = signal(0);
  /** The item at the focal keyline. */
  const selectedIndex = signal(0);
  /** The native scroll offset, bound to the Scroll and read by the
   * scroll-linked effects. */
  const scrollOffset = createAnimatedValue(0);
  let scroller: YNode | undefined;

  const itemHeight = () => props.itemHeight ?? CAROUSEL_DEFAULTS.itemHeight;
  const layout = () => props.layout;
  const fading = () => props.fading === true || props.layout === "fading";
  const reduced = () => reduceMotion();

  const geometry = computed<CarouselGeometry>(() =>
    resolveCarouselGeometry({
      layout: layout(),
      alignment: props.alignment,
      containerWidth: measuredWidth(),
      itemCount: props.items.length,
      itemHeight: itemHeight(),
      selectedIndex: selectedIndex(),
      itemSpacing: props.itemSpacing,
      preferredItemWidth: props.preferredItemWidth,
      itemWidth: props.itemWidth,
      minSmallItemWidth: props.minSmallItemWidth,
      maxSmallItemWidth: props.maxSmallItemWidth,
      aspectRatios: props.items.map((item) => carouselItemAspectRatio(item) ?? 1),
      reducedMotion: reduced(),
    }),
  );

  // Follow the selection for callers that display it (e.g. a caption).
  effect(() => {
    const index = selectedIndex();
    props.onIndexChange?.(index);
  });

  const moveTo = (index: number, animated: boolean) => {
    const next = geometry();
    if (!next.snapping) return;
    const target = next.itemSnapOffsets[index];
    if (target !== undefined) scroller?.scrollTo({ x: target, animated });
  };

  // A layout/geometry prop change starts the new arrangement on its focal
  // item (a switch to a centered hero lands the large item in the middle,
  // not at whatever item was selected before).
  let lastConfig = "";
  effect(() => {
    const config = `${layout()}:${props.alignment ?? "start"}:${itemHeight()}:${
      props.itemWidth ?? ""
    }:${props.preferredItemWidth ?? ""}`;
    if (config === lastConfig) return;
    lastConfig = config;
    if (measuredWidth() === 0) return;
    const focal = geometry().focalIndex;
    selectedIndex.set(focal);
    moveTo(focal, false);
  });

  const measure = (bounds: Bounds) => {
    const width = Math.round(bounds.size.width);
    const firstMeasurement = measuredWidth() === 0;
    if (width === measuredWidth()) return;
    measuredWidth.set(width);
    // Only the FIRST measurement picks the initial focal item (a centered
    // hero starts with its large item at the focal keyline, not item 0).
    // Resizes keep the user's selection and just re-resolve the widths.
    if (!firstMeasurement) return;
    const initial = geometry().focalIndex;
    if (initial !== selectedIndex()) selectedIndex.set(initial);
    moveTo(initial, false);
  };

  const settle = (event: { x: number }) => {
    const current = geometry();
    const next = carouselSelectedIndex(current, event.x);
    if (next === selectedIndex()) return;
    selectedIndex.set(next);
    // The width rotation moves the arrangement: put the Scroll back on the
    // new focal item's keyline offset (the real platforms also snap there).
    const updated = geometry();
    const target = updated.itemSnapOffsets[next];
    if (updated.snapping && target !== undefined && Math.abs(target - event.x) > 0.5) {
      scroller?.scrollTo({ x: target, animated: true });
    }
  };

  const trackFreeScroll = (offset: number) => {
    const current = geometry();
    if (current.snapping) return;
    const next = carouselSelectedIndex(current, offset);
    if (next !== selectedIndex()) selectedIndex.set(next);
  };

  const pressItem = (item: T, index: number) => {
    if (index !== selectedIndex()) {
      selectedIndex.set(index);
      moveTo(index, true);
    }
    props.onItemPress?.(item, index);
  };

  const parallaxNode = (current: CarouselGeometry, index: number): AnimatedNode | undefined => {
    if (reduced()) return undefined;
    const width = current.itemWidths[index];
    const start = current.itemStarts[index];
    if (width === undefined || start === undefined) return undefined;
    const distance = width * carouselMaskIntensity(width, itemHeight());
    if (distance <= 0 || width >= current.containerWidth) return undefined;
    const enter = start - (current.containerWidth - width);
    return scrollOffset.interpolate({
      inputRange: [enter - width, enter, start, start + width],
      outputRange: [-distance, 0, 0, distance],
    });
  };

  const alphaNode = (current: CarouselGeometry, index: number): AnimatedNode | undefined => {
    if (!fading() || reduced()) return undefined;
    const width = current.itemWidths[index];
    const start = current.itemStarts[index];
    if (width === undefined || start === undefined || width <= 0 || current.containerWidth <= 0) {
      return undefined;
    }
    const half = width / 2;
    return scrollOffset.interpolate({
      inputRange: [
        start - current.containerWidth,
        start + half - current.containerWidth,
        start + width - half,
        start + width,
      ],
      outputRange: [0, 1, 1, 0],
    });
  };

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[{ width: "100%", flexDirection: "column" }, props.style]}
    >
      <View
        testID={props.testID != null ? `${props.testID}-viewport` : undefined}
        onLayout={measure}
        style={{
          width: "100%",
          height: itemHeight() + 2 * CAROUSEL_DEFAULTS.verticalPadding,
        }}
      >
        <If when={measuredWidth() > 0 && geometry().itemWidths.length > 0}>
          <Scroll
            testID={props.testID != null ? `${props.testID}-scroll` : undefined}
            role="list"
            accessibilityLabel={
              props.accessibilityLabel ??
              `Carousel, ${props.items.length} items`
            }
            horizontal
            scrollbar={false}
            bounces={false}
            disableIntervalMomentum={
              props.layout === "hero" || props.layout === "full-screen"
            }
            snapToOffsets={
              geometry().snapping && geometry().snapOffsets.length > 1
                ? geometry().snapOffsets
                : undefined
            }
            scrollValue={scrollOffset}
            onScroll={(event) => trackFreeScroll(event.offset.x)}
            onScrollEnd={settle}
            ref={(node: YNode) => {
              scroller = node;
            }}
            style={{ width: "100%", height: "100%" }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                height: "100%",
                paddingLeft: geometry().leadingPadding,
                paddingRight: geometry().trailingPadding,
                paddingTop: CAROUSEL_DEFAULTS.verticalPadding,
                paddingBottom: CAROUSEL_DEFAULTS.verticalPadding,
                gap: geometry().itemSpacing,
              }}
            >
              {props.items.map((item, index) => {
                const current = geometry();
                const width = current.itemWidths[index] ?? 0;
                const colors = carouselColors(tokens);
                const label = props.itemLabel
                  ? props.itemLabel(item, index)
                  : `Item ${index + 1}`;
                return (
                  <CarouselItemFrame
                    index={index}
                    count={props.items.length}
                    item={item}
                    label={`${label}, ${index + 1} of ${props.items.length}`}
                    width={width}
                    height={itemHeight()}
                    selected={() => selectedIndex()}
                    colors={colors}
                    parallax={parallaxNode(current, index)}
                    alpha={alphaNode(current, index)}
                    renderItem={
                      props.renderItem as (
                        item: unknown,
                        ctx: CarouselItemContext,
                      ) => JSX.Element
                    }
                    onPress={() => pressItem(item, index)}
                    testID={
                      props.testID != null
                        ? `${props.testID}-item-${index}`
                        : undefined
                    }
                  />
                );
              })}
            </View>
          </Scroll>
        </If>
      </View>
      <If when={props.showAll != null}>
        <View style={{ padding: CAROUSEL_DEFAULTS.showAllPadding }}>
          <Button
            variant="text"
            size="sm"
            label={props.showAll?.label ?? ""}
            onPress={() => props.showAll?.onPress()}
            testID={
              props.testID != null ? `${props.testID}-show-all` : undefined
            }
          />
        </View>
      </If>
    </View>
  );
}
