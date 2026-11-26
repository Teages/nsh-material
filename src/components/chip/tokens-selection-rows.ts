/**
 * The two SELECTABLE sets' interaction row builders: filter and input share the row shape, not the
 * colours (filter swaps its pressed layer; input does not).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import { colorRef } from '../../foundation/token/component-refs'
import { stateOpacity } from './tokens-common'

/**
 * The filter set's per-selection interaction rows: the PRESSED rows SWAP (unselected pressed layers
 * on-secondary-container, selected pressed on on-surface-variant).
 */
export function filterSelectionRows(selection: 'unselected' | 'selected') {
  const label = selection === 'unselected'
    ? 'onSurfaceVariant'
    : 'onSecondaryContainer'
  const pressLayer = selection === 'unselected'
    ? 'onSecondaryContainer'
    : 'onSurfaceVariant'
  return {
    labelText: {
      color: colorRef(label),
    },
    hover: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('hover'),
      },
    },
    focus: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('focus'),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(pressLayer),
        opacity: stateOpacity('pressed'),
      },
    },
    dragged: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('dragged'),
      },
    },
  } as const
}

/** One filter leading-icon interaction block: unselected primary, selected on-secondary-container. */
export function filterLeadingIconInteraction() {
  return {
    selected: {
      leadingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
  } as const
}

/** One filter trailing-icon block: unselected on-surface-variant, selected on-secondary-container. */
export function filterTrailingIconInteraction() {
  return {
    selected: {
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      trailingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

/**
 * One input selection's interaction rows. NOTE: no pressed swap here — hover, focus and pressed all
 * agree with the selection's own row (unlike the filter set).
 */
export function inputSelectionRows(selection: 'unselected' | 'selected') {
  const label = selection === 'unselected'
    ? 'onSurfaceVariant'
    : 'onSecondaryContainer'
  return {
    labelText: {
      color: colorRef(label),
    },
    hover: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('hover'),
      },
    },
    focus: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('focus'),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('pressed'),
      },
    },
    dragged: {
      labelText: {
        color: colorRef(label),
      },
      stateLayer: {
        color: colorRef(label),
        opacity: stateOpacity('dragged'),
      },
    },
  } as const
}

/** One input leading-icon block: unselected on-surface-variant, selected primary (the icon stays). */
export function inputLeadingIconInteraction() {
  return {
    selected: {
      leadingIcon: {
        color: colorRef('primary'),
      },
    },
    unselected: {
      leadingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}

/** One input trailing-icon block: unselected on-surface-variant, selected on-secondary-container. */
export function inputTrailingIconInteraction() {
  return {
    selected: {
      trailingIcon: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    unselected: {
      trailingIcon: {
        color: colorRef('onSurfaceVariant'),
      },
    },
  } as const
}
