/**
 * Fixture for the rich tooltip's NEUTRAL wrapper
 * (`tests/components/rich-tooltip/rich-tooltip.spec.tsx`).
 *
 * The wrapper is out of the accessibility tree and the Tab order
 * (`accessible={false}`, `focusable={false}`), so the Button inside is the one
 * element and the one focus stop; the pointer hover still reveals the
 * transient rich tooltip. This is the plain tooltip's neutral contract applied
 * to the rich variant — the hub's rich tooltip is normally anchored to a
 * control, whose own role/name/focus must survive.
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, RichTooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

const presses = signal(0)

function RichNeutralScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#fffbfe' }}>
      <RichTooltip text="Neutral rich tip" wrapper="neutral" testID="kb-rich-neutral">
        <Button
          variant="outlined"
          size="sm"
          label="Neutral rich anchor"
          testID="kb-rich-neutral-button"
          onPress={() => presses.update(n => n + 1)}
        />
      </RichTooltip>
      <Text testID="kb-rich-neutral-presses">{`neutral presses:${presses()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <RichNeutralScreen />
  </BaselineTheme>
))
