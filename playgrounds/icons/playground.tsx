/**
 * Icons — the playground: one icon of the library's procedural set at the
 * chosen size and stroke weight, with the name and the numbers it draws at.
 * The set is drawn on a 24-unit grid and scaled, so `size` scales the same
 * glyph rather than swapping in a bigger one.
 */

import type { JSX } from 'nsh'
import type { IconName } from 'nsh-material'

import { Text, View } from 'nsh'
import { Icon, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number } from '../kit'
import { entry } from './entry'

/** Every name the `IconName` union accepts, in the union's order. */
const ICON_NAMES = [
  'check',
  'close',
  'add',
  'remove',
  'more-horiz',
  'more-vert',
  'arrow-back',
  'arrow-forward',
  'search',
  'settings',
  'home',
  'favorite',
  'star',
  'share',
  'delete',
  'edit',
  'menu',
  'person',
  'mail',
  'phone',
  'event',
  'camera',
  'image',
  'play',
  'pause',
  'refresh',
  'download',
  'lock',
  'bell',
  'info',
  'warning',
  'check-circle',
  'cancel',
  'expand-more',
  'expand-less',
  'dark-mode',
  'light-mode',
  'palette',
  'animation',
] as const satisfies readonly IconName[]

function Glyph(props: {
  name: IconName
  size: number
  strokeWidth: number
  testID: string
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View class="flex-col items-center gap-2">
      <View class="items-center justify-center" style={{ width: 96, height: 96 }}>
        <Icon
          name={props.name}
          size={props.size}
          strokeWidth={props.strokeWidth}
          color={md.sys.color.onSurface()}
          testID={props.testID}
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'labelLarge'),
        color: md.sys.color.onSurface(),
        numberOfLines: 1,
      }}
      >
        {props.name}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {`${props.size} dp · ${props.strokeWidth} stroke`}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    name: choice(ICON_NAMES, 'star'),
    size: number(24, { min: 16, max: 64, step: 4 }),
    strokeWidth: number(2, { min: 1, max: 5, step: 0.5 }),
  },
  render: (props, ctx) => (
    <Glyph
      name={props.name}
      size={props.size}
      strokeWidth={props.strokeWidth}
      testID={ctx.testID}
    />
  ),
})
