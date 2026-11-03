/**
 * Dedicated fixture for the Button toggle-role regression
 * (tests/components/button/button.test.tsx "toggle role" test).
 *
 * Exercises `selected` across the OPTIONAL boundary — undefined → false →
 * true → undefined — that the catalog demos (which start at `false` and
 * never go back) never cross. The role must stay in sync with the
 * reactive checked state at every step: nsh runs component bodies once
 * per mount, so a role computed into a body local freezes at the mount
 * value and desyncs from `accessibilityState` (button+checked, or a
 * checkbox without checked) the moment `selected` crosses undefined.
 *
 * Lives in `playground/fixtures/` with the other test fixtures (the
 * fixtures' `nsh.json` resolves the app theme when the test opens it); it
 * is NOT part of the frozen legacy demo set — it exists only for this
 * headless role test, and the aria-checked pairing is verified in the
 * REAL web DOM by tools/probe-buttons-a11y.mjs (headless cannot read the
 * checked state).
 */

import { Button } from '@teages/native-shell-material'

import { mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

function ButtonRoleFixture() {
  const selected = signal<boolean | undefined>(undefined)
  const mode = () => (selected() === undefined
    ? 'plain'
    : selected()
      ? 'checked'
      : 'unchecked')
  return (
    <View class="flex-col gap-3 p-4">
      <Button label="Mode target" selected={selected()} testID="target" />
      {/* A never-toggle control: plain button semantics must survive. */}
      <Button label="Plain" testID="plain" />
      <View role="button" onPress={() => selected.set(false)} testID="set-false">
        <Text>Set false</Text>
      </View>
      <View role="button" onPress={() => selected.set(true)} testID="set-true">
        <Text>Set true</Text>
      </View>
      <View role="button" onPress={() => selected.set(undefined)} testID="set-undefined">
        <Text>Set undefined</Text>
      </View>
      <Text testID="mode">{mode()}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ButtonRoleFixture />
  </BaselineTheme>
))
