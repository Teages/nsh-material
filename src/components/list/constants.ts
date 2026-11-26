/**
 * The list family's shared platform switches and measurement constants.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import { platform } from 'nsh'

/** accessibility.md minimum touch target. */
export const MIN_TOUCH_TARGET = 48

/** Android draws the native ripple; other platforms render the ink. */
export const IS_ANDROID = platform.os === 'android'
/** iOS: the one platform where a labelled `list`/`radiogroup` swallows its rows. */
export const IS_IOS = platform.os === 'ios'
