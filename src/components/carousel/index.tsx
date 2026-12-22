/**
 * MD3 Carousel: the hub's six layouts plus the library's `fading` extension, on ported AndroidX keylines.
 *
 * The family is split by layer: `types` (props + the item context), `tokens` (the values), `keyline-*`
 * (the pure keyline providers and the arrangement search), `lattice`/`geometry-model`/`geometry`/
 * `geometry-arrangement` (the resolved geometry), `frame` and `effects` (the scroll-linked math),
 * `colors` (resolvers over the token tree), `layout` (placement), `model` (signals + reads), `keys`
 * (keyboard input) and one file per rendered layer (`carousel`, `item`). This file preserves the public
 * surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 *
 * UNIMPLEMENTED(role, platform limitation): nsh's AccessibilityRole has no carousel/container role, so
 * the container stays a named `group` — a labelled non-container role is ONE iOS element and would
 * swallow every item.
 *
 * NOTE: an item's content reflows into its visible width instead of being centre-cropped; the headless
 * engine applies no `snapToOffsets`; the parallax translation and the fading alpha stay visual evidence.
 */

export { Carousel } from './carousel'
export { carouselColors, carouselFocusIndicator, carouselStateShadow } from './colors'
export type { CarouselColors } from './colors'
export { carouselFadeAlpha, carouselItemAlpha, carouselMaskIntensity, carouselParallax } from './effects'
export type { CarouselParallaxInput, CarouselParallaxState } from './effects'
export { carouselCenterOffset, carouselCenterTranslate, carouselFrameAt, carouselPosition, carouselSelectedIndex, carouselShiftProgress, carouselViewportWidth } from './frame'
export type { CarouselFrame } from './frame'
export { carouselItemAspectRatio, carouselItemWidths, resolveCarouselGeometry } from './geometry'
export { resolveCarouselOrientation } from './geometry-model'
export type { CarouselGeometry, CarouselGeometryOptions } from './geometry-model'
export { CAROUSEL_DEFAULTS, createCenterAlignedKeylineList, createLeftAlignedKeylineList, findLowestCostArrangement, fullScreenKeylineList, heroKeylineList, multiBrowseKeylineList, uncontainedKeylineList } from './keyline'
export type { CarouselArrangement, CarouselArrangementSearch, CarouselKeyline, HeroKeylineOptions, MultiBrowseKeylineOptions, UncontainedKeylineOptions } from './keyline'
export { carouselLatticeSlot } from './lattice'
export type { CarouselLattice } from './lattice'
export * from './tokens'
export type { CarouselAlignment, CarouselItemContext, CarouselLayout, CarouselOrientation, CarouselProps, CarouselShowAll } from './types'
