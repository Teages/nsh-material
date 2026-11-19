/**
 * Radio's pure resolvers over its component tokens: every colour a state paints, read from
 * `md.comp.radio-button.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RadioTokenContract } from './tokens'
import { withAlpha } from '../../foundation/style'

export interface RadioColorsState {
  selected?: boolean
  disabled?: boolean
  /** The active interaction row whose icon color paints the glyph (pressed > focus > hover). */
  interaction?: 'hover' | 'focus' | 'pressed'
}

export interface RadioColors {
  /** The glyph color (ring + dot), or on-surface @0.38 while disabled. */
  icon: AnimatedColor
  /** The dot's color — equals `icon`; spelled out for probe clarity. */
  dot: AnimatedColor
  hoverLayer: string
  focusLayer: string
  /** The pressed state-layer BASE color (no alpha): the ink and ripple input. */
  pressedBase: string
  pressedRipple: string
  label: AnimatedColor
}

/**
 * The radio's colors for a state, read from `md.comp.radio-button.*` (`tokens`
 * defaults to the nearest theme's tree). Exported for the headless probes, which
 * only verify the resolver's values and reactivity.
 */
export function radioColors(
  state: RadioColorsState = {},
  tokens: ComponentTokenTree<RadioTokenContract>,
): RadioColors {
  const selected = state.selected ?? false
  const set = selected ? tokens.selected : tokens.unselected
  let icon: AnimatedColor
  if (state.disabled) {
    const disabled = selected ? tokens.disabled.selected : tokens.disabled.unselected
    // The hub splits the disabled row into color + opacity.
    icon = withAlpha(disabled.icon.color(), disabled.icon.opacity())
  }
  else {
    icon = state.interaction === undefined
      ? set.icon.color()
      : set[state.interaction].icon.color()
  }
  return {
    icon,
    dot: icon,
    // Each interaction row carries its layer color and its own sys opacity row.
    hoverLayer: withAlpha(set.hover.stateLayer.color(), set.hover.stateLayer.opacity()),
    focusLayer: withAlpha(set.focus.stateLayer.color(), set.focus.stateLayer.opacity()),
    pressedBase: set.pressed.stateLayer.color(),
    pressedRipple: withAlpha(
      set.pressed.stateLayer.color(),
      set.pressed.stateLayer.opacity(),
    ),
    label: tokens.label(),
  }
}
