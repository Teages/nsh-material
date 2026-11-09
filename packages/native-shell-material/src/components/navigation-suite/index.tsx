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
 * presentation for tests and previews. For the rail presentation,
 * `railVariant="expanded"` plus `railModal` selects the documented compact/
 * medium modal expanded rail and the expanded/large/XL modal-or-standard
 * expanded rail; auto keeps the house defaults. `children` is the content
 * pane, placed beside the rail/drawer and above the bar. `header` is forwarded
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
import type { NavigationRailVariant } from '../navigation-rail'

import { computed, View, windowSize } from 'nsh'
import { NavigationBar } from '../navigation-bar'
import { NavigationDrawer } from '../navigation-drawer'
import { NavigationRail } from '../navigation-rail'

/** The three presentations the suite chooses between. */
export type NavigationSuitePresentation = 'bar' | 'rail' | 'drawer'
/** "auto" follows the window width; an explicit value pins one surface. */
export type NavigationSuiteLayout = 'auto' | NavigationSuitePresentation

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
  /**
   * The destination's spoken name, shared by bar/rail/drawer; defaults to
   * `label`. The chrome that owns the final element composes its own badge
   * text.
   */
  accessibilityLabel?: string
  /**
   * The badge's spoken text for the bar/rail presentations (composed after
   * the destination name). The drawer item type has no `badgeLabel` channel;
   * it paints the visual badge only (narrowed — see the report).
   */
  badgeLabel?: string
  /**
   * Rejects presses and exposes the disabled state in the bar/rail
   * presentations. The drawer item type has no `disabled` channel (narrowed —
   * see the report).
   */
  disabled?: boolean
}

/** A non-interactive group label in the drawer presentation. */
export interface NavigationSuiteSectionLabel {
  kind: 'sectionLabel'
  label: string
}

/** A non-interactive group divider in the drawer presentation. */
export interface NavigationSuiteDivider {
  kind: 'divider'
  testID?: string
  onLayout?: (e: { bounds: import('nsh').Bounds }) => void
}

/**
 * UNIMPLEMENTED(component, narrowed): the drawer item type
 * (`navigation-drawer/index.tsx:58-80`) has no `badgeLabel` or `disabled`
 * channel, so those shared fields reach only the bar/rail presentations; the
 * drawer keeps the visual badge and remains pressable. The bar-only
 * `alwaysShowLabel`/`iconPosition` configs (`navigation-bar/index.tsx:96-116`)
 * and the rail/drawer element-icon escape hatch are likewise presentation
 * specific and are not part of this shared item. Deferred to the per-chrome
 * backfill; the suite forwards only what each family can consume.
 */
/** Every row the suite accepts; bar/rail receive destinations only. */
export type NavigationSuiteEntry = NavigationSuiteItem | NavigationSuiteSectionLabel | NavigationSuiteDivider

export interface NavigationSuiteProps {
  /**
   * The destinations/entries, in order (the bar/rail drop section labels and
   * dividers; the drawer forwards them).
   */
  items?: NavigationSuiteEntry[]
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
  /**
   * The rail's own variant when the rail presentation is mounted (default
   * `collapsed`). `expanded` is the documented compact/medium modal-rail and
   * expanded/large/XL rail choice (breakpoints/overview.md: "Navigation bar,
   * modal expanded navigation rail" / "Modal or standard expanded navigation
   * rail").
   */
  railVariant?: NavigationRailVariant
  /**
   * Host the rail as a dismissible modal overlay (the rail's `dismissible`
   * channel). At compact/medium this is the documented modal expanded rail;
   * at expanded it is the modal alternative to a standard expanded rail.
   * The caller controls it with `railOpen` / `onRailOpenChange`.
   */
  railModal?: boolean
  /** Whether a modal rail is open (default true while mounted). */
  railOpen?: boolean
  /** Called when the modal rail asks to dismiss; set `railOpen` false. */
  onRailOpenChange?: (open: boolean) => void
  /** The drawer's headline row (navigation-drawer specs anatomy "2. Headline"). */
  headline?: string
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
 * The entries of a props object (items wins over the destinations alias).
 */
function suiteEntries(props: NavigationSuiteProps): NavigationSuiteEntry[] {
  return props.items ?? props.destinations ?? []
}

/** The destinations only: the bar/rail cannot render section labels/dividers. */
function suiteDestinations(props: NavigationSuiteProps): NavigationSuiteItem[] {
  return suiteEntries(props).filter((entry): entry is NavigationSuiteItem => !('kind' in entry))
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
      {/* breakpoints/overview.md Navigation column: Compact/Medium offer
          "Navigation bar, modal expanded navigation rail"; Expanded/Large/XL
          offer "Modal or standard expanded navigation rail". Auto keeps the
          house bar → collapsed rail → standard drawer defaults; explicit
          layout="rail" plus railVariant/railModal selects the documented
          alternatives. The rail reads `dismissible` once at mount, so the
          modal and inline presentations are separate branches: switching
          `railModal` at runtime remounts the correct official rail instead of
          keeping a stale overlay. */}
      <If when={presentation() === 'rail' && (props.railModal ?? false)}>
        <NavigationRail
          items={suiteDestinations(props)}
          value={props.value}
          onChange={props.onChange}
          header={props.header}
          variant={props.railVariant ?? 'collapsed'}
          dismissible
          open={props.railOpen ?? true}
          onDismiss={() => props.onRailOpenChange?.(false)}
          testID={chromeID('rail')}
        />
      </If>
      <If when={presentation() === 'rail' && !(props.railModal ?? false)}>
        <NavigationRail
          items={suiteDestinations(props)}
          value={props.value}
          onChange={props.onChange}
          header={props.header}
          variant={props.railVariant ?? 'collapsed'}
          testID={chromeID('rail')}
        />
      </If>
      <If when={presentation() === 'drawer'}>
        <NavigationDrawer
          variant="standard"
          items={suiteEntries(props)}
          value={props.value}
          onChange={props.onChange}
          header={props.header}
          headline={props.headline}
          testID={chromeID('drawer')}
        />
      </If>
      <View style={{ flex: 1, minWidth: 0 }}>{props.children}</View>
      <If when={presentation() === 'bar'}>
        <NavigationBar
          items={suiteDestinations(props)}
          value={props.value}
          onChange={props.onChange}
          testID={chromeID('bar')}
        />
      </If>
    </View>
  )
}
