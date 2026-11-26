/**
 * `md.comp.suggestionChip.*` resolved for one state (assist's shape with the
 * `with-leading-icon.*` names).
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
import type { SuggestionChipTokenContract } from './tokens'
import type { ChipInteraction } from './types'
import { withAlpha } from '../../foundation/style'
import { paintedOutline, plainElevations } from './rows'

/** `md.comp.suggestionChip.*` for one state (assist's shape with the `with-leading-icon.*` names). */
export function suggestionRows(
  t: ComponentTokenTree<SuggestionChipTokenContract>,
  interaction: ChipInteraction,
  elevated: boolean,
  disabled: boolean,
): ChipResolvedRow {
  const state
    = interaction === 'hover'
      ? t.hover
      : interaction === 'focus'
        ? t.focus
        : interaction === 'pressed'
          ? t.pressed
          : null
  const iconRow
    = interaction === 'hover'
      ? t.withLeadingIcon.hover
      : interaction === 'focus'
        ? t.withLeadingIcon.focus
        : interaction === 'pressed'
          ? t.withLeadingIcon.pressed
          : null
  const layerRow = state ?? t.hover
  const elevations = plainElevations(t, elevated, interaction)
  if (disabled) {
    const disabledElevation = elevated
      ? t.elevated.disabled.container.elevation()
      : t.flat.container.elevation()
    return {
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : null,
      ...paintedOutline(
        elevated,
        withAlpha(t.flat.disabled.outline.color(), t.flat.disabled.outline.opacity()),
        t.flat.outline.width(),
      ),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(
        t.withLeadingIcon.disabled.leadingIcon.color(),
        t.withLeadingIcon.disabled.leadingIcon.opacity(),
      ),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: t.pressed.stateLayer.color(),
      pressedOpacity: t.pressed.stateLayer.opacity(),
      elevation: disabledElevation,
      hoverElevation: disabledElevation,
      focusElevation: disabledElevation,
    }
  }
  return {
    container: elevated
      ? t.elevated.container.color()
      : null,
    ...paintedOutline(
      elevated,
      interaction === 'focus'
        ? t.flat.focus.outline.color()
        : t.flat.outline.color(),
      t.flat.outline.width(),
    ),
    label: state
      ? state.labelText.color()
      : t.labelText.color(),
    leadingIcon: iconRow
      ? iconRow.leadingIcon.color()
      : t.withLeadingIcon.leadingIcon.color(),
    trailingIcon: t.withTrailingIcon.trailingIcon.color(),
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    pressedLayer: t.pressed.stateLayer.color(),
    pressedOpacity: t.pressed.stateLayer.opacity(),
    ...elevations,
  }
}
