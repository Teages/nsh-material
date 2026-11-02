/**
 * The Side sheet's component tokens — the hub's ONE set
 * `md.comp.sheet.side` (`comp.sheet.side.*`, 31 rows).
 *
 * The hub spells the namespace as nested segments (`md.comp.sheet.side`), so
 * the registration name is the two-segment string `"sheet.side"`
 * (`SIDE_SHEET_TOKEN_NAME`) — the same nested-namespace shape the bottom
 * sheet owns (`"sheet.bottom"` → `md.comp.sheet.bottom.*`). The legacy flat
 * `comp.side-sheet.*` namespace is gone.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surface`, resolved in the scope that reads the
 * sheet), every elevation row references `md.sys.elevation.level0|level1`, and
 * the headline's five TYPOGRAPHY columns reference
 * `md.sys.typescale.titleLarge.<field>` with `headline.type` DERIVED from
 * exactly those columns (`textStyleFromColumns`), so a column override and the
 * aggregate can never disagree. The two state-layer opacities reference the
 * sys `state.<state>.stateLayerOpacity` rows. Width height and corner rows are
 * the hub's LENGTH / SHAPE values (see below). Geometry that is NOT a token
 * row (the 400dp max width, paddings, action gaps, icon size, behavior/motion)
 * stays in ./tokens.json with its citations.
 *
 * ## Rows (the hub's table, multi-word ids camelCased)
 *
 *   docked.standard.container.{color,elevation}
 *   docked.modal.container.{color,elevation,shape}
 *   docked.container.{shape,width,height}
 *   docked.headline.{color,font,size,lineHeight,tracking,weight,type}
 *   docked.divider.color
 *   docked.action.<hover|focus|pressed>.labelText.color
 *   docked.action.<hover|focus|pressed>.stateLayer.{color,opacity}
 *   docked.focus.indicator.{color,thickness,outline.offset}
 *   detached.container.shape
 *   (ANDROIDX EXTENSION) docked.modal.scrim.{color,opacity}
 *
 * That is 29 of the hub's 31 rows; the two DEPRECATED rows
 * (`docked.container.color` and `docked.container.surface-tint-layer.color`)
 * are recorded in this header and the JSON provenance, never defined here —
 * the hub itself points callers at the `standard`/`modal` container rows.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/side-sheets/specs.md` snapshot
 * (2026-05-18: the single `md.comp.sheet.side` set, 31 rows, covering both
 * variants; the §Standard / §Modal measurement tables) and cross-checked
 * against androidx material3 (v0_11_0). The hub wins on conflicts; the deltas
 * are recorded here and in ./tokens.json:
 *
 * - **containers**: standard `surface` / level0, modal `surfaceContainerLow` /
 *   level1 (androidx `ModalBottomSheet`-style tonal surfaces; no
 *   surface-tint layer rows are applied — both are deprecated).
 * - **width / height / shape**: `docked.container.width` = 256dp,
 *   `docked.container.height` = 100 percent, `docked.container.shape` =
 *   `md.sys.shape.corner.none` (shared by the standard dock), and
 *   `docked.modal.container.shape` = `md.sys.shape.corner.large.start`.
 *   The repo's corner tokens are direction-agnostic (no `.start`/`.end`
 *   variants, unlike `.top`), so the `large` (16dp) corner is applied to the
 *   dock's physically LEADING corners — the hub's `.start` semantic under the
 *   LTR assumption recorded in ./tokens.json `behavior.rtl`.
 * - **headline**: `onSurfaceVariant` +
 *   `md.sys.typescale.titleLarge` (22/28, weight 400, tracking 0) via the five
 *   columns and the derived aggregate.
 * - **divider**: `outline` (`docked.divider.color`), CONSUMED by the opt-in
 *   `divider` prop, which draws the hub's conditional divider above the
 *   action row.
 * - **actions**: the hub publishes only interaction rows — hover/focus/pressed
 *   each carry `label-text.color` (primary) and
 *   `state-layer.{color,opacity}` (primary + the sys state opacity). Action
 *   buttons are hosted as the Button component's TEXT variant, which owns its
 *   own ink/hover/focus/disabled machinery, so these nine leaves are
 *   TRANSCRIBED-NOT-APPLIED here: the Button's tokens are the consumed ones.
 *   There is no rest `action.label-text.color` row in the hub set.
 * - **focus indicator**: `docked.focus.indicator.color` = secondary;
 *   `thickness` / `outline.offset` reference the sys focus-indicator rows.
 *   The pinned snapshots publish NO numeric values, so both resolve to the sys
 *   `null` defaults (a theme may assign them) and a null read means no ring.
 *   The renderer's focusable children (the close IconButton and the action
 *   Buttons) draw their OWN component focus styles, so the sheet's three
 *   leaves are TRANSCRIBED-NOT-APPLIED — no sheet-owned keyboard focus
 *   stop exists to carry them. (Hub naming: `focus-indicator.outer-offset`;
 *   the vendored sys tree models `focusIndicator.outerOffset`, the only
 *   published address — referenced, naming delta recorded.)
 * - **detached.container.shape** = `md.sys.shape.corner.large`: the hub
 *   publishes a DETACHED configuration the API does not offer (this component
 *   is docked/overlay only), so the leaf is transcribed-not-applied.
 * - **scrim**: the hub set has NO scrim rows. The modal scrim keeps the
 *   repository's androidx `ScrimDefaults` convention already used by
 *   dialog/bottom-sheet/navigation-drawer: `md.sys.color.scrim` @ 32%
 *   (`ScrimTokens.ContainerOpacity = 0.32f`). It is published under the
 *   component namespace as an ANDROIDX EXTENSION (`docked.modal.scrim.*`,
 *   the bottom-sheet precedent), so a theme can retune color and opacity.
 * - **no disabled rows**: the hub set defines none, and the hosted Buttons
 *   own their disabled treatment.
 *
 * ## Unconsumed rows (transcribed, NOT faked)
 *
 * These leaves exist on the resolver/override surface but no nsh channel reads
 * them in this renderer; they are listed here so the gap is explicit rather
 * than papered over (the action group LEFT this list — see the note after the
 * table):
 *
 *   docked.focus.indicator.*              no sheet-owned focusable element
 *   detached.container.shape              no detached configuration
 *
 * The ACTION group left that list when the host-action projection landed:
 * `docked.action.<state>.{labelText.color,stateLayer.*}` is projected into the
 * nested scope the hosted text Buttons resolve in
 * (../button/action-theme.ts), so the Button's own hover/focus/press machinery
 * paints the sheet's values (the set publishes no rest label row, so rest stays
 * the Button's text-variant color).
 *
 * Everything else is read by the renderer: `docked.{standard,modal}.container.color`
 * and `docked.headline.color`/`docked.headline.type` on the dock/Text
 * channels, `docked.container.{width,height,shape}` and
 * `docked.modal.container.{shape,elevation}` / `docked.standard.container.elevation`
 * on the dock's View style, `docked.modal.scrim.{color,opacity}` on the scrim
 * View, and `docked.headline.color` + `icon` on the header glyphs.
 *
 * ## Leaf contracts
 *
 * Colors are split by the nsh slot that consumes them. The standard/modal
 * container colors, the headline color and the scrim color are
 * `AnimatedColor`: every consumer is an animatable View `backgroundColor` (the
 * dock, the scrim) or a Text `color`. The header icon color, the action rows
 * and the divider/focus rows are `StaticColor`: the Icon paints through its
 * Canvas, and the action rows feed the text Button's `comp.button.*` values
 * (plain strings — Button's own content colors are `StaticColor`), while the
 * remaining rows stay plain strings on the resolver/probe surface.
 */

import type { TextStyle, ViewStyle } from "nsh";

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
  TypescaleRow,
} from "../../foundation/material-theme";
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom } from "../../foundation/theme";

/** The hub's nested namespace `md.comp.sheet.side` as the Registration key /
 * override address `comp.sheet.side` (the bottom sheet's `"sheet.bottom"`
 * precedent). */
export const SIDE_SHEET_TOKEN_NAME = "sheet.side";

/** The default dock width (`md.comp.sheet.side.docked.container.width`), shared
 * by the token default and the pure width helper so the value exists once. */
export const SIDE_SHEET_DEFAULT_WIDTH = 256;

/** The hub's five headline TYPOGRAPHY columns plus the derived aggregate
 * (`headline.type` = font + weight + size + tracking + line-height). */
export interface SideSheetHeadlineTokenContract {
  readonly color: AnimatedColor;
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  readonly type: TextStyle;
}

/** One action interaction row: the hub's `label-text.color` plus the two
 * `state-layer.*` leaves. CONSUMED: the action row projects them into the
 * hosted text Button's nested scope (../button/action-theme.ts). */
export interface SideSheetActionStateContract {
  readonly labelText: { readonly color: StaticColor };
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
}

/** The hub's `docked.focus.indicator.*` rows. `null` thickness/offset = the
 * pinned sys rows publish no value → no ring is drawn. */
export interface SideSheetFocusIndicatorContract {
  readonly color: StaticColor;
  readonly thickness: number | null;
  readonly outline: { readonly offset: number | null };
}

/** The Side sheet's PUBLIC value contract, declared BEFORE the defaults. */
export interface SideSheetTokenContract {
  readonly docked: {
    readonly container: {
      /** `md.sys.shape.corner.none` (the shared docked corner). */
      readonly shape: CornerToken;
      /** `docked.container.width` = 256dp. */
      readonly width: number;
      /** `docked.container.height` = 100 percent. */
      readonly height: NonNullable<ViewStyle["height"]>;
    };
    readonly standard: {
      readonly container: { readonly color: AnimatedColor; readonly elevation: ElevationRow };
    };
    readonly modal: {
      readonly container: {
        readonly color: AnimatedColor;
        readonly elevation: ElevationRow;
        /** `md.sys.shape.corner.large.start` — the leading 16dp corners. */
        readonly shape: CornerToken;
      };
      /** ANDROIDX EXTENSION: no hub scrim rows (see the header). */
      readonly scrim: { readonly color: StaticColor; readonly opacity: number };
    };
    readonly headline: SideSheetHeadlineTokenContract;
    /** Consumed by the opt-in `divider` prop (the action-row separator). */
    readonly divider: { readonly color: StaticColor };
    /** CONSUMED through the action-row projection (../button/action-theme.ts):
     * the hosted text Button chooses the state, these rows supply its values.
     * No rest row exists in the hub set, so nothing is projected at rest. */
    readonly action: {
      readonly hover: SideSheetActionStateContract;
      readonly focus: SideSheetActionStateContract;
      readonly pressed: SideSheetActionStateContract;
    };
    /** Transcribed-not-applied: no sheet-owned keyboard focus stop. */
    readonly focus: { readonly indicator: SideSheetFocusIndicatorContract };
  };
  /** Transcribed-not-applied: the API offers no detached configuration. */
  readonly detached: { readonly container: { readonly shape: CornerToken } };
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`) —
 * the STATIC slot contract (label/icon/outline channels). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color role reference landing in an animated View/Text slot
 * (`backgroundColor` of the dock/scrim, the headline Text's `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a runtime role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The headline's columns as token DEFAULTS (references) over the sys row. */
function headlineColumns(role: TypeRole): ComponentDefaults<Omit<SideSheetHeadlineTokenContract, "type" | "color">> {
  return {
    font: (md) => typescaleRow(md, role).font,
    size: (md) => typescaleRow(md, role).size,
    lineHeight: (md) => typescaleRow(md, role).lineHeight,
    tracking: (md) => typescaleRow(md, role).tracking,
    weight: (md) => typescaleRow(md, role).weight,
  };
}

/** The headline's type role (`docked.headline.*` = md.sys.typescale.title-large). */
const HEADLINE_ROLE: TypeRole = "titleLarge";

/** One action interaction row: the hub's label-text color plus the state-layer
 * color and its sys opacity row (all primary). */
function actionState(kind: "hover" | "focus" | "pressed"): ComponentDefaults<SideSheetActionStateContract> {
  return {
    labelText: { color: colorRef("primary") },
    stateLayer: {
      color: colorRef("primary"),
      opacity: (md) => md.sys.state[kind].stateLayerOpacity,
    },
  };
}

/** The hub's `focus.indicator.*` rows (color + the two sys null rows). */
function focusIndicator(): ComponentDefaults<SideSheetFocusIndicatorContract> {
  return {
    color: colorRef("secondary"),
    // The pinned snapshots publish no numeric values: the sys rows are
    // addressable null defaults (a theme may assign them).
    thickness: (md) => md.sys.state.focusIndicator.thickness,
    outline: { offset: (md) => md.sys.state.focusIndicator.outerOffset },
  };
}

/** `md.comp.sheet.side.*` — the Side sheet's token definitions, checked
 * against the contract above. */
export const SIDE_SHEET_TOKENS: ComponentDefaults<SideSheetTokenContract> = {
  docked: {
    container: {
      // md.comp.sheet.side.docked.container.shape = md.sys.shape.corner.none.
      // A CornerToken (not a number) so the renderer resolves the corner
      // against the dock width, like the modal row below.
      shape: "none",
      // md.comp.sheet.side.docked.container.width = 256dp.
      width: SIDE_SHEET_DEFAULT_WIDTH,
      // md.comp.sheet.side.docked.container.height = 100 percent.
      height: "100%",
    },
    standard: {
      container: {
        // docked.standard.container.color = surface.
        color: animatedColorRef("surface"),
        // docked.standard.container.elevation = md.sys.elevation.level0.
        elevation: (md) => md.sys.elevation.level0,
      },
    },
    modal: {
      container: {
        // docked.modal.container.color = surface-container-low.
        color: animatedColorRef("surfaceContainerLow"),
        // docked.modal.container.elevation = md.sys.elevation.level1.
        elevation: (md) => md.sys.elevation.level1,
        // docked.modal.container.shape = md.sys.shape.corner.large.start —
        // the repo's tokens have no `.start` axis, so the `large` corner is
        // applied to the physically leading corners (LTR; JSON behavior.rtl).
        shape: "large",
      },
      // ANDROIDX EXTENSION: no hub scrim rows; androidx ScrimDefaults applies
      // md.sys.color.scrim at ScrimTokens.ContainerOpacity (0.32). Split into
      // color + opacity leaves so a theme can retune either.
      scrim: {
        color: colorRef("scrim"),
        opacity: 0.32,
      },
    },
    headline: {
      // docked.headline.color = on-surface-variant.
      color: animatedColorRef("onSurfaceVariant"),
      ...headlineColumns(HEADLINE_ROLE),
      // docked.headline.type = the TYPOGRAPHY row composed from EXACTLY the
      // five columns above.
      type: derive((md, comp) => {
        const cols = comp as unknown as { docked: { headline: TypeColumnNodes } };
        return textStyleFromColumns(typeStyleFrom(md, HEADLINE_ROLE), cols.docked.headline);
      }),
    },
    // docked.divider.color = outline. Static; consumed by the opt-in
    // `divider` prop (the hub's conditional separator above the actions).
    divider: { color: colorRef("outline") },
    // docked.action.<state>.{label-text.color,state-layer.color,state-layer.opacity}
    // = primary + the sys state opacities. CONSUMED by the action row's nested
    // scope (../button/action-theme.ts): the hosted text Button paints these
    // rows through its own hover/focus/press machinery.
    action: {
      hover: actionState("hover"),
      focus: actionState("focus"),
      pressed: actionState("pressed"),
    },
    focus: { indicator: focusIndicator() },
  },
  // md.comp.sheet.side.detached.container.shape = md.sys.shape.corner.large.
  // Unconsumed: the API offers no detached configuration.
  detached: { container: { shape: "large" } },
};
