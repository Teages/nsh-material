/**
 * The top app bar's icon button: a standard IconButton in the 48dp target with the keyboard focus
 * ring the bar contributes on the web.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { JSX } from 'nsh'

import { signal } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { IconButton } from '../button'
import { TOUCH_TARGET } from './layout'

/**
 * NOTE: `md.sys.state.focusIndicator` is null in the pinned theme, so the
 * hub's 3dp secondary ring / 2dp offset live here.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

export function AppBarIconButton(props: {
  icon: JSX.Element
  accessibilityLabel: string
  onPress?: () => void
  disabled?: boolean
  expanded?: boolean
  testID?: string
}) {
  const md = useMaterialTheme()
  const focused = signal(false)
  return (
    <IconButton
      variant="standard"
      icon={props.icon}
      accessibilityLabel={props.accessibilityLabel}
      disabled={props.disabled}
      expanded={props.expanded}
      onPress={props.onPress}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      testID={props.testID}
      style={{
        width: TOUCH_TARGET,
        height: TOUCH_TARGET,
        borderRadius: TOUCH_TARGET / 2,
        // On the control's own box through its `focused` signal: the app-bar
        // passes only `style`, and on the web that root is a transparent hit
        // host whose face is a child. A press never focuses it, so the ring
        // stays the keyboard's.
        outlineWidth: focused()
          ? FOCUS_RING_THICKNESS
          : 0,
        outlineColor: md.sys.color.secondary(),
        outlineOffset: FOCUS_RING_OFFSET,
        outlineStyle: focused()
          ? 'solid'
          : 'none',
      }}
    />
  )
}
