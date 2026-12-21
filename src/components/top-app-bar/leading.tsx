/**
 * The top app bar's leading navigation slot: the bar's own 48dp button for an icon name, or the
 * caller's element, wrapped in the width measurer when the actions adapt.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { TopAppBarModel } from './model'

import { View } from 'nsh'
import { isIconSource } from '../../foundation/icon'
import { navigationLabel } from './data'
import { AppBarIconButton } from './icon-button'
import { renderAppBarIcon } from './icon-slot'

/** The slot itself: a name renders the bar's named button and reports `onLeadingPress`. */
function leadingControl(m: TopAppBarModel): JSX.Element | null {
  const spec = m.props.leading
  if (spec === undefined)
    return null
  if (!isIconSource(spec))
    return spec
  const icon = renderAppBarIcon(spec, m.leadingIconColor(), m.chromeIconSize())
  if (icon === null)
    return null
  return (
    <AppBarIconButton
      icon={icon}
      accessibilityLabel={m.props.leadingAccessibilityLabel ?? navigationLabel(spec)}
      onPress={m.props.onLeadingPress}
      testID={m.props.leadingTestID
        ?? (m.props.testID
          ? `${m.props.testID}-leading`
          : undefined)}
    />
  )
}

/** The slot, wrapped so the adaptive actions or center-aligned title can measure it. */
export function renderTopAppBarLeading(m: TopAppBarModel): JSX.Element | null {
  const slot = leadingControl(m)
  if ((!m.props.adaptiveActions && !m.props.centerAligned) || m.props.leading === undefined)
    return slot
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center' }}
      onLayout={({ bounds }) => {
        const next = Math.ceil(bounds.size.width)
        if (next !== m.leadingWidth())
          m.leadingWidth.set(next)
      }}
    >
      {slot}
    </View>
  )
}
