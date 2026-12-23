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

import type { AnimatedValue, Bounds, JSX } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { SearchBarAlignment, SearchBarProps, SearchBarWidthMode } from '../search-bar'

export type TopAppBarSize = 'small' | 'medium' | 'large'

/**
 * `none` (default), `pinned`, `enterAlways` (height follows the offset; needs `scrollOffset`), or
 * `exitUntilCollapsed` (flexible medium/large bars collapse continuously to the small chrome
 * height and stay pinned; needs `scrollOffset` or `scrollValue`).
 */
export type TopAppBarScrollBehavior = 'none' | 'pinned' | 'enterAlways' | 'exitUntilCollapsed'

/**
 * An icon slot: a constructor `(props: IconProps) => JSX.Element` the bar mounts in its own 48dp
 * button with the chrome's size and colour, or a caller element placed as it is.
 */
export type TopAppBarIcon = IconSlot

/**
 * An action descriptor: the bar renders the control (an IconButton), so the
 * action stays ONE accessibility element and its name can carry `badgeLabel`.
 */
export interface TopAppBarAction {
  icon: TopAppBarIcon
  /** The action's spoken name; `actionLabels[index]` when omitted, then `Action <n>`. */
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

/**
 * An `actions` entry: an icon slot on its own (the bar renders the button and reports
 * `onActionPress(index)`) or a descriptor.
 */
export type TopAppBarActionItem = TopAppBarIcon | TopAppBarAction

/**
 * Whether an `actions` entry is a descriptor: a plain object with an `icon`. An icon slot is
 * either a function (a constructor, or an `<If>` thunk) or a view, never such an object.
 */
export function isActionDescriptor(spec: TopAppBarActionItem): spec is TopAppBarAction {
  return typeof spec === 'object' && spec !== null && 'icon' in spec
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
  /**
   * The navigation slot: an icon constructor renders the bar's own 48dp button and reports
   * `onLeadingPress`; a caller element is placed as it is and keeps its own press.
   */
  leading?: TopAppBarIcon
  onLeadingPress?: () => void
  /** The bar's leading button is called this; "Navigation" when omitted. */
  leadingAccessibilityLabel?: string
  leadingTestID?: string
  actions?: TopAppBarActionItem[]
  /** Measure the row and move actions that no longer fit into an overflow Menu (off by default). */
  adaptiveActions?: boolean
  /** An action's spoken name by index (a descriptor's own `accessibilityLabel` wins); a missing entry is `Action <n>`. */
  actionLabels?: string[]
  /**
   * Pressed ICON-SLOT action index, inline or from the overflow menu. A descriptor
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
  /**
   * Collapse continuously to the chrome height once scrolled (medium/large with a scroll input
   * only). `scrollBehavior="exitUntilCollapsed"` enables the same collapse.
   */
  collapseOnScroll?: boolean
  class?: string
  style?: any
  testID?: string
}

/** Which safe-area insets `AppBarWithSearch` pads: top + horizontal system bars, or none. */
export type AppBarWithSearchInsets = 'systemBars' | 'none'

/**
 * An integrated search app bar: top app bar chrome (navigation, actions, insets, scroll behavior
 * and overflow) around a contained `SearchBar` with alignment and bounded/adaptive width.
 */
export interface AppBarWithSearchProps
  extends Omit<SearchBarProps, 'variant' | 'density' | 'leadingIcon' | 'constrainWidth' | 'class' | 'style' | 'testID'> {
  /** Navigation icon before the search bar: a constructor renders the bar's button, an element is placed as it is. */
  leading?: TopAppBarIcon
  onLeadingPress?: () => void
  leadingAccessibilityLabel?: string
  leadingTestID?: string
  /** Trailing actions after the search bar. */
  actions?: TopAppBarActionItem[]
  actionLabels?: string[]
  onActionPress?: (index: number) => void
  adaptiveActions?: boolean
  maxVisibleActions?: number
  scrollBehavior?: TopAppBarScrollBehavior
  scrollOffset?: number
  scrollValue?: AnimatedValue
  /** Horizontal alignment of the search bar between the navigation icon and actions (default `center`). */
  searchBarAlignment?: SearchBarAlignment
  /** `bounded` (default, 360–720dp span) or `adaptive` (androidx SearchBarWidth.adaptive). */
  searchBarWidth?: SearchBarWidthMode
  /** Upper cap for `searchBarWidth="adaptive"`; must be greater than 0 when set. */
  searchBarMaxWidth?: number
  /** Safe-area insets the bar pads (default `systemBars`: top and horizontal). */
  insets?: AppBarWithSearchInsets
  /** The inner SearchBar's testID; defaults to `${testID}-search`. */
  searchTestID?: string
  onLayout?: (e: { bounds: Bounds }) => void
  class?: string
  style?: any
  testID?: string
}
