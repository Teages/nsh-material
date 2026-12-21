/**
 * `AnimatedFab`'s reactive read model: the interaction signals, the morph progress and the reads
 * over props and the regular size/colorway rows they are combined with. Placement stays out: the
 * canvas layer and the root box call `./layout` and `./shapes` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/
 *   {specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { FabSpecTokenContract } from './tokens-contracts'
import type { AnimatedFabProps } from './types'

import { computed, createAnimatedValue } from 'nsh'
import { shadowBleed, shadowBleedGrid } from '../../foundation/style'
import { fabColorSources, layerBackground, parseShadowLayers, rowShadow } from './colors'
import { createFabInteraction } from './interaction'

export function createAnimatedFabModel(
  props: AnimatedFabProps,
  tokens: ComponentTokenTree<FabSpecTokenContract>,
) {
  const { hovered, focused, down, state } = createFabInteraction()
  // The morph progress: 0 = circle, 1 = cookie. One spring per flip, critically
  // damped, so it never overshoots an endpoint.
  const morph = createAnimatedValue(0)

  const colors = () =>
    fabColorSources(tokens, null, props.variant ?? 'primary', false)
  /** The interaction row's flat state-layer composite. */
  const layer = (name: 'hovered' | 'focused' | 'pressed'): string =>
    layerBackground(
      colors().container.color(),
      colors()[name].stateLayer.color(),
      colors()[name].stateLayer.opacity(),
    )
  /** Canvas fill: the container, or the flat state layer while interacting. */
  const fillColor = () => {
    if (props.disabled)
      return colors().disabledContainer()
    const current = state()
    if (current === 'rest')
      return colors().container.color()
    return layer(current)
  }
  const contentColor = () => {
    if (props.disabled)
      return colors().disabledContent()
    const current = state()
    return current === 'rest'
      ? colors().icon.color()
      : colors()[current].icon.color()
  }
  /**
   * The CURRENT interaction state's elevation row as parsed canvas shadow
   * layers (re-tinted with the set's shadow colour); disabled draws none.
   */
  const shadowLayers = () => {
    if (props.disabled)
      return []
    const rows = colors()
    const current = state()
    const elevation = current === 'rest'
      ? rows.container.elevation()
      : rows[current].container.elevation()
    return parseShadowLayers(
      rowShadow(elevation, rows.container.shadowColor()).boxShadow ?? null,
    )
  }
  /**
   * The canvas padding that keeps every interaction row's shadow penumbra on
   * the canvas, on the 4dp grid. Taking the max across states keeps the box
   * stable while hover/focus/press changes the elevation row.
   */
  const shadowPad = () => {
    const rows = colors()
    const bleed = Math.max(
      ...[
        rows.container,
        rows.hovered.container,
        rows.focused.container,
        rows.pressed.container,
      ].map(row =>
        shadowBleed(rowShadow(row.elevation(), rows.container.shadowColor()).boxShadow ?? null).max,
      ),
    )
    return shadowBleedGrid(bleed)
  }
  /**
   * Circle rests on an opaque circular background so the elevation reads like the
   * other FABs; the cookie keeps the view transparent, or the bites get painted.
   */
  const shapeBackground = (color: string) =>
    props.shape === 'cookie'
      ? 'transparent'
      : color
  // The Expressive recommended tier (the 56dp regular FAB) pins the footprint.
  const size = computed(() => ({
    height: tokens.container.height(),
    width: tokens.container.width(),
    iconSize: tokens.icon.size(),
  }))
  const tooltipLabel = () => {
    const name = props.accessibilityLabel
    return name != null && name !== ''
      ? name
      : undefined
  }

  return {
    props,
    hovered,
    focused,
    down,
    state,
    morph,
    colors,
    layer,
    shadowLayers,
    shadowPad,
    fillColor,
    contentColor,
    shapeBackground,
    size,
    tooltipLabel,
  }
}

export type AnimatedFabModel = ReturnType<typeof createAnimatedFabModel>
