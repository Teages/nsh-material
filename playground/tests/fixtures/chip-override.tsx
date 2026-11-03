/**
 * Theme-override fixture for tests/components/chip/chip.test.tsx (the
 * navigation-bar-override precedent): the chip under an app theme that
 * registers all four chip namespaces and overrides
 *
 * - ONE COLUMN of the assist `labelText` TYPOGRAPHY row (`size`), so the
 *   DERIVED `type` aggregate must reach the exact TextStyle the real label
 *   Text receives (a dead aggregate copied from sys would keep 14);
 * - the assist `container.height` GEOMETRY row, read through the component's
 *   own `chipContainer` resolver (probe output), and
 * - the filter unselected HOVER state-layer OPACITY row, composed through the
 *   component's `chipColors` resolver (the same resolver the real chip paints
 *   its hover background from).
 *
 * The probes read the trees in the OVERRIDING scope (a child of Provider), so
 * every assertion proves an override re-resolves rather than a baked value.
 */

import type { AssistChipTokenContract, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from '@teages/native-shell-material'

import { ASSIST_CHIP_TOKEN_NAME, ASSIST_CHIP_TOKENS, Chip, chipColors, chipContainer, darkSys, defineMaterialTheme, FILTER_CHIP_TOKEN_NAME, FILTER_CHIP_TOKENS, INPUT_CHIP_TOKEN_NAME, INPUT_CHIP_TOKENS, lightSys, materialRef, SUGGESTION_CHIP_TOKEN_NAME, SUGGESTION_CHIP_TOKENS, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  assistChip: AssistChipTokenContract
  filterChip: FilterChipTokenContract
  inputChip: InputChipTokenContract
  suggestionChip: SuggestionChipTokenContract
}>({
  comp: {
    assistChip: ASSIST_CHIP_TOKENS,
    filterChip: FILTER_CHIP_TOKENS,
    inputChip: INPUT_CHIP_TOKENS,
    suggestionChip: SUGGESTION_CHIP_TOKENS,
  },
})

/** A distinctive size so the assertion cannot coincide with the 14pt default. */
const OVERRIDDEN_SIZE = 15
/** A distinctive height so the container row is visibly live. */
const OVERRIDDEN_HEIGHT = 40
/** A distinctive hover alpha (0.2 → 0x33; the sys row is 0.08 → 0x14). */
const OVERRIDDEN_HOVER_OPACITY = 0.2

/** The probes read the trees in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const trees = {
    assist: useCompTokens<AssistChipTokenContract>(ASSIST_CHIP_TOKEN_NAME, ASSIST_CHIP_TOKENS),
    filter: useCompTokens<FilterChipTokenContract>(FILTER_CHIP_TOKEN_NAME, FILTER_CHIP_TOKENS),
    input: useCompTokens<InputChipTokenContract>(INPUT_CHIP_TOKEN_NAME, INPUT_CHIP_TOKENS),
    suggestion: useCompTokens<SuggestionChipTokenContract>(
      SUGGESTION_CHIP_TOKEN_NAME,
      SUGGESTION_CHIP_TOKENS,
    ),
  }
  const assistLabel = trees.assist.labelText.type()
  const hover = chipColors({ variant: 'filter', interaction: 'hover' }, trees)
  return (
    <View>
      {/* The derived aggregate sees the overridden column. */}
      <Text testID="chip-override-size">{`${assistLabel.fontSize}`}</Text>
      {/* The container GEOMETRY row through the component's own resolver. */}
      <Text testID="chip-override-height">{`${chipContainer(trees, 'assist').height}`}</Text>
      {/* The hover state-layer row composed at its own opacity. */}
      <Text testID="chip-override-hover">
        {withAlpha(hover.stateLayer, hover.stateLayerOpacity)}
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
        assistChip: {
          container: { height: OVERRIDDEN_HEIGHT },
          labelText: { size: OVERRIDDEN_SIZE },
        },
        filterChip: {
          unselected: {
            hover: {
              stateLayer: { opacity: OVERRIDDEN_HOVER_OPACITY },
            },
          },
        },
      }}
    >
      <View>
        <Probes />
        <Chip variant="assist" label="Assist" testID="chc" />
        <Chip variant="filter" label="Filter" testID="chf" />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
