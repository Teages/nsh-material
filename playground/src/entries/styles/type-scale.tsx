/**
 * Type scale — catalog entry.
 *
 * Every one of the 15 baseline roles renders its specimen with the live
 * `typeStyleFrom(md, role)` style (size, line height, weight and tracking) — the same
 * token tree the components read, so the page cannot drift from the token data.
 */

import type { TypeRole } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { Text, View } from 'nsh'

const ROWS: { label: string, role: TypeRole }[] = [
  { label: 'Display Large · 57/64', role: 'displayLarge' },
  { label: 'Display Medium · 45/52', role: 'displayMedium' },
  { label: 'Display Small · 36/44', role: 'displaySmall' },
  { label: 'Headline Large · 32/40', role: 'headlineLarge' },
  { label: 'Headline Medium · 28/36', role: 'headlineMedium' },
  { label: 'Headline Small · 24/32', role: 'headlineSmall' },
  { label: 'Title Large · 22/28', role: 'titleLarge' },
  { label: 'Title Medium · 16/24', role: 'titleMedium' },
  { label: 'Title Small · 14/20', role: 'titleSmall' },
  { label: 'Body Large · 16/24', role: 'bodyLarge' },
  { label: 'Body Medium · 14/20', role: 'bodyMedium' },
  { label: 'Body Small · 12/16', role: 'bodySmall' },
  { label: 'Label Large · 14/20', role: 'labelLarge' },
  { label: 'Label Medium · 12/16', role: 'labelMedium' },
  { label: 'Label Small · 11/16', role: 'labelSmall' },
]

function TypeScaleDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-4">
      <Each of={ROWS} key={row => row.role}>
        {row => (
          <View class="flex-col">
            <Text style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            >
              {row().label}
            </Text>
            <Text
              style={{
                ...typeStyleFrom(md, row().role),
                color: md.sys.color.onSurface(),
                numberOfLines: 1,
              }}
            >
              Material you
            </Text>
          </View>
        )}
      </Each>
    </View>
  )
}

export const entry: Entry = {
  id: 'type-scale',
  section: 'styles',
  group: 'Typography',
  title: 'Type scale',
  description:
    'The type scale sets 15 baseline styles, from display large down to label small, that keep type consistent across a product.',
  spec: 'styles/typography/type-scale-tokens',
  examples: [
    {
      id: 'scale',
      title: 'Type scale',
      description: 'Display, headline, title, body and label roles, each in large, medium and small.',
      source: 'spec',
      Demo: TypeScaleDemo,
    },
  ],
}
