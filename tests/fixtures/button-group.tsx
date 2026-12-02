/**
 * Test fixture for tests/components/button-group/button-group.test.tsx — what
 * the button-groups playground cannot hold: the roving keyboard walk (app-owned
 * focus sinks bracket the group so leaving it by Tab is observable), the
 * frame-based width rule (a ref measures both silhouettes against a fixed
 * parent) and a stretched row whose share is below its segments' own minimum
 * (a fixed 120dp parent). The prop combinations (selection reporting,
 * multi-select toggling, gating, slots, sizes, orientation, overflow,
 * platforms) are driven through the playground
 * (tests/components/button-group/button-group-playground.test.tsx).
 */

import type { ViewRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { ButtonGroup } from '../../src/index'
import { BaselineTheme } from './test-theme'

function ButtonGroupDemoApp() {
  const roveSel = signal('one')
  const roveFocus = signal('')
  const connectedWidth = signal(0)
  const standardWidth = signal(0)
  let roveBeforeNode: ViewRef | undefined
  let measureConnected: ViewRef | undefined
  let measureStandard: ViewRef | undefined
  const measureGroups = async () => {
    const connected = await measureConnected?.measure()
    const standard = await measureStandard?.measure()
    connectedWidth.set(connected?.bounds.size.width ?? 0)
    standardWidth.set(standard?.bounds.size.width ?? 0)
  }

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Roving: ONE Tab stop (the first enabled segment), arrows along
            the horizontal axis, disabled skipped; the focus sinks bracket
            the group so leaving it by Tab is observable. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <View
            role="button"
            accessibilityLabel="Focus before the roving group"
            focusable
            ref={node => (roveBeforeNode = node)}
            onFocus={() => roveFocus.set('before')}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Before</Text>
          </View>
          <ButtonGroup
            options={[
              { id: 'one', label: 'One' },
              { id: 'two', label: 'Two' },
              { id: 'three', label: 'Three', disabled: true },
              { id: 'four', label: 'Four' },
            ]}
            value={[
              roveSel(),
            ]}
            stretch={false}
            testID="bg-rove"
            onChange={next => roveSel.set(next[0] ?? '')}
          />
          <View
            role="button"
            accessibilityLabel="After the roving group"
            focusable
            onFocus={() => roveFocus.set('after')}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>After</Text>
          </View>
        </View>
        <View
          role="button"
          testID="bg-rove-focus-before"
          onPress={() => roveBeforeNode?.focus()}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus the roving start</Text>
        </View>
        <Text testID="c-rove" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Rove: ${roveSel()} · focus ${roveFocus()}`}
        </Text>

        {/* The width rule: the connected group spans a fixed 420dp parent,
            the standard group hugs its buttons (measured by the trigger). */}
        <View style={{ width: 420, alignSelf: 'flex-start', rowGap: 8 }}>
          <ButtonGroup
            ref={node => (measureConnected = node)}
            options={[
              { id: 'mA', label: 'Alpha' },
              { id: 'mB', label: 'Beta' },
            ]}
            value={[]}
            testID="bg-measure-connected"
          />
          <ButtonGroup
            ref={node => (measureStandard = node)}
            variant="standard"
            options={[
              { id: 'mA', label: 'Alpha' },
              { id: 'mB', label: 'Beta' },
            ]}
            value={[]}
            testID="bg-measure-standard"
          />
        </View>
        <View
          role="button"
          testID="bg-measure"
          onPress={() => {
            void measureGroups()
          }}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Measure</Text>
        </View>
        <Text testID="c-measure" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Widths: connected ${connectedWidth()} · standard ${standardWidth()}`}
        </Text>

        {/* A share below the segments' own minimum: the group overflows this
            fixed parent, and its segments still tile instead of painting over
            each other. */}
        <View style={{ width: 120, alignSelf: 'flex-start' }}>
          <ButtonGroup
            size="xs"
            options={[
              { id: 'nA', label: 'All' },
              { id: 'nB', label: 'Starred' },
              { id: 'nC', label: 'Shared' },
            ]}
            value={[]}
            testID="bg-narrow"
          />
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ButtonGroupDemoApp />
  </BaselineTheme>
))
