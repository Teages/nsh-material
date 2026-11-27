The docked picker is a container-high card with a nav row (month and year
menus), a weekday row and 48dp day cells; a press reports the day immediately
through `onChange`. Its optional text field takes a MM/DD/YYYY entry, and
`calendar` mounts the calendar under it — the guidelines' "a field until it is
focused, then the calendar drops down" is that focus handling, which the
caller wires through `onFocusChange`.

Modal pickers carry a draft that dies when the dialog closes: day presses
change the draft only, and `value`/`onChange` change on confirm, validated
against the current constraints. The modal input variant swaps the calendar
for the typed MM/DD/YYYY entry; the same dialog header offers the edit and
calendar actions.

`min` and `max` clamp both selection and navigation; `disabledDates` blocks
individual days (in a range they may still be spanned). `startWeekday` picks the
grid's first column: 0 is Sunday, 1 is Monday.

The range picker is one start → end state machine on the same grid: the first
press sets the start, the second sets the end, and a press inside the range
restarts it. `disabledDates` there blocks endpoints only, and `header={false}`
keeps the bare grid without the start → end headline.
