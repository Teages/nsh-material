/**
 * The FAB menu's shared colour channels: the variant → set tables, the item row's state colours,
 * and the two paints the anchor and the rows share.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FabMenuBaselineTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { FabVariant } from '../fab'
import type { FabMenuTokenContract } from './tokens'
import { blend, shadowWithColor } from '../../foundation/style'

/** fabVariant → the CLOSE-BUTTON color set (`surface` pairs with primary, the androidx default). */
const SET_FOR_VARIANT: Record<FabVariant, 'primary' | 'secondary' | 'tertiary'> = {
  primary: 'primary',
  secondary: 'secondary',
  tertiary: 'tertiary',
  surface: 'primary',
  primaryTone: 'primary',
  secondaryTone: 'secondary',
  tertiaryTone: 'tertiary',
}

/** fabVariant → the LIST-ITEM color set (`md.comp.fab-menu.<set>-container`). */
const LIST_SET_FOR_VARIANT: Record<
  FabVariant,
  'primaryContainer' | 'secondaryContainer' | 'tertiaryContainer'
> = {
  primary: 'primaryContainer',
  secondary: 'secondaryContainer',
  tertiary: 'tertiaryContainer',
  surface: 'primaryContainer',
  primaryTone: 'primaryContainer',
  secondaryTone: 'secondaryContainer',
  tertiaryTone: 'tertiaryContainer',
}

/**
 * Resolved colors for one element state: `stateLayer` is the PRESSED layer (the
 * ripple / the ink), `content` the icon color, `label` the `label-text.color` row.
 */
export interface FabMenuColors {
  container: string
  content: string
  stateLayer: string
  label?: string
}

/** The close-button set for a `fabVariant`; the sets only exist for the three plain colorways. */
export function fabMenuCloseSet(
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  variant?: FabVariant,
) {
  return tokens[SET_FOR_VARIANT[variant ?? 'primary']].closeButton
}

/** The list-item set for a `fabVariant` (`md.comp.fab-menu.<set>-container`). */
export function fabMenuItemSet(
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  variant?: FabVariant,
) {
  return tokens[LIST_SET_FOR_VARIANT[variant ?? 'primary']].listItem
}

/** An elevation row's `boxShadow` channel, re-tinted with the set's `shadowColor`. */
export function fabMenuRowShadow(row: ElevationRow, shadowColor: string): { boxShadow?: string } {
  const shadow = shadowWithColor(row.boxShadow, shadowColor)
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/** The flat state-layer composite over the opaque container (the hover/focus fill, the layer's colour). */
export function fabMenuLayer(
  colors: Pick<FabMenuColors, 'container' | 'stateLayer'>,
  alpha: number,
): string {
  return blend(colors.container, colors.stateLayer, alpha)
}

/** One ITEM row's colors: the set for the `fabVariant`, disabled = the md.sys.state defaults. */
export function fabMenuItemColors(
  state: {
    disabled?: boolean
    variant?: FabVariant
  },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
): FabMenuColors {
  const row = fabMenuItemSet(tokens, state.variant)
  if (state.disabled) {
    return {
      container: tokens.disabled.containerColor(),
      content: tokens.disabled.contentColor(),
      stateLayer: row.pressed.stateLayer.color(),
      label: tokens.disabled.contentColor(),
    }
  }
  return {
    container: row.container.color(),
    content: row.icon.color(),
    stateLayer: row.pressed.stateLayer.color(),
    label: row.labelText.color(),
  }
}
