/**
 * The plain tooltip's wrapper: the trigger channels (long press, hover, focus, the AT action) that
 * write the model, the keyboard focus indicator around the wrapped content, and the pill as its
 * child.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 */

import type { ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipModel } from './model'

import { View } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { TooltipPill } from './pill'

/** NOTE: no tooltip `focus.indicator` row exists; the ring reads the sys rows. */
function tooltipFocusRing(md: BaseTheme): ViewStyle {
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

/** The wrapped content and every trigger channel; the pill mounts inside it. */
export function TooltipAnchor(props: { model: TooltipModel }) {
  const md = useMaterialTheme()
  const m = props.model

  return (
    <View
      testID={m.props.testID}
      class={`relative ${m.props.class ?? ''}`}
      style={[
        m.props.style,
        // A neutral wrapper is not a stop, so the caller's `reveal` stands in for `focus-visible:`.
        m.props.reveal === true
          // eslint-disable-next-line no-restricted-syntax -- the wrapper is no focus stop, so the caller's `reveal` signal is the gate
          ? tooltipFocusRing(md)
          : {},
      ]}
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither.
      focusVisibleStyle={m.neutral()
        ? undefined
        : {
            backgroundColor: withAlpha(
              md.sys.color.onSurface(),
              md.sys.state.focus.stateLayerOpacity(),
            ),
            ...tooltipFocusRing(md),
          }}
      // A pressable wrapper becomes one element on iOS and hides its children.
      accessible={m.neutral()
        ? false
        : undefined}
      focusable={m.neutral()
        ? false
        : undefined}
      // androidx `anchorSemantics`: the AT channel for "receive a tooltip message".
      accessibilityActions={m.neutral() || m.props.trigger === 'controlled'
        ? undefined
        : [
            { name: 'showTooltip', label: m.props.label },
          ]}
      onAccessibilityAction={(e) => {
        if (!m.neutral() && m.props.trigger !== 'controlled' && e.actionName === 'showTooltip')
          m.visible.set(true)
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
              // Only the ENTER edge reveals; the OUT edge is the linger's, handled by the timer.
              m.visible.set(true)
            }
      }
      onMouseLeave={m.props.trigger === 'controlled'
        ? undefined
        : () => m.hovering.set(false)}
      // The wrapper is a Tab stop because it takes presses, so its own focus reveals.
      onFocus={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              m.focusRevealed.set(true)
              m.visible.set(true)
            }
      }
      onBlur={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              if (!m.focusRevealed())
                return
              m.focusRevealed.set(false)
              if (m.visible())
                m.visible.set(false)
            }
      }
      onPress={
        m.props.trigger === 'controlled'
          ? undefined
          : () => {
              if (m.visible())
                m.visible.set(false)
            }
      }
    >
      {m.props.children}
      <If when={m.mounted()}>
        <TooltipPill
          {...m.props}
          shown={m.shown()}
          onExited={() => m.mounted.set(false)}
        />
      </If>
    </View>
  )
}
