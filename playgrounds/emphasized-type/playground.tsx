/**
 * Emphasized type — the playground: one Text in the chosen role and type set,
 * with the set named beside it. `role`, `emphasized` and `text` are read in JSX,
 * so each follows its control in place.
 */

import type { TypeRole } from 'nsh-material'

import { Text, View } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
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
    role: choice(ROLES, 'headlineLarge'),
    emphasized: toggle(true),
    text: text('Material you'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const style = () => typeStyleFrom(
      md,
      props.role,
      props.emphasized
        ? 'emphasized'
        : 'baseline',
    )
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
          {`${roleLabel(props.role)} · ${props.emphasized
            ? 'emphasized'
            : 'baseline'}`}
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
