/**
 * The modal range picker's props, in their own module so the dialog and the family entry can both name
 * them without an import cycle.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

export interface DateRangePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /** Called on a scrim tap, the dismiss action, or a native close (Escape, Android back, iOS swipe). */
  onDismiss?: () => void
  /** The committed range start (local ISO `YYYY-MM-DD`); `undefined` = unset. */
  start?: string
  /** The committed range end (inclusive); `undefined` = unset. */
  end?: string
  /** Called on confirm with the draft range (day presses and the two fields write it; closing discards it). */
  onChange?: (range: { start?: string, end?: string }) => void
  /** Earliest selectable date (inclusive); clamps navigation and validation. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation and validation. */
  max?: string
  /** Dates that cannot be endpoints (a range may still span them). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday. */
  startWeekday?: 0 | 1
  /** The title and the range header's supporting text (default "Select date range"), also the card's name. */
  headline?: string
  /** The commit action; its `onPress` runs after `onChange` (close the dialog there). Omit for view-only. */
  confirm?: { label: string, onPress: () => void }
  /** An optional dismiss action beside confirm; its `onPress` runs first, then `onDismiss`. */
  dismiss?: { label: string, onPress?: () => void }
  testID?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}
