The dial picker has a display row and a 256dp clock face. The 24-hour face has
an outer 1–12 ring and an inner 13–23 ring; the 12-hour face has one ring and
an AM/PM pair. Picking an hour advances to the minute phase by default
(`autoSwitchToMinute`); activating a display field — a press, or Enter or
Space on the focused one — moves the phase to it. The display fields are
toggles, not text inputs: they switch the dial between hours and minutes and
never take a keystroke (typing a time is the input picker's). The AM/PM pair
is a radio group whose halves carry no outline. `layout` places the display
column beside the face (`horizontal`), above it (`vertical`), or by the
window's shape (`auto`).

The input picker is the text-entry mode: two fields, the AM/PM segment when the
clock needs one, the +/- minute steppers (`minuteStep`, `steppers`) and the
supporting/error line. `error` is the caller's state; the fields paint it and
the supporting text takes its colour.

`vibrant` is the Expressive color and metric set, available on every picker.
`contained` draws the picker's own container card — no fill, elevation, shape
or padding without it; the dial and input are contained by default, the
scrolling fields uncontained.

`SwitchableTimePicker` is one picker with both modes and the keyboard/clock
toggle; the committed value and the dial phase survive the swap. `TimeScroll`
is the Expressive scrolling form: two wheel fields, plus the period column for
the 12-hour clock.

`TimePickerDialog` is the modal. Edits touch only its draft; confirm commits it
(an undefined draft commits a clear) and refuses an invalid pair. Its card can
host either the input or the dial (`mode`), and a Cancel action shows unless
`cancel` is off.
