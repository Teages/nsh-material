/**
 * The Button Group's component tokens (`md.comp.button-group.*` →
 * `comp.buttonGroup.*`): the ten published size sets plus the projected color
 * rows (the hub publishes no color rows).
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 *
 * NOTE: `container.shape` is `corner.full` (no numeric entry); it resolves to `height / 2`.
 */

import type { ComponentDefaults, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme, TokenNode } from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/** The hub namespace `md.comp.button-group` camelCased; the key IS the override address. */
export const BUTTON_GROUP_TOKEN_NAME = 'buttonGroup'

/** The public `size` prop → the hub's size-set segment (all five published). */
export const BUTTON_GROUP_SIZE_TOKENS = {
  xs: 'xsmall',
  sm: 'small',
  md: 'medium',
  lg: 'large',
  xl: 'xlarge',
} as const

export type ButtonGroupSizeToken
  = (typeof BUTTON_GROUP_SIZE_TOKENS)[keyof typeof BUTTON_GROUP_SIZE_TOKENS]

export interface ButtonGroupCornerTokenContract {
  readonly cornerSize: number
}

export interface ButtonGroupConnectedSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly shape: number
  }
  readonly betweenSpace: number
  readonly innerCorner: ButtonGroupCornerTokenContract
  readonly pressed: { readonly innerCorner: ButtonGroupCornerTokenContract }
  readonly selected: { readonly innerCorner: ButtonGroupCornerTokenContract }
}

/** One standard size set's PUBLIC contract: the height, the gap and the pressed width rows. */
export interface ButtonGroupStandardSizeTokenContract {
  readonly container: { readonly height: number }
  readonly betweenSpace: number
  readonly pressed: {
    readonly item: {
      readonly width: {
        /** The spec's `15 percent`, stored as the expansion RATIO (0.15). */
        readonly multiplier: number
        readonly motion: {
          readonly spring: {
            readonly stiffness: number
            /** The androidx damping FRACTION (not a coefficient). */
            readonly damping: number
          }
        }
      }
    }
  }
}

/** One selection state's projected color rows; null = transparent. */
export interface ButtonGroupStateTokenContract {
  container: StaticColor | null
  /** The outlined stroke; null means the fill is the container (selected secondary-container). */
  outline: StaticColor | null
  labelText: { color: StaticColor }
  icon: { color: StaticColor }
  stateLayer: StaticColor
  disabled: {
    container: StaticColor | null
    outline: StaticColor | null
    labelText: { color: StaticColor }
    icon: { color: StaticColor }
    contentOpacity: number
  }
}

/** `md.comp.buttonGroup.*` — the Connected Button Group's PUBLIC value contract. */
export interface ButtonGroupTokenContract {
  readonly connected: {
    readonly xsmall: ButtonGroupConnectedSizeTokenContract
    readonly small: ButtonGroupConnectedSizeTokenContract
    readonly medium: ButtonGroupConnectedSizeTokenContract
    readonly large: ButtonGroupConnectedSizeTokenContract
    readonly xlarge: ButtonGroupConnectedSizeTokenContract
  }
  readonly standard: {
    readonly xsmall: ButtonGroupStandardSizeTokenContract
    readonly small: ButtonGroupStandardSizeTokenContract
    readonly medium: ButtonGroupStandardSizeTokenContract
    readonly large: ButtonGroupStandardSizeTokenContract
    readonly xlarge: ButtonGroupStandardSizeTokenContract
  }
  readonly selected: ButtonGroupStateTokenContract
  readonly unselected: ButtonGroupStateTokenContract
}

/**
 * The hub's disabled content opacity (0.38), baked into the derived colors and
 * exposed for a caller-owned icon element.
 */
const DISABLED_CONTENT_OPACITY = 0.38

/** Outlined segmented-button disabled outline opacity (0.12); the hub has no button-group row. */
const DISABLED_OUTLINE_OPACITY = 0.12

/** A `md.sys.shape.corner.*` reference in a resolved-radius slot. */
function cornerRef(corner: CornerToken): (md: BaseTheme) => TokenNode<number> {
  return md => md.sys.shape.corner[corner]
}

/** One connected size set: `full` corners are container-relative, so `height / 2`. */
function connectedSize(
  height: number,
  innerCorner: CornerToken,
  pressedInnerCorner: CornerToken,
): ComponentDefaults<ButtonGroupConnectedSizeTokenContract> {
  return {
    container: { height, shape: height / 2 },
    betweenSpace: 2,
    innerCorner: {
      cornerSize: cornerRef(innerCorner),
    },
    pressed: {
      innerCorner: {
        cornerSize: cornerRef(pressedInnerCorner),
      },
    },
    selected: {
      innerCorner: { cornerSize: height / 2 },
    },
  }
}

/**
 * One standard size set, referencing the sys fast-spatial spring row. The XS/S
 * gap (18/12) is the larger inner padding for the 48x48 target.
 */
function standardSize(height: number, betweenSpace: number): ComponentDefaults<ButtonGroupStandardSizeTokenContract> {
  return {
    container: { height },
    betweenSpace,
    pressed: {
      item: {
        width: {
          // The hub's `15 percent` length row, stored as the consumed ratio.
          multiplier: 0.15,
          motion: {
            spring: {
              stiffness: md => md.sys.motion.spring.standard.fast.spatial.stiffness,
              damping: md => md.sys.motion.spring.standard.fast.spatial.damping,
            },
          },
        },
      },
    },
  }
}

/** `md.comp.buttonGroup.*` — the token definitions, checked against the contract. */
export const BUTTON_GROUP_TOKENS: ComponentDefaults<ButtonGroupTokenContract> = {
  connected: {
    xsmall: connectedSize(32, 'small', 'extraSmall'),
    small: connectedSize(40, 'small', 'extraSmall'),
    medium: connectedSize(56, 'small', 'extraSmall'),
    large: connectedSize(96, 'large', 'medium'),
    xlarge: connectedSize(136, 'largeIncreased', 'large'),
  },
  standard: {
    xsmall: standardSize(32, 18),
    small: standardSize(40, 12),
    medium: standardSize(56, 8),
    large: standardSize(96, 8),
    xlarge: standardSize(136, 8),
  },
  selected: {
    container: colorRef('secondaryContainer'),
    // The fill is the container; a second stroke would stack on it.
    outline: null,
    labelText: {
      color: colorRef('onSecondaryContainer'),
    },
    icon: {
      color: colorRef('onSecondaryContainer'),
    },
    // The state layer rides the content color (every per-state row equals it).
    stateLayer: colorRef('onSecondaryContainer'),
    disabled: {
      // androidx: a selected segment keeps its fill at full opacity.
      container: derive(md => withAlpha(md.sys.color.secondaryContainer(), 1)),
      outline: null,
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      icon: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      contentOpacity: DISABLED_CONTENT_OPACITY,
    },
  },
  unselected: {
    container: null,
    outline: colorRef('outline'),
    labelText: {
      color: colorRef('onSurface'),
    },
    icon: {
      color: colorRef('onSurface'),
    },
    stateLayer: colorRef('onSurface'),
    disabled: {
      container: null,
      outline: derive(md => withAlpha(md.sys.color.onSurface(), DISABLED_OUTLINE_OPACITY)),
      labelText: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      icon: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      contentOpacity: DISABLED_CONTENT_OPACITY,
    },
  },
}
