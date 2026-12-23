The library vendors the public Material shape constructions with their numbers verbatim and can draw every one of them. The loading indicator's seven-shape cycle comes first, in cycle order, and the rest follow material declaration order.

## Usage

`MATERIAL_SHAPES` maps each construction name to its definition. Expand one into a normalized radius table on the shared 72-ray grid with `buildShape`, then turn it into draw points with `toVertices`.

```tsx
import { Canvas } from 'nsh'
import {
  buildShape,
  MATERIAL_SHAPES,
  toVertices,
} from 'nsh-material'

const shape = buildShape(MATERIAL_SHAPES.oval)

function ShapePreview() {
  return (
    <Canvas
      style={{ width: 88, height: 88 }}
      draw={(cx, size) => {
        const scale = Math.min(size.width, size.height) * 0.36
        const points = toVertices(shape)
        cx.beginPath()
        points.forEach(([x, y], index) => {
          const px = size.width / 2 + x * scale
          const py = size.height / 2 + y * scale
          if (index === 0)
            cx.moveTo(px, py)
          else
            cx.lineTo(px, py)
        })
        cx.closePath()
        cx.fill()
      }}
    />
  )
}
```

## Constructions and outlines

`MATERIAL_SHAPE_NAMES` lists the 35 names in vendored order, and `MATERIAL_SHAPE_BLOCKERS` reports any construction that cannot resolve (empty for the current library). For static cubic outlines, `buildShapeCubics(def)` and `buildShapeOutline(def)` return the cubic path with `CUBIC_SAMPLES` and `cubicPoint` for sampling.

The static cards draw the cubic outlines produced by the Material corner-cubic parametrization. An unsmoothed corner uses a cubic approximation of a circular arc; a smoothed corner adds two flanking curves. The morph playground and loading indicator use a shared 72-ray grid (`VERTEX_COUNT`, `STEP_DEGREES`), and any shape from this library can be either endpoint of a morph that interpolates radii on that grid.
