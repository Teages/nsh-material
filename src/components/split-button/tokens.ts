/**
 * The Split button's component tokens (md.comp.split-button.*), namespace
 * `comp.splitButton.*`.
 *
 * The hub prints FIVE size sets — `md.comp.split-button.xsmall`, `.small`,
 * `.medium`, `.large`, `.xlarge` — and NO color set of its own: "Split buttons
 * use the same colors and state layers as buttons, shown in the following
 * token module." The color rows therefore stay OWNED BY the Button family:
 * this family reads `md.comp.button.<variant>.*` one-way from
 * `../button/tokens.ts` (`BUTTON_TOKENS`) at the consuming site and keeps no
 * duplicate color tree of its own (no family cycle — Button never imports
 * Split button).
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.height
 *   betweenSpace
 *   container.shape
 *   innerCorner.cornerSize
 *   outerCorner.cornerSize                    (xsmall ONLY — see below)
 *   leadingButton.{leadingSpace,trailingSpace}
 *   trailingButton.icon.size
 *   trailingButton.{leadingSpace,trailingSpace}
 *   innerCorner.hovered.cornerSize
 *   innerCorner.pressed.cornerSize
 *   trailingButton.innerCorner.selected.cornerSize
 *
 * The hub's xsmall set carries 13 rows (an explicit `outer-corner.corner-size`
 * = 50 percent), the other four carry 12 and rely on `container.shape`
 * (`md.sys.shape.corner.full`) for the pill radius. The optional
 * `outerCorner` group mirrors that EXACT asymmetry: it exists on xsmall only,
 * so no spec row is invented for the other sizes. The 50-percent rows are
 * container-relative and resolve to `height / 2` (the repo's `corner.full`
 * ruling); the resolved number keeps CSS transitions interpolating through
 * visible steps instead of jumping through 9999.
 *
 * `container.shape`, the inner-corner rows and the selected trailing corner are
 * the hub's SHAPE/LENGTH rows; the inner-corner `corner-size` values are the
 * sys shape tokens (`md.sys.shape.corner-value.{extra-small,small,medium,
 * large-increased}` → `extraSmall`, `small`, `medium`, `largeIncreased`), the
 * same `CornerToken` names the other migrated families publish and resolve
 * through `cornerRadius`.
 *
 * ## Rows NOT in this file
 *
 * - **colors / state layers / elevation** — the hub's shared Button sets
 *   (`md.comp.button.*`); read one-way at the consuming site. This is not a
 *   `notExposed` gap: it is the hub's own "same token module" statement.
 * - **`between-space` (2dp)** — transcribed and addressable, but NOT rendered:
 *   this component keeps the pre-rebuild JOINED-PILL treatment (one pill with a
 *   1pt hairline divider instead of two buttons 2dp apart). Recorded under
 *   `notExposed.betweenSpace` in ./tokens.json.
 * - **`menuIconOffset` (-1/-1/-2/-3/-6dp), motion, cross-references**
 *   (`leading icon size`, `label text`, `icon-label space`, `outlined stroke
 *   width`) — no split-button spec row; they live in ./tokens.json as the
 *   hub Measurement / androidx motion / button-size cross-references and are
 *   consumed by the renderer.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/split-button/specs.md` snapshot
 * 2026-05-21 (the five size sets above), cross-checked against androidx
 * material3 `SplitButton.kt` + `SplitButton{XSmall,Small,Medium,Large,XLarge}
 * Tokens.kt`. The hub wins on conflicts; deltas are recorded in this header and
 * in ./tokens.json's `source`.
 *
 * ## Leaf contracts
 *
 * The PUBLIC value contract is `SplitButtonSizeTokenContract` /
 * `SplitButtonTokenContract` below (declared BEFORE the defaults;
 * `SPLIT_BUTTON_TOKENS` is checked against it). Every leaf is an nsh-native
 * value: lengths are `number`s, the pill shape is `CornerToken | "full"` (the
 * container-relative `corner.full`), the inner corners are `CornerToken`s
 * resolved through `cornerRadius`, and the container-relative 50-percent rows
 * are resolved `height / 2` numbers. No public type ever comes from `typeof`.
 */

import type { ComponentDefaults } from "../../foundation/component-tokens";
import type { CornerToken } from "../../foundation/theme";

/** The hub's namespace `md.comp.split-button`, camelCased. The registration
 * key IS the override address: `md.comp.splitButton.*`. */
export const SPLIT_BUTTON_TOKEN_NAME = "splitButton";

/** The hub's five size SETS (each its own `md.comp.split-button.<size>`
 * address). */
export type SplitButtonSizeToken = "xsmall" | "small" | "medium" | "large" | "xlarge";

/** `size` prop → `md.comp.split-button.<size>` address. The prop keeps its
 * short spelling (`xs`…`xl`); the TOKEN path follows the hub. */
export const SPLIT_BUTTON_SIZE_TOKENS: Readonly<Record<"xs" | "sm" | "md" | "lg" | "xl", SplitButtonSizeToken>> = {
  xs: "xsmall",
  sm: "small",
  md: "medium",
  lg: "large",
  xl: "xlarge",
};

/** One size row's PUBLIC contract: the hub's LENGTH / SHAPE tokens for a split
 * button size, as nsh-native values. */
export interface SplitButtonSizeTokenContract {
  /** `container.{height,shape}` — the row's pill frame. `shape` is
   * `md.sys.shape.corner.full` (container-relative, resolved with the row's
   * height). */
  readonly container: {
    readonly height: number;
    readonly shape: CornerToken | "full";
  };
  /** `between-space` — the hub's fixed 2dp gap between the two buttons. Kept
   * addressable; the joined-pill renderer records it as notExposed. */
  readonly betweenSpace: number;
  readonly innerCorner: {
    /** `inner-corner.corner-size` — `md.sys.shape.corner.*` at rest. */
    readonly cornerSize: CornerToken;
    /** `inner-corner.hovered.corner-size`. */
    readonly hovered: { readonly cornerSize: CornerToken };
    /** `inner-corner.pressed.corner-size`. The hub publishes no `.focused`
     * row ("the inner corners change shape for hovered, focused, and pressed
     * states"): the renderer applies the hovered row to focus. */
    readonly pressed: { readonly cornerSize: CornerToken };
  };
  /** `outer-corner.corner-size` — the xsmall set's extra row (50 percent →
   * `height / 2`). OMITTED by the other four hub sets (they use
   * `container.shape`). */
  readonly outerCorner?: { readonly cornerSize: number };
  /** `leading-button.{leading-space,trailing-space}`. */
  readonly leadingButton: {
    readonly leadingSpace: number;
    readonly trailingSpace: number;
  };
  /** `trailing-button.*`: the menu icon size, its two spaces, and the
   * selected (menu-open) inner corners. */
  readonly trailingButton: {
    readonly icon: { readonly size: number };
    readonly leadingSpace: number;
    readonly trailingSpace: number;
    readonly innerCorner: {
      readonly selected: { readonly cornerSize: number };
    };
  };
}

/** `md.comp.splitButton.*` — the Split button family's PUBLIC value contract,
 * the single source for the component read
 * (`useCompTokens<SplitButtonTokenContract>`), the resolver tree
 * (`ComponentTokenTree<SplitButtonTokenContract>`), the app's
 * `md.comp.splitButton.*` and its overrides. Never derived from
 * `typeof SPLIT_BUTTON_TOKENS`. */
export interface SplitButtonTokenContract {
  readonly xsmall: SplitButtonSizeTokenContract;
  readonly small: SplitButtonSizeTokenContract;
  readonly medium: SplitButtonSizeTokenContract;
  readonly large: SplitButtonSizeTokenContract;
  readonly xlarge: SplitButtonSizeTokenContract;
}

/** One hub size row, as transcribed (the definition's own data table). */
interface SizeData {
  height: number;
  shape: CornerToken | "full";
  innerCorner: CornerToken;
  innerCornerHovered: CornerToken;
  innerCornerPressed: CornerToken;
  /** xsmall only — the hub's explicit `outer-corner.corner-size` (50% → h/2). */
  outerCorner?: number;
  leadingSpace: number;
  leadingTrailingSpace: number;
  trailingIconSize: number;
  trailingLeadingSpace: number;
  trailingTrailingSpace: number;
}

/** The five hub size sets (hub `components/split-button/specs.md`, snapshot
 * 2026-05-21). `between-space` is 2dp in every set. */
const SIZES: Readonly<Record<SplitButtonSizeToken, SizeData>> = {
  // 13 rows: the only set with an explicit outer-corner.corner-size.
  xsmall: {
    height: 32,
    shape: "full",
    innerCorner: "extraSmall",
    innerCornerHovered: "small",
    innerCornerPressed: "small",
    outerCorner: 16, // 50 percent of 32dp
    leadingSpace: 12,
    leadingTrailingSpace: 10,
    trailingIconSize: 22,
    trailingLeadingSpace: 13,
    trailingTrailingSpace: 13,
  },
  small: {
    height: 40,
    shape: "full",
    innerCorner: "extraSmall",
    innerCornerHovered: "medium",
    innerCornerPressed: "medium",
    leadingSpace: 16,
    leadingTrailingSpace: 12,
    trailingIconSize: 22,
    trailingLeadingSpace: 13,
    trailingTrailingSpace: 13,
  },
  medium: {
    height: 56,
    shape: "full",
    innerCorner: "extraSmall",
    innerCornerHovered: "medium",
    innerCornerPressed: "medium",
    leadingSpace: 24,
    leadingTrailingSpace: 24,
    trailingIconSize: 26,
    trailingLeadingSpace: 15,
    trailingTrailingSpace: 15,
  },
  large: {
    height: 96,
    shape: "full",
    innerCorner: "small",
    innerCornerHovered: "largeIncreased",
    innerCornerPressed: "largeIncreased",
    leadingSpace: 48,
    leadingTrailingSpace: 48,
    trailingIconSize: 38,
    trailingLeadingSpace: 29,
    trailingTrailingSpace: 29,
  },
  xlarge: {
    height: 136,
    shape: "full",
    innerCorner: "medium",
    innerCornerHovered: "largeIncreased",
    innerCornerPressed: "largeIncreased",
    leadingSpace: 64,
    leadingTrailingSpace: 64,
    trailingIconSize: 50,
    trailingLeadingSpace: 43,
    trailingTrailingSpace: 43,
  },
};

/** The `md.comp.split-button.<size>.*` definition of one hub size row. */
function sizeTokens(data: SizeData): ComponentDefaults<SplitButtonSizeTokenContract> {
  return {
    container: {
      height: data.height,
      // md.comp.split-button.<size>.container.shape = md.sys.shape.corner.full
      // (container-relative; the renderer resolves it with this row's height).
      shape: data.shape,
    },
    // md.comp.split-button.<size>.between-space = 2dp ("The space should
    // always be 2dp" — hub Measurements).
    betweenSpace: 2,
    innerCorner: {
      cornerSize: data.innerCorner,
      hovered: { cornerSize: data.innerCornerHovered },
      pressed: { cornerSize: data.innerCornerPressed },
    },
    // xsmall-only hub row: outer-corner.corner-size = 50 percent → h/2.
    ...(data.outerCorner === undefined ? {} : { outerCorner: { cornerSize: data.outerCorner } }),
    leadingButton: {
      leadingSpace: data.leadingSpace,
      trailingSpace: data.leadingTrailingSpace,
    },
    trailingButton: {
      icon: { size: data.trailingIconSize },
      leadingSpace: data.trailingLeadingSpace,
      trailingSpace: data.trailingTrailingSpace,
      innerCorner: {
        // trailing-button.inner-corner.selected.corner-size = 50 percent on
        // every size → the row's height / 2.
        selected: { cornerSize: data.height / 2 },
      },
    },
  };
}

/** `md.comp.splitButton.*` — the Split button's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile error;
 * the public type never comes from `typeof SPLIT_BUTTON_TOKENS`). */
export const SPLIT_BUTTON_TOKENS: ComponentDefaults<SplitButtonTokenContract> = {
  xsmall: sizeTokens(SIZES.xsmall),
  small: sizeTokens(SIZES.small),
  medium: sizeTokens(SIZES.medium),
  large: sizeTokens(SIZES.large),
  xlarge: sizeTokens(SIZES.xlarge),
};
