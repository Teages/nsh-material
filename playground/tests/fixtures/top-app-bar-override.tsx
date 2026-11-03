/**
 * Theme-override fixture for tests/components/top-app-bar/top-app-bar.test.tsx
 * (the navigation-bar-override / component-tokens-card precedent): the bars
 * under an app theme that registers `appBar` and overrides ONE column of the
 * medium-flexible title TYPOGRAPHY row (`mediumFlexible.title.size`) plus the
 * small set's `container.height` geometry row.
 *
 * The point is the aggregate: `mediumFlexible.title.type` is DERIVED from the
 * five column rows, so a column override must reach the exact TextStyle the
 * real title Text receives (the span assertion reads the real component). A
 * dead aggregate (a literal copied from sys) would keep 28 here. The geometry
 * override is proved by a real onLayout frame (the small bar renders at the
 * overridden height, not the 64 default).
 */

import type { TopAppBarTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, TOP_APP_BAR_TOKEN_NAME, TOP_APP_BAR_TOKENS, TopAppBar, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ appBar: TopAppBarTokenContract }>({
  comp: { appBar: TOP_APP_BAR_TOKENS },
})

/**
 * Distinctive values so an assertion cannot coincide with the defaults
 * (headline-medium 28pt, small container 64dp).
 */
const OVERRIDDEN_TITLE_SIZE = 31
const OVERRIDDEN_SMALL_HEIGHT = 72

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<TopAppBarTokenContract>(
    TOP_APP_BAR_TOKEN_NAME,
    TOP_APP_BAR_TOKENS,
  )
  return (
    <View>
      {/* The derived aggregate over the overridden column. */}
      <Text testID="override-title-size">{`${tokens.mediumFlexible.title.type().fontSize}`}</Text>
      {/* The overridden geometry row. */}
      <Text testID="override-small-height">{`${tokens.small.container.height()}`}</Text>
    </View>
  )
}

function Demo() {
  const smallFrame = signal('')
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        appBar: {
          mediumFlexible: {
            title: { size: OVERRIDDEN_TITLE_SIZE },
          },
          small: {
            container: { height: OVERRIDDEN_SMALL_HEIGHT },
          },
        },
      }}
    >
      <View>
        <Probes />
        <TopAppBar
          size="medium"
          title="Override"
          subtitle="Sub"
          testID="tbo-medium"
        />
        <View onLayout={e => smallFrame.set(`${Math.round(e.size.height)}`)}>
          <TopAppBar title="Chrome" leading="menu" testID="tbo-small" />
        </View>
        <Text testID="c-small-frame">{`small frame: ${smallFrame()}`}</Text>
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
