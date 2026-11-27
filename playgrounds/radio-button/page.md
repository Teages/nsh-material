Radio buttons let people select one option from a set of options.

## Standalone

`Radio` carries no group rule: it reports every press and never clears
itself, so the caller decides what a second press means. A `label` makes the
text part of the control — one 48dp row, one accessibility element.

## Group

`RadioGroup` is single-select: pressing the already-selected row is a no-op,
and the rows form one Tab stop where the arrow keys move focus and
selection. Its `label` names the group where the platform keeps a labeled
group's children (Android, macOS, web); an iOS platform limit turns a labeled
view into one element, which would hide the rows' own names.
