/**
 * The modal range picker's props. Declared in their own module so the dialog
 * (./dialog.tsx) and the family entry (./index.tsx) can both name them without
 * an import cycle; the dialog imports ./index only for the grid, which the
 * entry re-exports by name.
 */

export interface DateRangePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called when the scrim is tapped, the dismiss action is pressed, or a
   * native close attempt arrives (Escape, Android back, the iOS sheet swipe).
   * Closing is the caller's job.
   */
  onDismiss?: () => void
  /** The committed range start (local ISO `YYYY-MM-DD`); `undefined` = unset. */
  start?: string
  /** The committed range end (inclusive); `undefined` = unset. */
  end?: string
  /**
   * Called when the confirm action is pressed, with the draft range (day
   * presses and the two manual-entry fields write the draft; closing discards
   * an uncommitted one).
   */
  onChange?: (range: { start?: string, end?: string }) => void
  /** Earliest selectable date (inclusive); clamps navigation and validation. */
  min?: string
  /** Latest selectable date (inclusive); clamps navigation and validation. */
  max?: string
  /** Dates that cannot be endpoints (a range may still span them). */
  disabledDates?: string[]
  /** First day of week: 0 = Sunday (default), 1 = Monday. */
  startWeekday?: 0 | 1
  /**
   * The dialog title and the range header's supporting text (default "Select
   * date range") — also the card's accessibility name.
   */
  headline?: string
  /**
   * The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog.
   */
  confirm?: { label: string, onPress: () => void }
  /**
   * An optional dismiss action beside confirm (the modal anatomy's text-button
   * pair). The caller's `onPress` runs first, then `onDismiss`.
   */
  dismiss?: { label: string, onPress?: () => void }
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}
