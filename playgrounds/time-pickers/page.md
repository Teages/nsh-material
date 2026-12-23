Time pickers choose a time in a 12-hour or 24-hour clock. `TimePicker` is the clock dial, `TimeInput` the text-entry form, `TimeScroll` the Expressive scrolling wheels, `SwitchableTimePicker` combines dial and input, and `TimePickerDialog` wraps either mode in a modal.

## Usage

```tsx
import { signal } from 'nsh'
import { Button, TimePicker, TimePickerDialog } from 'nsh-material'

function AppointmentTime() {
  const value = signal<string | undefined>('09:30')
  const open = signal(false)

  return (
    <>
      <TimePicker
        value={value()}
        onChange={next => value.set(next)}
        variant={12}
        layout="auto"
        autoSwitchToMinute
      />
      <Button label="Pick a time" onPress={() => open.set(true)} />
      <TimePickerDialog
        open={open()}
        onDismiss={() => open.set(false)}
        value={value()}
        onChange={next => value.set(next)}
        variant={12}
        mode="input"
        confirm={{
          label: 'OK',
          onPress: () => open.set(false)
        }}
      />
    </>
  )
}
```

```tsx
import { signal } from 'nsh'
import { SwitchableTimePicker, TimeInput, TimeScroll } from 'nsh-material'

function OtherTimeInputs() {
  const value = signal<string | undefined>('09:30')
  const mode = signal<'dial' | 'input'>('dial')

  return (
    <>
      <SwitchableTimePicker
        value={value()}
        onChange={next => value.set(next)}
        mode={mode()}
        onModeChange={next => mode.set(next)}
        variant={24}
      />
      <TimeInput
        value={value()}
        onChange={next => value.set(next)}
        variant={24}
        minuteStep={5}
        steppers
      />
      <TimeScroll
        value={value()}
        onChange={next => value.set(next)}
        variant={24}
      />
    </>
  )
}
```

## Behavior

- The dial picker has a display row and a 256dp clock face. The 24-hour face has an outer 1–12 ring and an inner 13–23 ring; the 12-hour face has one ring and an AM/PM pair.
- Picking an hour advances to the minute phase by default (`autoSwitchToMinute`). Activating a display field — a press, or Enter/Space on the focused one — moves the phase to it. The display fields are toggles, not text inputs: they switch the dial between hours and minutes and never take a keystroke; typing a time belongs to `TimeInput`.
- The AM/PM pair is a radio group whose halves carry no outline. `layout` places the display column beside the face (`"horizontal"`), above it (`"vertical"`), or by the window shape (`"auto"`). `phase` and `onPhaseChange` expose the active phase.
- `TimeInput` is the text-entry mode: two fields, an AM/PM segment when the clock is 12-hour, the +/- minute steppers (`minuteStep`, `steppers`) and the supporting/error line. `error` is caller state: the fields paint it and the supporting text takes its colour. `onChange` reports a normalized `"HH:MM"` whenever both fields are valid, or `undefined` when either is cleared; `onValidityChange` reports validity flips. `minuteStep` affects steppers only.
- `vibrant` selects the Expressive colour and metric set on every picker. `TimePicker` and `SwitchableTimePicker` take `contained` (default `true`) to draw the picker's own container card — no fill, elevation, shape or padding when `false`. `TimeInput` is contained; `TimeScroll` is uncontained unless `contained` is set.
- `SwitchableTimePicker` is one picker with both modes and the keyboard/clock toggle; the committed value and dial phase survive the swap. `mode` may be controlled with `onModeChange`.
- `TimeScroll` is the Expressive scrolling form: two wheel fields for hours and minutes, plus the period column for the 12-hour clock.
- `TimePickerDialog` is the modal. Edits touch only its draft; confirm commits the draft (an `undefined` draft commits a clear) and refuses an invalid pair. Its card can host either the input or the dial via `mode`. A Cancel action shows by default unless `cancel={false}`; its press calls the action's `onPress` if given, otherwise `onDismiss`. A scrim tap or Escape also calls `onDismiss`; `confirm.onPress` runs after the draft commits through `onChange`.

## Accessibility

- The dial face is a labelled group; each hour and minute number is a button named with its phase and value ("Hour 1 of 12"). The dial numbers of the active phase form one roving Tab stop: arrow keys move focus around the face (wrapping), and Enter/Space select the focused number.
- Display fields are buttons named with the current hour or minute and reporting the active phase; the AM/PM selector is a `radiogroup` named "AM or PM" with radio halves.
- Input fields are named "Hour"/"Minute" (prefixed by the group label when `accessibilityLabel` is given), and the steppers are named "Decrease/Increase {label} by N minute(s)". The dialog card is labelled by `headline` (default "Select time"), the mode toggle button reads "Toggle input picker" / "Toggle dial picker", and scrim/Escape dismissal requires `onDismiss`.
