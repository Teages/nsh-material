/**
 * Emphasized type — catalog entry.
 *
 * The library's token data (`src/foundation/theme/tokens/sys.ts`) and `typeStyle()` do
 * support the emphasized set, so this page renders all 15 emphasized roles
 * from it. A toggle compares the same specimen with the baseline row, which
 * makes the higher weight and tighter tracking visible instead of claimed.
 */

import type { TypeRole } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { typeStyle, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const ROWS: { label: string, role: TypeRole }[] = [
  { label: 'Display Large', role: 'displayLarge' },
  { label: 'Display Medium', role: 'displayMedium' },
  { label: 'Display Small', role: 'displaySmall' },
  { label: 'Headline Large', role: 'headlineLarge' },
  { label: 'Headline Medium', role: 'headlineMedium' },
  { label: 'Headline Small', role: 'headlineSmall' },
  { label: 'Title Large', role: 'titleLarge' },
  { label: 'Title Medium', role: 'titleMedium' },
  { label: 'Title Small', role: 'titleSmall' },
  { label: 'Body Large', role: 'bodyLarge' },
  { label: 'Body Medium', role: 'bodyMedium' },
  { label: 'Body Small', role: 'bodySmall' },
  { label: 'Label Large', role: 'labelLarge' },
  { label: 'Label Medium', role: 'labelMedium' },
  { label: 'Label Small', role: 'labelSmall' },
]

function EmphasizedTypeDemo() {
  const md = useMaterialTheme()
  const emphasized = signal(true)
  const toggle = () => emphasized.update(value => !value)
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap items-center gap-3">
        <View
          role="button"
          testID="demo-emphasized-toggle"
          onPress={toggle}
          class="rounded-full px-4 py-2"
          style={{
            backgroundColor: emphasized()
              ? md.sys.color.primary()
              : md.sys.color.surfaceContainerHigh(),
          }}
        >
          <Text
            style={{
              ...typeStyleFrom(md, 'labelLarge'),
              color: emphasized()
                ? md.sys.color.onPrimary()
                : md.sys.color.onSurface(),
            }}
          >
            {emphasized()
              ? 'Showing emphasized'
              : 'Showing baseline'}
          </Text>
        </View>
        <Text
          class="flex-1"
          style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          Press to compare the same specimens with the baseline scale.
        </Text>
      </View>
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
                ...typeStyle(row().role, emphasized()
                  ? 'emphasized'
                  : 'baseline'),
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
  id: 'emphasized-type',
  section: 'styles',
  group: 'Typography',
  title: 'Emphasized type',
  description:
    'Emphasized type styles add weight and tighter spacing to highlight the moments that matter most.',
  spec: 'styles/typography/overview',
  examples: [
    {
      id: 'emphasized',
      title: 'Emphasized type',
      description: 'The 15 emphasized styles, meant to be used together with the baseline scale.',
      source: 'spec',
      Demo: EmphasizedTypeDemo,
    },
  ],
}
