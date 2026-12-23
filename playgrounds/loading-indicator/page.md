`LoadingIndicator` is the Expressive shape-morph loading loop. `ContainedLoadingIndicator` draws the same morph inside a colored container.

## Usage

```tsx
import { View } from 'nsh'
import { ContainedLoadingIndicator, LoadingIndicator } from 'nsh-material'

function LoadingRow() {
  return (
    <View class="flex-row items-center gap-4">
      <LoadingIndicator accessibilityLabel="Loading the news feed" />
      <ContainedLoadingIndicator
        progress={0.4}
        accessibilityLabel="Uploading photo"
      />
    </View>
  )
}
```

## Behavior

- **Indeterminate and determinate**: without `progress`, the indicator runs indefinitely. With a `progress` value from 0 to 1, it freezes at that value — the morph between the circle and the soft burst, rotated by the progress. `progress` also accepts a native animated node so the canvas can morph on the UI thread.
- **Contained variant**: the container is a background rather than a smaller stage: the inner canvas takes the whole footprint and shrinks its own drawing. It defaults to the `primaryContainer` fill with an `onPrimaryContainer` shape; the plain indicator defaults to `primary`.
- **Sizing**: `size` is the square edge in points, default 48 and clamped to 24–240; the morph draws at 38/48 of that edge.
- **Display-only**: the indicator takes no presses and renders no interactive affordance.
- **Color**: `color` overrides the morph color and accepts an animated color. `ContainedLoadingIndicator` also takes `containerColor` to override its background.
- **When to use which**: Material 3 does not recommend turning a loading indicator into a progress indicator. Use a loading indicator for an unknown-length wait and a progress indicator when progress is known; do not swap one for the other mid-wait.

## Accessibility

- The indicator has the `progressbar` role. Name its purpose rather than the component — for example `"Loading the news feed"`, not `"Loading"` (the default label).
- The indeterminate loop reports busy; the determinate form announces the progress value.
- The contained variant hides its inner canvas from assistive technology so the container is the one progressbar node.
