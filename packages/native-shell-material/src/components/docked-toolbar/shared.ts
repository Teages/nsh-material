/**
 * The toolbar family's shared ACTION model.
 *
 * Both members of the family (`DockedToolbar` and `FloatingToolbar`) render the
 * same action list, and the hub ships them as ONE component spec
 * (`md.comp.toolbar`). The token definitions live in ./tokens.ts; this module
 * owns the two components' shared public item types so the dependency runs one
 * way (docked → floating is NOT needed): the floating family imports these
 * types from here, and this family's renderer uses them directly.
 *
 * The names and shapes are unchanged from the pre-migration floating-toolbar
 * API (`FloatingToolbarItem` / `FloatingToolbarIcon` /
 * `FloatingToolbarOverflowState`), so the public surface of both components
 * stays exactly the same.
 */

import type { JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'

/**
 * An icon slot: a name from ./icon (sized + colored by the component) or a
 * caller-built element (caller owns size and color).
 */
export type FloatingToolbarIcon = IconSource | JSX.Element

/** One action in a toolbar. */
export interface FloatingToolbarItem {
  id: string
  /**
   * Shown beside the icon while the floating toolbar is expanded (icons only
   * while collapsed). Falls back into the item's accessible name.
   */
  label?: string
  /**
   * The action's icon: a name (recommended — colored per the selection and
   * disabled states) or an element (caller owns its color).
   */
  icon: FloatingToolbarIcon
  /**
   * What screen readers read for the item (a collapsed pill is icon-only, so
   * an accessible name is required). Falls back to `label`, then the icon name
   * humanized ("arrow-back" → "arrow back").
   */
  accessibilityLabel?: string
}

/**
 * What `onOverflowChange` reports: the trailing actions that do not fit in
 * the measured toolbar run.
 */
export interface FloatingToolbarOverflowState {
  visible: number
  hidden: number
  overflow: boolean
}
