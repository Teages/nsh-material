/**
 * The top app bar family's public prop and slot types: the three sizes, the two scroll behaviors, an
 * icon slot and an action descriptor.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { Bounds, JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import { isIconSource } from '../../foundation/icon'

export type TopAppBarSize = 'small' | 'medium' | 'large'

/** `none` (default), `pinned`, or `enterAlways` (height follows the offset; needs `scrollOffset`). */
export type TopAppBarScrollBehavior = 'none' | 'pinned' | 'enterAlways'

/** An icon slot: a name from ./icon (sized and colored by the slot) or a caller element. */
export type TopAppBarIcon = IconSource | JSX.Element

/**
 * An action descriptor: the bar renders the control (an IconButton), so the
 * action stays ONE accessibility element and its name can carry `badgeLabel`.
 */
export interface TopAppBarAction {
  icon: TopAppBarIcon
  /** `actionLabels[index]`, then the humanized icon name, then `Action <n>`. */
  accessibilityLabel?: string
  onPress?: () => void
  /**
   * NOTE: the hub's app-bar badge is the SMALL badge, and the icon button's
   * clipped 40dp box only fits that; a wider pill needs an unclipped host.
   */
  badge?: JSX.Element
  /** The action's ONE spoken name, then the badge text (badges/accessibility.md). */
  badgeLabel?: string
  /** Reports `accessibilityState.disabled` and refuses the press. */
  disabled?: boolean
  testID?: string
}

/** An `actions` entry: the legacy icon form or a descriptor. */
export type TopAppBarActionItem = TopAppBarIcon | TopAppBarAction

export function isActionDescriptor(spec: TopAppBarActionItem): spec is TopAppBarAction {
  return typeof spec === 'object' && spec !== null && 'icon' in spec && !isIconSource(spec)
}

export interface TopAppBarProps {
  /**
   * The bar's title. A string is the page `header`, in the size's type scale. An element is the
   * caller's own content in the title's place (a search field, a segmented row), placed as is: it
   * is not measured, so the bar keeps its token height, and with `adaptiveActions` the actions
   * are placed first and it takes the width left.
   */
  title: string | JSX.Element
  subtitle?: string
  /** A navigation icon NAME (the bar renders a 48dp button) or a caller element. */
  leading?: TopAppBarIcon
  onLeadingPress?: () => void
  /** "menu" → Menu, "arrow-back" → Back, else the humanized icon name. */
  leadingAccessibilityLabel?: string
  leadingTestID?: string
  actions?: TopAppBarActionItem[]
  /** Measure the row and move actions that no longer fit into an overflow Menu (off by default). */
  adaptiveActions?: boolean
  /** Overflow row labels by action index (a missing entry falls back to the humanized icon name). */
  actionLabels?: string[]
  /**
   * Pressed NAME action index, inline or from the overflow menu. A descriptor
   * uses its own `onPress`; a caller element's cannot be invoked from the menu.
   */
  onActionPress?: (index: number) => void
  /** androidx `maxItemCount`: when it caps the row, at most `maxVisibleActions - 1` stay visible. */
  maxVisibleActions?: number
  scrollBehavior?: TopAppBarScrollBehavior
  scrollOffset?: number
  /** A custom second row under the 64dp chrome row; the bar adds its measured height. */
  secondRow?: JSX.Element
  secondRowHeight?: number
  onLayout?: (e: { bounds: Bounds }) => void
  /** "small" 64 (default), "medium" 112/136 or "large" 120/152 high. */
  size?: TopAppBarSize
  centerAligned?: boolean
  scrollValue?: import('nsh').AnimatedValue
  /** Collapse past expandedHeight − 64 once scrolled (medium/large with a scroll input only). */
  collapseOnScroll?: boolean
  class?: string
  style?: any
  testID?: string
}
