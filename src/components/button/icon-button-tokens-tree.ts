/**
 * `md.comp.icon-button.*`: the four hub variants plus the component-owned `tinted`, and the five
 * hub size sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 *
 * NOTE: the hub publishes four colour styles, so `tinted` is component-owned
 * (the androidx tinted sample, primary-container pair). `standard` has no
 * container rows, and the outlined disabled border keeps full opacity
 * (androidx dims it). The `focus.indicator.*` rows ride every variant: the hub
 * prints them only on its deprecated filled, tonal and outlined icon-button sets.
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { IconButtonTokenContract } from './icon-button-tokens-contracts'
import { sizeTokens } from './icon-button-tokens-sizes'
import { variant } from './icon-button-tokens-variants'

const STANDARD = { container: null, icon: 'onSurfaceVariant', outline: null } as const
const FILLED = { container: 'primary', icon: 'onPrimary', outline: null } as const
const FILLED_UNSELECTED = { container: 'surfaceContainer', icon: 'onSurfaceVariant', outline: null } as const
const TONAL = { container: 'secondaryContainer', icon: 'onSecondaryContainer', outline: null } as const
const TONAL_SELECTED = { container: 'secondary', icon: 'onSecondary', outline: null } as const
const OUTLINED = { container: null, icon: 'onSurfaceVariant', outline: 'outlineVariant' } as const
const OUTLINED_SELECTED = { container: 'inverseSurface', icon: 'inverseOnSurface', outline: null } as const
const TINTED = { container: 'primaryContainer', icon: 'onPrimaryContainer', outline: null } as const

const DISABLED_CONTAINED = { container: 'onSurface', outline: null } as const
const DISABLED_TRANSPARENT = { container: null, outline: null } as const
const DISABLED_OUTLINED = { container: null, outline: 'outlineVariant' } as const

export const ICON_BUTTON_TOKENS: ComponentDefaults<IconButtonTokenContract> = {
  xsmall: sizeTokens('xsmall'),
  small: sizeTokens('small'),
  medium: sizeTokens('medium'),
  large: sizeTokens('large'),
  xlarge: sizeTokens('xlarge'),
  standard: variant(
    STANDARD,
    DISABLED_TRANSPARENT,
    { spec: STANDARD, disabled: DISABLED_TRANSPARENT },
    {
      spec: { container: null, icon: 'primary', outline: null },
      disabled: DISABLED_TRANSPARENT,
    },
  ),
  filled: variant(
    FILLED,
    DISABLED_CONTAINED,
    { spec: FILLED_UNSELECTED, disabled: DISABLED_CONTAINED },
    { spec: FILLED, disabled: DISABLED_CONTAINED },
  ),
  tonal: variant(
    TONAL,
    DISABLED_CONTAINED,
    { spec: TONAL, disabled: DISABLED_CONTAINED },
    { spec: TONAL_SELECTED, disabled: DISABLED_CONTAINED },
  ),
  outlined: variant(
    OUTLINED,
    DISABLED_OUTLINED,
    { spec: OUTLINED, disabled: DISABLED_OUTLINED },
    { spec: OUTLINED_SELECTED, disabled: DISABLED_CONTAINED },
  ),
  tinted: variant(
    TINTED,
    DISABLED_CONTAINED,
    { spec: TINTED, disabled: DISABLED_CONTAINED },
    { spec: FILLED, disabled: DISABLED_CONTAINED },
  ),
}
