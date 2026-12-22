/**
 * The Carousel's public surface types: the layouts, the item context a render slot receives and the
 * component's props.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

import type { AnimatedNode, JSX } from 'nsh'

export type CarouselLayout
  = | 'multi-browse'
    | 'uncontained'
    | 'hero'
    | 'multi-aspect'
    | 'fading'
    | 'full-screen'
export type CarouselAlignment = 'start' | 'center'
export type CarouselOrientation = 'horizontal' | 'vertical'

export const SNAP_LAYOUTS: ReadonlySet<CarouselLayout> = new Set<CarouselLayout>([
  'multi-browse',
  'hero',
  'fading',
  'full-screen',
])

/** The layouts whose item widths follow the keyline lattice per scroll frame. */
export const MORPH_LAYOUTS: ReadonlySet<CarouselLayout> = new Set<CarouselLayout>([
  'multi-browse',
  'hero',
  'fading',
])

/** What `renderItem` is given besides the item. */
export interface CarouselItemContext {
  index: number
  count: number
  /**
   * The item's visible width at the current scroll frame: it changes continuously while scrolling (the
   * design hides text on the small items).
   */
  width: number
  height: number
  /** This item is the one at the focal keyline. */
  selected: boolean
  /** The keyline size the item occupies (its visible width). */
  keylineSize: number
  /** The per-item parallax translation along the scroll axis (points), for media allowed to move inside the item. */
  parallax?: AnimatedNode
  /** Scroll-linked opacity for the `fading` layout (1 → 0 as it leaves). */
  alpha?: AnimatedNode | number
}

/** The Show all affordance (accessibility.md): 4dp padding, opens a page. */
export interface CarouselShowAll {
  label: string
  onPress: () => void
}

export interface CarouselProps<T = unknown> {
  /** The items, in display order. */
  items: readonly T[]
  /** One of the hub's layouts (plus the library's `fading` extension). */
  layout: CarouselLayout
  /** Scroll axis; defaults to `"vertical"` for the `full-screen` layout and `"horizontal"` otherwise. */
  orientation?: CarouselOrientation
  /** Start-aligned (the default) or centered (center-aligned hero). */
  alignment?: CarouselAlignment
  /** Renders one item's content inside the pressable, clipped item frame. */
  renderItem: (item: T, ctx: CarouselItemContext) => JSX.Element
  /** A press on an item: it is also moved to the focal keyline first. */
  onItemPress?: (item: T, index: number) => void
  /** Draws the with-outline variant (1dp `outline`, `on-surface` on focus); default `false`. */
  outlinedItems?: boolean | ((item: T, index: number) => boolean)
  /** Marks items disabled: the hub's per-item disabled rows, ignoring presses; the row keeps scrolling. */
  disabledItems?: (item: T, index: number) => boolean
  /** The item at the focal keyline changed: it flips at the half stride, and a press selects its item. */
  onIndexChange?: (index: number) => void
  /** The item holding the keyboard focus (`undefined` when focus leaves the row). */
  onItemFocus?: (index: number | undefined) => void
  /** Optional header row; with `showAll` the action renders as its trailing arrow IconButton. */
  header?: JSX.Element
  showAll?: CarouselShowAll
  /** The item height in points (the carousel adds 8dp top/bottom); default 180. Multi-aspect uses it. */
  itemHeight?: number
  /** The large item's width: default 60% of the inner width (hero: the whole viewport). */
  preferredItemWidth?: number
  /** The uncontained layout's item width; default 75% of the inner width. */
  itemWidth?: number
  /** Overrides the 8dp between-items spacing (8dp is the spec value). */
  itemSpacing?: number
  minSmallItemWidth?: number
  maxSmallItemWidth?: number
  /** Scroll-linked alpha as items leave (implied by `layout: "fading"`). */
  fading?: boolean
  /** The accessibility label of the carousel container. */
  accessibilityLabel?: string
  /** The item label used in its accessibility label ("…, 2 of 8"). */
  itemLabel?: (item: T, index: number) => string
  /** Layout-only classes for the caller. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}
