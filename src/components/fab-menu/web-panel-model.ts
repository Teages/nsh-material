/**
 * The web panel's own read model: the overlay anchor node, the off-screen label measures and the
 * panel width they clamp.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { ViewRef } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FabMenuProps } from './types'
import { signal } from 'nsh'
import { typeStyleFrom } from '../../foundation/token/read'
import { webMenuPanelWidth } from './geometry'

export function createFabMenuWebPanelModel(props: FabMenuProps, md: BaseTheme) {
  /**
   * The WEB menu's overlay anchor: as wide as the panel, sharing the FAB's
   * trailing edge (Menu aligns to the leading edge). A signal, not a `let`:
   * Menu reads it at creation, before the ref has run, and would keep the
   * in-place panel that a clipping ancestor cuts off.
   */
  const menuAnchor = signal<ViewRef | undefined>(undefined)
  /** Off-screen label widths, keyed by item id (body-large, the menu row). */
  const labelWidths = signal<Record<string, number>>({})
  /** The row's typography (body-large: the baseline Menu's row). */
  const labelType = () => typeStyleFrom(md, 'bodyLarge')
  const width = () => {
    const type = labelType()
    const fontSize = typeof type.fontSize === 'number'
      ? type.fontSize
      : 16
    const measured = labelWidths()
    return webMenuPanelWidth(
      props.items.map(item => ({
        label: item.label,
        measured: measured[item.id] ?? 0,
        icon: item.icon != null,
      })),
      fontSize,
    )
  }
  return {
    menuAnchor,
    labelWidths,
    labelType,
    width,
  }
}
