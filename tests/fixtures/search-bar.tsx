/**
 * Test fixture for tests/components/search-bar/search-bar.test.tsx and
 * search-bar-density.test.tsx — the rows that hold what a playground cannot: the caller's
 * `trailingIconLabel`, the avatar slot, the `inputRef` node with a controller outside the bar, the
 * two densities side by side, the field's `autoFocus` and key channels, and the clear's
 * `focusOnClear`. The bar's prop combinations are driven through `playgrounds/search/`
 * (`tests/components/search-bar/search-bar-playground.test.tsx`).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 *
 * Plain rows in flow — no upward overlays, so the scroll-clip rule needs
 * no spacer.
 */

import type { InputRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { SearchBar } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const PERSON_ICON = testIcon('person')

/** A caption line (exact-match friendly: no trailing spaces). */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.text}
    </Text>
  )
}

/**
 * The two densities, one under the other: the default bar (the control) and the compact pill.
 */
function DensityRow() {
  const compact = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 12 }}>
      <SearchBar testID="bar-standard" value="" placeholder="Search standard" />
      <SearchBar
        testID="bar-compact"
        density="compact"
        value={compact()}
        placeholder="Search compact"
        onChange={({ value }) => compact.set(value)}
      />
    </View>
  )
}

/**
 * `autoFocus` and the key channels: the field has the focus when the bar appears, and the keys
 * the input lets through are logged (`onKeyDown` as `down:<key>`, `onKeyPress` as `press:<key>`).
 */
function KeysRow() {
  const focused = signal(false)
  const keys = signal<string[]>([])
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar-auto"
        value=""
        placeholder="Search by keys"
        autoFocus
        onFocusChange={f => focused.set(f)}
        onKeyDown={e => keys.update(all => [...all, `down:${e.key}`])}
        onKeyPress={e => keys.update(all => [...all, `press:${e.key}`])}
      />
      <Caption
        id="caption-auto-focused"
        text={`auto-focused:${focused()
          ? 'yes'
          : 'no'}`}
      />
      <Caption
        id="caption-keys"
        text={keys().length
          ? keys().join('|')
          : 'no keys'}
      />
    </View>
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
      trailingIcon={testIcon('bell')}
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
          <PERSON_ICON size={18} color="#4a4458" />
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

/**
 * A disabled bar: a press on its pill takes nothing and focuses nothing.
 */
function DisabledRow() {
  const focused = signal(false)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar-disabled"
        value=""
        placeholder="Search disabled"
        disabled
        onFocusChange={f => focused.set(f)}
      />
      <Caption
        id="caption-disabled-focused"
        text={`disabled-focused:${focused()
          ? 'yes'
          : 'no'}`}
      />
    </View>
  )
}

/** The fixture page's padding: a flush bar's edge sits exactly this far in from the window's. */
const HOST_INSET = 16

/**
 * `focusOnClear`: the clear hands the focus back to the field by default, and leaves it where it
 * was when the caller turns that off. Each bar's focus report is its caption; the typed character
 * after the press is the other evidence.
 */
function ClearRow() {
  const again = signal('')
  const quiet = signal('')
  const againFocused = signal(false)
  const quietFocused = signal(false)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar-clear-again"
        value={again()}
        placeholder="Search, clear and type on"
        onChange={({ value }) => again.set(value)}
        onFocusChange={focused => againFocused.set(focused)}
      />
      <Caption
        id="caption-again-focused"
        text={`again-focused:${againFocused()
          ? 'yes'
          : 'no'}`}
      />
      <SearchBar
        testID="bar-clear-quiet"
        value={quiet()}
        placeholder="Search and clear without the keyboard"
        focusOnClear={false}
        onChange={({ value }) => quiet.set(value)}
        onFocusChange={focused => quietFocused.set(focused)}
      />
      <Caption
        id="caption-quiet-focused"
        text={`quiet-focused:${quietFocused()
          ? 'yes'
          : 'no'}`}
      />
    </View>
  )
}

function SearchBarDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 18, padding: HOST_INSET }}>
        <DensityRow />
        <KeysRow />
        <LabeledRow />
        <AvatarRow />
        <RefRow />
        <ClearRow />
        <DisabledRow />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SearchBarDemoApp />
  </BaselineTheme>
))
