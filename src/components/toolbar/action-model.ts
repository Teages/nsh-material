/**
 * The toolbar family's common action model — the one action list both renderers publish, since the
 * hub ships one spec (`md.comp.toolbar`); the item names keep the floating family's spelling, which
 * both entries export.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/specs.md
 * - .agents/skills/material-design/references/components/toolbars/guidelines.md
 */

import type { IconSlot } from '../../foundation/icon-slot'

export type FloatingToolbarIcon = IconSlot

export interface FloatingToolbarItem {
  id: string
  /** Shown beside the icon while the floating toolbar is expanded; falls back into the accessible name. */
  label?: string
  /** The action's icon: a constructor (sized and coloured per state) or an element (caller owns its size and colour). */
  icon: FloatingToolbarIcon
  /**
   * The item's accessible name — required, since a collapsed pill is icon-only;
   * falls back to `label`, then `'action'`.
   */
  accessibilityLabel?: string
}

export interface FloatingToolbarOverflowState {
  visible: number
  hidden: number
  overflow: boolean
}
