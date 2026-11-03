/**
 * Color-scheme provider fixture for `tests/foundation/color.test.tsx`.
 *
 * Mounts real library Buttons/Text under nested scheme providers plus
 * an unscoped baseline region, and echoes every scheme's live source into
 * captions. Two signals drive the outer scope and a "null scheme" toggle,
 * so the tests can prove provider reactivity, nesting and restoration
 * without any test-only branches in the library.
 */

import type { ColorScheme } from '@teages/native-shell-material'

import {
  Button,
  createColorScheme,
  darkSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  schemeTheme,
  useMaterialTheme,
} from '@teages/native-shell-material'

import { colorScheme, computed, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/** The inner scope's fixed scheme source (independent of the outer one). */
const INNER_SOURCE = '#ff0000'
const OUTER_SOURCE = '#6750a4'
const NEXT_SOURCE = '#00ff00'

/**
 * A themed text probe: its color is read in the JSX expression, so the
 * nearest ColorSchemeScope supplies it and a scheme change re-resolves it.
 */
function ProbeText(props: { testID: string, children: string }) {
  const md = useMaterialTheme()
  return (
    <Text
      testID={props.testID}
      style={{
        color: md.sys.color.primary(),
      }}
    >
      {props.children}
    </Text>
  )
}

function App() {
  const source = signal(OUTER_SOURCE)
  const outer = computed(() => createColorScheme(source()))
  const inner = computed(() => createColorScheme(INNER_SOURCE))
  // `null` restores the baseline tokens for the subtree.
  const nullScheme = signal(false)
  const theme = (scheme: ColorScheme) =>
    schemeTheme(scheme, colorScheme() === 'dark'
      ? 'dark'
      : 'light')
  const nullable = () => nullScheme()
    ? {
        reference: materialRef,
        system: colorScheme() === 'dark'
          ? darkSys
          : lightSys,
      }
    : theme(inner())

  return (
    <View class="flex-col gap-2">
      <ProbeText testID="fx-outside">outside</ProbeText>
      <Button testID="fx-baseline-button" label="baseline" />

      <MaterialThemeProvider
        reference={theme(outer()).reference}
        system={theme(outer()).system}
      >
        <Button testID="fx-scoped-button" label="scoped" />
        <ProbeText testID="fx-scoped-text">scoped</ProbeText>
        <Text testID="fx-scoped-source">{`Source ${outer().source}`}</Text>
        <Text testID="fx-scoped-light-primary">{outer().light.primary}</Text>
        <Text testID="fx-scoped-dark-primary">{outer().dark.primary}</Text>

        <Button
          testID="fx-set-source"
          label={`set ${NEXT_SOURCE}`}
          onPress={() => source.set(NEXT_SOURCE)}
        />

        <MaterialThemeProvider
          reference={theme(inner()).reference}
          system={theme(inner()).system}
        >
          <Button testID="fx-inner-button" label="inner" />
          <ProbeText testID="fx-inner-text">inner</ProbeText>
          <Text testID="fx-inner-source">{`Inner ${inner().source}`}</Text>
        </MaterialThemeProvider>

        <MaterialThemeProvider
          reference={nullable().reference}
          system={nullable().system}
        >
          <Button testID="fx-nullable-button" label="nullable" />
        </MaterialThemeProvider>
        <Text testID="fx-nullable-state">
          {nullScheme()
            ? 'nullable: baseline'
            : 'nullable: inner'}
        </Text>
        <Button
          testID="fx-toggle-null"
          label="toggle null"
          onPress={() => nullScheme.update(v => !v)}
        />
      </MaterialThemeProvider>

      <Button testID="fx-baseline-after-button" label="baseline after" />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
