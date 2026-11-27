/**
 * Theme-scope fixture for `tests/foundation/material-theme.test.tsx` (the OVERRIDE cases).
 *
 * Kept separate from ./material-theme.tsx on purpose: one mount has a bounded
 * node budget in the headless engine, and an oversized tree is silently
 * truncated (the symptom is content missing from `app.texts()` with no error).
 * Two focused fixtures stay well inside it.
 *
 * Covers: the reference layer's baseline ladder, leaf paths, a per-token
 * `sys.color` assignment beating the enclosing scheme, inheritance through a
 * provider with no scheme at all, a nearer scheme beating a farther explicit
 * assignment, and a leaf-level replacement that leaves siblings inheriting.
 */

import type { JSX } from 'nsh'

import { colorScheme, computed, mount, signal, Text, View } from 'nsh'

import {
  createColorScheme,
  extendSys,
  MaterialThemeProvider,
  schemeTheme,
  tokenPath,
  useMaterialTheme,
  useMaterialThemeSource,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

const OUTER_SOURCE = '#6750a4'
const INNER_SOURCE = '#ff0000'
const OVERRIDE_PRIMARY = '#b00020'
const NEAR_PRIMARY = '#00ff00'

const INNER = createColorScheme(INNER_SOURCE)

function Probe(props: { prefix: string }) {
  const md = useMaterialTheme()
  return (
    <Text
      testID={`fx-${props.prefix}`}
      style={{
        color: md.sys.color.primary(),
      }}
    >
      {`${props.prefix} ${md.sys.color.primary()}`}
    </Text>
  )
}

function RefProbe(props: { prefix: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col">
      <Text
        testID={`fx-${props.prefix}-ref`}
        style={{
          color: md.ref.palette.primary40(),
        }}
      >
        {`${props.prefix} ref ${md.ref.palette.primary40()}`}
      </Text>
      <Text testID={`fx-${props.prefix}-corners`}>
        {`${props.prefix} corners ${md.sys.shape.corner.large()}/${md.sys.shape.corner.medium()}`}
      </Text>
      <Text testID={`fx-${props.prefix}-path`}>
        {`${props.prefix} path ${tokenPath(md.sys.color.primary)}`}
      </Text>
    </View>
  )
}

/** A provider with nothing of its own: it re-provides the enclosing layers. */
function InheritTheme(props: { children?: JSX.Element }) {
  const parent = useMaterialThemeSource()
  return (
    <MaterialThemeProvider
      reference={parent.reference()}
      system={parent.system()}
      components={parent.components()}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}

/** A near scope whose partial patch is added and removed at runtime. */
function NearScope() {
  const parent = useMaterialThemeSource()
  const near = signal(false)
  return (
    <View class="flex-col gap-2">
      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), near()
          ? {
              color: { primary: NEAR_PRIMARY },
            }
          : {})}
        components={parent.components()}
      >
        <Probe prefix="near" />
      </MaterialThemeProvider>
      <View
        role="button"
        testID="fx-near-toggle"
        onPress={() => near.update(value => !value)}
        style={{ padding: 8 }}
      >
        <Text>toggle near</Text>
      </View>
    </View>
  )
}

/** The outer scheme's subtree: everything below reads the scheme provider. */
function SchemeBranch() {
  const parent = useMaterialThemeSource()
  return (
    <>
      <Probe prefix="scheme" />

      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), {
          color: { primary: OVERRIDE_PRIMARY },
        })}
        components={parent.components()}
      >
        <Probe prefix="ov" />
        {/* No scheme: the assignment above is inherited. */}
        <InheritTheme>
          <Probe prefix="ovinherit" />
        </InheritTheme>
        {/* A nearer scheme answers before the farther explicit assignment. */}
        <MaterialThemeProvider
          reference={schemeTheme(INNER, colorScheme() === 'dark'
            ? 'dark'
            : 'light').reference}
          system={schemeTheme(INNER, colorScheme() === 'dark'
            ? 'dark'
            : 'light').system}
        >
          <Probe prefix="ovinner" />
        </MaterialThemeProvider>
      </MaterialThemeProvider>

      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), {
          shape: {
            corner: { large: 3 },
          },
        })}
        components={parent.components()}
      >
        <RefProbe prefix="deep" />
      </MaterialThemeProvider>
    </>
  )
}

function App() {
  const source = signal(OUTER_SOURCE)
  const outer = computed(() => createColorScheme(source()))

  return (
    <View class="flex-col gap-2">
      {/* Under the baseline provider: the static tokens and the baseline ladder. */}
      <RefProbe prefix="base" />

      <MaterialThemeProvider
        reference={schemeTheme(outer(), colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(outer(), colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <SchemeBranch />
        <NearScope />
      </MaterialThemeProvider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
