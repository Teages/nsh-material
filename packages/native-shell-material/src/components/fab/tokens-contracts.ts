/**
 * The FAB family's component-token contracts: the hub's two namespaces
 * (`md.comp.fab.*` → `comp.fab.*`, `md.comp.extended-fab.*` → `comp.extendedFab.*`),
 * their size/variant names and the API variant → hub-set table.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type { StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'

export const FAB_SPEC_TOKEN_NAME = 'fab'

export const EXTENDED_FAB_TOKEN_NAME = 'extendedFab'

/**
 * The public `size` prop's rows. Icon-only: small 40 / regular 56 / medium 80 /
 * large 96. Labeled: small 56 / medium 80 / large 96, with `regular` and the
 * deprecated `extended` aliasing the 56dp labeled small form.
 */
export type FabSizeToken = 'small' | 'regular' | 'medium' | 'large' | 'extended'

export type FabVariantToken
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'surface'
    | 'primaryTone'
    | 'secondaryTone'
    | 'tertiaryTone'

export type FabColorSetName
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'primaryContainer'
    | 'secondaryContainer'
    | 'tertiaryContainer'
    | 'surface'

/** The API `variant` value → the hub set it means (legacy names keep their tonal meaning). */
export const FAB_COLOR_SET: Record<FabVariantToken, FabColorSetName> = {
  primary: 'primaryContainer',
  secondary: 'secondaryContainer',
  tertiary: 'tertiaryContainer',
  surface: 'surface',
  primaryTone: 'primary',
  secondaryTone: 'secondary',
  tertiaryTone: 'tertiary',
}

export interface FabSpecInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
}

/**
 * The baseline surface set's focus-indicator rows. `thickness`/`offset` are the
 * sys `null` rows (no pinned snapshot publishes a number), so `null` means "no
 * ring" while a theme assignment is still consumed.
 */
export interface FabSpecFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

export interface FabSpecColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** Hub `container.shadow-color` (md.sys.color.shadow, the color the elevation strings bake in). */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  readonly icon: { readonly color: StaticColor }
  readonly hovered: FabSpecInteractionTokenContract
  readonly focused: FabSpecInteractionTokenContract
  readonly pressed: FabSpecInteractionTokenContract
  /** Delta (no hub row): on-surface @0.12 — md.sys.state default. */
  readonly disabledContainer: StaticColor
  /** Delta (no hub row): on-surface @0.38 — md.sys.state default. */
  readonly disabledContent: StaticColor
  /** Only the baseline surface set publishes these rows. */
  readonly focus?: { readonly indicator: FabSpecFocusIndicatorTokenContract }
}

/** The baseline surface set, which additionally publishes the `focus.indicator.*` rows. */
export interface FabSurfaceColorwayTokenContract extends FabSpecColorwayTokenContract {
  readonly focus: { readonly indicator: FabSpecFocusIndicatorTokenContract }
}

export interface FabSpecSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly width: number
    readonly shape: CornerToken
  }
  readonly icon: { readonly size: number }
}

export interface FabSpecTokenContract {
  /** `md.comp.fab.container.*` — the REGULAR 56dp set. */
  readonly container: { height: number, width: number, shape: CornerToken }
  readonly icon: { size: number }
  /** `md.comp.fab.small.*` — the unpublished 40dp set (androidx pinned). */
  readonly small: FabSpecSizeTokenContract
  readonly medium: FabSpecSizeTokenContract
  readonly large: FabSpecSizeTokenContract
  readonly primary: FabSpecColorwayTokenContract
  readonly secondary: FabSpecColorwayTokenContract
  readonly tertiary: FabSpecColorwayTokenContract
  readonly primaryContainer: FabSpecColorwayTokenContract
  readonly secondaryContainer: FabSpecColorwayTokenContract
  readonly tertiaryContainer: FabSpecColorwayTokenContract
  readonly surface: FabSurfaceColorwayTokenContract
}

export interface ExtendedFabInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
}

export interface ExtendedFabColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** Hub `container.shadow-color` — see `FabSpecColorwayTokenContract`. */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  readonly hovered: ExtendedFabInteractionTokenContract
  readonly focused: ExtendedFabInteractionTokenContract
  readonly pressed: ExtendedFabInteractionTokenContract
}

export interface ExtendedFabLabelTextTokenContract {
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

export interface ExtendedFabSizeTokenContract {
  readonly container: { readonly height: number, readonly shape: CornerToken }
  readonly icon: { readonly size: number }
  readonly leadingSpace: number
  readonly iconLabelSpace: number
  readonly trailingSpace: number
  readonly labelText: ExtendedFabLabelTextTokenContract
}

export interface ExtendedFabTokenContract {
  readonly small: ExtendedFabSizeTokenContract
  readonly medium: ExtendedFabSizeTokenContract
  readonly large: ExtendedFabSizeTokenContract
  readonly primary: ExtendedFabColorwayTokenContract
  readonly secondary: ExtendedFabColorwayTokenContract
  readonly tertiary: ExtendedFabColorwayTokenContract
  readonly primaryContainer: ExtendedFabColorwayTokenContract
  readonly secondaryContainer: ExtendedFabColorwayTokenContract
  readonly tertiaryContainer: ExtendedFabColorwayTokenContract
}
