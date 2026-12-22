/**
 * The two buttons' root accessibility state: what an engaged toggle, a loading button and a
 * disabled or expandable control report.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/accessibility.md
 * - .agents/skills/material-design/references/components/icon-buttons/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/{IconButton,ToggleButton}.kt
 */

/**
 * NOTE: ARIA's button role supports no checked state, so an engaged toggle
 * reports `pressed` (aria-pressed) rather than `checked`.
 */
export function buttonAccessibilityState(input: {
  /** The variant's toggle rows are live. */
  engaged: boolean
  selected?: boolean
  loading?: boolean
  disabled?: boolean
}): { pressed?: boolean, busy?: boolean, disabled?: boolean } | undefined {
  if (!input.engaged && !input.loading && !input.disabled)
    return undefined
  return {
    ...(input.engaged
      ? { pressed: !!input.selected }
      : {}),
    ...(input.loading
      ? { busy: true }
      : {}),
    ...(input.disabled
      ? { disabled: true }
      : {}),
  }
}

export function iconButtonAccessibilityState(input: {
  selected?: boolean
  expanded?: boolean
  disabled?: boolean
}): { pressed?: boolean, expanded?: boolean, disabled?: boolean } | undefined {
  if (input.selected === undefined && input.expanded === undefined && !input.disabled)
    return undefined
  return {
    ...(input.selected !== undefined
      ? { pressed: !!input.selected }
      : {}),
    ...(input.expanded !== undefined
      ? { expanded: input.expanded }
      : {}),
    ...(input.disabled
      ? { disabled: true }
      : {}),
  }
}

/** The button's accessible name: its explicit `accessibilityLabel`, else the tooltip text. */
export function iconButtonAccessibleLabel(props: {
  tooltip?: string | false
  accessibilityLabel?: string
}): string | undefined {
  if (props.accessibilityLabel != null && props.accessibilityLabel !== '')
    return props.accessibilityLabel
  if (typeof props.tooltip === 'string' && props.tooltip !== '')
    return props.tooltip
  return undefined
}

/** The tooltip's label: the caller's `tooltip`, else its accessibility label. `tooltip={false}` is the opt-out: no label, so no tooltip mounts — the accessibility label still names the button. */
export function iconButtonTooltipLabel(props: {
  tooltip?: string | false
  accessibilityLabel?: string
}): string | undefined {
  if (props.tooltip === false)
    return undefined
  if (props.tooltip != null && props.tooltip !== '')
    return props.tooltip
  if (props.accessibilityLabel != null && props.accessibilityLabel !== '')
    return props.accessibilityLabel
  return undefined
}
