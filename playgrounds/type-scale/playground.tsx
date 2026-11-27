/**
 * Type scale — the playground: one Text in the chosen baseline role, with the
 * role's size and line height beside it. `role` and `text` are read in JSX, so
 * both follow their controls in place.
 */

import type { TypeRole } from 'nsh-material'

import { Text, View } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, text } from '../kit'
import { entry } from './entry'

const ROLES = [
  'displayLarge',
  'displayMedium',
  'displaySmall',
  'headlineLarge',
  'headlineMedium',
  'headlineSmall',
  'titleLarge',
  'titleMedium',
  'titleSmall',
  'bodyLarge',
  'bodyMedium',
  'bodySmall',
  'labelLarge',
  'labelMedium',
  'labelSmall',
] as const

/** `headlineLarge` → "Headline Large", the role's display name. */
function roleLabel(role: TypeRole): string {
  const words = role.replace(/([a-z])([A-Z])/g, '$1 $2')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export const playground = definePlayground(entry, {
  knobs: {
    role: choice(ROLES, 'bodyLarge'),
    text: text('Material you'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const style = () => typeStyleFrom(md, props.role)
    return (
      <View
        class="w-full flex-col gap-1"
        style={{ width: 560 }}
        testID={ctx.testID}
      >
        <Text style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`${roleLabel(props.role)} · ${style().fontSize}/${style().lineHeight}`}
        </Text>
        <Text style={{
          ...style(),
          color: md.sys.color.onSurface(),
        }}
        >
          {props.text}
        </Text>
      </View>
    )
  },
})
