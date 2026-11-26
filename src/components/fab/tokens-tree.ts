/**
 * The FAB family's two component-token trees (`comp.fab.*`, `comp.extendedFab.*`), assembled from
 * `./tokens-rows`' per-colorway builders.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { TypeRole } from '../../foundation/token/keys'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from './tokens-contracts'
import { columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { colorway, extendedColorway, surfaceColorway } from './tokens-rows'

const SMALL_LABEL_COLUMNS = columnsAt('small', 'labelText')
const MEDIUM_LABEL_COLUMNS = columnsAt('medium', 'labelText')
const LARGE_LABEL_COLUMNS = columnsAt('large', 'labelText')

/** `label-text` roles: small = title-medium, medium = title-large, large = headline-small. */
const SMALL_LABEL_ROLE: TypeRole = 'titleMedium'
const MEDIUM_LABEL_ROLE: TypeRole = 'titleLarge'
const LARGE_LABEL_ROLE: TypeRole = 'headlineSmall'

export const FAB_SPEC_TOKENS: ComponentDefaults<FabSpecTokenContract> = {
  container: { height: 56, width: 56, shape: 'large' },
  icon: { size: 24 },
  // The hub omits a small token set ("still available, but no longer
  // recommended"): 40/40/24 and CornerMedium come from pinned
  // FabSmallTokens.kt, which supplies the shape row the hub never publishes.
  small: {
    container: { height: 40, width: 40, shape: 'medium' },
    icon: { size: 24 },
  },
  // FabMediumTokens.kt has its shape line commented out, so the hub row
  // supplies corner.large-increased (20dp).
  medium: {
    container: { height: 80, width: 80, shape: 'largeIncreased' },
    icon: { size: 28 },
  },
  large: {
    container: { height: 96, width: 96, shape: 'extraLarge' },
    icon: { size: 36 },
  },
  primary: colorway('primary', 'onPrimary'),
  secondary: colorway('secondary', 'onSecondary'),
  tertiary: colorway('tertiary', 'onTertiary'),
  primaryContainer: colorway('primaryContainer', 'onPrimaryContainer'),
  secondaryContainer: colorway('secondaryContainer', 'onSecondaryContainer'),
  tertiaryContainer: colorway('tertiaryContainer', 'onTertiaryContainer'),
  // The baseline style; its icon.color is primary.
  surface: surfaceColorway(),
}

export const EXTENDED_FAB_TOKENS: ComponentDefaults<ExtendedFabTokenContract> = {
  small: {
    container: { height: 56, shape: 'large' },
    icon: { size: 24 },
    leadingSpace: 16,
    iconLabelSpace: 8,
    trailingSpace: 16,
    labelText: typescaleColumns(SMALL_LABEL_ROLE, SMALL_LABEL_COLUMNS),
  },
  // ExtendedFabMediumTokens.kt has its shape line commented out, so the hub row
  // supplies it; androidx's icon-label space is 16 while the page publishes 12,
  // and the page wins.
  medium: {
    container: { height: 80, shape: 'largeIncreased' },
    icon: { size: 28 },
    leadingSpace: 26,
    iconLabelSpace: 12,
    trailingSpace: 26,
    labelText: typescaleColumns(MEDIUM_LABEL_ROLE, MEDIUM_LABEL_COLUMNS),
  },
  large: {
    container: { height: 96, shape: 'extraLarge' },
    icon: { size: 36 },
    leadingSpace: 28,
    iconLabelSpace: 16,
    trailingSpace: 28,
    labelText: typescaleColumns(LARGE_LABEL_ROLE, LARGE_LABEL_COLUMNS),
  },
  primary: extendedColorway('primary', 'onPrimary'),
  secondary: extendedColorway('secondary', 'onSecondary'),
  tertiary: extendedColorway('tertiary', 'onTertiary'),
  primaryContainer: extendedColorway('primaryContainer', 'onPrimaryContainer'),
  secondaryContainer: extendedColorway('secondaryContainer', 'onSecondaryContainer'),
  tertiaryContainer: extendedColorway('tertiaryContainer', 'onTertiaryContainer'),
}
