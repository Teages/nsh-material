/**
 * The navigation rail's props and unions: its destinations, the variant/width/alignment switches,
 * the header and menu slots, the dismissible/responsive presentation inputs and the surface layer's
 * own props.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { AnimatedNode, Bounds, JSX, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

export type NavigationRailVariant = 'collapsed' | 'expanded'
export type NavigationRailWidth = 'narrow' | 'wide'
export type NavigationRailAlignment = 'top' | 'center' | 'bottom'
/**
 * ITEM orientation: "vertical" stacks the icon over the label (collapsed rail),
 * "horizontal" places them side-by-side (the expanded item set). The rail
 * itself always runs vertically (guidelines: "Don't make it horizontal").
 */
export type NavigationRailOrientation = 'vertical' | 'horizontal'
/**
 * An icon slot: an element rendered as it is, or a constructor `(props: IconProps) => JSX.Element`
 * the item mounts with its reactive size and colour.
 */
export type NavigationRailIcon = IconSlot

export interface NavigationRailItem {
  id: string
  label: string
  /** Spoken destination name; defaults to the visible `label`. */
  accessibilityLabel?: string
  /** The destination icon: a constructor (recommended) or an element. */
  icon: NavigationRailIcon
  /** Icon shown while SELECTED (the filled variant of the pair). Falls back to `icon`. */
  activeIcon?: NavigationRailIcon
  /**
   * Destination badge (typically `<Badge pin …/>`): the icon's top-trailing
   * corner when collapsed, beside the label when expanded. Its text is `badgeLabel`.
   */
  badge?: JSX.Element
  /**
   * The badge's spoken text, read AFTER the destination name (feed it
   * `badgeAnnouncement(...)`). Omitted or '' ⇒ decoration to screen readers.
   */
  badgeLabel?: string
  /** Ignores presses and dims the content (the token sets publish no disabled row). */
  disabled?: boolean
}

export interface NavigationRailProps {
  /** The destinations, in order (3–7 per the hub guidelines). */
  items: NavigationRailItem[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /**
   * Slot above the destinations (menu icon, FAB or logo), always top-aligned; a
   * function receives the rail's effective expansion (`{ expanded }`).
   */
  header?: JSX.Element | ((state: { expanded: boolean }) => JSX.Element)
  /**
   * Built-in header menu, rendered above any caller `header`: `label` ("Menu"),
   * `icon` and `expandedIcon` (the slot drawn while expanded; the house menu glyph
   * when `icon` is omitted) and `onClick` (reports the toggle; `variant` stays the
   * caller's). It exposes `accessibilityState.expanded` from the variant.
   */
  menu?: {
    label?: string
    icon?: IconSlot
    expandedIcon?: IconSlot
    onClick?: () => void
  }
  /**
   * The caller's header element for the initial focus order (menu → `headerRef` →
   * first enabled destination). Pass a getter when the node does not exist yet.
   */
  headerRef?: ViewRef | (() => ViewRef | undefined)
  /** "collapsed" (default, the recommended always-visible rail) or "expanded" (220–360dp, side-by-side items). */
  variant?: NavigationRailVariant
  /** Collapsed width: "wide" 96dp (default) or "narrow" 80dp. */
  width?: NavigationRailWidth
  /** Expanded styling: standard (surface, level 0, corner none) or modal (surface-container, level 2, corner large). */
  modal?: boolean
  /**
   * Destination group alignment: "top" (default), "center" (tablets) or "bottom"
   * (androidx's Arrangement.Vertical — the hub lists top/center only).
   */
  alignment?: NavigationRailAlignment
  /** ITEM orientation; defaults to "horizontal" for the expanded variant, else "vertical". Not the rail axis. */
  orientation?: NavigationRailOrientation
  /**
   * Renders the expanded rail as a dismissible modal overlay above a scrim (the
   * `.expanded.modal` rows); presses inside it select, never dismiss.
   */
  dismissible?: boolean
  /**
   * The modal expanded rail's collapsed state (androidx `ModalWideNavigationRail`'s
   * `hideOnCollapse`): `true` (default, the dismissible modal) hides the rail
   * when collapsed. `false` keeps the collapsed rail inline at its layout width
   * and opens the expanded rail as a modal overlay with scrim while `open`.
   */
  hideOnCollapse?: boolean
  /**
   * Whether the modal rail shows: with `hideOnCollapse` true (the default) a
   * dismissible modal defaults true; with `hideOnCollapse: false` it defaults
   * false (the collapsed rail starts inline); responsive defaults false
   * (compact hides the rail until a trigger opens it).
   */
  open?: boolean
  /** Called on a scrim tap or the native modal's Escape/back/swipe attempt. */
  onDismiss?: () => void
  /**
   * Picks the presentation from the M3 window size classes (compact <600dp, medium
   * 600–839dp, expanded ≥840dp): compact hides the rail, medium collapses it, expanded
   * expands it.
   */
  responsive?: boolean
  /** Always show item labels (default). When false, unselected labels fade out. */
  alwaysShowLabel?: boolean
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the rail; each item gets `<testID>-<id>`. */
  testID?: string
  /** Reports the rail surface's frame after each layout that changes it. */
  onLayout?: (e: { bounds: Bounds }) => void
}

/** The rail surface layer's props: the caller's rail plus the presentation a presenter picked. */
export interface NavigationRailSurfaceProps {
  rail: NavigationRailProps
  variant: NavigationRailVariant
  orientation?: NavigationRailOrientation
  /** Overlay rails ride the modal surface rows regardless of `modal`. */
  modalSurface?: boolean
  /** The overlay presentation (absolute dock above the scrim). */
  overlay?: boolean
  /**
   * Persistent-collapsed spacing placeholder: keeps the collapsed rail box in the
   * host's layout while the modal overlay covers it, without content, a11y role,
   * test id or frame report.
   */
  placeholder?: boolean
  /** The slide motion's animated style: the overlay panel's enter/exit, stretched from its trailing edge. */
  panelStyle?: any
  /**
   * The overlay only: the content's counter-scale to the panel's overshoot stretch, read where
   * the box's style binds (1 while the panel has no width to stretch), so the rows keep their
   * width while the surface widens.
   */
  contentScale?: () => AnimatedNode | number
  /** Reports the surface's own frame after each layout that changes it (besides the caller's `onLayout`). */
  onPanelLayout?: (e: { bounds: Bounds }) => void
}
