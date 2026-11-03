/**
 * MaterialTheme facade fixture for `tests/foundation/material-theme.test.tsx`.
 *
 * Mounts real library Buttons and Texts that read `useMaterialTheme()`:
 * an unscoped baseline region, a provider-driven subtree, a nested provider,
 * a seed-driven provider and a `null` (baseline) scope. Signals move the
 * outer provider's scheme, and one Text pins the documented boundary (an
 * accessor read in a component BODY is read once).
 *
 * Every probe Text renders `md.sys.color.*()` inside its style, i.e. in a JSX
 * expression — the only place nsh re-evaluates.
 */

import type { ColorScheme } from '@teages/native-shell-material'

import {
  Button,

  createColorScheme,
  darkSys,
  extendSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  schemeTheme,
  typeStyleFrom,
  useMaterialTheme,
  useMaterialThemeSource,
} from '@teages/native-shell-material'
import { colorScheme, computed, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const OUTER_SOURCE = '#6750a4'
const NEXT_SOURCE = '#00ff00'
const INNER_SOURCE = '#ff0000'

/** The inner scope's fixed scheme (independent of the outer one). */
const INNER: ColorScheme = createColorScheme(INNER_SOURCE)

/**
 * One themed probe pair: a Text whose color is the scheme's primary and a
 * Button whose label is its onPrimary.
 */
function Probes(props: { prefix: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col">
      <Text
        testID={`fx-${props.prefix}-text`}
        style={{
          color: md.sys.color.primary(),
        }}
      >
        {`${props.prefix} primary`}
      </Text>
      <Button testID={`fx-${props.prefix}-button`} label={`${props.prefix} button`} />
    </View>
  )
}

function Frozen() {
  // The documented boundary: a body read is read ONCE (nsh re-evaluates JSX
  // expressions, not bodies). The test pins that this does NOT follow a
  // scheme change, so the rule stays honest instead of silently misleading.
  const md = useMaterialTheme()
  const frozen = md.sys.color.primary()
  return <Text testID="fx-frozen-text" style={{ color: frozen }}>{`frozen ${frozen}`}</Text>
}

/**
 * The tail section, kept in ONE component so the enclosing children list
 * stays short (a long run of provider children is an nsh children-array
 * edge case — see the test note).
 */
function Tail() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col">
      <Text
        testID="fx-tail-a"
        style={{
          color: md.sys.color.primary(),
        }}
      >
        {`tail a ${md.sys.color.primary()}`}
      </Text>
      <MaterialThemeProvider
        reference={schemeTheme(INNER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(INNER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <Frozen />
      </MaterialThemeProvider>
      <Text testID="fx-tail-b">tail b</Text>
    </View>
  )
}

function TypeAndShape() {
  const md = useMaterialTheme()
  const body = typeStyleFrom(md, 'bodyLarge')
  return (
    <View class="flex-col">
      <Text testID="fx-type-text" style={body}>{`type ${body.fontSize}`}</Text>
      <Text testID="fx-shape-text">{`shape ${md.sys.shape.corner.large()}`}</Text>
    </View>
  )
}

/**
 * A `{ light, dark }` color assignment and a per-COLUMN `sys.typescale`
 * override in one provider: an appearance switch tracks the pair, and the
 * column reaches the `typeStyleFrom` aggregate instead of replacing the row.
 */
function PairAndType() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col">
      <Text
        testID="fx-pair-text"
        style={{
          color: md.sys.color.primary(),
        }}
      >
        {`pair ${md.sys.color.primary()}`}
      </Text>
      <Text testID="fx-type-field">{`type field ${typeStyleFrom(md, 'bodyLarge').fontWeight}/${typeStyleFrom(md, 'bodyLarge').fontSize}`}</Text>
    </View>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  const source = signal(OUTER_SOURCE)
  const outer = computed(() => createColorScheme(source()))
  const theme = (scheme: ColorScheme) =>
    schemeTheme(scheme, colorScheme() === 'dark'
      ? 'dark'
      : 'light')

  return (
    <View class="flex-col gap-2">
      <Probes prefix="base" />

      <MaterialThemeProvider
        reference={theme(outer()).reference}
        system={theme(outer()).system}
      >
        <Probes prefix="outer" />
        <Text testID="fx-source-text">{`Source ${outer().source}`}</Text>
        <Button
          testID="fx-set-source"
          label={`set ${NEXT_SOURCE}`}
          onPress={() => source.set(NEXT_SOURCE)}
        />

        <MaterialThemeProvider
          reference={theme(INNER).reference}
          system={theme(INNER).system}
        >
          <Probes prefix="inner" />
        </MaterialThemeProvider>

        <MaterialThemeProvider
          reference={theme(createColorScheme(source())).reference}
          system={theme(createColorScheme(source())).system}
        >
          <Probes prefix="seed" />
        </MaterialThemeProvider>

        <MaterialThemeProvider
          reference={parent.reference()}
          system={extendSys(parent.system(), {
            color: {
              primary: colorScheme() === 'dark'
                ? '#445566'
                : '#112233',
            },
            typescale: {
              bodyLarge: { weight: 700 },
            },
          })}
          components={parent.components()}
        >
          <PairAndType />
        </MaterialThemeProvider>

        <MaterialThemeProvider
          reference={materialRef}
          system={colorScheme() === 'dark'
            ? darkSys
            : lightSys}
        >
          <Probes prefix="null" />
        </MaterialThemeProvider>

        <Tail />
      </MaterialThemeProvider>

      <MaterialThemeProvider
        reference={theme(outer()).reference}
        system={theme(outer()).system}
      >
        <TypeAndShape />
      </MaterialThemeProvider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
