/**
 * Theme-override fixture for tests/components/fab/fab.test.tsx (the
 * list-override / navigation-bar-override precedent): the FAB family under an
 * app theme that registers `fab` AND `extendedFab` and overrides
 *
 * - ONE column of the extended label TYPOGRAPHY row
 *   (`extendedFab.small.labelText.size`), so the DERIVED `type` aggregate
 *   reaches the real label Text span;
 * - the labeled form's label color row
 *   (`extendedFab.primaryContainer.labelText.color`) — the labeled primary FAB
 *   must paint its Text from the extended-fab color set, while the labeled
 *   surface FAB keeps the `comp.fab.surface` colors (no hub extended surface
 *   set);
 * - one size row (`fab.large.container.width`), read by the `fabMetrics`
 *   resolver the renderer sizes the View with;
 * - interaction state rows (`fab.primaryContainer.hovered.stateLayer.opacity`,
 *   `...pressed.stateLayer.color`, `...hovered.icon.color`), proving the
 *   per-state rows are live (not copied sys literals) — the state layer feeds
 *   the blend/ripple, the icon row feeds the state-driven content color;
 * - the container shadow-color row (`fab.primaryContainer.container.shadowColor`),
 *   consumed through `shadowWithColor(boxShadow, shadowColor)`;
 * - the baseline surface focus indicator's `thickness`/`offset` (sys `null`
 *   rows by default), proving `fabFocusIndicator` consumes a theme assignment.
 *
 * A dead aggregate (a literal copied from sys) would keep the 16pt title-medium
 * size here; a dead geometry row would keep 96; a dead opacity would keep 0.08.
 */

import type { ExtendedFabTokenContract, FabSpecTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, EXTENDED_FAB_TOKEN_NAME, EXTENDED_FAB_TOKENS, Fab, FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS, fabFocusIndicator, lightSys, materialRef, shadowWithColor, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  fab: FabSpecTokenContract
  extendedFab: ExtendedFabTokenContract
}>({
  comp: { fab: FAB_SPEC_TOKENS, extendedFab: EXTENDED_FAB_TOKENS },
})

/** Distinctive values so no assertion can coincide with a default. */
const OVERRIDDEN_LABEL_SIZE = 15
const OVERRIDDEN_LARGE_WIDTH = 112
const OVERRIDDEN_HOVER_OPACITY = 0.2
const OVERRIDDEN_PRESSED_COLOR = '#00ff00'
const OVERRIDDEN_HOVER_ICON = '#0000ff'
const OVERRIDDEN_SHADOW_COLOR = '#ff0000'
const OVERRIDDEN_EXT_LABEL = '#123456'
const OVERRIDDEN_RING_THICKNESS = 2
const OVERRIDDEN_RING_OFFSET = 3

/**
 * The probes read the trees in the OVERRIDING scope (a child of Provider) and
 * go through the component's OWN resolvers (`fabFocusIndicator`, the
 * `shadowWithColor` channel), not raw token reads alone.
 */
function Probes() {
  const fab = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extended = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )
  const ring = fabFocusIndicator(fab.surface.focus.indicator)
  const hovered = fab.primaryContainer.hovered
  const set = fab.primaryContainer
  return (
    <View>
      {/* The derived typography aggregate. */}
      <Text testID="ov-label-size">{`${extended.small.labelText.type().fontSize}`}</Text>
      {/* The size row the `fabMetrics` resolver reads for a large FAB. */}
      <Text testID="ov-large-width">{`${fab.large.container.width()}`}</Text>
      {/* The interaction opacity + the composed state layer (blend input). */}
      <Text testID="ov-hover-opacity">{`${hovered.stateLayer.opacity()}`}</Text>
      <Text testID="ov-hover-layer">
        {withAlpha(hovered.stateLayer.color(), hovered.stateLayer.opacity())}
      </Text>
      {/* The per-state icon row + the pressed layer color the ripple/ink takes. */}
      <Text testID="ov-hover-icon">{hovered.icon.color()}</Text>
      <Text testID="ov-pressed-color">{set.pressed.stateLayer.color()}</Text>
      {/* The extended label color + the container shadow-color channel. */}
      <Text testID="ov-ext-label">{extended.primaryContainer.labelText.color()}</Text>
      <Text testID="ov-shadow-color">{set.container.shadowColor()}</Text>
      <Text testID="ov-rest-shadow">
        {`${shadowWithColor(set.container.elevation().boxShadow, set.container.shadowColor())}`}
      </Text>
      {/* The focus indicator rows (sys null by default). */}
      <Text testID="ov-focus-ring">{`${ring.outlineWidth} / ${ring.outlineOffset}`}</Text>
    </View>
  )
}

function Demo() {
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        fab: {
          large: {
            container: { width: OVERRIDDEN_LARGE_WIDTH },
          },
          primaryContainer: {
            container: { shadowColor: OVERRIDDEN_SHADOW_COLOR },
            hovered: {
              stateLayer: { opacity: OVERRIDDEN_HOVER_OPACITY },
              icon: { color: OVERRIDDEN_HOVER_ICON },
            },
            pressed: {
              stateLayer: { color: OVERRIDDEN_PRESSED_COLOR },
            },
          },
          surface: {
            focus: {
              indicator: {
                thickness: OVERRIDDEN_RING_THICKNESS,
                outline: { offset: OVERRIDDEN_RING_OFFSET },
              },
            },
          },
        },
        extendedFab: {
          small: {
            labelText: { size: OVERRIDDEN_LABEL_SIZE },
          },
          primaryContainer: {
            labelText: { color: OVERRIDDEN_EXT_LABEL },
          },
        },
      }}
    >
      <View>
        <Probes />
        <Fab size="extended" label="Override label" icon="add" testID="ov-fab" />
        <Fab variant="surface" size="extended" label="Surface label" testID="ov-surface" />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
