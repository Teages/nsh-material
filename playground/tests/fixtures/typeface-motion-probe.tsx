/**
 * Browser probe fixture for `tools/typeface-motion-probe.mts`.
 *
 * Not part of the catalog. It mounts three REAL consumers next to one toggle:
 * - two Texts whose styles are `typeStyleFrom(md, "displayLarge")` (brand slot) and
 *   `typeStyleFrom(md, "bodyLarge")` (plain slot), forced to the same size so the
 *   only difference is the family the token chain resolved;
 * - a FloatingToolbar, whose container style spreads
 *   `springTransition(springFrom(md, "fastSpatial"), bezierFrom(md, "standard"))` in its JSX.
 *
 * The toggle helps the probe through the SAME mounted tree: ref.typeface
 * assigns installed families with different metrics (Times New Roman /
 * Courier New) and the fast spatial spring gets a longer duration. A probe
 * reads the DOM's computed font-family / text width and the toolbar's
 * computed transition-duration before and after, then toggles back.
 */

import { extendRef, extendSys, FloatingToolbar, MaterialThemeProvider, typeStyleFrom, useMaterialTheme, useMaterialThemeSource } from '@teages/native-shell-material'

import { mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/** Installed on macOS/Windows and resolved by Chrome on Linux. */
const BRAND_FAMILY = 'Times New Roman'
const PLAIN_FAMILY = 'Courier New'

function TypeProbe() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-3">
      <Text
        testID="probe-display"
        style={{
          ...typeStyleFrom(md, 'displayLarge'),
          fontSize: 20,
          lineHeight: 24,
          letterSpacing: 0,
        }}
      >
        Typeface evidence
      </Text>
      <Text
        testID="probe-body"
        style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          fontSize: 20,
          lineHeight: 24,
          letterSpacing: 0,
        }}
      >
        Typeface evidence
      </Text>
      <FloatingToolbar
        testID="probe-toolbar"
        items={[
          { id: 'fav', label: 'Favorite', icon: 'star' },
        ]}
        expanded={false}
        value="fav"
      />
    </View>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  const themed = signal(false)
  const overrides = () =>
    themed()
      ? {
          ref: {
            typeface: { brand: BRAND_FAMILY, plain: PLAIN_FAMILY },
          },
          sys: {
            motion: {
              spring: {
                fast: {
                  spatial: { stiffness: 400, damping: 1 },
                },
              },
            },
          },
        }
      : undefined

  return (
    <View class="flex-col gap-4 p-4">
      <MaterialThemeProvider
        reference={extendRef(parent.reference(), overrides()?.ref ?? {})}
        system={extendSys(parent.system(), overrides()?.sys ?? {})}
        components={parent.components()}
      >
        <TypeProbe />
      </MaterialThemeProvider>
      <Text testID="probe-toggle" role="button" onPress={() => themed.set(!themed())}>
        toggle theme
      </Text>
      <Text testID="probe-state">{`override ${themed()
        ? 'on'
        : 'off'}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
