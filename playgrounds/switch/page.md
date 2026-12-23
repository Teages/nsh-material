`Switch` toggles one setting on or off. It supports press and horizontal drag, optional state icons and controlled `checked` state.

## Usage

```tsx
import { signal } from 'nsh'
import { Switch } from 'nsh-material'

function WifiToggle() {
  const enabled = signal(false)

  return (
    <Switch
      checked={enabled()}
      onChange={next => enabled.set(next)}
      icons="selected"
      accessibilityLabel="Wi-Fi"
    />
  )
}
```

## Behavior

- `checked` is controlled (default `false`); pressing or dragging past the midpoint calls `onChange(next)`.
- The handle rests at 16dp off, 24dp on or with an icon, and grows to 28dp while pressed. It is drawn as one 24dp box carrying those diameters as a scale (`16/24`, `28/24`), because width and height cannot animate here; this also keeps the release from overshooting the 28dp maximum. The slide travel is 20dp (24dp bound less a 4dp inset).
- Drag is part of the control: a horizontal pan claimed past the 6pt axis lock cancels the press, follows the finger, and selects on release past the midpoint of the travel. Velocity is never consulted. A press snaps the state and handle at once, so a flip under the finger only re-snaps the slide.
- `icons` picks the glyph configuration: omitted or `false` draws none, `"selected"` draws a check on the on-handle only, and `true` draws a check on and a close glyph off. No glyph is drawn while `disabled`.
- Hover draws an unbounded 40dp circle on the handle without blending the track; focus paints no circle and rings the track instead. Pressed ink stays clipped to the track's rounded frame while the hover circle extends past it.
- Disabled applies a single 0.12 opacity to the track fill and outline and takes no presses or drags.

## Accessibility

- The control is a `switch` reporting checked and disabled state.
- Its accessible name comes from `accessibilityLabel` and defaults to "Switch", since the track draws no text. Pass the visible row label when composing a row.
- Press and drag both toggle through the same press host; the control activates on press, so keyboard and assistive-tech activation work without dragging.
