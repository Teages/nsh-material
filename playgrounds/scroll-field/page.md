`ScrollField` selects one value from a scrolling wheel with drag, tap, keyboard or accessible increment/decrement actions. It can swap to a paired text entry for keyboard users.

## Usage

```tsx
import { signal } from 'nsh'
import { ScrollField } from 'nsh-material'

function MinuteField() {
  const value = signal(30)
  const mode = signal<'scroll' | 'input'>('scroll')

  return (
    <ScrollField
      count={60}
      value={value()}
      onValueChange={next => value.set(next)}
      formatItem={index => String(index).padStart(2, '0')}
      height={200}
      itemHeight={52}
      allowTextInput
      mode={mode()}
      onModeChange={next => mode.set(next)}
      accessibilityLabel="Minute"
    />
  )
}
```

## Behavior

- `count` options (or labelled `values`) scroll with one selected `value`, committed one row at a time by drag, tap, arrow keys or adjustable accessibility actions. `onValueChange(next)` reports the new index.
- A looping list (default, `looping`) wraps past both ends; a finite list (`looping={false}`) stops at its first and last option.
- Rows travel toward the selected style: each row's colour and type blend by its distance from the centre slot while the wheel moves, and land on the selected row when it snaps. `itemTypeRole` styles unselected rows; `selectedTypeRole` and `selectedTypeSet` style the selected one.
- `height` sets the visible wheel height (default 200dp, minimum 120dp) and `itemHeight` the distance between rows (default 52dp). The field hugs to the minimum width of its size — `digits`: 100dp for two digits, 120dp for three, 186dp for four — unless `width` fixes or fills it. `shape` defaults to `large`.
- The wheel reaches its option on the selection spring; `selectionAnimationSpec` replaces it. A release settles on the row it is over, while `flingBehavior: { maxFlingItems }` lets a fast release walk on up to that many options.
- Keyboard entry pairs a wheel with a text entry: `allowTextInput` lets Space/Enter swap the wheel for it, and a caller placing a keyboard toggle beside the field can hold `mode` (controlled) and handle `onModeChange`. The entry commits what `parseInput` reads as an option and falls back to the committed one otherwise; Escape returns to the wheel.
- Fields compose: an hour field beside a minute field reads as a time picker, and a value field beside a unit field as one amount. `handleRef` exposes `selectedOption`, `targetOption`, `scrollToOption` and `animateScrollToOption`.

## Accessibility

- The wheel host is an `adjustable` control with `accessibilityLabel` naming its range, an `accessibilityValue` carrying min/max/current and spoken text (`"value, 2 of 8"` by default; `formatValueText` customizes it), and `increment`/`decrement` accessibility actions.
- While the wheel holds focus, Up/Down step one option, Page Up/Page Down move a page, Home/End jump to the first/last option, and Space/Enter activate the field: swapping to the text entry when `allowTextInput` is set, otherwise confirming a travelling selection immediately.
- In `input` mode the text entry is the named, focusable element instead; rows of the wheel are not separate stops.
- A caller-provided keyboard toggle beside the field should carry an accessible label and reflect the current `mode`.
