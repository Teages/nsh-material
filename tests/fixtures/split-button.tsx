/**
 * Test fixture for tests/components/split-button/split-button.test.tsx — what the
 * split-button playground cannot hold: the caller-owned custom panel (a JSX
 * slot with its own initial-focus pass and its dismiss paths) and the custom
 * trailing-toggle name. The prop combinations (press routing, the menu cycle,
 * the disabled gate, the icon and icon-only branches, the platform branches)
 * are driven through the playground
 * (tests/components/split-button/split-button-playground.test.tsx).
 */

import type { ViewRef } from 'nsh'

import { effect, mount, Scroll, signal, Text, View } from 'nsh'
import { SplitButton } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

/** The attached menu's entries. */
const ITEMS = [
  {
    id: 'draft',
    label: 'Save as draft',
    icon: testIcon('edit'),
  },
  {
    id: 'offline',
    label: 'Save offline',
    icon: testIcon('download'),
  },
  {
    id: 'scheduled',
    label: 'Schedule save',
    icon: testIcon('event'),
  },
]

/**
 * The customized panel's card: the caller owns the panel's INITIAL FOCUS
 * (the Menu only focuses its own MenuItem rows), so the first control focuses
 * itself on mount; onFocus/onBlur captions make it observable headlessly.
 */
function PanelCard(props: { onClose: () => void }) {
  const focused = signal(false)
  let first: ViewRef | undefined
  effect(() => {
    first?.focus()
  })
  return (
    <View testID="sb-panel-custom" style={{ padding: 12, rowGap: 8 }}>
      <Text testID="sb-panel-title" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        Share with a card
      </Text>
      <View
        ref={node => (first = node)}
        role="button"
        testID="sb-panel-close"
        onFocus={() => focused.set(true)}
        onBlur={() => focused.set(false)}
        onPress={props.onClose}
        style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Close panel</Text>
      </View>
      <Text testID="sb-panel-focus" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`panel-focus:${focused()
          ? 'yes'
          : 'no'}`}
      </Text>
    </View>
  )
}

function SplitButtonDemoApp() {
  const presses = signal(0)
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* A default row: the fixed trailing-toggle name, and the outside
            press the custom panel dismisses on. */}
        <SplitButton
          label="Save"
          variant="filled"
          items={ITEMS}
          testID="sb-filled"
          onAction={() => presses.update(n => n + 1)}
        />

        {/* Icon-only: the label is omitted and the icon carries the action —
            the caller's `actionAccessibilityLabel` keeps it named (hub
            anatomy: the leading button is "icon, label text, or both"). */}
        <SplitButton
          icon={testIcon('edit')}
          actionAccessibilityLabel="Save document"
          menuAccessibilityLabel="More save options"
          items={ITEMS}
          testID="sb-icononly"
        />

        {/* Customized panel: the caller's card renders inside the same
            anchored Menu surface (split-button/guidelines.md: "can be
            customized to open other components like cards"); `items` is
            omitted, so the default rows are replaced. */}
        <SplitButton
          label="Share"
          testID="sb-panel"
          panel={close => <PanelCard onClose={close} />}
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SplitButtonDemoApp />
  </BaselineTheme>
))
