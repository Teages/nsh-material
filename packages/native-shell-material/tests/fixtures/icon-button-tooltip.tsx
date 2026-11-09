/**
 * One IconButton with a tooltip, as the only pressable in the fixture. This
 * keeps the neutral-wrapper contract observable: one Tab reaches the button
 * (not the wrapper), and the tooltip's reveal/pointer taxonomy stays the
 * Tooltip family's.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   accessibility.md
 * - .agents/skills/material-3/references/androidx-material3/Tooltip.kt
 */

import { mount, signal, Text, View } from 'nsh'
import { IconButton } from '../../src/index'
import { BaselineTheme } from './test-theme'

function TooltipIconButtonApp() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3 p-4">
      <IconButton
        variant="standard"
        icon="settings"
        accessibilityLabel="Archive"
        tooltip="Archive item"
        testID="ib-tip"
        onPress={() => presses.update(n => n + 1)}
      />
      <Text testID="c-tip-presses">{presses()}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TooltipIconButtonApp />
  </BaselineTheme>
))
