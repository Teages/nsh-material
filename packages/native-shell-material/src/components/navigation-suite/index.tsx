/**
 * MD3 responsive navigation suite for nsh — a HOUSE COMPOSITION over the
 * library's existing navigation components, not a reimplementation of any
 * of them.
 *
 * ── Composition ──────────────────────────────────────────────────────────
 * `NavigationSuite` picks ONE official navigation surface from the live
 * M3 breakpoints and lays it beside/around the caller's content:
 *   compact  (< 600dp)  → NavigationBar   (bottom)
 *   medium   (600–839)  → NavigationRail  (collapsed, leading edge)
 *   expanded (>= 840)   → NavigationDrawer (standard/permanent, leading edge)
 * The three surfaces are imported from ./navigation-bar, ./navigation-rail
 * and ./navigation-drawer; this file only chooses between them and owns
 * the content-pane layout. Breakpoints are the hub foundations values
 * (foundations/layout/breakpoints/overview.md: Compact under 600, Medium
 * 600–839, Expanded 840–1199) — the same cutoffs as playground/src/shell.tsx
 * and the window-size-classes entry.
 *
 * ── Source note ──────────────────────────────────────────────────────────
 * The hub has no "navigation suite" component page; the catalog entry is
 * marked catalogOnly and points at foundations/layout/scaffold. androidx
 * Material3's NavigationSuiteScaffold (androidx.compose.material3.adaptive)
 * is NOT part of the vendored snapshot (only the navigation bar/rail/drawer
 * implementations are), so this is a documented house API over the official
 * components. The official adaptive guidance the composition follows:
 *   - foundations/layout/breakpoints/overview.md — the breakpoint table and
 *     the "Navigation" recommendations (compact: navigation bar; medium:
 *     navigation bar or modal expanded rail; expanded: modal or standard
 *     expanded rail).
 *   - components/navigation-bar/guidelines.md — 3–5 bottom destinations on
 *     compact windows.
 *   - components/navigation-rail/guidelines.md — the rail is the side
 *     switcher of medium+ windows, always vertical.
 *   - components/navigation-drawer/guidelines.md — the permanent/standard
 *     drawer for wide layouts with many destinations.
 * The brief explicitly requires compact bar / medium rail / expanded
 * permanent drawer; AndroidX's adaptive NavigationSuiteScaffold defaults
 * to bar → rail → (expanded) rail instead. That divergence is a house
 * choice recorded here: the expanded branch uses the permanent drawer to
 * make the three-way swap visible and to honor the assigned contract.
 * androidx NavigationSuiteScaffold reference (not vendored; cited for
 * honesty): https://android.googlesource.com/platform/frameworks/support/+/androidx-main/compose/material3/material3-adaptive-navigation-suite/src/commonMain/kotlin/androidx/compose/material3/adaptive/navigationsuite/NavigationSuiteScaffold.kt
 * (androidx-main, consulted 2026-10-31; its layoutTypeForWidth maps
 * compact to NavigationBar, medium/expanded to NavigationRail).
 *
 * ── API ──────────────────────────────────────────────────────────────────
 * `layout="auto"` (default) reads `windowSize()` reactively and swaps the
 * chrome on resize (the body runs once; the presentation is a computed()
 * read inside JSX). Explicit "bar" | "rail" | "drawer" pins one
 * presentation for tests and previews. `children` is the content pane,
 * placed beside the rail/drawer and above the bar. `header` is forwarded
 * to the rail/drawer header slot (a menu/FAB/logo area); the bar branch
 * has no header slot (the bottom bar has none in M3).
 *
 * Reactivity: `presentation()` is a computed over windowSize() and the
 * layout prop, read inside JSX, so a resize remounts the right chrome and
 * selection colors follow `value`.
 *
 * ── Token boundary ──────────────────────────────────────────────────────
 * This component owns NO component-token namespace and publishes no token
 * set: it composes the official NavigationBar / NavigationRail /
 * NavigationDrawer, whose `comp.navBar.*`, `comp.navRail.*` and
 * `comp.navigationDrawer.*` sets are the real override surface. Adding a
 * `comp.navigationSuite.*` set would duplicate those rows with no consumer
 * (fake hub/androidx rows) — the tests instead prove that a registered
 * `comp.navBar.*` override reaches the REAL bar the suite composes
 * (tests/components/navigation-suite: the override fixture).
 */

import type { JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import { computed, View, windowSize } from 'nsh'

import { NavigationBar } from '../navigation-bar'
import { NavigationDrawer } from '../navigation-drawer'
import { NavigationRail } from '../navigation-rail'

/** The three presentations the suite chooses between. */
export type NavigationSuitePresentation = 'bar' | 'rail' | 'drawer'
/** "auto" follows the window width; an explicit value pins one surface. */
export type NavigationSuiteLayout = 'auto' | NavigationSuitePresentation

// UNIMPLEMENTED(component): the audited destination naming/badge/state
// channels on the suite's shared item — the suite re-declares its item shape
// as a subset of the bar/rail/drawer items instead of reusing the audited
// types, so `accessibilityLabel` (navigation-bar/accessibility.md §Labeling
// elements "When the visible UI text is ambiguous, accessibility labels need
// to be more descriptive."), the bar's `badgeLabel` (badges/accessibility.md
// §Labeling elements "The accessibility label for a badge item will be read
// after its navigation destination. Any numerical badges will have their
// number read, while non-counting badges will simply announce New
// notification."), the bar's disabled state, the bar's alwaysShowLabel /
// iconPosition item configs and the rail/drawer element icon slot cannot be
// expressed through `NavigationSuiteItem`. The runtime forwards
// a caller's wider item object structurally, but the declared API is the gap.
// Deferred to the post-scan backfill (reuse the audited item type and forward
// it to every presentation; document which presentations honor bar-only
// fields).
/**
 * A destination shared by every presentation (the union of the bar/rail/
 * drawer item shapes; icons are names so all three render them).
 */
export interface NavigationSuiteItem {
  id: string
  label: string
  /** The destination icon (name — sized + colored by the active chrome). */
  icon: IconSource
  /** The selected-state icon (filled/outline pair; falls back to icon). */
  activeIcon?: IconSource
  /** Optional badge element (the Badge component's own tokens). */
  badge?: JSX.Element
}

// UNIMPLEMENTED(variant): the adaptive chrome variants — foundations/layout/
// breakpoints/overview.md's Navigation column lists "Compact | Navigation
// bar, modal expanded navigation rail", "Medium | Navigation bar, modal
// expanded navigation rail" and "Expanded | Modal or standard expanded
// navigation rail", and breakpoints/expanded.md says "Use a navigation rail,
// either collapsed or expanded."; the suite pins ONE configuration per
// presentation (collapsed rail, standard drawer, default bar arrangement) and
// exposes no rail variant/width/alignment/modal, drawer variant/width or bar
// arrangement config. The auto expanded presentation is the house permanent
// drawer recorded in the header (a divergence from the documented rail).
// Deferred to the post-scan backfill.
export interface NavigationSuiteProps {
  /** The destinations, in order (the hub recommends 3–5 for the bar). */
  items?: NavigationSuiteItem[]
  /** Alias for `items` (either name is accepted; `items` wins). */
  destinations?: NavigationSuiteItem[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /**
   * "auto" (default) follows the M3 breakpoints; "bar" | "rail" |
   * "drawer" pins one presentation for tests/previews.
   */
  layout?: NavigationSuiteLayout
  /** The content pane: placed beside the rail/drawer and above the bar. */
  children?: JSX.Element
  /** Forwarded to the rail/drawer header slot (menu icon, FAB, logo). */
  header?: JSX.Element
  /** Layout-only classes for the root container. */
  class?: string
  /** Extra style for the root container, merged after the component's own. */
  style?: any
  /**
   * Test id of the root. The active chrome gets `<testID>-bar` /
   * `<testID>-rail` / `<testID>-drawer`; item ids follow that component's
   * own convention (`<chrome>-<id>`, drawer `<chrome>-item-<id>`).
   */
  testID?: string
}

/**
 * The suite's M3 breakpoints, from the hub foundations/layout/breakpoints
 * table (shared with playground/src/shell.tsx and window-size-classes).
 */
export const NAVIGATION_SUITE_BREAKPOINTS = {
  medium: 600,
  expanded: 840,
} as const

/**
 * The presentation for a window width and layout setting. Pure data, so
 * demos/tests can caption the same decision the component renders (the
 * hub breakpoints: compact <600, medium 600–839, expanded >=840).
 */
export function navigationSuitePresentation(
  width: number,
  layout: NavigationSuiteLayout = 'auto',
): NavigationSuitePresentation {
  if (layout !== 'auto')
    return layout
  if (width < NAVIGATION_SUITE_BREAKPOINTS.medium)
    return 'bar'
  if (width < NAVIGATION_SUITE_BREAKPOINTS.expanded)
    return 'rail'
  return 'drawer'
}

/**
 * The destinations of a props object (items wins over the destinations
 * alias).
 */
function suiteItems(props: NavigationSuiteProps): NavigationSuiteItem[] {
  return props.items ?? props.destinations ?? []
}

/**
 * The responsive navigation container: official bar/rail/drawer chrome
 * plus the caller's content pane.
 */
export function NavigationSuite(props: NavigationSuiteProps) {
  const presentation = computed<NavigationSuitePresentation>(() =>
    navigationSuitePresentation(windowSize().width, props.layout ?? 'auto'),
  )
  const chromeID = (kind: NavigationSuitePresentation) =>
    props.testID
      ? `${props.testID}-${kind}`
      : undefined

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flex: 1,
          // Bar = content above the bottom chrome; rail/drawer = chrome
          // beside the content, on the leading edge.
          flexDirection: presentation() === 'bar'
            ? 'column'
            : 'row',
          alignItems: 'stretch',
        },
        props.style,
      ]}
    >
      {/* UNIMPLEMENTED(component): the rail presentation drops the item
          badge — navigation-rail/index.tsx has no badge slot (its own
          placeholder), so the suite's `NavigationSuiteItem.badge` is ignored
          here. badges/guidelines.md "Badges are most commonly used within
          other components, such as navigation bar, navigation rail, app bars,
          and tabs." / navigation-rail/guidelines.md §Badges "In compact nav
          rails, the badge is placed in the upper right corner of the icon. In
          expanded nav rails, the badge should be placed next to the label
          text." Deferred to the post-scan backfill (the rail family's slot). */}
      <If when={presentation() === 'rail'}>
        <NavigationRail
          items={suiteItems(props)}
          value={props.value}
          onChange={props.onChange}
          header={props.header}
          testID={chromeID('rail')}
        />
      </If>
      {/* UNIMPLEMENTED(component): the drawer presentation's headline, section
          labels and group dividers — navigation-drawer/guidelines.md "Navigation
          drawers are essentially a list contained within a side sheet. They
          can also include headers, subheads, and dividers to organize longer
          lists." / navigation-drawer/specs.md anatomy "2. Headline" and
          navigation-drawer/guidelines.md "7. Section label (optional)"; the
          suite's shared items are destinations only, so the
          expanded drawer cannot express the drawer's own headline row or its
          NavigationDrawerDivider / NavigationDrawerSectionLabel entries (the
          free `header` slot is forwarded). Deferred to the post-scan backfill
          (a suite entry union + per-presentation filtering). */}
      <If when={presentation() === 'drawer'}>
        <NavigationDrawer
          variant="standard"
          items={suiteItems(props)}
          value={props.value}
          onChange={props.onChange}
          header={props.header}
          testID={chromeID('drawer')}
        />
      </If>
      <View style={{ flex: 1, minWidth: 0 }}>{props.children}</View>
      <If when={presentation() === 'bar'}>
        <NavigationBar
          items={suiteItems(props)}
          value={props.value}
          onChange={props.onChange}
          testID={chromeID('bar')}
        />
      </If>
    </View>
  )
}
