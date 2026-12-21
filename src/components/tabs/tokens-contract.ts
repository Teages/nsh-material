/**
 * The Tabs family's public token contracts: the two navigation-tab sets' shapes, the label-text,
 * icon, state-layer and focus-indicator rows they share, and the combined handle both are
 * addressed through.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TextStyle } from 'nsh'

import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'

/** The hub's five TYPOGRAPHY columns plus the derived aggregate they define. */
export interface NavigationTabLabelTextContract {
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/** The hub's `focus.indicator.*` rows; a `null` thickness/offset draws no ring. */
export interface NavigationTabFocusIndicatorContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** One selection state's label-text rows (primary nests them under `withLabelText.<state>`). */
export interface NavigationTabLabelStateContract {
  readonly labelText: { readonly color: StaticColor }
  readonly hover: { readonly labelText: { readonly color: StaticColor } }
  readonly focus: { readonly labelText: { readonly color: StaticColor } }
  readonly pressed: { readonly labelText: { readonly color: StaticColor } }
}

/** One selection state's icon rows (primary nests them under `withIcon.<state>`). */
export interface NavigationTabIconStateContract {
  readonly icon: { readonly color: StaticColor }
  readonly hover: { readonly icon: { readonly color: StaticColor } }
  readonly focus: { readonly icon: { readonly color: StaticColor } }
  readonly pressed: { readonly icon: { readonly color: StaticColor } }
}

/** One interaction row's state layer: color and the sys opacity row. */
export interface NavigationTabStateLayerContract {
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
}

/** The `md.comp.primaryNavigationTab.*` token set — the PRIMARY tabs' PUBLIC value contract. */
export interface PrimaryNavigationTabTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly shape: number
    readonly height: number
    readonly elevation: ElevationRow
  }
  readonly withIconAndLabelText: { readonly container: { readonly height: number } }
  readonly withLabelText: {
    readonly labelText: NavigationTabLabelTextContract
    readonly active: NavigationTabLabelStateContract
    readonly inactive: NavigationTabLabelStateContract
  }
  readonly withIcon: {
    readonly icon: { readonly size: number }
    readonly active: NavigationTabIconStateContract
    readonly inactive: NavigationTabIconStateContract
  }
  readonly activeIndicator: {
    readonly color: AnimatedColor
    readonly height: number
    readonly shape: number
  }
  readonly active: {
    readonly hover: NavigationTabStateLayerContract
    readonly focus: NavigationTabStateLayerContract
    readonly pressed: NavigationTabStateLayerContract
  }
  readonly inactive: {
    readonly hover: NavigationTabStateLayerContract
    readonly focus: NavigationTabStateLayerContract
    readonly pressed: NavigationTabStateLayerContract
  }
  readonly focus: { readonly indicator: NavigationTabFocusIndicatorContract }
}

/**
 * The `md.comp.secondaryNavigationTab.*` token set. The set has no `with-label-text`
 * prefix, no indicator shape row and one interaction row set for both selection states.
 */
export interface SecondaryNavigationTabTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly shape: number
    readonly height: number
    readonly elevation: ElevationRow
  }
  /**
   * COMPONENT EXTENSION: the hub's measurements table gives an icon-and-label tab 64dp, but
   * the secondary set publishes no height row for that composition (mirrors primary).
   */
  readonly withIconAndLabelText: { readonly container: { readonly height: number } }
  readonly labelText: NavigationTabLabelTextContract
  readonly active: { readonly labelText: { readonly color: StaticColor } }
  readonly inactive: { readonly labelText: { readonly color: StaticColor } }
  readonly withIcon: {
    readonly icon: { readonly size: number }
    readonly active: { readonly icon: { readonly color: StaticColor } }
    readonly inactive: { readonly icon: { readonly color: StaticColor } }
    readonly hover: { readonly icon: { readonly color: StaticColor } }
    readonly focus: { readonly icon: { readonly color: StaticColor } }
    readonly pressed: { readonly icon: { readonly color: StaticColor } }
  }
  readonly activeIndicator: { readonly color: AnimatedColor, readonly height: number }
  readonly hover: {
    readonly labelText: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  }
  readonly focus: {
    readonly labelText: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    readonly indicator: NavigationTabFocusIndicatorContract
  }
  readonly pressed: {
    readonly labelText: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  }
}

/** Both definitions under one handle (the two override addresses stay separate). */
export interface TabsTokenContract {
  readonly primary: PrimaryNavigationTabTokenContract
  readonly secondary: SecondaryNavigationTabTokenContract
}
