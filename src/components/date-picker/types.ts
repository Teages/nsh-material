/**
 * The Date Picker family's public prop types: the docked picker, both dialogs and the text-entry
 * constraints they share.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePicker,DatePickerDialog,DateInput}.kt
 */

/** The docked picker's optional text-entry row (omitted = calendar only). */
export interface DatePickerFieldOptions {
  /** The field's floating label and spoken purpose (default "Date"). */
  label?: string
  /** Helper text below the field (default "MM/DD/YYYY"). */
  helperText?: string
  /** Placeholder shown while empty (default "MM/DD/YYYY"). */
  placeholder?: string
  /** Called when the field gains or loses focus. */
  onFocusChange?: (focused: boolean) => void
}

export interface DatePickerProps {
  /** Selected date as a local ISO `"YYYY-MM-DD"` string; `undefined` = none. */
  value?: string
  /** Called with the newly picked ISO date. */
  onChange?: (iso: string | undefined) => void
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string
  /** Dates that cannot be picked (e.g. booked-out days). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday. */
  startWeekday?: 0 | 1
  /**
   * Adds the docked MM/DD/YYYY field above the calendar; it commits a complete, valid date on Enter or
   * blur only. The field stays controlled by `value`/`onChange`, so both are live entries into one date.
   */
  field?: DatePickerFieldOptions
  /** Whether the calendar is mounted under `field` (`false` leaves only the input); default true. */
  calendar?: boolean
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface DatePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /** Called when the scrim is tapped or Escape pressed (closing is the caller's job). */
  onDismiss?: () => void
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string
  /** Called on `confirm` with the draft (`undefined` = a clear). */
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  startWeekday?: 0 | 1
  /** Dialog title (default "Select date"), rendered as the header's supporting text. */
  headline?: string
  /** The commit action; its `onPress` runs after `onChange` (close the dialog there). Omit for view-only. */
  confirm?: { label: string, onPress: () => void }
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface DatePickerInputDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /** Called when the scrim is tapped or Escape pressed (closing is the caller's job). */
  onDismiss?: () => void
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string
  /** Called on `confirm` with the visible draft (`undefined` = a clear); only a valid or empty field commits. */
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  /** Dialog title (default "Select date"), rendered as the header's supporting text. */
  headline?: string
  /** The commit action; its `onPress` runs after `onChange` (close the dialog there). Omit for view-only. */
  confirm?: { label: string, onPress: () => void }
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface DateInputConstraints {
  min?: string
  max?: string
  disabledDates?: string[]
}

/** The month grid both pickers mount (internal: the family index does not export it). */
export interface PickerGridProps {
  mode: 'docked' | 'modal'
  value?: string
  onChange?: (iso: string | undefined) => void
  min?: string
  max?: string
  disabledDates?: string[]
  startWeekday?: 0 | 1
  /** Modal only: move the screen reader onto the nav row when the grid mounts. */
  focusOnMount?: boolean
  /** Enter/Return on the active day: the modal uses this for its guarded save. */
  onActivate?: (iso: string) => void
  testID?: string
}
