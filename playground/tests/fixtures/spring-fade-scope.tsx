/**
 * `createSpringFade` scope fixture for `tests/foundation/motion.test.tsx`.
 *
 * ONE fade instance is created in this component's body (bodies run once, so
 * it survives every override change — exactly like an overlay's scrim). The
 * buttons measure the fade's REAL settle time on the manual clock: the test
 * fades with the baseline spring, flips the provider's
 * `sys.motion.spring.default.effects` row, and fades the SAME instance again.
 * A body-cached spec (the bug this fixture pins) would make both settle times
 * identical; a setup-time read makes the second one slower (stiffness 1600 →
 * 400 at critical damping).
 */

import { createSpringFade, extendSys, MaterialThemeProvider, useMaterialTheme, useMaterialThemeSource } from '@teages/native-shell-material'

import { mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

function FadeProbe() {
  const md = useMaterialTheme()
  // Created ONCE for this mount: the instance the tests re-use across the
  // theme change.
  const fade = createSpringFade('defaultEffects', md)
  const filled = signal(false)
  const baselineMs = signal(-1)
  const overriddenMs = signal(-1)

  const fill = () => {
    fade.fadeIn()
    filled.set(true)
  }
  const measure = async (record: (ms: number) => void) => {
    const start = Date.now()
    await fade.fadeOut()
    record(Date.now() - start)
    filled.set(false)
  }

  return (
    <View class="flex-col gap-1">
      <Text testID="fx-fade-fill" role="button" onPress={fill}>
        fill
      </Text>
      <Text
        testID="fx-fade-baseline"
        role="button"
        onPress={() => {
          void measure(ms => baselineMs.set(ms))
        }}
      >
        fade baseline
      </Text>
      <Text
        testID="fx-fade-overridden"
        role="button"
        onPress={() => {
          void measure(ms => overriddenMs.set(ms))
        }}
      >
        fade overridden
      </Text>
      <Text testID="fx-fade-filled">{`filled ${filled()}`}</Text>
      <Text testID="fx-fade-baseline-ms">{`baseline ${baselineMs()}`}</Text>
      <Text testID="fx-fade-overridden-ms">{`overridden ${overriddenMs()}`}</Text>
    </View>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  const overridden = signal(false)
  // A shorter spring: stiffness 1600 → 400, dampingFraction 1.0 in both rows,
  // so the settle time roughly doubles (the tokens' own ζ conversion stays
  // the code under test).
  const overrides = () =>
    overridden()
      ? {
          motion: {
            spring: {
              default: {
                effects: { stiffness: 400, damping: 1 },
              },
            },
          },
        }
      : {}

  return (
    <View class="flex-col gap-2">
      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), overrides())}
        components={parent.components()}
      >
        <FadeProbe />
      </MaterialThemeProvider>
      <Text
        testID="fx-fade-toggle"
        role="button"
        onPress={() => overridden.set(!overridden())}
      >
        toggle spring
      </Text>
      <Text testID="fx-fade-state">{`override ${overridden()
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
