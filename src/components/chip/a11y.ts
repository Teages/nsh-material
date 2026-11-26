/**
 * Chip's accessibility strings: the one-vs-two action split's role, name and remove label
 * (chips/accessibility.md).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipProps, ChipVariant } from './types'

/**
 * The chip body is a checkbox when it selects (filter/input with a press, or a disabled chip with no
 * remove); otherwise it is a button when it presses.
 */
export function chipSelectableRole(props: ChipProps, variant: ChipVariant): boolean {
  return (variant === 'filter' || variant === 'input')
    && (props.onPress !== undefined
      || (props.disabled === true && props.onDelete === undefined))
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
