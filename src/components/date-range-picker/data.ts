/**
 * The Date Range Picker's pure resolvers: the day cell's colors plus the platform flag its ink
 * chooses by.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { DateRangePickerTokenContract } from './tokens'

import { platform } from 'nsh'

export const IS_ANDROID = platform.os === 'android'

/**
 * The colors of one day cell, in androidx's dayContentColor precedence: selected > inRange > today >
 * unselected. Pure data resolution — call it inside JSX/computed when it must be reactive.
 */
export function dateRangePickerColors(
  state: {
    selected?: boolean
    inRange?: boolean
    today?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<DateRangePickerTokenContract>,
): {
  /** The day number's color (the cell Text's animatable slot). */
  label: AnimatedColor
  /**
   * The cell fill: the endpoint circle, or `null` = transparent (static) — an in-range cell draws no
   * fill of its own, the row's band (band.tsx) sits behind it.
   */
  container: StaticColor | null
  /** The state-layer/ink color (static; fed to `withAlpha`, `ripple.ink` and the composite). */
  layer: StaticColor
  /** The today outline color (animatable), or `null` when no ring draws (androidx: `today && !selected`). */
  outline: AnimatedColor | null
} {
  const selected = state.selected ?? false
  const inRange = state.inRange ?? false
  const today = state.today ?? false
  const layerFor = () =>
    selected
      ? tokens.date.selected.hover.stateLayer.color()
      : inRange
        ? tokens.date.inRange.hover.stateLayer.color()
        : today
          ? tokens.date.today.hover.stateLayer.color()
          : tokens.date.unselected.hover.stateLayer.color()
  if (state.disabled) {
    // androidx dayContentColor: a disabled selected cell keeps the selected content color; every other
    // disabled cell takes the plain one. The band stays full-alpha (no disabled row in either source),
    // so its cells stay transparent like the enabled ones.
    return {
      label: selected
        ? tokens.date.disabled.selectedContent()
        : tokens.date.disabled.labelText.color(),
      // The band is the row layer's (band.tsx), so an in-range cell stays transparent.
      container: selected
        ? tokens.date.disabled.selectedContainer()
        : null,
      layer: layerFor(),
      outline:
        today && !selected
          ? tokens.date.today.container.outline.color()
          : null,
    }
  }
  if (selected) {
    return {
      label: tokens.date.selected.labelText.color(),
      container: tokens.date.selected.container.color(),
      layer: layerFor(),
      outline: null,
    }
  }
  if (inRange) {
    return {
      label: tokens.date.inRange.labelText.color(),
      // The band is the row layer's (band.tsx): the cell paints only its state layer over it.
      container: null,
      layer: layerFor(),
      outline: today
        ? tokens.date.today.container.outline.color()
        : null,
    }
  }
  if (today) {
    return {
      label: tokens.date.today.labelText.color(),
      container: null,
      layer: layerFor(),
      outline: tokens.date.today.container.outline.color(),
    }
  }
  return {
    label: tokens.date.unselected.labelText.color(),
    container: null,
    layer: layerFor(),
    outline: null,
  }
}
