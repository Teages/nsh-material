/**
 * The Split button's component tokens (`md.comp.split-button.*`, namespace
 * `comp.splitButton.*`): the hub's five size sets. The hub defines no color set
 * of its own, so colors, state layers and elevation are read one-way from
 * `md.comp.button.*` (`../button/tokens.ts`).
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/SplitButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** The registration key, i.e. the override address `md.comp.splitButton.*`. */
export const SPLIT_BUTTON_TOKEN_NAME = 'splitButton'

/** The hub's five size sets, each its own `md.comp.split-button.<size>` address. */
export type SplitButtonSizeToken = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'

/** `size` prop → `md.comp.split-button.<size>` address (the prop keeps `xs`…`xl`). */
export const SPLIT_BUTTON_SIZE_TOKENS: Readonly<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', SplitButtonSizeToken>> = {
  xs: 'xsmall',
  sm: 'small',
  md: 'medium',
  lg: 'large',
  xl: 'xlarge',
}

/** One size row's public contract: the hub's length/shape tokens, nsh-native. */
export interface SplitButtonSizeTokenContract {
  /** `container.{height,shape}` — `shape` is `md.sys.shape.corner.full`. */
  readonly container: {
    readonly height: number
    readonly shape: CornerToken | 'full'
  }
  readonly betweenSpace: number
  readonly innerCorner: {
    /** `inner-corner.corner-size` at rest. */
    readonly cornerSize: CornerToken
    readonly hovered: { readonly cornerSize: CornerToken }
    /** No `.focused` row is published, so focus takes hovered. */
    readonly pressed: { readonly cornerSize: CornerToken }
  }
  /** The xsmall set's extra row (50 percent → `height / 2`); the others use `container.shape`. */
  readonly outerCorner?: { readonly cornerSize: number }
  readonly leadingButton: {
    readonly leadingSpace: number
    readonly trailingSpace: number
  }
  readonly trailingButton: {
    readonly icon: { readonly size: number }
    readonly leadingSpace: number
    readonly trailingSpace: number
    readonly innerCorner: {
      readonly selected: { readonly cornerSize: number }
    }
  }
}

/** `md.comp.splitButton.*` — the family's public value contract. */
export interface SplitButtonTokenContract {
  readonly xsmall: SplitButtonSizeTokenContract
  readonly small: SplitButtonSizeTokenContract
  readonly medium: SplitButtonSizeTokenContract
  readonly large: SplitButtonSizeTokenContract
  readonly xlarge: SplitButtonSizeTokenContract
}

/** One hub size row (the definition's own data table). */
interface SizeData {
  height: number
  shape: CornerToken | 'full'
  innerCorner: CornerToken
  innerCornerHovered: CornerToken
  innerCornerPressed: CornerToken
  /** xsmall only — the hub's explicit `outer-corner.corner-size` (50% → h/2). */
  outerCorner?: number
  leadingSpace: number
  leadingTrailingSpace: number
  trailingIconSize: number
  trailingLeadingSpace: number
  trailingTrailingSpace: number
}

/** The five hub size sets. */
const SIZES: Readonly<Record<SplitButtonSizeToken, SizeData>> = {
  // The only set with an explicit outer-corner.corner-size.
  xsmall: {
    height: 32,
    shape: 'full',
    innerCorner: 'extraSmall',
    innerCornerHovered: 'small',
    innerCornerPressed: 'small',
    outerCorner: 16, // 50 percent of 32dp
    leadingSpace: 12,
    leadingTrailingSpace: 10,
    trailingIconSize: 22,
    trailingLeadingSpace: 13,
    trailingTrailingSpace: 13,
  },
  small: {
    height: 40,
    shape: 'full',
    innerCorner: 'extraSmall',
    innerCornerHovered: 'medium',
    innerCornerPressed: 'medium',
    leadingSpace: 16,
    leadingTrailingSpace: 12,
    trailingIconSize: 22,
    trailingLeadingSpace: 13,
    trailingTrailingSpace: 13,
  },
  medium: {
    height: 56,
    shape: 'full',
    innerCorner: 'extraSmall',
    innerCornerHovered: 'medium',
    innerCornerPressed: 'medium',
    leadingSpace: 24,
    leadingTrailingSpace: 24,
    trailingIconSize: 26,
    trailingLeadingSpace: 15,
    trailingTrailingSpace: 15,
  },
  large: {
    height: 96,
    shape: 'full',
    innerCorner: 'small',
    innerCornerHovered: 'largeIncreased',
    innerCornerPressed: 'largeIncreased',
    leadingSpace: 48,
    leadingTrailingSpace: 48,
    trailingIconSize: 38,
    trailingLeadingSpace: 29,
    trailingTrailingSpace: 29,
  },
  xlarge: {
    height: 136,
    shape: 'full',
    innerCorner: 'medium',
    innerCornerHovered: 'largeIncreased',
    innerCornerPressed: 'largeIncreased',
    leadingSpace: 64,
    leadingTrailingSpace: 64,
    trailingIconSize: 50,
    trailingLeadingSpace: 43,
    trailingTrailingSpace: 43,
  },
}

/** The `md.comp.split-button.<size>.*` definition of one hub size row. */
function sizeTokens(data: SizeData): ComponentDefaults<SplitButtonSizeTokenContract> {
  return {
    container: {
      height: data.height,
      shape: data.shape,
    },
    betweenSpace: 2,
    innerCorner: {
      cornerSize: data.innerCorner,
      hovered: { cornerSize: data.innerCornerHovered },
      pressed: { cornerSize: data.innerCornerPressed },
    },
    // xsmall-only hub row: outer-corner.corner-size = 50 percent → h/2.
    ...(data.outerCorner === undefined
      ? {}
      : {
          outerCorner: { cornerSize: data.outerCorner },
        }),
    leadingButton: {
      leadingSpace: data.leadingSpace,
      trailingSpace: data.leadingTrailingSpace,
    },
    trailingButton: {
      icon: { size: data.trailingIconSize },
      leadingSpace: data.trailingLeadingSpace,
      trailingSpace: data.trailingTrailingSpace,
      innerCorner: {
        selected: { cornerSize: data.height / 2 },
      },
    },
  }
}

/** `md.comp.splitButton.*` — the token definitions, checked against the contract. */
export const SPLIT_BUTTON_TOKENS: ComponentDefaults<SplitButtonTokenContract> = {
  xsmall: sizeTokens(SIZES.xsmall),
  small: sizeTokens(SIZES.small),
  medium: sizeTokens(SIZES.medium),
  large: sizeTokens(SIZES.large),
  xlarge: sizeTokens(SIZES.xlarge),
}
