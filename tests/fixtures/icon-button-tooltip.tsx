/**
 * Two IconButtons with tooltips, as the only pressables in the fixture: one
 * with an explicit accessible label, one whose name must fall back to the
 * tooltip. This keeps the neutral-wrapper contract observable — each Tab
 * reaches a button (not a wrapper) — while the tooltip's reveal/pointer
 * taxonomy stays the Tooltip family's.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 */

import { mount, signal, Text, View } from 'nsh'
import { IconButton } from '../../src/index'
import { BaselineTheme } from './test-theme'

function TooltipIconButtonApp() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3 p-4">
      {/* Explicit name wins over the tooltip text. */}
      <IconButton
        variant="standard"
        icon="settings"
        accessibilityLabel="Archive"
        tooltip="Archive item"
        testID="ib-tip"
        onPress={() => presses.update(n => n + 1)}
      />
      {/* No explicit label: the tooltip text is the accessible name. */}
      <IconButton
        variant="standard"
        icon="delete"
        tooltip="Delete item"
        testID="ib-tip-fallback"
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
