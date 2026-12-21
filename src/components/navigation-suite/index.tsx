/**
 * MD3 responsive navigation suite — a HOUSE COMPOSITION over the library's own
 * NavigationBar / NavigationRail / NavigationDrawer: compact (<600dp) is the
 * bottom bar, medium (600–839dp) the collapsed rail, expanded (≥840dp) the
 * expanded rail (M3 Expressive's default; the navigation drawer is no longer
 * recommended and stays an explicit `layout="drawer"` opt-in).
 *
 * References:
 * - .agents/skills/material-design/references/foundations/layout/breakpoints/overview.md
 * - .agents/skills/material-design/references/components/{navigation-bar,navigation-rail,navigation-drawer}/guidelines.md
 * - .agents/skills/material-implementation/source/androidx-material3/WideNavigationRail.kt
 */

import type { JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { NavigationRailVariant } from '../navigation-rail'

import { computed, View, windowSize } from 'nsh'
import { WINDOW_SIZE_BREAKPOINTS } from '../../foundation/window-size-class'
import { NavigationBar } from '../navigation-bar'
import { NavigationDrawer } from '../navigation-drawer'
import { NavigationRail } from '../navigation-rail'

export type NavigationSuitePresentation = 'bar' | 'rail' | 'drawer'
/** "auto" follows the window width; an explicit value pins one surface. */
export type NavigationSuiteLayout = 'auto' | NavigationSuitePresentation

/** A destination shared by every presentation (the union of the bar/rail/drawer item shapes). */
export interface NavigationSuiteItem {
  id: string
  label: string
  icon: IconSource
  /** The selected-state icon (the filled half of the pair); falls back to `icon`. */
  activeIcon?: IconSource
  badge?: JSX.Element
  accessibilityLabel?: string
  /** The badge's spoken text, composed after the destination name by the owning chrome. */
  badgeLabel?: string
  /** Rejects presses in every chrome; the rail/drawer roving groups skip it. */
  disabled?: boolean
}

export interface NavigationSuiteSectionLabel {
  kind: 'sectionLabel'
  label: string
}

export interface NavigationSuiteDivider {
  kind: 'divider'
  testID?: string
  onLayout?: (e: { bounds: import('nsh').Bounds }) => void
}

export type NavigationSuiteEntry = NavigationSuiteItem | NavigationSuiteSectionLabel | NavigationSuiteDivider

export interface NavigationSuiteProps {
  /** The entries, in order; the bar/rail drop section labels and dividers, the drawer forwards them. */
  items?: NavigationSuiteEntry[]
  /** Alias for `items` (either is accepted; `items` wins). */
  destinations?: NavigationSuiteItem[]
  value: string
  onChange?: (id: string) => void
  /** "auto" (default) follows the M3 breakpoints; an explicit value pins one presentation. */
  layout?: NavigationSuiteLayout
  /**
   * The rail's variant when the rail presentation mounts. Default: `expanded`
   * at the expanded breakpoint and `collapsed` otherwise.
   */
  railVariant?: NavigationRailVariant
  /** Hosts the rail as a dismissible modal overlay, driven by `railOpen`/`onRailOpenChange`. */
  railModal?: boolean
  /** Whether a modal rail is open (default true while mounted). */
  railOpen?: boolean
  /** Called when the modal rail asks to dismiss; set `railOpen` false. */
  onRailOpenChange?: (open: boolean) => void
  /** The drawer's headline row (navigation-drawer specs anatomy "2. Headline"). */
  headline?: string
  /** The content pane: beside the rail/drawer, above the bar. */
  children?: JSX.Element
  /** Forwarded to the rail/drawer header slot (menu icon, FAB, logo). */
  header?: JSX.Element
  class?: string
  style?: any
  /** The active chrome gets `<testID>-bar` / `-rail` / `-drawer`; item ids follow its own convention. */
  testID?: string
}

/** The widths the presentation changes at: the medium and the expanded window size class. */
export const NAVIGATION_SUITE_BREAKPOINTS = {
  medium: WINDOW_SIZE_BREAKPOINTS.medium,
  expanded: WINDOW_SIZE_BREAKPOINTS.expanded,
} as const

export function navigationSuitePresentation(
  width: number,
  layout: NavigationSuiteLayout = 'auto',
): NavigationSuitePresentation {
  if (layout !== 'auto')
    return layout
  if (width < NAVIGATION_SUITE_BREAKPOINTS.medium)
    return 'bar'
  // M3 Expressive: the expanded navigation rail replaces the expanded drawer as
  // the default wide presentation; `layout="drawer"` remains the opt-in.
  return 'rail'
}

/** The rail variant the suite picks: explicit `railVariant` wins, else the breakpoint. */
export function navigationSuiteRailVariant(
  width: number,
  layout: NavigationSuiteLayout = 'auto',
  railVariant?: NavigationRailVariant,
): NavigationRailVariant {
  if (railVariant !== undefined)
    return railVariant
  return navigationSuitePresentation(width, layout) === 'rail'
    && width >= NAVIGATION_SUITE_BREAKPOINTS.expanded
    ? 'expanded'
    : 'collapsed'
}

function suiteEntries(props: NavigationSuiteProps): NavigationSuiteEntry[] {
  return props.items ?? props.destinations ?? []
}

function suiteDestinations(props: NavigationSuiteProps): NavigationSuiteItem[] {
  return suiteEntries(props).filter((entry): entry is NavigationSuiteItem => !('kind' in entry))
}

/** The responsive navigation container: the official bar/rail/drawer chrome plus the content pane. */
export function NavigationSuite(props: NavigationSuiteProps) {
  const layout = () => props.layout ?? 'auto'
  const presentation = computed<NavigationSuitePresentation>(() =>
    navigationSuitePresentation(windowSize().width, layout()),
  )
  const railVariant = computed<NavigationRailVariant>(() =>
    navigationSuiteRailVariant(windowSize().width, layout(), props.railVariant),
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
          // Bar: content above the bottom chrome. Rail/drawer: chrome beside it.
          flexDirection: presentation() === 'bar'
            ? 'column'
            : 'row',
          alignItems: 'stretch',
        },
        props.style,
      ]}
    >
      {/* The rail reads `dismissible` once at mount, so these are two branches: switching
          `railModal` remounts the right rail instead of keeping a stale overlay. */}
      <If when={presentation() === 'rail' && (props.railModal ?? false)}>
        <NavigationRail
          items={suiteDestinations(props)}
          value={props.value}
          onChange={props.onChange}
          header={props.header}
          variant={railVariant()}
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
          variant={railVariant()}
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
