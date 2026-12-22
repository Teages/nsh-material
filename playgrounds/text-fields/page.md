Text fields let people enter text into a UI.

`appearance` picks the M3 Expressive field (default: `md.comp.textFields.*` —
a 12dp rounded container with no active indicator, the label floating inside
both variants, an inset 3dp focus indicator, label-small floating labels and
supporting text) or the M3 baseline (`md.comp.filledTextField.*` /
`md.comp.outlinedTextField.*`: 4dp corners, the filled underline, the label on
the outlined border). `variant` picks the outlined border or the filled
container; its bottom indicator only appears on `appearance="baseline"`, since the
default `appearance="expressive"` omits it. Both share the floating label, the
leading and trailing icon slots, the prefix and suffix, and the supporting row —
`supportingText` plus the `maxChars` counter. Supporting text is read as the
input's description by screen readers, and `autoComplete`/`ios` are forwarded to
the input for autofill.

## States

`error` recolours the label, outline or indicator, trailing icon and
supporting text. `disabled` blocks edits and focus; `readOnly` keeps the
enabled look and focus but refuses edits. `density: "dense"` opts into the
48dp container.

## Compositions

`SecureTextField` masks the text and adds the visibility toggle, named by
function ("Show password" / "Hide password"). `ConnectedTextFields` joins
outlined fields under one shared outline: the group coordinates the border
state only, so labels, inputs and carets stay per field, the outer corners
round and the seams stay square. The counter is display-only — the input is
not capped at `maxChars`.
