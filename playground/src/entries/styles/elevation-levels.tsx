/**
 * Elevation levels — catalog entry.
 *
 * Both demos render the library's real elevation data from
 * `src/foundation/theme/static.ts`: the CSS box-shadow strings behind `elevationStyle`
 * for levels 0–5, and the surface-container roles that raise a surface
 * tonally without a shadow (`Surface`, which §2.6 folds into this entry).
 */

import type { ElevationLevel, RoleName } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { elevationStyle, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const LEVELS: { level: ElevationLevel, n: number, dp: number }[] = [
  { level: 'level0', n: 0, dp: 0 },
  { level: 'level1', n: 1, dp: 1 },
  { level: 'level2', n: 2, dp: 3 },
  { level: 'level3', n: 3, dp: 6 },
  { level: 'level4', n: 4, dp: 8 },
  { level: 'level5', n: 5, dp: 12 },
]

/** The tonal surface roles, with the token label the catalog displays. */
const TONAL: { level: number, role: RoleName, label: string }[] = [
  { level: 0, role: 'surface', label: 'surface' },
  { level: 1, role: 'surfaceContainerLowest', label: 'surface-container-lowest' },
  { level: 2, role: 'surfaceContainerLow', label: 'surface-container-low' },
  { level: 3, role: 'surfaceContainer', label: 'surface-container' },
  { level: 4, role: 'surfaceContainerHigh', label: 'surface-container-high' },
  { level: 5, role: 'surfaceContainerHighest', label: 'surface-container-highest' },
]

function LevelsDemo() {
  const md = useMaterialTheme()
  const selected = signal(LEVELS[2])
  return (
    <View class="w-full flex-col gap-6">
      <View class="flex-row flex-wrap items-end gap-4">
        <Each of={LEVELS} key={row => row.level}>
          {row => (
            <View
              role="button"
              testID={`demo-elevation-level-${row().n}`}
              onPress={() => selected.set(row())}
              class="flex-col items-center gap-2"
            >
              <View
                class="h-16 w-20 items-center justify-center"
                style={{
                  ...elevationStyle(row().level),
                  borderRadius: md.sys.shape.corner.medium(),
                  backgroundColor:
                    selected().n === row().n
                      ? md.sys.color.primaryContainer()
                      : md.sys.color.surfaceContainer(),
                }}
              >
                <Text style={{
                  ...typeStyleFrom(md, 'titleSmall'),
                  color: md.sys.color.onSurface(),
                }}
                >
                  L{row().n}
                </Text>
              </View>
              <Text style={{
                ...typeStyleFrom(md, 'labelSmall'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                {row().dp} dp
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
        {`Selected: level ${selected().n}`}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {selected().n === 0
          ? '0 dp · no shadow at rest'
          : `${selected().dp} dp · the box-shadow token from sys.elevation.levels`}
      </Text>
    </View>
  )
}

function SurfaceTonalDemo() {
  const md = useMaterialTheme()
  const selected = signal(TONAL[3])
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-3">
        <Each of={TONAL} key={row => row.role}>
          {row => (
            <View
              role="button"
              testID={`demo-tonal-level-${row().level}`}
              onPress={() => selected.set(row())}
              class="w-20 flex-col gap-1"
            >
              <View
                class="h-16 w-full items-center justify-center border"
                style={{
                  borderRadius: md.sys.shape.corner.medium(),
                  borderColor: md.sys.color.outlineVariant(),
                  backgroundColor: md.sys.color[row().role](),
                }}
              >
                <Text style={{
                  ...typeStyleFrom(md, 'labelLarge'),
                  color: md.sys.color.onSurface(),
                }}
                >
                  L{row().level}
                </Text>
              </View>
              <Text
                style={{
                  ...typeStyleFrom(md, 'labelSmall'),
                  color: md.sys.color.onSurfaceVariant(),
                  numberOfLines: 2,
                }}
              >
                {row().label}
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
        {`Selected tonal level ${selected().level}`}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {selected().label}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'elevation-levels',
  section: 'styles',
  group: 'Elevation',
  title: 'Elevation levels',
  description:
    'Elevation is the distance between two surfaces on the z-axis, expressed in levels 0 to 5.',
  spec: 'styles/elevation/overview',
  examples: [
    {
      id: 'levels',
      title: 'Elevation levels',
      description: 'Level 0 through level 5, from resting on the surface to raised above it.',
      source: 'spec',
      Demo: LevelsDemo,
    },
    {
      id: 'surface-tonal',
      title: 'Surface tonal elevation',
      description: 'Tonal surface colors that raise a surface without a shadow.',
      source: 'catalog',
      Demo: SurfaceTonalDemo,
    },
  ],
}
