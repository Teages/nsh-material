/**
 * Dedicated fixture for the Button toggle-interaction test
 * (tests/components/button/button.test.tsx): `selected` is controlled, so the
 * target closes the caller's loop (`onPress` flips the state) — the loop the
 * buttons playground leaves out. The optional-`selected` role boundary is
 * driven through the playground (tests/components/button/button-playground.test.tsx).
 */

import { mount, signal, Text, View } from 'nsh'

import { Button } from '../../src/index'
import { BaselineTheme } from './test-theme'

function ButtonRoleFixture() {
  const selected = signal(false)
  return (
    <View class="flex-col gap-3 p-4">
      <Button
        label="Mode target"
        selected={selected()}
        onPress={() => selected.update(value => !value)}
        testID="target"
      />
      <Text testID="mode">
        {selected()
          ? 'state: on'
          : 'state: off'}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ButtonRoleFixture />
  </BaselineTheme>
))
