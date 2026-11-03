/**
 * Shape library — catalog entry.
 *
 * The Material 3 shape library: all 35 androidx `MaterialShapes` public
 * constructions are vendored in `tokens/material-shapes.json` (verbatim
 * androidx numbers) and all 35 render here via `shape.ts` `buildShape` —
 * the 7 official LoadingIndicator cycle shapes first (stable indices 0-6),
 * then the 21 smoothing-0 library shapes (indices 7-27, unchanged), then the
 * 7 shapes whose corners use `CornerRounding(radius, smoothing != 0)`
 * (indices 28-34), expanded with the official androidx.graphics.shapes
 * corner-cubic parametrization transcribed from RoundedPolygon.kt.
 */

import type { Shape } from '@teages/native-shell-material'
import type { CanvasRenderingContext2D } from 'nsh'

import type { Entry } from '../../model'
import {
  buildShape,
  MATERIAL_SHAPE_NAMES,
  MATERIAL_SHAPES,

  toVertices,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { Canvas, signal, Text, View } from 'nsh'

/**
 * Human-readable labels for every construction. The first seven are the
 * official LoadingIndicator cycle, in cycle order — their indices are the
 * stable `demo-shape-library-<index>` ids tests rely on.
 */
const LABELS: Record<string, string> = {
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
 * The seven smoothing != 0 constructions, appended after the 21
 * smoothing-0 library shapes so the original demo ids 0-27 stay stable.
 */
const SMOOTHED_NAMES = [
  'slanted',
  'fan',
  'arrow',
  'diamond',
  'gem',
  'ghostish',
  'softBoom',
]

/**
 * Stable render order: 7 indicator shapes, then the 21 smoothing-0 library
 * shapes in androidx declaration order, then the 7 smoothed constructions
 * (declaration order) as ids 28-34.
 */
const RENDER_ORDER: readonly string[] = [
  ...MATERIAL_SHAPE_NAMES.filter(name => !SMOOTHED_NAMES.includes(name)),
  ...SMOOTHED_NAMES,
]

interface LibraryShape { readonly name: string, readonly label: string, readonly shape: Shape }

/**
 * Built once, on the first mount of the demo — not at module import, so
 * opening any other catalog page pays nothing for the library.
 */
let cache: LibraryShape[] | null = null
function libraryShapes(): LibraryShape[] {
  if (cache === null) {
    cache = RENDER_ORDER.map(name => ({
      name,
      label: LABELS[name] ?? name,
      shape: buildShape(MATERIAL_SHAPES[name]),
    }))
  }
  return cache
}

/** Fill one radius table around the (already translated) canvas origin. */
function fillShape(cx: CanvasRenderingContext2D, shape: Shape, radius: number, color: string) {
  const points = toVertices(shape)
  cx.beginPath()
  points.forEach(([x, y], index) => {
    if (index === 0)
      cx.moveTo(x * radius, y * radius)
    else cx.lineTo(x * radius, y * radius)
  })
  cx.closePath()
  cx.fillStyle = color
  cx.fill()
}

function ShapeLibraryDemo() {
  const md = useMaterialTheme()
  const selected = signal<number | null>(null)
  const shapes = libraryShapes()
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-3">
        <Each of={shapes} key={shape => shape.name}>
          {(shape, index) => (
            <View
              role="button"
              testID={`demo-shape-library-${index()}`}
              onPress={() => selected.set(index())}
              class="w-24 flex-col items-center gap-1"
            >
              <Canvas
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: md.sys.shape.corner.large(),
                  backgroundColor:
                    selected() === index()
                      ? md.sys.color.secondaryContainer()
                      : md.sys.color.surfaceContainer(),
                }}
                draw={(cx, size) => {
                  cx.translate(size.width / 2, size.height / 2)
                  fillShape(
                    cx,
                    shape().shape,
                    Math.min(size.width, size.height) * 0.34,
                    md.sys.color.primary(),
                  )
                }}
              />
              <Text
                style={{
                  ...typeStyleFrom(md, 'labelSmall'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
                numberOfLines={2}
              >
                {shape().label}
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
        {selected() === null
          ? `${shapes.length} of the 35 Material shapes render here — the seven loading-indicator shapes first. Press one to inspect it.`
          : `Selected: ${shapes[selected()!].label}`}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        All 35 render. Slanted, Fan, Arrow, Diamond, Gem, Ghostish and Soft boom use non-zero corner smoothing, expanded with the official androidx RoundedPolygon.kt cubic parametrization; outlines are sampled on the shared 72-ray grid.
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'shape-library',
  section: 'styles',
  group: 'Shape',
  title: 'Shape library',
  description:
    'The Material shape library adds 35 shapes to the corner radius scale for emphasis and decoration.',
  spec: 'styles/shape/overview-principles',
  note: 'All 35 androidx MaterialShapes constructions render: 28 smoothing-0 shapes use the byte-pinned tangent-arc expansion, and the 7 smoothed shapes use the official RoundedPolygon.kt corner-cubic parametrization.',
  examples: [
    {
      id: 'material-shape-library',
      title: 'Material shape library',
      description:
        'All 35 shapes of the Material shape library — the seven official loading-indicator shapes first, then the rest of the androidx set including the seven smoothed shapes.',
      source: 'catalog',
      Demo: ShapeLibraryDemo,
    },
  ],
}
