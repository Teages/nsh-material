/**
 * `md.comp.filterChip.*` resolved for one state: the selection split plus the SWAPPED pressed pair.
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
import type { FilterChipTokenContract } from './tokens'
import type { ChipInteraction } from './types'
import { withAlpha } from '../../foundation/style'
import { paintedOutline } from './rows'

/** `md.comp.filterChip.*` for one state (the selection split plus the SWAPPED pressed pair). */
export function filterRows(
  t: ComponentTokenTree<FilterChipTokenContract>,
  selected: boolean,
  interaction: ChipInteraction,
  elevated: boolean,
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
  if (disabled) {
    const disabledElevation = elevated
      ? t.elevated.disabled.container.elevation()
      : t.flat.container.elevation()
    return {
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : selected
          ? withAlpha(t.flat.disabled.selected.container.color(), t.flat.disabled.selected.container.opacity())
          : null,
      // A disabled SELECTED flat chip fills instead of drawing its width-0 border.
      ...paintedOutline(
        elevated,
        selected
          ? null
          : withAlpha(t.flat.disabled.unselected.outline.color(), t.flat.disabled.unselected.outline.opacity()),
        selected
          ? t.flat.selected.outline.width()
          : t.flat.unselected.outline.width(),
      ),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.withLeadingIcon.disabled.leadingIcon.color(), t.withLeadingIcon.disabled.leadingIcon.opacity()),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: sel.pressed.stateLayer.color(),
      pressedOpacity: sel.pressed.stateLayer.opacity(),
      elevation: disabledElevation,
      hoverElevation: disabledElevation,
      focusElevation: disabledElevation,
    }
  }
  const flatElevation
    = interaction === 'hover'
      ? selected
        ? t.flat.selected.hover.container.elevation()
        : t.flat.unselected.hover.container.elevation()
      : interaction === 'focus'
        ? selected
          ? t.flat.selected.focus.container.elevation()
          : t.flat.unselected.focus.container.elevation()
        : interaction === 'pressed'
          ? selected
            ? t.flat.selected.pressed.container.elevation()
            : t.flat.unselected.pressed.container.elevation()
          : t.flat.container.elevation()
  const elevatedElevation
    = interaction === 'hover'
      ? t.elevated.hover.container.elevation()
      : interaction === 'focus'
        ? t.elevated.focus.container.elevation()
        : interaction === 'pressed'
          ? t.elevated.pressed.container.elevation()
          : t.elevated.container.elevation()
  return {
    container: elevated
      ? selected
        ? t.elevated.selected.container.color()
        : t.elevated.unselected.container.color()
      : selected
        ? t.flat.selected.container.color()
        : null,
    // Only the unselected flat side draws a border; elevated and the selected row draw none.
    ...paintedOutline(
      elevated,
      selected
        ? null
        : interaction === 'focus'
          ? t.flat.unselected.focus.outline.color()
          : t.flat.unselected.outline.color(),
      selected
        ? t.flat.selected.outline.width()
        : t.flat.unselected.outline.width(),
    ),
    label: state
      ? state.labelText.color()
      : sel.labelText.color(),
    leadingIcon: leading,
    trailingIcon: trailing,
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    pressedLayer: sel.pressed.stateLayer.color(),
    pressedOpacity: sel.pressed.stateLayer.opacity(),
    elevation: elevated ? elevatedElevation : flatElevation,
    hoverElevation: elevated
      ? t.elevated.hover.container.elevation()
      : selected
        ? t.flat.selected.hover.container.elevation()
        : t.flat.unselected.hover.container.elevation(),
    focusElevation: elevated
      ? t.elevated.focus.container.elevation()
      : selected
        ? t.flat.selected.focus.container.elevation()
        : t.flat.unselected.focus.container.elevation(),
  }
}
