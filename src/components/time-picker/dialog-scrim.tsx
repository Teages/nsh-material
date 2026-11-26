/**
 * The time dialog's scrim: M3 black at 32%, a BACKDROP that reports the outside press through the
 * family's dismissal channel and stays out of the Tab order.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerDialogModel } from './dialog-model'

import { View } from 'nsh'

export function TimePickerDialogScrim(props: { model: TimePickerDialogModel }) {
  const m = props.model
  return (
    <>
      {/* The family's scrim + card INSIDE the native modal popup (the
         ModalSurface centers the card; the scrim fills the layer). The
         scrim: M3 black @ 32% (androidx ScrimTokens.ContainerOpacity =
          0.32f; the time set has no scrim rows). A BACKDROP, not a control:
          it takes the outside press and reports it through the family's
          dismissal channel (`onDismissAttempt('backdrop')`), and is hidden
          from assistive tech and the Tab order (the audited dialog.tsx
          pattern — a labelled pressable scrim would be ONE iOS element and
          hide the card's controls). */}
      <View
        testID={m.props.testID
          ? `${m.props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => m.props.onDismissAttempt('backdrop')}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: m.tokens.dialog.scrim(),
          },
          m.scrim.style,
        ]}
      />
    </>
  )
}
