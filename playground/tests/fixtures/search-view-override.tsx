/**
 * Theme-override fixture for
 * tests/components/search-view/search-view.test.tsx (the
 * navigation-rail-override / top-app-bar-override precedent): the SAME
 * full-screen divided search view under the spec defaults and under an app
 * theme that registers `searchView` (SEARCH_VIEW_TOKEN_NAME) and overrides the
 * header container height (`fullScreen.header.container.height`, 72 → 120).
 *
 * The point is the consumer: the divided header View takes `headerHeight()`
 * from that row, so the results Scroll's viewport shrinks by exactly the
 * difference (the onLayout of a 100%-height child inside `results` reports the
 * viewport). Both surfaces use the same fixed 600pt surface height, so the
 * default viewport is 527 (600 − 72 − 1 divider) and the overridden one 479
 * (600 − 120 − 1). A dead row, or a registration key other than
 * `comp.searchView`, keeps 527.
 *
 * EVIDENCE BOUNDARY: the view's header input is a native Input (no headless
 * span) and its results are app-owned, so the header's color/type rows have no
 * rendered TEXT span to read. This fixture proves GEOMETRY only; the resolver
 * probes stay out of it (the family test already pins the tree).
 */

import type { SearchViewTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, SEARCH_VIEW_TOKENS, SearchView } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ searchView: SearchViewTokenContract }>({
  comp: { searchView: SEARCH_VIEW_TOKENS },
})

/** Distinctive value so no assertion can coincide with the spec default. */
const OVERRIDDEN_HEADER_HEIGHT = 120
/** The fixed surface height both views render at (600 − header − divider). */
const SURFACE_HEIGHT = 600

/** One open full-screen divided view with its results-viewport caption. */
function ViewportHost(props: { id: string }) {
  const frame = signal('0x0')
  return (
    <View>
      <SearchView
        testID={props.id}
        open={true}
        query=""
        placeholder="Search"
        variant="divided"
        style={{ height: SURFACE_HEIGHT }}
        results={(
          <View
            style={{ height: '100%' }}
            onLayout={e =>
              frame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
          >
            <Text>{`${props.id}-results`}</Text>
          </View>
        )}
      />
      <Text testID={`${props.id}-frame`}>{`${props.id} ${frame()}`}</Text>
    </View>
  )
}

function Demo() {
  return (
    <View style={{ flex: 1 }}>
      <ViewportHost id="sv-default" />
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          searchView: {
            fullScreen: {
              header: {
                container: { height: OVERRIDDEN_HEADER_HEIGHT },
              },
            },
          },
        }}
      >
        <ViewportHost id="sv-override" />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
