Shape morph animates a component between two shapes to mark a state change or an action in progress. The two shapes must belong to the same vertex grid for a straight radius interpolation to be safe: if every shape of the morph places a vertex at the same angles, intermediate frames can bend edges but never self-intersect. The library samples every construction on one 72-ray grid for that reason, so a morph is a per-vertex radius interpolation at the chosen progress.

## Usage

Build both endpoints with `buildShape`, then call `morphPolygonPoints(from, to, progress, size)` to get a closed point sequence ready for `moveTo` / `lineTo` drawing.

```tsx
import { Canvas } from 'nsh'
import {
  buildShape,
  MATERIAL_SHAPES,
  morphPolygonPoints,
} from 'nsh-material'

const from = buildShape(MATERIAL_SHAPES.softBurst)
const to = buildShape(MATERIAL_SHAPES.pentagon)

function Morph(props: { progress: number }) {
  return (
    <Canvas
      style={{ width: 120, height: 120 }}
      draw={(cx, size) => {
        const points = morphPolygonPoints(
          from,
          to,
          props.progress,
          Math.min(size.width, size.height) * 0.78,
        )
        cx.beginPath()
        points.forEach(([x, y], index) => {
          if (index === 0)
            cx.moveTo(size.width / 2 + x, size.height / 2 + y)
          else
            cx.lineTo(size.width / 2 + x, size.height / 2 + y)
        })
        cx.closePath()
        cx.fill()
      }}
    />
  )
}
```

## Progress and the indicator cycle

The shapes of the loading indicator cycle are the reference: the indeterminate indicator animates through them with the same math, and the example freezes one frame of that cycle at a chosen progress. Progress outside `0..1` extrapolates linearly, which is how a spring's overshoot rides past the target shape.

For an animated sequence, `morphKeyframes(shapes)` produces per-vertex interpolation ranges for an animated value sweeping `0 → shapes.length`, and `sampleMorph(shapes, t)` returns a static frame of the N-shape cycle. Shapes sampled on different grids are upsampled to the common sampling grid before interpolation.
