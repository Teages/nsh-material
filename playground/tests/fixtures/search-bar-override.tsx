/**
 * Theme-override fixture for
 * tests/components/search-bar/search-bar.test.tsx (the
 * button-group-override / navigation-rail-override precedent): the SAME search
 * bar under the spec defaults and under an app theme that registers
 * `searchBar` (SEARCH_BAR_TOKEN_NAME) and overrides its container height.
 *
 * The point is the consumer: `container.height` is the real bar View's
 * `height`, so the wrapper's onLayout frame prints 56 default / 72 overridden.
 * A wrong registration key (the legacy `"search-bar"` string the rebuild
 * fixed) or a dead consumer would keep 56 in the overriding scope.
 *
 * EVIDENCE BOUNDARY: the bar hosts a native text Input, and the headless
 * engine reports no span for an input's text (verified: `text:<query>` does
 * not resolve), so the bar's color/type rows have no rendered TEXT span to
 * read. The geometry frame above is the real consumer asserted here; the
 * resolver probes only document the token tree in the overriding scope.
 */

import type { SearchBarTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, SEARCH_BAR_TOKEN_NAME, SEARCH_BAR_TOKENS, SearchBar, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ searchBar: SearchBarTokenContract }>({
  comp: { searchBar: SEARCH_BAR_TOKENS },
})

/** Distinctive value so no assertion can coincide with the spec default. */
const OVERRIDDEN_HEIGHT = 72
const BAR_WIDTH = 320

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<SearchBarTokenContract>(
    SEARCH_BAR_TOKEN_NAME,
    SEARCH_BAR_TOKENS,
  )
  return (
    <View>
      <Text testID="override-height">{`${tokens.container.height()}`}</Text>
    </View>
  )
}

function Demo() {
  const defaultFrame = signal('0x0')
  const overrideFrame = signal('0x0')
  return (
    <View style={{ flexDirection: 'column', rowGap: 8, padding: 16 }}>
      <View
        style={{ alignSelf: 'flex-start', width: BAR_WIDTH }}
        onLayout={e =>
          defaultFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
      >
        <SearchBar testID="sbo-default" value="" placeholder="Default query" />
      </View>
      <Text testID="default-frame">{`default ${defaultFrame()}`}</Text>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          searchBar: {
            container: { height: OVERRIDDEN_HEIGHT },
          },
        }}
      >
        <View
          style={{ alignSelf: 'flex-start', width: BAR_WIDTH }}
          onLayout={e =>
            overrideFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <SearchBar testID="sbo-override" value="" placeholder="Override query" />
        </View>
        <Text testID="override-frame">{`override ${overrideFrame()}`}</Text>
        <Probes />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
