/**
 * The Checkbox's pure resolvers over its component tokens: the per-state colour set and the focus
 * indicator's resolved ring.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Checkbox.kt,tokens/CheckboxTokens.kt}
 */

import type { ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { CheckboxTokenContract } from './tokens'
import type { CheckboxColors, CheckboxColorState, CheckboxInteraction } from './types'
import { withAlpha } from '../../foundation/style'

/** specs.md Focused › Focus indicator; the pinned `md.sys.state` rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/** The focus indicator's resolved ring: the token rows with their published fallbacks. */
export interface CheckboxFocusRing {
  thickness: number
  offset: number
  color: StaticColor
}

/**
 * The `focus.indicator.*` ring values, with the 3dp / 2dp fallbacks applied while the sys rows are
 * null.
 */
export function checkboxFocusRing(
  tokens: ComponentTokenTree<CheckboxTokenContract>,
): CheckboxFocusRing {
  return {
    thickness: tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS,
    offset: tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET,
    color: tokens.focus.indicator.color(),
  }
}

/**
 * The colors of a Checkbox for a selection/error/disabled/interaction state,
 * read from `md.comp.checkbox.*` (null = transparent / no border). Exported for
 * the headless probes, which can only read text spans; the CDP probe is the
 * visual cross-check.
 */
export function checkboxColors(
  state: CheckboxColorState,
  tokens: ComponentTokenTree<CheckboxTokenContract>,
): CheckboxColors {
  // Mixed resolves through the SELECTED rows (androidx shares the enabled checked
  // rows for Indeterminate; the hub publishes no mixed group).
  const checked = state.checked === true || state.checked === 'mixed'
  const interaction: CheckboxInteraction = state.interaction ?? 'rest'
  if (state.disabled) {
    // Disabled wins over error: no disabled+error rows exist in either source.
    const row = checked ? tokens.selected.disabled : tokens.unselected.disabled
    const boxColor = row.container.color()
    const enabled = checked ? tokens.selected : tokens.unselected
    return {
      box: boxColor === null
        ? null
        : withAlpha(boxColor, row.container.opacity()),
      outline: row.outline.color(),
      outlineWidth: row.outline.width(),
      mark: row.icon.color(),
      // Unused while disabled (the engine skips hover/focus/active).
      stateLayer: enabled.hover.stateLayer.color(),
      stateLayerOpacity: enabled.hover.stateLayer.opacity(),
      pressedLayer: enabled.pressed.stateLayer.color(),
      pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
    }
  }
  // Error wins over the plain selection set (`checked` already folds `"mixed"` in).
  if (state.error) {
    const set = checked ? tokens.error.selected : tokens.error.unselected
    const row = interaction === 'rest'
      ? set
      : set[interaction]
    const layerRow = tokens.error[interaction === 'rest'
      ? 'hover'
      : interaction].stateLayer
    return {
      box: row.container.color(),
      outline: row.outline.color(),
      outlineWidth: row.outline.width(),
      mark: row.icon.color(),
      stateLayer: layerRow.color(),
      stateLayerOpacity: layerRow.opacity(),
      pressedLayer: tokens.error.pressed.stateLayer.color(),
      pressedLayerOpacity: tokens.error.pressed.stateLayer.opacity(),
    }
  }
  const set = checked ? tokens.selected : tokens.unselected
  const row = interaction === 'rest'
    ? set
    : set[interaction]
  const layerRow = set[interaction === 'rest'
    ? 'hover'
    : interaction].stateLayer
  return {
    box: row.container.color(),
    outline: row.outline.color(),
    outlineWidth: row.outline.width(),
    mark: row.icon.color(),
    stateLayer: layerRow.color(),
    stateLayerOpacity: layerRow.opacity(),
    pressedLayer: set.pressed.stateLayer.color(),
    pressedLayerOpacity: set.pressed.stateLayer.opacity(),
  }
}
