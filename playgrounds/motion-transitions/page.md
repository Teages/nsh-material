Motion transition patterns answer different moves. A top-level change fades through: the old content fades out, the content swaps, and the new content fades in. Forward and backward slides one page into a hierarchy and reverses on the way out; lateral does the same between peers, in unison and without a fade. A container transform grows a card into a detail surface and back. Enter and exit plays an element on its own, and skeleton loaders hold the place of content until it arrives.

## Usage

`navigationSharedAxis(md, { width })` builds the canonical forward horizontal shared-axis preset for destination switches. Hand it to `createPageTransition().go(spec, direction, swap)`: the controller applies `forward` or `backward` once through `withDirection`, so forward enters from the trailing side and backward mirrors the slide.

```tsx
import type { JSX } from 'nsh'
import { View } from 'nsh'
import {
  createPageTransition,
  navigationSharedAxis,
  useMaterialTheme,
} from 'nsh-material'

function PageHost(props: { width: number, children?: JSX.Element }) {
  const md = useMaterialTheme()
  const transition = createPageTransition()
  const navigate = (direction: 'forward' | 'backward', swap: () => void) => {
    void transition.go(navigationSharedAxis(md, { width: props.width }), direction, swap)
  }
  return <View style={transition.style}>{props.children}</View>
}
```

## Distances and timing

The slide distance follows Material's navigation transitions: a shared-axis slide is `0.2 ×` the pane's width (measured by the caller), and a lateral slide is the whole pane width. `SHARED_AXIS_SLIDE_FRACTION` publishes the shared-axis fraction. A container transform measures both frames (the card and the destination) and maps the target onto the source; its content fades in once the container arrives.

The navigation shared-axis fade runs a 90 ms linear ramp after a 50 ms delay. RTL mirrors the horizontal axis, `navigationDirection(fromIndex, toIndex)` picks the direction from an ordered destination list, and reduced motion keeps only the fade. Use `sharedAxisX` and `lateralX` to build those presets directly, and `TRANSITION_FADE_THROUGH`, `TRANSITION_ENTER`, `TRANSITION_EXIT`, `TRANSITION_CONTAINER`, and `SKELETON_CONTENT_ENTER` for the other pattern specs.

The prebuilt `navigationTransitions.sharedAxis` / `.forward` / `.backward` presets and `createNavigationTransition(md, direction, options)` cover direct `Motion.play` consumers without handing an already-directed spec back to the page controller (do not apply `withDirection` twice). Controllers for the remaining patterns are `createPresence()`, `ContainerTransform`, and `Skeleton`. See [Layout, Overlays & Accessibility](/guide/layout-and-overlays).
