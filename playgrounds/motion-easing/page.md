Easing curves and duration tokens control timing animations. Each track in the playground runs a real timing animation on the curve and duration it names; pressing it plays the curve and pressing again reverses it from its current position.

## Usage

Use the static timing tokens for animations outside a theme scope, or read the theme rows with `durationFrom` and `easingFrom` so token overrides reach the animation.

```tsx
import { Animated, createAnimatedValue } from 'nsh'
import {
  DURATION,
  EASING_EMPHASIZED_DECELERATE,
} from 'nsh-material'

const progress = createAnimatedValue(0)

function slideIn() {
  void Animated.timing(progress, {
    toValue: 1,
    duration: DURATION.medium4,
    easing: EASING_EMPHASIZED_DECELERATE,
  }).start()
}
```

## Easing and duration tokens

The easing presets are `EASING_EMPHASIZED`, `EASING_EMPHASIZED_DECELERATE`, `EASING_EMPHASIZED_ACCELERATE`, `EASING_STANDARD`, `EASING_STANDARD_DECELERATE`, and `EASING_STANDARD_ACCELERATE`. Duration tokens range from `short1` (50 ms) to `extraLong4` (1000 ms) through the named `short`, `medium`, `long`, and `extraLong` steps in `DURATION`.

The suggested pairings are:

- An element entering the screen: emphasized decelerate over `medium4` (400 ms).
- An element exiting permanently: emphasized accelerate over `short4` (200 ms).
- An on-screen change: emphasized over `long2` (500 ms).

For theme-aware animations, `durationFrom(md, name)` and `easingFrom(md, path)` read the current theme (`easingFrom` accepts `'standard'`, `'standard.decelerate'`, `'emphasized.decelerate'`, and the other `EasingPath` values). `bezierFrom(md, path)` returns the same curve as a CSS `cubic-bezier(...)` string for view transitions. See [Layout, Overlays & Accessibility](/guide/layout-and-overlays).
