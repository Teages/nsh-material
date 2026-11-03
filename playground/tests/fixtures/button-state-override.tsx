/**
 * Theme-override fixture for the Button per-state content rows
 * (tests/components/button/button.test.tsx): ONE filled Button inside a
 * registered `comp.button` provider that overrides
 * `filled.<hovered|focused|pressed>.labelText.color` (and the matching icon
 * rows) with distinctive values.
 *
 * Why a separate fixture: the main button fixture has many focusable controls,
 * so keyboard focus would need an unbounded Tab walk. Here the Button is the
 * only control, so one Tab reaches it and the REAL label Text's spanStyle
 * proves the focused row; hover is driven with `app.hover`. The pressed row
 * has no stable headless span moment (press down+up is atomic), so its
 * resolved color is probed through the same `buttonColors` resolver.
 */

import type { ButtonTokenContract } from '@teages/native-shell-material'

import { Button, BUTTON_TOKENS, buttonColors, darkSys, defineMaterialTheme, lightSys, materialRef, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ button: ButtonTokenContract }>({
  comp: { button: BUTTON_TOKENS },
})

/**
 * Distinctive per-state values (the hub's own rows all equal the resting
 * content color, so only the override can prove a row is read).
 */
const HOVER_LABEL = '#ff0000ff'
const FOCUS_LABEL = '#00ff00ff'
const PRESSED_LABEL = '#0000ffff'

function PressedProbe() {
  const tokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  return (
    <View testID="b-state-pressed">
      <Text style={{ fontSize: 12, lineHeight: 16 }}>
        {buttonColors('filled', { interaction: 'pressed' }, tokens).labelText}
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
        button: {
          filled: {
            hovered: {
              labelText: { color: HOVER_LABEL },
              icon: { color: HOVER_LABEL },
            },
            focused: {
              labelText: { color: FOCUS_LABEL },
              icon: { color: FOCUS_LABEL },
            },
            pressed: {
              labelText: { color: PRESSED_LABEL },
              icon: { color: PRESSED_LABEL },
            },
          },
        },
      }}
    >
      <View style={{ padding: 16 }}>
        <Button
          variant="filled"
          label="State"
          icon="check"
          testID="b-state"
          // A press handler makes the button a Tab stop (nsh's tab_stops
          // includes views that take presses), which is what lets the test
          // drive the real focused row.
          onPress={() => {}}
        />
        <PressedProbe />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
