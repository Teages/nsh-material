/**
 * The docked toolbar's own item kinds: per-action emphasis and width, the custom SLOT and the
 * decorative DIVIDER, over the toolbar family's common action model.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/specs.md
 * - .agents/skills/material-design/references/components/toolbars/guidelines.md
 *
 * NOTE: slots, dividers and per-action emphasis/width are DOCKED additions typed
 * separately, so passing one to the floating pill is a type error rather than a
 * silent drop (its overflow budget assumes uniform icon cells).
 */

import type { JSX } from 'nsh'
import type { FloatingToolbarItem } from '../toolbar/action-model'

/** A docked action's icon-button emphasis: the button family's `IconButtonVariant`. */
export type ToolbarActionEmphasis = 'standard' | 'filled' | 'tonal' | 'outlined' | 'tinted'

/** A docked action's icon-button width (guidelines: wide and narrow); the button family's `IconButtonWidth`. */
export type ToolbarActionWidth = 'narrow' | 'default' | 'wide'

export interface DockedToolbarActionItem extends FloatingToolbarItem {
  /** `IconButton.variant`; omitted: the toolbar's own 48dp standard cell. */
  emphasis?: ToolbarActionEmphasis
  width?: ToolbarActionWidth
}

/**
 * A custom SLOT in the docked run — the caller's element as-is (guidelines
 * §Flexibility & slots). Slots stay in the run (the overflow menu carries icon
 * ACTIONS only) and their own controls keep their own Tab stops.
 */
export interface DockedToolbarSlotItem {
  id: string
  slot: JSX.Element
}

/**
 * A DIVIDER between groups (guidelines §Docked). Decorative: no role, no name, no focus.
 */
export interface DockedToolbarDividerItem {
  id: string
  divider: true
}

export type DockedToolbarItem
  = DockedToolbarActionItem | DockedToolbarSlotItem | DockedToolbarDividerItem

export function isDockedToolbarSlotItem(item: DockedToolbarItem): item is DockedToolbarSlotItem {
  return (item as DockedToolbarSlotItem).slot !== undefined
}

export function isDockedToolbarDividerItem(item: DockedToolbarItem): item is DockedToolbarDividerItem {
  return (item as DockedToolbarDividerItem).divider === true
}

export function isDockedToolbarActionItem(item: DockedToolbarItem): item is DockedToolbarActionItem {
  return !isDockedToolbarSlotItem(item) && !isDockedToolbarDividerItem(item)
}
