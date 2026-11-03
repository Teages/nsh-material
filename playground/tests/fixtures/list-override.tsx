/**
 * Theme-override fixture for tests/components/list/list.test.tsx (the
 * navigation-bar-override precedent): the List family under an app theme that
 * registers `list` and overrides
 *
 * - ONE column of the label TYPOGRAPHY row (`listItem.labelText.size`), so the
 *   DERIVED `type` aggregate must reach the real Text span;
 * - one geometry row (`listItem.oneLine.container.height`), read by the
 *   component's own `listItemHeight` consumer;
 * - one state-layer row (`listItem.hover.stateLayer.opacity`), proving the
 *   per-state opacities are live (not a copied literal);
 * - one selected interaction CONTENT row
 *   (`listItem.selected.hover.leadingIcon.color`), read by the resolver the
 *   component paints the real Icon with.
 *
 * A dead aggregate (a literal copied from sys) would keep the 16pt body-large
 * size here; a dead geometry row would keep 56; a dead opacity would keep 0.08.
 */

import type { ListTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, LIST_TOKENS, ListItem, listItemColors, listItemHeight, materialRef, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ list: ListTokenContract }>({
  comp: { list: LIST_TOKENS },
})

/** Distinctive values so no assertion can coincide with a default. */
const OVERRIDDEN_SIZE = 15
const OVERRIDDEN_HEIGHT = 64
const OVERRIDDEN_OPACITY = 0.2
const OVERRIDDEN_ICON = '#00ff00ff'

/**
 * The probes read the tree in the OVERRIDING scope (a child of Provider) and
 * go through the component's OWN consumers (`listItemColors`/`listItemHeight`),
 * not raw token reads alone.
 */
function Probes() {
  const tokens = useCompTokens<ListTokenContract>('list', LIST_TOKENS)
  const hover = listItemColors({ selected: false, interaction: 'hover' }, tokens)
  const selectedHover = listItemColors({ selected: true, interaction: 'hover' }, tokens)
  return (
    <View>
      {/* The derived typography aggregate. */}
      <Text testID="override-label-size">{`${tokens.listItem.labelText.type().fontSize}`}</Text>
      {/* The geometry row through the same helper the renderer uses. */}
      <Text testID="override-row-height">{`${listItemHeight(1, tokens)}`}</Text>
      {/* The state-layer row composed exactly as the hover blend does. */}
      <Text testID="override-hover">
        {withAlpha(
          tokens.listItem.hover.stateLayer.color(),
          tokens.listItem.hover.stateLayer.opacity(),
        )}
      </Text>
      {/* The selected interaction CONTENT row through the component resolver. */}
      <Text testID="override-selected-hover-icon">{selectedHover.leadingIcon}</Text>
      {/* A real resolver composite (the value the row's hover background takes). */}
      <Text testID="override-hover-bg">{hover.hoverBackground}</Text>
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
        list: {
          listItem: {
            labelText: { size: OVERRIDDEN_SIZE },
            oneLine: {
              container: { height: OVERRIDDEN_HEIGHT },
            },
            hover: {
              stateLayer: { opacity: OVERRIDDEN_OPACITY },
            },
            selected: {
              hover: {
                leadingIcon: { color: OVERRIDDEN_ICON },
              },
            },
          },
        },
      }}
    >
      <View>
        <Probes />
        <ListItem headline="Override row" leading="star" onPress={() => {}} testID="lo-row" />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
