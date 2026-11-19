/**
 * The navigation drawer's token CONTRACTS: the container sets, the destination rows' selection and
 * interaction leaves, the label/headline typography, the focus ring and the scrim, as the public
 * value types the renderer reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'

/** The hub's `md.comp.navigation-drawer` camelCased: the `comp.navigationDrawer` key and address. */
export const NAVIGATION_DRAWER_TOKEN_NAME = 'navigationDrawer'

/** A hub TYPOGRAPHY row: its five columns plus the derived `type` aggregate. */
export interface NavigationDrawerLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/** The set-root interaction-state opacity row, printed ONCE for both selection states. */
export interface NavigationDrawerStateLayerTokenContract {
  readonly stateLayer: {
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number
  }
}

/** One interaction row's state-layer color: the `blend`/`withAlpha` and ripple input. */
export interface NavigationDrawerStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor }
}

/**
 * One interaction row: its state layer plus the hub's content rows
 * (`<state>.{icon,label-text}.color`) — live leaves, not deprecated baseline rows.
 */
export interface NavigationDrawerInteractionRowTokenContract
  extends NavigationDrawerStateLayerColorTokenContract {
  /** Static: the Icon paint for this interaction state. */
  readonly icon: { readonly color: StaticColor }
  /** Animatable: the Text `color` for this interaction state. */
  readonly labelText: { readonly color: AnimatedColor }
}

/** The three interaction rows of one selection state (opacities live at the set root). */
export interface NavigationDrawerInteractionTokenContract {
  readonly hover: NavigationDrawerInteractionRowTokenContract
  readonly focus: NavigationDrawerInteractionRowTokenContract
  readonly pressed: NavigationDrawerInteractionRowTokenContract
}

export interface NavigationDrawerContainerSetTokenContract {
  readonly color: AnimatedColor
  readonly elevation: ElevationRow
}

/**
 * The hub's `focus.indicator.*` ring. `null` thickness/offset = the unpublished
 * sys rows, and the renderer falls back to the specs.md 3dp / −3dp ring.
 */
export interface NavigationDrawerFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly offset: number | null
}

/** `md.comp.navigationDrawer.*` — the navigation drawer's PUBLIC value contract. */
export interface NavigationDrawerTokenContract {
  readonly container: {
    readonly width: number
    /** The hub's `container.height` LENGTH row ("100 percent"). */
    readonly height: string
    /** The hub's `container.shape` = `corner.large.end`: the `large` corner on the END corners. */
    readonly shape: CornerToken
  }
  readonly standard: { readonly container: NavigationDrawerContainerSetTokenContract }
  readonly modal: { readonly container: NavigationDrawerContainerSetTokenContract }
  readonly icon: { readonly size: number }
  readonly activeIndicator: {
    readonly color: StaticColor
    readonly height: number
    readonly width: number
    /** `corner.full` is container-relative, so shape carries the `CornerToken | "full"` union. */
    readonly shape: CornerToken | 'full'
  }
  /** The hub's `label-text.*` TYPOGRAPHY row (label-large). */
  readonly labelText: NavigationDrawerLabelTextTokenContract
  readonly active: {
    readonly labelText: {
      readonly color: AnimatedColor
      /** The hub's `active.label-text.weight` = `label-large.weight.prominent`. */
      readonly weight: NonNullable<TextStyle['fontWeight']>
    }
    readonly icon: { readonly color: StaticColor }
  } & NavigationDrawerInteractionTokenContract
  readonly inactive: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly icon: { readonly color: StaticColor }
  } & NavigationDrawerInteractionTokenContract
  /** The set-root opacity rows (one per interaction state; both selections read them). */
  readonly hover: NavigationDrawerStateLayerTokenContract
  readonly focus: NavigationDrawerStateLayerTokenContract & {
    readonly indicator: NavigationDrawerFocusIndicatorTokenContract
  }
  readonly pressed: NavigationDrawerStateLayerTokenContract
  /** The hub's `headline.*` rows: the title-small TYPOGRAPHY row plus its color. */
  readonly headline: NavigationDrawerLabelTextTokenContract & {
    readonly color: AnimatedColor
  }
  /** NOTE: the hub's scrim rows are deprecated; androidx's ScrimDefaults is scrim @ 0.32. */
  readonly scrim: { readonly color: StaticColor, readonly opacity: number }
}
