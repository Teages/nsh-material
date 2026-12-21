/**
 * The rail's header block: the built-in menu over the caller's `header`, one header-space gap above
 * the destinations. Rendered as a call from the surface, so the caller's slot is read once per pass
 * and its presence gates the whole block.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {NavigationRailCollapsed,NavigationRailExpanded,NavigationRailVerticalItem,NavigationRailHorizontalItem}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { ComponentOverrideTree, ElevationRow } from '../../foundation/token/material-theme'
import type { NavigationRailModel } from './model'

import { View } from 'nsh'
import { extendComponents } from '../../foundation/theme/extend'
import { MaterialThemeProvider, useMaterialTheme, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { navigationRailHeaderBox, navigationRailHeaderSlotBox } from './layout'
import { NavigationRailMenuButton } from './menu'

/** The published FAB colorways (the labeled extended set mirrors all but `surface`). */
const FAB_COLOR_SETS = [
  'primary',
  'secondary',
  'tertiary',
  'primaryContainer',
  'secondaryContainer',
  'tertiaryContainer',
] as const

function loweredColorways(level: ElevationRow): Record<string, unknown> {
  return Object.fromEntries(
    FAB_COLOR_SETS.map(set => [
      set,
      {
        container: { elevation: level },
      },
    ]),
  )
}

/**
 * `comp.fab` / `comp.extended-fab` overrides for a FAB nested in the rail:
 * guidelines.md §Floating action button — "When nested within another
 * component, such as the navigation rail, the FAB's resting elevation should be
 * level 0." Only the rest `container.elevation` is lowered; the hover, focus
 * and pressed rows keep their own elevations.
 */
export function navigationRailNestedFabOverrides(level: ElevationRow): ComponentOverrideTree {
  return {
    fab: {
      ...loweredColorways(level),
      surface: {
        container: { elevation: level },
      },
    },
    extendedFab: loweredColorways(level),
  }
}

/** Gives the caller's header (a nested FAB in particular) the rail's level-0 resting FAB elevation. */
function NavigationRailHeaderFabScope(props: { children: JSX.Element }) {
  const parent = useMaterialThemeSource()
  const md = useMaterialTheme()
  return (
    <MaterialThemeProvider
      reference={parent.reference()}
      system={parent.system()}
      components={extendComponents(
        parent.components(),
        navigationRailNestedFabOverrides(md.sys.elevation.level0()),
      )}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}

/**
 * Always top-aligned, one header-space-minimum gap above the destinations;
 * the built-in menu sits above the caller's header. A nested FAB's
 * alignSelf flex-start would pin it to the rail's edge, so the inner row
 * centers it on the icon column while collapsed.
 */
export function navigationRailHeader(m: NavigationRailModel): JSX.Element | null {
  const hasHeader = m.rail.header != null
  if (m.rail.menu == null && !hasHeader)
    return null
  const expanded = m.variant() === 'expanded'
  return (
    <View
      style={navigationRailHeaderBox({
        expanded,
        leadingSpace: m.tokens.item.horizontal.fullWidth.leadingSpace(),
        gap: m.tokens.item.headerSpaceMinimum(),
      })}
    >
      {m.rail.menu != null
        ? (
            <NavigationRailMenuButton
              ref={node => m.rememberMenu(node)}
              menu={m.rail.menu}
              expanded={expanded}
              tokens={m.tokens}
              testID={m.rail.testID
                ? `${m.rail.testID}-menu`
                : undefined}
            />
          )
        : null}
      {hasHeader
        ? (
            <View style={navigationRailHeaderSlotBox(expanded)}>
              <NavigationRailHeaderFabScope>
                {() => m.headerNode()}
              </NavigationRailHeaderFabScope>
            </View>
          )
        : null}
    </View>
  )
}
