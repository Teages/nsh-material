Text fields let people enter text into a UI.

`variant` picks the outlined border or the filled container with its bottom
indicator; both share the floating label, the leading and trailing icon
slots, the prefix and suffix, and the supporting row — `supportingText` plus
the `maxChars` counter.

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
