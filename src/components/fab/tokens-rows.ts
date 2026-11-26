/**
 * The FAB family's component-token row builders: one colorway's container/content/state rows and
 * the disabled pair behind the two trees.
 *
 * NOTE: the API's `variant` names predate the Expressive split: `primary` /
 * `secondary` / `tertiary` are the hub's `*-container` sets, `surface` the
 * baseline set, `*Tone` the plain tone sets. No FAB set publishes disabled
 * rows, so those are the md.sys.state derivations (on-surface @0.12 / @0.38).
 * No `md.comp.extended-fab.surface` set exists either: a labeled surface FAB
 * keeps `comp.fab.surface` and uses its `icon.color` for the label.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ElevationLevel, RoleName } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  ExtendedFabColorwayTokenContract,
  ExtendedFabInteractionTokenContract,
  FabSpecColorwayTokenContract,
  FabSpecInteractionTokenContract,
  FabSurfaceColorwayTokenContract,
} from './tokens-contracts'
import { withAlpha } from '../../foundation/style'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The disabled pair every colorway shares (md.sys.state defaults; see the header). */
const DISABLED_CONTAINER = derive(md => withAlpha(md.sys.color.onSurface(), 0.12))
const DISABLED_CONTENT = derive(md => withAlpha(md.sys.color.onSurface(), 0.38))

export function interaction(
  content: RoleName,
  state: 'hover' | 'focus' | 'pressed',
  level: ElevationLevel,
): ComponentDefaults<FabSpecInteractionTokenContract> {
  return {
    container: {
      elevation: elevationRef(level),
    },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: {
      color: colorRef(content),
    },
  }
}

/** One `md.comp.fab` color set (hub States: the state layer color is the icon color). */
export function colorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabSpecColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level3'),
    },
    icon: {
      color: colorRef(content),
    },
    // The FAB sets keep the hover elevation (L3 → L4); focus/pressed stay L3.
    hovered: interaction(content, 'hover', 'level4'),
    focused: interaction(content, 'focus', 'level3'),
    pressed: interaction(content, 'pressed', 'level3'),
    disabledContainer: DISABLED_CONTAINER,
    disabledContent: DISABLED_CONTENT,
  }
}

export function surfaceColorway(): ComponentDefaults<FabSurfaceColorwayTokenContract> {
  return {
    ...colorway('surfaceContainerHigh', 'primary'),
    focus: {
      indicator: {
        color: colorRef('secondary'),
        thickness: (md: BaseTheme) => md.sys.state.focusIndicator.thickness,
        outline: {
          offset: (md: BaseTheme) => md.sys.state.focusIndicator.outerOffset,
        },
      },
    },
  }
}

export function extendedInteraction(
  content: RoleName,
  state: 'hover' | 'focus' | 'pressed',
  level: ElevationLevel,
): ComponentDefaults<ExtendedFabInteractionTokenContract> {
  return {
    container: {
      elevation: elevationRef(level),
    },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    labelText: {
      color: colorRef(content),
    },
    icon: {
      color: colorRef(content),
    },
  }
}

/** One applied `md.comp.extended-fab.<…-container>` color set (20 rows). */
export function extendedColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<ExtendedFabColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level3'),
    },
    labelText: {
      color: colorRef(content),
    },
    icon: {
      color: colorRef(content),
    },
    hovered: extendedInteraction(content, 'hover', 'level4'),
    focused: extendedInteraction(content, 'focus', 'level3'),
    pressed: extendedInteraction(content, 'pressed', 'level3'),
  }
}
