`ScrollArea` is a native scroll view with an overlaid scrollbar. `Scrollbar`, `InteractiveScrollbar` and `ScrollArea` cover visual-only bars, pressable bars and the full scroll host.

## Usage

```tsx
import { Text, View } from 'nsh'
import { ScrollArea } from 'nsh-material'

function LongList() {
  return (
    <View style={{ height: 240, width: '100%' }}>
      <ScrollArea interactive fade={false}>
        <View class="flex-col gap-2 p-4">
          <Text>Row 1</Text>
          <Text>Row 2</Text>
          <Text>Row 3</Text>
        </View>
      </ScrollArea>
    </View>
  )
}
```

```tsx
import { signal } from 'nsh'
import { InteractiveScrollbar } from 'nsh-material'

function CustomScrollbar() {
  const offset = signal(0)

  return (
    <InteractiveScrollbar
      offset={offset()}
      contentSize={1200}
      viewportSize={400}
      crossAxisSize={320}
      onScrollTo={next => offset.set(next)}
    />
  )
}
```

## Behavior

- `ScrollArea` overlays a bar on its viewport. By default the bar is visual-only: it appears only while the content overflows and shows the position and amount of content.
- The thumb is 4dp wide in the `outline` role at 0.7 alpha, with a 2dp track inset along the scroll axis, and never shrinks past 24dp.
- With `fade` on (default), a scroll reveals the bar and it fades 400ms (`fadeDelay`) after the last scroll; `fade={false}` keeps it visible while the content overflows. `fadeDuration` controls the fade itself.
- `direction="rtl"` moves the vertical bar to the left edge and mirrors horizontal travel.
- `interactive` makes the bar pressable: the track is 8dp wide, 2dp in from the edge, and only that strip is a touch target, so content under the rest of the bar still scrolls by finger. Dragging the thumb scrolls the content, pressing the track jumps to that position, and hovering the track shows and holds the bar. The thumb uses the `outline` role at 0.70 opacity, 0.80 when hovered, and 0.95 when pressed or dragged. A faded-out bar takes no presses until a scroll or hover shows it.
- `showScrollbar={false}` hides the bar, `horizontal` switches the scroll axis, and `onScrollbarVisibilityChange` / `onMetricsChange` report visibility and metrics.
- `Scrollbar` draws the same visual-only bar from supplied metrics; `InteractiveScrollbar` is the standalone interactive bar for a scroll host the app owns. It takes the metrics as props, reports presses through `onScrollTo(offset)` and interaction changes through `onThumbInteractionChange`; `disabled` draws the bar without taking presses.

## Accessibility

- The scroll area exposes its scroll host as a `group` (or the caller's `role`) with `accessibilityLabel` defaulting to `"Scrollable content"`. The visual-only bar is hidden from assistive tech and adds no focus stop.
- Keyboard and screen-reader users scroll the content host directly; the interactive bar's thumb and track are pointer aids, while `onScrollTo` keeps the host offset in sync.
