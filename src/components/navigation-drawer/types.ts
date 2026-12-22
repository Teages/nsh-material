/**
 * The navigation drawer's props and entry types: a destination row, the divider and
 * section-label anatomy entries, the presentation variants and the drawer's slots.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

export type NavigationDrawerVariant = 'modal' | 'standard' | 'dismissible'
/** An icon slot: an element rendered as it is, or a constructor the item mounts with its reactive size, colour and weight hint. */
export type NavigationDrawerIcon = IconSlot

/** A destination row; the icon is optional, the label is required and single-line. */
export interface NavigationDrawerItem {
  id: string
  label: string
  /** The destination icon: a constructor (recommended) or an element. */
  icon?: NavigationDrawerIcon
  /** What screen readers read; defaults to `label`. Use it when the visible text is ambiguous. */
  accessibilityLabel?: string
  /** Icon shown while SELECTED (the filled half of the pair); falls back to `icon`. */
  activeIcon?: NavigationDrawerIcon
  /** Element at the row's end, typically a standalone `<Badge …/>`; its spoken text is `badgeLabel`. */
  badge?: JSX.Element
  /** The badge's spoken text, read AFTER the destination name; omitted or '' ⇒ decoration. */
  badgeLabel?: string
  /** Rejects presses, reports the state and drops out of the roving; the content dims to 0.38. */
  disabled?: boolean
}
/** A full-width group divider: it separates GROUPS of destinations, never individual items. */
export interface NavigationDrawerDivider {
  kind: 'divider'
  testID?: string
  /** Reports the rule's frame. */
  onLayout?: (e: { bounds: Bounds }) => void
}
/** A subhead group label (title-small styling: no token rows exist). */
export interface NavigationDrawerSectionLabel {
  kind: 'sectionLabel'
  label: string
}
export type NavigationDrawerEntry = NavigationDrawerItem | NavigationDrawerDivider | NavigationDrawerSectionLabel

export interface NavigationDrawerProps {
  /** Whether the drawer shows (default true); the caller owns it, item presses do not close. */
  open?: boolean
  /** "modal" (default: scrim overlay + slide-in sheet), "standard" (permanent dock) or "dismissible". */
  variant?: NavigationDrawerVariant
  /**
   * The destinations, optionally interleaved with divider and sectionLabel entries, in order. Omit
   * it (with `value`) and compose the body through `children` instead.
   */
  items?: NavigationDrawerEntry[]
  /** The selected destination's id (the `items` form). */
  value?: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /** Free slot above the destinations (logo/account area, legacy). */
  header?: JSX.Element
  /** The hub headline row: title-small text in on-surface-variant. */
  headline?: string
  /** Slot at the bottom of the drawer (legacy). */
  footer?: JSX.Element
  /**
   * Modal only: called on the scrim tap, Escape, the system back, the iOS sheet swipe, or a
   * dismissing drag. Omitted = every attempt is refused.
   */
  onDismiss?: () => void
  /**
   * Modal only: the element the open pass moves the focus to (a function is read at open; pass a
   * getter when the node does not exist yet). Default: the destination list's active item; a body
   * of `children` without it lands the screen reader on the sheet itself.
   */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /**
   * The drawer's name (androidx's `paneTitle`, default "Navigation menu"). The sheet
   * is a `navigation` region: a `tablist` would become ONE iOS element and hide its items.
   */
  label?: string
  /** The modal scrim's dismiss control name (default "Dismiss navigation drawer"). */
  dismissLabel?: string
  /** Drawer width in points (default 360 — the token row); clamped to 240–360 and shrunk to the host when narrower. */
  width?: number
  /**
   * The drawer's own body, in place of `items`: any content in the same sheet. The `header`,
   * `headline` and `footer` slots, every variant, the scrim, the dismissal paths and the focus
   * trap stay the drawer's; the content keeps its own roles and focus.
   */
  children?: JSX.Element
  /** Whether the `children` body scrolls on its own (default `true`); `false` for content that fits or brings its own scroller. */
  scrollable?: boolean
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id; the scrim gets `<testID>-scrim`, items `<testID>-item-<id>`. */
  testID?: string
}
