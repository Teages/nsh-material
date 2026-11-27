/**
 * Test fixture for tests/components/search-bar/search-bar.test.tsx — the rows
 * that hold what a playground cannot: the caller's `trailingIconLabel`, the
 * avatar slot and the `inputRef` node with a controller outside the bar. The
 * bar's prop combinations are driven through
 * `playgrounds/search/` (`tests/components/search-bar/search-bar-playground.test.tsx`).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 *
 * Plain rows in flow — no upward overlays, so the scroll-clip rule needs
 * no spacer.
 */

import type { InputRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Icon, SearchBar } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** A caption line (exact-match friendly: no trailing spaces). */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.text}
    </Text>
  )
}

/**
 * The caller's own trailing icon label: search/accessibility.md wants the
 * caller's icon-button name, which the bar cannot derive from an icon.
 */
function LabeledRow() {
  return (
    <SearchBar
      testID="bar-labeled"
      value=""
      placeholder="Search labeled messages"
      trailingIcon="bell"
      trailingIconLabel="Notifications"
    />
  )
}

/**
 * The avatar slot: a 30dp round stage with the person icon (the element
 * owns its look; the component stages it in the 48dp target).
 */
function AvatarRow() {
  const q = signal('')
  return (
    <SearchBar
      testID="bar-avatar"
      value={q()}
      placeholder="Search contacts"
      trailingIcon={null}
      avatar={(
        <View
          style={{
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#e8def8',
          }}
        >
          <Icon name="person" size={18} color="#4a4458" />
        </View>
      )}
      onChange={({ value }) => q.set(value)}
    />
  )
}

/**
 * The input node (`inputRef`): a controller button focuses the field through
 * it; the bar's own onFocusChange reports the result (the observable channel —
 * the harness reads focus through the app, not the ref).
 */
function RefRow() {
  const q = signal('')
  const focused = signal(false)
  let node: InputRef | undefined
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar-ref"
        value={q()}
        placeholder="Search by ref"
        inputRef={(ref) => {
          node = ref
        }}
        onFocusChange={f => focused.set(f)}
        onChange={({ value }) => q.set(value)}
      />
      <View
        role="button"
        testID="tab-focus-input"
        onPress={() => node?.focus()}
        style={{ padding: 8, backgroundColor: '#eeeeee' }}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus the field</Text>
      </View>
      <Caption
        id="caption-ref-focused"
        text={`ref-focused:${focused()
          ? 'yes'
          : 'no'}`}
      />
    </View>
  )
}

function SearchBarDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 18, padding: 16 }}>
        <LabeledRow />
        <AvatarRow />
        <RefRow />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SearchBarDemoApp />
  </BaselineTheme>
))
