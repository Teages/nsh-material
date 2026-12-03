/**
 * Test fixture for tests/components/split-button/split-button-web-hit.test.tsx, the thing the
 * playground cannot hold: a real hit surface, because a step on a playground names one segment and
 * never asks what a press outside its box reaches (and no playground opens with `--target` at all:
 * the kit's launch handlers are headless-only).
 *
 * A full-screen pressable area carries two split buttons, `sm` (40dp, 4pt of slop a side) above
 * `xs` (32dp, 8pt). They are stacked so the `sm` menu's panel lands over the `xs` button and the
 * `xs` menu's over empty area, and the probes run `xs` first.
 */

import { mount, signal, Text, View } from 'nsh'
import { SplitButton } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ITEMS = [
  { id: 'draft', label: 'Save as draft' },
  { id: 'offline', label: 'Save offline' },
]

function HitProbe() {
  const smAction = signal(0)
  const smOpen = signal(0)
  const xsAction = signal(0)
  const xsOpen = signal(0)
  const area = signal(0)

  return (
    <BaselineTheme>
      <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <View
          testID="area"
          onPress={() => area.update(n => n + 1)}
          style={{ flex: 1 }}
        />
        <View style={{
          position: 'absolute',
          left: 40,
          top: 80,
          rowGap: 40,
        }}
        >
          <SplitButton
            label="Save"
            size="sm"
            items={ITEMS}
            testID="sm"
            onAction={() => smAction.update(n => n + 1)}
            onChange={() => smOpen.update(n => n + 1)}
          />
          <SplitButton
            label="Go"
            size="xs"
            items={ITEMS}
            testID="xs"
            onAction={() => xsAction.update(n => n + 1)}
            onChange={() => xsOpen.update(n => n + 1)}
          />
        </View>
        <View style={{ position: 'absolute', left: 16, bottom: 16 }}>
          <Text testID="counts" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
            {`smAction=${smAction()} smOpen=${smOpen()} xsAction=${xsAction()} xsOpen=${xsOpen()} area=${area()}`}
          </Text>
        </View>
      </View>
    </BaselineTheme>
  )
}

mount(() => <HitProbe />)
