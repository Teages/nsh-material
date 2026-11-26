/**
 * The rich tooltip's pressable wrapper: one accessibility element that offers the tooltip as a
 * labeled action, the long-press/hover/focus/tap trigger channels that write the model, and the
 * keyboard focus indicator around the wrapped content.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/BasicTooltip.kt
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { RichTooltipModel } from './model'

import { View } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'

/** NOTE: no tooltip `focus.indicator` row exists; the ring reads the sys rows. */
function richTooltipFocusRing(md: BaseTheme): ViewStyle {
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

/** The wrapped content and every trigger channel; the pill is a sibling, never a child. */
export function RichTooltipAnchor(props: { model: RichTooltipModel }) {
  const md = useMaterialTheme()
  const m = props.model

  return (
    <View
      ref={node => m.anchorRef.set(node)}
      testID={m.props.testID}
      accessible={m.neutral()
        ? false
        : undefined}
      focusable={m.neutral()
        ? false
        : undefined}
      // androidx `anchorSemantics`: the AT channel for "Receive a tooltip message" — nsh's long
      // press is a platform gesture, which iOS lists as no action.
      accessibilityActions={m.neutral() || m.props.trigger === 'controlled'
        ? undefined
        : [
            {
              name: 'showTooltip',
              label: m.announcement(),
            },
          ]}
      onAccessibilityAction={(e) => {
        if (!m.neutral() && m.props.trigger !== 'controlled' && e.actionName === 'showTooltip')
          m.visible.set(true)
      }}
      // An icon-only wrapped content has no readable text, so the wrapper would be unnamed.
      accessibilityLabel={m.neutral() || m.props.trigger === 'controlled'
        ? undefined
        : m.props.anchorLabel}
      onLayout={({ bounds }) => {
        m.anchorMid.set(bounds.size.width / 2)
        m.measureWrapper()
      }}
      onLongPress={
        m.props.trigger === 'controlled'
          ? undefined
          : () => m.visible.set(true)
      }
      onMouseEnter={
        m.props.trigger === 'controlled'
          ? undefined
          : () => {
              m.hovering.set(true)
              // Hub §Persistent: "Hovering doesn't trigger the tooltip" — so only a transient one.
              if (!m.persistent())
                m.visible.set(true)
            }
      }
      onMouseLeave={m.props.trigger === 'controlled'
        ? undefined
        : () => m.hovering.set(false)}
      // The wrapper is a Tab stop because it takes presses, so its own focus is the reveal channel.
      onFocus={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              m.wrapperFocused.set(true)
              m.focusRevealed.set(true)
              m.visible.set(true)
            }
      }
      onBlur={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              m.wrapperFocused.set(false)
              if (!m.focusRevealed())
                return
              m.focusRevealed.set(false)
              m.dismissIfFocusLeft()
            }
      }
      focusStyle={m.neutral()
        ? undefined
        : {
            backgroundColor: withAlpha(
              md.sys.color.onSurface(),
              md.sys.state.focus.stateLayerOpacity(),
            ),
          }}
      focusVisibleStyle={m.neutral()
        ? undefined
        : richTooltipFocusRing(md)}
      onPress={
        m.props.trigger === 'controlled'
          ? undefined
          : () => {
            // Hub §Behavior: a persistent tooltip appears on tap and goes only when another UI
            // element is used, so an anchor tap reveals but never dismisses a shown one.
              if (m.visible()) {
                if (!m.persistent())
                  m.dismiss()
              }
              else if (m.persistent()) {
                m.visible.set(true)
              }
            }
      }
    >
      {m.props.children}
    </View>
  )
}
