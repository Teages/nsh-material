/**
 * Elevation levels — the playground: a surface raised to the chosen level. The
 * shadow is the level's own token (`md.sys.elevation.level*`); `tonal` swaps
 * the fill for the tonal surface-container role that raises a surface without a
 * shadow, which is the other half of Material's elevation model.
 */

import type { JSX } from 'nsh'
import type { ElevationLevel, RoleName } from 'nsh-material'

import { Text, View } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

/** The six levels, in `md.sys.elevation` order. */
const LEVELS = [
  'level0',
  'level1',
  'level2',
  'level3',
  'level4',
  'level5',
] as const satisfies readonly ElevationLevel[]

/** The tonal surface-container role that stands at each level. */
const TONAL = [
  'surface',
  'surfaceContainerLowest',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
] as const satisfies readonly RoleName[]

/** The whole level the knob points at: the slider steps by one, a launch parameter may not. */
function levelIndex(value: number): number {
  return Math.max(0, Math.min(LEVELS.length - 1, Math.round(value)))
}

function Raised(props: {
  level: number
  tonal: boolean
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  const level = (): ElevationLevel => LEVELS[levelIndex(props.level)]
  return (
    <View testID={props.testID} class="flex-col items-center gap-2">
      <View
        class="items-center justify-center gap-1"
        style={{
          width: 136,
          height: 112,
          borderRadius: md.sys.shape.corner.medium(),
          backgroundColor: props.tonal
            ? md.sys.color[TONAL[levelIndex(props.level)]]()
            : md.sys.color.surfaceContainer(),
          boxShadow: md.sys.elevation[level()]().boxShadow ?? 'none',
        }}
      >
        <Text style={{
          ...typeStyleFrom(md, 'titleMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          {`Level ${levelIndex(props.level)}`}
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`${md.sys.elevation[level()]().dp} dp`}
        </Text>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {props.tonal
          ? `tonal ${TONAL[levelIndex(props.level)]}`
          : 'shadow only'}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    level: number(2, { min: 0, max: 5, step: 1 }),
    tonal: toggle(false),
  },
  render: (props, ctx) => (
    <Raised level={props.level} tonal={props.tonal} testID={ctx.testID} />
  ),
})
