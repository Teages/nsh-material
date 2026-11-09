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

// ---------------------------------------------------------------------------
// The DOCKED-only item kinds and channels.
//
// `FloatingToolbarItem` stays exactly what it was: the icon actions both
// surfaces share. A slot, a divider and the per-action icon-button emphasis are
// additions to the DOCKED run only (decision recorded in the family header):
// the docked bar is a full-width run of arbitrary slots
// (toolbars/guidelines.md §Flexibility & slots "These slots can be populated by
// buttons, icon buttons, images, text fields, or any kind of custom
// component"), while the floating toolbar's measured pill + overflow budget
// assumes uniform icon cells. Typing the floating surface with
// `FloatingToolbarItem` (not `DockedToolbarItem`) is what stops a caller from
// passing a slot there and having it silently dropped.
// ---------------------------------------------------------------------------

/**
 * A docked action's icon-button emphasis (toolbars/guidelines.md
 * §Flexibility & slots: "Use different icon button color styles, such as
 * filled, tonal, and standard"). The values are the button family's
 * `IconButtonVariant`; the renderer passes them straight through, so a
 * divergence fails to compile.
 */
export type ToolbarActionEmphasis = 'standard' | 'filled' | 'tonal' | 'outlined' | 'tinted'

/**
 * A docked action's icon-button width (the same section: "Use wide and narrow
 * icon buttons"). The button family's `IconButtonWidth`, passed through.
 */
export type ToolbarActionWidth = 'narrow' | 'default' | 'wide'

/** One docked toolbar action: the shared icon item plus the docked channels. */
export interface DockedToolbarActionItem extends FloatingToolbarItem {
  /** `IconButton.variant` — omitted: the toolbar's own 48dp standard cell. */
  emphasis?: ToolbarActionEmphasis
  /** `IconButton.width` — omitted: the standard cell. */
  width?: ToolbarActionWidth
}

/**
 * A custom SLOT in the docked run — the caller's element as-is (a text button,
 * a text field, an image, any component; guidelines §Flexibility & slots). The
 * slot's own controls keep their own Tab stops (the roving group is the
 * actions' — see the family header); a slot that is not itself a control has
 * no accessible name of its own unless the caller labels it.
 *
 * Slots stay in the run: the overflow menu carries icon ACTIONS only, so a
 * slot is never hidden and never enters the menu.
 */
export interface DockedToolbarSlotItem {
  id: string
  /** The caller's element, rendered untouched in the action run. */
  slot: JSX.Element
}

/**
 * A DIVIDER between groups in the docked run (guidelines § Docked: "Dividers
 * can be used to organize large amounts of items"). Decorative: no role, no
 * name, no focus, and never a roving item.
 */
export interface DockedToolbarDividerItem {
  id: string
  /** Discriminant: this item is a decorative vertical rule. */
  divider: true
}

/** Any item of the docked run. */
export type DockedToolbarItem
  = DockedToolbarActionItem | DockedToolbarSlotItem | DockedToolbarDividerItem

/** True for a custom slot item. */
export function isDockedToolbarSlotItem(item: DockedToolbarItem): item is DockedToolbarSlotItem {
  return (item as DockedToolbarSlotItem).slot !== undefined
}

/** True for a decorative divider item. */
export function isDockedToolbarDividerItem(item: DockedToolbarItem): item is DockedToolbarDividerItem {
  return (item as DockedToolbarDividerItem).divider === true
}

/** True for an icon ACTION item (the only kind that overflows). */
export function isDockedToolbarActionItem(item: DockedToolbarItem): item is DockedToolbarActionItem {
  return !isDockedToolbarSlotItem(item) && !isDockedToolbarDividerItem(item)
}
