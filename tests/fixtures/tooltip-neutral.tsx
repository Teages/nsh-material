/**
 * Keyboard fixture for the tooltip's NEUTRAL wrapper
 * (`tests/components/tooltip/tooltip.test.tsx`).
 *
 * WHY ITS OWN FIXTURE: `tooltip-keyboard.tsx` ends in rich rows whose
 * actionable pills take the keyboard focus while shown (androidx's
 * focus-within behaviour), so a traversal there never reaches a control placed
 * after them. Here the neutral wrappers are the ONLY rows, which is the whole
 * point of the contract: a wrapper is not a Tab stop (`focusable={false}`,
 * `accessible={false}`), so the first Tab lands on the first Button INSIDE it,
 * whose own press handler is the observable. The second row carries a Button
 * whose label equals the tooltip text for the description dedup case.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Tooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

const presses = signal(0)

function NeutralKeyboardScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#fffbfe' }}>
      <Tooltip label="Neutral keyboard tip" wrapper="neutral" testID="kb-neutral">
        <Button
          variant="outlined"
          size="sm"
          label="Neutral anchor"
          testID="kb-neutral-button"
          onPress={() => presses.update(n => n + 1)}
        />
      </Tooltip>
      <Tooltip label="Neutral keyboard tip" wrapper="neutral" testID="kb-neutral-same">
        <Button
          variant="outlined"
          size="sm"
          label="Neutral keyboard tip"
          testID="kb-neutral-same-button"
          onPress={() => presses.update(n => n + 1)}
        />
      </Tooltip>
      <Text testID="kb-neutral-presses">{`neutral presses:${presses()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <NeutralKeyboardScreen />
  </BaselineTheme>
))
