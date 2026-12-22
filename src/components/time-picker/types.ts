/**
 * The time-picker family's public props and the two dimension unions its renderers branch on.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef, ViewRef } from 'nsh'

/** Clock face: 24-hour (default) or 12-hour with an AM/PM segment. */
export type TimePickerVariant = 24 | 12

/** The dial phase (androidx TimePickerSelectionMode). */
export type TimePickerPhase = 'hour' | 'minute'

/** Which of the dial's two label rings a point or value belongs to. */
export type DialRing = 'outer' | 'inner'

export interface TimeInputProps {
  /** Selected time as a local 24-hour "HH:MM" string; `undefined` = none. */
  value?: string
  /**
   * Called with the next normalized "HH:MM" whenever both fields are valid, or with
   * `undefined` when either is cleared. Never called with garbage.
   */
  onChange?: (next: string | undefined) => void
  /**
   * Called whenever the visible buffers' validity flips (never for the initial state).
   * Valid = both fields parse, or both are empty (valid-empty, the legitimate clear).
   */
  onValidityChange?: (valid: boolean) => void
  /** Clock: 24 (default, hh 00–23) or 12 (hh 1–12 + an AM/PM segment). */
  variant?: TimePickerVariant
  /** The Expressive (vibrant) style: androidx's vibrant colors + metrics. */
  vibrant?: boolean
  /**
   * Minutes each +/- stepper press moves by (default 1). Steppers only — typed times need
   * not align. Clamped through `clampStepMinutes`: NaN/±Infinity → 1, else 1..60.
   */
  minuteStep?: number
  /** Shows the +/- minute steppers (default true). */
  steppers?: boolean
  /** Blocks edits, the segment and the steppers; dims everything. */
  disabled?: boolean
  /** Optional small caption above the fields; it does NOT name the inputs. */
  label?: string
  /** Optional a11y prefix for both inputs and the steppers (e.g. "Appointment — hour"). */
  accessibilityLabel?: string
  /** The hour field's native ref — a host's initial-focus channel. */
  initialFocusRef?: (node: InputRef) => void
  /** Caller-driven error state: error outlines on the fields + error supporting text. */
  error?: boolean
  /** Helper text below the fields (error-colored while invalid or in `error`). */
  supportingText?: string
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

export interface TimePickerProps {
  /**
   * Selected time as a local 24-hour "HH:MM" string; `undefined` renders 00:00 and commits
   * nothing until the first interaction.
   */
  value?: string
  /** Called with the next "HH:MM" on every dial selection. */
  onChange?: (next: string) => void
  /**
   * Clock: 24 (default, two hour rings) or 12 (one ring + the AM/PM
   * column).
   */
  variant?: TimePickerVariant
  /** The active phase, controlled. Omit to let the dial own it. */
  phase?: TimePickerPhase
  /**
   * Called when the user switches phase (activating a display field toggle, or the
   * automatic hour→minute advance).
   */
  onPhaseChange?: (next: TimePickerPhase) => void
  /**
   * Advances to the minute phase after an hour selection (default true —
   * androidx's autoSwitchToMinute).
   */
  autoSwitchToMinute?: boolean
  /**
   * Blocks the face, the numbers, the display field toggles and the period
   * column; dims the content.
   */
  disabled?: boolean

  /**
   * The Expressive (vibrant) style: androidx's vibrant colors + metrics.
   */
  vibrant?: boolean
  /**
   * Renders the picker's own container card (default true). `false` is
   * the uncontained form: no fill, elevation, shape or padding.
   */
  contained?: boolean
  /**
   * Optional caption above the display row (the headline row,
   * label-medium on-surface-variant).
   */
  label?: string
  /** Helper text below the face (body-small on-surface-variant). */
  supportingText?: string
  /** Overrides the dial's accessibility labels' prefix (default "Time"). */
  accessibilityLabel?: string
  /**
   * The dial layout: "auto" (default, landscape when width > height), "horizontal" (the
   * display column SIDE-BY-SIDE with the 256dp face) or "vertical" (stacked).
   */
  layout?: 'auto' | 'vertical' | 'horizontal'
  /**
   * The active display field TOGGLE's native ref, reported on mount and on every phase
   * change — the TimePickerDialog's initial-focus channel. The fields take no text: keyboard
   * entry is `TimeInput`'s.
   */
  activeFieldRef?: (node: ViewRef) => void
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

export interface SwitchableTimePickerProps
  extends Omit<TimePickerProps, 'onChange' | 'phase' | 'onPhaseChange' | 'supportingText'> {
  /** The committed time ("HH:MM"); `undefined` = none. */
  value?: string | undefined
  /**
   * Called with the next "HH:MM", or `undefined` when the input mode
   * clears both fields.
   */
  onChange?: (next: string | undefined) => void
  /** The active mode, controlled. */
  mode?: 'dial' | 'input'
  /**
   * Called when the toggle (or a controlled `mode` change) moves between
   * the dial and the input.
   */
  onModeChange?: (next: 'dial' | 'input') => void
  /** Helper text under whichever mode renders. */
  supportingText?: string
}

export interface TimeScrollProps {
  /** Selected time ("HH:MM"); `undefined` renders 00:00. */
  value?: string
  onChange?: (next: string) => void
  variant?: TimePickerVariant
  disabled?: boolean
  /** Default false: the uncontained form is androidx's toggle overload. */
  contained?: boolean
  /** Optional caption above the fields. */
  label?: string
  supportingText?: string
  accessibilityLabel?: string
  testID?: string
  class?: string
  style?: any
}
