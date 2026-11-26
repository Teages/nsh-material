/**
 * `md.comp.button.*`: the five variant colour tables (with their toggle sets) and the five
 * Expressive size rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/BaselineButtonTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/ToggleButton.kt
 *
 * NOTE: where the hub and androidx disagree the hub wins — disabled content is
 * on-surface @0.38 (androidx: on-surface-variant), the text label is primary
 * (androidx: on-surface-variant), the outlined border is outline-variant. Every
 * disabled container fills on-surface @0.10, the outlined and text sets included
 * (androidx: both disabled containers stay transparent). A selected outlined
 * toggle fills inverse-surface and drops its border. The `focus.indicator.*`
 * rows (secondary on the `md.sys.state.focus-indicator.*` lengths) are printed
 * by the hub's deprecated `<variant>-button` sets only — its current
 * `<variant>.focused.*` rows publish no indicator.
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ButtonTokenContract } from './tokens-contracts'
import { variantFor } from './tokens-rows'
import { sizeTokens } from './tokens-sizes'

const FILLED = {
  container: 'primary',
  labelText: 'onPrimary',
  icon: 'onPrimary',
  stateLayer: 'onPrimary',
  outline: null,
} as const
const FILLED_UNSELECTED = {
  container: 'surfaceContainer',
  labelText: 'onSurfaceVariant',
  icon: 'onSurfaceVariant',
  stateLayer: 'onSurfaceVariant',
  outline: null,
} as const
const TONAL = {
  container: 'secondaryContainer',
  labelText: 'onSecondaryContainer',
  icon: 'onSecondaryContainer',
  stateLayer: 'onSecondaryContainer',
  outline: null,
} as const
const TONAL_SELECTED = {
  container: 'secondary',
  labelText: 'onSecondary',
  icon: 'onSecondary',
  stateLayer: 'onSecondary',
  outline: null,
} as const
const ELEVATED = {
  container: 'surfaceContainerLow',
  labelText: 'primary',
  icon: 'primary',
  stateLayer: 'primary',
  outline: null,
} as const
const ELEVATED_SELECTED = {
  container: 'primary',
  labelText: 'onPrimary',
  icon: 'onPrimary',
  stateLayer: 'onPrimary',
  outline: null,
} as const
const OUTLINED = {
  container: null,
  labelText: 'onSurfaceVariant',
  icon: 'onSurfaceVariant',
  stateLayer: 'onSurfaceVariant',
  outline: 'outlineVariant',
} as const
const OUTLINED_SELECTED = {
  container: 'inverseSurface',
  labelText: 'inverseOnSurface',
  icon: 'inverseOnSurface',
  stateLayer: 'inverseOnSurface',
  outline: null,
} as const
const TEXT = {
  container: null,
  labelText: 'primary',
  icon: 'primary',
  stateLayer: 'primary',
  outline: null,
} as const

export const BUTTON_TOKENS: ComponentDefaults<ButtonTokenContract> = {
  xsmall: sizeTokens('xs'),
  small: sizeTokens('sm'),
  medium: sizeTokens('md'),
  large: sizeTokens('lg'),
  xlarge: sizeTokens('xl'),
  filled: variantFor(
    'filled',
    { ...FILLED, elevation: 'level0' },
    { ...FILLED_UNSELECTED, elevation: 'level0' },
    { ...FILLED, elevation: 'level0' },
  ),
  tonal: variantFor(
    'tonal',
    { ...TONAL, elevation: 'level0' },
    { ...TONAL, elevation: 'level0' },
    { ...TONAL_SELECTED, elevation: 'level0' },
  ),
  elevated: variantFor(
    'elevated',
    { ...ELEVATED, elevation: 'level1' },
    { ...ELEVATED, elevation: 'level1' },
    { ...ELEVATED_SELECTED, elevation: 'level1' },
  ),
  outlined: variantFor(
    'outlined',
    { ...OUTLINED, elevation: 'level0' },
    { ...OUTLINED, elevation: 'level0' },
    { ...OUTLINED_SELECTED, elevation: 'level0' },
  ),
  // NOTE: the hub publishes no toggle text button; the rows keep the tree's
  // shape uniform and `toggle.on` is false.
  text: variantFor(
    'text',
    { ...TEXT, elevation: 'level0' },
    { ...TEXT, elevation: 'level0' },
    { ...TEXT, elevation: 'level0' },
  ),
}
