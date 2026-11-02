/**
 * The Connected Button Group's component tokens
 * (`md.comp.button-group.*`), namespace `comp.buttonGroup.*`.
 *
 * The hub ships the geometry as TEN size sets: five
 * `md.comp.button-group.connected.<size>` sets (6 rows each) and five
 * `md.comp.button-group.standard.<size>` sets (5 rows each). This component is
 * the CONNECTED renderer, so only the two exposed sizes (`sm`/`md` — the
 * legacy API pair) of each applicable set are published:
 *
 *   connected.<small|medium>.container.{height,shape}
 *   connected.<small|medium>.betweenSpace
 *   connected.<small|medium>.innerCorner.cornerSize
 *   connected.<small|medium>.pressed.innerCorner.cornerSize
 *   connected.<small|medium>.selected.innerCorner.cornerSize
 *   standard.<small|medium>.pressed.item.width.{multiplier,
 *       motion.spring.{stiffness,damping}}
 *
 * The multi-word ids are the hub's row names camelCased (`between-space` →
 * `betweenSpace`, `inner-corner.corner-size` → `innerCorner.cornerSize`).
 * The registration key IS the override address (`BUTTON_GROUP_TOKEN_NAME =
 * "buttonGroup"`). The other connected/standard sizes (xsmall, large, xlarge,
 * plus the standard sets' own container rows) are recorded in ./tokens.json's
 * `notExposed`, never invented with a path this family does not own.
 *
 * ## Where the tables come from
 *
 * Hub `components/button-groups/specs.md` snapshot 2026-05-18
 * (`md.comp.button-group.connected.*` + `md.comp.button-group.standard.*`),
 * cross-checked against androidx material3 `ButtonGroup.kt` (`ButtonGroupDefaults`
 * ExpandedRatio 0.15 / MotionSchemeKeyTokens.FastSpatial and the
 * connected{Leading,Middle,Trailing}Button shape helpers). The hub wins on
 * conflicts; the androidx deltas are recorded in this header and in
 * ./tokens.json.
 *
 * ## Shapes (container-relative)
 *
 * `container.shape` is `md.sys.shape.corner.full` in every connected set; `full`
 * has no numeric entry in `md.sys.shape.corner` (it is half the container's
 * smaller side), so the row resolves to `height / 2` — the same ruling as the
 * Button / SegmentedButton size rows. `selected.innerCorner.cornerSize` is the
 * hub's "50 percent" row: half the container height, represented by the same
 * `height / 2` value. `innerCorner.cornerSize` / `pressed.innerCorner.cornerSize`
 * are LIVE references to `md.sys.shape.corner.{small,extraSmall}` (small 8 →
 * extraSmall 4), so a sys shape override reaches the segment's facing corners.
 * The hub's states gallery prints the round-variant inner corners as
 * XS 4/S 8/M 8/L 16/XL 20 while the token tables read small/small/small/large/
 * large-increased; the token table wins (recorded in ./tokens.json). Only
 * small/medium are published, and those agree at small(8)/extra-small(4).
 *
 * ## Press-expand (standard sets)
 *
 * The connected sets define no width interaction ("Connected button groups
 * don't add any interaction between buttons when selected or activated"), but
 * this API keeps its legacy `expandOnPress` opt-in. It is driven by the
 * STANDARD sets' `pressed.item.width.multiplier` (15 percent) and
 * `pressed.item.width.motion.spring.{stiffness,dampening}` rows, which
 * reference `md.sys.motion.spring.standard.fast.spatial.*`. The renderer reads
 * BOTH the multiplier (its weighted-share model) and the spring (the
 * fast-spatial projection), so an override of either row is live.
 *
 * ## Color rows — PROJECTION, not hub rows
 *
 * The hub's Color section says: "Button groups have no color properties. They
 * can use the default button or toggle button color styles, like filled,
 * tonal, and outlined." The applied color rows are therefore a documented
 * PROJECTION of the replaced segmented-button set (hub
 * `components/segmented-buttons/specs.md` snapshot 2026-05-18, cross-checked
 * against androidx `OutlinedSegmentedButtonTokens.kt` v0_11_0 and
 * `ButtonGroup.kt`). They are NOT button-group spec rows:
 *
 * - **selected**: container `secondary-container`, content
 *   `on-secondary-container`; the state layer rides the content color.
 * - **unselected**: content `on-surface`, NO container token (transparent).
 *   The segment composites over the app surface, so the flat state layer
 *   renders over whatever sits behind (theme stateLayerBackground's
 *   null-container branch).
 * - **disabled**: content on-surface @0.38 (hub segmented row + androidx
 *   agree). The hub has NO disabled container row; androidx keeps the selected
 *   container at full opacity (`DisabledActiveContainerColor =
 *   SelectedContainerColor`) and draws the unselected one transparent —
 *   androidx behavior applied. `contentOpacity` is exposed beside the derived
 *   disabled content color for caller-owned element icons / custom content.
 * - **removed with the joined pill (recorded prior-build delta)**: the 1pt outline
 *   group border, the 1pt hairline dividers and the surface group fill. The
 *   connected sets carry NO outline, divider or group-fill token; the official
 *   layout is separate rounded segments over a 2dp gap.
 * - **state layers / focus indicator**: hover 8% / focus 10% / pressed 10%
 *   (`md.sys.state.*`) resolve through stateLayerOpacityFrom() in the reading
 *   scope — never duplicated here. The hub's focus-indicator color/thickness/offset rows are
 *   not published numerically in either snapshot (see sys.json's
 *   focusIndicator note), so only the focus state layer renders.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.buttonGroup.connected.<small|medium>.container.{height,shape}
 *   md.comp.buttonGroup.connected.<small|medium>.betweenSpace
 *   md.comp.buttonGroup.connected.<small|medium>.innerCorner.cornerSize
 *   md.comp.buttonGroup.connected.<small|medium>.pressed.innerCorner.cornerSize
 *   md.comp.buttonGroup.connected.<small|medium>.selected.innerCorner.cornerSize
 *   md.comp.buttonGroup.standard.<small|medium>.pressed.item.width.multiplier
 *   md.comp.buttonGroup.standard.<small|medium>.pressed.item.width.motion.spring.{stiffness,damping}
 *   md.comp.buttonGroup.<selected|unselected>.{container,stateLayer}
 *   md.comp.buttonGroup.<selected|unselected>.{labelText,icon}.color
 *   md.comp.buttonGroup.<selected|unselected>.disabled.
 *       {container,labelText.color,icon.color,contentOpacity}
 *
 * ## Leaf contracts
 *
 * Geometry and shape rows are nsh-native numbers (the renderer feeds them to
 * `height` / `width` / `gap` / `borderRadius` directly). The standard spring
 * rows keep the SPEC's damping FRACTION (androidx convention); the renderer
 * converts it through `springTransition` / the LayoutAnimation projection.
 * Every color leaf has a static consumer (`stateLayerBackground`, the label
 * Text, the Canvas-drawn icon, `withAlpha` ripples/ink), so all colors are
 * `StaticColor`; `container` is nullable (the unselected transparent rows).
 * The projected color tree follows the replaced segmented set's row names
 * (`labelText.color` / `icon.color`), not the pre-migration flat `content`
 * leaf the naming guard rejects.
 */

import { derive } from "../../foundation/component-tokens";
import type { ComponentDefaults, StaticColor } from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { CornerToken, RoleName } from "../../foundation/theme";
import { withAlpha } from "../../foundation/theme";

/** The hub's namespace `md.comp.button-group`, camelCased. The registration
 * key IS the override address: `md.comp.buttonGroup.*`. */
export const BUTTON_GROUP_TOKEN_NAME = "buttonGroup";

/** The public `size` prop → the hub's size-set segment. */
export const BUTTON_GROUP_SIZE_TOKENS = {
  sm: "small",
  md: "medium",
} as const;

export type ButtonGroupSizeToken =
  (typeof BUTTON_GROUP_SIZE_TOKENS)[keyof typeof BUTTON_GROUP_SIZE_TOKENS];

/** One corner row of a connected set (`*.corner-size`). The value is the
 * resolved radius in pt (a live `md.sys.shape.corner.*` reference or the
 * container-relative `height / 2`). */
export interface ButtonGroupCornerTokenContract {
  readonly cornerSize: number;
}

/** One connected size set's PUBLIC contract (the hub's six rows). */
export interface ButtonGroupConnectedSizeTokenContract {
  readonly container: {
    readonly height: number;
    /** `container.shape = md.sys.shape.corner.full` → half the height. */
    readonly shape: number;
  };
  /** `between-space = 2dp` in every connected set. */
  readonly betweenSpace: number;
  /** `inner-corner.corner-size` at rest. */
  readonly innerCorner: ButtonGroupCornerTokenContract;
  /** `pressed.inner-corner.corner-size`. */
  readonly pressed: { readonly innerCorner: ButtonGroupCornerTokenContract };
  /** `selected.inner-corner.corner-size` ("50 percent"). */
  readonly selected: { readonly innerCorner: ButtonGroupCornerTokenContract };
}

/** One standard size set's PUBLIC contract: the pressed width rows applied by
 * `expandOnPress`. */
export interface ButtonGroupStandardSizeTokenContract {
  readonly pressed: {
    readonly item: {
      readonly width: {
        /** The spec's `15 percent`, stored as the expansion RATIO (0.15). */
        readonly multiplier: number;
        readonly motion: {
          readonly spring: {
            /** `md.sys.motion.spring.standard.fast.spatial.stiffness`. */
            readonly stiffness: number;
            /** `md.sys.motion.spring.standard.fast.spatial.damping` (fraction). */
            readonly damping: number;
          };
        };
      };
    };
  };
}

/** The projected color rows of one selection state. The label and icon keep
 * separate leaves (the replaced segmented set's `labelText.color` /
 * `icon.color` rows), even where they currently resolve to the same role. */
export interface ButtonGroupStateTokenContract {
  container: StaticColor | null;
  labelText: { color: StaticColor };
  icon: { color: StaticColor };
  stateLayer: StaticColor;
  disabled: {
    container: StaticColor | null;
    labelText: { color: StaticColor };
    icon: { color: StaticColor };
    contentOpacity: number;
  };
}

/** `md.comp.buttonGroup.*` — the Connected Button Group's PUBLIC value
 * contract, declared BEFORE the defaults. */
export interface ButtonGroupTokenContract {
  readonly connected: {
    readonly small: ButtonGroupConnectedSizeTokenContract;
    readonly medium: ButtonGroupConnectedSizeTokenContract;
  };
  readonly standard: {
    readonly small: ButtonGroupStandardSizeTokenContract;
    readonly medium: ButtonGroupStandardSizeTokenContract;
  };
  readonly selected: ButtonGroupStateTokenContract;
  readonly unselected: ButtonGroupStateTokenContract;
}

/** The hub's `disabled.label-text.opacity` / `disabled.with-icon.icon.opacity`
 * row (0.38) — the value the derived content color bakes in, and the value a
 * caller-owned icon element or `content` node fades at. */
const DISABLED_CONTENT_OPACITY = 0.38;

/** A color role reference (resolved in the reading scope). */
function colorRef(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role] as unknown as TokenNode<StaticColor>;
}

/** A `md.sys.shape.corner.*` reference in a resolved-radius slot. */
function cornerRef(corner: CornerToken): (md: BaseTheme) => TokenNode<number> {
  return (md) => md.sys.shape.corner[corner];
}

/** One connected size set (`md.comp.button-group.connected.<size>`). `full`
 * corners are container-relative, so they resolve to `height / 2`. */
function connectedSize(
  height: number,
  innerCorner: CornerToken,
  pressedInnerCorner: CornerToken,
): ComponentDefaults<ButtonGroupConnectedSizeTokenContract> {
  return {
    container: { height, shape: height / 2 },
    betweenSpace: 2,
    innerCorner: { cornerSize: cornerRef(innerCorner) },
    pressed: { innerCorner: { cornerSize: cornerRef(pressedInnerCorner) } },
    selected: { innerCorner: { cornerSize: height / 2 } },
  };
}

/** One standard size set's press-width rows
 * (`md.comp.button-group.standard.<size>.pressed.item.width.*`), referencing
 * the sys fast-spatial (standard scheme) spring row. */
function standardSize(): ComponentDefaults<ButtonGroupStandardSizeTokenContract> {
  return {
    pressed: {
      item: {
        width: {
          // The hub's LENGTH row `15 percent`; the renderer's share model
          // consumes the ratio (15 / 100).
          multiplier: 0.15,
          motion: {
            spring: {
              stiffness: (md) => md.sys.motion.spring.standard.fast.spatial.stiffness,
              damping: (md) => md.sys.motion.spring.standard.fast.spatial.damping,
            },
          },
        },
      },
    },
  };
}

/** `md.comp.buttonGroup.*` — the Connected Button Group's token definitions,
 * checked against the contract above. */
export const BUTTON_GROUP_TOKENS: ComponentDefaults<ButtonGroupTokenContract> = {
  connected: {
    // md.comp.button-group.connected.small.*
    small: connectedSize(40, "small", "extraSmall"),
    // md.comp.button-group.connected.medium.*
    medium: connectedSize(56, "small", "extraSmall"),
  },
  // The standard sets' pressed width interaction, opted into by expandOnPress.
  standard: {
    small: standardSize(),
    medium: standardSize(),
  },
  // PROJECTION of the replaced segmented-button set (the hub's Color section
  // publishes no button-group color rows — see the header).
  selected: {
    container: colorRef("secondaryContainer"),
    labelText: { color: colorRef("onSecondaryContainer") },
    icon: { color: colorRef("onSecondaryContainer") },
    // The layer rides the content color (every per-state row equals it).
    stateLayer: colorRef("onSecondaryContainer"),
    disabled: {
      // androidx: a selected segment keeps its fill at full opacity.
      container: derive((md) => withAlpha(md.sys.color.secondaryContainer(), 1)),
      labelText: {
        color: derive((md) => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      icon: {
        color: derive((md) => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      contentOpacity: DISABLED_CONTENT_OPACITY,
    },
  },
  unselected: {
    // No unselected container token — androidx draws Color.Transparent.
    container: null,
    labelText: { color: colorRef("onSurface") },
    icon: { color: colorRef("onSurface") },
    stateLayer: colorRef("onSurface"),
    disabled: {
      container: null,
      labelText: {
        color: derive((md) => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      icon: {
        color: derive((md) => withAlpha(md.sys.color.onSurface(), DISABLED_CONTENT_OPACITY)),
      },
      contentOpacity: DISABLED_CONTENT_OPACITY,
    },
  },
};
