/**
 * Baseline scheme — catalog entry.
 *
 * The baseline palette is the library's static baseline scheme (its own design
 * data, src/foundation/theme/tokens/color.json) rendered in the active appearance.
 * Every swatch and readout is read through `useMaterialTheme().sys.color` (the
 * nearest scope: the app theme, or a surrounding provider), so the page never
 * reaches around the token system for a raw hex value.
 */

import type { RoleName } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { ROLE_NAMES, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

interface Swatch { role: RoleName, token: string }

/** A swatch row for one role (`onPrimaryContainer` → `md.sys.color.onPrimaryContainer`). */
const swatch = (role: RoleName): Swatch => ({ role, token: `md.sys.color.${role}` })

/**
 * The baseline palette: every color role the baseline scheme defines, in the
 * data's own order — a role added to src/foundation/theme/tokens/color.json shows up
 * here without touching this file.
 */
const PALETTE: Swatch[] = ROLE_NAMES.map(role => swatch(role))

function PaletteDemo() {
  const md = useMaterialTheme()
  const selected = signal<Swatch | null>(null)
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-2">
        <Each of={PALETTE} key={entry => entry.role}>
          {entry => (
            <View
              role="button"
              testID={`demo-palette-${entry().role}`}
              onPress={() => selected.set(entry())}
              class="w-16 flex-col gap-1"
            >
              <View
                class="h-10 w-full"
                style={{
                  borderRadius: md.sys.shape.corner.small(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                  backgroundColor: md.sys.color[entry().role](),
                }}
              />
              <Text
                style={{
                  ...typeStyleFrom(md, 'labelSmall'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
                numberOfLines={1}
              >
                {entry().role}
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
        {selected() === null
          ? `${PALETTE.length} baseline color roles. Press one to read its live hex value.`
          : `Selected: ${selected()!.token}`}
      </Text>
      <If when={selected() !== null}>
        <Text style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`Live value: ${md.sys.color[selected()!.role]()}`}
        </Text>
      </If>
    </View>
  )
}

export const entry: Entry = {
  id: 'baseline-scheme',
  section: 'styles',
  group: 'Color',
  title: 'Baseline scheme',
  description:
    'The baseline scheme is the default static palette Material uses when a product supplies no colors of its own.',
  spec: 'styles/color/static/baseline',
  examples: [
    {
      id: 'palette',
      title: 'Palette',
      description:
        'Every baseline color role token in the active appearance, rendered as live swatches; Color roles shows the light and dark values side by side.',
      source: 'spec',
      Demo: PaletteDemo,
    },
  ],
}
