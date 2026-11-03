/**
 * Theme-override fixture for tests/components/navigation-bar/navigation-bar.test.tsx
 * (the component-tokens-card precedent): the bar under an app theme that
 * registers `navBar` and overrides ONE column of its label TYPOGRAPHY row
 * (`item.vertical.labelText.size`) plus one interaction row's opacity
 * (`item.active.hovered.stateLayer.opacity`).
 *
 * The point is the aggregate: `item.vertical.labelText.type` is DERIVED from
 * the five column rows, so a column override must reach the exact TextStyle the
 * real label Text receives (the span assertions read the real component). A
 * dead aggregate (a literal copied from sys) would keep 12 here.
 */

import type { NavigationBarTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, NAVIGATION_BAR_TOKENS, NavigationBar, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ navBar: NavigationBarTokenContract }>({
  comp: { navBar: NAVIGATION_BAR_TOKENS },
})

/** A distinctive size so the assertion cannot coincide with the 12pt default. */
const OVERRIDDEN_SIZE = 15

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<NavigationBarTokenContract>('navBar', NAVIGATION_BAR_TOKENS)
  return (
    <View>
      {/* The derived aggregate + the overridden interaction row. */}
      <Text testID="override-label-size">{`${tokens.item.vertical.labelText.type().fontSize}`}</Text>
      {/* The state-layer opacity has no span channel of its own: print the
          composed layer color at that alpha, which is exactly the row's
          channel composition. */}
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
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        navBar: {
          item: {
            vertical: {
              labelText: { size: OVERRIDDEN_SIZE },
            },
            active: {
              hovered: {
                stateLayer: { opacity: 0.2 },
              },
            },
          },
        },
      }}
    >
      <View>
        <Probes />
        <NavigationBar
          testID="nbo"
          items={[
            { id: 'home', label: 'Home', icon: 'home' },
          ]}
          value="home"
        />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
