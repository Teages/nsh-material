Canonical layouts are Material's reusable content models for adapting the same content to the room a window has. `nsh-material` gives you the responsive tokens and state contract; the composition and selection stay with the caller.

## Usage

Read `windowSize().width` inside a `computed()` or a JSX expression to switch between one-pane, two-pane, and multi-column arrangements without remounting the data.

```tsx
import { computed, View, windowSize } from 'nsh'
import { Card } from 'nsh-material'

const columns = computed(() => (windowSize().width >= 840
  ? 2
  : 1))

function Feed(props: { items: { id: string, title: string }[] }) {
  return (
    <View class="flex-row flex-wrap gap-3">
      <Each of={props.items} key={item => item.id}>
        {item => (
          <Card style={{
            width: columns() === 2
              ? '48%'
              : '100%'
          }}
          >
            {item().title}
          </Card>
        )}
      </Each>
    </View>
  )
}
```

## List-detail

The list pane and the selected item's detail share the window from the medium class (600pt) up; below it there is one pane at a time — the list, then the detail with a way back. The selection is the caller's: a row press moves it, and the composition reports it without answering for the caller.

## Supporting pane

A wide main pane carries the content people came for; the supporting pane keeps actions related to it beside it, visible, instead of hiding them behind a menu. The two panes wrap into a column when the window cannot hold both.

## Feed

Cards flow down one column and split into two from the expanded class (840pt) up. The rule is a live read, so a resize reflows the same data:

```tsx
const columns = computed(() => (windowSize().width >= 840
  ? 2
  : 1))
```

`windowSize()` is the size of the surface the app renders into — the screen, the window, or the host view an app is embedded in — so the same breakpoints hold on every platform. See [Layout, Overlays & Accessibility](/guide/layout-and-overlays) and [Controlled State & Styling](/guide/controlled-state).
