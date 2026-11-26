/**
 * `md.comp.button.*` size rows: the five Expressive size sets, as data and as the token defaults
 * each row's height, corners, paddings, icon size and label type resolve to.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/BaselineButtonTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CornerToken, SpringToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, TokenNode } from '../../foundation/token/material-theme'
import type { ButtonSizeTokenContract } from './tokens-contracts'
import type { ButtonSize } from './types'
import { derive } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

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
    iconLabelSpace: 4,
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

function cornerDefault(
  shape: CornerToken | 'full',
  height: number,
): number | ((md: BaseTheme) => TokenNode<number>) {
  if (shape === 'full')
    return height / 2
  return md => md.sys.shape.corner[shape]
}

export function sizeTokens(size: ButtonSize): ComponentDefaults<ButtonSizeTokenContract> {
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
