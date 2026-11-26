/**
 * TimePicker's colour resolver: the whole family's roles in one object, for the vibrant or the
 * standard set.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{TimePicker,ScrollField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 */

import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { TimePickerTokenSource } from './data'

/** The resolved colors of the whole time-picker family, for `vibrant` or the standard set. */
export interface TimePickerColorSet {
  container: AnimatedColor
  dial: StaticColor
  dialSelected: StaticColor
  dialUnselected: StaticColor
  handle: StaticColor
  center: StaticColor
  track: StaticColor
  timeSelectorSelectedContainer: AnimatedColor
  timeSelectorUnselectedContainer: AnimatedColor
  timeSelectorSelectedLabel: StaticColor
  timeSelectorUnselectedLabel: StaticColor
  periodSelectedContainer: StaticColor
  periodUnselectedContainer: StaticColor | null
  periodSelectedLabel: StaticColor
  periodUnselectedLabel: StaticColor
  periodOutline: StaticColor
  inputFieldContainer: StaticColor
  inputFieldFocusContainer: AnimatedColor
  inputFieldFocusOutline: AnimatedColor
  inputFieldLabel: StaticColor
  inputFieldFocusLabel: AnimatedColor
  inputFieldErrorContainer: AnimatedColor
  inputFieldErrorOutline: AnimatedColor
  inputSeparator: StaticColor
  scrollContainer: AnimatedColor
  scrollContent: StaticColor
  scrollSelectedContent: StaticColor
  headline: StaticColor
  supporting: StaticColor
  supportingError: AnimatedColor
  inputHeadline: AnimatedColor
  inputSupporting: StaticColor
  inputSupportingError: AnimatedColor
  inputPeriodSelectedContainer: StaticColor
  inputPeriodUnselectedContainer: StaticColor | null
  inputPeriodSelectedLabel: StaticColor
  inputPeriodUnselectedLabel: StaticColor
  inputPeriodOutline: StaticColor
}

export function timePickerColors(
  tokens: TimePickerTokenSource,
  opts?: { vibrant?: boolean },
): TimePickerColorSet {
  const picker = tokens.picker
  const input = tokens.input
  if (opts?.vibrant === true) {
    return {
      container: picker.vibrant.container(),
      dial: picker.vibrant.clockDial.container(),
      dialSelected: picker.vibrant.clockDial.selected(),
      dialUnselected: picker.vibrant.clockDial.unselected(),
      handle: picker.vibrant.selector(),
      center: picker.vibrant.selector(),
      track: picker.vibrant.selector(),
      timeSelectorSelectedContainer: picker.vibrant.timeSelector.selectedContainer(),
      timeSelectorUnselectedContainer: picker.vibrant.timeSelector.unselectedContainer(),
      timeSelectorSelectedLabel: picker.vibrant.timeSelector.selectedLabel(),
      timeSelectorUnselectedLabel: picker.vibrant.timeSelector.unselectedLabel(),
      periodSelectedContainer: picker.vibrant.periodSelector.selectedContainer(),
      periodUnselectedContainer: picker.vibrant.periodSelector.unselectedContainer(),
      periodSelectedLabel: picker.vibrant.periodSelector.selectedLabel(),
      periodUnselectedLabel: picker.vibrant.periodSelector.unselectedLabel(),
      periodOutline: picker.vibrant.periodSelector.outline(),
      inputFieldContainer: input.vibrant.fieldContainer(),
      inputFieldFocusContainer: input.vibrant.fieldFocusContainer(),
      inputFieldFocusOutline: input.vibrant.fieldFocusOutline(),
      inputFieldLabel: input.vibrant.fieldLabel(),
      inputFieldFocusLabel: input.vibrant.fieldFocusLabel(),
      inputFieldErrorContainer: input.vibrant.fieldErrorContainer(),
      inputFieldErrorOutline: input.vibrant.fieldErrorOutline(),
      inputSeparator: input.vibrant.separator(),
      scrollContainer: picker.vibrant.scroll.container.color(),
      scrollContent: picker.vibrant.scroll.content.color(),
      scrollSelectedContent: picker.vibrant.scroll.selectedContent.color(),
      headline: picker.headline.color(),
      supporting: picker.supportingText.color(),
      supportingError: picker.supportingText.error(),
      inputHeadline: input.headline.color(),
      inputSupporting: input.timeInputField.supportingText.color(),
      inputSupportingError: input.timeInputField.supportingText.error(),
      inputPeriodSelectedContainer: input.vibrant.periodSelector.selectedContainer(),
      inputPeriodUnselectedContainer: input.vibrant.periodSelector.unselectedContainer(),
      inputPeriodSelectedLabel: input.vibrant.periodSelector.selectedLabel(),
      inputPeriodUnselectedLabel: input.vibrant.periodSelector.unselectedLabel(),
      inputPeriodOutline: input.vibrant.periodSelector.outline(),
    }
  }
  return {
    container: picker.container.color(),
    dial: picker.clockDial.color(),
    dialSelected: picker.clockDial.selected.labelText.color(),
    dialUnselected: picker.clockDial.unselected.labelText.color(),
    handle: picker.clockDial.selector.handle.container.color(),
    center: picker.clockDial.selector.center.container.color(),
    track: picker.clockDial.selector.track.container.color(),
    timeSelectorSelectedContainer: picker.timeSelector.selected.container.color(),
    timeSelectorUnselectedContainer: picker.timeSelector.unselected.container.color(),
    timeSelectorSelectedLabel: picker.timeSelector.selected.labelText.color(),
    timeSelectorUnselectedLabel: picker.timeSelector.unselected.labelText.color(),
    periodSelectedContainer: picker.periodSelector.selected.container.color(),
    periodUnselectedContainer: null,
    periodSelectedLabel: picker.periodSelector.selected.labelText.color(),
    periodUnselectedLabel: picker.periodSelector.unselected.labelText.color(),
    periodOutline: picker.periodSelector.outline.color(),
    inputFieldContainer: input.timeInputField.container.color(),
    inputFieldFocusContainer: input.timeInputField.focus.container.color(),
    inputFieldFocusOutline: input.timeInputField.focus.outline.color(),
    inputFieldLabel: input.timeInputField.labelText.color(),
    inputFieldFocusLabel: input.timeInputField.focus.labelText.color(),
    inputFieldErrorContainer: input.timeInputField.container.color(),
    inputFieldErrorOutline: input.timeInputField.supportingText.error(),
    inputSeparator: input.timeInputField.separator.color(),
    scrollContainer: picker.scroll.container.color(),
    scrollContent: picker.scroll.content.color(),
    scrollSelectedContent: picker.scroll.selectedContent.color(),
    headline: picker.headline.color(),
    supporting: picker.supportingText.color(),
    supportingError: picker.supportingText.error(),
    inputHeadline: input.headline.color(),
    inputSupporting: input.timeInputField.supportingText.color(),
    inputSupportingError: input.timeInputField.supportingText.error(),
    inputPeriodSelectedContainer: input.periodSelector.selected.container.color(),
    inputPeriodUnselectedContainer: null,
    inputPeriodSelectedLabel: input.periodSelector.selected.labelText.color(),
    inputPeriodUnselectedLabel: input.periodSelector.unselected.labelText.color(),
    inputPeriodOutline: input.periodSelector.outline.color(),
  }
}
