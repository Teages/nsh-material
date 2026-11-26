/**
 * The floating toolbar's public surface: the component props and the colour-configuration union.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { Bounds, JSX } from 'nsh'
import type { FloatingToolbarItem, FloatingToolbarOverflowState } from '../toolbar/action-model'

export type FloatingToolbarVariant = 'standard' | 'vibrant'

export interface FloatingToolbarProps {
  /** The actions, in order. */
  items: FloatingToolbarItem[]
  /** CONTROLLED: whether the item labels are revealed (false = icons-only pill); never rewritten. */
  expanded: boolean
  /** A caller FAB beside the pill (guidelines §Floating toolbar with FAB), in both expansion states. */
  fab?: JSX.Element
  /** Which side of the pill the FAB sits on (androidx default: end). */
  fabPosition?: 'start' | 'end'
  /** A caller slot BEFORE the item run (androidx `leadingContent`); reveals with the expansion. */
  leading?: JSX.Element
  /** A caller slot AFTER the item run (androidx `trailingContent`); same reveal/budget rules. */
  trailing?: JSX.Element
  /** Caller CONTENT beside the item run (androidx's `content` row); always visible. */
  content?: JSX.Element
  /** The colour configuration: `"standard"` (default, low emphasis) or `"vibrant"`. */
  variant?: 'standard' | 'vibrant'
  /** guidelines §Behavior: `"fixed"` (default), `"exit-always"` or `"collapse"`; suspended under a screen reader. */
  scrollBehavior?: 'fixed' | 'exit-always' | 'collapse'
  /** The item that survives `scrollBehavior="collapse"`; missing or unmatched ids stay fixed. */
  collapseAction?: string
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number
  /** Reports every exit-always visibility flip (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void
  /** The selected item's id; when given, that item draws the selected pill in both states. */
  value?: string
  /** Called with a pressed item's id (single-select reporting). */
  onChange?: (id: string) => void
  /** Also called with every enabled item press (momentary actions). */
  onItemPress?: (id: string) => void
  /** "horizontal" (default) or "vertical" (VerticalFloatingToolbar). */
  direction?: 'horizontal' | 'vertical'
  /** Ids that ignore presses and draw the disabled content tokens. */
  disabledIds?: string[]
  /** Extra classes, merged after the component's own (layout only). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the toolbar; each item gets `<testID>-<id>`. */
  testID?: string
  /** How actions that do not fit behave (default `"none"`, the hugging pill): `"menu"` or `"scroll"`. */
  overflow?: 'none' | 'menu' | 'scroll'
  /**
   * The available main-axis run in points (width horizontal / height vertical);
   * omitted, the toolbar measures its own frame with `onLayout`.
   */
  maxSize?: number
  /** Reports the real toolbar frame. */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports the resolved overflow state whenever the capacity, count or mode changes. */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
}
