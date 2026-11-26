/**
 * The Switch's public surface types: the props and the value/interaction state a colour row resolves.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

export interface SwitchProps {
  /**
   * Whether the switch is on (controlled: the caller flips it from `onChange`;
   * defaults false).
   */
  checked?: boolean
  /** Called with the next state when pressed. */
  onChange?: (next: boolean) => void
  /**
   * The hub's three icon configurations: omitted/`false` = none, `"selected"` =
   * a check on the on-handle only, `true` = check on, close off. No glyph while
   * disabled.
   */
  icons?: boolean | 'selected'
  /** Takes no presses and shows the disabled colors. */
  disabled?: boolean
  /**
   * What screen readers read; defaults to "Switch" (the track draws no text).
   * Pass the visible row's label ("Wi-Fi", …) when composing a row.
   */
  accessibilityLabel?: string
  /** On the press target (the track). */
  testID?: string
  /** Layout-only classes; visual overrides go through `style`. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** The state a resolver call resolves: disabled first, then pressed > focused > hovered. */
export interface SwitchColorState {
  checked?: boolean
  disabled?: boolean
  hovered?: boolean
  focused?: boolean
  pressed?: boolean
}
