/**
 * The FAB family's colour resolvers: the color rows one rendered form reads, the hub's focus
 * indicator and its sys fallback, the interaction layer's flat composite and an elevation row's
 * re-tinted shadow channel.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ShadowLayer } from '../../foundation/style'
import type { ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { ExtendedFabTokenContract, FabSpecTokenContract, FabVariantToken } from './tokens-contracts'
import { blend, parseShadowLayers, shadowWithColor } from '../../foundation/style'
import { FAB_COLOR_SET } from './tokens-contracts'

export interface FabStateAccessors {
  readonly container: { readonly elevation: () => ElevationRow }
  readonly stateLayer: { readonly color: () => StaticColor, readonly opacity: () => number }
  readonly icon: { readonly color: () => StaticColor }
  readonly label: { readonly color: () => StaticColor }
}

export interface FabColorAccessors {
  readonly container: {
    readonly color: () => StaticColor
    readonly shadowColor: () => StaticColor
    readonly elevation: () => ElevationRow
  }
  readonly icon: { readonly color: () => StaticColor }
  readonly label: { readonly color: () => StaticColor }
  readonly hovered: FabStateAccessors
  readonly focused: FabStateAccessors
  readonly pressed: FabStateAccessors
  readonly disabledContainer: () => StaticColor
  readonly disabledContent: () => StaticColor
  /** The baseline surface set's focus indicator (the only set publishing it). */
  readonly focus: { readonly indicator: FabFocusIndicatorAccessors }
}

export interface FabFocusIndicatorAccessors {
  readonly color: () => StaticColor | undefined
  readonly thickness: () => number | null | undefined
  readonly outline: { readonly offset: () => number | null | undefined }
}

/**
 * The color rows one rendered form reads: an ICON-ONLY form `md.comp.fab.<set>`,
 * a LABELED form the separate `md.comp.extended-fab.<set>` rows, so an override
 * cannot leak between the two. The labeled surface form keeps `comp.fab.surface`.
 */
export function fabColorSources(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract> | null,
  variant: FabVariantToken,
  labeled: boolean,
): FabColorAccessors {
  const setName = FAB_COLOR_SET[variant]
  const base = fab[setName]
  const ext
    = labeled && setName !== 'surface' && extended !== null
      ? extended[setName]
      : null
  const container = ext === null
    ? base.container
    : ext.container
  const icon = ext === null
    ? base.icon
    : ext.icon
  const label = ext === null
    ? base.icon
    : ext.labelText
  const state = (name: 'hovered' | 'focused' | 'pressed'): FabStateAccessors => {
    if (ext === null) {
      const row = base[name]
      return {
        container: {
          elevation: () => row.container.elevation(),
        },
        stateLayer: {
          color: () => row.stateLayer.color(),
          opacity: () => row.stateLayer.opacity(),
        },
        icon: {
          color: () => row.icon.color(),
        },
        label: {
          color: () => row.icon.color(),
        },
      }
    }
    const row = ext[name]
    return {
      container: {
        elevation: () => row.container.elevation(),
      },
      stateLayer: {
        color: () => row.stateLayer.color(),
        opacity: () => row.stateLayer.opacity(),
      },
      icon: {
        color: () => row.icon.color(),
      },
      label: {
        color: () => row.labelText.color(),
      },
    }
  }
  return {
    container: {
      color: () => container.color(),
      shadowColor: () => container.shadowColor(),
      elevation: () => container.elevation(),
    },
    icon: {
      color: () => icon.color(),
    },
    label: {
      color: () => label.color(),
    },
    hovered: state('hovered'),
    focused: state('focused'),
    pressed: state('pressed'),
    disabledContainer: () => base.disabledContainer(),
    disabledContent: () => base.disabledContent(),
    focus: { indicator: base.focus.indicator },
  }
}

/** The focus style of the hub's `focus.indicator.*` rows. */
export function fabFocusIndicator(indicator: {
  readonly color: () => StaticColor | undefined
  readonly thickness: () => number | null | undefined
  readonly outline: { readonly offset: () => number | null | undefined }
}): ViewStyle {
  const thickness = indicator.thickness()
  const offset = indicator.outline.offset()
  if (
    thickness === null
    || thickness === undefined
    || offset === null
    || offset === undefined
  ) {
    return {}
  }
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The sys ring every FAB form draws when its set publishes no `focus.indicator` rows: only the
 * baseline `surface` set has them, so the other colorways, the labeled (Extended) form and the
 * Expressive `AnimatedFab` read the 3dp `secondary` ring 2dp outside here.
 */
export function fabSysFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** An elevation row's `boxShadow` channel, re-tinted with the set's `shadowColor`. */
export function rowShadow(row: ElevationRow, shadowColor: string): { boxShadow?: string } {
  const shadow = shadowWithColor(row.boxShadow, shadowColor)
  return shadow === null
    ? {}
    : { boxShadow: shadow }
}

/** One parsed `box-shadow` layer (a canvas draws it through its shadow properties). */
export type FabShadowLayer = ShadowLayer

export { parseShadowLayers }

/** The flat composite of the state layer over the container color (all FAB colorways are opaque). */
export function layerBackground(container: string, stateLayer: string, alpha: number): string {
  return blend(container, stateLayer, alpha)
}
