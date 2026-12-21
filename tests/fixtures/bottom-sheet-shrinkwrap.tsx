/**
 * Test fixture for tests/components/bottom-sheet/bottom-sheet-layout.test.tsx — the standard dock
 * inside a shrink-wrapped column (the knob-view context): its anchored heights must stay the
 * requested points, not a percentage of the dock's own box. Lives in tests/fixtures/.
 */

import { mount, Text, View } from 'nsh'
import { BottomSheet } from '../../src/index'
import { BaselineTheme } from './test-theme'

function SheetText(props: { id: string, children: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 16, lineHeight: 24, color: '#000000' }}>
      {props.children}
    </Text>
  )
}

function BottomSheetShrinkwrapApp() {
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* A shrink-wrapped parent: the percentage cap used to resolve against
          the dock's own declared height here. */}
      <View style={{ flexDirection: 'column' }}>
        <BottomSheet
          variant="standard"
          open={false}
          peekHeight={104}
          accessibilityLabel="Shrink-wrapped dock handle"
          testID="sd-shrinkwrap"
        >
          <SheetText id="sd-shrinkwrap-share">Share</SheetText>
          <SheetText id="sd-shrinkwrap-edit">Edit</SheetText>
          <SheetText id="sd-shrinkwrap-delete">Delete</SheetText>
        </BottomSheet>
      </View>
      <View style={{ flexDirection: 'column' }}>
        <BottomSheet
          variant="standard"
          open={false}
          peekHeight={56}
          accessibilityLabel="Shrink-wrapped short dock handle"
          testID="sd-shrinkwrap-short"
        >
          <SheetText id="sd-shrinkwrap-short-share">Share</SheetText>
        </BottomSheet>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <BottomSheetShrinkwrapApp />
  </BaselineTheme>
))
