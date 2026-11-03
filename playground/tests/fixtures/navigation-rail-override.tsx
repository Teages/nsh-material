/**
 * Theme-override fixture for
 * tests/components/navigation-rail/navigation-rail.test.tsx (the
 * component-tokens-card / navigation-bar-override precedent): the rail under
 * an app theme that registers `navRail` and overrides ONE column of its label
 * TYPOGRAPHY row (`item.vertical.labelText.size`), one geometry row
 * (`collapsed.narrow.container.width`) and one interaction row's opacity
 * (`item.active.hovered.stateLayer.opacity`).
 *
 * The point is the consumers: `item.vertical.labelText.type` is DERIVED from
 * the five column rows, so a column override must reach the exact TextStyle the
 * real label Text receives (the span assertion reads the real component); the
 * container width override must reach the rail's own layout (the onLayout frame
 * caption); and the state-layer row composes into the hover background the item
 * cell paints (printed through the same `withAlpha` composition the resolver
 * runs). A dead aggregate/literal would keep 12pt / 80dp / the 0.08 rate here.
 */

import type { NavigationRailTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, NAVIGATION_RAIL_TOKEN_NAME, NAVIGATION_RAIL_TOKENS, NavigationRail, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ navRail: NavigationRailTokenContract }>({
  comp: { navRail: NAVIGATION_RAIL_TOKENS },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const OVERRIDDEN_LABEL_SIZE = 17
const OVERRIDDEN_RAIL_WIDTH = 120
const OVERRIDDEN_HOVER_OPACITY = 0.2

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  return (
    <View>
      {/* The typography aggregate derived from the overridden size column. */}
      <Text testID="override-label-size">{`${tokens.item.vertical.labelText.type().fontSize}`}</Text>
      {/* The state-layer opacity has no span channel of its own: print the
          composed hover background at that alpha, which is exactly the row's
          channel composition (the same withAlpha the resolver runs). */}
      <Text testID="override-hover">
        {withAlpha(
          tokens.item.active.hovered.stateLayer.color(),
          tokens.item.active.hovered.stateLayer.opacity(),
        )}
      </Text>
    </View>
  )
}

function Demo() {
  const frame = signal('0x0')
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        navRail: {
          collapsed: {
            narrow: {
              container: { width: OVERRIDDEN_RAIL_WIDTH },
            },
          },
          item: {
            vertical: {
              labelText: { size: OVERRIDDEN_LABEL_SIZE },
            },
            active: {
              hovered: {
                stateLayer: { opacity: OVERRIDDEN_HOVER_OPACITY },
              },
            },
          },
        },
      }}
    >
      <View style={{ flexDirection: 'row', height: 320, columnGap: 16 }}>
        <NavigationRail
          testID="nro"
          items={[
            { id: 'home', label: 'Home', icon: 'home' },
            { id: 'search', label: 'Search', icon: 'search' },
          ]}
          value="home"
          onLayout={e =>
            frame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        />
        <View style={{ flexDirection: 'column', rowGap: 8 }}>
          <Probes />
          <Text testID="override-frame">{`rail ${frame()}`}</Text>
        </View>
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
