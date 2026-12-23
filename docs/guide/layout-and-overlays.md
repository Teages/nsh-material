---
layout: doc
title: Layout, Overlays & Accessibility
description: Window size classes, app-root overlays, keyboard and focus primitives, and reduced-motion helpers.
---

## Window size classes

Material's five window size classes follow width alone:

| Class | Width |
| --- | --- |
| `compact` | under 600pt |
| `medium` | 600–839pt |
| `expanded` | 840–1199pt |
| `large` | 1200–1599pt |
| `extraLarge` | 1600pt and up |

`WINDOW_SIZE_BREAKPOINTS` exposes the starting widths (`medium: 600`, `expanded: 840`, `large: 1200`, `extraLarge: 1600`). `windowSizeClass(width)` is the pure classifier, and `useWindowSizeClass()` returns a reactive accessor to the current window's class:

```tsx
import { Text } from 'nsh'
import { useWindowSizeClass } from 'nsh-material'

function WidthLabel() {
  const sizeClass = useWindowSizeClass()

  return <Text>{sizeClass()}</Text>
}
```

`NavigationSuite` builds on the same breakpoints to switch the responsive chrome automatically:

- `compact` — bottom navigation bar.
- `medium` — collapsed navigation rail.
- `expanded` and wider — expanded navigation rail.
- `layout="drawer"` — explicit opt-in to the drawer presentation; `layout` can also pin `'bar'`, `'rail'`, or `'drawer'`.

```tsx
import type { JSX } from 'nsh'
import { computed, signal } from 'nsh'
import { NavigationSuite } from 'nsh-material'
import { homeIcon, settingsIcon } from './icons'

function Shell(props: { children?: JSX.Element }) {
  const destination = signal('home')
  const items = computed(() => [
    { id: 'home', label: 'Home', icon: homeIcon },
    { id: 'settings', label: 'Settings', icon: settingsIcon },
  ])

  return (
    <NavigationSuite
      items={items()}
      value={destination()}
      onChange={id => destination.set(id)}
    >
      {props.children}
    </NavigationSuite>
  )
}
```

`NavigationSuite` props include `items` (or its `destinations` alias), `value`, `onChange`, `layout`, `railVariant`, `railModal` / `railOpen` / `onRailOpenChange`, `header`, and `children` as the content pane. Resizing swaps the chrome around the same content instead of remounting the page.

## App-root overlays

Render overlays once at the app root so they sit above the rest of the UI in the native modal layer.

### SnackbarHost

`SnackbarHost` renders a controlled queue of transient messages. `queue` is ordered oldest first; the host renders up to `maxVisible` entries (default 1). An action press calls `onAction(id)` and then `onDismiss(id)`; the caller removes the entry in `onDismiss`.

```tsx
import type { SnackbarEntry } from 'nsh-material'
import { signal } from 'nsh'
import { SnackbarHost } from 'nsh-material'

const queue = signal<SnackbarEntry[]>([])

function notify(message: string, actionLabel?: string) {
  queue.set([
    ...queue(),
    { id: `snack-${queue().length + 1}`, message, actionLabel },
  ])
}

function Root() {
  return (
    <SnackbarHost
      queue={queue()}
      onDismiss={id => queue.update(list => list.filter(entry => entry.id !== id))}
      onAction={() => { /* run the entry's action */ }}
    />
  )
}
```

Each `SnackbarEntry` has `id`, `message`, and optional `actionLabel`, `actionOnNewLine`, `duration` (milliseconds or a `SnackbarDurationName`), and `withDismissAction`.

### Dialog and FullScreenDialog

Both are controlled by `open` and report dismissal attempts through `onDismiss` (omitted means attempts are refused):

```tsx
import { signal, View } from 'nsh'
import { Button, Dialog } from 'nsh-material'

function Example() {
  const open = signal(false)

  return (
    <View class="flex-col gap-2">
      <Button label="Edit" onPress={() => open.set(true)} />
      <Dialog
        open={open()}
        headline="Edit profile"
        onDismiss={() => open.set(false)}
        confirm={{
          label: 'Save',
          onPress: () => open.set(false)
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => open.set(false)
        }}
      >
        Changes apply immediately after saving.
      </Dialog>
    </View>
  )
}
```

`Dialog` takes `headline`, `children` (styled as supporting text), an optional `form` slot rendered as a plain view, `icon`, `divider`, and `confirm`/`dismiss` actions shaped as `{ label, onPress, disabled? }`. `FullScreenDialog` uses the same `open`/`onDismiss` contract with a header, `headline`, `children` as a plain view, `confirm`, and `divider`.

Focus is caller-visible on both dialogs:

- `initialFocus` takes a `ViewRef` or a function returning one, read when the dialog opens. Dialog defaults to the first action, else the card; `FullScreenDialog` defaults to the close button.
- `returnFocus` returns keyboard focus to the trigger after the dialog finishes its exit and unmounts.

### BottomSheet, SideSheet, and ModalSurface

| Overlay | Key props |
| --- | --- |
| `BottomSheet` | `open`, `variant: 'modal' \| 'standard'`, `onDismiss`, `header`, `footer`, `children`, `dragHandle`, `accessibilityLabel`, `skipPartiallyExpanded`, `maxHeight`, `scrollable`, and for `standard`: `expanded`, `onExpandedChange`, `peekHeight`. |
| `SideSheet` | `open?`, `variant: 'standard' \| 'modal'`, `onDismiss`, `headline`, `leadingIcon`, `onLeadingPress`, `actions`, `width`, `divider`, `children`. |
| `ModalSurface` | Low-level native modal layer: `open`, `onDismissAttempt(reason)`, `placement: 'center' \| 'bottom' \| 'side-start' \| 'side-end' \| 'top'`, `testID`, `class`, `style`, `children`. |

`BottomSheet` and `SideSheet` own their scrim, surface, motion, and dismissal gates on top of `ModalSurface`. Use `ModalSurface` directly only when composing a custom modal surface that needs the same native dialog layer and `modalDismissScope` routing.

## Keyboard and focus primitives

The foundation layer exports the building blocks components use for keyboard interaction:

| API | Role |
| --- | --- |
| `rovingFocus(options)` | Builds a roving-focus group with one Tab stop. Options include `count`, `id`, `orientation` (`'horizontal' \| 'vertical' \| 'grid'`), `wrap`, `disabled`, `initial`, and `onActivate`. Returns `RovingFocus` handles: `active`, `activeKey`, `key`, `isStop`, `itemProps`, `node`, `move`, `home`, `end`. |
| `rovingWebHandoff(roving)` | Web focus handoff for a roving group. |
| `rovingFirstIndex`, `rovingLastIndex`, `rovingNextIndex` | Pure index helpers used by the roving group. |
| `FocusTrapSentinel` | Boxless Tab stop (`{ onFocus }`) a modal's focus trap wraps on; Shift+Tab off the first control and Tab off the last focus move back inside. |
| `focusSilently(node)` / `consumeSilentFocus(node)` | Programmatic focus the library moves itself; consumes the mark so a tooltip does not reveal on that focus edge. |
| `createRipple()` | Returns a `RippleApi` for one host: `touchProps` (`onTouchStart`, `onPressDown`, `onPressUp`, `onLayout`), `ink(layer, clip?)` for a `PressedLayer` (`{ color, opacity }`), and `wrapOnPress(handler)` to pulse the ink on keyboard or assistive activation. |
| `createMultiSelect(options)` | Reactive multi-selection controller with `selected`, `isSelected`, `anchor`, `focused`, `handlePress`, `toggle`, `selectAll`, `clear`, `rangeStep`, `handleKey`, and `keyBindings`. |
| `multiSelectClick`, `multiSelectRangeStep`, `multiSelectToggle`, `multiSelectAll`, `multiSelectClear`, `isPrimarySelectModifier` | Pure multi-selection transition helpers behind the controller. |

Use `FocusTrapSentinel` around the first and last focusable controls of a custom modal surface, spread `roving.itemProps(index)` into each item, and use `focusSilently` when your component moves focus itself (for example on open) so focus-triggered tooltips stay out of the way.

## Reduced motion

Motion follows one policy when the user requests reduced motion:

- Spatial motion — translate, scale, rotate, layout animations, and shape (border-radius) transitions — lands at its end at once.
- Opacity fades and color transitions keep playing; a short fade is the reduced-motion substitute.
- Essential indicators (indeterminate progress, loading loops) keep playing because they carry meaning.

Use the helpers from `motion.ts` at the point where the animation starts so `reduceMotion()` is read reactively:

```tsx
import { createAnimatedValue } from 'nsh'
import { SPRING_FAST_SPATIAL, springTo } from 'nsh-material'

const offset = createAnimatedValue(0)

function openPanel() {
  void springTo(offset, 1, SPRING_FAST_SPATIAL)
}
```

| Helper | Behavior |
| --- | --- |
| `springTo(value, toValue, config, reduced?)` | Springs to the target, or sets it immediately under reduced motion. Resolves `{ finished }`, like `value.spring`. |
| `timingTo(value, toValue, options, reduced?)` | Runs a timing animation, or sets the target immediately under reduced motion. |
| `layoutAnimationAllowed(reduced?)` | Guard for `LayoutAnimation` configuration; false under reduced motion. |
| `noTransitionWhenReduced(reduced?)` | Returns `{ transitionDuration: 0 }` under reduced motion, otherwise `{}`; spread after style-transition values. |
| `springPresetFrom(md, name, scheme?)` | Reads a spring preset from the provided theme so theme overrides reach animations. |
| `createOverlayTimeline(input)` | Shared show/hide bookkeeping for modal overlays (entrance, exit, and unmount after the latest finished exit). |

Static baseline presets and timing data are exported for code outside a theme scope:

- Springs: `SPRING_FAST_SPATIAL`, `SPRING_DEFAULT_SPATIAL`, `SPRING_SLOW_SPATIAL`, `SPRING_FAST_EFFECTS`, `SPRING_DEFAULT_EFFECTS`, and `SPRING_SLOW_EFFECTS`.
- Easings: `EASING_EMPHASIZED`, `EASING_EMPHASIZED_DECELERATE`, `EASING_EMPHASIZED_ACCELERATE`, `EASING_STANDARD`, `EASING_STANDARD_DECELERATE`, and `EASING_STANDARD_ACCELERATE`.
- Durations and overlay pairings: `DURATION`, `ENTER_OVERLAY`, and `EXIT_OVERLAY`.

For CSS style transitions, combine a spring projection with the reduced-motion guard:

```tsx
import type { BaseTheme } from 'nsh-material'
import { View } from 'nsh'
import {
  bezierFrom,
  noTransitionWhenReduced,
  springFrom,
  springTransition,
  useMaterialTheme,
} from 'nsh-material'

function morphStyle(md: BaseTheme) {
  return {
    ...springTransition(
      springFrom(md, 'fastSpatial'),
      bezierFrom(md, 'standard'),
    ),
    ...noTransitionWhenReduced(),
  }
}

function MorphingPanel() {
  const md = useMaterialTheme()

  return <View style={morphStyle(md)} />
}
```
