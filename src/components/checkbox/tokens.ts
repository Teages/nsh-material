/**
 * The Checkbox's component tokens (`md.comp.checkbox.*`): the hub's per-state
 * rows as references/derivations, plus the box/icon/state-layer geometry.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Checkbox.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/CheckboxTokens.kt
 *
 * NOTE: the pressed state layers are SWAPPED vs hover/focus (an unchecked press
 * layers primary, a checked press on-surface) — androidx colors the ripple with
 * the box color. One hub row is normalized onto the renderer's path:
 * `selected.disabled.container.outline.width` is read as
 * `selected.disabled.outline.width` (same 0dp).
 *
 * The tree's contract is `./tokens-contracts`, its row builders `./tokens-rows` and its two
 * selection sets `./tokens-sets`; this file publishes the contract and the tree.
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CheckboxTokenContract } from './tokens-contracts'
import { colorRef, errorLayer, interaction, row } from './tokens-rows'
import { selectedSet, unselectedSet } from './tokens-sets'

export type {
  CheckboxDisabledTokenContract,
  CheckboxErrorSetTokenContract,
  CheckboxFocusIndicatorTokenContract,
  CheckboxRowTokenContract,
  CheckboxSetTokenContract,
  CheckboxStateTokenContract,
  CheckboxTokenContract,
} from './tokens-contracts'

export const CHECKBOX_TOKENS: ComponentDefaults<CheckboxTokenContract> = {
  container: {
    width: 18,
    height: 18,
    size: 18,
    shape: 2,
  },
  icon: { size: 18 },
  stateLayer: {
    size: 40,
    // md.sys.shape.corner.full = half the 40dp layer.
    shape: 20,
  },
  // specs.md Focused › Focus indicator: thickness and offset read the sys rows.
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  unselected: unselectedSet('onSurfaceVariant', 'onSurface', 'primary'),
  selected: selectedSet('primary', 'onPrimary', 'onSurface'),
  error: {
    unselected: {
      ...row({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }),
      hover: interaction({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }, 'hover', 'error'),
      focus: interaction({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }, 'focus', 'error'),
      pressed: interaction({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }, 'pressed', 'error'),
    },
    selected: {
      ...row({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }),
      hover: interaction({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }, 'hover', 'error'),
      focus: interaction({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }, 'focus', 'error'),
      pressed: interaction({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }, 'pressed', 'error'),
    },
    hover: errorLayer('hover'),
    focus: errorLayer('focus'),
    pressed: errorLayer('pressed'),
  },
}
