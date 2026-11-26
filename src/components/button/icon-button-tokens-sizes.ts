/**
 * `md.comp.icon-button.*` size sets: the five hub sizes with their three width configurations, as
 * data and as the token defaults each row resolves to.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CornerToken, SpringToken } from '../../foundation/token/keys'
import type { BaseTheme, TokenNode } from '../../foundation/token/material-theme'
import type { IconButtonSizeContract } from './icon-button-tokens-contracts'
import type { IconButtonSize } from './types'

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

export function sizeTokens(size: IconButtonSizeToken): ComponentDefaults<IconButtonSizeContract> {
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
