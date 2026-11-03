/**
 * Theme-override fixture for tests/components/navigation-drawer/navigation-drawer.test.tsx
 * (the navigation-bar-override precedent): the drawer under an app theme that
 * registers `navigationDrawer` and overrides ONE column of its label
 * TYPOGRAPHY row (`labelText.size`), one GEOMETRY row
 * (`activeIndicator.width`) and one interaction-state row
 * (`hover.stateLayer.opacity`).
 *
 * The points are the aggregates: `labelText.type` is DERIVED from the five
 * column rows, so a column override must reach the exact TextStyle the real
 * label Text receives (the span assertions read the real component — a dead
 * aggregate copied from sys would keep 14); the 12dp item inset is DERIVED
 * from `container.width` − `activeIndicator.width`, so a width override must
 * move it; and the state-layer opacity is read at its own set-root row when
 * the hover layer is composed.
 */

import type { NavigationDrawerTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, NAVIGATION_DRAWER_TOKENS, NavigationDrawer, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ navigationDrawer: NavigationDrawerTokenContract }>({
  comp: { navigationDrawer: NAVIGATION_DRAWER_TOKENS },
})

/** A distinctive size so the assertion cannot coincide with the 14pt default. */
const OVERRIDDEN_SIZE = 17
/** A distinctive pill width so the derived 12dp inset becomes 20. */
const OVERRIDDEN_PILL_WIDTH = 320

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    'navigationDrawer',
    NAVIGATION_DRAWER_TOKENS,
  )
  return (
    <View>
      {/* The derived aggregate: the overridden column reaches `type`. */}
      <Text testID="override-label-size">{`${tokens.labelText.type().fontSize}`}</Text>
      {/* The derived geometry: (container.width − activeIndicator.width)/2 —
          the same expression the renderer insets the item column with. */}
      <Text testID="override-inset">
        {`${(tokens.container.width() - tokens.activeIndicator.width()) / 2}`}
      </Text>
      {/* The state-layer opacity has no span channel of its own: print the
          composed layer color at that alpha — exactly the hover row's channel
          composition. */}
      <Text testID="override-hover">
        {withAlpha(
          tokens.inactive.hover.stateLayer.color(),
          tokens.hover.stateLayer.opacity(),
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
        navigationDrawer: {
          labelText: { size: OVERRIDDEN_SIZE },
          activeIndicator: { width: OVERRIDDEN_PILL_WIDTH },
          hover: {
            stateLayer: { opacity: 0.2 },
          },
        },
      }}
    >
      <View style={{ flexDirection: 'row', height: 420 }}>
        <Probes />
        <NavigationDrawer
          variant="standard"
          items={[
            { id: 'inbox', label: 'Inbox', icon: 'mail' },
            { id: 'settings', label: 'Settings', icon: 'settings' },
          ]}
          value="inbox"
          testID="ndo"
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
