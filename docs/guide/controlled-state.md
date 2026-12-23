---
layout: doc
title: Controlled State & Styling
description: The controlled component contract, reactive props, Tailwind with token styles, and theme-aware style helpers.
---

## The controlled contract

Components do not own application state. The caller holds state in nsh `signal(...)` values and passes the current value plus a change handler. Common controlled pairs:

| Component | Value prop | Callback |
| --- | --- | --- |
| `TextField` | `value: string` | `onChange({ value })` |
| `Switch` | `checked: boolean` | `onChange(next: boolean)` |
| `Checkbox` | `checked?: boolean \| 'mixed'` | `onChange(next: boolean)` |
| `Slider` | `value: number` | `onChange(next: number)` |
| `Dialog` / `FullScreenDialog` | `open: boolean` | `onDismiss` |
| `BottomSheet` | `open: boolean` (`modal`) or `expanded` (`standard`) | `onDismiss` / `onExpandedChange` |
| `SideSheet` | `open?: boolean` | `onDismiss` |
| `SnackbarHost` | `queue: SnackbarEntry[]` | `onDismiss(id)` / `onAction(id)` |

```tsx
import { signal, View } from 'nsh'
import { Switch, TextField } from 'nsh-material'

function Settings() {
  const query = signal('')
  const enabled = signal(false)

  return (
    <View class="flex-col gap-3">
      <TextField
        label="Search"
        value={query()}
        onChange={e => query.set(e.value)}
      />
      <Switch
        checked={enabled()}
        onChange={next => enabled.set(next)}
        accessibilityLabel="Enabled"
      />
    </View>
  )
}
```

`SnackbarHost` reports dismissals and actions instead of mutating its queue: an action press calls `onAction(id)` and then `onDismiss(id)`, and the caller removes the entry from `queue`.

## Reactive props and token reads

nsh re-evaluates JSX expressions, not component bodies. Keep dynamic values in expressions:

- Read a token where it is used, for example `style={{ backgroundColor: md.sys.color.surface() }}`, or inside a `computed(...)`, event handler, or animation setup.
- Calling a token in the component body (`const bg = md.sys.color.surface()`) freezes the value at mount. Storing the uncalled node (`const node = md.sys.color.surface`) is safe and can be passed around as a live reference.
- Keep props un-destructured in components that receive nsh reactive props:

```tsx
import type { JSX } from 'nsh'
import { View } from 'nsh'

interface TintProps {
  color: string
  children?: JSX.Element
}

function Tint(props: TintProps) {
  return (
    <View style={{ backgroundColor: props.color }}>
      {props.children}
    </View>
  )
}
```

Avoid `function Tint({ color, children }: TintProps)`. Destructuring reads the props once at call time and snapshots them; keeping `props` intact lets reads inside JSX stay live. The same applies to icon constructors `(props: IconProps) => JSX.Element`: read `props.size`, `props.color`, and `props.strokeWidth` inside JSX instead of destructuring them.

## Styling with Tailwind and token styles

Use `class` for layout utilities and `style` for values that come from the theme. Component `style` props merge over the component's own styles and win; `class` is layout-only:

```tsx
import type { JSX } from 'nsh'
import { Text, View } from 'nsh'
import { cornerRadiusFrom, typeStyleFrom, useMaterialTheme } from 'nsh-material'

function Panel(props: { children?: JSX.Element }) {
  const md = useMaterialTheme()

  return (
    <View
      class="flex-col gap-3 p-4"
      style={{
        backgroundColor: md.sys.color.surfaceContainer(),
        borderRadius: cornerRadiusFrom(md, 'large', 0),
      }}
    >
      <Text
        style={{
          ...typeStyleFrom(md, 'titleMedium'),
          color: md.sys.color.onSurface(),
        }}
      >
        Account
      </Text>
      {props.children}
    </View>
  )
}
```

Do not hard-code theme colors in either `class` or `style`; read roles such as `md.sys.color.*()` and compose typography with `typeStyleFrom(...)` so a theme or appearance change reaches the view. Use layout utilities for flex direction, gaps, padding, alignment, and sizing.

## Theme-aware style helpers

Call these with the theme returned by `useMaterialTheme()` inside the JSX expression or computed where the value is consumed:

| Helper | Returns |
| --- | --- |
| `typeStyleFrom(md, role, set?)` | `TextStyle` for a `TypeRole`; pass `'emphasized'` for the emphasized typescale set. |
| `spacingFrom(md, name)` | Spacing value in pt for a `SpacingToken` (`'space100'`, …). |
| `cornerRadiusFrom(md, corner, containerMinSide)` | Corner radius in pt; `'full'` resolves container-relative. |
| `springFrom(md, name, scheme?)` / `springConfigFrom(md, name, scheme?, mass?)` | Spring spec or nsh spring config for motion tokens. |
| `bezierFrom(md, path)` / `easingFrom(md, path)` | CSS timing function string / nsh easing tuple. |
| `durationFrom(md, name)` | Duration token in ms. |
| `stateLayerOpacityFrom(md, state)` / `disabledOpacityFrom(md)` | State-layer / disabled opacity. |
| `withAlpha(color, opacity)` | `#rrggbbaa` with the color's alpha multiplied by `opacity` (0..1). |

`withAlpha` composes a role color with a state-layer opacity, matching the library's state-layer model:

```tsx
import { View } from 'nsh'
import { stateLayerOpacityFrom, useMaterialTheme, withAlpha } from 'nsh-material'

function PressedSurface() {
  const md = useMaterialTheme()

  return (
    <View
      style={{
        backgroundColor: withAlpha(
          md.sys.color.onSurface(),
          stateLayerOpacityFrom(md, 'pressed'),
        ),
      }}
    />
  )
}
```

Other exported style utilities include `blend(container, overlay, overlayAlpha)`, `elevationShadow(boxShadow, color)`, `shadowWithColor(boxShadow, color)`, `parseShadowLayers(boxShadow)`, `shadowBleed(boxShadow)`, `elevationBleed(level)`, `springTransition(spring, settle)`, `stateLayerBackground(...)`, and `hitSlopForTarget(...)`.

The static readers `typeStyle`, `cornerRadius`, `spacing`, `elevationStyle`, `spring`, `springConfig`, `bezier`, and `duration` answer the shipped baseline data for module-level code outside a theme; inside components prefer the `*From(md, …)` readers so theme overrides reach the rendered result.
