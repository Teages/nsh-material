A segmented button picks one option from a small set, or — with `multiple` —
any number of them. The group starts empty when `value` is `[]`; a single-select
group reports a one-item selection and a multiple group toggles the pressed id.

A segment may carry a label, a leading icon or both, or be icon-only (then it
needs an `accessibilityLabel`). While selected, the leading slot shows the check
icon in place of the icon.

The group's `label` names it for screen readers: a `radiogroup` when
single-select, a `group` when multiple. On iOS a labeled view is one element and
`radiogroup` is not a container role, so a single-select group stays unnamed
there.
