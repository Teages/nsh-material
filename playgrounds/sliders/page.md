`Slider` selects a single value or a range along a track. It comes in Expressive size sets and supports standard, centered and range behaviours.

## Usage

```tsx
import { signal } from 'nsh'
import { Slider } from 'nsh-material'

function VolumeSlider() {
  const value = signal(50)

  return (
    <Slider
      value={value()}
      onChange={next => value.set(next)}
      min={0}
      max={100}
      step={10}
      stops
      labeled
      accessibilityLabel="Volume"
    />
  )
}
```

```tsx
import { signal } from 'nsh'
import { Slider } from 'nsh-material'

function PriceRange() {
  const range = signal<[number, number]>([20, 80])

  return (
    <Slider
      value={range()[0]}
      value2={range()[1]}
      onChangeRange={next => range.set(next)}
      size="m"
      accessibilityLabel="Price"
    />
  )
}
```

## Behavior

- Size sets: XS (16dp track, default), S (24dp), M (40dp), L (56dp) and XL (96dp).
- Behaviours: standard, centered (the fill grows from the track's midpoint, for a single value straddling zero) and range (`value2` adds a second handle). In range mode the track sorts the two ends even when the slots cross; `onChangeRange` reports `[value, value2]` in slot order, not sorted.
- Vertical sliders are standard single-mode only. The caller gives the height, and zero sits at the bottom unless `topToBottom` asks for a top-minimum orientation.
- `step` snaps both the drag and the keys onto a grid measured from `min`; `stops` draws one 4dp indicator per grid value; `labeled` shows the value indicator above the active handle while dragging.
- `insetIcon` sits inside the leading end of the track (sizes M–XL, standard sliders). Icons outside the ends are the caller's composition; an icon riding at the thumb is the `thumb` slot composing the default `SliderThumb` bar with an icon.
- `thumb` and `track` slots replace the default layers, and each receives the live `SliderState` (both values, fraction, dragged/focused/disabled, orientation, dimensions and colours). Anchor positioning stays the component's.
- A `thumb` slot draws the whole thumb, keyboard focus ring included: M3 specifies a ring for the default handle only, so the component paints none inside the slot, in single and range mode alike. In range mode the slot sits beside the thumb's accessibility box rather than inside it, so `state.focused` is its only focus channel there and reads pointer focus as keyboard focus (there is no separate JS focus-visible signal); in single mode the root's `group/md-slider` reaches the slot, so `group-focus-visible/md-slider:` can gate a keyboard-only ring.
- `disabled` shows the disabled colours and takes no touches or keys.

## Accessibility

- Single mode renders one `adjustable` control named by `accessibilityLabel` (default "Slider") with `min`/`max`/`now` value and `increment`/`decrement` actions.
- Range mode renders the root as a `group` with two `adjustable` thumb controls, each named with the caller label plus its start/end role, reporting the value range that thumb can still move inside, with its own `increment`/`decrement` actions. Each thumb is its own focus stop.
- With the control focused, arrow keys step along the axis (Left/Right horizontally, Up/Down vertically), Home/End jump to the bounds, Page Up/Page Down move a larger page, and held keys repeat. Space/Enter are consumed so keyboard activation never snaps the slider to its minimum.
- Disabled sliders cannot be focused or adjusted.
