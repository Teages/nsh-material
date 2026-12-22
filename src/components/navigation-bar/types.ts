/**
 * The navigation bar's public props and slot state: the destination contract, the bar's own props
 * and the badge value the family draws.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 *
 * NOTE: `badge` (a caller element) and `badgeValue` (a value the family draws,
 * so it can apply the unread rule) are separate fields, not one union: the
 * navigation-suite's item contract still declares `badge?: JSX.Element`, and a
 * union would break every caller handing bar items to the suite.
 */

import type { JSX, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

/** The VALUE form of `badge`: the family draws and announces it, so it can honor the unread rule. */
interface NavigationBarBadgeValue {
  /** Count shown in the pill (capped at the hub's four characters, "999+"); leave out for a dot. */
  count?: number
  /** Force the 6dp dot regardless of `count`. */
  dot?: boolean
  /** Show the pill even when the count is 0. */
  showZero?: boolean
  /** Spoken instead of the derived count / "New notification". */
  label?: string
  /** An UNREAD-notification badge: hidden and unspoken while selected (badges/accessibility.md). */
  unread?: boolean
}

export interface NavigationBarItem {
  id: string
  label: string
  /** Icon for the unselected destination: a constructor (mounted at 24dp in the state's content colour) or a caller element. */
  icon: IconSlot
  /** Icon for the SELECTED destination (the filled half of the pair; falls back to `icon`). */
  activeIcon?: IconSlot
  /** Element at the icon's top-trailing corner: a `<Badge>` (leave `pin` off, the bar places it). */
  badge?: JSX.Element
  /** A badge value the family draws and announces (see `NavigationBarBadgeValue`); `badge` wins. */
  badgeValue?: NavigationBarBadgeValue
  /** The badge's spoken text, read AFTER the destination name; omitted or '' ⇒ decoration. */
  badgeLabel?: string
  /** What screen readers read; defaults to `label`. Use it when the visible text is ambiguous. */
  accessibilityLabel?: string
  /** Keep the label visible on unselected items (default true); false shows it on the selected one only. */
  alwaysShowLabel?: boolean
  /** Rejects presses and dims the content to 0.38; a selected item keeps its undimmed indicator. */
  disabled?: boolean
  /** "top" (default, icon over the label) or "start" (icon before it, the horizontal item). */
  iconPosition?: 'top' | 'start'
}

export interface NavigationBarProps {
  /** The destinations, in order (the hub recommends 3–5). */
  items: NavigationBarItem[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /** "expressive" (default: the 64dp short bar) or "baseline" (the legacy 80dp set, vertical items only). */
  variant?: 'expressive' | 'baseline'
  /** "equalWeight" (default: items share the width) or "centered" (the group takes 60–90%, the ends the rest). */
  arrangement?: 'equalWeight' | 'centered'
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the bar; each item gets `<testID>-<id>` (a bare item id when omitted). */
  testID?: string
}

/**
 * The floating pill bar's props: the same destination contract as `NavigationBarProps`
 * (`items` + `value` + `onChange`), with optional uncontrolled selection when `value` is
 * omitted.
 */
export interface FloatingNavigationBarProps {
  /** The destinations, in order. */
  items: NavigationBarItem[]
  /** The selected destination's id; omit for uncontrolled selection (see `defaultValue`). */
  value?: string
  /** Initial selection while `value` is omitted; defaults to the first enabled destination. */
  defaultValue?: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the bar; each item gets `<testID>-<id>` (a bare item id when omitted). */
  testID?: string
}

/** One floating navigation destination: the full-content pill indicator, icon, label and badge. */
export interface FloatingNavigationBarItemProps {
  /** The destination this item draws. */
  item: NavigationBarItem
  /** Whether the destination is the selected one (the pill indicator shows). */
  selected?: boolean
  /** Called with the destination's id when the item is activated. */
  onPress?: (id: string) => void
  /** Whether the item is its group's single Tab stop (default true for a standalone item). */
  focusable?: boolean
  /** Ref to the press host (the bar's roving-focus nodes attach here). */
  ref?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the bar; the item gets `<testID>-<id>` (a bare item id when omitted). */
  testID?: string
}
