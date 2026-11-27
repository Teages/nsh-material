/**
 * Dedicated fixture for the Button toggle-role regression
 * (tests/components/button/button.test.tsx "toggle role" test).
 *
 * Exercises `selected` across the OPTIONAL boundary — undefined → false →
 * true → undefined — that the demo rows in `button.tsx` (which start at
 * `false` and never go back) never cross. The toggle is a plain
 * `role="button"` at every step: nsh ≥0.4's `accessibilityState.pressed`
 * (ARIA aria-pressed) carries the toggle state, and the regression this guards
 * is the 0.3-era `checkbox` role returning. nsh runs component bodies once per
 * mount, so a state computed into a body local freezes at the mount value and
 * desyncs from `selected` the moment it crosses undefined.
 *
 * The target also closes the caller's loop (`onPress` flips the state), for
 * the interaction test: `selected` is controlled, so the press reaching the
 * caller and the flip reaching the button is what is driven here.
 *
 * Lives in `tests/fixtures/` with the other test fixtures (the
 * fixtures' `nsh.json` resolves the app theme when the test opens it); it
 * exists for the role and interaction tests below, not as a demo. The pressed
 * pairing it relies on is `./a11y.ts`'s declaration, not something this
 * fixture re-asserts.
 */

import { mount, signal, Text, View } from 'nsh'

import { Button } from '../../src/index'
import { BaselineTheme } from './test-theme'

function ButtonRoleFixture() {
  const selected = signal<boolean | undefined>(undefined)
  const mode = () => (selected() === undefined
    ? 'plain'
    : selected()
      ? 'checked'
      : 'unchecked')
  return (
    <View class="flex-col gap-3 p-4">
      <Button
        label="Mode target"
        selected={selected()}
        onPress={() => selected.update(value => (value !== true))}
        testID="target"
      />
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
