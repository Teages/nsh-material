/**
 * Shape library — the playground: one of the 35 Material constructions drawn
 * from its vendored cubic outline on a Canvas, with its name under it.
 */

import type { JSX } from 'nsh'
import type { CubicCurve, Vertex } from 'nsh-material'

import { Canvas, Text, View } from 'nsh'
import {
  buildShapeCubics,
  CUBIC_SAMPLES,
  cubicPoint,
  MATERIAL_SHAPE_NAMES,
  MATERIAL_SHAPES,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

/** Human-readable labels for every construction. */
const LABELS: Readonly<Record<string, string>> = {
  softBurst: 'Soft burst',
  cookie9Sided: 'Cookie 9-sided',
  pentagon: 'Pentagon',
  pill: 'Pill',
  sunny: 'Sunny',
  cookie4Sided: 'Cookie 4-sided',
  oval: 'Oval',
  circle: 'Circle',
  square: 'Square',
  arch: 'Arch',
  semiCircle: 'Semi circle',
  triangle: 'Triangle',
  clamShell: 'Clam shell',
  verySunny: 'Very sunny',
  cookie6Sided: 'Cookie 6-sided',
  cookie7Sided: 'Cookie 7-sided',
  cookie12Sided: 'Cookie 12-sided',
  clover4Leaf: 'Clover 4-leaf',
  clover8Leaf: 'Clover 8-leaf',
  burst: 'Burst',
  boom: 'Boom',
  flower: 'Flower',
  puffy: 'Puffy',
  puffyDiamond: 'Puffy diamond',
  pixelCircle: 'Pixel circle',
  pixelTriangle: 'Pixel triangle',
  bun: 'Bun',
  heart: 'Heart',
  slanted: 'Slanted',
  fan: 'Fan',
  arrow: 'Arrow',
  diamond: 'Diamond',
  gem: 'Gem',
  ghostish: 'Ghostish',
  softBoom: 'Soft boom',
}

const BUILT = new Map<string, {
  cubics: readonly CubicCurve[]
  center: Vertex
  radius: number
}>()

function shapeOf(name: string) {
  const cached = BUILT.get(name)
  if (cached !== undefined)
    return cached
  const { cubics, center } = buildShapeCubics(MATERIAL_SHAPES[name])
  // Sample the curve only to estimate its fitting radius.
  let radius = 0
  for (const curve of cubics) {
    for (let i = 0; i <= CUBIC_SAMPLES; i++) {
      const [x, y] = cubicPoint(curve, i / CUBIC_SAMPLES)
      radius = Math.max(radius, Math.hypot(x - center[0], y - center[1]))
    }
  }
  const shape = { cubics, center, radius }
  BUILT.set(name, shape)
  return shape
}

function Built(props: { shape: string, testID: string }): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View class="w-24 flex-col items-center gap-1">
      <Canvas
        testID={props.testID}
        style={{
          width: 88,
          height: 88,
          borderRadius: md.sys.shape.corner.large(),
          backgroundColor: md.sys.color.surfaceContainerHigh(),
        }}
        draw={(cx, size) => {
          const { cubics, center, radius } = shapeOf(props.shape)
          const scale = Math.min(size.width, size.height) * 0.36 / radius
          const x = (value: number) => size.width / 2 + (value - center[0]) * scale
          const y = (value: number) => size.height / 2 + (value - center[1]) * scale
          cx.beginPath()
          const [startX, startY] = cubics[0].p0
          cx.moveTo(x(startX), y(startY))
          // The corner runs leave the straight edges between them implicit.
          for (const { p0, c0, c1, p1 } of cubics) {
            cx.lineTo(x(p0[0]), y(p0[1]))
            cx.bezierCurveTo(x(c0[0]), y(c0[1]), x(c1[0]), y(c1[1]), x(p1[0]), y(p1[1]))
          }
          cx.closePath()
          cx.fillStyle = md.sys.color.primary()
          cx.fill()
        }}
      />
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 2,
      }}
      >
        {LABELS[props.shape] ?? props.shape}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    shape: choice(MATERIAL_SHAPE_NAMES, 'softBurst'),
  },
  render: (props, ctx) => <Built shape={props.shape} testID={ctx.testID} />,
})
