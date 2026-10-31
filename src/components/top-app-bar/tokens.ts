/**
 * The TopAppBar family's component tokens (md.comp.top-app-bar.*).
 *
 * These are the token DEFINITIONS: every color leaf is a REFERENCE to a system
 * role (`(md) => md.sys.color.surface`, resolved in the scope that
 * reads the bar). All app-bar color rows are single-role references, so no
 * derivation is needed. The public value contract (`TopAppBarTokenContract`)
 * is declared before the defaults and every leaf is checked against it.
 * Sizes (64 / 112·136 / 120·152), typescales, the
 * elevation ladder (level0 → level2), the layout geometry (spaces, 12dp title
 * inset, 64dp chrome row), the scroll thresholds/projections and the
 * behavior/API mapping stay in ./tokens.json; the color rows are
 * not in the JSON any more.
 *
 * ## Where the tables come from
 *
 * Transcribed from the M3 Expressive app-bar token sets (hub
 * `components/app-bars/(specs|guidelines|overview|accessibility).md` snapshot
 * 2026-05-18 — `md.comp.app-bar` common set plus `md.comp.app-bar.small` /
 * `.medium-flexible` / `.large-flexible`), cross-checked against androidx
 * material3 `AppBar.kt` + `tokens/AppBar{,Small,Medium,Large,MediumFlexible,
 * LargeFlexible}Tokens.kt` (VERSION 14_0_0). The hub wins on conflicts;
 * deltas are recorded here and in the JSON, never silently merged:
 *
 * - **every common color row agrees** with androidx AppBarTokens v14:
 *   `container.color` = surface, `on-scroll.container.color` =
 *   surface-container, `title.color` = on-surface, `subtitle.color` =
 *   on-surface-variant, `leading-icon.color` = on-surface,
 *   `trailing-icon.color` = on-surface-variant. There is NO color delta
 *   between the two sources for the applied rows.
 * - **the size variants carry no color rows**: small / medium-flexible /
 *   large-flexible differ in height, type and bottom padding only — every
 *   variant reads this same common set, which is why the tree has one color
 *   group (plus its on-scroll state) rather than per-size duplicates. The
 *   flexible mapping of the legacy `size` prop is what the JSON apiMapping
 *   pins.
 * - **the deprecated top-app-bar sets are NOT applied**: their
 *   `container.surface-tint-layer.color` (surface-tint) is deprecated with
 *   surface-tint layers, and their `on-scroll.container.shadow-color` is a
 *   hub-recorded BUG ("Bug: should not have been created. Remove any shadows
 *   on navigation bars") — neither row appears here (JSON
 *   notExposed.deprecatedSets).
 * - **the search app bar is a different surface**: `md.comp.app-bar.search.*`
 *   (search.container.color = surface-container, search.on-scroll.container
 *   .color = surface-container-highest, search.label.color =
 *   on-surface-variant) belongs to SearchBar/SearchView, not this API (JSON
 *   notExposed.searchAppBar).
 *
 * ## Paths (the override keys)
 *
 *   md.comp.top-app-bar.container.color
 *   md.comp.top-app-bar.onScroll.container.color
 *   md.comp.top-app-bar.title.color
 *   md.comp.top-app-bar.subtitle.color
 *   md.comp.top-app-bar.leadingIcon.color
 *   md.comp.top-app-bar.trailingIcon.color
 *
 * The on-scroll fill is its own group (`onScroll.container.color`, the hub's
 * `on-scroll.container.color` row) so a theme can retint the scrolled bar
 * without touching its rest fill.
 *
 * Leaf contracts (declared in `TopAppBarTokenContract` below): the
 * title/subtitle leaves are `AnimatedColor` — their only
 * consumers are the Text `color` slots — so a theme may override them with an
 * `AnimatedNode`. The rest stay `StaticColor`: both container leaves feed the
 * scroll-linked `interpolate({ outputRange })` background (a JS-sampled string
 * pair) as well as the bar's View `backgroundColor`; the leading/trailing
 * icons paint through the Icon's Canvas color.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";

/**
 * The TopAppBar family's PUBLIC value contract, declared BEFORE the defaults.
 *
 * The title/subtitle land only in Text `color` slots (`AnimatedColor`). Both
 * container leaves feed the scroll-linked `interpolate({ outputRange })`
 * string pair as well as the bar's View `backgroundColor`, and the slot icons
 * paint through the Icon's Canvas color, so those stay `StaticColor`.
 */
export interface TopAppBarTokenContract {
  container: {
    color: StaticColor;
  };
  onScroll: {
    container: {
      color: StaticColor;
    };
  };
  title: {
    color: AnimatedColor;
  };
  subtitle: {
    color: AnimatedColor;
  };
  leadingIcon: {
    color: StaticColor;
  };
  trailingIcon: {
    color: StaticColor;
  };
}

/** `md.comp.top-app-bar.*` — the TopAppBar family's token definitions,
 * checked against the contract above. */
export const TOP_APP_BAR_TOKENS: ComponentDefaults<TopAppBarTokenContract> = {
  // md.comp.app-bar.container.color.
  container: {
    color: (md) => md.sys.color.surface,
  },
  // md.comp.app-bar.on-scroll.container.color — the tonal fill that replaces
  // the shadow-less rest state past the scroll threshold.
  onScroll: {
    container: {
      color: (md) => md.sys.color.surfaceContainer,
    },
  },
  title: {
    // ANIMATED: the Text `color` slot is the only consumer.
    color: (md) => md.sys.color.onSurface,
  },
  subtitle: {
    // ANIMATED: the Text `color` slot is the only consumer.
    color: (md) => md.sys.color.onSurfaceVariant,
  },
  // The name-rendered slot icons (elements own their own colors): leading
  // navigation icon on-surface, decorative trailing actions
  // on-surface-variant. STATIC: both paint through the Icon's Canvas color.
  leadingIcon: {
    color: (md) => md.sys.color.onSurface,
  },
  trailingIcon: {
    color: (md) => md.sys.color.onSurfaceVariant,
  },
};
