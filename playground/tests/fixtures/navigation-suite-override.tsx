/**
 * Theme-override fixture for
 * tests/components/navigation-suite/navigation-suite.test.tsx.
 *
 * NavigationSuite owns NO component-token namespace: it is a house
 * composition that RENDERS the official NavigationBar / NavigationRail /
 * NavigationDrawer components, so their sets are the override surface. This
 * fixture proves that a `comp.navBar.*` override registered on the app
 * actually reaches the REAL bar the suite composes (the bar label spans),
 * i.e. the suite really consumes the registered set instead of a private
 * copy.
 */

import type { NavigationSuiteItem } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, NAVIGATION_BAR_TOKENS, NavigationSuite } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme({
  comp: { navBar: NAVIGATION_BAR_TOKENS },
})

const DESTINATIONS: NavigationSuiteItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
]

const OVERRIDDEN_ACTIVE = '#00aa00'
const OVERRIDDEN_INACTIVE = '#0000aa'

function Suite(props: { testID: string }) {
  return (
    <NavigationSuite
      items={DESTINATIONS}
      value="home"
      onChange={() => {}}
      layout="bar"
      testID={props.testID}
    >
      <Text>{`${props.testID} content`}</Text>
    </NavigationSuite>
  )
}

function Demo() {
  return (
    <View style={{ flexDirection: 'column', rowGap: 8, height: 800 }}>
      <Suite testID="nso-default" />
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          navBar: {
            item: {
              active: {
                labelText: { color: OVERRIDDEN_ACTIVE },
              },
              inactive: {
                labelText: { color: OVERRIDDEN_INACTIVE },
              },
            },
          },
        }}
      >
        <Suite testID="nso-override" />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
