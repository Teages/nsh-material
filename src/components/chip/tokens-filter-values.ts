/**
 * `md.comp.filterChip.*`: the Filter chip's value table.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { FilterChipTokenContract } from './tokens-filter'
import { colorRef } from '../../foundation/token/component-refs'
import { elevationRef, FOCUS_INDICATOR, labelTextColumns, PLAIN_CONTAINER } from './tokens-common'
import { filterLeadingIconInteraction, filterSelectionRows, filterTrailingIconInteraction } from './tokens-selection-rows'

export const FILTER_CHIP_TOKENS: ComponentDefaults<FilterChipTokenContract> = {
  container: PLAIN_CONTAINER,
  flat: {
    container: {
      elevation: elevationRef('level0'),
    },
    unselected: {
      outline: {
        color: colorRef('outlineVariant'),
        width: 1,
      },
      hover: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
      focus: {
        outline: {
          color: colorRef('onSurfaceVariant'),
        },
        container: {
          elevation: elevationRef('level0'),
        },
      },
      pressed: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
      },
      outline: { width: 0 },
      // The selected flat chip's hover row lifts to level1.
      hover: {
        container: {
          elevation: elevationRef('level1'),
        },
      },
      focus: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
      pressed: {
        container: {
          elevation: elevationRef('level0'),
        },
      },
    },
    disabled: {
      unselected: {
        outline: {
          color: colorRef('onSurface'),
          opacity: 0.12,
        },
      },
      selected: {
        container: {
          color: colorRef('onSurface'),
          opacity: 0.12,
        },
      },
    },
  },
  elevated: {
    container: {
      elevation: elevationRef('level1'),
    },
    unselected: {
      container: {
        color: colorRef('surfaceContainerLow'),
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
      },
    },
    hover: {
      container: {
        elevation: elevationRef('level2'),
      },
    },
    focus: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    pressed: {
      container: {
        elevation: elevationRef('level1'),
      },
    },
    disabled: {
      container: {
        elevation: elevationRef('level0'),
        color: colorRef('onSurface'),
        opacity: 0.12,
      },
    },
  },
  labelText: labelTextColumns(),
  unselected: filterSelectionRows('unselected'),
  selected: filterSelectionRows('selected'),
  withIcon: {
    icon: { size: 18 },
  },
  withLeadingIcon: {
    ...filterLeadingIconInteraction(),
    hover: filterLeadingIconInteraction(),
    focus: filterLeadingIconInteraction(),
    pressed: filterLeadingIconInteraction(),
    dragged: filterLeadingIconInteraction(),
    disabled: {
      leadingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  withTrailingIcon: {
    ...filterTrailingIconInteraction(),
    hover: filterTrailingIconInteraction(),
    focus: filterTrailingIconInteraction(),
    pressed: filterTrailingIconInteraction(),
    dragged: filterTrailingIconInteraction(),
    disabled: {
      trailingIcon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  disabled: {
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
  },
  focus: { indicator: FOCUS_INDICATOR },
  dragged: {
    container: {
      elevation: elevationRef('level4'),
    },
  },
}
