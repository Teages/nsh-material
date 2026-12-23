/**
 * The top app bar's leading navigation slot: the bar's own 48dp button for an icon constructor, or
 * the caller's element as it is, wrapped in the width measurer when the actions adapt.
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
import { isIconConstructor, RenderIconSlot } from '../../foundation/icon-slot'
import { AppBarIconButton } from './icon-button'

/** The leading button's spoken name when the caller gives none. */
const NAVIGATION_LABEL = 'Navigation'

/**
 * The slot itself: a constructor renders the bar's own button; an element is the caller's. The
 * icon element is made once and passed by name: an attribute expression is a getter, read again
 * whenever the button re-derives its icon state, and a rebuilt element would remount the icon.
 */
function leadingControl(m: TopAppBarModel): JSX.Element | null {
  const spec = m.props.leading
  if (spec === undefined)
    return null
  if (!isIconConstructor(spec))
    return spec
  // Made once and passed by name: an attribute expression is a getter read again whenever the
  // button re-derives its icon state, and a rebuilt element would remount the icon.
  const icon = <RenderIconSlot slot={spec} size={m.chromeIconSize()} color={m.leadingIconColor()} />
  return (
    <AppBarIconButton
      icon={icon}
      accessibilityLabel={m.props.leadingAccessibilityLabel ?? NAVIGATION_LABEL}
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
