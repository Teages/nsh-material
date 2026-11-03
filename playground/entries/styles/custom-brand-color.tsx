/**
 * Custom brand color — catalog entry.
 *
 * A product's brand color replaces the baseline source color: each brand
 * runs the REAL scheme generator (src/foundation/theme/color-scheme.tsx, official
 * material-color-utilities) and the preview subtree is a real
 * `MaterialThemeProvider`. Switching brands changes every `md.sys.color` node
 * inside the scope, which the live role swatches and real library Buttons
 * show from the same source.
 *
 * The baseline scheme stays the app default outside the scope — this demo
 * scopes the brand instead of editing the shared baseline color data.
 */

import type { RoleName } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  Button,
  createColorScheme,
  MaterialThemeProvider,

  schemeTheme,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { colorScheme, computed, signal, Text, View } from 'nsh'

interface Brand {
  id: string
  name: string
  /** The brand's own source color (the brand asset, not a theme value). */
  source: string
}

const BRANDS: readonly Brand[] = [
  { id: 'acme', name: 'Acme Blue', source: '#0061a4' },
  { id: 'verde', name: 'Verde', source: '#2e7d32' },
  { id: 'ember', name: 'Ember', source: '#b3261e' },
]

const SWATCHES: readonly RoleName[] = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'secondaryContainer',
  'tertiary',
  'tertiaryContainer',
  'surface',
  'surfaceContainer',
  'outline',
  'inversePrimary',
]

/** The brand preview: real Buttons and role swatches in ONE provider scope. */
function BrandPreview() {
  const md = useMaterialTheme()
  return (
    <View testID="demo-custom-brand-preview" class="flex-col gap-3">
      <View class="flex-row flex-wrap gap-2">
        <Button testID="demo-custom-brand-button" variant="filled" label="Primary" />
        <Button variant="tonal" label="Secondary" />
        <Button variant="outlined" label="Outline" />
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Each of={SWATCHES} key={name => name}>
          {name => (
            <View class="w-24 flex-col gap-1">
              <View
                style={{
                  height: 36,
                  borderRadius: md.sys.shape.corner.small(),
                  backgroundColor: md.sys.color[name()](),
                }}
              />
              <Text
                testID={`demo-custom-brand-value-${name()}`}
                style={{
                  ...typeStyleFrom(md, 'labelSmall'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
              >
                {`${name()} ${md.sys.color[name()]()}`}
              </Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  )
}

function CustomBrandDemo() {
  const md = useMaterialTheme()
  const index = signal(0)
  const brand = computed(() => BRANDS[index()])
  const scheme = computed(() => createColorScheme(brand().source, { variant: 'tonalSpot' }))
  const theme = computed(() =>
    schemeTheme(scheme(), colorScheme() === 'dark'
      ? 'dark'
      : 'light'),
  )

  return (
    <View class="w-full flex-col gap-4">
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Pick a brand. Its source color generates the full light and dark scheme; the preview
        below renders real components and role swatches from that scheme.
      </Text>

      <View class="flex-row flex-wrap gap-2">
        <Each of={BRANDS} key={option => option.id}>
          {option => (
            <Button
              testID={`demo-custom-brand-${option().id}`}
              variant={brand().id === option().id
                ? 'filled'
                : 'outlined'}
              size="sm"
              label={option().name}
              onPress={() => index.set(BRANDS.indexOf(option()))}
            />
          )}
        </Each>
      </View>

      <Text
        testID="demo-custom-brand-source"
        style={{
          ...typeStyleFrom(md, 'titleSmall'),
          color: md.sys.color.onSurface(),
        }}
      >
        {`Brand ${brand().name} · source ${brand().source}`}
      </Text>

      <MaterialThemeProvider reference={theme().reference} system={theme().system}>
        <BrandPreview />
      </MaterialThemeProvider>

      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Outside the scope the app keeps its baseline color roles — the brand never mutates
        the shared baseline color data.
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'custom-brand-color',
  section: 'styles',
  group: 'Color',
  title: 'Custom brand color',
  description:
    'A custom brand color replaces the baseline source color so a static scheme carries a product\'s own identity.',
  spec: 'styles/color/static/custom-brand',
  examples: [
    {
      id: 'custom-brand',
      title: 'Custom brand',
      description:
        'A scheme generated from a brand source, applied to real components inside a MaterialThemeProvider.',
      source: 'spec',
      Demo: CustomBrandDemo,
    },
  ],
}
