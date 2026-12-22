/**
 * Three IconButtons, as the only pressables in the fixture: two with tooltips — one with an
 * explicit accessible label, one whose name must fall back to the tooltip — and one that
 * turned its tooltip off. This keeps the neutral-wrapper contract observable — each Tab
 * reaches a button (not a wrapper) — while the tooltip's reveal/pointer taxonomy stays the
 * Tooltip family's.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/
 *   accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 */

import { mount, signal, Text, View } from 'nsh'
import { IconButton } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function TooltipIconButtonApp() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3 p-4">
      {/* Explicit name wins over the tooltip text. */}
      <IconButton
        variant="standard"
        icon={testIcon('settings')}
        accessibilityLabel="Archive"
        tooltip="Archive item"
        testID="ib-tip"
        onPress={() => presses.update(n => n + 1)}
      />
      {/* No explicit label: the tooltip text is the accessible name. */}
      <IconButton
        variant="standard"
        icon={testIcon('delete')}
        tooltip="Delete item"
        testID="ib-tip-fallback"
        onPress={() => presses.update(n => n + 1)}
      />
      {/* `tooltip={false}`: no tooltip on any channel; the explicit label still names it. */}
      <IconButton
        variant="standard"
        icon={testIcon('lock')}
        accessibilityLabel="Lock"
        tooltip={false}
        testID="ib-silent"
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
