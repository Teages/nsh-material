/**
 * RichTooltip's resolvers over its component tokens: the pill's container frame, the action's
 * per-state layers and label rows, the inline link's own label rows, and the keyboard focus ring
 * its rows share.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { PressedLayer } from '../../foundation/ripple'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { RichTooltipTokenContract } from './tokens'

import { shadowWithColor, stateLayerBackground } from '../../foundation/style'
import { cornerRadiusFrom } from '../../foundation/token/read'

// NOTE: a fixed stand-in for the hub's `richTooltipMaxWidth` (320dp) — an absolutely-positioned
// pill's auto width collapses to the anchor's box and wraps one word per line.
const PILL_WIDTH = 280
const PILL_PADDING_H = 16
const PILL_PADDING_TOP = 12
const PILL_PADDING_BOTTOM = 8

/** The pill's container frame: shape/elevation rows plus the 16/12/8 padding and the fixed width. */
export function richTooltipPillFrame(
  md: BaseTheme,
  tokens: ComponentTokenTree<RichTooltipTokenContract>,
): ViewStyle {
  const elevation = tokens.container.elevation()
  const boxShadow = shadowWithColor(elevation.boxShadow, tokens.container.shadowColor())
  return {
    width: PILL_WIDTH,
    paddingLeft: PILL_PADDING_H,
    paddingRight: PILL_PADDING_H,
    paddingTop: PILL_PADDING_TOP,
    paddingBottom: PILL_PADDING_BOTTOM,
    // 48 = the container min side for a `full` corner override.
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 48),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
  }
}

/**
 * NOTE: no rich-tooltip `focus.indicator` row exists; the ring reads the sys rows. Its rows
 * are Text buttons, which take the sys outer offset.
 */
export function richTooltipFocusRing(md: BaseTheme): ViewStyle {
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

/** The action row's three painted state layers over the pill's container color. */
export interface RichTooltipActionLayers {
  /** The press feedback's one layer: the action's pressed row. */
  pressed: PressedLayer
  hover: string
  focus: string
}

/**
 * Each composite reads its own per-state row, so a themed color or opacity reaches the paint.
 */
export function richTooltipActionLayers(
  tokens: ComponentTokenTree<RichTooltipTokenContract>,
): RichTooltipActionLayers {
  const container = tokens.container.color()
  const hover = tokens.action.hover.stateLayer
  const focus = tokens.action.focus.stateLayer
  const pressed = tokens.action.pressed.stateLayer
  return {
    pressed: {
      color: pressed.color(),
      opacity: pressed.opacity(),
    },
    hover: stateLayerBackground(container, hover.color(), hover.opacity()),
    focus: stateLayerBackground(container, focus.color(), focus.opacity()),
  }
}

/** The action row's edges: pressed outranks focus, focus outranks hover. */
export interface RichTooltipActionInteraction {
  hover: boolean
  focus: boolean
  pressed: boolean
}

/**
 * The action label's color row. NOTE: `Text` has no hover/focus style, so the four label color rows
 * resolve here, from the same edges that drive the layers (pressed > focused > hovered > rest).
 */
export function richTooltipActionLabelColor(
  tokens: ComponentTokenTree<RichTooltipTokenContract>,
  interaction: RichTooltipActionInteraction,
): AnimatedColor {
  const row = interaction.pressed
    ? tokens.action.pressed
    : interaction.focus
      ? tokens.action.focus
      : interaction.hover
        ? tokens.action.hover
        : null
  return row === null
    ? tokens.action.labelText.color()
    : row.labelText.color()
}

/** The link label's color row: focused outranks hovered outranks rest. */
export function richTooltipLinkLabelColor(
  tokens: ComponentTokenTree<RichTooltipTokenContract>,
  state: { focused: boolean, hovered: boolean },
): AnimatedColor {
  return state.focused
    ? tokens.action.focus.labelText.color()
    : state.hovered
      ? tokens.action.hover.labelText.color()
      : tokens.action.labelText.color()
}
