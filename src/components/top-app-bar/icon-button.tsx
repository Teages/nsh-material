/**
 * The top app bar's icon button: a standard IconButton sized to the bar's 48dp target.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { JSX } from 'nsh'

import { IconButton } from '../button'
import { TOUCH_TARGET } from './layout'

export function AppBarIconButton(props: {
  icon: JSX.Element
  accessibilityLabel: string
  onPress?: () => void
  disabled?: boolean
  expanded?: boolean
  testID?: string
}) {
  return (
    <IconButton
      variant="standard"
      icon={props.icon}
      accessibilityLabel={props.accessibilityLabel}
      disabled={props.disabled}
      expanded={props.expanded}
      onPress={props.onPress}
      testID={props.testID}
      style={{
        width: TOUCH_TARGET,
        height: TOUCH_TARGET,
        borderRadius: TOUCH_TARGET / 2,
      }}
    />
  )
}
