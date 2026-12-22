/**
 * The rich tooltip's wrapper: on the default trigger and an `"anchor"` wrapper, one accessibility
 * element that offers the tooltip as a labeled action, with the long-press/hover/focus/tap channels
 * that write the model and the keyboard focus indicator around the wrapped content. A `"neutral"
 * wrapper — or `trigger="hover"` — is a pointer (and touch long-press) target alone: no element, no
 * Tab stop, no press of its own, so a control inside keeps all of its own. Under the hover-only
 * trigger a pointer going down anywhere inside hides the tooltip; the press itself is not taken.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/BasicTooltip.kt
 */

import type { RichTooltipModel } from './model'

import { View } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { tooltipDescriptionScope } from '../tooltip/description'
import { richTooltipFocusRing } from './data'

/** The wrapped content and every trigger channel; the pill is a sibling, never a child. */
export function RichTooltipAnchor(props: { model: RichTooltipModel }) {
  const md = useMaterialTheme()
  const m = props.model

  return (
    <View
      ref={node => m.anchorRef.set(node)}
      testID={m.props.testID}
      class="relative"
      accessible={m.neutral()
        ? false
        : undefined}
      focusable={m.neutral()
        ? false
        : undefined}
      // androidx `anchorSemantics`: the AT channel for "Receive a tooltip message" — nsh's long
      // press is a platform gesture, which iOS lists as no action. A neutral wrapper has none (the
      // control inside keeps its own actions), nor has a controlled or a hover-only tooltip.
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
          m.reveal()
      }}
      // An icon-only wrapped content has no readable text, so the wrapper would be unnamed.
      accessibilityLabel={m.neutral() || m.props.trigger === 'controlled'
        ? undefined
        : m.props.anchorLabel}
      // The anchor wrapper is the trigger on an accessible wrapper: name the pill as its
      // description while the pill is mounted and its text adds information. A neutral wrapper is
      // out of the tree, so its child control describes itself through the provider below.
      accessibilityDescribedBy={m.neutral()
        ? undefined
        : m.describedBy()}
      onLayout={({ bounds }) => {
        m.anchorMid.set(bounds.size.width / 2)
        m.measureWrapper()
      }}
      // The touch long press reveals on the default trigger, whichever the wrapper: a neutral one
      // keeps the channel, as the control inside has no long press of its own to reveal with.
      onLongPress={m.longpress()
        ? m.reveal
        : undefined}
      onMouseEnter={m.props.trigger === 'controlled'
        ? undefined
        : m.hoverEnter}
      onMouseLeave={m.props.trigger === 'controlled'
        ? undefined
        : m.hoverLeave}
      // The hover-only trigger steps aside for a press: a pointer going down on the anchor or a
      // control in it hides the tooltip and cancels a reveal in flight. The capture phase hears the
      // down outside-in without claiming it — the press still lands on the control inside, or falls
      // through a bare tile to what is behind — so nothing else about the wrapper changes.
      onTouchStartCapture={m.props.trigger === 'hover'
        ? m.hoverPressDown
        : undefined}
      // The wrapper is a Tab stop because it takes presses, so its own focus is the reveal channel.
      onFocus={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              if (m.disabled())
                return
              m.wrapperFocused.set(true)
              m.focusRevealed.set(true)
              m.reveal()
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
      // The focus layer and ring both follow `focus-visible:`: the focus a press
      // leaves behind draws neither.
      focusVisibleStyle={m.neutral()
        ? undefined
        : {
            backgroundColor: withAlpha(
              md.sys.color.onSurface(),
              md.sys.state.focus.stateLayerOpacity(),
            ),
            ...richTooltipFocusRing(md),
          }}
      // The wrapper's own press — the default trigger on an `"anchor"` wrapper. A neutral one takes
      // no press, so the tap on a control inside is that control's alone.
      onPress={
        m.neutral() || m.props.trigger === 'controlled'
          ? undefined
          : () => {
              if (m.disabled())
                return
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
      <tooltipDescriptionScope.Provider value={m.descriptionScope}>
        {m.props.children}
      </tooltipDescriptionScope.Provider>
      {/* The zero-width, full-height strip at the anchor's trailing edge: the caret-less pill's
          Overlay anchor, so its default position is the parent's bottom-right corner (x at the
          anchor's right edge, y below its bottom) while still following the anchor's layout. */}
      <View
        ref={node => m.cornerRef.set(node)}
        accessible={false}
        focusable={false}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: 0,
          pointerEvents: 'none',
        }}
      />
    </View>
  )
}
