A window size class is a label for how much room a window has. Material defines five classes, and an app changes its layout at each cutoff rather than at a pixel size:

| Class | Width |
|---|---|
| Compact | under 600pt |
| Medium | 600–839pt |
| Expanded | 840–1199pt |
| Large | 1200–1599pt |
| Extra-large | 1600pt and above |

## Usage

`windowSizeClass(width)` classifies any width, and `useWindowSizeClass()` returns a reactive accessor for the current window. `WINDOW_SIZE_BREAKPOINTS` exposes the starting widths (`medium: 600`, `expanded: 840`, `large: 1200`, `extraLarge: 1600`).

```tsx
import { computed, Text, windowSize } from 'nsh'
import {
  useWindowSizeClass,
  WINDOW_SIZE_BREAKPOINTS,
  windowSizeClass,
} from 'nsh-material'

function WindowBadge() {
  const sizeClass = useWindowSizeClass()
  const narrow = computed(() => windowSize().width < WINDOW_SIZE_BREAKPOINTS.expanded)
  return (
    <Text>
      {`${sizeClass()} · narrow: ${narrow()}`}
    </Text>
  )
}

const chosenClass = windowSizeClass(720)
```

## Using the classes

The class is the first thing a layout decides. A compact window shows one pane; a medium one can hold a list beside its detail or a rail beside its content; from expanded up there is room for both panes and a permanent drawer.

The library's own responsive rules use the three lower cutoffs: `NavigationSuite` picks the bottom bar under 600pt, the collapsed rail from 600pt, and the expanded rail from 840pt (with `layout="drawer"` as an explicit drawer opt-in), and the canonical feed splits into two columns at 840pt. An app that needs the large and extra-large refinements adds them itself.

`windowSize()` is the surface the app renders into (the screen, the window, or the host view an app is embedded in). It is reactive: read it in a JSX expression or a `computed()` and the layout follows a resize or rotation without a listener. See [Layout, Overlays & Accessibility](/guide/layout-and-overlays).
