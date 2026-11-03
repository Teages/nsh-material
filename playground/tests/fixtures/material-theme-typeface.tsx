/**
 * Typeface-chain fixture for `tests/foundation/material-theme.test.tsx`.
 *
 * Pins the REFERENCE TYPE CHAIN end to end on a mounted tree:
 * - `md.ref.typeface.{brand,plain}` are per-row slots, not one shared family:
 *   androidx TypeScaleTokens maps Display*, Headline* and TitleLarge to Brand,
 *   every other role to Plain;
 * - the baseline (`md.sys.typescale.*`) and emphasized (`md.sys.typescale.emphasized`)
 *   sets agree, and a Text spreading the style gets the family;
 * - a nearer provider isolates its own slots, and a null slot restores the
 *   host face;
 * - the override object is read in JSX, so changing it AFTER MOUNT re-resolves
 *   the same mounted instance.
 *
 * Kept as its own small fixture: each probe is three Texts (a big fixture can
 * exceed the headless node budget and truncate silently).
 */

import { extendRef, MaterialThemeProvider, typeStyleFrom, useMaterialTheme, useMaterialThemeSource } from '@teages/native-shell-material'

import { mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const HOST = 'host'

function family(font: string | null | undefined): string {
  return font ?? HOST
}

function Probe(props: { prefix: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col">
      <Text testID={`fx-tf-${props.prefix}-display`}>
        {`${props.prefix} display ${family(typeStyleFrom(md, 'displayLarge').fontFamily)}`}
      </Text>
      <Text testID={`fx-tf-${props.prefix}-title`}>
        {`${props.prefix} title ${family(typeStyleFrom(md, 'titleLarge').fontFamily)}/${family(typeStyleFrom(md, 'titleMedium').fontFamily)}`}
      </Text>
      <Text testID={`fx-tf-${props.prefix}-body`}>
        {`${props.prefix} body ${family(typeStyleFrom(md, 'bodyLarge').fontFamily)}`}
      </Text>
      <Text testID={`fx-tf-${props.prefix}-emph`}>
        {`${props.prefix} emph ${family(typeStyleFrom(md, 'displayLarge', 'emphasized').fontFamily)}/${family(typeStyleFrom(md, 'bodyLarge', 'emphasized').fontFamily)}`}
      </Text>
    </View>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  const brand = signal<string | null>(null)
  const plain = signal<string | null>(null)

  return (
    <View class="flex-col gap-2">
      {/* Above every provider: both slots are the host face. */}
      <Probe prefix="base" />

      <MaterialThemeProvider
        reference={extendRef(parent.reference(), {
          typeface: {
            brand: brand(),
            plain: plain(),
          },
        })}
        system={parent.system()}
        components={parent.components()}
      >
        <Probe prefix="ov" />
        {/* A nearer scope assigns only the brand slot: plain keeps inheriting. */}
        <MaterialThemeProvider
          reference={extendRef(parent.reference(), {
            typeface: { brand: 'Inner Brand' },
          })}
          system={parent.system()}
          components={parent.components()}
        >
          <Probe prefix="inner" />
        </MaterialThemeProvider>
      </MaterialThemeProvider>

      <Text
        testID="fx-tf-set-brand"
        role="button"
        onPress={() => brand.set('Brand Sans')}
      >
        set brand
      </Text>
      <Text
        testID="fx-tf-set-plain"
        role="button"
        onPress={() => plain.set('Plain Sans')}
      >
        set plain
      </Text>
      <Text
        testID="fx-tf-set-both"
        role="button"
        onPress={() => {
          brand.set('Brand Sans')
          plain.set('Plain Sans')
        }}
      >
        set both
      </Text>
      <Text
        testID="fx-tf-clear"
        role="button"
        onPress={() => {
          brand.set(null)
          plain.set(null)
        }}
      >
        clear
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
