/**
 * The FAB menu anchor's colour resolvers: the FAB ↔ close-button colours, shadows and state-layer
 * opacities, over the `fabVariant` colorway and the two FAB trees.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FabMenuBaselineTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { FabVariant } from '../fab'
import type { ExtendedFabTokenContract, FabSpecTokenContract } from '../fab/tokens'
import type { FabMenuColors } from './colors'
import type { FabMenuTokenContract } from './tokens'
import { shadowWithColor } from '../../foundation/style'
import { fabColorSources } from '../fab/tokens'
import { fabMenuCloseSet } from './colors'

/**
 * The ANCHOR's colors for one state: closed = the `fabVariant` colorway (a
 * LABELED anchor reads comp.extendedFab), open = the close-button set,
 * disabled = the md.sys.state defaults. Both trees are REQUIRED so a caller
 * cannot observe a different value than the one painted.
 */
export function fabMenuAnchorColors(
  state: {
    open?: boolean
    disabled?: boolean
    variant?: FabVariant
    /** The closed anchor renders a label (the extended form). */
    labeled?: boolean
  },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  fabTokens: ComponentTokenTree<FabSpecTokenContract>,
  extendedFabTokens: ComponentTokenTree<ExtendedFabTokenContract>,
): FabMenuColors {
  const variant = state.variant ?? 'primary'
  const labeled = !state.open && state.labeled === true
  const colors = fabColorSources(fabTokens, extendedFabTokens, variant, labeled)
  // The close-button sets only exist for the three plain colorways, so
  // `surface` falls back to the primary set.
  const close = fabMenuCloseSet(tokens, variant)
  if (state.disabled) {
    return {
      container: tokens.disabled.containerColor(),
      content: tokens.disabled.contentColor(),
      stateLayer: state.open
        ? close.pressed.stateLayer.color()
        : colors.pressed.stateLayer.color(),
    }
  }
  if (state.open) {
    return {
      container: close.container.color(),
      content: close.icon.color(),
      stateLayer: close.pressed.stateLayer.color(),
    }
  }
  return {
    container: colors.container.color(),
    content: colors.icon.color(),
    stateLayer: colors.pressed.stateLayer.color(),
    ...(labeled
      ? {
          label: colors.label.color(),
        }
      : {}),
  }
}

/** The anchor's rest/hover shadow: the fab tree's rows closed, the close-button set's open. */
export function fabMenuAnchorShadow(
  state: { open?: boolean, variant?: FabVariant, labeled?: boolean },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  fabTokens: ComponentTokenTree<FabSpecTokenContract>,
  extendedFabTokens: ComponentTokenTree<ExtendedFabTokenContract>,
): { rest: string | null, hover: string | null } {
  if (state.open) {
    const set = fabMenuCloseSet(tokens, state.variant)
    return {
      // The color set only publishes the interaction elevations; REST is the common set's (L3).
      rest: shadowWithColor(
        tokens.closeButton.container.elevation().boxShadow,
        set.container.shadowColor(),
      ),
      hover: shadowWithColor(
        set.hovered.container.elevation().boxShadow,
        set.container.shadowColor(),
      ),
    }
  }
  const colors = fabColorSources(
    fabTokens,
    extendedFabTokens,
    state.variant ?? 'primary',
    state.labeled === true,
  )
  return {
    rest: shadowWithColor(
      colors.container.elevation().boxShadow,
      colors.container.shadowColor(),
    ),
    hover: shadowWithColor(
      colors.hovered.container.elevation().boxShadow,
      colors.container.shadowColor(),
    ),
  }
}

/** One anchor interaction-state opacity: the open set's own sys row, the closed anchor the FAB set's. */
export function fabMenuAnchorLayerOpacity(
  state: 'hovered' | 'focused' | 'pressed',
  anchor: { open?: boolean, variant?: FabVariant, labeled?: boolean },
  tokens: ComponentTokenTree<FabMenuTokenContract>,
  fabTokens: ComponentTokenTree<FabSpecTokenContract>,
  extendedFabTokens: ComponentTokenTree<ExtendedFabTokenContract>,
): number {
  if (anchor.open) {
    return fabMenuCloseSet(tokens, anchor.variant)[state]
      .stateLayer
      .opacity()
  }
  return fabColorSources(
    fabTokens,
    extendedFabTokens,
    anchor.variant ?? 'primary',
    anchor.labeled === true,
  )[state].stateLayer.opacity()
}
