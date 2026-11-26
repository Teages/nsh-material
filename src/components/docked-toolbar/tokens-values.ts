/**
 * The toolbar's default token VALUES: the standard/vibrant color sets, the docked and floating
 * geometry, the attached FAB and the shared label row — `md.comp.toolbar.*`, one definition for both
 * toolbar families.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DockedToolbar.kt,FloatingToolbar.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {DockedToolbarTokens.kt,FloatingToolbarTokens.kt}
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { TypeRole } from '../../foundation/token/keys'
import type { ToolbarTokenContract } from './tokens-contract'

import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import { colorSet } from './tokens-colors'

/** The house label row: the hub publishes no toolbar label typescale. */
const LABEL_ROLE: TypeRole = 'labelMedium'

const ITEM_LABEL_COLUMNS = columnsAt('item', 'labelText')

export const TOOLBAR_TOKENS: ComponentDefaults<ToolbarTokenContract> = {
  standard: colorSet({
    container: 'surfaceContainer',
    buttonContainer: 'surfaceContainer',
    selectedButtonContainer: 'secondaryContainer',
    content: 'onSurfaceVariant',
    selectedContent: 'onSecondaryContainer',
    stateLayer: 'onSurfaceVariant',
    selectedStateLayer: 'onSecondaryContainer',
  }),
  vibrant: colorSet({
    container: 'primaryContainer',
    buttonContainer: 'primaryContainer',
    selectedButtonContainer: 'surfaceContainer',
    content: 'onPrimaryContainer',
    selectedContent: 'onSurface',
    stateLayer: 'onPrimaryContainer',
    selectedStateLayer: 'onSurface',
  }),
  docked: {
    container: {
      height: 64,
      leadingSpace: 16,
      trailingSpace: 16,
      maxSpacing: 32,
      minSpacing: 4,
      shape: 'none',
    },
  },
  floating: {
    horizontal: {
      container: {
        height: 64,
        externalSpace: 16,
      },
    },
    vertical: {
      container: {
        width: 64,
        externalSpace: 24,
      },
    },
    container: {
      leadingSpace: 8,
      trailingSpace: 8,
      betweenSpace: 4,
      shape: 'full',
      // androidx rests at level0 ("TODO read from token"); the hub's level3 wins.
      elevation: md => md.sys.elevation.level3,
    },
    fab: {
      betweenSpace: 8,
      standard: {
        container: {
          color: colorRef('secondaryContainer'),
        },
        icon: {
          color: colorRef('onSecondaryContainer'),
        },
      },
      vibrant: {
        container: {
          color: colorRef('tertiaryContainer'),
        },
        icon: {
          color: colorRef('onTertiaryContainer'),
        },
      },
      container: {
        height: 56,
        width: 56,
        shape: 'large',
        elevation: md => md.sys.elevation.level1,
      },
      icon: { size: 24 },
      medium: {
        container: {
          height: 80,
          width: 80,
          shape: 'largeIncreased',
          elevation: md => md.sys.elevation.level2,
        },
        icon: { size: 28 },
      },
    },
  },
  item: {
    labelText: typescaleColumns(LABEL_ROLE, ITEM_LABEL_COLUMNS),
  },
}
