/**
 * Test fixture for tests/components/docked-toolbar/docked-toolbar.test.tsx —
 * the toolbar's accessibility tree: its role, the actions' accessible names
 * (`accessibilityLabel` > `label` > `'action'`), a disabled action, and
 * the overflow menu's hidden-action names and roles.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders semantics and behaviour
 * only. Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import { mount, signal, Text, View } from 'nsh'
import { DockedToolbar, TextField } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function DockedToolbarA11yApp() {
  const selected = signal('edit')
  // The R21 run's live state: the slot field's text, the custom slot's press
  // counter, the run's momentary presses and the measured item widths.
  const filter = signal('')
  const customPresses = signal(0)
  const runPresses = signal(0)
  const lastRunPress = signal('')
  const frameSizes = signal<Record<string, number>>({})
  // The density bar: its content width and each action's x origin.
  const densityBarWidth = signal(0)
  const densityFrames = signal<Record<string, number>>({})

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
          density="comfortable"
          items={[
            {
              id: 'edit',
              accessibilityLabel: 'Edit note',
              icon: testIcon('edit'),
            },
            {
              id: 'copy',
              label: 'Copy',
              accessibilityLabel: 'Copy selection',
              icon: testIcon('image'),
            },
            {
              id: 'archive',
              accessibilityLabel: 'Archive note',
              icon: testIcon('delete'),
            },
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
          density="comfortable"
          items={[
            {
              id: 'alpha',
              label: 'Alpha',
              icon: testIcon('edit'),
            },
            {
              id: 'beta',
              label: 'Beta',
              icon: testIcon('image'),
            },
            {
              id: 'delete',
              label: 'Delete',
              accessibilityLabel: 'Delete selection',
              icon: testIcon('share'),
            },
            {
              id: 'star',
              accessibilityLabel: 'Star item',
              icon: testIcon('star'),
            },
          ]}
          testID="dt-overflow"
        />
      </View>

      {/* The R21 run: a custom slot (a text field row and a caller button),
          a divider between groups, a per-action emphasis/width and a disabled
          emphasized action. `density="comfortable"` pins the comfortable
          contract here; the density bar below derives from the window. */}
      <View style={{ width: 390 }}>
        <DockedToolbar
          density="comfortable"
          items={[
            {
              id: 'emph',
              label: 'Pin',
              icon: testIcon('star'),
              emphasis: 'filled',
            },
            { id: 'gap', divider: true },
            {
              id: 'field',
              slot: (
                <TextField
                  label="Filter"
                  accessibilityLabel="Filter actions"
                  value={filter()}
                  onChange={({ value }) => filter.set(value)}
                  testID="dt-run-field"
                />
              ),
            },
            {
              id: 'custom',
              slot: (
                <View
                  role="button"
                  accessibilityLabel="Custom action"
                  testID="dt-run-custom"
                  onPress={() => customPresses.update(n => n + 1)}
                  style={{ paddingHorizontal: 12, paddingVertical: 8 }}
                >
                  <Text>Custom</Text>
                </View>
              ),
            },
            {
              id: 'wide',
              accessibilityLabel: 'Wide action',
              icon: testIcon('image'),
              width: 'wide',
            },
            {
              id: 'off',
              accessibilityLabel: 'Off action',
              icon: testIcon('delete'),
              emphasis: 'tonal',
            },
          ]}
          disabledIds={['off']}
          onItemPress={(id) => {
            lastRunPress.set(id)
            runPresses.update(n => n + 1)
          }}
          onItemLayout={(id, bounds) => frameSizes.update(m => ({ ...m, [id]: bounds.size.width }))}
          testID="dt-run"
        />
      </View>
      <Text testID="dt-run-caption">{`Run: ${filter()} · custom ${customPresses()} · presses ${runPresses()} (${lastRunPress() || '—'})`}</Text>
      <Text testID="dt-run-frames">{`Frames: wide ${frameSizes().wide ?? 0} · emph ${frameSizes().emph ?? 0} · off ${frameSizes().off ?? 0}`}</Text>

      {/* The DENSITY bar: full-width, no explicit density, so `auto` derives
          from the window (compact < 600dp spreads evenly; medium+ keeps the
          comfortable max-spacing gap). The frames caption is the evidence. */}
      <View style={{ width: '100%', backgroundColor: '#eeeeee' }}>
        <DockedToolbar
          items={[
            {
              id: 'one',
              accessibilityLabel: 'One',
              icon: testIcon('edit'),
            },
            {
              id: 'two',
              accessibilityLabel: 'Two',
              icon: testIcon('image'),
            },
            {
              id: 'three',
              accessibilityLabel: 'Three',
              icon: testIcon('share'),
            },
          ]}
          onLayout={({ bounds }) => densityBarWidth.set(bounds.size.width)}
          onItemLayout={(id, bounds) => densityFrames.update(m => ({ ...m, [id]: bounds.origin.x }))}
          testID="dt-density"
        />
      </View>
      <Text testID="dt-density-caption">
        {`Density bar ${densityBarWidth()} · x ${densityFrames().one ?? -1}/${densityFrames().two ?? -1}/${densityFrames().three ?? -1}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DockedToolbarA11yApp />
  </BaselineTheme>
))
