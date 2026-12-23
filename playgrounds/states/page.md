A component's state is the feedback it paints on itself as it is hovered, focused, pressed, or dragged. The library paints these layers in the component — a `Button` or `Card` carries its hover and focus layer on the element itself and clips the ink ripple to its own rounded frame — so an app does not have to draw them.

| State | What the person did | Where the layer comes from |
|---|---|---|
| Hover | A pointer rests on the surface | `hover:` styles and `onMouseEnter` |
| Focus | The keyboard moved the focus (Tab) | `focus-visible:` — the keyboard's cue |
| Pressed | A press is held on the surface | the ink ripple plus the pressed layer |
| Dragged | A drag moved a control | the control's own drag geometry |

## Usage

Pass controlled values and handlers; the component paints its own state layers and reports interaction changes.

```tsx
import { signal, Text, View } from 'nsh'
import { Button, Card, Slider } from 'nsh-material'

function StateSamples() {
  const value = signal(40)
  return (
    <View class="flex-col gap-3">
      <Button variant="filled" label="Save" onPress={() => {}} />
      <Card variant="filled" onPress={() => {}}>
        <Text>Pressable card</Text>
      </Card>
      <Slider value={value()} labeled onChange={next => value.set(next)} />
    </View>
  )
}
```

## Focus and disabled behavior

A disabled surface takes no press and paints no state layer of any kind.

Focus is the keyboard's cue, not a press's: `focus-visible` shows when the keyboard moved the focus, so the layer and the ring ride that one state. A focus left behind by a press or tap draws neither; a ring or layer on `focus:` would frame the control after every click. A field that edits is the exception: it shows its focus indicator however it was focused, because the focus shows where typing goes.

The slider is the drag control: its handle narrows while dragged and, with `labeled`, the value indicator appears above it. A drag reports through `onChange`; the value stays with the caller. See [Controlled State & Styling](/guide/controlled-state) and [Layout, Overlays & Accessibility](/guide/layout-and-overlays).
