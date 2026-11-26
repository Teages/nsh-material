/**
 * The Carousel's keyline lattice: the builder around the pivot, the end-shift lattice and the
 * interpolated slot at a fractional offset.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { CarouselKeyline } from './keyline-list'

import { CAROUSEL_DEFAULTS, lerp } from './keyline-arrangement'

/**
 * The keyline lattice: one slot per provider keyline, the pivot being the first focal one, pinned to
 * `focalOffset`. The first and last slots are the anchor-sized fillers.
 */
export interface CarouselLattice {
  /** The provider keyline index of the pivot (focal) slot. */
  pivotIndex: number
  /** Each slot's item size in the main axis (whole points). */
  sizes: number[]
  /** Each slot's item CENTER in the viewport (points). */
  centers: number[]
  /** The filler size outside the arrangement (AndroidX `AnchorSize`). */
  anchorSize: number
  /** The distance between adjacent slot starts (focal size + spacing). */
  stride: number
  /** The space between adjacent items. */
  spacing: number
}

export const EMPTY_LATTICE: CarouselLattice = {
  pivotIndex: 0,
  sizes: [],
  centers: [],
  anchorSize: 0,
  stride: 0,
  spacing: 0,
}

/**
 * Builds the lattice around the pivot keyline. Slots beyond the provider list continue at the filler
 * size and keyline spacing, which is what keeps the off-arrangement items near the container edge.
 * Every slot is floored at the minimum small item width (the page's 40–56dp small items), because
 * AndroidX's 10dp end anchors would otherwise render a sub-40 visible frame.
 */
function buildLattice(
  sizes: number[],
  pivot: number,
  focalOffset: number,
  spacing: number,
  anchorSize: number,
): CarouselLattice {
  const centers = Array.from<number>({ length: sizes.length }).fill(0)
  centers[pivot] = focalOffset
  for (let index = pivot + 1; index < sizes.length; index++) {
    centers[index]
      = centers[index - 1] + sizes[index - 1] / 2 + spacing + sizes[index] / 2
  }
  for (let index = pivot - 1; index >= 0; index--) {
    centers[index]
      = centers[index + 1] - (sizes[index] / 2 + spacing + sizes[index + 1] / 2)
  }
  return {
    pivotIndex: pivot,
    sizes,
    centers,
    anchorSize,
    stride: sizes[pivot] + spacing,
    spacing,
  }
}

export function resolveLattice(
  keylines: CarouselKeyline[],
  focalOffset: number,
  spacing: number,
  minSize: number,
): CarouselLattice {
  const floor = Math.max(1, Math.round(minSize))
  const anchorSize = Math.max(floor, Math.round(CAROUSEL_DEFAULTS.anchorSize))
  const sizes = keylines.map(keyline => Math.max(floor, Math.round(keyline.size)))
  const pivot = Math.max(0, keylines.findIndex(keyline => keyline.isFocal))
  return buildLattice(sizes, pivot, focalOffset, spacing, anchorSize)
}

/**
 * The lattice at the list's end (`getEndKeylineSteps`): the trailing keylines move before the focal so
 * the last items reach it with the arrangement intact; the slots after the focal take the filler size.
 */
export function resolveEndLattice(
  keylines: CarouselKeyline[],
  focalOffset: number,
  spacing: number,
  minSize: number,
): CarouselLattice {
  const floor = Math.max(1, Math.round(minSize))
  const anchorSize = Math.max(floor, Math.round(CAROUSEL_DEFAULTS.anchorSize))
  const pivot = Math.max(0, keylines.findIndex(keyline => keyline.isFocal))
  const sizes = Array.from<number>({ length: keylines.length }).fill(anchorSize)
  sizes[pivot] = Math.max(floor, Math.round(keylines[pivot].size))
  const after = keylines
    .slice(pivot + 1)
    .filter(keyline => !keyline.isAnchor)
    .map(keyline => Math.max(floor, Math.round(keyline.size)))
  const lead = keylines
    .slice(0, pivot)
    .map(keyline => Math.max(floor, Math.round(keyline.size)))
  const endLeft = [
    ...after,
    ...lead,
  ]
  for (let slot = 1; slot <= pivot; slot++)
    sizes[pivot - slot] = endLeft[slot - 1] ?? anchorSize
  return buildLattice(sizes, pivot, focalOffset, spacing, anchorSize)
}

/** One lattice slot at a (possibly fractional) offset from the pivot: its interpolated size and center. */
export function carouselLatticeSlot(
  lattice: CarouselLattice,
  offset: number,
): { size: number, center: number } {
  const last = lattice.sizes.length - 1
  const index = offset + lattice.pivotIndex
  if (last < 0)
    return { size: lattice.anchorSize, center: 0 }
  if (index < 0) {
    const step = lattice.anchorSize / 2 + lattice.spacing + lattice.sizes[0] / 2
    return {
      size: lattice.anchorSize,
      center:
        lattice.centers[0] - step + (index + 1) * lattice.stride,
    }
  }
  if (index > last) {
    const step
      = lattice.sizes[last] / 2 + lattice.spacing + lattice.anchorSize / 2
    return {
      size: lattice.anchorSize,
      center:
        lattice.centers[last] + step + (index - last - 1) * lattice.stride,
    }
  }
  const whole = Math.floor(index)
  const fraction = index - whole
  const next = Math.min(whole + 1, last)
  return {
    size: lerp(lattice.sizes[whole], lattice.sizes[next], fraction),
    center: lerp(lattice.centers[whole], lattice.centers[next], fraction),
  }
}
