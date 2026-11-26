/**
 * `md.comp.assistChip.*` resolved for one state, plus the selected borrow from the filter set.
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
import type { AssistChipTokenContract } from './tokens'
import type { ChipInteraction } from './types'
import { withAlpha } from '../../foundation/style'
import { paintedOutline, plainElevations } from './rows'

/** `md.comp.assistChip.*` for one state (the four sets share row NAMES, not structure). */
export function assistRows(
  t: ComponentTokenTree<AssistChipTokenContract>,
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
      ? t.withIcon.hover
      : interaction === 'focus'
        ? t.withIcon.focus
        : interaction === 'pressed'
          ? t.withIcon.pressed
          : null
  const layerRow = state ?? t.hover
  const elevations = plainElevations(t, elevated, interaction)
  if (disabled) {
    // The hub keeps color + opacity on separate rows; compose them here so an
    // override of either leaf re-resolves.
    const disabledElevation = elevated
      ? t.elevated.disabled.container.elevation()
      : t.flat.container.elevation()
    // The hub keeps colour and opacity on separate rows; compose them so an override of either re-resolves.
    return {
      // The elevated form has its own disabled container row; the flat set has none (transparent).
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : null,
      ...paintedOutline(
        elevated,
        withAlpha(t.flat.disabled.outline.color(), t.flat.disabled.outline.opacity()),
        t.flat.outline.width(),
      ),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.withIcon.disabled.icon.color(), t.withIcon.disabled.icon.opacity()),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      // Unused while disabled (the engine skips hover/focus/active): the enabled rows, for completeness.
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
    // Only the focus row swaps the flat outline colour; elevated draws no stroke.
    ...paintedOutline(
      elevated,
      interaction === 'focus'
        ? t.flat.focus.outline.color()
        : t.flat.outline.color(),
      t.flat.outline.width(),
    ),
    // Every interaction owns its label colour row.
    label: state
      ? state.labelText.color()
      : t.labelText.color(),
    // The icon rows carry the same per-interaction split.
    leadingIcon: iconRow
      ? iconRow.icon.color()
      : t.withIcon.icon.color(),
    trailingIcon: t.withTrailingIcon.trailingIcon.color(),
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    // The pressed row is the ripple/ink input (its own colour AND opacity).
    pressedLayer: t.pressed.stateLayer.color(),
    pressedOpacity: t.pressed.stateLayer.opacity(),
    ...elevations,
  }
}
