/**
 * A scoped easing override driving a REAL native transition on one mount, for
 * `tests/foundation/material-theme.test.tsx`.
 *
 * The fixture is the same consumer shape as `top-app-bar`'s scrolled-header
 * transition: a component reads `useMaterialTheme()` once, then calls the
 * `*From(md, …)` helper where the value is used. Two probes read the same
 * tokens through the two nsh channels:
 *
 * - `easingFrom(md, "standard.decelerate")` is the native `Easing` array fed
 *   to `AnimatedValue.timing`; the sampled value at 250 ms shows the curve
 *   actually changed the motion.
 * - `bezierFrom(md, "standard.decelerate")` is the CSS string the real
 *   top-app-bar transition uses; the Text probe re-evaluates it on every
 *   render.
 *
 * The override lives in a signal read in the provider's JSX expression, so
 * pressing a curve button changes the SAME mounted scope (no remount) and the
 * next run resolves the new leaf.
 */

import { bezierFrom, easingFrom, extendSys, MaterialThemeProvider, useMaterialTheme, useMaterialThemeSource } from '@teages/native-shell-material'
import { createAnimatedValue, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/** The native value the transition moves. */
const source = createAnimatedValue(0)
/** The value sampled mid-transition (the manual clock controls the frame). */
const sample = signal('pending')

const FAST = {
  sys: {
    motion: {
      easing: {
        standard: {
          decelerate: [0, 0, 0, 1],
        },
      },
    },
  },
}
const SLOW = {
  sys: {
    motion: {
      easing: {
        standard: {
          decelerate: [0.3, 0, 1, 1],
        },
      },
    },
  },
}

const overrides = signal(FAST)

function Runner() {
  const md = useMaterialTheme()

  const run = () => {
    source.set(0)
    sample.set('running')
    // The same read the real transition makes: at animation setup, not in the
    // component body (a body read would freeze this curve at mount).
    void source.timing(1, {
      duration: 1000,
      easing: easingFrom(md, 'standard.decelerate'),
    })
    setTimeout(() => {
      void source.getValue().then(value => sample.set(value.toFixed(3)))
    }, 250)
  }

  return (
    <View class="flex-col">
      <View role="button" testID="fx-ease-fast" onPress={() => overrides.set(FAST)}>
        <Text>fast curve</Text>
      </View>
      <View role="button" testID="fx-ease-slow" onPress={() => overrides.set(SLOW)}>
        <Text>slow curve</Text>
      </View>
      <View role="button" testID="fx-ease-run" onPress={run}>
        <Text>run</Text>
      </View>
      <Text testID="fx-ease-value">{`sample ${sample()}`}</Text>
      {/* The exact CSS projection the real top-app-bar reads in its JSX. */}
      <Text testID="fx-ease-bezier">{`bezier ${bezierFrom(md, 'standard.decelerate')}`}</Text>
    </View>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  return (
    <MaterialThemeProvider
      reference={parent.reference()}
      system={extendSys(parent.system(), overrides().sys)}
      components={parent.components()}
    >
      <Runner />
    </MaterialThemeProvider>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
