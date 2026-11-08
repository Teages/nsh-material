/**
 * The Split button's component tokens (`md.comp.split-button.*`, namespace
 * `comp.splitButton.*`): the hub's five size sets. The hub defines no color set
 * of its own — "Split buttons use the same colors and state layers as buttons"
 * — so colors, state layers and elevation are read one-way from
 * `md.comp.button.*` (`../button/tokens.ts`).
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/specs.md
 * - .agents/skills/material-3/references/androidx-material3/SplitButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 *
 * Override paths (the hub's rows, multi-word ids camelCased):
 *
 *   md.comp.splitButton.<size>.container.{height,shape}
 *   md.comp.splitButton.<size>.betweenSpace
 *   md.comp.splitButton.<size>.innerCorner.{cornerSize,hovered.cornerSize,pressed.cornerSize}
 *   md.comp.splitButton.xsmall.outerCorner.cornerSize
 *   md.comp.splitButton.<size>.leadingButton.{leadingSpace,trailingSpace}
 *   md.comp.splitButton.<size>.trailingButton.{icon.size,leadingSpace,trailingSpace}
 *   md.comp.splitButton.<size>.trailingButton.innerCorner.selected.cornerSize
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
  /** `between-space` — the gap between the two independent buttons. */
  readonly betweenSpace: number
  readonly innerCorner: {
    /** `inner-corner.corner-size` at rest. */
    readonly cornerSize: CornerToken
    /** `inner-corner.hovered.corner-size`. */
    readonly hovered: { readonly cornerSize: CornerToken }
    /**
     * `inner-corner.pressed.corner-size`. The hub publishes no `.focused` row:
     * the renderer applies the hovered row to focus.
     */
    readonly pressed: { readonly cornerSize: CornerToken }
  }
  /**
   * `outer-corner.corner-size` — the xsmall set's extra row (50 percent →
   * `height / 2`); the other four sets use `container.shape`.
   */
  readonly outerCorner?: { readonly cornerSize: number }
  /** `leading-button.{leading-space,trailing-space}`. */
  readonly leadingButton: {
    readonly leadingSpace: number
    readonly trailingSpace: number
  }
  /** `trailing-button.*`: the menu icon size, its spaces and the selected corners. */
  readonly trailingButton: {
    readonly icon: { readonly size: number }
    readonly leadingSpace: number
    readonly trailingSpace: number
    readonly innerCorner: {
      readonly selected: { readonly cornerSize: number }
    }
  }
}

/**
 * `md.comp.splitButton.*` — the family's public value contract: the component
 * read, the resolver tree and the app's override surface. Never derived from
 * `typeof SPLIT_BUTTON_TOKENS`.
 */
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

/** The five hub size sets; `between-space` is 2dp in every set. */
const SIZES: Readonly<Record<SplitButtonSizeToken, SizeData>> = {
  // 13 rows: the only set with an explicit outer-corner.corner-size.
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
      // container.shape = md.sys.shape.corner.full (resolved with this height).
      shape: data.shape,
    },
    // between-space = 2dp ("The space should always be 2dp" — hub Measurements).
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
        // inner-corner.selected.corner-size = 50 percent on every size.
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
