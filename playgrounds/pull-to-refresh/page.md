`PullToRefresh` wraps a scroll surface and triggers a refresh when the user pulls it past a threshold. Give the scroll surface a bounded box with content to pull.

## Usage

```tsx
import { signal, Text, View } from 'nsh'
import { PullToRefresh } from 'nsh-material'

function Feed() {
  const refreshing = signal(false)
  const reload = () => {
    refreshing.set(true)
    // Fetch fresh content, then call refreshing.set(false).
  }
  return (
    <View style={{ height: 400 }}>
      <PullToRefresh
        refreshing={refreshing()}
        onRefresh={reload}
        threshold={80}
      >
        <View class="p-4">
          <Text>Feed content</Text>
        </View>
      </PullToRefresh>
    </View>
  )
}
```

## Behavior

- **Default indicator**: the M3 Expressive contained `LoadingIndicator` — a 48dp `primaryContainer` box whose shape is driven by the pull progress and keeps morphing in a loop while refreshing.
- **Baseline indicator**: `indicatorVariant="baseline"` opts into the baseline circular arc/spinner chrome — a 40dp `surfaceContainerHigh` box that follows the pull and carries a level-2 shadow only while pulling or refreshing.
- **Custom indicator**: the `indicator` slot receives the pull value so the app can draw its own indicator while the wrapper keeps the geometry (clipping above the content and translating with the pull).
- **Refresh contract**: `refreshing` is controlled by the caller. When the pull passes `threshold` (default 80dp, also the overlay height while refreshing), the wrapper calls `onRefresh`. A refresh is never started while `refreshing` is true or while `disabled` is set; `disabled` also refuses scrolling.
- **Input limits**: a desktop mouse cannot pull. The scroll surface carries a `"refresh"` accessibility action for the same trigger, which is also the path for assistive technology that cannot perform a pull gesture.

## Accessibility

- The scroll surface is a focusable `group` by default and exposes a custom `refresh` accessibility action, labeled by `refreshActionLabel` (default `"Refresh"`), when a refresh can start.
- While a refresh is in flight, an invisible `progressbar` reports busy with `refreshLabel` (default `"Refreshing"`), and the scroll surface also reports busy.
- `refreshLabel` also names the trigger reason for assistive technology.
