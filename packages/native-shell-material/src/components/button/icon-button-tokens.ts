/**
 * `md.comp.icon-button.*`: the four hub variants plus the component-owned
 * `tinted`, and the five hub size sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/IconButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 *
 * NOTE: the hub publishes four colour styles, so `tinted` is component-owned
 * (the androidx tinted sample, primary-container pair). `standard` has no
 * container rows, and the outlined disabled border keeps full opacity
 * (androidx dims it).
 */

import type { IconButtonSize, IconButtonVariant } from '.'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, RoleName, SpringToken } from '../../foundation/token/keys'
import type { BaseTheme, TokenNode } from '../../foundation/token/material-theme'
import { colorRef } from '../../foundation/token/component-refs'

export interface IconButtonColorRowContract {
  container: { color: StaticColor | null }
  icon: { color: StaticColor }
  outline: { color: AnimatedColor | null }
}

export interface IconButtonInteractionContract {
  stateLayer: { color: StaticColor, opacity: number }
  icon: { color: StaticColor }
}

export interface IconButtonDisabledContract {
  container: { color: StaticColor | null, opacity: number }
  icon: { color: StaticColor, opacity: number }
  outline: { color: AnimatedColor | null }
}

export interface IconButtonToggleContract extends IconButtonColorRowContract {
  hovered: IconButtonInteractionContract
  focused: IconButtonInteractionContract
  pressed: IconButtonInteractionContract
  disabled: IconButtonDisabledContract
}

export interface IconButtonVariantContract extends IconButtonColorRowContract {
  hovered: IconButtonInteractionContract
  focused: IconButtonInteractionContract
  pressed: IconButtonInteractionContract
  disabled: IconButtonDisabledContract
  unselected: IconButtonToggleContract
  selected: IconButtonToggleContract
}

export interface IconButtonSizeContract {
  container: { height: number, shape: { round: number, square: number } }
  selected: { container: { shape: { round: number, square: number } } }
  pressed: {
    container: {
      shape: number
      cornerSize: {
        motion: {
          spring: {
            stiffness: number
            /** The spec's damping fraction; `springTransition` reads it as ζ. */
            damping: number
          }
        }
      }
    }
  }
  outlined: { outline: { width: number } }
  icon: { size: number }
  narrow: { leadingSpace: number, trailingSpace: number }
  default: { leadingSpace: number, trailingSpace: number }
  wide: { leadingSpace: number, trailingSpace: number }
}

export interface IconButtonTokenContract {
  standard: IconButtonVariantContract
  filled: IconButtonVariantContract
  tonal: IconButtonVariantContract
  outlined: IconButtonVariantContract
  tinted: IconButtonVariantContract
  xsmall: IconButtonSizeContract
  small: IconButtonSizeContract
  medium: IconButtonSizeContract
  large: IconButtonSizeContract
  xlarge: IconButtonSizeContract
}

export const ICON_BUTTON_VARIANTS = [
  'standard',
  'filled',
  'tonal',
  'outlined',
  'tinted',
] as const satisfies readonly IconButtonVariant[]

/** The hub's size row names, keyed by the library's `size` prop. */
export type IconButtonSizeToken = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'

export const ICON_BUTTON_SIZE_TOKENS: Readonly<Record<IconButtonSize, IconButtonSizeToken>> = {
  xs: 'xsmall',
  sm: 'small',
  md: 'medium',
  lg: 'large',
  xl: 'xlarge',
}

interface IconButtonSizeData {
  height: number
  iconSize: number
  narrowLeadingSpace: number
  narrowTrailingSpace: number
  defaultLeadingSpace: number
  defaultTrailingSpace: number
  wideLeadingSpace: number
  wideTrailingSpace: number
  shapeRound: CornerToken | 'full'
  shapeSquare: CornerToken | 'full'
  selectedShapeRound: CornerToken | 'full'
  selectedShapeSquare: CornerToken | 'full'
  pressedShape: CornerToken | 'full'
  pressSpring: SpringToken
  outlineWidth: number
}

const SIZES: Record<IconButtonSizeToken, IconButtonSizeData> = {
  xsmall: {
    height: 32,
    iconSize: 20,
    narrowLeadingSpace: 4,
    narrowTrailingSpace: 4,
    defaultLeadingSpace: 6,
    defaultTrailingSpace: 6,
    wideLeadingSpace: 10,
    wideTrailingSpace: 10,
    shapeRound: 'full',
    shapeSquare: 'medium',
    selectedShapeRound: 'medium',
    selectedShapeSquare: 'full',
    pressedShape: 'small',
    pressSpring: 'fastSpatial',
    outlineWidth: 1,
  },
  small: {
    height: 40,
    iconSize: 24,
    narrowLeadingSpace: 4,
    narrowTrailingSpace: 4,
    defaultLeadingSpace: 8,
    defaultTrailingSpace: 8,
    wideLeadingSpace: 14,
    wideTrailingSpace: 14,
    shapeRound: 'full',
    shapeSquare: 'medium',
    selectedShapeRound: 'medium',
    selectedShapeSquare: 'full',
    pressedShape: 'small',
    pressSpring: 'fastSpatial',
    outlineWidth: 1,
  },
  medium: {
    height: 56,
    iconSize: 24,
    narrowLeadingSpace: 12,
    narrowTrailingSpace: 12,
    defaultLeadingSpace: 16,
    defaultTrailingSpace: 16,
    wideLeadingSpace: 24,
    wideTrailingSpace: 24,
    shapeRound: 'full',
    shapeSquare: 'large',
    selectedShapeRound: 'large',
    selectedShapeSquare: 'full',
    pressedShape: 'medium',
    pressSpring: 'fastSpatial',
    outlineWidth: 1,
  },
  large: {
    height: 96,
    iconSize: 32,
    narrowLeadingSpace: 16,
    narrowTrailingSpace: 16,
    defaultLeadingSpace: 32,
    defaultTrailingSpace: 32,
    wideLeadingSpace: 48,
    wideTrailingSpace: 48,
    shapeRound: 'full',
    shapeSquare: 'extraLarge',
    selectedShapeRound: 'extraLarge',
    selectedShapeSquare: 'full',
    pressedShape: 'large',
    pressSpring: 'fastSpatial',
    outlineWidth: 2,
  },
  xlarge: {
    height: 136,
    iconSize: 40,
    narrowLeadingSpace: 32,
    narrowTrailingSpace: 32,
    defaultLeadingSpace: 48,
    defaultTrailingSpace: 48,
    wideLeadingSpace: 72,
    wideTrailingSpace: 72,
    shapeRound: 'full',
    shapeSquare: 'extraLarge',
    selectedShapeRound: 'extraLarge',
    selectedShapeSquare: 'full',
    pressedShape: 'large',
    pressSpring: 'fastSpatial',
    outlineWidth: 3,
  },
}

function cornerDefault(
  shape: CornerToken | 'full',
  height: number,
): number | ((md: BaseTheme) => TokenNode<number>) {
  if (shape === 'full')
    return height / 2
  return md => md.sys.shape.corner[shape]
}

const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

interface RowSpec {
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

function variant(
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
  }
}

const STANDARD = { container: null, icon: 'onSurfaceVariant', outline: null } as const
const FILLED = { container: 'primary', icon: 'onPrimary', outline: null } as const
const FILLED_UNSELECTED = { container: 'surfaceContainer', icon: 'onSurfaceVariant', outline: null } as const
const TONAL = { container: 'secondaryContainer', icon: 'onSecondaryContainer', outline: null } as const
const TONAL_SELECTED = { container: 'secondary', icon: 'onSecondary', outline: null } as const
const OUTLINED = { container: null, icon: 'onSurfaceVariant', outline: 'outlineVariant' } as const
const OUTLINED_SELECTED = { container: 'inverseSurface', icon: 'inverseOnSurface', outline: null } as const
const TINTED = { container: 'primaryContainer', icon: 'onPrimaryContainer', outline: null } as const

const DISABLED_CONTAINED = { container: 'onSurface', outline: null } as const
const DISABLED_TRANSPARENT = { container: null, outline: null } as const
const DISABLED_OUTLINED = { container: null, outline: 'outlineVariant' } as const

function sizeTokens(size: IconButtonSizeToken): ComponentDefaults<IconButtonSizeContract> {
  const s = SIZES[size]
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
    narrow: { leadingSpace: s.narrowLeadingSpace, trailingSpace: s.narrowTrailingSpace },
    default: { leadingSpace: s.defaultLeadingSpace, trailingSpace: s.defaultTrailingSpace },
    wide: { leadingSpace: s.wideLeadingSpace, trailingSpace: s.wideTrailingSpace },
  }
}

export const ICON_BUTTON_TOKENS: ComponentDefaults<IconButtonTokenContract> = {
  xsmall: sizeTokens('xsmall'),
  small: sizeTokens('small'),
  medium: sizeTokens('medium'),
  large: sizeTokens('large'),
  xlarge: sizeTokens('xlarge'),
  standard: variant(
    STANDARD,
    DISABLED_TRANSPARENT,
    { spec: STANDARD, disabled: DISABLED_TRANSPARENT },
    {
      spec: { container: null, icon: 'primary', outline: null },
      disabled: DISABLED_TRANSPARENT,
    },
  ),
  filled: variant(
    FILLED,
    DISABLED_CONTAINED,
    { spec: FILLED_UNSELECTED, disabled: DISABLED_CONTAINED },
    { spec: FILLED, disabled: DISABLED_CONTAINED },
  ),
  tonal: variant(
    TONAL,
    DISABLED_CONTAINED,
    { spec: TONAL, disabled: DISABLED_CONTAINED },
    { spec: TONAL_SELECTED, disabled: DISABLED_CONTAINED },
  ),
  outlined: variant(
    OUTLINED,
    DISABLED_OUTLINED,
    { spec: OUTLINED, disabled: DISABLED_OUTLINED },
    { spec: OUTLINED_SELECTED, disabled: DISABLED_CONTAINED },
  ),
  tinted: variant(
    TINTED,
    DISABLED_CONTAINED,
    { spec: TINTED, disabled: DISABLED_CONTAINED },
    { spec: FILLED, disabled: DISABLED_CONTAINED },
  ),
}
