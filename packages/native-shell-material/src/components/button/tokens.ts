/**
 * `md.comp.button.*`: the five variant colour tables (with their toggle sets)
 * and the five Expressive size rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/BaselineButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/ToggleButton.kt
 *
 * NOTE: where the hub and androidx disagree the hub wins — disabled content is
 * on-surface @0.38 (androidx: on-surface-variant), the text label is primary
 * (androidx: on-surface-variant), the outlined border is outline-variant. A
 * selected outlined toggle fills inverse-surface and drops its border.
 */

import type { TextStyle } from 'nsh'

import type { ButtonSize, ButtonVariant } from '.'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, ElevationLevel, RoleName, SpringToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow, TokenNode } from '../../foundation/token/material-theme'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

export interface VariantData {
  elevation: {
    rest: ElevationLevel
    focus: ElevationLevel
    pressed: ElevationLevel
    disabled?: ElevationLevel
  }
  hasToggle: boolean
}

/**
 * NOTE: the hub marks the filled/tonal/elevated hover elevation rows "no longer
 * part of the design spec", so hover keeps the resting depth.
 */
export const BUTTON_VARIANTS: Record<ButtonVariant, VariantData> = {
  filled: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  tonal: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  elevated: {
    elevation: {
      rest: 'level1',
      focus: 'level1',
      pressed: 'level1',
      disabled: 'level0',
    },
    hasToggle: true,
  },
  outlined: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  text: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: false,
  },
}

export interface ButtonSizeData {
  height: number
  outlineWidth: number
  typeRole: TypeRole
  iconSize: number
  shapeRound: CornerToken | 'full'
  shapeSquare: CornerToken | 'full'
  leadingSpace: number
  trailingSpace: number
  iconLabelSpace: number
  pressedShape: CornerToken | 'full'
  pressSpring: SpringToken
  selectedShapeRound: CornerToken | 'full'
  selectedShapeSquare: CornerToken | 'full'
}

export const BUTTON_SIZES: Record<ButtonSize, ButtonSizeData> = {
  xs: {
    height: 32,
    outlineWidth: 1,
    typeRole: 'labelLarge',
    iconSize: 20,
    shapeRound: 'full',
    shapeSquare: 'medium',
    leadingSpace: 12,
    trailingSpace: 12,
    iconLabelSpace: 8,
    pressedShape: 'small',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'medium',
    selectedShapeSquare: 'full',
  },
  sm: {
    height: 40,
    outlineWidth: 1,
    typeRole: 'labelLarge',
    iconSize: 20,
    shapeRound: 'full',
    shapeSquare: 'medium',
    leadingSpace: 16,
    trailingSpace: 16,
    iconLabelSpace: 8,
    pressedShape: 'small',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'medium',
    selectedShapeSquare: 'full',
  },
  md: {
    height: 56,
    outlineWidth: 1,
    typeRole: 'titleMedium',
    iconSize: 24,
    shapeRound: 'full',
    shapeSquare: 'large',
    leadingSpace: 24,
    trailingSpace: 24,
    iconLabelSpace: 8,
    pressedShape: 'medium',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'large',
    selectedShapeSquare: 'full',
  },
  lg: {
    height: 96,
    outlineWidth: 2,
    typeRole: 'headlineSmall',
    iconSize: 32,
    shapeRound: 'full',
    shapeSquare: 'extraLarge',
    leadingSpace: 48,
    trailingSpace: 48,
    iconLabelSpace: 12,
    pressedShape: 'large',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'extraLarge',
    selectedShapeSquare: 'full',
  },
  xl: {
    height: 136,
    outlineWidth: 3,
    typeRole: 'headlineLarge',
    iconSize: 40,
    shapeRound: 'full',
    shapeSquare: 'extraLarge',
    leadingSpace: 64,
    trailingSpace: 64,
    iconLabelSpace: 16,
    pressedShape: 'large',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'extraLarge',
    selectedShapeSquare: 'full',
  },
}

/** The hub's size row names, keyed by the library's `size` prop. */
export type ButtonSizeToken = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'

export const BUTTON_SIZE_TOKENS: Readonly<Record<ButtonSize, ButtonSizeToken>> = {
  xs: 'xsmall',
  sm: 'small',
  md: 'medium',
  lg: 'large',
  xl: 'xlarge',
}

export interface ButtonSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly shape: { readonly round: number, readonly square: number }
  }
  readonly selected: {
    readonly container: {
      readonly shape: { readonly round: number, readonly square: number }
    }
  }
  readonly pressed: {
    readonly container: {
      readonly shape: number
      readonly cornerSize: {
        readonly motion: {
          readonly spring: {
            readonly stiffness: number
            /** The spec's damping fraction; `springTransition` reads it as ζ. */
            readonly damping: number
          }
        }
      }
    }
  }
  readonly outlined: { readonly outline: { readonly width: number } }
  readonly icon: { readonly size: number }
  readonly iconLabelSpace: number
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly labelText: TextStyle
}

function cornerDefault(
  shape: CornerToken | 'full',
  height: number,
): number | ((md: BaseTheme) => TokenNode<number>) {
  if (shape === 'full')
    return height / 2
  return md => md.sys.shape.corner[shape]
}

function sizeTokens(size: ButtonSize): ComponentDefaults<ButtonSizeTokenContract> {
  const s = BUTTON_SIZES[size]
  return {
    container: {
      height: s.height,
      shape: {
        round: cornerDefault(s.shapeRound, s.height),
        square: cornerDefault(s.shapeSquare, s.height),
      },
    },
    selected: {
      container: {
        shape: {
          round: cornerDefault(s.selectedShapeRound, s.height),
          square: cornerDefault(s.selectedShapeSquare, s.height),
        },
      },
    },
    pressed: {
      container: {
        shape: cornerDefault(s.pressedShape, s.height),
        cornerSize: {
          motion: {
            spring: {
              stiffness: md => md.sys.motion.spring.fast.spatial.stiffness,
              damping: md => md.sys.motion.spring.fast.spatial.damping,
            },
          },
        },
      },
    },
    outlined: {
      outline: { width: s.outlineWidth },
    },
    icon: { size: s.iconSize },
    iconLabelSpace: s.iconLabelSpace,
    leadingSpace: s.leadingSpace,
    trailingSpace: s.trailingSpace,
    labelText: derive(md => typeStyleFrom(md, s.typeRole)),
  }
}

export interface ButtonRowContract {
  readonly container: {
    /** `null` = transparent container (outlined/text). */
    readonly color: StaticColor | null
    readonly elevation: ElevationRow
  }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  /** `color: null` = the variant has no border in this row. */
  readonly outline: { readonly color: AnimatedColor | null }
}

export interface ButtonDisabledContract extends ButtonRowContract {
  readonly container: {
    readonly color: StaticColor | null
    readonly elevation: ElevationRow
    readonly opacity: number
  }
  readonly labelText: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor, readonly opacity: number }
}

export interface ButtonInteractionContract {
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly container: { readonly elevation: ElevationRow }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
}

export interface ButtonStateSetContract extends ButtonRowContract {
  readonly hovered: ButtonInteractionContract
  readonly focused: ButtonInteractionContract
  readonly pressed: ButtonInteractionContract
}

export interface ButtonToggleStateContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract
}

export interface ButtonVariantContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract
  readonly selected: ButtonToggleStateContract
  readonly unselected: ButtonToggleStateContract
  /** Library switch, not a spec token: the hub publishes no toggle text button. */
  readonly toggle: { readonly on: boolean }
}

export interface ButtonTokenContract {
  filled: ButtonVariantContract
  tonal: ButtonVariantContract
  elevated: ButtonVariantContract
  outlined: ButtonVariantContract
  text: ButtonVariantContract
  xsmall: ButtonSizeTokenContract
  small: ButtonSizeTokenContract
  medium: ButtonSizeTokenContract
  large: ButtonSizeTokenContract
  xlarge: ButtonSizeTokenContract
}

interface RowSpec {
  container: RoleName | null
  labelText: RoleName
  icon: RoleName
  stateLayer: RoleName
  outline: RoleName | null
  elevation: ElevationLevel
}

function row(spec: RowSpec): ComponentDefaults<ButtonRowContract> {
  return {
    container: {
      color: spec.container === null
        ? null
        : colorRef(spec.container),
      elevation: elevationRef(spec.elevation),
    },
    labelText: {
      color: colorRef(spec.labelText),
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

/**
 * NOTE: the hub lists opacity 0.1 but no `.container.color` for the outlined
 * (unselected) disabled row, so that row keeps a transparent container.
 */
function disabledRow(
  spec: RowSpec,
  level: ElevationLevel,
  filled = true,
): ComponentDefaults<ButtonDisabledContract> {
  return {
    container: {
      color: filled
        ? colorRef('onSurface')
        : null,
      elevation: elevationRef(level),
      opacity: 0.1,
    },
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    icon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    outline: {
      color: spec.outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  }
}

const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

function interaction(
  spec: RowSpec,
  state: keyof typeof STATE_KEY,
): ComponentDefaults<ButtonInteractionContract> {
  return {
    stateLayer: {
      color: colorRef(spec.stateLayer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    container: {
      elevation: elevationRef(spec.elevation),
    },
    labelText: {
      color: colorRef(spec.labelText),
    },
    icon: {
      color: colorRef(spec.icon),
    },
  }
}

function stateSet(
  spec: RowSpec,
  elev: VariantData['elevation'],
): ComponentDefaults<ButtonStateSetContract> {
  return {
    ...row(spec),
    hovered: interaction({ ...spec, elevation: elev.rest }, 'hovered'),
    focused: interaction({ ...spec, elevation: elev.focus }, 'focused'),
    pressed: interaction({ ...spec, elevation: elev.pressed }, 'pressed'),
  }
}

function variantFor(
  variant: ButtonVariant,
  spec: RowSpec,
  unselected: RowSpec,
  selected: RowSpec,
  outlinedDisabled = true,
): ComponentDefaults<ButtonVariantContract> {
  const elev = BUTTON_VARIANTS[variant].elevation
  return {
    ...stateSet(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? 'level0', outlinedDisabled),
    unselected: toggleSetFor(unselected, elev, outlinedDisabled),
    // NOTE: a selected outlined toggle fills on-surface when disabled (hub row),
    // so only the unselected set drops the container.
    selected: toggleSetFor(selected, elev),
    toggle: { on: BUTTON_VARIANTS[variant].hasToggle },
  }
}

function toggleSetFor(
  spec: RowSpec,
  elev: VariantData['elevation'],
  disabledFilled = true,
): ComponentDefaults<ButtonToggleStateContract> {
  return {
    ...stateSet(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? 'level0', disabledFilled),
  }
}

const FILLED = {
  container: 'primary',
  labelText: 'onPrimary',
  icon: 'onPrimary',
  stateLayer: 'onPrimary',
  outline: null,
} as const
const FILLED_UNSELECTED = {
  container: 'surfaceContainer',
  labelText: 'onSurfaceVariant',
  icon: 'onSurfaceVariant',
  stateLayer: 'onSurfaceVariant',
  outline: null,
} as const
const TONAL = {
  container: 'secondaryContainer',
  labelText: 'onSecondaryContainer',
  icon: 'onSecondaryContainer',
  stateLayer: 'onSecondaryContainer',
  outline: null,
} as const
const TONAL_SELECTED = {
  container: 'secondary',
  labelText: 'onSecondary',
  icon: 'onSecondary',
  stateLayer: 'onSecondary',
  outline: null,
} as const
const ELEVATED = {
  container: 'surfaceContainerLow',
  labelText: 'primary',
  icon: 'primary',
  stateLayer: 'primary',
  outline: null,
} as const
const ELEVATED_SELECTED = {
  container: 'primary',
  labelText: 'onPrimary',
  icon: 'onPrimary',
  stateLayer: 'onPrimary',
  outline: null,
} as const
const OUTLINED = {
  container: null,
  labelText: 'onSurfaceVariant',
  icon: 'onSurfaceVariant',
  stateLayer: 'onSurfaceVariant',
  outline: 'outlineVariant',
} as const
const OUTLINED_SELECTED = {
  container: 'inverseSurface',
  labelText: 'inverseOnSurface',
  icon: 'inverseOnSurface',
  stateLayer: 'inverseOnSurface',
  outline: null,
} as const
const TEXT = {
  container: null,
  labelText: 'primary',
  icon: 'primary',
  stateLayer: 'primary',
  outline: null,
} as const

export const BUTTON_TOKENS: ComponentDefaults<ButtonTokenContract> = {
  xsmall: sizeTokens('xs'),
  small: sizeTokens('sm'),
  medium: sizeTokens('md'),
  large: sizeTokens('lg'),
  xlarge: sizeTokens('xl'),
  filled: variantFor(
    'filled',
    { ...FILLED, elevation: 'level0' },
    { ...FILLED_UNSELECTED, elevation: 'level0' },
    { ...FILLED, elevation: 'level0' },
  ),
  tonal: variantFor(
    'tonal',
    { ...TONAL, elevation: 'level0' },
    { ...TONAL, elevation: 'level0' },
    { ...TONAL_SELECTED, elevation: 'level0' },
  ),
  elevated: variantFor(
    'elevated',
    { ...ELEVATED, elevation: 'level1' },
    { ...ELEVATED, elevation: 'level1' },
    { ...ELEVATED_SELECTED, elevation: 'level1' },
  ),
  outlined: variantFor(
    'outlined',
    { ...OUTLINED, elevation: 'level0' },
    { ...OUTLINED, elevation: 'level0' },
    { ...OUTLINED_SELECTED, elevation: 'level0' },
    false, // outlined: transparent disabled container
  ),
  // NOTE: the hub publishes no toggle text button; the rows keep the tree's
  // shape uniform and `toggle.on` is false.
  text: variantFor(
    'text',
    { ...TEXT, elevation: 'level0' },
    { ...TEXT, elevation: 'level0' },
    { ...TEXT, elevation: 'level0' },
  ),
}
