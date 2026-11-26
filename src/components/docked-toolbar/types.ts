/**
 * The docked toolbar's public surface: the run's alignment, density, variant, scroll behaviour and
 * the component props.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { Bounds, JSX } from 'nsh'
import type { FloatingToolbarOverflowState } from '../toolbar/action-model'
import type { DockedToolbarItem } from './item-model'

export type DockedToolbarArrangement = 'start' | 'center' | 'end'
/** The docked run's density: `"auto"` (default) reads the Material window-size class. */
export type DockedToolbarDensity = 'auto' | 'compact' | 'comfortable'

export type DockedToolbarVariant = 'standard' | 'vibrant'
export type DockedToolbarScrollBehavior = 'fixed' | 'exit-always'

export interface DockedToolbarProps {
  /**
   * The run in order: icon ACTIONS (optionally with `emphasis`/`width`), custom
   * SLOTS (`{ id, slot }`) and decorative DIVIDERS (`{ id, divider: true }`).
   */
  items: DockedToolbarItem[]
  /** The run's density: `"auto"` (default) derives it from the window-size class. */
  density?: DockedToolbarDensity
  /** The selected action's id (standard/vibrant selected button rows). */
  value?: string
  onChange?: (id: string) => void
  /** Momentary action reporting (enabled visible and overflow actions). */
  onItemPress?: (id: string) => void
  disabledIds?: string[]
  /** Leading / centered / trailing group (default "start"). */
  arrangement?: DockedToolbarArrangement
  /** Standard (default) or vibrant color configuration. */
  variant?: DockedToolbarVariant
  /** An optional FAB placed inside the bar (guidelines § Toolbars & FABs). */
  fab?: JSX.Element
  /** Which end the attached FAB sits at (default "end"). */
  fabPosition?: 'start' | 'end'
  /** "menu" (default) moves actions that do not fit into a MoreVert menu; "none" always renders them. */
  overflow?: 'none' | 'menu'
  /** `"exit-always"` hides the bar on a growing `scrollOffset`, re-enters on a shrinking one. */
  scrollBehavior?: DockedToolbarScrollBehavior
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number
  /** Reports every visibility flip of exit-always (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void
  /** Reports the resolved overflow state (same shape as FloatingToolbar). */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
  /** Reports the real root frame. */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports each item's real frame. */
  onItemLayout?: (id: string, bounds: Bounds) => void
  /** Reports the attached FAB slot's real frame, relative to the bar. */
  onFabLayout?: (bounds: Bounds) => void
  class?: string
  style?: any
  testID?: string
}
