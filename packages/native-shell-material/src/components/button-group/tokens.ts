/**
 * The Button Group's component tokens (`md.comp.button-group.*` →
 * `comp.buttonGroup.*`): all TEN published size sets — five STANDARD and five
 * CONNECTED — plus the projected color rows (the hub publishes no button-group
 * color properties; the leaves project the replaced segmented-button set).
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/specs.md
 *   (all 10 sets: standard/connected × xsmall/small/medium/large/xlarge)
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 *
 * Override paths (the hub's set rows):
 *
 *   md.comp.buttonGroup.connected.<xsmall|small|medium|large|xlarge>.container.{height,shape}
 *   md.comp.buttonGroup.connected.<size>.betweenSpace
 *   md.comp.buttonGroup.connected.<size>.innerCorner.cornerSize
 *   md.comp.buttonGroup.connected.<size>.pressed.innerCorner.cornerSize
 *   md.comp.buttonGroup.connected.<size>.selected.innerCorner.cornerSize
 *   md.comp.buttonGroup.standard.<size>.container.height
 *   md.comp.buttonGroup.standard.<size>.betweenSpace
 *   md.comp.buttonGroup.standard.<size>.pressed.item.width.multiplier
 *   md.comp.buttonGroup.standard.<size>.pressed.item.width.motion.spring.{stiffness,damping}
 *   md.comp.buttonGroup.<selected|unselected>.{container,outline,stateLayer}
 *   md.comp.buttonGroup.<selected|unselected>.{labelText,icon}.color
 *   md.comp.buttonGroup.<selected|unselected>.disabled.
 *       {container,outline,labelText.color,icon.color,contentOpacity}
 *
 * `container.shape` is `md.sys.shape.corner.full`, which has no numeric
 * entry, so it resolves to `height / 2`.
 */

import type { ComponentDefaults, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme, TokenNode } from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

/**
 * The hub namespace `md.comp.button-group` camelCased; the registration key IS
 * the override address (`md.comp.buttonGroup.*`).
 */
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

/**
 * One corner row of a connected set (`*.corner-size`). The value is the
 * resolved radius in pt (a live `md.sys.shape.corner.*` reference or the
 * container-relative `height / 2`).
 */
export interface ButtonGroupCornerTokenContract {
  readonly cornerSize: number
}

/** One connected size set's PUBLIC contract (the hub's six rows). */
export interface ButtonGroupConnectedSizeTokenContract {
  readonly container: {
    readonly height: number
    /** `container.shape = md.sys.shape.corner.full` → half the height. */
    readonly shape: number
  }
  /** `between-space = 2dp` in every connected set. */
  readonly betweenSpace: number
  /** `inner-corner.corner-size` at rest. */
  readonly innerCorner: ButtonGroupCornerTokenContract
  /** `pressed.inner-corner.corner-size`. */
  readonly pressed: { readonly innerCorner: ButtonGroupCornerTokenContract }
  /** `selected.inner-corner.corner-size` ("50 percent"). */
  readonly selected: { readonly innerCorner: ButtonGroupCornerTokenContract }
}

/**
 * One standard size set's PUBLIC contract: the container height/between-space
 * (the gaps that separate independent buttons — XS/S carry the larger
 * paddings the a11y target rule needs) and the pressed width rows.
 */
export interface ButtonGroupStandardSizeTokenContract {
  readonly container: { readonly height: number }
  /** `between-space` = 18/12/8/8/8dp, one per size. */
  readonly betweenSpace: number
  readonly pressed: {
    readonly item: {
      readonly width: {
        /** The spec's `15 percent`, stored as the expansion RATIO (0.15). */
        readonly multiplier: number
        readonly motion: {
          readonly spring: {
            /** `md.sys.motion.spring.standard.fast.spatial.stiffness`. */
            readonly stiffness: number
            /** `md.sys.motion.spring.standard.fast.spatial.damping` (fraction). */
            readonly damping: number
          }
        }
      }
    }
  }
}

/**
 * The projected color rows of one selection state. The label and icon keep
 * separate leaves (the replaced segmented set's `labelText.color` /
 * `icon.color` rows), even where they currently resolve to the same role.
 */
export interface ButtonGroupStateTokenContract {
  container: StaticColor | null
  /**
   * The outlined container stroke. Null means the fill is the container
   * (the selected secondary-container). The hub publishes no color rows
   * and forbids a container-less text button (specs.md "Color").
   */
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

/**
 * `md.comp.buttonGroup.*` — the Connected Button Group's PUBLIC value
 * contract, declared BEFORE the defaults.
 */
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
 * The hub's `disabled.label-text.opacity` / `disabled.with-icon.icon.opacity`
 * row (0.38) — the value the derived content color bakes in, and the value a
 * caller-owned icon element or `content` node fades at.
 */
const DISABLED_CONTENT_OPACITY = 0.38

/**
 * Outlined segmented-button disabled outline opacity (0.12). The hub has no
 * button-group disabled outline row; the stroke stays visible at rest.
 */
const DISABLED_OUTLINE_OPACITY = 0.12

/** A `md.sys.shape.corner.*` reference in a resolved-radius slot. */
function cornerRef(corner: CornerToken): (md: BaseTheme) => TokenNode<number> {
  return md => md.sys.shape.corner[corner]
}

/**
 * One connected size set (`md.comp.button-group.connected.<size>`). `full`
 * corners are container-relative, so they resolve to `height / 2`.
 */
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
 * One standard size set (`md.comp.button-group.standard.<size>`): the
 * container height + between-space rows and the press-width interaction,
 * referencing the sys fast-spatial (standard scheme) spring row. The XS/S
 * between-space (18/12) is the hub's larger inner padding for the 48×48
 * accessibility target (accessibility.md §Interaction & style).
 */
function standardSize(height: number, betweenSpace: number): ComponentDefaults<ButtonGroupStandardSizeTokenContract> {
  return {
    container: { height },
    betweenSpace,
    pressed: {
      item: {
        width: {
          // The hub's LENGTH row `15 percent`, stored as the ratio the
          // renderer's share model consumes.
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

/**
 * `md.comp.buttonGroup.*` — the Connected Button Group's token definitions,
 * checked against the contract above.
 */
export const BUTTON_GROUP_TOKENS: ComponentDefaults<ButtonGroupTokenContract> = {
  connected: {
    xsmall: connectedSize(32, 'small', 'extraSmall'),
    small: connectedSize(40, 'small', 'extraSmall'),
    medium: connectedSize(56, 'small', 'extraSmall'),
    large: connectedSize(96, 'large', 'medium'),
    xlarge: connectedSize(136, 'largeIncreased', 'large'),
  },
  // The standard sizes' container/gap + press-width interaction.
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
    // Transparent fill plus the outline stroke: specs.md "Color" requires a
    // container style and the outlined one keeps this selected fill.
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
