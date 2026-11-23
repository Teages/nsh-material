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

import type { JSX, ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'

import { signal } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { IconButton } from '../button'
import { TOUCH_TARGET } from './layout'

function appBarFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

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
        ...(focused()
          ? appBarFocusRing(md)
          : {}),
      }}
    />
  )
}
