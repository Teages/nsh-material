/**
 * Shape morph — catalog entry.
 *
 * `src/foundation/shape.ts` morphs between radius tables on a shared vertex grid
 * (`morphPolygonPoints`): because every shape of a morph puts a vertex at
 * the same angles, the interpolation can never self-intersect. The demo
 * samples the library's morph at five progress steps between the Soft
 * burst and a selectable target shape — the same math the loading
 * indicator animates natively.
 */

import type { Vertex } from '@teages/native-shell-material'
import type { CanvasRenderingContext2D } from 'nsh'

import type { Entry } from '../../model'
import {
  LOADING_INDICATOR_SHAPES,
  morphPolygonPoints,
  typeStyleFrom,
  useMaterialTheme,

} from '@teages/native-shell-material'
import { Canvas, signal, Text, View } from 'nsh'

const FROM = LOADING_INDICATOR_SHAPES[0]

const SHAPES = [
  { name: 'Soft burst', shape: LOADING_INDICATOR_SHAPES[0] },
  { name: 'Cookie 9-sided', shape: LOADING_INDICATOR_SHAPES[1] },
  { name: 'Pentagon', shape: LOADING_INDICATOR_SHAPES[2] },
  { name: 'Pill', shape: LOADING_INDICATOR_SHAPES[3] },
  { name: 'Sunny', shape: LOADING_INDICATOR_SHAPES[4] },
  { name: 'Cookie 4-sided', shape: LOADING_INDICATOR_SHAPES[5] },
  { name: 'Oval', shape: LOADING_INDICATOR_SHAPES[6] },
]

/** The targets the demo offers, as indices into SHAPES. */
const TARGETS = [1, 3, 4, 5, 6]

/** The morph progress steps shown side by side. */
const STEPS = [0, 0.25, 0.5, 0.75, 1]

function fillPoints(cx: CanvasRenderingContext2D, points: readonly Vertex[], color: string) {
  cx.beginPath()
  points.forEach(([x, y], index) => {
    if (index === 0)
      cx.moveTo(x, y)
    else cx.lineTo(x, y)
  })
  cx.closePath()
  cx.fillStyle = color
  cx.fill()
}

function ShapeMorphDemo() {
  const md = useMaterialTheme()
  const target = signal(2)
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-2">
        <Each of={STEPS} key={t => t}>
          {t => (
            <View class="flex-col items-center gap-1">
              <Canvas
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: md.sys.shape.corner.small(),
                  backgroundColor: md.sys.color.surfaceContainer(),
                }}
                draw={(cx, size) => {
                  cx.translate(size.width / 2, size.height / 2)
                  const points = morphPolygonPoints(
                    FROM,
                    SHAPES[target()].shape,
                    t(),
                    Math.min(size.width, size.height) * 0.78,
                  )
                  fillPoints(cx, points, md.sys.color.primary())
                }}
              />
              <Text style={{
                ...typeStyleFrom(md, 'labelSmall'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                {`t = ${t()}`}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Each of={TARGETS} key={index => index}>
          {index => (
            <View
              role="button"
              testID={`demo-morph-target-${index()}`}
              onPress={() => target.set(index())}
              class="rounded-full px-3 py-1"
              style={{
                backgroundColor:
                  target() === index()
                    ? md.sys.color.secondaryContainer()
                    : md.sys.color.surfaceContainerHigh(),
              }}
            >
              <Text style={{
                ...typeStyleFrom(md, 'labelMedium'),
                color: md.sys.color.onSurface(),
              }}
              >
                {SHAPES[index()].name}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {`Morphing Soft burst → ${SHAPES[target()].name}`}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Sampled at five progress steps on the shared-vertex grid.
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'shape-morph',
  section: 'styles',
  group: 'Shape',
  title: 'Shape morph',
  description:
    'Shape morph animates a component between two shapes to mark a state change or an action in progress.',
  spec: 'styles/shape/shape-morph',
  examples: [
    {
      id: 'morph',
      title: 'Shape morph',
      description:
        'A component morphing between two library shapes on the shared-vertex grid; the loading indicator animates the same math.',
      source: 'spec',
      Demo: ShapeMorphDemo,
    },
  ],
}
