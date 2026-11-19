/**
 * The toolbar's resolved color rows: one configuration + selection/disabled state folded into what a
 * renderer paints (container, content, label, state layers, ripple), plus the standalone hover ink.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DockedToolbar.kt,FloatingToolbar.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {DockedToolbarTokens.kt,FloatingToolbarTokens.kt}
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { STATE_KEY } from './tokens-colors'
import type { ToolbarColorSetTokenContract } from './tokens-contract'

import { stateLayerBackground, withAlpha } from '../../foundation/style'

/**
 * The interaction a toolbar item resolves its CONTENT rows for (`rest` reads the
 * selection's resting rows), so an override of e.g. `standard.hovered.labelText.color`
 * reaches the exact Icon/Text that state paints.
 */
export type ToolbarItemInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

/** The resolved colors of one toolbar item row, i.e. what a renderer paints. */
export interface ToolbarResolvedItemColors {
  /** The item's fill for its selection state (no disabled override). */
  readonly container: string
  /** The icon paint for the live interaction (disabled: on-surface @0.38). */
  readonly content: string
  /** The label-text color for the live interaction (disabled: on-surface @0.38). */
  readonly label: string
  /** The pressed state-layer color (the ripple ink). */
  readonly stateLayer: string
  readonly hoverBackground: string
  readonly focusBackground: string
  /** The pressed layer at its own opacity (the Android ripple color). */
  readonly ripple: string
}

export type ToolbarColorSetTree = ComponentTokenTree<ToolbarColorSetTokenContract>

/**
 * Resolves one color configuration for a selection/disabled state. Exported for the
 * renderers and the fixtures alike; pure reads, so call it inside JSX/computed.
 */
export function resolveToolbarItemColors(
  set: ToolbarColorSetTree,
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose content rows paint (default `rest`). */
    interaction?: ToolbarItemInteraction
  } = {},
): ToolbarResolvedItemColors {
  const selected = state.selected ?? false
  const interaction = state.interaction ?? 'rest'
  // The hub prints the interaction rows PER SELECTION STATE, while each state's
  // OPACITY row is shared (not `selected.`-prefixed): color from one, alpha from the other.
  const layerColor = (row: keyof typeof STATE_KEY) =>
    selected
      ? set.selected[row].stateLayer.color()
      : set[row].stateLayer.color()
  const layerOpacity = (row: keyof typeof STATE_KEY) => set[row].stateLayer.opacity()
  const container = selected
    ? set.selected.button.container.color()
    : set.button.container.color()
  const contentRow
    = interaction === 'rest'
      ? null
      : selected
        ? set.selected[interaction]
        : set[interaction]
  const icon = contentRow
    ? contentRow.icon.color()
    : selected
      ? set.selected.icon.color()
      : set.icon.color()
  const label = contentRow
    ? contentRow.labelText.color()
    : selected
      ? set.selected.labelText.color()
      : set.labelText.color()
  const hoverBackground = stateLayerBackground(
    container,
    layerColor('hovered'),
    layerOpacity('hovered'),
  )
  const focusBackground = stateLayerBackground(
    container,
    layerColor('focused'),
    layerOpacity('focused'),
  )
  const pressedColor = layerColor('pressed')
  const ripple = withAlpha(pressedColor, layerOpacity('pressed'))
  if (state.disabled) {
    return {
      container,
      // The disabled rows split color + opacity; compose them here so an
      // override of either leaf reaches the painted value.
      content: withAlpha(set.disabled.icon.color(), set.disabled.icon.opacity()),
      label: withAlpha(set.disabled.labelText.color(), set.disabled.labelText.opacity()),
      stateLayer: pressedColor,
      hoverBackground,
      focusBackground,
      ripple,
    }
  }
  return {
    container,
    content: icon,
    label,
    stateLayer: pressedColor,
    hoverBackground,
    focusBackground,
    ripple,
  }
}

/**
 * The hover state layer as its own translucent ink. Painted as a child, not a
 * `hoverStyle` fill: the background-colour transition would otherwise ease the
 * layer in, and a quick hover reads as no change.
 */
export function toolbarHoverInk(set: ToolbarColorSetTree, selected: boolean): string {
  const color = selected
    ? set.selected.hovered.stateLayer.color()
    : set.hovered.stateLayer.color()
  return withAlpha(color, set.hovered.stateLayer.opacity())
}
