/**
 * Test fixture for tests/components/docked-toolbar/docked-toolbar.spec.tsx —
 * the toolbar's accessibility tree: its role, the actions' accessible names
 * (`accessibilityLabel` > `label` > humanized icon), a disabled action, and
 * the overflow menu's hidden-action names and roles.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders semantics and behaviour
 * only. Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { mount, signal, Text, View } from 'nsh'
import { DockedToolbar } from '../../src/index'
import { BaselineTheme } from './test-theme'

function DockedToolbarA11yApp() {
  const selected = signal('edit')

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 8,
      rowGap: 8,
    }}
    >
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`Selected: ${selected()}`}
      </Text>

      {/* Every action is icon-only. The first has only an accessibilityLabel,
          the second has a visible label PLUS an override, and the third is
          disabled: the three name/state channels the toolbar owns. */}
      <View style={{ width: 390 }}>
        <DockedToolbar
          items={[
            { id: 'edit', accessibilityLabel: 'Edit note', icon: 'edit' },
            {
              id: 'copy',
              label: 'Copy',
              accessibilityLabel: 'Copy selection',
              icon: 'image',
            },
            { id: 'archive', accessibilityLabel: 'Archive note', icon: 'delete' },
          ]}
          value={selected()}
          onChange={id => selected.set(id)}
          disabledIds={['archive']}
          testID="dt-main"
        />
      </View>

      {/* 250dp: two actions fit, so the last two are reachable only through
          the overflow menu; that menu must keep their accessible names. */}
      <View style={{ width: 250 }}>
        <DockedToolbar
          items={[
            { id: 'alpha', label: 'Alpha', icon: 'edit' },
            { id: 'beta', label: 'Beta', icon: 'image' },
            {
              id: 'delete',
              label: 'Delete',
              accessibilityLabel: 'Delete selection',
              icon: 'share',
            },
            { id: 'star', accessibilityLabel: 'Star item', icon: 'star' },
          ]}
          testID="dt-overflow"
        />
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DockedToolbarA11yApp />
  </BaselineTheme>
))
