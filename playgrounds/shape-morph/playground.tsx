/**
 * Shape morph — the playground: one frame of the morph between two Material
 * shapes. Every shape is sampled on the same 72-ray grid, so the frame is a
 * per-vertex radius interpolation at the chosen progress — the same math the
 * loading indicator animates, drawn here statically.
 */

import type { JSX } from 'nsh'
import type { Shape } from 'nsh-material'

import { Canvas, Text, View } from 'nsh'
import {
  buildShape,
  MATERIAL_SHAPES,
  morphPolygonPoints,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, number } from '../kit'
import { entry } from './entry'

/** The loading indicator's cycle: the seven shapes the morph runs through. */
const SHAPES = [
  'softBurst',
  'cookie9Sided',
  'pentagon',
  'pill',
  'sunny',
  'cookie4Sided',
  'oval',
] as const satisfies readonly string[]

/** Human-readable names for the cycle. */
const LABELS: Readonly<Record<string, string>> = {
  softBurst: 'Soft burst',
  cookie9Sided: 'Cookie 9-sided',
  pentagon: 'Pentagon',
  pill: 'Pill',
  sunny: 'Sunny',
  cookie4Sided: 'Cookie 4-sided',
  oval: 'Oval',
}

/** Radius tables already built, by construction name. */
const BUILT = new Map<string, Shape>()

function shapeOf(name: string): Shape {
  const cached = BUILT.get(name)
  if (cached !== undefined)
    return cached
  const shape = buildShape(MATERIAL_SHAPES[name])
  BUILT.set(name, shape)
  return shape
}

function Morph(props: {
  from: string
  to: string
  progress: number
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID} class="flex-col items-center gap-1">
      <Canvas
        style={{
          width: 120,
          height: 120,
          borderRadius: md.sys.shape.corner.large(),
          backgroundColor: md.sys.color.surfaceContainerHigh(),
        }}
        draw={(cx, size) => {
          const points = morphPolygonPoints(
            shapeOf(props.from),
            shapeOf(props.to),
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
          cx.fillStyle = md.sys.color.primary()
          cx.fill()
        }}
      />
      <Text style={{
        ...typeStyleFrom(md, 'labelLarge'),
        color: md.sys.color.onSurface(),
        numberOfLines: 1,
      }}
      >
        {`${LABELS[props.from] ?? props.from} → ${LABELS[props.to] ?? props.to}`}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {`t = ${props.progress.toFixed(2)}`}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    from: choice(SHAPES, 'softBurst'),
    to: choice(SHAPES, 'pentagon'),
    progress: number(0.5, { min: 0, max: 1, step: 0.05 }),
  },
  render: (props, ctx) => (
    <Morph
      from={props.from}
      to={props.to}
      progress={props.progress}
      testID={ctx.testID}
    />
  ),
})
