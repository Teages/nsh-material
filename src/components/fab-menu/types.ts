/**
 * The FAB menu's public prop and slot types.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { Bounds } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { FabSize, FabVariant } from '../fab'

/** An item icon slot: an element rendered as it is, or a constructor the row mounts with its reactive size and colour. */
export type FabMenuItemIcon = IconSlot

/** One FAB menu entry. */
export interface FabMenuItem {
  id: string
  label: string
  /** Leading icon: a constructor (coloured per the set and the disabled state) or an element. */
  icon?: FabMenuItemIcon
}

export interface FabMenuProps {
  /** The menu's entries, in order (first at the top); guidelines: 2–6. */
  items: FabMenuItem[]
  /**
   * Whether the menu is open — CONTROLLED. While open the screen reader's
   * focus starts on the close button (fab-menu/accessibility.md §Initial focus).
   */
  open: boolean
  /**
   * Open-state requests: FAB toggle, item selection (always `false`), an
   * outside press, Escape. Escape and the Android back button also return the
   * screen reader's focus to the close button.
   */
  onChange?: (open: boolean) => void
  /** Called with a pressed item's id (before the closing `onChange(false)`). */
  onAction?: (id: string) => void
  /** The anchor FAB's label (the extended form), collapsing to the 56dp close button while open. */
  label?: string
  /**
   * The CLOSED FAB's screen-reader label: the caller describes the menu it
   * opens (fab-menu/accessibility.md §Labeling elements, Web). Default "Toggle menu".
   */
  anchorLabel?: string
  /** The anchor's colorway, which picks the menu color set (`surface` → primary). */
  fabVariant?: FabVariant
  /** The ANCHOR FAB's size (any size may open); the OPEN close button stays 56dp. */
  size?: FabSize
  /** Disables the anchor FAB; no menu can open. */
  disabled?: boolean
  /** Rows returning true render with the md.sys.state disabled defaults and take no presses. */
  itemDisabled?: (id: string) => boolean
  /** Test id: `<testID>-fab`, `-menu`, `-scroll`, `-item-<id>`. */
  testID?: string
  /** Reports the anchor's real frame. */
  onAnchorLayout?: (e: { bounds: Bounds }) => void
  /** Reports the open column's real frame (the visible scroll viewport). */
  onPanelLayout?: (e: { bounds: Bounds }) => void
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}
