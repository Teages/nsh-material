/**
 * The plain tooltip's wrapper: the trigger channels (long press, hover, focus, the AT action) that
 * write the model, the keyboard focus indicator around the wrapped content, and — when a caret asks
 * for an anchor-relative frame — the pill as its child. The caret-less pill is the Overlay `./index`
 * mounts beside this wrapper.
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
import { tooltipDescriptionScope } from './description'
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
      // The anchor the caret-less pill's Overlay places against: a signal, so the Overlay reads it
      // from JSX after the first commit.
      ref={node => m.anchorRef.set(node)}
      testID={m.props.testID}
      class={`relative ${m.props.class ?? ''}`}
      // A neutral wrapper is no focus stop, so it draws no ring: the wrapped control's own
      // `focusVisibleStyle` is the keyboard's cue. `reveal` carries visibility only.
      style={m.props.style}
      // A persistent pill's outside-press strips are cut around this wrapper's page frame: keep
      // the measured frame current while one is up (the show edge takes the first measure).
      onLayout={() => {
        if (m.persistent())
          m.measureAnchor()
      }}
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
      // The anchor wrapper is the trigger on an accessible wrapper: name the pill as its
      // description while the pill is mounted and its text adds information. A neutral wrapper is
      // out of the tree, so its child control describes itself through the provider below.
      accessibilityDescribedBy={m.neutral()
        ? undefined
        : m.describedBy()}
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
      // The ENTER edge reveals after the hover `delay` (a hand-off from another tooltip skips it);
      // a resting pointer suspends the transient timer. The OUT edge dismisses at once.
      onMouseEnter={m.props.trigger === 'controlled'
        ? undefined
        : m.hoverEnter}
      onMouseLeave={m.props.trigger === 'controlled'
        ? undefined
        : m.hoverLeave}
      // A pointer going down on the wrapper or on a control inside it cancels a reveal still
      // waiting out the delay and hides a hover pill, without claiming the press: the capture
      // phase hears the down outside-in, and it still lands on the control inside.
      onTouchStartCapture={m.props.trigger === 'controlled'
        ? undefined
        : m.hoverPressDown}
      // The wrapper is a Tab stop because it takes presses, so its own focus reveals.
      onFocus={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              m.focusRevealed.set(true)
              m.visible.set(true)
            }
      }
      // The blur that follows a focus reveal dismisses (androidx `receivedKeyboardFocus`), but
      // never a persistent pill: only an explicit dismissal closes that one.
      onBlur={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              if (!m.focusRevealed())
                return
              m.focusRevealed.set(false)
              if (m.visible() && !m.persistent())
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
      <tooltipDescriptionScope.Provider value={m.descriptionScope}>
        {m.props.children}
      </tooltipDescriptionScope.Provider>
      {/* A caret pill keeps its anchor-relative frame here; the caret-less one is the Overlay
          `./index` mounts beside this wrapper. */}
      <If when={m.mounted() && m.props.caret != null}>
        <TooltipPill
          {...m.props}
          shown={m.shown()}
          onPillRef={node => m.pillRef.set(node)}
          onExited={() => m.mounted.set(false)}
        />
      </If>
    </View>
  )
}
