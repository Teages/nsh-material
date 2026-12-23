`TextField` lets people enter text into a UI. `SecureTextField` adds a password visibility toggle, and `ConnectedTextFields` joins outlined fields under one shared outline.

## Usage

```tsx
import { signal } from 'nsh'
import { TextField } from 'nsh-material'

function EmailField() {
  const email = signal('')
  return (
    <TextField
      label="Email"
      value={email()}
      onChange={event => email.set(event.value)}
      supportingText="We'll only use this for receipts"
      autoComplete="email"
    />
  )
}
```

```tsx
import { signal, View } from 'nsh'
import { ConnectedTextFields, SecureTextField } from 'nsh-material'

function AccountFields() {
  const password = signal('')
  const first = signal('')
  const last = signal('')
  return (
    <View class="flex-col gap-4">
      <SecureTextField
        label="Password"
        value={password()}
        onChange={event => password.set(event.value)}
      />
      <ConnectedTextFields
        fields={[
          {
            label: 'First name',
            value: first(),
            onChange: event => first.set(event.value),
          },
          {
            label: 'Last name',
            value: last(),
            onChange: event => last.set(event.value),
          },
        ]}
      />
    </View>
  )
}
```

## Behavior

### Appearance and variants

- `appearance` picks the M3 Expressive field (default: rounded 12dp container with no active indicator, the label floating inside both variants, an inset 3dp focus indicator, label-small floating labels and supporting text) or the M3 baseline (`filled` / `outlined`: 4dp corners, the filled underline, the label on the outlined border).
- `variant` picks `outlined` (default underline-free border) or `filled` container. Its bottom indicator only appears on `appearance="baseline"`, since the default Expressive appearance omits it.
- Both variants share the floating label, leading and trailing icon slots, `prefix` and `suffix` (with `prefixLabel` / `suffixLabel` spoken names), and the supporting row — `supportingText` plus the `maxChars` counter. `maxChars` is display-only and does not cap input.
- `multiline` grows past the 56dp minimum; with `rows`, the height is fixed in text rows and the content scrolls. `autoComplete` and `ios` are forwarded to the input for autofill, and `inputRef` / `autoFocus` support programmatic focus.

### States

- `error` recolors the label, outline or indicator, trailing icon and supporting text.
- `disabled` blocks edits and focus; `readOnly` keeps the enabled look and focus but refuses edits. `density="dense"` opts into the 48dp container and 4dp vertical padding.
- `placeholder` shows as a hint on the input line once the label floats, while the value is empty.

### Compositions

- `SecureTextField` masks the text and adds a visibility toggle named by function (`"Show password"` / `"Hide password"`, customizable with `showLabel` / `hideLabel`). `visible` is controlled when passed; otherwise an internal state starts hidden and the toggle flips it, reporting `onVisibleChange`.
- `ConnectedTextFields` takes an array of field props and joins them under one shared outline. The group coordinates only the border state, so labels, inputs and carets stay per field; outer corners round and seams stay square. The group forces `variant="outlined"` and drops `supportingText` / `maxChars` — put helper text outside the group.

## Accessibility

- The input carries its own accessible name from `accessibilityLabel`, defaulting to `label` (there is no label-for association). `supportingText` is read as the input's description.
- `readOnly` appends `", read-only"` to the accessible name and sets the hint to `"Read-only"`. The secure visibility toggle is named by its current function label, and each connected field keeps its own label and input.
