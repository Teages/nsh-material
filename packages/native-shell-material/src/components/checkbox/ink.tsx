/**
 * The Checkbox's non-Android press ink, clipped to the 40dp circle the ripple measured.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { JSX } from 'nsh'
import type { RippleApi } from '../../foundation/ripple'
import { platform, View } from 'nsh'
import { checkboxInkFrame } from './layout'

/** Android's pressed feedback is the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/**
 * The ink overlay, or null on Android. A JSX-call helper, never a component: `ripple.ink` reads its
 * mount/origin/size state inside this expression, so a component body would freeze it at mount and
 * the ink would never appear.
 */
export function checkboxInk(color: string, shape: number, ripple: RippleApi): JSX.Element | null {
  if (IS_ANDROID)
    return null
  return (
    <View style={checkboxInkFrame(shape)}>
      {ripple.ink(color)}
    </View>
  )
}
