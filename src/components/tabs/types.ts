/**
 * The Tabs family's public props and slot-state types: one tab item, the row's props and the custom
 * indicator's state, plus the two component-token trees the renderer works over.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { Bounds, JSX } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type {
  PrimaryNavigationTabTokenContract,
  SecondaryNavigationTabTokenContract,
} from './tokens-contract'

export type TabsVariant = 'primary' | 'secondary'

/** An icon slot: an element rendered as it is, or a constructor the tab mounts with its reactive size and colour. */
export type TabIcon = IconSlot

/** Where a tab's icon sits: stacked above the label (default) or leading it in a row. */
export type TabIconPosition = 'top' | 'leading'

export interface TabItem {
  id: string
  /** The visible label; optional for an icon-only tab, where `accessibilityLabel` names it. */
  label?: string
  /** The tab's accessible name; required when `label` is absent, and overrides the visible label. */
  accessibilityLabel?: string
  /** Optional icon (constructor or element). A STACKED icon on a primary tab raises the row to 64dp. */
  icon?: TabIcon
  /** Stacked (default) or leading composition. */
  iconPosition?: TabIconPosition
  /**
   * A caller element at the anatomy position: on a STACKED tab with an icon it pins to the
   * icon's top-trailing corner (typically `<Badge pin …/>`); otherwise it rides after the label.
   */
  badge?: JSX.Element
  /**
   * The badge's SPOKEN text, composed after the tab's visible label (the tab is ONE element,
   * so the badge element cannot be read). Compute it with `badgeAnnouncement(...)`.
   */
  badgeLabel?: string
  /** Rejects presses, drops the tab from the arrow walk and dims the content to 0.38. */
  disabled?: boolean
}

/** One tab's measured frame in tablist coordinates (androidx TabPosition's left/width). */
export interface TabPosition {
  id: string
  /** Left edge in the tablist's coordinate space (per-tab onLayout origin). */
  x: number
  width: number
}

/** What a custom `indicator` receives: the selection and the measured tab frames. */
export interface TabsIndicatorState {
  selectedId: string
  selectedIndex: number
  /** Measured frames in items order; EMPTY until the selected row's first layout pass. */
  tabPositions: TabPosition[]
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange?: (id: string) => void
  /** `"primary"` (default: icons, 3dp inset indicator) or `"secondary"` (2dp full-width indicator). */
  variant?: TabsVariant
  /** Wraps the row in a horizontal `Scroll`: tabs shrink-wrap their content (min 90dp). */
  scrollable?: boolean
  /** Fixed-row alignment of the tab group (default `"start"`); scrollable rows ignore it. */
  align?: 'start' | 'center'
  /** Observational: the scrollable row's real horizontal offset (the component scrolls into view). */
  onScroll?: (x: number) => void
  /** Observational: a tab label's real laid-out frame, relative to the tab cell. */
  onLabelLayout?: (id: string, bounds: Bounds) => void
  /**
   * A custom active-indicator slot (androidx `indicator`): called with the selection +
   * measured tab positions, its element renders in an absolute layer filling the tablist.
   * While set, the default indicator machinery is suppressed; the divider stays.
   */
  indicator?: (state: TabsIndicatorState) => JSX.Element
  class?: string
  style?: any
  /** Test id of the tab row; each tab gets `<testID>-<id>`. */
  testID?: string
}

/** How far an interaction has gone on a cell (pressed wins over focus over hover). */
export type TabInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/** The two component-token trees the renderer works over — one per hub set. */
export interface TabsTokenTrees {
  primary: ComponentTokenTree<PrimaryNavigationTabTokenContract>
  secondary: ComponentTokenTree<SecondaryNavigationTabTokenContract>
}
