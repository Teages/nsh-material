/**
 * `md.comp.inputChip.*` resolved for one state (its own selected/unselected rows; no elevated set).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ChipResolvedRow } from './rows'
import type { InputChipTokenContract } from './tokens'
import type { ChipInteraction } from './types'
import { withAlpha } from '../../foundation/style'

/** `md.comp.inputChip.*` for one state (its own selected/unselected rows; no elevated set). */
export function inputRows(
  t: ComponentTokenTree<InputChipTokenContract>,
  selected: boolean,
  interaction: ChipInteraction,
  disabled: boolean,
): ChipResolvedRow {
  const sel = selected ? t.selected : t.unselected
  const state
    = interaction === 'hover'
      ? sel.hover
      : interaction === 'focus'
        ? sel.focus
        : interaction === 'pressed'
          ? sel.pressed
          : null
  const leadState
    = interaction === 'hover'
      ? t.withLeadingIcon.hover
      : interaction === 'focus'
        ? t.withLeadingIcon.focus
        : interaction === 'pressed'
          ? t.withLeadingIcon.pressed
          : null
  const trailState
    = interaction === 'hover'
      ? t.withTrailingIcon.hover
      : interaction === 'focus'
        ? t.withTrailingIcon.focus
        : interaction === 'pressed'
          ? t.withTrailingIcon.pressed
          : null
  const selectionKey = selected ? 'selected' : 'unselected'
  const leading = leadState
    ? leadState[selectionKey].leadingIcon.color()
    : (selected ? t.withLeadingIcon.selected : t.withLeadingIcon.unselected).leadingIcon.color()
  const trailing = trailState
    ? trailState[selectionKey].trailingIcon.color()
    : (selected ? t.withTrailingIcon.selected : t.withTrailingIcon.unselected).trailingIcon.color()
  const layerRow = state ?? sel.hover
  const elevation = t.container.elevation()
  if (disabled) {
    return {
      container: selected
        ? withAlpha(t.disabled.selected.container.color(), t.disabled.selected.container.opacity())
        : null,
      outline: selected
        ? null
        : withAlpha(t.disabled.unselected.outline.color(), t.disabled.unselected.outline.opacity()),
      outlineWidth: selected
        ? t.selected.outline.width()
        : t.unselected.outline.width(),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.disabled.leadingIcon.color(), t.disabled.leadingIcon.opacity()),
      trailingIcon: withAlpha(t.disabled.trailingIcon.color(), t.disabled.trailingIcon.opacity()),
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: sel.pressed.stateLayer.color(),
      pressedOpacity: sel.pressed.stateLayer.opacity(),
      elevation,
      hoverElevation: elevation,
      focusElevation: elevation,
    }
  }
  return {
    container: selected
      ? t.selected.container.color()
      : null,
    outline: selected
      ? null
      : interaction === 'focus'
        ? t.unselected.focus.outline.color()
        : t.unselected.outline.color(),
    outlineWidth: selected
      ? t.selected.outline.width()
      : t.unselected.outline.width(),
    label: state
      ? state.labelText.color()
      : sel.labelText.color(),
    leadingIcon: leading,
    trailingIcon: trailing,
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    pressedLayer: sel.pressed.stateLayer.color(),
    pressedOpacity: sel.pressed.stateLayer.opacity(),
    elevation,
    hoverElevation: elevation,
    focusElevation: elevation,
  }
}
