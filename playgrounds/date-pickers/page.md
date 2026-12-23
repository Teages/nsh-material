Date pickers choose a single date or a date range. `DatePicker` is the docked calendar; `DatePickerDialog` and `DatePickerInputDialog` are the modal calendar and typed forms; `DateRangePicker` and `DateRangePickerDialog` pick a start → end range.

## Usage

```tsx
import { signal } from 'nsh'
import { Button, DatePicker, DatePickerDialog } from 'nsh-material'

function DepartureDate() {
  const value = signal<string | undefined>('2026-01-15')
  const open = signal(false)
  const calendar = signal(false)

  return (
    <>
      <DatePicker
        value={value()}
        onChange={iso => value.set(iso)}
        min="2024-01-01"
        max="2030-12-31"
        field={{
          label: 'Departure',
          onFocusChange: focused => calendar.set(focused),
        }}
        calendar={calendar()}
      />
      <Button label="Open calendar dialog" onPress={() => open.set(true)} />
      <DatePickerDialog
        open={open()}
        onDismiss={() => open.set(false)}
        value={value()}
        onChange={iso => value.set(iso)}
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
import { Button, DateRangePicker, DateRangePickerDialog } from 'nsh-material'

function TripDates() {
  const range = signal<{ start?: string, end?: string }>({ start: '2026-01-15', end: '2026-01-20' })
  const open = signal(false)

  return (
    <>
      <DateRangePicker
        start={range().start}
        end={range().end}
        onChange={next => range.set(next)}
      />
      <Button label="Edit range" onPress={() => open.set(true)} />
      <DateRangePickerDialog
        open={open()}
        start={range().start}
        end={range().end}
        onDismiss={() => open.set(false)}
        onChange={next => range.set(next)}
        confirm={{
          label: 'Save',
          onPress: () => open.set(false)
        }}
      />
    </>
  )
}
```

## Behavior

- The docked picker is a container-high card with a nav row (month and year menus), a weekday row and 48dp day cells; a press reports the day immediately through `onChange`. `field` adds an MM/DD/YYYY entry above the grid that commits on Enter or blur; `calendar` mounts the calendar under it (default `true`), and `field.onFocusChange` lets the caller drop it down on focus.
- `DatePickerDialog` and `DatePickerInputDialog` carry a draft that dies when the dialog closes: edits change only the draft, and `value`/`onChange` change on confirm after validation. The input dialog swaps the calendar for the typed entry and shares the header edit/calendar actions.
- `min` and `max` clamp selection and navigation; `disabledDates` blocks individual days; `startWeekday` sets the first column (`0` Sunday default, `1` Monday).
- `DateRangePicker` runs one start → end state machine: the first press sets the start, the second sets the end, and a press inside the range restarts it. `disabledDates` blocks endpoints only, so a range may span them; `header={false}` keeps the bare grid; `focusOnMount` moves focus to the active day; `DateRangeHeadline` is exported for custom headers.
- `DateRangePickerDialog` hosts the range draft; its optional `dismiss` action `{ label, onPress? }` runs its handler before reporting `onDismiss`.
- All three dialogs are controlled by `open`; a scrim tap or Escape calls `onDismiss`. `confirm` is `{ label, onPress }`: `onPress` runs after the validated draft commits through `onChange`. Omit `confirm` for a view-only dialog; an invalid typed entry cannot be committed, while an empty entry commits `undefined` (a clear).

## Accessibility

- The calendar is a `grid`; day cells are buttons with full date labels and selected/disabled state. Each grid is one Tab stop on its active day. With a day focused, arrow keys move between days, Page Up/Down move by month, Home/End jump within the month, Shift+Page Up/Down move by year, Shift+M opens month list, Shift+Y opens year list, and Enter selects the focused day.
- Month and year triggers are buttons named by the shown month and year and open "Month list"/"Year list" menus; the nav arrows are named "Previous month" and "Next month".
- Modal pickers are dialogs named by their headline; typed fields are named with their label and MM/DD/YYYY format; the range dialog is a group named by its headline and announces range changes. Scrim press and Escape dismiss only when `onDismiss` is provided.
