/**
 * Chip's accessibility strings and roles: the one-vs-two action split's role, name and remove label,
 * and the selection control a selectable chip reports (chips/accessibility.md).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipProps, ChipSelectionMode, ChipSelectionRole, ChipVariant } from './types'

/**
 * The chip body is a checkbox when it selects (filter/input with a press, or a disabled chip with no
 * remove); otherwise it is a button when it presses. WHICH selection control it is — a checkbox or a
 * radio — is `chipSelectionRole`.
 */
export function chipSelectableRole(props: ChipProps, variant: ChipVariant): boolean {
  return (variant === 'filter' || variant === 'input')
    && (props.onPress !== undefined
      || (props.disabled === true && props.onDelete === undefined))
}

/**
 * The selection control a selectable chip reports (chips/accessibility.md §Labeling elements:
 * "Chips should use a Button role, with the exception of single-select chips, which should use a
 * Radio button role"): a radio when the chip says so, else in a single-select group, else a
 * checkbox. The chip's own prop wins over the group's model.
 */
export function chipSelectionRole(
  props: ChipProps,
  selectionMode: () => ChipSelectionMode | undefined,
): ChipSelectionRole {
  if (props.selectionRole !== undefined)
    return props.selectionRole
  return selectionMode() === 'single'
    ? 'radio'
    : 'checkbox'
}

/** The remove action's accessible name ("Remove {label}" unless the caller names it). */
export function chipRemoveLabel(props: ChipProps): string {
  return props.deleteLabel ?? `Remove ${props.label}`
}

/** The chip body's accessible name: the label for a selectable or pressable body, else the remove's. */
export function chipRootLabel(props: ChipProps, state: {
  selectable: boolean
  removeOnly: boolean
  pressable: boolean
}): string | undefined {
  if (state.selectable)
    return props.label
  if (state.removeOnly)
    return chipRemoveLabel(props)
  return state.pressable
    ? props.label
    : undefined
}
