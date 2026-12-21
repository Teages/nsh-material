/**
 * Segmented Button's pure resolvers over its component tokens: one segment's per-state colours, the
 * group outline and the resolved segment box.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SegmentedButtonTokenContract } from './tokens'
import type { SegmentedButtonInteraction, SegmentedButtonLayer } from './types'

import { withAlpha } from '../../foundation/style'
import { segmentInnerHeight, segmentInnerRadius } from './geometry'

/**
 * The resolved colors of one segment for a selection/disabled state, read from
 * `md.comp.outlinedSegmentedButton.*` — a null container is transparent.
 */
export function segmentedButtonColors(
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: SegmentedButtonInteraction
  },
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): {
  container: string | null
  labelText: string
  icon: string
  /** Reports the outline's static color: the per-segment border is a static style channel. */
  outline: string
  labelOpacity: number
  iconOpacity: number
  hover: SegmentedButtonLayer
  focus: SegmentedButtonLayer
  pressed: SegmentedButtonLayer
} {
  const enabled = state.selected ? tokens.selected : tokens.unselected
  const layers = (row: typeof enabled) => ({
    hover: {
      color: row.hover.stateLayer.color(),
      opacity: tokens.hover.stateLayer.opacity(),
    },
    focus: {
      color: row.focus.stateLayer.color(),
      opacity: tokens.focus.stateLayer.opacity(),
    },
    pressed: {
      color: row.pressed.stateLayer.color(),
      opacity: tokens.pressed.stateLayer.opacity(),
    },
  })
  const disabledOutline = () =>
    withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
  if (state.disabled) {
    return {
      // androidx DisabledActiveContainerColor: selected keeps its fill.
      container: state.selected
        ? tokens.disabled.container.color()
        : null,
      labelText: withAlpha(tokens.disabled.labelText.color(), tokens.disabled.labelText.opacity()),
      icon: withAlpha(tokens.disabled.icon.color(), tokens.disabled.icon.opacity()),
      outline: disabledOutline(),
      labelOpacity: tokens.disabled.labelText.opacity(),
      iconOpacity: tokens.disabled.icon.opacity(),
      // Unused while disabled; reported for completeness.
      ...layers(enabled),
    }
  }
  const interaction = state.interaction ?? 'rest'
  const contentRow = interaction === 'rest'
    ? enabled
    : enabled[interaction]
  return {
    container: enabled.container.color(),
    labelText: contentRow.labelText.color(),
    icon: contentRow.icon.color(),
    outline: tokens.outline.color() as string,
    labelOpacity: 1,
    iconOpacity: 1,
    ...layers(enabled),
  }
}

/** One segment's resolved colours (the return of `segmentedButtonColors`). */
export type SegmentedButtonColors = ReturnType<typeof segmentedButtonColors>

/** The group outline: the disabled row when ALL segments are (the border follows the enabled majority). */
export function groupOutlineColor(
  allDisabled: boolean,
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): AnimatedColor {
  return allDisabled
    ? withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
    : tokens.outline.color()
}

/** One segment's resolved box: the outer shell, the content box inside the stroke and the icon slot. */
export interface SegmentedButtonMetrics {
  /** `container.height` — the outer shell height. */
  height: number
  /** `container.shape` — the outer pill radius. */
  radius: number
  /** `container.height` minus both strokes. */
  innerHeight: number
  /** `container.shape` minus one stroke. */
  innerRadius: number
  /** `outline.width` — the group border and the inter-segment divider. */
  outlineWidth: number
  /** `withIcon.icon.size`. */
  iconSize: number
}

/** Resolves the segment box the render layers place their content in. */
export function segmentedButtonMetrics(
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): SegmentedButtonMetrics {
  const height = tokens.container.height()
  const shape = tokens.container.shape()
  const stroke = tokens.outline.width()
  return {
    height,
    radius: shape,
    innerHeight: segmentInnerHeight(height, stroke),
    innerRadius: segmentInnerRadius(shape, stroke),
    outlineWidth: stroke,
    iconSize: tokens.withIcon.icon.size(),
  }
}
