/**
 * The Checkbox token table's selection sets: the unselected and the selected set, each the rest row
 * plus its three interaction rows and its disabled row.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Checkbox.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/CheckboxTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CheckboxSetTokenContract } from './tokens-contracts'
import { withAlpha } from '../../foundation/style'
import { derive } from '../../foundation/token/component-tokens'
import { colorRef, interaction, row } from './tokens-rows'

/**
 * The unselected set (plain or error): transparent box, 2dp outline, pressed
 * layer per the hub rows.
 */
export function unselectedSet(
  outline: 'onSurfaceVariant' | 'error',
  hoverOutline: 'onSurface' | 'error',
  pressedLayer: 'primary' | 'error',
): ComponentDefaults<CheckboxSetTokenContract> {
  const rest = {
    container: null,
    outline,
    outlineWidth: 2,
    icon: 'onSurface',
  } as const
  const state = {
    container: null,
    outline: hoverOutline,
    outlineWidth: 2,
    icon: 'onSurface',
  } as const
  return {
    ...row(rest),
    hover: interaction(state, 'hover', rest.icon),
    focus: interaction(state, 'focus', rest.icon),
    pressed: interaction(state, 'pressed', pressedLayer),
    disabled: {
      container: { color: null, opacity: 0.38 },
      // The hub prints on-surface without an outline-opacity row at 2dp, so the
      // 0.38 dim rides the container opacity (kept pixel-equal).
      outline: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
        width: 2,
      },
      // The disabled mark keeps the enabled icon's primary at the disabled opacity.
      icon: {
        color: colorRef('primary'),
        opacity: 0.38,
      },
    },
  }
}

export function selectedSet(
  fill: 'primary' | 'error',
  mark: 'onPrimary' | 'onError',
  pressedLayer: 'onSurface' | 'error',
): ComponentDefaults<CheckboxSetTokenContract> {
  const rest = {
    container: fill,
    outline: null,
    outlineWidth: 0,
    icon: mark,
  } as const
  const state = {
    container: fill,
    outline: null,
    outlineWidth: 0,
    icon: mark,
  } as const
  return {
    ...row(rest),
    hover: interaction(state, 'hover', fill),
    focus: interaction(state, 'focus', fill),
    pressed: interaction(state, 'pressed', pressedLayer),
    disabled: {
      // Disabled wins over error: on-surface@0.38 with a SURFACE mark.
      container: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
      outline: { color: null, width: 0 },
      icon: {
        color: colorRef('surface'),
        opacity: 1,
      },
    },
  }
}
