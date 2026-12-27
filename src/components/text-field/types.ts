/**
 * The TextField family's public surface types: the props of the field, the secure field and the
 * connected group, plus the connected edge, the density and the icon slot.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { InputRef } from 'nsh'
import type { InputProps } from 'nsh/base'
import type { IconSlot } from '../../foundation/icon-slot'

export type TextFieldVariant = 'filled' | 'outlined'

/**
 * `expressive` (default) is the M3 Expressive field: the `md.comp.textFields.*` set — rounded
 * container, no active indicator, the label floating inside both variants. `baseline` keeps the
 * M3 filled/outlined sets (`FILLED_TEXT_FIELD_TOKENS` / `OUTLINED_TEXT_FIELD_TOKENS`).
 */
export type TextFieldAppearance = 'expressive' | 'baseline'

/** Opt-in density; default keeps the 56dp geometry. */
export type TextFieldDensity = 'default' | 'dense'

/** A field's position in a joined group: first rounds its left corners, last its right, middle none. */
export type ConnectedEdge = 'start' | 'middle' | 'end'

/** An icon slot: an element rendered as it is, or a constructor the field mounts with its reactive size, colour and weight hint. */
export type FieldIcon = IconSlot

/**
 * The state a field resolves through: `disabled` wins over `error`; enabled fields follow focus
 * first (focus > hover > rest), with the error groups refined per interaction.
 */
export interface TextFieldColorState {
  focused?: boolean
  hovered?: boolean
  error?: boolean
  disabled?: boolean
}

export interface TextFieldProps {
  /**
   * "outlined" (default, border only) or "filled" (container fill, plus the bottom active
   * indicator on the `baseline` appearance).
   */
  variant?: TextFieldVariant
  /** `expressive` (default) or `baseline`; see `TextFieldAppearance`. */
  appearance?: TextFieldAppearance
  /** Floating label: rests in the field, moves to the top when selected or populated. */
  label?: string
  /**
   * Screen-reader name for the input; defaults to `label`. nsh has no label-for association, so
   * the input carries the name itself.
   */
  accessibilityLabel?: string
  /** The controlled text. */
  value: string
  /** Called with the next text on every edit. */
  onChange?: (e: { value: string }) => void
  /** Hint on the input line once the label floats, while the value is still empty. */
  placeholder?: string
  /** Leading icon: a constructor (sized and coloured per state) or a caller element. */
  leadingIcon?: FieldIcon
  /**
   * Trailing icon: a constructor (sized and coloured per state) or a caller element. An interactive
   * one needs its own press host with a function label ("Show password").
   */
  trailingIcon?: FieldIcon
  /** Static text before the input (e.g. a currency symbol). */
  prefix?: string
  /** The prefix's spoken name (e.g. "US dollars" for "$"). */
  prefixLabel?: string
  /** Static text after the input (e.g. a unit or email domain). */
  suffix?: string
  /** The suffix's spoken name (e.g. "email domain"). */
  suffixLabel?: string
  /** Character counter "n / max" after the supporting text. Display-only — input is NOT capped. */
  maxChars?: number
  /** Multi-line input; the container grows past its 56dp minimum. */
  multiline?: boolean
  /** With `multiline`, a fixed height in text rows: the input scrolls instead of growing. */
  rows?: number
  /** Secure entry: the Input's `masked` channel hides the text. */
  masked?: boolean
  /** Mirrors the field's focus; a connected group uses it to coordinate the shared outline. */
  onFocusChange?: (focused: boolean) => void
  /**
   * A press anywhere on the field box (its padding, label, icons — or the input itself) after it
   * focused the input; a field-anchored menu opens from here. Disabled fields take no press.
   */
  onPress?: () => void
  /** Which slice of a joined group this field draws; undefined = a standalone field. */
  connected?: ConnectedEdge
  /**
   * Overrides the state the outlined border resolves from (colour and width only); a connected
   * group passes the coordinated state. Filled fields ignore it.
   */
  outlineState?: TextFieldColorState
  /** Error state: error-coloured label, outline/indicator, trailing icon and supporting text. */
  error?: boolean
  /** Blocks edits and focus, and applies the disabled rows. */
  disabled?: boolean
  /**
   * Read-only: enabled colours, focus and selection, but no edits. nsh has no `aria-readonly`, so
   * the accessible name is suffixed ", read-only" and the hint is "Read-only".
   */
  readOnly?: boolean
  /** Opt-in denser geometry (48dp container, 4dp vertical padding). */
  density?: TextFieldDensity
  /** Receives the base input's node for `node.focus()` / `node.blur()`. */
  inputRef?: (node: InputRef) => void
  /** Focuses the field natively when it first appears. */
  autoFocus?: boolean
  /**
   * Helper text below the field; in error it reads the error colours. The input names it as its
   * screen-reader description (`accessibilityDescribedBy`, the web's `aria-describedby`).
   */
  supportingText?: string
  /**
   * What the input holds, for the platform's autofill (`"username"`, `"current-password"`,
   * `"one-time-code"`, `"email"`, …): the Input's own `autoComplete`, which iOS also reads as
   * its `textContentType`.
   */
  autoComplete?: InputProps['autoComplete']
  /** The Input's iOS-only props (`ios={{ textContentType: 'oneTimeCode' }}`), forwarded as given. */
  ios?: InputProps['ios']
  /** Extra classes, merged after the component's own (layout only). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export interface SecureTextFieldProps extends Omit<TextFieldProps, 'trailingIcon' | 'multiline'> {
  /** Controlled when given; otherwise an internal signal starts hidden and the toggle flips it. */
  visible?: boolean
  /** Called with the next visibility after a toggle press. */
  onVisibleChange?: (visible: boolean) => void
  /** Function label while the text hides (default "Show password"). */
  showLabel?: string
  /** Function label while the text displays (default "Hide password"). */
  hideLabel?: string
}

export interface ConnectedTextFieldsProps {
  /**
   * The joined fields, edge-to-edge with an equal width share. The group forces `variant:
   * "outlined"` and drops `supportingText`/`maxChars` (put helper text outside the group).
   */
  fields: TextFieldProps[]
  testID?: string
  /** Layout-only classes for the group row. */
  class?: string
  /** Extra style, merged over the group's own (wins). */
  style?: any
}
