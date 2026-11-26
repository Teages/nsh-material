/**
 * The toolbar's color-row builder: the 33 rows of one `md.comp.toolbar.<standard|vibrant>` set, laid
 * out from a role map so both configurations (and the floating FAB's own sets) stay one shape.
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
import type { RoleName } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  ToolbarColorSetTokenContract,
  ToolbarInteractionTokenContract,
  ToolbarSelectedInteractionTokenContract,
} from './tokens-contract'

import { colorRef } from '../../foundation/token/component-refs'

/** The standard set's disabled content opacity, 0.38 in BOTH configurations. */
export const TOOLBAR_DISABLED_OPACITY = 0.38

export const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

/** One color configuration's 33 rows (`md.comp.toolbar.<standard|vibrant>`). */
export function colorSet(set: {
  container: RoleName
  buttonContainer: RoleName
  selectedButtonContainer: RoleName
  content: RoleName
  selectedContent: RoleName
  stateLayer: RoleName
  selectedStateLayer: RoleName
}): ComponentDefaults<ToolbarColorSetTokenContract> {
  /** The unselected interaction row of one state: its own color + opacity. */
  const interaction = (state: keyof typeof STATE_KEY): ComponentDefaults<ToolbarInteractionTokenContract> => ({
    stateLayer: {
      color: colorRef(set.stateLayer),
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    icon: {
      color: colorRef(set.content),
    },
    labelText: {
      color: colorRef(set.content),
    },
  })
  /** The selected interaction row of one state (the opacity is shared). */
  const selectedInteraction = (
    _state: keyof typeof STATE_KEY,
  ): ComponentDefaults<ToolbarSelectedInteractionTokenContract> => ({
    stateLayer: {
      color: colorRef(set.selectedStateLayer),
    },
    icon: {
      color: colorRef(set.selectedContent),
    },
    labelText: {
      color: colorRef(set.selectedContent),
    },
  })
  return {
    container: {
      color: colorRef(set.container),
      shape: 'full',
    },
    button: {
      container: {
        color: colorRef(set.buttonContainer),
      },
    },
    icon: {
      color: colorRef(set.content),
    },
    labelText: {
      color: colorRef(set.content),
    },
    hovered: interaction('hovered'),
    focused: interaction('focused'),
    pressed: interaction('pressed'),
    selected: {
      button: {
        container: {
          color: colorRef(set.selectedButtonContainer),
        },
      },
      icon: {
        color: colorRef(set.selectedContent),
      },
      labelText: {
        color: colorRef(set.selectedContent),
      },
      hovered: selectedInteraction('hovered'),
      focused: selectedInteraction('focused'),
      pressed: selectedInteraction('pressed'),
    },
    disabled: {
      icon: {
        color: colorRef('onSurface'),
        opacity: TOOLBAR_DISABLED_OPACITY,
      },
      labelText: {
        color: colorRef('onSurface'),
        opacity: TOOLBAR_DISABLED_OPACITY,
      },
    },
  }
}
