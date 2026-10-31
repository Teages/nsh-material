/**
 * The Tabs component tokens (md.comp.tabs.*), covering BOTH hub sets —
 * `md.comp.primary-navigation-tab.*` and `md.comp.secondary-navigation-tab.*`
 * (the `variant` prop picks which group the renderer reads).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`color("primary")` → `sys.color.primary`, resolved in the scope that
 * reads the tabs) or a LITERAL (the disabled projection's opacity). Geometry —
 * row heights, the divider thickness, the indicator's height/shape/inset/min
 * length, the tab metrics and the scrollable constants — stays in
 * ./tokens.json; the color tables are not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the hub `components/tabs/specs.md` snapshot (2026-05-18:
 * per-state label/icon/state-layer rows for both sets, plus §Measurements) and
 * cross-checked against androidx material3 `Tab.kt` / `TabRow.kt` /
 * `TabRowDefaults.kt` (v0_162) + `tokens/PrimaryNavigationTabTokens.kt` /
 * `SecondaryNavigationTabTokens.kt` (v0_162). The hub wins on conflicts; the
 * deltas recorded in the old JSON's color columns are kept here:
 *
 * - **primary interaction rows**: the inactive content darkens to on-surface
 *   under ANY interaction (hover/focus/pressed), while the active rows keep
 *   primary in every state. androidx
 *   `Inactive{Hover,Focus,Pressed}LabelTextColor` = OnSurface agrees on all
 *   three, and its active rows keep the selected content color.
 * - **primary state layers**: active hover/focus layers primary, inactive
 *   on-surface — androidx colours the ripple with the selected content color
 *   (`Tab.kt`: "the color of the Ripple should always be the selected
 *   color"), which agrees with the active row.
 * - **primary pressed pair**: the PRESSED state layer is primary in BOTH
 *   states (the hub's swapped pressed pair — the same pattern the
 *   checkbox/radio rebuilds applied), not the hover/focus row. Opacities are
 *   the md.sys state rates (hover 0.08 / focus 0.10 / pressed 0.10) on every
 *   row.
 * - **secondary content**: active label/icon on-surface (the legacy build
 *   rendered the secondary active tab in md-primary — a spec-forced change;
 *   androidx `ActiveLabelTextColor` agrees with the hub). One interaction row
 *   set covers both states (`(hover|focus|pressed).label-text.color` =
 *   on-surface — the secondary set does not split active/inactive), and
 *   androidx `{Hover,Focus,Pressed}LabelTextColor` = OnSurface agrees.
 * - **secondary state layers**: on-surface for both states on every
 *   interaction row; the pressed row is the same on-surface token
 *   (androidx's default content-color ripple ≈ on-surface). Kept as its OWN
 *   leaf so the pressed row stays independently overridable.
 * - **divider**: the hub's nested row is `md.sys.color.surface-variant`
 *   carrying the annotation "Use standalone divider component instead of
 *   nested tokens". The hub's own redirect is applied: the standalone
 *   md.comp.divider color row is `outline-variant` (androidx
 *   `DividerTokens.Color` = OutlineVariant agrees). The literal
 *   surface-variant row was recorded in the old JSON's divider.hubRow.
 * - **container**: both sets `md.sys.color.surface` = androidx
 *   ContainerColor (agree); the secondary set's `container.shadow-color` row
 *   is ruled out library-wide (the md.sys shadow role is not modelled and
 *   level0 draws no shadow).
 * - **disabled**: NO disabled color rows exist in either hub set and
 *   androidx `Tab` defines none either (`enabled=false` only gates
 *   selection). The treatment is a PROJECTION: the state's rest content
 *   colors at md.sys 0.38 (`state.disabledContentOpacity`), with the active
 *   indicator keeping its full color (the navigation-bar projection
 *   precedent). `disabled.contentOpacity` is a literal token so an override
 *   theme can retune it without touching the renderer.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.tabs.container
 *   md.comp.tabs.divider
 *   md.comp.tabs.indicator.{primary,secondary}
 *   md.comp.tabs.primary.
 *       {activeLabel,activeIcon,inactiveLabel,inactiveIcon,
 *        interactedInactiveLabel,interactedInactiveIcon,
 *        stateLayerActive,stateLayerInactive,pressedLayer}
 *   md.comp.tabs.secondary.
 *       {activeLabel,activeIcon,inactiveLabel,inactiveIcon,
 *        interactedLabel,interactedIcon,stateLayer,pressedLayer}
 *   md.comp.tabs.disabled.contentOpacity
 *
 * The per-state groups are deliberately explicit: every row the resolver
 * reads is its own leaf, so a theme can retune one state without disturbing
 * its siblings.
 *
 * Leaf contracts: the PUBLIC value contract is `TabsTokenContract` below
 * (declared before the defaults; `TABS_TOKENS` is checked against it). The
 * divider and both indicator leaves are `AnimatedColor` — their every
 * consumer is a View `backgroundColor` (the row's closing divider, the
 * sliding bar and the inline fallback), so a theme may override them with an
 * `AnimatedNode`. The rest stay `StaticColor`: the container also feeds the
 * hover/focus `blend(...)` composites; every label/icon leaf passes through
 * the disabled projection's `withAlpha(contentOpacity)` and the icons paint
 * through the Icon's Canvas color; and the state-layer/pressed rows feed those
 * blends, the ripple ink and the Android `android.ripple` color.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from "../../foundation/component-tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import type { RoleName } from "../../foundation/theme";

/** The primary set's per-state content/layer rows. Every leaf is
 * `StaticColor`: the label rows ride the disabled `withAlpha` projection
 * and the icon rows additionally paint through the Icon's Canvas; the layer
 * rows feed `blend`, the ink and the `withAlpha` Android ripple. */
export interface TabsPrimaryTokenContract {
  /** The active label color — Text `color`, but the disabled projection
   * composes it with `withAlpha`. */
  activeLabel: StaticColor;
  /** The active icon color — the Icon's Canvas paint plus the disabled
   * `withAlpha` projection. */
  activeIcon: StaticColor;
  /** The inactive label color (same static consumers as `activeLabel`). */
  inactiveLabel: StaticColor;
  /** The inactive icon color (same static consumers as `activeIcon`). */
  inactiveIcon: StaticColor;
  /** The interacted inactive label (same static consumers). */
  interactedInactiveLabel: StaticColor;
  /** The interacted inactive icon (same static consumers). */
  interactedInactiveIcon: StaticColor;
  /** The active hover/focus layer — `blend(...)` input and full-alpha
   * ripple ink base. */
  stateLayerActive: StaticColor;
  /** The inactive hover/focus layer — same static consumers. */
  stateLayerInactive: StaticColor;
  /** The swapped pressed row (primary in BOTH states) — `withAlpha` Android
   * ripple and ink base. */
  pressedLayer: StaticColor;
}

/** The secondary set's rows (one interaction set covers both states — same
 * static consumers leaf-for-leaf as the primary group). */
export interface TabsSecondaryTokenContract {
  activeLabel: StaticColor;
  activeIcon: StaticColor;
  inactiveLabel: StaticColor;
  inactiveIcon: StaticColor;
  /** The single interacted label row (hover/focus/pressed share it). */
  interactedLabel: StaticColor;
  /** The single interacted icon row. */
  interactedIcon: StaticColor;
  /** The hover/focus layer — `blend(...)` input and ink base. */
  stateLayer: StaticColor;
  /** The pressed row (on-surface here, its own leaf) — `withAlpha`
   * consumers. */
  pressedLayer: StaticColor;
}

/** `md.comp.tabs.*` — the Tabs family's PUBLIC value contract, declared
 * BEFORE its defaults. The single source for the component read
 * (`useCompTokens<TabsTokenContract>`), the resolver tree (`TabsTokenTree`),
 * the app's `md.comp.tabs.*` and its overrides; the defaults below are
 * CHECKED against it, never inferred back from `typeof TABS_TOKENS`. */
export interface TabsTokenContract {
  /** Static: the tablist View `backgroundColor` is only one consumer — the
   * hover/focus `blend(...)` composites read it too. */
  container: StaticColor;
  /** The closing divider View's `backgroundColor` (its only consumer). */
  divider: AnimatedColor;
  indicator: {
    /** The primary sliding bar / inline fallback View `backgroundColor`. */
    primary: AnimatedColor;
    /** The secondary sliding bar / inline fallback View `backgroundColor`. */
    secondary: AnimatedColor;
  };
  primary: TabsPrimaryTokenContract;
  secondary: TabsSecondaryTokenContract;
  disabled: {
    /** The disabled content projection's opacity (md.sys
     * state.disabledContentOpacity; no hub disabled color rows exist). */
    contentOpacity: number;
  };
}

/** A STATIC reference to a system color role. Returning the NODE (not its
 * value) is what keeps the token a live reference instead of a copied string.
 * STATIC because the container feeds the `blend(...)` state composites, the
 * label/icon rows ride the disabled `withAlpha` projection and the Icon's
 * Canvas color, and the state layers feed the blends/ripple. */
function color(role: RoleName): (md: BaseTheme) => TokenNode<StaticColor> {
  return (md) => md.sys.color[role];
}

/** A reference whose only consumer is a View `backgroundColor` — the row's
 * divider and the active indicator bars — so the node passes through
 * unchanged (`AnimatedColor`). */
function animatedColor(role: RoleName): (md: BaseTheme) => TokenNode<AnimatedColor> {
  return (md) => md.sys.color[role];
}

/** `md.comp.tabs.*` — the Tabs' token definitions (both hub sets), CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof TABS_TOKENS`). */
export const TABS_TOKENS: ComponentDefaults<TabsTokenContract> = {
  // Both sets: md.sys.color.surface = androidx ContainerColor.
  container: color("surface"),
  // The hub redirects its nested divider row to md.comp.divider, whose color
  // is outline-variant (androidx DividerTokens.Color agrees). ANIMATED: the
  // closing divider View's `backgroundColor`.
  divider: animatedColor("outlineVariant"),
  indicator: {
    // md.comp.(primary|secondary)-navigation-tab.active-indicator.color = primary
    // — the same role in both sets, kept as two leaves so the secondary bar
    // stays independently overridable. ANIMATED: the sliding bar's and the
    // inline fallback's View `backgroundColor`.
    primary: animatedColor("primary"),
    secondary: animatedColor("primary"),
  },
  primary: {
    // active rows keep primary in every interaction state; only the inactive
    // rows swap (below).
    activeLabel: color("primary"),
    activeIcon: color("primary"),
    inactiveLabel: color("onSurfaceVariant"),
    inactiveIcon: color("onSurfaceVariant"),
    // with-label-text.inactive.(hover|focus|pressed).label-text.color =
    // on-surface (androidx Inactive{Hover,Focus,Pressed}* = OnSurface).
    interactedInactiveLabel: color("onSurface"),
    interactedInactiveIcon: color("onSurface"),
    // active.(hover|focus).state-layer.color = primary — the ripple rides the
    // selected content color (androidx Tab.kt).
    stateLayerActive: color("primary"),
    // inactive.(hover|focus).state-layer.color = on-surface.
    stateLayerInactive: color("onSurface"),
    // The hub's swapped pressed pair: active.pressed AND
    // inactive.pressed.state-layer.color are BOTH primary.
    pressedLayer: color("primary"),
  },
  secondary: {
    // md.comp.secondary-navigation-tab.active.label-text.color = on-surface
    // (androidx ActiveLabelTextColor agrees; the legacy primary row is gone).
    activeLabel: color("onSurface"),
    activeIcon: color("onSurface"),
    inactiveLabel: color("onSurfaceVariant"),
    inactiveIcon: color("onSurfaceVariant"),
    // ONE row set for both states: (hover|focus|pressed).label-text.color =
    // on-surface (androidx agrees).
    interactedLabel: color("onSurface"),
    interactedIcon: color("onSurface"),
    // (hover|focus|pressed).state-layer.color = on-surface for both states.
    stateLayer: color("onSurface"),
    // The secondary set has no swapped pressed pair — pressed is on-surface
    // too; its own leaf keeps the row overridable apart from the hover/focus
    // layer.
    pressedLayer: color("onSurface"),
  },
  disabled: {
    // No disabled color rows exist in either source: the renderer projects
    // the md.sys generic disabled content opacity (sys.json
    // state.disabledContentOpacity) onto the state's REST content colors, and
    // the indicator stays undimmed.
    contentOpacity: 0.38,
  },
};

/** The Tabs token tree's type (what ./tabs' color resolver reads) — from the
 * explicit contract, never inferred from the defaults' narrow expressions. */
export type TabsTokenTree = ComponentTokenTree<TabsTokenContract>;
