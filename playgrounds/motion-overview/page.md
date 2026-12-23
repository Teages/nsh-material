A spring is described by its stiffness and damping fraction: a stiffer spring moves faster, and a lower damping fraction lets it overshoot its target before settling. Spatial springs move elements across the screen; effects springs change properties in place, such as color or opacity, and are identical in both motion schemes.

The expressive scheme ships by default with bouncy spatial springs. The standard scheme is utilitarian: its spatial springs are stiffer and damped closer to critically damped.

## Usage

Read the spring from the theme with `springPresetFrom(md, token)` where the animation starts, and pass it to `springTo` so reduced motion and theme overrides are respected.

```tsx
import { createAnimatedValue, View } from 'nsh'
import { springPresetFrom, springTo, useMaterialTheme } from 'nsh-material'

function Track() {
  const md = useMaterialTheme()
  const offset = createAnimatedValue(0)
  const move = () => {
    void springTo(offset, 180, springPresetFrom(md, 'fastSpatial'))
  }
  return (
    <View
      role="button"
      onPress={move}
      style={{
        transform: [
          { translateX: offset }
        ]
      }}
    />
  )
}
```

## Schemes and tokens

Each scheme exposes six springs across two kinds and three speeds: `fast`, `default`, and `slow` for both `spatial` and `effects`. `createMotionScheme('expressive' | 'standard')` returns the six presets plus the enter and exit pairings as one object, while `springFrom(md, name, scheme?)` and `springConfigFrom(md, name, scheme?, mass?)` read a specific `md.sys.motion.spring.<speed>.<kind>` row as a spring spec or nsh spring config.

The static `SPRING_FAST_SPATIAL`, `SPRING_DEFAULT_SPATIAL`, `SPRING_SLOW_SPATIAL`, `SPRING_FAST_EFFECTS`, `SPRING_DEFAULT_EFFECTS`, and `SPRING_SLOW_EFFECTS` constants are the baseline presets for code outside a theme scope. See [Layout, Overlays & Accessibility](/guide/layout-and-overlays) for reduced-motion behavior.
