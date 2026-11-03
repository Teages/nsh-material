/**
 * Theme-override fixture for the IconButton per-state icon rows
 * (tests/components/button/button.test.tsx): ONE filled IconButton inside a
 * registered `comp.iconButton` provider that overrides
 * `filled.<hovered|focused|pressed>.icon.color` with distinctive values.
 *
 * Evidence boundary: the real IconButton's content is a Canvas icon, which
 * headless `spanStyle` cannot read. The probes below call the SAME
 * `iconButtonColors` resolver the renderer consumes, under the SAME provider
 * scope, so they prove the override reaches the live token tree and the
 * resolver's per-state row; the component's one-line `colors().content` read
 * is the wiring under test (same pattern as Button's proven label row). The
 * fixture drives real hover/focus so the signals must not throw or stick.
 */

import type { IconButtonInteraction, IconButtonTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, ICON_BUTTON_TOKENS, IconButton, iconButtonColors, lightSys, materialRef, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ iconButton: IconButtonTokenContract }>({
  comp: { iconButton: ICON_BUTTON_TOKENS },
})

/**
 * Distinctive per-state values (the hub's own rows all equal the resting
 * icon color, so only the override can prove a row is read).
 */
const HOVER_ICON = '#ff0000ff'
const FOCUS_ICON = '#00ff00ff'
const PRESSED_ICON = '#0000ffff'

function Probe(props: { id: string, interaction: IconButtonInteraction }) {
  const tokens = useCompTokens<IconButtonTokenContract>('iconButton', ICON_BUTTON_TOKENS)
  return (
    <View testID={props.id}>
      <Text
        style={{
          fontSize: 12,
          lineHeight: 16,
          color: iconButtonColors('filled', { interaction: props.interaction }, tokens).content,
        }}
      >
        {props.id}
      </Text>
    </View>
  )
}

function Demo() {
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        iconButton: {
          filled: {
            hovered: {
              icon: { color: HOVER_ICON },
            },
            focused: {
              icon: { color: FOCUS_ICON },
            },
            pressed: {
              icon: { color: PRESSED_ICON },
            },
          },
        },
      }}
    >
      <View style={{ padding: 16 }}>
        <IconButton
          variant="filled"
          icon="favorite"
          accessibilityLabel="State icon"
          testID="ib-state"
          // A press handler makes the button a Tab stop, which is what lets
          // the test drive the real focused state.
          onPress={() => {}}
        />
        <Probe id="ib-state-rest" interaction="rest" />
        <Probe id="ib-state-hovered" interaction="hovered" />
        <Probe id="ib-state-focused" interaction="focused" />
        <Probe id="ib-state-pressed" interaction="pressed" />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
