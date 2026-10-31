/**
 * Carousel's design-data view and its pure keyline geometry (the AndroidX
 * `KeylineList` / arrangement-search port).
 *
 * Split out of `./index` so the ported maths — which the tests pin against
 * the AndroidX fixtures — stays free of the renderer, the ripple and the
 * theme layer.
 */

import data from "../../tokens/carousel.json";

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
export const GEO = DATA.geometry;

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

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/** Kotlin's `%` for positive moduli (always non-negative). */
export const modulo = (value: number, modulus: number): number =>
  ((value % modulus) + modulus) % modulus;

export const lerp = (from: number, to: number, fraction: number): number =>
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

