/**
 * Corner radius scale — catalog entry.
 *
 * The scale
 * is the `md.sys.shape.corner.*` set resolved through `useMaterialTheme()`;
 * the large preview morphs between tokens with the library's transition
 * classes. Shape is three entries here (§2.4/B.2), so the library and the
 * morph live on their own pages.
 */

import type { CornerToken } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/**
 * The corner-radius scale: the fixed `md.sys.shape.corner.*` tokens plus the
 * container-relative `full` corner, which has no fixed token.
 */
const SHAPES: { label: string, corner: CornerToken | 'full' }[] = [
  { label: 'xs', corner: 'extraSmall' },
  { label: 'sm', corner: 'small' },
  { label: 'md', corner: 'medium' },
  { label: 'lg', corner: 'large' },
  { label: 'lg inc', corner: 'largeIncreased' },
  { label: 'xl', corner: 'extraLarge' },
  { label: 'xl inc', corner: 'extraLargeIncreased' },
  { label: 'xxl', corner: 'extraExtraLarge' },
  { label: 'full', corner: 'full' },
]

function CornerRadiusScaleDemo() {
  const md = useMaterialTheme()
  const selected = signal(SHAPES[2])
  /**
   * The fixed radius of a corner, or `undefined` for the container-relative
   * `full` corner (drawn with the stock `rounded-full` utility).
   */
  const cornerValue = (corner: CornerToken | 'full') =>
    corner === 'full'
      ? undefined
      : md.sys.shape.corner[corner]()
  return (
    <View class="w-full flex-col gap-5">
      <View class="flex-row flex-wrap items-end gap-3">
        <Each of={SHAPES} key={shape => shape.label}>
          {(shape, index) => {
            const row = shape()
            const radius = cornerValue(row.corner)
            const active = selected().label === row.label
            return (
              <View
                role="button"
                testID={`demo-corner-${index()}`}
                onPress={() => selected.set(row)}
                class="flex-col items-center gap-1"
              >
                <View
                  class={`h-14 w-14 border-2 ${
                    row.corner === 'full'
                      ? 'rounded-full'
                      : ''
                  }`}
                  style={{
                    backgroundColor: md.sys.color.primaryContainer(),
                    borderColor: active
                      ? md.sys.color.primary()
                      : 'transparent',
                    ...(radius === undefined
                      ? {}
                      : { borderRadius: radius }),
                  }}
                />
                <Text
                  style={{
                    ...typeStyleFrom(md, 'labelSmall'),
                    color: active
                      ? md.sys.color.onSurface()
                      : md.sys.color.onSurfaceVariant(),
                  }}
                >
                  {row.label}
                </Text>
              </View>
            )
          }}
        </Each>
      </View>
      <View class="flex-row items-center gap-4">
        <View
          class={`h-24 w-24 items-center justify-center transition-all duration-300 ${
            selected().corner === 'full'
              ? 'rounded-full'
              : ''
          }`}
          style={{
            backgroundColor: md.sys.color.primaryContainer(),
            ...(cornerValue(selected().corner) === undefined
              ? {}
              : {
                  borderRadius: cornerValue(selected().corner),
                }),
          }}
        >
          <Text
            style={{
              ...typeStyleFrom(md, 'labelLarge'),
              color: md.sys.color.onPrimaryContainer(),
            }}
          >
            {selected().corner === 'full'
              ? 'full'
              : `${cornerValue(selected().corner)}pt`}
          </Text>
        </View>
        <View class="flex-1 flex-col gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {selected().corner === 'full'
              ? 'Fully rounded'
              : `Corner radius ${cornerValue(selected().corner)} pt (${selected().label})`}
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {selected().corner === 'full'
              ? 'The full token clamps to half the container\'s smaller side, so the square becomes a pill.'
              : `md.sys.shape.corner.${selected().corner} from the library's shape data.`}
          </Text>
        </View>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'corner-radius-scale',
  section: 'styles',
  group: 'Shape',
  title: 'Corner radius scale',
  description:
    'Corner radius tokens run from extra small to fully rounded and set the shape of every Material component.',
  spec: 'styles/shape/corner-radius-scale',
  examples: [
    {
      id: 'radius-scale',
      title: 'Corner radius scale',
      description:
        'Extra small, small, medium, large, large increased, extra large, extra large increased, extra extra large and fully rounded.',
      source: 'spec',
      Demo: CornerRadiusScaleDemo,
    },
  ],
}
