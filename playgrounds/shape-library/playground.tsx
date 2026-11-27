/**
 * Shape library — the playground: one of the 35 Material constructions drawn
 * from its vendored definition on a Canvas, with its name under it. `buildShape`
 * samples the construction once on the shared 72-ray grid, so the drawing and
 * every morph that starts from it use the same radius table.
 */

import type { JSX } from 'nsh'
import type { Shape } from 'nsh-material'

import { Canvas, Text, View } from 'nsh'
import {
  buildShape,
  MATERIAL_SHAPE_NAMES,
  MATERIAL_SHAPES,
  toVertices,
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

/**
 * Radius tables already built, by construction name. Building one is sampling
 * the whole outline, and the same shape is drawn again on every resize.
 */
const BUILT = new Map<string, Shape>()

function shapeOf(name: string): Shape {
  const cached = BUILT.get(name)
  if (cached !== undefined)
    return cached
  const shape = buildShape(MATERIAL_SHAPES[name])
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
          const radius = Math.min(size.width, size.height) * 0.36
          const points = toVertices(shapeOf(props.shape))
          cx.beginPath()
          points.forEach(([x, y], index) => {
            if (index === 0)
              cx.moveTo(size.width / 2 + x * radius, size.height / 2 + y * radius)
            else
              cx.lineTo(size.width / 2 + x * radius, size.height / 2 + y * radius)
          })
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
