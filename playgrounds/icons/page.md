`nsh-material` ships no public icon set and no SVG renderer. The only glyphs the library draws are its private internal control glyphs (checks, chevrons, close, overflow dots and the like), painted on a `Canvas` because a component needs a structural mark of its own.

## Usage

Every component icon slot accepts an `IconSlot`: either a `JSX.Element` rendered as given, or an icon constructor `(props: IconProps) => JSX.Element`. The component mounts a constructor with its own reactive props:

```ts
interface IconProps {
  size: number
  color: string
  strokeWidth?: number
}
```

See [Icons & Assets](/guide/icons-and-assets) for the complete slot contract and consumer guidance.

## Pairing with `nsh-icon`

Wrap an official `nsh-icon` set (`nsh-icon-lucide`, `nsh-icon-tabler`, …) once and pass the constructor to the slot. Read `p.size`, `p.color` and `p.strokeWidth` inside JSX and do not destructure `props`: the getters reach the icon in place, so a size, colour or weight change rebinds it without remounting.

<!-- eslint-skip -->

```tsx
import { Icon as NshIcon } from 'nsh-icon'
import type { IconProps } from 'nsh-material'

const icon = (src: string) =>
  (p: IconProps) => (
    <NshIcon icon={src} size={p.size} strokeWidth={p.strokeWidth} style={{ color: p.color }} />
  )
```

Hold a constructor in a `const` and pass it by name (`icon={home}`). A slot is distinguished by identity, so an inline arrow in a JSX attribute is a new function on every read of the prop and remounts the icon.

## Direct elements

A slot also takes a `JSX.Element` as-is — a custom `<Canvas>` drawing, an avatar or an `<Image>`. The component places it without resizing or recolouring it, so the caller owns its size and colour. See [Icons & Assets](/guide/icons-and-assets) for examples.
