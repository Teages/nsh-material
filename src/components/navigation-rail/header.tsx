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
import type { NavigationRailModel } from './model'

import { View } from 'nsh'
import { navigationRailHeaderBox, navigationRailHeaderSlotBox } from './layout'
import { NavigationRailMenuButton } from './menu'

/**
 * Always top-aligned, one header-space-minimum gap above the destinations;
 * the built-in menu sits above the caller's header. A nested FAB's
 * alignSelf flex-start would pin it to the rail's edge, so the inner row
 * centers it on the icon column while collapsed.
 */
export function navigationRailHeader(m: NavigationRailModel): JSX.Element | null {
  const header = m.headerNode()
  if (m.rail.menu == null && header == null)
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
      {header != null
        ? (
            <View style={navigationRailHeaderSlotBox(expanded)}>
              {header}
            </View>
          )
        : null}
    </View>
  )
}
