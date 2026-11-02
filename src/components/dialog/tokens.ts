/**
 * The Dialog family's component tokens — the hub's TWO dialog token sets:
 * `md.comp.dialog` (the Basic set, 45 tokens) → `comp.dialog.*` and
 * `md.comp.full-screen-dialog` (the Full-screen set, 56 tokens) →
 * `comp.fullScreenDialog.*`. The hub ships them as separate component SETS (not variants
 * of one namespace), so each is its own registration name / override address
 * (`DIALOG_TOKEN_NAME` / `FULL_SCREEN_DIALOG_TOKEN_NAME`) and each renderer
 * (`Dialog` / `FullScreenDialog`) reads its own tree. The legacy nested
 * `comp.dialog.fullScreen.*` block and the flat `container`/`headline`/`icon`/
 * `action.label`/`divider`/`scrim` rows are gone.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surfaceContainerHigh`, resolved in the scope that
 * reads the dialog), every elevation row references
 * `md.sys.elevation.level0|level2|level3`, and every typescale row is the hub's
 * five TYPOGRAPHY columns referencing `md.sys.typescale.<role>.<field>` with
 * the `type` aggregate DERIVED from exactly those columns
 * (`textStyleFromColumns`), so a column override and the aggregate can never
 * disagree. Every state-layer opacity references the sys
 * `state.<state>.stateLayerOpacity` row. The remaining rows are the hub's
 * LENGTH / SHAPE values. Measurements that are NOT token rows (the 280/560dp
 * width bounds, the 24dp padding, the alignment rows, the action gaps, the
 * row gap, the full-screen header inset/content padding) stay in ./tokens.json
 * with their citations.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 * Basic — `comp.dialog.*` (37 of the hub's 45 rows)
 *   container.{color,elevation,shape}
 *   withIcon.icon.{size,color}
 *   headline.{color,font,size,lineHeight,tracking,weight,type}
 *   supportingText.{color,font,size,lineHeight,tracking,weight,type}
 *   action.labelText.{color,font,size,lineHeight,tracking,weight,type}
 *   action.<hover|focus|pressed>.{labelText.color,stateLayer.color,stateLayer.opacity}
 *   withDivider.divider.{color,height}
 *   (ANDROIDX EXTENSION) scrim.{color,opacity}
 *
 * Full screen — `comp.fullScreenDialog.*` (35 of the hub's 56 rows)
 *   container.{color,elevation,shape}
 *   header.container.{height,color,elevation}
 *   header.onScroll.container.{color,elevation}
 *   header.icon.{color,size}
 *   header.headline.{color,font,size,lineHeight,tracking,weight,type}
 *   header.action.labelText.{color,font,size,lineHeight,tracking,weight,type}
 *   header.action.<hover|focus|pressed>.{labelText.color,stateLayer.color,stateLayer.opacity}
 *   withDivider.divider.{color,height}
 *
 * The rows NOT defined here are recorded in ./tokens.json `deprecated`
 * (transcribed, never applied) and `fullScreen.actionBarBugRows`:
 *
 *   basic:       container.surface-tint-layer.color (deprecated tint layer),
 *                subhead.* (7 deprecated rows — the headline rows replace
 *                them), with-divider.divider.* (deprecated nested rows; see
 *                the redirect below — they ARE applied as the replacement)
 *   full screen: header.container.surface-tint-layer.color (deprecated),
 *                with-divider.divider.* (deprecated redirect, applied),
 *                action-bar.* (20 rows the hub itself annotates
 *                "Bug: should not have been created")
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `docs/components/dialogs/specs.md` snapshot
 * (2026-05-18: the `md.comp.dialog` set, 45 rows, and the
 * `md.comp.full-screen-dialog` set, 56 rows, plus the two Measurements
 * tables) and cross-checked against androidx material3 `AlertDialog.kt` +
 * `tokens/DialogTokens.kt` (v0_210) + `Scrim.kt` / `tokens/ScrimTokens.kt`.
 * The hub wins on conflicts; the deltas are recorded here and in
 * ./tokens.json:
 *
 * - **container**: `surfaceContainerHigh` @ `md.sys.elevation.level3` @
 *   `md.sys.shape.corner.extraLarge` — androidx `DialogTokens.ContainerColor`
 *   / `ContainerElevation` / `ContainerShape` agree. androidx
 *   `AlertDialogDefaults.TonalElevation` is 0.dp: the tonal color row carries
 *   the tint (the deprecated surface-tint layer is not applied), the level-3
 *   row carries the shadow.
 * - **headline / supporting text / icon / action label**: `onSurface` /
 *   `onSurfaceVariant` / `secondary` / `primary`, typescales
 *   headline-small / body-medium / label-large. androidx agrees on every row
 *   (`HeadlineColor`, `SupportingTextColor`, `IconColor`,
 *   `ActionLabelTextColor` + the matching Font rows), with one note: androidx
 *   remarks that the hosted TextButtons use their OWN variant content color.
 *   The actions here ARE `Button variant="text"` (see `./index.tsx`) — one
 *   renderer, no second button — and the action row hands that renderer the
 *   dialog's own rows: ONE nested `MaterialThemeProvider` around the actions
 *   assigns `comp.button.text.*` (rest + the three interaction rows) and
 *   `comp.button.small.labelText` (the action typography) from
 *   `action.labelText.*` / `action.<state>.*`
 *   (../button/action-theme.ts). The labels are therefore the DIALOG's rows,
 *   consumed through the Button's normal state machine, and an app override of
 *   either layer reaches the real Text.
 * - **action interaction rows**: hover/focus/pressed each carry
 *   `label-text.color` = primary and `state-layer.{color,opacity}` = primary
 *   at the matching `md.sys.state.<state>.state-layer-opacity`. The label
 *   stays primary in every state. CONSUMED through that same projection: the
 *   Button chooses the state, the dialog's row supplies the values.
 * - **divider**: the nested `with-divider.divider.color` rows name `outline`
 *   (basic) / `surfaceVariant` (full screen) and are annotated "Depcrecating
 *   all divider tokens nested across components. Please use the standalone
 *   divider component token md.comp.divider.color as a replacement" — the
 *   redirect is APPLIED (`md.comp.divider.color` = `outlineVariant`, androidx
 *   `DividerTokens.Color` agrees), exactly like ./tabs, ./menu and ./date-picker.
 *   The raw deprecated values are transcribed in ./tokens.json `deprecated`.
 * - **scrim**: NEITHER hub set publishes a scrim row (the `md.comp.dialog`
 *   set's 45 rows cover container/action/icon/headline/supporting-text/
 *   divider/subhead only; the full-screen set is not a modal overlay). The
 *   scrim is the repository's androidx extension, the bottom-sheet /
 *   side-sheet precedent: `ScrimTokens.ContainerColor` = `md.sys.color.scrim`
 *   at `ScrimTokens.ContainerOpacity` = 0.32, published as two leaves so a
 *   theme can retune either.
 * - **full screen**: container/header `surface` @ level0 @ corner none
 *   (the measurements' "Container shape | 0dp corner radius"), 56dp header,
 *   headline title-large `onSurface`, close icon `onSurface` @ 24dp, header
 *   action label-large `primary` with its own hover/focus/pressed `primary`
 *   layers, header on-scroll container `surfaceContainer` @ level2. The
 *   on-scroll rows have no channel (no scroll signal in this API) and are
 *   transcribed-not-applied. The action-bar rows carry the hub's own
 *   "Bug: should not have been created" annotation and are recorded, never
 *   tokenized — the header carries the action.
 * - **focus indicator**: NEITHER dialog set publishes a `focus.indicator.*`
 *   row, and the dialogs own no focusable surface element — their focusable
 *   children are the hosted Buttons (`./button`), which draw their own focus
 *   styles. No component row is invented here; the sys
 *   `md.sys.state.focusIndicator.{thickness,outerOffset}` addresses stay
 *   available to a theme (./tokens.json `notExposed.focusIndicator`).
 *
 * ## Unconsumed rows (transcribed, NOT faked)
 *
 * These leaves exist on the resolver/override surface but no nsh channel reads
 * them in this renderer:
 *
 *   fullScreenDialog header.onScroll.container.*   no scroll signal in the API
 *
 * The action groups LEFT this list when the host-action projection landed:
 * `dialog.action.*` and `fullScreenDialog.header.action.labelText.*` /
 * `header.action.<state>.*` are read into the nested scope the hosted text
 * Buttons resolve in (../button/action-theme.ts), so their label colors, state
 * layers and typography reach the real labels. Disabled action colors are
 * deliberately NOT projected — neither set publishes an action disabled row.
 *
 * Everything else is read where its channel lives: `container.color` on the
 * card/surface View `backgroundColor`, `container.elevation` on its
 * `boxShadow`, `container.shape` through `cornerRadius`, `headline.color` /
 * `headline.type` and `supportingText.color` / `supportingText.type` on the
 * Text nodes, `withIcon.icon.{color,size}` on the Canvas `Icon`,
 * `withDivider.divider.{color,height}` on the rule View,
 * `scrim.{color,opacity}` through `withAlpha` on the overlay View, and the
 * full-screen `header.container.{height,color,elevation}` /
 * `header.icon.{color,size}` / `header.headline.{color,type}` on the header.
 *
 * ## Leaf contracts
 *
 * `DialogTokenContract` / `FullScreenDialogTokenContract` below (declared
 * BEFORE the defaults) are the per-leaf slot classifications. Colors that land
 * in an animatable View `backgroundColor` or a Text `color` are `AnimatedColor`;
 * the ones a static channel reads (the Icon's Canvas paint, the scrim color
 * composed through `withAlpha`, the transcribed action rows) are `StaticColor`.
 */

import type { TextStyle } from "nsh";

import { derive, textStyleFromColumns } from "../../foundation/component-tokens";
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from "../../foundation/component-tokens";
import type {
  BaseTheme,
  ElevationRow,
  TokenNode,
  TypescaleRow,
} from "../../foundation/material-theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";

/** The basic set's registration name / override address: `comp.dialog.*`
 * (`md.comp.dialog`). */
export const DIALOG_TOKEN_NAME = "dialog";

/** The full-screen set's registration name / override address:
 * `comp.fullScreenDialog.*` (`md.comp.full-screen-dialog`; the hub's
 * hyphenated multi-word namespace camelCased, the `outlinedSegmentedButton`
 * precedent). */
export const FULL_SCREEN_DIALOG_TOKEN_NAME = "fullScreenDialog";

/** The scrim's androidx opacity (`ScrimTokens.ContainerOpacity` = 0.32f) —
 * published as a leaf so a theme can retune it (no hub row exists). */
const SCRIM_OPACITY = 0.32;

/** The hub's five TYPOGRAPHY columns plus the aggregate they define. */
export interface DialogTypeRowTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** One action interaction row: the hub's `label-text.color` plus the two
 * `state-layer.*` leaves. CONSUMED through the action-row projection
 * (../button/action-theme.ts): the hosted text Button selects the state, these
 * rows supply its values. */
export interface DialogActionStateTokenContract {
  readonly labelText: { readonly color: StaticColor };
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
}

/** One action row: the label typography/color plus the three interaction
 * states (all transcribed-not-applied; see the header). */
export interface DialogActionTokenContract {
  readonly labelText: DialogTypeRowTokenContract & { readonly color: StaticColor };
  readonly hover: DialogActionStateTokenContract;
  readonly focus: DialogActionStateTokenContract;
  readonly pressed: DialogActionStateTokenContract;
}

/** `container.{color,elevation,shape}` — the card's / surface's View slot. */
export interface DialogContainerTokenContract {
  /** The View's `backgroundColor` (animated). */
  readonly color: AnimatedColor;
  /** `md.sys.elevation.level*` — consumed through `boxShadow`. */
  readonly elevation: ElevationRow;
  /** `md.sys.shape.corner.*` — resolved by `cornerRadius`. */
  readonly shape: CornerToken;
}

/** `with-divider.divider.*` — the rule View's fill and thickness. The hub's
 * nested rows are deprecated; the `md.comp.divider` redirect is applied (see
 * the header) and the deprecated raw values stay in ./tokens.json. */
export interface DialogDividerTokenContract {
  /** The rule View's `backgroundColor` (animated). */
  readonly color: AnimatedColor;
  readonly height: number;
}

/** `md.comp.dialog.*` — the Basic dialog's PUBLIC value contract, declared
 * BEFORE the defaults. */
export interface DialogTokenContract {
  readonly container: DialogContainerTokenContract;
  readonly withIcon: {
    readonly icon: {
      readonly size: number;
      /** The named Icon's Canvas paint. */
      readonly color: StaticColor;
    };
  };
  readonly headline: DialogTypeRowTokenContract & { readonly color: AnimatedColor };
  readonly supportingText: DialogTypeRowTokenContract & { readonly color: AnimatedColor };
  readonly action: DialogActionTokenContract;
  readonly withDivider: { readonly divider: DialogDividerTokenContract };
  /** ANDROIDX EXTENSION: no hub scrim rows exist (see the header). */
  readonly scrim: {
    /** The scrim role, composed with `opacity` through `withAlpha` at read
     * time — a static string channel. */
    readonly color: StaticColor;
    readonly opacity: number;
  };
}

/** `md.comp.full-screen-dialog.*` — the Full-screen dialog's PUBLIC value
 * contract. */
export interface FullScreenDialogTokenContract {
  readonly container: DialogContainerTokenContract;
  readonly header: {
    readonly container: {
      readonly height: number;
      /** The header bar's View `backgroundColor` (animated). */
      readonly color: AnimatedColor;
      /** `md.sys.elevation.level0` — read through `boxShadow` (no shadow). */
      readonly elevation: ElevationRow;
    };
    /** The scrolled variant of the header. No channel: the API has no scroll
     * signal, so these two rows are transcribed-not-applied. */
    readonly onScroll: {
      readonly container: {
        readonly color: AnimatedColor;
        readonly elevation: ElevationRow;
      };
    };
    readonly icon: {
      /** The close Icon's Canvas paint. */
      readonly color: StaticColor;
      readonly size: number;
    };
    readonly headline: DialogTypeRowTokenContract & { readonly color: AnimatedColor };
    readonly action: DialogActionTokenContract;
  };
  readonly withDivider: { readonly divider: DialogDividerTokenContract };
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`) —
 * the STATIC slot contract (Icon paint, `withAlpha`, the transcribed rows). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color role reference landing in an animated View/Text slot (the card /
 * surface / header `backgroundColor`, a Text `color`, the divider rule). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a runtime role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree (its path differs per set:
 * `headline`, `supportingText`, `action.labelText`, …). */
function typescaleColumns(
  role: TypeRole,
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
) {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  };
}

/** The column pickers: one per hub typography row, addressing the row inside
 * the component tree the aggregate is derived in. */
const HEADLINE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { headline: TypeColumnNodes }).headline;
const SUPPORTING_TEXT_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { supportingText: TypeColumnNodes }).supportingText;
const ACTION_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { action: { labelText: TypeColumnNodes } }).action.labelText;
const FULL_SCREEN_HEADLINE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { header: { headline: TypeColumnNodes } }).header.headline;
const FULL_SCREEN_ACTION_LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { header: { action: { labelText: TypeColumnNodes } } }).header.action
    .labelText;

/** One action interaction row (`action.<state>.*`): primary label + primary
 * state layer at the sys state opacity — the values the action-row projection
 * feeds the hosted text Button. */
function actionState(
  kind: "hover" | "focus" | "pressed",
): ComponentDefaults<DialogActionStateTokenContract> {
  return {
    labelText: { color: colorRef("primary") },
    stateLayer: {
      color: colorRef("primary"),
      opacity: (md) => md.sys.state[kind].stateLayerOpacity,
    },
  };
}

/** One action group: the label-large TYPOGRAPHY row + its color, then the
 * three interaction rows. */
function actionTokens(
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
): ComponentDefaults<DialogActionTokenContract> {
  return {
    // action.label-text.color = primary.
    labelText: { color: colorRef("primary"), ...typescaleColumns("labelLarge", pick) },
    hover: actionState("hover"),
    focus: actionState("focus"),
    pressed: actionState("pressed"),
  };
}

/** `with-divider.divider.*`: the deprecated nested rows redirect to
 * `md.comp.divider.color` = outline-variant (androidx `DividerTokens.Color`
 * agrees) at the standalone 1dp thickness — the redirect applied. */
function dividerTokens(): { withDivider: ComponentDefaults<{
  divider: DialogDividerTokenContract;
}> } {
  return { withDivider: { divider: { color: animatedColorRef("outlineVariant"), height: 1 } } };
}

/** `md.comp.dialog.*` — the Basic dialog's token definitions, CHECKED against
 * the contract above. */
export const DIALOG_TOKENS: ComponentDefaults<DialogTokenContract> = {
  container: {
    // md.comp.dialog.container.color = surface-container-high.
    color: animatedColorRef("surfaceContainerHigh"),
    // md.comp.dialog.container.elevation = md.sys.elevation.level3.
    elevation: (md) => md.sys.elevation.level3,
    // md.comp.dialog.container.shape = md.sys.shape.corner.extra-large.
    shape: "extraLarge",
  },
  withIcon: {
    icon: {
      // md.comp.dialog.with-icon.icon.size = 24dp (the measurements' 'Icon
      // size | 24dp' row agrees).
      size: 24,
      // md.comp.dialog.with-icon.icon.color = secondary.
      color: colorRef("secondary"),
    },
  },
  headline: {
    // md.comp.dialog.headline.color = on-surface.
    color: animatedColorRef("onSurface"),
    // md.comp.dialog.headline.* = md.sys.typescale.headline-small.
    ...typescaleColumns("headlineSmall", HEADLINE_COLUMNS),
  },
  supportingText: {
    // md.comp.dialog.supporting-text.color = on-surface-variant.
    color: animatedColorRef("onSurfaceVariant"),
    // md.comp.dialog.supporting-text.* = md.sys.typescale.body-medium.
    ...typescaleColumns("bodyMedium", SUPPORTING_TEXT_COLUMNS),
  },
  // md.comp.dialog.action.* — label-large primary + the three interaction
  // rows (primary label, primary layer at the sys opacities).
  action: actionTokens(ACTION_LABEL_COLUMNS),
  ...dividerTokens(),
  // The dialog sets publish no scrim rows; androidx ScrimTokens pins
  // md.sys.color.scrim at ContainerOpacity 0.32 (the R9a drawer ruling).
  scrim: {
    color: colorRef("scrim"),
    opacity: SCRIM_OPACITY,
  },
};

/** `md.comp.full-screen-dialog.*` — the Full-screen dialog's token
 * definitions, CHECKED against the contract above. */
export const FULL_SCREEN_DIALOG_TOKENS: ComponentDefaults<FullScreenDialogTokenContract> = {
  container: {
    // md.comp.full-screen-dialog.container.color = surface.
    color: animatedColorRef("surface"),
    // md.comp.full-screen-dialog.container.elevation = md.sys.elevation.level0.
    elevation: (md) => md.sys.elevation.level0,
    // md.comp.full-screen-dialog.container.shape = md.sys.shape.corner.none
    // (the measurements' 'Container shape | 0dp corner radius').
    shape: "none",
  },
  header: {
    container: {
      // md.comp.full-screen-dialog.header.container.height = 56dp.
      height: 56,
      // md.comp.full-screen-dialog.header.container.color = surface.
      color: animatedColorRef("surface"),
      // md.comp.full-screen-dialog.header.container.elevation =
      // md.sys.elevation.level0.
      elevation: (md) => md.sys.elevation.level0,
    },
    onScroll: {
      container: {
        // md.comp.full-screen-dialog.header.on-scroll.container.color =
        // surface-container. No scroll signal in the API → transcribed.
        color: animatedColorRef("surfaceContainer"),
        // md.comp.full-screen-dialog.header.on-scroll.container.elevation =
        // md.sys.elevation.level2. Same gap → transcribed.
        elevation: (md) => md.sys.elevation.level2,
      },
    },
    icon: {
      // md.comp.full-screen-dialog.header.icon.color = on-surface.
      color: colorRef("onSurface"),
      // md.comp.full-screen-dialog.header.icon.size = 24dp.
      size: 24,
    },
    headline: {
      // md.comp.full-screen-dialog.header.headline.color = on-surface.
      color: animatedColorRef("onSurface"),
      // md.comp.full-screen-dialog.header.headline.* =
      // md.sys.typescale.title-large.
      ...typescaleColumns("titleLarge", FULL_SCREEN_HEADLINE_COLUMNS),
    },
    // md.comp.full-screen-dialog.header.action.* — label-large primary + the
    // three interaction rows (unconsumed: the header Button owns them).
    action: actionTokens(FULL_SCREEN_ACTION_LABEL_COLUMNS),
  },
  ...dividerTokens(),
};
