/**
 * Test fixture for tests/components/search-bar/search-bar.spec.tsx — mirrors
 * tests/fixtures/progress.tsx: a screen exercising the rebuilt search bar across the
 * contained (default) and divided styles, the leading/trailing/avatar slots, the
 * default clear affordance, submit and the focus report, plus the exported
 * search-bar token nodes (the hover fill is the real blend).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels stay with `tools/catalog-visual.mts`.
 *
 * Plain rows in flow — no upward overlays, so the scroll-clip rule needs
 * no spacer.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Icon, SearchBar } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The probe Text's
 * `color` is an animatable slot, so an AnimatedNode override flows through
 * the probe exactly as through the real bar.
 */
/** A caption line (exact-match friendly: no trailing spaces). */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={props.id} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.text}
    </Text>
  )
}

/**
 * The main row: the default contained bar wired to signals — typing
 * updates the query caption, the trailing clear increments its counter,
 * the return key reports submit, focus flips the focus caption.
 */
function MainRow() {
  const q = signal('')
  const clears = signal(0)
  const submitted = signal('')
  const focused = signal(false)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar"
        value={q()}
        placeholder="Search messages"
        onChange={({ value: next }) => {
          if (next === '')
            clears.set(clears() + 1)
          q.set(next)
        }}
        onSubmit={text => submitted.set(text)}
        onFocusChange={f => focused.set(f)}
      />
      <Caption id="caption-query" text={`query:${q()}`} />
      <Caption id="caption-clears" text={`clears:${clears()}`} />
      <Caption id="caption-submitted" text={`submitted:${submitted()}`} />
      <Caption
        id="caption-focused"
        text={`focused:${focused()
          ? 'yes'
          : 'no'}`}
      />
    </View>
  )
}

/**
 * The explicit trailing icon: replaces the auto-clear (no clear button
 * ever mounts) and reports presses to its counter.
 */
function TrailingRow() {
  const q = signal('')
  const actions = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar-trailing"
        value={q()}
        placeholder="Voice search"
        trailingIcon="more-vert"
        onTrailingIconPress={() => actions.set(actions() + 1)}
        onChange={({ value }) => q.set(value)}
      />
      <Caption id="caption-trailing-query" text={`trailing-query:${q()}`} />
      <Caption id="caption-actions" text={`actions:${actions()}`} />
    </View>
  )
}

/**
 * The avatar slot: a 30dp round stage with the person icon (the element
 * owns its look; the component stages it in the 48dp target).
 */
function AvatarRow() {
  const q = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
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
      <Caption id="caption-avatar-query" text={`avatar-query:${q()}`} />
    </View>
  )
}

/** The divided (baseline) style: 16dp spacing, no margins, no morph. */
function DividedRow() {
  const q = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 6 }}>
      <SearchBar
        testID="bar-divided"
        variant="divided"
        value={q()}
        placeholder="Divided baseline"
        onChange={({ value }) => q.set(value)}
      />
      <Caption id="caption-divided-query" text={`divided-query:${q()}`} />
    </View>
  )
}

function SearchBarDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 18, padding: 16 }}>
        <MainRow />
        <TrailingRow />
        <AvatarRow />
        <DividedRow />

        {/* Resolver probes — md.comp.search-bar's color rows (the hover
            state layer pre-composited into the fill; the focus-indicator
            color is the transcribed token, not applied — see the data). */}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SearchBarDemoApp />
  </BaselineTheme>
))
