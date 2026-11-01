/**
 * The Tabs family's component tokens — the hub's TWO navigation-tab sets:
 * `md.comp.primaryNavigationTab.*` (`md.comp.primary-navigation-tab`, 48
 * tokens) and `md.comp.secondaryNavigationTab.*`
 * (`md.comp.secondary-navigation-tab`, 35 tokens). The hub spells them as
 * separate component SETS (not variants inside one namespace), so each set is
 * its own registration name (`TABS_TOKEN_NAMES`) and the `variant` prop picks
 * which tree the renderer reads. `TABS_TOKENS` groups both definitions for
 * callers that want one handle; they are still two override addresses.
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.primary`, resolved in the scope that reads the
 * tabs) and every typescale column references `md.sys.typescale.titleSmall.*`.
 * Typography is the hub's five-column row:
 * `labelText.{font,size,lineHeight,tracking,weight}` are the columns and
 * `labelText.type` is DERIVED from exactly those columns (see
 * `textStyleFromColumns`), so a column override and the aggregate can never
 * disagree. Every other dimension references the system token the hub's value
 * column names (`md.sys.shape.corner.none`, `md.sys.elevation.level0`,
 * `md.sys.state.<state>.state-layer-opacity`) or is a literal LENGTH the hub
 * publishes.
 *
 * ## Rows (the hub's tables)
 *
 * primary (`comp.primaryNavigationTab.*`)
 *   container.{color,shape,height,elevation}
 *   withIconAndLabelText.container.height
 *   withLabelText.labelText.{font,size,lineHeight,tracking,weight,type}
 *   withLabelText.<active|inactive>.labelText.color
 *   withLabelText.<active|inactive>.<hover|focus|pressed>.labelText.color
 *   withIcon.icon.size
 *   withIcon.<active|inactive>.icon.color
 *   withIcon.<active|inactive>.<hover|focus|pressed>.icon.color
 *   divider.{color,height}
 *   activeIndicator.{color,height,shape}
 *   <active|inactive>.<hover|focus|pressed>.stateLayer.{color,opacity}
 *   focus.indicator.{color,thickness,outline.offset}
 *
 * secondary (`comp.secondaryNavigationTab.*`)
 *   container.{color,shape,height,elevation}
 *   labelText.{font,size,lineHeight,tracking,weight,type}
 *   <active|inactive>.labelText.color
 *   withIcon.icon.size
 *   withIcon.<active|inactive>.icon.color
 *   withIcon.<hover|focus|pressed>.icon.color
 *   divider.{color,height}
 *   activeIndicator.{color,height}
 *   <hover|focus|pressed>.labelText.color
 *   <hover|focus|pressed>.stateLayer.{color,opacity}
 *   focus.indicator.{color,thickness,outline.offset}
 *
 * `./tokens.json` keeps only the hub MEASUREMENT values that are not tokens
 * (the primary indicator's 2dp inset and 24dp minimum length, the 16dp text
 * padding, the 4dp stacked / 8dp inline icon-label gaps, the scrollable 90dp /
 * 52dp constants, the badge gaps), its motion/behavior records and the
 * disabled projection's opacity. Neither hub set publishes a disabled row, so
 * the disabled treatment is a PROJECTION (see `./tokens.json` `disabled`): no
 * disabled component-token row is invented here.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/tabs/specs.md` snapshot (2026-05-18:
 * the full 48 + 35 token rows and the §Measurements table) and cross-checked
 * against androidx material3 `Tab.kt` / `TabRow.kt` / `TabRowDefaults.kt`
 * (v0_162) + `tokens/PrimaryNavigationTabTokens.kt` /
 * `SecondaryNavigationTabTokens.kt` (v0_162). The hub wins on conflicts; the
 * deltas are recorded here and in ./tokens.json:
 *
 * - **primary interaction rows**: inactive label text and icon darken to
 *   on-surface under hover/focus/pressed (the hub's three per-state rows);
 *   the active rows keep primary in every state. androidx
 *   `Inactive{Hover,Focus,Pressed}{LabelText,Icon}Color` = OnSurface agrees.
 * - **primary state layers**: active hover/focus/pressed are primary, inactive
 *   hover/focus are on-surface — and the hub's inactive PRESSED row is
 *   **primary** too (the swapped pressed pair the checkbox/radio rebuilds
 *   applied; androidx colours the ripple with the selected content color,
 *   `Tab.kt`: "the color of the Ripple should always be the selected color").
 *   Each row keeps its own leaf so a theme can retune one state.
 * - **secondary content**: active label/icon on-surface, inactive
 *   on-surface-variant, and ONE interaction row set (on-surface) covering
 *   hover/focus/pressed for BOTH selection states (the set does not split
 *   them); androidx `{Hover,Focus,Pressed}{LabelText,Icon}Color` = OnSurface
 *   agrees. The legacy build rendered the secondary active tab in primary — a
 *   spec-forced change.
 * - **divider**: the hub's row is `md.sys.color.surface-variant` carrying the
 *   annotation "Use standalone divider component instead of nested tokens"
 *   (secondary: "Please use standalone divider component tokens instead"). The
 *   hub's own redirect is applied: the standalone `md.comp.divider` color row
 *   is `outline-variant` (androidx `DividerTokens.Color` = OutlineVariant
 *   agrees). The literal surface-variant row is recorded in ./tokens.json's
 *   `divider.hubRow`.
 * - **container**: both sets `md.sys.color.surface`, corner none, 48dp,
 *   level0 (= androidx ContainerColor/ContainerShape/ContainerHeight/
 *   ContainerElevation). The primary set's
 *   `with-icon-and-label-text.container.height` = 64dp is the row the renderer
 *   applies when a tab stacks its icon over the label. The secondary set's
 *   `container.shadow-color` row stays recorded-not-applied: the md.sys
 *   shadow role now exists, but the tab's level0 draws no shadow, so the
 *   secondary set transcribes 34 of the hub's 35 rows; recorded in
 *   ./tokens.json `container.shadowColorRuling`.
 * - **active indicator shape**: the hub prints "rounded corners 3dp" and the
 *   §Measurements table "3, 3, 0, 0" — the renderer applies the per-corner
 *   value (top corners only), which is why `activeIndicator.shape` is a single
 *   3pt radius for the primary set. androidx `RoundedCornerShape(3.dp)` rounds
 *   ALL four corners (recorded delta, hub wins). The SECONDARY set publishes
 *   no shape row, so its tree has none and the bar stays square.
 * - **focus indicator**: `focus.indicator.color` = `md.sys.color.secondary`;
 *   `thickness` / `outline.offset` reference the sys focus-indicator rows.
 *   The pinned snapshots publish NO numeric values, so both resolve to the sys
 *   `null` defaults (a theme may assign them) and a null read means the
 *   component draws no ring — the focus state layer remains the cue. No number
 *   is invented. Note the hub's tabs rows cite `focus-indicator.inner-offset`
 *   while the vendored sys tree models `focusIndicator.outerOffset` (the only
 *   published address); the `outerOffset` row is referenced and the naming
 *   delta is recorded.
 * - **disabled**: NO disabled color rows exist in either hub set and androidx
 *   `Tab` defines none either (`enabled=false` only gates selection). The
 *   treatment is the recorded PROJECTION in ./tokens.json: the state's rest
 *   content colors at md.sys `state.disabled.contentOpacity` (0.38), the
 *   active indicator keeping its full color (the navigation-bar precedent).
 *
 * ## Leaf contracts
 *
 * Colors are split by the nsh slot that consumes them. The container, label
 * text, icon and state-layer colors are `StaticColor`: the container and the
 * layer colors feed the pre-composited `blend(...)` hover/focus backgrounds
 * and the `withAlpha` ripple/ink, the labels ride the disabled projection's
 * `withAlpha`, and the icons paint through the Icon's Canvas. The divider and
 * the active indicator are `AnimatedColor`: their every consumer is a View
 * `backgroundColor` (the closing rule, the sliding bar and the inline
 * fallback). The focus-indicator color is `StaticColor` — it lands in the
 * native outline channel only when the sys thickness/offset are assigned.
 */

import type { TextStyle } from "nsh";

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
import type { RoleName, TypeRole } from "../../foundation/theme";
import { typeStyleFrom } from "../../foundation/theme";

/** The hub's two navigation-tab namespaces, camelCased the same way
 * `iconButton` / `outlinedSegmentedButton` are. The registration key IS the
 * override address: `md.comp.primaryNavigationTab.*` /
 * `md.comp.secondaryNavigationTab.*`. */
export const TABS_TOKEN_NAMES = {
  primary: "primaryNavigationTab",
  secondary: "secondaryNavigationTab",
} as const;

/** The hub's five TYPOGRAPHY columns plus the derived aggregate they define
 * (`label-text.type` = font + weight + size + tracking + line-height). */
export interface NavigationTabLabelTextContract {
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: NonNullable<TextStyle["fontWeight"]>;
  readonly type: TextStyle;
}

/** The hub's `focus.indicator.*` rows. `null` thickness/offset = the pinned
 * sys rows publish no value → no ring is drawn. */
export interface NavigationTabFocusIndicatorContract {
  readonly color: StaticColor;
  readonly thickness: number | null;
  readonly outline: { readonly offset: number | null };
}

/** One selection state's label-text rows (primary nests them under
 * `withLabelText.<state>`; every interaction row repeats its own leaf). */
export interface NavigationTabLabelStateContract {
  readonly labelText: { readonly color: StaticColor };
  readonly hover: { readonly labelText: { readonly color: StaticColor } };
  readonly focus: { readonly labelText: { readonly color: StaticColor } };
  readonly pressed: { readonly labelText: { readonly color: StaticColor } };
}

/** One selection state's icon rows (primary nests them under
 * `withIcon.<state>`). */
export interface NavigationTabIconStateContract {
  readonly icon: { readonly color: StaticColor };
  readonly hover: { readonly icon: { readonly color: StaticColor } };
  readonly focus: { readonly icon: { readonly color: StaticColor } };
  readonly pressed: { readonly icon: { readonly color: StaticColor } };
}

/** One interaction row's state layer: color and the sys opacity row. */
export interface NavigationTabStateLayerContract {
  readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
}

/** The `md.comp.primaryNavigationTab.*` token set — the PRIMARY tabs' PUBLIC
 * value contract, the single source for the component read, the resolver
 * tree, the app's `md.comp.primaryNavigationTab.*` and its overrides. */
export interface PrimaryNavigationTabTokenContract {
  readonly container: {
    readonly color: StaticColor;
    readonly shape: number;
    readonly height: number;
    readonly elevation: ElevationRow;
  };
  readonly withIconAndLabelText: { readonly container: { readonly height: number } };
  readonly withLabelText: {
    readonly labelText: NavigationTabLabelTextContract;
    readonly active: NavigationTabLabelStateContract;
    readonly inactive: NavigationTabLabelStateContract;
  };
  readonly withIcon: {
    readonly icon: { readonly size: number };
    readonly active: NavigationTabIconStateContract;
    readonly inactive: NavigationTabIconStateContract;
  };
  readonly divider: { readonly color: AnimatedColor; readonly height: number };
  readonly activeIndicator: {
    readonly color: AnimatedColor;
    readonly height: number;
    /** The hub's per-corner "3, 3, 0, 0" as one top-corner radius (pt). */
    readonly shape: number;
  };
  /** `active.<hover|focus|pressed>.state-layer.*` — the selected tab. */
  readonly active: {
    readonly hover: NavigationTabStateLayerContract;
    readonly focus: NavigationTabStateLayerContract;
    readonly pressed: NavigationTabStateLayerContract;
  };
  /** `inactive.<hover|focus|pressed>.state-layer.*` — the unselected tab. */
  readonly inactive: {
    readonly hover: NavigationTabStateLayerContract;
    readonly focus: NavigationTabStateLayerContract;
    readonly pressed: NavigationTabStateLayerContract;
  };
  readonly focus: { readonly indicator: NavigationTabFocusIndicatorContract };
}

/** The `md.comp.secondaryNavigationTab.*` token set. The set has no
 * `with-label-text` prefix, no indicator shape row and one interaction row set
 * for both selection states. */
export interface SecondaryNavigationTabTokenContract {
  readonly container: {
    readonly color: StaticColor;
    readonly shape: number;
    readonly height: number;
    readonly elevation: ElevationRow;
  };
  readonly labelText: NavigationTabLabelTextContract;
  readonly active: { readonly labelText: { readonly color: StaticColor } };
  readonly inactive: { readonly labelText: { readonly color: StaticColor } };
  readonly withIcon: {
    readonly icon: { readonly size: number };
    readonly active: { readonly icon: { readonly color: StaticColor } };
    readonly inactive: { readonly icon: { readonly color: StaticColor } };
    readonly hover: { readonly icon: { readonly color: StaticColor } };
    readonly focus: { readonly icon: { readonly color: StaticColor } };
    readonly pressed: { readonly icon: { readonly color: StaticColor } };
  };
  readonly divider: { readonly color: AnimatedColor; readonly height: number };
  /** The hub's secondary set publishes NO active-indicator shape row. */
  readonly activeIndicator: { readonly color: AnimatedColor; readonly height: number };
  readonly hover: {
    readonly labelText: { readonly color: StaticColor };
    readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  };
  readonly focus: {
    readonly labelText: { readonly color: StaticColor };
    readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
    readonly indicator: NavigationTabFocusIndicatorContract;
  };
  readonly pressed: {
    readonly labelText: { readonly color: StaticColor };
    readonly stateLayer: { readonly color: StaticColor; readonly opacity: number };
  };
}

/** Both definitions under one handle (the two override addresses stay
 * separate; see `TABS_TOKEN_NAMES`). */
export interface TabsTokenContract {
  readonly primary: PrimaryNavigationTabTokenContract;
  readonly secondary: SecondaryNavigationTabTokenContract;
}

/** A typed reference to one system color role (`(md) => md.sys.color.<role>`) —
 * the STATIC slot contract (label/icon/state-layer/outline channels). */
function colorRef(role: RoleName) {
  return (md: BaseTheme) => md.sys.color[role];
}

/** A color role reference landing in an animated View slot (`backgroundColor`
 * of the divider / active-indicator bars). */
function animatedColorRef(role: RoleName) {
  return colorRef(role) as unknown as (md: BaseTheme) => TokenNode<AnimatedColor>;
}

/** The sys typescale row node of one role. The tree is typed as a Record, so
 * indexing with a runtime role needs the explicit row type. */
function typescaleRow(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return (md.sys.typescale as unknown as Record<TypeRole, TokenNode<TypescaleRow>>)[role];
}

/** The label-text columns as token DEFAULTS (references), read from the sys
 * typescale row (the hub's `md.sys.typescale.title-small.*`). */
function labelColumns(
  role: TypeRole,
): ComponentDefaults<Omit<NavigationTabLabelTextContract, "type">> {
  return {
    font: (md: BaseTheme) => typescaleRow(md, role).font,
    size: (md: BaseTheme) => typescaleRow(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRow(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRow(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRow(md, role).weight,
  };
}

/** The five columns of one label-text row (both hub sets use title-small). */
const TITLE_SMALL: TypeRole = "titleSmall";

/** One interaction row's state layer: the hub's color row plus the sys
 * `state.<kind>.state-layer-opacity` row. */
function stateLayer(
  kind: "hover" | "focus" | "pressed",
  role: RoleName,
): ComponentDefaults<NavigationTabStateLayerContract> {
  return {
    stateLayer: {
      color: colorRef(role),
      opacity: (md) => md.sys.state[kind].stateLayerOpacity,
    },
  };
}

/** The hub's `focus.indicator.*` rows (color + the two sys null rows). */
function focusIndicator(): ComponentDefaults<NavigationTabFocusIndicatorContract> {
  return {
    color: colorRef("secondary"),
    // The pinned snapshots publish no numeric values: the sys rows are
    // addressable null defaults (a theme may assign them). The hub's tabs rows
    // name `focus-indicator.inner-offset`; the vendored sys tree models
    // `focusIndicator.outerOffset` (the only published address) — recorded.
    thickness: (md) => md.sys.state.focusIndicator.thickness,
    outline: { offset: (md) => md.sys.state.focusIndicator.outerOffset },
  };
}

/** Primary: one selection state's label rows (rest + the three interaction
 * rows). The active set repeats primary in every state; the inactive set
 * darkens to on-surface. */
function labelStates(
  rest: RoleName,
  interacted: RoleName,
): ComponentDefaults<NavigationTabLabelStateContract> {
  return {
    labelText: { color: colorRef(rest) },
    hover: { labelText: { color: colorRef(interacted) } },
    focus: { labelText: { color: colorRef(interacted) } },
    pressed: { labelText: { color: colorRef(interacted) } },
  };
}

/** Primary: one selection state's icon rows (same rows as the label set). */
function iconStates(
  rest: RoleName,
  interacted: RoleName,
): ComponentDefaults<NavigationTabIconStateContract> {
  return {
    icon: { color: colorRef(rest) },
    hover: { icon: { color: colorRef(interacted) } },
    focus: { icon: { color: colorRef(interacted) } },
    pressed: { icon: { color: colorRef(interacted) } },
  };
}

/** The container row both sets share: surface / corner none / 48dp /
 * level0 (androidx agrees on all four). */
function containerRow(): ComponentDefaults<PrimaryNavigationTabTokenContract["container"]> {
  return {
    color: colorRef("surface"),
    shape: (md) => md.sys.shape.corner.none,
    height: 48,
    elevation: (md) => md.sys.elevation.level0,
  };
}

/** `md.comp.primaryNavigationTab.*` — the PRIMARY tabs' token definitions,
 * CHECKED against the contract above. */
export const PRIMARY_NAVIGATION_TAB_TOKENS: ComponentDefaults<PrimaryNavigationTabTokenContract> =
  {
    container: containerRow(),
    // md.comp.primary-navigation-tab.with-icon-and-label-text.container.height
    withIconAndLabelText: { container: { height: 64 } },
    withLabelText: {
      labelText: {
        ...labelColumns(TITLE_SMALL),
        // The hub's TYPOGRAPHY row composed from EXACTLY its five columns.
        type: derive((md, comp) => {
          const cols = comp as unknown as {
            withLabelText: { labelText: TypeColumnNodes };
          };
          return textStyleFromColumns(typeStyleFrom(md, TITLE_SMALL), cols.withLabelText.labelText);
        }),
      },
      // active.* keeps primary in every interaction state.
      active: labelStates("primary", "primary"),
      // inactive.* darkens to on-surface under hover/focus/pressed (androidx
      // Inactive{Hover,Focus,Pressed}LabelTextColor = OnSurface).
      inactive: labelStates("onSurfaceVariant", "onSurface"),
    },
    withIcon: {
      // md.comp.primary-navigation-tab.with-icon.icon.size
      icon: { size: 24 },
      active: iconStates("primary", "primary"),
      inactive: iconStates("onSurfaceVariant", "onSurface"),
    },
    divider: {
      // The hub's nested row is surface-variant with a "use standalone
      // divider" annotation; the redirect applies md.comp.divider's
      // outline-variant (androidx DividerTokens.Color agrees).
      color: animatedColorRef("outlineVariant"),
      height: 1,
    },
    activeIndicator: {
      color: animatedColorRef("primary"),
      height: 3,
      // §Measurements "3, 3, 0, 0" — the renderer applies it to the top
      // corners (androidx rounds all four; recorded delta, hub wins).
      shape: 3,
    },
    active: {
      hover: stateLayer("hover", "primary"),
      focus: stateLayer("focus", "primary"),
      pressed: stateLayer("pressed", "primary"),
    },
    inactive: {
      hover: stateLayer("hover", "onSurface"),
      focus: stateLayer("focus", "onSurface"),
      // The hub's swapped pressed pair: inactive PRESSED is primary too.
      pressed: stateLayer("pressed", "primary"),
    },
    focus: { indicator: focusIndicator() },
  };

/** `md.comp.secondaryNavigationTab.*` — the SECONDARY tabs' token definitions. */
export const SECONDARY_NAVIGATION_TAB_TOKENS: ComponentDefaults<SecondaryNavigationTabTokenContract> =
  {
    container: containerRow(),
    labelText: {
      ...labelColumns(TITLE_SMALL),
      type: derive((md, comp) => {
        const cols = comp as unknown as { labelText: TypeColumnNodes };
        return textStyleFromColumns(typeStyleFrom(md, TITLE_SMALL), cols.labelText);
      }),
    },
    // The secondary set has NO with-label-text prefix: the selection rows sit
    // directly under the namespace.
    active: { labelText: { color: colorRef("onSurface") } },
    inactive: { labelText: { color: colorRef("onSurfaceVariant") } },
    withIcon: {
      icon: { size: 24 },
      active: { icon: { color: colorRef("onSurface") } },
      inactive: { icon: { color: colorRef("onSurfaceVariant") } },
      // One interaction row set covers BOTH selection states.
      hover: { icon: { color: colorRef("onSurface") } },
      focus: { icon: { color: colorRef("onSurface") } },
      pressed: { icon: { color: colorRef("onSurface") } },
    },
    divider: { color: animatedColorRef("outlineVariant"), height: 1 },
    // No active-indicator shape row exists in the secondary set.
    activeIndicator: { color: animatedColorRef("primary"), height: 2 },
    hover: {
      labelText: { color: colorRef("onSurface") },
      ...stateLayer("hover", "onSurface"),
    },
    focus: {
      labelText: { color: colorRef("onSurface") },
      ...stateLayer("focus", "onSurface"),
      indicator: focusIndicator(),
    },
    pressed: {
      labelText: { color: colorRef("onSurface") },
      ...stateLayer("pressed", "onSurface"),
    },
  };

/** Both definitions under one handle — the two registration names stay the
 * override addresses (`TABS_TOKEN_NAMES`). */
export const TABS_TOKENS = {
  primary: PRIMARY_NAVIGATION_TAB_TOKENS,
  secondary: SECONDARY_NAVIGATION_TAB_TOKENS,
} as const;
