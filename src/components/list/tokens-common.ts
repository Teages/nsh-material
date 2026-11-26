/**
 * The hub's "List - Common" set: the container, the segmented gap, the focus indicator and the
 * list row with its interaction/selection/disabled/dragged state rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { TypeRole } from '../../foundation/token/keys'
import type { ListTokenContract } from './tokens-contract'

import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'
import {
  disabledContent,
  disabledStateLayer,
  draggedStateLayer,
  interaction,
  selectedInteraction,
} from './tokens-state'

const LABEL_COLUMNS = columnsAt('listItem', 'labelText')
const SUPPORTING_COLUMNS = columnsAt('listItem', 'supportingText')
const OVERLINE_COLUMNS = columnsAt('listItem', 'overline')
const TRAILING_COLUMNS = columnsAt('listItem', 'trailingSupportingText')

/** The four hub text rows reference four sys roles. */
const LABEL_ROLE: TypeRole = 'bodyLarge'
const SUPPORTING_ROLE: TypeRole = 'bodyMedium'
const OVERLINE_ROLE: TypeRole = 'labelSmall'
const TRAILING_ROLE: TypeRole = 'labelSmall'

/** The common set's definitions, checked against the public contract (the expand set is its own module). */
export const LIST_COMMON_TOKENS: Pick<
  ComponentDefaults<ListTokenContract>,
  'container' | 'segmented' | 'focus' | 'listItem'
> = {
  container: { shape: 'large' },
  segmented: { gap: 2 },
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        // The list rows name `focus-indicator.inner-offset`.
        offset: md => md.sys.state.focusIndicator.innerOffset,
      },
    },
  },
  listItem: {
    container: {
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
      shape: 'none',
      expressive: { shape: 'extraSmall' },
    },
    oneLine: {
      container: { height: 56 },
    },
    twoLine: {
      container: { height: 72 },
    },
    threeLine: {
      container: { height: 88 },
    },
    labelText: {
      color: colorRef('onSurface'),
      ...typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
    },
    supportingText: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(SUPPORTING_ROLE, SUPPORTING_COLUMNS),
    },
    overline: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(OVERLINE_ROLE, OVERLINE_COLUMNS),
    },
    trailingSupportingText: {
      color: colorRef('onSurfaceVariant'),
      ...typescaleColumns(TRAILING_ROLE, TRAILING_COLUMNS),
    },
    leadingIcon: {
      color: colorRef('onSurfaceVariant'),
      expressive: { size: 20 },
    },
    trailingIcon: {
      color: colorRef('onSurfaceVariant'),
      expressive: { size: 20 },
    },
    leadingSpace: 16,
    trailingSpace: 16,
    topSpace: 10,
    bottomSpace: 10,
    betweenSpace: 12,
    hover: interaction('hover', 'onSurface', 'onSurfaceVariant'),
    hovered: {
      container: {
        expressive: { shape: 'medium' },
      },
    },
    focus: interaction('focus', 'onSurface', 'onSurfaceVariant'),
    focused: {
      container: {
        expressive: { shape: 'large' },
      },
    },
    pressed: {
      ...interaction('pressed', 'onSurface', 'onSurfaceVariant'),
      container: {
        expressive: { shape: 'large' },
      },
    },
    disabled: {
      stateLayer: disabledStateLayer(),
      labelText: disabledContent(),
      supportingText: disabledContent(),
      overline: disabledContent(),
      leadingIcon: disabledContent(),
      trailingIcon: disabledContent(),
      container: {
        expressive: { shape: 'extraSmall' },
      },
    },
    dragged: {
      stateLayer: draggedStateLayer(),
      labelText: {
        color: colorRef('onSurface'),
      },
      leadingIcon: {
        icon: {
          color: colorRef('onSurfaceVariant'),
        },
      },
      trailingIcon: {
        icon: {
          color: colorRef('onSurfaceVariant'),
        },
      },
      container: {
        elevation: md => md.sys.elevation.level4,
        expressive: { shape: 'large' },
      },
    },
    selected: {
      container: {
        color: colorRef('secondaryContainer'),
        shape: 'large',
        expressive: { shape: 'large' },
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
      supportingText: {
        color: colorRef('onSecondaryContainer'),
      },
      overline: {
        color: colorRef('onSecondaryContainer'),
      },
      trailingSupportingText: {
        color: colorRef('onSecondaryContainer'),
      },
      leadingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
      // The hub's selected icon interaction rows read on-surface (kept verbatim).
      hover: selectedInteraction('hover', 'onSecondaryContainer', 'onSurface'),
      hovered: {
        container: {
          expressive: { shape: 'large' },
        },
      },
      focus: selectedInteraction('focus', 'onSecondaryContainer', 'onSurface'),
      focused: {
        container: {
          expressive: { shape: 'large' },
        },
      },
      pressed: {
        ...selectedInteraction('pressed', 'onSecondaryContainer', 'onSurface'),
        container: {
          expressive: { shape: 'large' },
        },
      },
      disabled: {
        container: {
          color: colorRef('onSurface'),
          opacity: 0.38,
          expressive: { shape: 'large' },
        },
        labelText: disabledContent(),
        supportingText: disabledContent(),
        trailingSupportingText: disabledContent(),
        overline: disabledContent(),
        leadingIcon: disabledContent(),
        trailingIcon: disabledContent(),
        stateLayer: disabledStateLayer(),
      },
      dragged: {
        stateLayer: draggedStateLayer(),
        labelText: {
          color: colorRef('onSecondaryContainer'),
        },
        leadingIcon: {
          color: colorRef('onSurface'),
        },
        trailingIcon: {
          color: colorRef('onSurface'),
        },
        container: {
          expressive: { shape: 'large' },
        },
      },
    },
  },
}
