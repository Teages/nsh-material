/**
 * `md.comp.icon-button.*` row builders: the resting, interaction and disabled rows, the two toggle
 * sets, the focus indicator rows and the variant names the tree publishes.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { RoleName } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  IconButtonColorRowContract,
  IconButtonDisabledContract,
  IconButtonInteractionContract,
  IconButtonToggleContract,
  IconButtonVariantContract,
} from './icon-button-tokens-contracts'
import type { IconButtonVariant } from './types'
import { colorRef } from '../../foundation/token/component-refs'

export const ICON_BUTTON_VARIANTS = [
  'standard',
  'filled',
  'tonal',
  'outlined',
  'tinted',
] as const satisfies readonly IconButtonVariant[]

const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

export interface RowSpec {
  container: RoleName | null
  icon: RoleName
  outline: RoleName | null
}

function row(spec: RowSpec): ComponentDefaults<IconButtonColorRowContract> {
  return {
    container: {
      color: spec.container === null
        ? null
        : colorRef(spec.container),
    },
    icon: {
      color: colorRef(spec.icon),
    },
    outline: {
      color: spec.outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  }
}

function interaction(spec: RowSpec, state: keyof typeof STATE_KEY): ComponentDefaults<IconButtonInteractionContract> {
  return {
    stateLayer: {
      color: colorRef(spec.icon),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    icon: {
      color: colorRef(spec.icon),
    },
  }
}

const DISABLED_ICON: ComponentDefaults<IconButtonDisabledContract['icon']> = {
  color: colorRef('onSurface'),
  opacity: 0.38,
}

function disabledRow(
  container: RoleName | null,
  outline: RoleName | null,
): ComponentDefaults<IconButtonDisabledContract> {
  return {
    container: {
      color: container === null
        ? null
        : colorRef(container),
      opacity: container === null
        ? 0
        : 0.1,
    },
    icon: DISABLED_ICON,
    outline: {
      color: outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[outline],
    },
  }
}

function stateSet(spec: RowSpec): ComponentDefaults<
  IconButtonColorRowContract & {
    hovered: IconButtonInteractionContract
    focused: IconButtonInteractionContract
    pressed: IconButtonInteractionContract
  }
> {
  return {
    ...row(spec),
    hovered: interaction(spec, 'hovered'),
    focused: interaction(spec, 'focused'),
    pressed: interaction(spec, 'pressed'),
  }
}

function toggleSet(
  spec: RowSpec,
  disabled: { container: RoleName | null, outline: RoleName | null },
): ComponentDefaults<IconButtonToggleContract> {
  return {
    ...stateSet(spec),
    disabled: disabledRow(disabled.container, disabled.outline),
  }
}

export function variant(
  spec: RowSpec,
  disabled: { container: RoleName | null, outline: RoleName | null },
  unselected: { spec: RowSpec, disabled: { container: RoleName | null, outline: RoleName | null } },
  selected: { spec: RowSpec, disabled: { container: RoleName | null, outline: RoleName | null } },
): ComponentDefaults<IconButtonVariantContract> {
  return {
    ...stateSet(spec),
    disabled: disabledRow(disabled.container, disabled.outline),
    unselected: toggleSet(unselected.spec, unselected.disabled),
    selected: toggleSet(selected.spec, selected.disabled),
    focus: {
      indicator: {
        color: colorRef('secondary'),
        thickness: md => md.sys.state.focusIndicator.thickness,
        outline: {
          offset: md => md.sys.state.focusIndicator.outerOffset,
        },
      },
    },
  }
}
