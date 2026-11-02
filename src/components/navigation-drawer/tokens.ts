/**
 * The Navigation drawer's component tokens — the hub's one
 * `md.comp.navigation-drawer` set (67 rows), namespace
 * `comp.navigationDrawer.*`.
 *
 * The hub ships the drawer as ONE set, "Navigation drawers (baseline)"
 * (`md.comp.navigation-drawer`). The multi-word id is camelCased exactly like
 * `nav-bar`/`nav-rail`: `md.comp.navigation-drawer` → `comp.navigationDrawer`,
 * and `NAVIGATION_DRAWER_TOKEN_NAME` is the registration key / override
 * address. Every row keeps the hub's OWN name (only the hyphenated segments
 * are camelCased: `label-text` → `labelText`, `state-layer` →
 * `stateLayer`, `active-indicator` → `activeIndicator`,
 * `large-badge-label` → `largeBadgeLabel`).
 *
 * ## The hub's variant note (recorded, not silently dropped)
 *
 * The hub marks this set "For the baseline navigation drawer. For expressive,
 * use the expanded nav rail instead `md.comp.nav-rail.expanded`." The
 * Expressive replacement belongs to `../navigation-rail` (already migrated);
 * this family IS the baseline drawer, so the baseline rows below are the
 * pinned spec for the component and are applied as written.
 *
 * ## Rows (the hub's tables, multi-word ids camelCased)
 *
 *   container.{width,height,shape}
 *   standard.container.{color,elevation}
 *   modal.container.{color,elevation}
 *   icon.size
 *   activeIndicator.{color,height,width,shape}
 *   labelText.{font,size,lineHeight,tracking,weight,type}
 *   active.labelText.{color,weight}
 *   inactive.labelText.color
 *   active.icon.color
 *   inactive.icon.color
 *   active.<hover|focus|pressed>.stateLayer.color
 *   inactive.<hover|focus|pressed>.stateLayer.color
 *   <hover|focus|pressed>.stateLayer.opacity
 *   focus.indicator.{color,thickness,offset}
 *   headline.color
 *   headline.{font,size,lineHeight,tracking,weight,type}
 *
 * (ANDROIDX EXTENSION) scrim.{color,opacity} — the hub's own scrim rows are
 * DEPRECATED (a raw `md.ref.palette.neutral-variant20` @ 0.4), so the applied
 * scrim is androidx `ScrimDefaults` (`md.sys.color.scrim` @ 0.32), published
 * here as the explicit extension so a theme can retune it.
 *
 * The rows NOT defined here are recorded in ./tokens.json:
 *
 * - `container.color`, `container.surface-tint-layer.color`, `divider.color`
 *   and the two `scrim.*` rows are marked DEPRECATED by the hub (each has a
 *   live replacement) → recorded in this header / ./tokens.json provenance
 *   (never applied).
 * - `large-badge-label.*` (7 rows) and `bottom.container.shape` have no slot
 *   in this API. The 12 `active|inactive.<state>.{label-text,icon}.color`
 *   content-darkening rows ARE live component tokens, consumed by the item's
 *   own hover/focus/press state (pressed > focus > hover > rest).
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/navigation-drawer/specs.md` snapshot
 * 2026-05-18 (the one `md.comp.navigation-drawer` set, 67 rows) and
 * cross-checked against androidx material3 `NavigationDrawer.kt`
 * (`DrawerDefaults`, `ModalDrawerSheet`, `DismissibleDrawerSheet`,
 * `PermanentDrawerSheet`, `NavigationDrawerItem`) plus
 * `tokens/NavigationDrawerTokens.kt` / `tokens/ScrimTokens.kt` (v0_11_0). The
 * hub wins on conflicts; the androidx deltas are recorded in this header and in
 * ./tokens.json.
 *
 * - **containers**: the standard sheet is `surface` at `level0`, the modal
 *   sheet `surfaceContainerLow` at `level1` (androidx's `ModalDrawerElevation`
 *   is Level0 — hub applied, delta in ./tokens.json). Width 360dp, height
 *   "100 percent", both sheets rounding their END corners at `large` (16; the
 *   hub's `corner.large.end` is not a separate sys corner role, so the
 *   published `large` radius is applied to the end corners as per-corner
 *   radii).
 * - **item content**: active icon + label `onSecondaryContainer` (this
 *   family's cross-family ruling — the drawer's active label rides the
 *   indicator's content color, not the rail's `secondary`), inactive
 *   `onSurfaceVariant`.
 * - **indicator**: `secondaryContainer`, 336×56 (the item row IS the pill),
 *   `corner.full` (28 at the 56dp height).
 * - **state layers**: active rows `onSecondaryContainer`; inactive
 *   hover/focus `onSurface` (the drawer's own rows). The inactive PRESSED
 *   row is the R9a ruling recorded in ./tokens.json
 *   (`drawerRulings.inactivePressedLayer`): the hub table says
 *   `onSecondaryContainer` while its hover/focus siblings say `onSurface`
 *   and androidx is silent — applied as written. The three opacities are
 *   published ONCE at the hub's own set-root rows
 *   (`<hover|focus|pressed>.stateLayer.opacity`) because the hub prints them
 *   once for both selection states.
 * - **label typography**: `label-text.*` = `md.sys.typescale.label-large`
 *   (the five columns plus the derived `type` aggregate); the selected label
 *   additionally reads `active.label-text.weight` =
 *   `label-large.weight.prominent` (the sys emphasized weight, 700 — the
 *   baseline column is 500).
 * - **headline**: `onSurfaceVariant`, `md.sys.typescale.title-small`.
 * - **focus indicator**: `secondary`, plus the hub's `thickness` /
 *   `outline.offset` rows referencing `md.sys.state.focus-indicator.*`, whose
 *   numeric values are absent from both pinned snapshots — they stay
 *   addressable `null` rows (no ring by default; a theme assignment is
 *   consumed through `drawerFocusIndicator`).
 *
 * ## Leaf contracts
 *
 * The two container fills, the headline and every item label land in
 * animatable View/Text color slots (`AnimatedColor`). The indicator fill, the
 * icons (a Canvas paint), every state-layer color (the `blend`/`withAlpha`
 * inputs and the native ripple ink), the scrim color and the focus color all
 * have static consumers, so they stay `StaticColor`. Geometry rows are plain
 * numbers (the sheet height is the hub's length string), `shape` rows are
 * `md.sys.shape.corner.*` `CornerToken`s (or `"full"` where the radius is
 * container-relative), and both elevations are the nsh `ElevationRow`.
 */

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
import type { CornerToken, RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom } from "../../foundation/theme";
import type { TextStyle, ViewStyle } from "nsh";

/** The hub's namespace `md.comp.navigation-drawer`, camelCased. The
 * registration key IS the override address:
 * `md.comp.navigationDrawer.*`. */
export const NAVIGATION_DRAWER_TOKEN_NAME = "navigationDrawer";

/** One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text. */
export interface NavigationDrawerLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle;
}

/** The hub's set-root interaction-state opacity row
 * (`<state>.state-layer.opacity`): printed ONCE for both selection states. */
export interface NavigationDrawerStateLayerTokenContract {
  readonly stateLayer: {
    /** The sys `state.<state>.stateLayerOpacity` row. */
    readonly opacity: number;
  };
}

/** One interaction row's state-layer color (`<selection>.<state>
 * .state-layer.color`). Static: the hover/focus `blend`/`withAlpha` inputs
 * and the pressed ripple ink. */
export interface NavigationDrawerStateLayerColorTokenContract {
  readonly stateLayer: { readonly color: StaticColor };
}

/** One interaction row of one selection state: its state layer PLUS the
 * hub's content-darkening rows (`<state>.{icon,label-text}.color`). The
 * content rows are live leaves the item consumes by tracking its own
 * hover/focus/press state (the RichTooltip action precedent), not deprecated
 * baseline rows. */
export interface NavigationDrawerInteractionRowTokenContract
  extends NavigationDrawerStateLayerColorTokenContract {
  /** Static: the Icon paint for this interaction state. */
  readonly icon: { readonly color: StaticColor };
  /** Animatable: the Text `color` for this interaction state. */
  readonly labelText: { readonly color: AnimatedColor };
}

/** The three interaction rows of one selection state (colors — the
 * opacities live at the set-root rows above). */
export interface NavigationDrawerInteractionTokenContract {
  readonly hover: NavigationDrawerInteractionRowTokenContract;
  readonly focus: NavigationDrawerInteractionRowTokenContract;
  readonly pressed: NavigationDrawerInteractionRowTokenContract;
}

/** One sheet surface: its fill row and its published elevation row. */
export interface NavigationDrawerContainerSetTokenContract {
  readonly color: AnimatedColor;
  readonly elevation: ElevationRow;
}

/** The hub's `focus.indicator.*` ring. `null` thickness/offset = the
 * unpublished sys rows (no ring drawn); a theme assignment is consumed. */
export interface NavigationDrawerFocusIndicatorTokenContract {
  readonly color: StaticColor;
  readonly thickness: number | null;
  readonly offset: number | null;
}

/** `md.comp.navigationDrawer.*` — the navigation drawer's PUBLIC value
 * contract, declared BEFORE the defaults. */
export interface NavigationDrawerTokenContract {
  readonly container: {
    readonly width: number;
    /** The hub's `container.height` LENGTH row ("100 percent"). */
    readonly height: string;
    /** The hub's `container.shape` = `md.sys.shape.corner.large.end`: the sys
     * `large` corner (16) applied to the END corners. */
    readonly shape: CornerToken;
  };
  readonly standard: { readonly container: NavigationDrawerContainerSetTokenContract };
  readonly modal: { readonly container: NavigationDrawerContainerSetTokenContract };
  readonly icon: { readonly size: number };
  readonly activeIndicator: {
    /** Static: the selected pill's `backgroundColor` and the unselected
     * state's `withAlpha(…, 0)` composite. */
    readonly color: StaticColor;
    readonly height: number;
    readonly width: number;
    /** `corner.full` is container-relative, so the pill's shape row is the
     * `CornerToken | "full"` union `cornerRadius` resolves. */
    readonly shape: CornerToken | "full";
  };
  /** The hub's `label-text.*` TYPOGRAPHY row (label-large). */
  readonly labelText: NavigationDrawerLabelTextTokenContract;
  readonly active: {
    readonly labelText: {
      readonly color: AnimatedColor;
      /** The hub's `active.label-text.weight` = `label-large.weight
       * .prominent`. */
      readonly weight: NonNullable<TextStyle["fontWeight"]>;
    };
    /** Static: the Icon paint. */
    readonly icon: { readonly color: StaticColor };
  } & NavigationDrawerInteractionTokenContract;
  readonly inactive: {
    readonly labelText: { readonly color: AnimatedColor };
    readonly icon: { readonly color: StaticColor };
  } & NavigationDrawerInteractionTokenContract;
  /** The set-root opacity rows (one per interaction state, both selections
   * read them). */
  readonly hover: NavigationDrawerStateLayerTokenContract;
  readonly focus: NavigationDrawerStateLayerTokenContract & {
    readonly indicator: NavigationDrawerFocusIndicatorTokenContract;
  };
  readonly pressed: NavigationDrawerStateLayerTokenContract;
  /** The hub's `headline.*` rows: the title-small TYPOGRAPHY row plus its
   * color. */
  readonly headline: NavigationDrawerLabelTextTokenContract & {
    readonly color: AnimatedColor;
  };
  /** ANDROIDX EXTENSION: the hub's scrim rows are deprecated (see the
   * header); androidx `ScrimDefaults` — `md.sys.color.scrim` @ 0.32. */
  readonly scrim: { readonly color: StaticColor; readonly opacity: number };
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color reference in an ANIMATABLE slot (a View `backgroundColor`, a Text
 * `color`). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a runtime-or-contract role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The hub's state-row name for a sys interaction row
 * (`hover`→`hover`, `focus`→`focus`, `pressed`→`pressed`). */
const STATE_KEY = { hover: "hover", focus: "focus", pressed: "pressed" } as const;

/** One set-root opacity row (`<state>.state-layer.opacity`). */
function stateOpacity(state: keyof typeof STATE_KEY) {
  return { stateLayer: { opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity } };
}

/** One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row plus
 * the `type` aggregate derived from exactly those columns. `pick` addresses
 * the row inside the component's own token tree (`labelText` /
 * `headline`). */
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

const LABEL_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { labelText: TypeColumnNodes }).labelText;
const HEADLINE_COLUMNS = (comp: ComponentTokenNode) =>
  (comp as unknown as { headline: TypeColumnNodes }).headline;

/** `md.comp.navigation-drawer.label-text.font = label-large`. */
const LABEL_ROLE: TypeRole = "labelLarge";
/** `md.comp.navigation-drawer.headline.font = title-small`. */
const HEADLINE_ROLE: TypeRole = "titleSmall";

/**
 * `md.comp.navigation-drawer.active.label-text.weight` =
 * `md.sys.typescale.label-large.weight.prominent`. The "prominent" emphasis
 * lives in the sys EMPHASIZED set (`sys.typescale.emphasized.labelLarge.weight` =
 * 700); the vendored `md.sys.typescale` namespace publishes the BASELINE
 * columns only (500), so the published emphasis value is transcribed here and
 * recorded in ./tokens.json provenance.
 */
const ACTIVE_LABEL_WEIGHT = 700 as NonNullable<TextStyle["fontWeight"]>;

/** `md.comp.navigationDrawer.*` — the navigation drawer's token definitions,
 * checked against the contract above. */
export const NAVIGATION_DRAWER_TOKENS: ComponentDefaults<NavigationDrawerTokenContract> = {
  // md.comp.navigation-drawer.container.* — the measurements table: container
  // 360dp wide, 100% high, "0,16,16,0dp" corner radii (the END corners only).
  container: {
    width: 360,
    height: "100%",
    shape: "large",
  },
  // md.comp.navigation-drawer.standard.container.*
  standard: {
    container: {
      // md.sys.color.surface (androidx StandardContainerColor agrees).
      color: animatedColorRef("surface"),
      // md.sys.elevation.level0.
      elevation: (md) => md.sys.elevation.level0,
    },
  },
  // md.comp.navigation-drawer.modal.container.*
  modal: {
    container: {
      // md.sys.color.surface-container-low (androidx ModalContainerColor).
      color: animatedColorRef("surfaceContainerLow"),
      // md.sys.elevation.level1 (androidx's ModalDrawerElevation is Level0 —
      // hub applied, delta in ./tokens.json).
      elevation: (md) => md.sys.elevation.level1,
    },
  },
  // md.comp.navigation-drawer.icon.size = 24dp (androidx IconSize agrees).
  icon: { size: 24 },
  // md.comp.navigation-drawer.active-indicator.*
  activeIndicator: {
    // STATIC: the row's own backgroundColor, and the unselected state's
    // `withAlpha(…, 0)` composite (one pill row, its fill carries selection).
    color: colorRef("secondaryContainer"),
    // 56dp = the item row's minHeight (androidx ActiveIndicatorHeight).
    height: 56,
    // 336dp = 360 − 2×12 inset; the renderer DERIVES the 12dp item inset from
    // this row and the container width, so an override stays live.
    width: 336,
    // md.sys.shape.corner.full → 28 at the 56dp pill.
    shape: "full",
  },
  // md.comp.navigation-drawer.label-text.* = md.sys.typescale.label-large.
  labelText: typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
  // md.comp.navigation-drawer.active.*
  active: {
    labelText: {
      // md.sys.color.on-secondary-container (androidx ActiveLabelTextColor).
      color: animatedColorRef("onSecondaryContainer"),
      // md.comp.navigation-drawer.active.label-text.weight =
      // label-large.weight.prominent.
      weight: ACTIVE_LABEL_WEIGHT,
    },
    // STATIC: the Icon paint (androidx ActiveIconColor).
    icon: { color: colorRef("onSecondaryContainer") },
    // md.comp.navigation-drawer.active.<state>.* — both selection states
    // layer on-secondary-container, and the active content rows keep the
    // active content color (no darkening).
    hover: {
      stateLayer: { color: colorRef("onSecondaryContainer") },
      icon: { color: colorRef("onSecondaryContainer") },
      labelText: { color: animatedColorRef("onSecondaryContainer") },
    },
    focus: {
      stateLayer: { color: colorRef("onSecondaryContainer") },
      icon: { color: colorRef("onSecondaryContainer") },
      labelText: { color: animatedColorRef("onSecondaryContainer") },
    },
    pressed: {
      stateLayer: { color: colorRef("onSecondaryContainer") },
      icon: { color: colorRef("onSecondaryContainer") },
      labelText: { color: animatedColorRef("onSecondaryContainer") },
    },
  },
  // md.comp.navigation-drawer.inactive.*
  inactive: {
    // md.sys.color.on-surface-variant (androidx Inactive*Color).
    labelText: { color: animatedColorRef("onSurfaceVariant") },
    icon: { color: colorRef("onSurfaceVariant") },
    // The drawer's OWN rows darken the layer to on-surface, and the
    // inactive content rows darken the icon/label to on-surface too.
    hover: {
      stateLayer: { color: colorRef("onSurface") },
      icon: { color: colorRef("onSurface") },
      labelText: { color: animatedColorRef("onSurface") },
    },
    focus: {
      stateLayer: { color: colorRef("onSurface") },
      icon: { color: colorRef("onSurface") },
      labelText: { color: animatedColorRef("onSurface") },
    },
    // …while the ruled PRESSED state layer is on-secondary-container (the
    // hub table as written — ./tokens.json drawerRulings.inactivePressedLayer);
    // its CONTENT rows stay on-surface (the same table's pressed content rows).
    pressed: {
      stateLayer: { color: colorRef("onSecondaryContainer") },
      icon: { color: colorRef("onSurface") },
      labelText: { color: animatedColorRef("onSurface") },
    },
  },
  // md.comp.navigation-drawer.<state>.state-layer.opacity — printed ONCE per
  // interaction state, read by BOTH selection states.
  hover: stateOpacity("hover"),
  focus: {
    ...stateOpacity("focus"),
    // md.comp.navigation-drawer.focus.indicator.* — `secondary`, plus the
    // hub's thickness/offset rows referencing the unpublished sys
    // focus-indicator values (null → no ring by default).
    indicator: {
      color: colorRef("secondary"),
      thickness: null,
      offset: null,
    },
  },
  pressed: stateOpacity("pressed"),
  // md.comp.navigation-drawer.headline.* — title-small, on-surface-variant.
  headline: {
    color: animatedColorRef("onSurfaceVariant"),
    ...typescaleColumns(HEADLINE_ROLE, HEADLINE_COLUMNS),
  },
  // ANDROIDX EXTENSION (the hub's own scrim rows are deprecated): androidx
  // ScrimDefaults — Scrim.kt ScrimTokens.ContainerColor / ContainerOpacity.
  scrim: {
    color: colorRef("scrim"),
    opacity: 0.32,
  },
};

/** The hub's `focus.indicator.*` ring as an nsh OUTLINE. The thickness/offset
 * defaults are the unpublished sys gap (`null` → no ring, so the default
 * rendering is unchanged); a theme assignment at either row is consumed
 * through this helper. */
export function drawerFocusIndicator(tokens: {
  focus: {
    indicator: {
      thickness: () => number | null;
      offset: () => number | null;
      color: () => StaticColor;
    };
  };
}): ViewStyle {
  const thickness = tokens.focus.indicator.thickness();
  const offset = tokens.focus.indicator.offset();
  if (thickness === null || offset === null) return {};
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: "solid",
  };
}
