---
layout: doc
title: Icons & Assets
description: The IconSlot contract, pairing with nsh-icon, direct JSX elements, and what the library intentionally does not bundle.
---

## What the library ships

`nsh-material` ships no public icon set and no SVG renderer. The only glyphs it draws are private internal control glyphs (checks, chevrons, close, overflow dots, and similar marks), painted on a `Canvas` because a component needs a structural mark of its own.

Every component icon slot instead accepts an `IconSlot`:

```ts
interface IconProps {
  size: number
  color: string
  strokeWidth?: number
}

type IconSlot = JSX.Element | ((props: IconProps) => JSX.Element)
```

| Field | Meaning |
| --- | --- |
| `size` | Rendered square edge in points (the component's MD3 spec size, e.g. 18 or 24); follows the slot. |
| `color` | Current interactive/themed tint color; follows the slot. |
| `strokeWidth?` | Optional stroke weight hint in 24-grid units (e.g. selected emphasis on stroked sets). |

When a slot holds a constructor `(props: IconProps) => JSX.Element`, the component mounts it with its own reactive props. When it holds a `JSX.Element`, the component renders that element as given.

## Pairing with `nsh-icon`

Wrap an official `nsh-icon` set (`nsh-icon-lucide`, `nsh-icon-tabler`, …) once and pass the resulting constructor to the slot. Read `p.size`, `p.color`, and `p.strokeWidth` inside JSX and do not destructure `props`: the getters reach the icon in place, so a size, color, or weight change rebinds it without remounting.

```tsx
import type { IconProps } from 'nsh-material'
import { Icon as NshIcon } from 'nsh-icon'

function icon(src: string) {
  return (p: IconProps) => (
    <NshIcon
      icon={src}
      size={p.size}
      strokeWidth={p.strokeWidth}
      style={{ color: p.color }}
    />
  )
}
```

Keep the constructor in a stable binding and pass it by name:

```tsx
const homeIcon = icon('home')

function HomeButton() {
  return <Button icon={homeIcon} label="Home" />
}
```

A slot is distinguished by identity, so an inline arrow in a JSX attribute is a new function on every read of the prop and remounts the icon. Define constructors at module level (or hold them in a stable `const`) rather than creating them inside render expressions.

## Direct elements

A slot also accepts a `JSX.Element` as-is: a custom `<Canvas>` drawing, an `<Image>`, or an avatar element. The component places it without resizing or recoloring it, so the caller owns its size and color:

```tsx
function AvatarButton(props: { src: string }) {
  const avatar = (
    <Image
      src={props.src}
      style={{ width: 24, height: 24 }}
    />
  )

  return <Button icon={avatar} label="Profile" />
}
```

Use direct elements when the asset has its own dimensions or painting logic; use constructors when the component should drive the icon's reactive `size`, `color`, and `strokeWidth`.

## Using the icon inside your own components

If a custom component accepts an icon, type the prop as `IconSlot` and use the same rule:

- Render a `JSX.Element` as given.
- Mount a constructor with reactive props, keeping its identity stable.
- Read the props inside JSX rather than destructuring in the constructor body.

The library's internal slot host follows this pattern, and the built-in components apply it uniformly across buttons, navigation items, dialogs, fields, and toolbars.

## Next Steps

See the [Icons playground](/styles/icons) for live examples of constructor slots, direct elements, and icon sizing. For the full component catalog, continue to [Components](/components/).
