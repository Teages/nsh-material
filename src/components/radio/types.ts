/**
 * The radio family's public prop types: the bare/labelled `Radio` and the single-select
 * `RadioGroup`'s option and props.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

export interface RadioProps {
  /** Whether the dot is shown. */
  checked: boolean
  /**
   * Called when pressed. The bare Radio reports EVERY press — no-deselect is the
   * RadioGroup's rule.
   */
  onChange?: () => void
  /** Takes no presses and shows the disabled glyph (on-surface @0.38). */
  disabled?: boolean
  /**
   * The visible label: given, the radio becomes the 48dp ROW, label included in
   * the press target and in the one accessibility element. Config-level.
   */
  label?: string
  /** What screen readers read; defaults to `label`, then "Radio" (the circle draws no text). */
  accessibilityLabel?: string
  /** `accessibilityHint` on the control: what selecting it does. */
  accessibilityHint?: string
  testID?: string
  class?: string
  style?: any
}

export interface RadioGroupOption {
  id: string
  label: string
  /** This row takes no presses and shows the disabled glyph (its label does not dim). */
  disabled?: boolean
}

export interface RadioGroupProps {
  /** The choices, in order; each row's `label` also names its radio for screen readers. */
  options: RadioGroupOption[]
  /**
   * The selected option's `id`. `''` (or an unknown id) starts the group with
   * none selected, which the hub allows.
   */
  value: string
  /**
   * Called with the chosen `id`. Pressing the ALREADY-SELECTED option calls
   * nothing (the group never deselects).
   */
  onChange?: (id: string) => void
  /**
   * The group's title, announced as the `radiogroup`'s name where the platform
   * keeps a labeled group's children (Android, macOS, web ARIA). PLATFORM
   * LIMIT(iOS): nsh's iOS layer turns a labeled view into ONE element, which
   * would hide the rows — remove when nsh exposes a container role set.
   */
  label?: string
  testID?: string
  class?: string
  style?: any
}
