/**
 * Theme-override fixture for
 * tests/components/fab-menu/fab-menu.test.tsx (the split-button-override /
 * fab-override precedent): the SAME real FabMenu mounted twice — under the spec
 * defaults and inside an `app.Provider` that registers `fabMenu`
 * (FAB_MENU_TOKEN_NAME) and overrides the hub rows the renderer actually binds.
 *
 * The point is the CONSUMERS, not the tree:
 * - `closeButton.container.{height,width}` are the real OPEN anchor's frame, so
 *   each menu is wrapped in a View whose onLayout prints `WxH` (56×56 default /
 *   80×80 overridden) — a real renderer fact;
 * - `menuItem.labelText.size` is ONE column of the hub's typography row, so the
 *   DERIVED `type` aggregate must reach the real item label Text span (16 → 13);
 * - `primaryContainer.listItem.labelText.color` must paint the real item label
 *   span (the list-item set's own label-text row, not the icon row);
 * - `disabled.contentColor` must paint the real DISABLED item's label span;
 * - `close.primary.container.color` has no Text channel (the open anchor's fill
 *   draws on a View), so it is proved through the SAME resolver the component
 *   binds (`fabMenuAnchorColors`) — stated honestly, not as a pixel claim.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT spans and onLayout frames
 * only; View fills (the anchor container, the item containers) and the
 * Canvas-drawn icons stay unverified here — this is why the close-button COLOR
 * row above is a resolver read while the close-button GEOMETRY row is a real
 * frame. Every menu is mounted OPEN on a manual clock (the staggered entrance is
 * cosmetic, so the test runs the clock instead of settling in real time).
 */

import type { ExtendedFabTokenContract, FabMenuItem, FabMenuTokenContract, FabSpecTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, EXTENDED_FAB_TOKEN_NAME, EXTENDED_FAB_TOKENS, FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS, FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS, FabMenu, fabMenuAnchorColors, lightSys, materialRef, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ fabMenu: FabMenuTokenContract }>({
  comp: { fabMenu: FAB_MENU_TOKENS },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const OVERRIDDEN_SIZE = 80
const OVERRIDDEN_LABEL_SIZE = 13
const OVERRIDDEN_LABEL_COLOR = '#004400'
const OVERRIDDEN_DISABLED_CONTENT = '#0000ff'
const OVERRIDDEN_CLOSE_CONTAINER = '#005500'

const ITEMS: FabMenuItem[] = [
  { id: 'post', label: 'New post', icon: 'edit' },
  { id: 'story', label: 'New story', icon: 'camera' },
  { id: 'live', label: 'Go live', icon: 'play' },
]

/**
 * The probes read the tree in the OVERRIDING scope (a child of Provider), so
 * they bind exactly the paths the component binds; the anchor probe goes
 * through the component's own `fabMenuAnchorColors` resolver.
 */
function Probes() {
  const tokens = useCompTokens<FabMenuTokenContract>(FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS)
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )
  const anchor = fabMenuAnchorColors({ open: true, variant: 'primary' }, tokens, fabTokens, extendedFabTokens)
  return (
    <View>
      {/* The close-button container row the OPEN anchor's fill draws. */}
      <Text testID="ov-close-container">{anchor.container}</Text>
      {/* The geometry + typography rows the renderer sizes/fonts with. */}
      <Text testID="ov-close-size">{`${tokens.closeButton.container.width()}x${tokens.closeButton.container.height()}`}</Text>
      <Text testID="ov-label-size">{`${tokens.menuItem.labelText.type().fontSize}`}</Text>
      {/* The md.sys.state disabled derivation (a derive leaf). */}
      <Text testID="ov-disabled-container">{tokens.disabled.containerColor()}</Text>
    </View>
  )
}

function Demo() {
  const defaultOpen = signal(true)
  const overrideOpen = signal(true)
  const defaultFrame = signal('0x0')
  const overrideFrame = signal('0x0')
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{
        flexDirection: 'column',
        rowGap: 8,
        padding: 16,
        alignItems: 'flex-start',
      }}
      >
        {/* Headless clip clearance: the menu hangs ~184dp above its anchor and
            scroll content above the content origin is clipped (nsh-testing
            screen.rs shown()) — the playground/fixtures/fab-menu.tsx rule. */}
        <View style={{ height: 240 }} />
        <View
          testID="fmo-default-wrap"
          style={{ alignSelf: 'flex-start' }}
          onLayout={e =>
            defaultFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <FabMenu
            items={ITEMS}
            open={defaultOpen()}
            onChange={next => defaultOpen.set(next)}
            itemDisabled={id => id === 'live'}
            testID="fmo-default"
          />
        </View>
        <Text testID="default-frame">{`default ${defaultFrame()}`}</Text>
        <app.Provider
          reference={materialRef}
          system={colorScheme() === 'dark'
            ? darkSys
            : lightSys}
          components={{
            fabMenu: {
              // The OPEN anchor's frame (the close button).
              closeButton: {
                container: {
                  width: OVERRIDDEN_SIZE,
                  height: OVERRIDDEN_SIZE,
                },
              },
              // One typography COLUMN (the derived `type` must follow).
              menuItem: {
                labelText: { size: OVERRIDDEN_LABEL_SIZE },
              },
              primary: {
                closeButton: {
                  container: { color: OVERRIDDEN_CLOSE_CONTAINER },
                },
              },
              primaryContainer: {
                listItem: {
                  labelText: { color: OVERRIDDEN_LABEL_COLOR },
                },
              },
              disabled: { contentColor: OVERRIDDEN_DISABLED_CONTENT },
            },
          }}
        >
          <View
            testID="fmo-override-wrap"
            style={{ alignSelf: 'flex-start' }}
            onLayout={e =>
              overrideFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
          >
            <FabMenu
              items={ITEMS}
              open={overrideOpen()}
              onChange={next => overrideOpen.set(next)}
              itemDisabled={id => id === 'live'}
              testID="fmo-override"
            />
          </View>
          <Text testID="override-frame">{`override ${overrideFrame()}`}</Text>
          <Probes />
        </app.Provider>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
