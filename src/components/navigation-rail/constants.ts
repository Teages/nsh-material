/**
 * The navigation rail's shared platform switch and the two overlay stack levels.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-rail/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {NavigationRail.kt,WideNavigationRail.kt}
 */

import { platform } from 'nsh'

/** Android draws the native ripple; other platforms render the ported ink. */
export const IS_ANDROID = platform.os === 'android'

/** The scrim sits directly under the rail panel; both stack above the page. */
export const RAIL_SCRIM_Z = 49
export const RAIL_PANEL_Z = 50
