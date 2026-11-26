/**
 * The FAB menu's resolvers over its token tree: the close button's and the item row's size, type
 * and elevation rows, resolved together.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FabMenuBaselineTokens.kt
 */

import type { TextStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { FabMenuTokenContract } from './tokens'

/** The OPEN anchor's close-button row: 56×56, full-round, icon 20. */
export interface FabMenuCloseMetrics {
  readonly height: number
  readonly width: number
  readonly iconSize: number
  readonly shape: CornerToken | 'full'
  readonly betweenSpace: number
  /** The common set's REST elevation (the colour sets publish only the interaction rows). */
  readonly elevation: ElevationRow
}

export function fabMenuCloseMetrics(
  tokens: ComponentTokenTree<FabMenuTokenContract>,
): FabMenuCloseMetrics {
  return {
    height: tokens.closeButton.container.height(),
    width: tokens.closeButton.container.width(),
    iconSize: tokens.closeButton.icon.size(),
    shape: tokens.closeButton.container.shape(),
    betweenSpace: tokens.closeButton.betweenSpace(),
    elevation: tokens.closeButton.container.elevation(),
  }
}

/** The rows: 56dp, full-round, title-medium label, resting FLAT at L0. */
export interface FabMenuItemMetrics {
  readonly height: number
  readonly iconSize: number
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly iconLabelSpace: number
  readonly betweenSpace: number
  readonly shape: CornerToken | 'full'
  readonly labelType: TextStyle
  readonly elevation: ElevationRow
}

export function fabMenuItemMetrics(
  tokens: ComponentTokenTree<FabMenuTokenContract>,
): FabMenuItemMetrics {
  const row = tokens.menuItem
  return {
    height: row.container.height(),
    iconSize: row.icon.size(),
    leadingSpace: row.leadingSpace(),
    trailingSpace: row.trailingSpace(),
    iconLabelSpace: row.iconLabelSpace(),
    betweenSpace: row.betweenSpace(),
    shape: row.container.shape(),
    labelType: row.labelText.type(),
    elevation: row.container.elevation(),
  }
}
