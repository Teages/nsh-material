Progress indicators come as a linear bar or a ring, each flat or wavy: `LinearProgress`, `CircularProgress`, `WavyLinearProgress` and `CircularWavyProgress`.

## Usage

```tsx
import { signal, View } from 'nsh'
import {
  CircularProgress,
  CircularWavyProgress,
  LinearProgress,
  WavyLinearProgress,
} from 'nsh-material'

function UploadProgress() {
  const progress = signal(0.6)
  return (
    <View class="flex-col gap-4">
      <LinearProgress value={progress()} accessibilityLabel="Upload progress" />
      <CircularProgress value={progress()} accessibilityLabel="Upload progress" />
      <WavyLinearProgress value={progress()} amplitude={3} wavelength={40} />
      <CircularWavyProgress
        indeterminate={false}
        value={progress()}
        wavelength={15}
      />
    </View>
  )
}
```

## Behavior

- **Determinate and indeterminate**: a `value` makes the flat forms determinate and draws only that share of the track; without one they run their indeterminate animation. `WavyLinearProgress` does the same for a finite value. `CircularWavyProgress` loops by default (`indeterminate` defaults to `true`): pass `indeterminate={false}` with a `value` for the determinate wavy arc.
- **Wavy forms**: both treat a missing or non-finite value (`NaN`, `±Infinity`) as indeterminate and hand off smoothly between the loop and the determinate shape on the same canvas. Both accept `amplitude` and `wavelength`; the ring derives its wave count from `wavelength` unless `waves` is given.
- **Stop indicator**: a determinate linear bar draws a 4dp stop dot at the track's end (`stopIndicator`, default `true`). Keep it when the track's contrast against the surface is below 3:1 — the dot marks where progress ends.
- **Embedded indicators**: inside another component, pass the same color as that component's label or icon and remove the track. Both linear forms (`LinearProgress` flat or `shape="wavy"`, and `WavyLinearProgress`) accept `trackColor={null}` to drop the track. The circular rings cannot remove their track with `null`: a determinate ring keeps its token track, and an indeterminate ring draws none unless `trackColor` is passed.
- **Sizing**: `LinearProgress` defaults to 4dp height (the wavy forms draw on the 10dp row) and `CircularProgress` defaults to 40dp; rings take `size` and `strokeWidth`.

## Accessibility

- Every form exposes the `progressbar` role. The determinate shape announces its percentage value; the indeterminate loop reports busy.
- Provide a descriptive `accessibilityLabel`; the default is `"Loading"`.
