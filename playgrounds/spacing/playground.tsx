/**
 * Spacing — the playground: a bar exactly as wide as the chosen system spacing
 * token. `token` is read in JSX, so the bar follows its control in place.
 */

import { Text, View } from 'nsh'
import { spacing, SPACING_TOKENS, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

const TOKENS = SPACING_TOKENS.map(token => token.name)

export const playground = definePlayground(entry, {
  knobs: {
    token: choice(TOKENS, 'space400'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    return (
      <View
        class="w-full flex-col gap-2"
        testID={ctx.testID}
      >
        <View class="flex-row items-center justify-between">
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            {props.token}
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {`${spacing(props.token)} pt`}
          </Text>
        </View>
        <View
          style={{
            width: spacing(props.token),
            height: spacing('space100'),
            borderRadius: md.sys.shape.corner.extraSmall(),
            backgroundColor: md.sys.color.primary(),
          }}
        />
      </View>
    )
  },
}, { fill: true })
