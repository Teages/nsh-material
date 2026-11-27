/**
 * Corner radius scale — the playground: one rounded box at the chosen corner
 * token. Every token but `full` is a fixed radius from the theme's shape data;
 * `full` is container-relative, so the size knob shows it clamp to half the
 * box's smaller side.
 */

import type { JSX } from 'nsh'
import type { CornerToken } from 'nsh-material'

import { Text, View } from 'nsh'
import { cornerRadiusFrom, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number } from '../kit'
import { entry } from './entry'

/** The corner scale plus the container-relative `full`, in the hub's order. */
const CORNERS = [
  'none',
  'extraSmall',
  'small',
  'medium',
  'large',
  'largeIncreased',
  'extraLarge',
  'extraLargeIncreased',
  'extraExtraLarge',
  'full',
] as const satisfies readonly (CornerToken | 'full')[]

function Rounded(props: {
  corner: CornerToken | 'full'
  size: number
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID} class="flex-col items-center gap-2">
      <View
        class="items-center justify-center"
        style={{
          width: props.size,
          height: props.size,
          borderRadius: cornerRadiusFrom(md, props.corner, props.size),
          backgroundColor: md.sys.color.primaryContainer(),
        }}
      >
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onPrimaryContainer(),
          numberOfLines: 1,
        }}
        >
          {props.corner === 'full'
            ? 'full'
            : `${cornerRadiusFrom(md, props.corner, props.size)} pt`}
        </Text>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {`${props.corner} · ${props.size} dp`}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    corner: choice(CORNERS, 'medium'),
    size: number(96, { min: 48, max: 160, step: 8 }),
  },
  render: (props, ctx) => (
    <Rounded corner={props.corner} size={props.size} testID={ctx.testID} />
  ),
})
