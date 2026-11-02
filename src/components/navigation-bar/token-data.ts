/**
 * NavigationBar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.nav-bar.* — the PROVENANCE, behaviors and retired rows of the flexible navigation bar. Every hub ROW (colors, state-layer opacities, geometry, shapes, label typography) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub's own row names (namespace comp.navBar.*, see that file's header for the row map). This file keeps: where the tables come from, the androidx deltas, the api mapping onto the legacy prop names, the measurements that are NOT token rows (androidx-derived paddings), and the rows the hub publishes that are transcribed-not-applied (the retired BASELINE set, its badge rows, the shadow-color role). Transcribed from the hub components/navigation-bar/specs.md snapshot (2026-05-18: 'Nav bar - Common' 23 tokens + 'Nav bar - Item - Vertical' 5 + 'Nav bar - Item - Horizontal' 5) and cross-checked against androidx material3 NavigationBar.kt / ShortNavigationBar.kt / NavigationItem.kt (v0_11_0) + tokens/NavigationBarTokens.kt / NavigationBarVerticalItemTokens.kt / NavigationBarHorizontalItemTokens.kt. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts, never silently merged. NOTE: the hub marks the BASELINE nav bar (md.comp.navigation-bar, 52 tokens) 'not recommended' for Expressive — its rows live in `deprecated` transcribed-not-applied; the pre-rebuild nsh component had implemented BASELINE values (80dp bar, 64×32 pill, on-surface active label), so `apiMapping` records the visual move to the flexible set.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface NavigationBarTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'layout': string
    'container': string
    'item.indicator': string
    'additive.disabled': string
    'additive.alwaysShowLabel': string
    'additive.badge': string
    'additive.shortIdentity': string
    'additive.arrangement': string
    'additive.iconPosition': string
  }
  provenance: {
    container: string
    icon: string
    itemSpacing: string
    indicator: string
    labelType: string
    selectedStartLabel: string
  }
  measurements: {
    $comment: string
    horizontalIndicatorVerticalPadding: string
    horizontalPillBounds: string
    horizontalCellPadding: string
    growth: string
  }
  behavior: {
    pressFeedback: string
    rippleBounds: string
    labelVisibility: string
    a11y: string
    itemCount: string
    equalWidth: string
    indicatorMotion: {
      source: string
      expand: string
      appear: string
    }
    arrangement: {
      source: string
      equalWeight: string
      centered: string
      delta: string
    }
    textScaling: string
  }
  notExposed: {
    $comment: string
    shadowColor: {
      source: string
      whyNotExposed: string
    }
    hoverReducedIndicator: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `navigation-bar` design data — values transcribed with their sources in the records below. */
export const NAVIGATION_BAR_TOKEN_DATA = {
  $comment: 'md.comp.nav-bar.* — the PROVENANCE, behaviors and retired rows of the flexible navigation bar. Every hub ROW (colors, state-layer opacities, geometry, shapes, label typography) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub\'s own row names (namespace comp.navBar.*, see that file\'s header for the row map). This file keeps: where the tables come from, the androidx deltas, the api mapping onto the legacy prop names, the measurements that are NOT token rows (androidx-derived paddings), and the rows the hub publishes that are transcribed-not-applied (the retired BASELINE set, its badge rows, the shadow-color role). Transcribed from the hub components/navigation-bar/specs.md snapshot (2026-05-18: \'Nav bar - Common\' 23 tokens + \'Nav bar - Item - Vertical\' 5 + \'Nav bar - Item - Horizontal\' 5) and cross-checked against androidx material3 NavigationBar.kt / ShortNavigationBar.kt / NavigationItem.kt (v0_11_0) + tokens/NavigationBarTokens.kt / NavigationBarVerticalItemTokens.kt / NavigationBarHorizontalItemTokens.kt. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts, never silently merged. NOTE: the hub marks the BASELINE nav bar (md.comp.navigation-bar, 52 tokens) \'not recommended\' for Expressive — its rows live in `deprecated` transcribed-not-applied; the pre-rebuild nsh component had implemented BASELINE values (80dp bar, 64×32 pill, on-surface active label), so `apiMapping` records the visual move to the flexible set.',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/navigation-bar/specs.md — md.comp.nav-bar (common), md.comp.nav-bar.item.vertical, md.comp.nav-bar.item.horizontal; guidelines.md §Anatomy/§Active indicator; accessibility.md §Interaction & style',
    androidx: 'androidx-material3 NavigationBar.kt + ShortNavigationBar.kt + NavigationItem.kt (v0_11_0), tokens/NavigationBarTokens.kt + NavigationBarVerticalItemTokens.kt + NavigationBarHorizontalItemTokens.kt',
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API predates the hub\'s Expressive flexible/baseline split; names are unchanged (backward compatible) and each API surface is pinned to the set it now renders.',
    'layout': 'vertical items (iconPosition "top", default) equally distributed (arrangement "equalWeight", default) are the compact-window configuration the hub makes the default; the horizontal item (iconPosition "start", md.comp.nav-bar.item.horizontal.*) and the centered arrangement (androidx ShortNavigationBarArrangement.Centered) are exposed additively as the short-bar opt-in — the prop names follow androidx (NavigationItemIconPosition / ShortNavigationBarArrangement)',
    'container': 'md.comp.nav-bar.container.* — the flexible 64dp bar (the legacy build rendered the baseline 80dp; prior-build delta recorded here)',
    'item.indicator': 'md.comp.nav-bar.item.active-indicator.* + item.active.indicator.color — 56×32 corner-full (the legacy build rendered the baseline 64×32; prior-build delta)',
    'additive.disabled': 'per-item disabled — no row exists in any hub nav-bar set; treatment = androidx NavigationBarItemColors disabled pair (inactive colors at DisabledAlpha, indicator undimmed), modeled as the explicit androidx-extension token rows comp.navBar.item.disabled.{icon,labelText}.color',
    'additive.alwaysShowLabel': 'per-item label visibility — androidx NavigationBarItem.alwaysShowLabel semantics (hub silent)',
    'additive.badge': 'per-item badge slot rendering an md.comp.badge.* element (the baseline set\'s own badge rows are deprecated → see the old ledger (git history))',
    'additive.shortIdentity': 'the flexible bar IS the Expressive short bar: hub specs \'the flexible nav bar, which is shorter and supports horizontal navigation items in medium windows\'; androidx ShortNavigationBar passes containerHeight = NavigationBarTokens.ContainerHeight = 64dp (the same applied container row) and ShortNavigationBarItem always displays its labels (selected and unselected) — that is this API\'s alwaysShowLabel default (true), so a bar of default items IS the short-bar configuration',
    'additive.arrangement': 'bar-level arrangement "equalWeight" | "centered" — androidx ShortNavigationBarArrangement (ShortNavigationBarDefaults.arrangement = EqualWeight, the compact-window recommendation; Centered is the medium-window recommendation) → see behavior.arrangement',
    'additive.iconPosition': 'per-item iconPosition "top" | "start" — androidx NavigationItemIconPosition (Top default: the vertical item; Start: the horizontal item recommended for medium windows) → see behavior.horizontal',
  },
  provenance: {
    container: 'md.comp.nav-bar.container.{color,height,shape,elevation} — rows in ./tokens.ts. androidx renders the bar in a plain Surface with no tonal/shadow elevation (NavigationBarDefaults.Elevation = Level0 for the baseline bar; ShortNavigationBar passes no elevation at all); the hub\'s level2 row is applied, the androidx Level0 default recorded here.',
    icon: 'md.comp.nav-bar.item.icon.size = 24dp = androidx NavigationBarVerticalItemTokens.IconSize (the horizontal item shares it: NavigationBarHorizontalItemTokens.IconSize) — one row for both layouts.',
    itemSpacing: 'md.comp.nav-bar.item.between-space = 0dp; androidx spacedBy(NavigationBarItemHorizontalPadding = 8dp) is recorded as an androidxDelta NOT applied (hub wins). md.comp.nav-bar.item.vertical.container.between-space = 6dp is the item\'s top/bottom padding — androidx maps it to TopIconItemVerticalPadding (6+32+4+16+6 = 64 validates the bar height).',
    indicator: 'md.comp.nav-bar.item.vertical.active-indicator.{width,height} = 56×32dp (the BASELINE common table\'s 64dp row is deprecated, see the old ledger (git history)); the horizontal item is 40dp tall with 16dp leading/trailing spaces; both pills are md.sys.shape.corner.full. The 4dp icon-label space is published BOTH as the common row (item.active-indicator.icon-label-space) and per set (item.<vertical|horizontal>.active-indicator.icon-label-space); the per-set rows are read and their defaults derive from the common row, so an override at either level stays live.',
    labelType: 'md.comp.nav-bar.item.<vertical|horizontal>.label-text.font = md.sys.typescale.label-medium = androidx NavigationBarTokens.LabelTextFont (LabelMedium). Each TYPOGRAPHY row is published as its five sys column rows plus the derived `type` aggregate.',
    selectedStartLabel: 'androidx ShortNavigationBarItemDefaults.colors() selectedTextColorStartIconPosition = ItemActiveIconColor (androidx itself TODOs the missing token; the hub publishes no per-position label row): the start-position selected label composes the active ICON color row, recorded as androidxAddition.',
  },
  measurements: {
    $comment: 'androidx-derived numbers that are NOT hub token rows — kept here as the component\'s own derivation from published rows.',
    horizontalIndicatorVerticalPadding: '(md.comp.nav-bar.item.horizontal.active-indicator.height − md.comp.nav-bar.item.icon.size)/2 = (40−24)/2 = 8 — androidx StartIconIndicatorVerticalPadding, computed in the renderer from the two token rows.',
    horizontalPillBounds: 'androidx StartIconMeasurePolicy: totalIndicatorWidth = icon + label + icon-label space + leading + trailing spaces (no published width row — content-driven); the pill is an absolute layer in an unpadded host wrapping the padded icon+label row, the same scaleX/opacity spring pair animating it.',
    horizontalCellPadding: 'androidx startIconItemPadding = PaddingValues(0.dp) — the pill\'s own spaces replace the vertical item\'s 6dp container padding.',
    growth: 'rendered as minHeight 64 (not fixed height) per hub accessibility: with scaled text the bar \'should grow vertically to accommodate larger labels while retaining the default padding\'.',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): Android native android.ripple at the pressed state-layer row\'s alpha (on-secondary-container @0.10), the ported ink elsewhere; hover/focus state layers (8%/10%) render as flat blends over the bar container on every platform. Every rate is read from its own token row (md.comp.navBar.item.<active|inactive>.<hovered|focused|pressed>.stateLayer.opacity). NO state-layer overlay children.',
    rippleBounds: 'hub accessibility: \'a touch ripple passes through the indicator\'; androidx remaps the item\'s interactions onto the 56×32 indicator pill (MappedInteractionSource) so Android\'s ripple is pill-bounded. nsh has no per-child ripple remap — the ripple rides the item CELL (the whole touch target, per androidx selectable(item)), clipped by the cell frame; the pill-bounded variant is recorded here as an androidxDelta.',
    labelVisibility: 'androidx NavigationBarItem contract: a selected item ALWAYS shows its label; alwaysShowLabel (default true) keeps unselected labels visible, false shows labels on the selected item only. Hub-silent; applied as the additive per-item prop. The inactive label unmounts (no opacity animation — androidx animates positions; delta recorded).',
    a11y: 'bar role tablist, items role tab reporting accessibilityState.selected (androidx Role.Tab + selectable(selected)); accessibilityLabel = the item label (hub: \'typically the same as the destination name\'); whole item is the touch target (androidx selectable item); keyboard Space/Enter activates (hub keyboard table).',
    itemCount: 'hub guidelines: 3–5 destinations (\'Don\'t use a navigation bar for fewer than three destinations. Instead, use tabs.\') — a guideline, not enforced by the component.',
    equalWidth: 'hub measurements: \'Vertical navigation items dynamically change width to equally fit the container\' — flex 1 slots.',
    indicatorMotion: {
      source: 'hub guidelines.md: \'the active indicator expands from the center of the icon when switching between destinations. The active indicator animation should only apply on one axis\'; androidx NavigationBarItem: sizeAnimationProgress on FastSpatial (width expansion) + alphaAnimationProgress on DefaultEffects',
      expand: 'scaleX 0↔1 on spring fastSpatial (one-axis, transform-origin center — AnimatedValue cannot bind width, the Button corner-morph projection)',
      appear: 'opacity 0↔1 on spring fastEffects (the androidx alpha pair)',
    },
    arrangement: {
      source: 'androidx ShortNavigationBarArrangement (EqualWeight | Centered) + CenteredContentMeasurePolicy.calculateCenteredContentHorizontalPadding (the in-source dp comment: 3 items → the group occupies 60% of the bar, 20% each end; 4 → 70%/15%; 5 → 80%/10%; 6 → 90%/5%; >6 → 100%/0) + hub measurements: horizontal items \'have a fixed width, so extra space is added to the ends of the navigation bar instead\'',
      equalWeight: 'default (androidx ShortNavigationBarDefaults.arrangement = EqualWeight; the compact-window recommendation) — items equally distributed, the hub\'s equalWidth row above',
      centered: 'the medium-window recommendation — the item group is centered and occupies 10·(count+3)% of the bar width (60/70/80/90% at 3/4/5/6 items); rendered as flex spacers of (100−group)/2 flanking the group row so the published percentages are exact flex ratios (see navigationBarCenteredArrangement)',
      delta: 'androidx lets one content-wider item exceed the group\'s equal share (up to the full width/count item max) and re-centers the group; the flex implementation gives the group exactly the published width with equal item shares — a wider item shrinks/wraps instead of widening the group (no measurement in the style engine)',
    },
    textScaling: 'hub accessibility: labels may wrap up to 2x text sizing; the bar grows (minHeight) and keeps its padding — text renders unwrapped by default per the engine; wrap-on-scale rides the platform text pipeline (no token)',
  },
  notExposed: {
    $comment: 'rows the hub prints with no channel in this renderer, or no role in the vendored sys tree — transcribed for completeness, never invented.',
    shadowColor: {
      source: 'md.comp.nav-bar.container.shadow-color = md.sys.color.shadow',
      whyNotExposed: 'md.sys.color.shadow is now a real role (neutral tone 0); the nav bar still deliberately has no shadow row because the hub annotates container.shadow-color as a bug ("Remove any shadows on navigation bars") — the level2 elevation row is the recorded androidX delta, not a shadow-color leaf.',
    },
    hoverReducedIndicator: {
      source: 'hub accessibility.md §Cursor: \'When hovered, the active indicator appears in a reduced state providing a visual cue that the destination is interactive\'',
      whyNotExposed: 'no size/alpha values are published for the \'reduced state\' in either snapshot, and the cue needs a child element tracking the host\'s hover state (the interaction-state overlay pattern CONVENTIONS bans); the standard hover state layer provides the interactive cue instead.',
    },
  },
} satisfies NavigationBarTokenData
