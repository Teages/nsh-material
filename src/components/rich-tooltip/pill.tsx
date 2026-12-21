/**
 * The rich tooltip's surface: the container's shape/elevation/padding frame, the optional caret,
 * the body (the headline and text block, or the caller's `content`), the inline link and the action
 * row, faded on its show and hide edges.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { JSX } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RichTooltipTokenContract } from './tokens'
import type { RichTooltipPillProps } from './types'

import { announce, computed, effect, signal, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { TooltipCaret } from '../tooltip'
import { RichTooltipActionRow } from './action-row'
import { richTooltipActionLayers, richTooltipPillFrame } from './data'
import { richTooltipPillBody } from './layout'
import { RichTooltipLinkRow } from './link-row'
import { RichTooltipPillText } from './pill-text'
import { RICH_TOOLTIP_TOKENS } from './tokens'

// UNIMPLEMENTED(role, nsh): AccessibilityRole has no `tooltip`, so the pill stays role-less, its
// children are labeled by their own guidance, and the show edge announces the text instead.
// A labeled container would also be one iOS element and hide the interactive children.

/** androidx `TextBottomPadding`, only above an action. */
const TEXT_ACTION_GAP = 16

/**
 * The pill's body block: the caller's `content` under the headline in place of the body text — read
 * ONCE, where it is placed (its getter builds it again on every read) — else the headline and the
 * body text, and nothing when the tooltip holds neither (an actions-only pill).
 */
function renderBody(
  props: RichTooltipPillProps,
  tokens: ComponentTokenTree<RichTooltipTokenContract>,
): JSX.Element | null {
  const content = props.content
  if (content === undefined && props.headline == null && props.text == null)
    return null
  return (
    <RichTooltipPillText
      headline={props.headline}
      text={props.text}
      content={content}
      tokens={tokens}
    />
  )
}

/** The pill (headline → text → link → actions), mounted fresh per show. */
export function RichTooltipPill(props: RichTooltipPillProps) {
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /** The rich Tooltip's own `md.comp.rich-tooltip.*` rows, bound to the nearest theme. */
  const tokens = useCompTokens<RichTooltipTokenContract>('richTooltip', RICH_TOOLTIP_TOKENS)
  const actionLayers = computed(() => richTooltipActionLayers(tokens))
  // For the side placements' vertical centering (a percentage translate does not exist).
  const halfHeight = signal(0)
  const placement = () => richTooltipPillBody({
    portaled: props.portaled,
    caret: props.caret,
    halfHeight: halfHeight(),
  })

  // `seq` invalidates stale fades: only the latest may report the unmount.
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // The container has no tooltip role, so the show edge announces the text (silent only when
      // there is nothing to read — a `content` body the caller left unnamed). The trigger's
      // `accessibilityDescribedBy` names this pill while mounted as the persistent description.
      if (props.announcement !== '')
        announce(props.announcement)
      return
    }
    const s = seq.n
    void (async () => {
      await pill.fadeOut()
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    // Role-less and label-less: a labeled container would be one iOS element and hide the actions.
    <View
      // Always a function: the compiler writes a non-function ref back into `props`.
      ref={node => props.onPillRef(node)}
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      onLayout={({ bounds }) => {
        halfHeight.set(bounds.size.height / 2)
        props.onPillSize({
          width: bounds.size.width,
          height: bounds.size.height,
        })
      }}
      // No `h-*`/`inset-*` that could stretch the height — the pill hugs its content.
      class={placement().class}
      style={[
        pill.style,
        placement().style,
        richTooltipPillFrame(md, tokens),
        {
          backgroundColor: tokens.container.color(),
        },
      ]}
    >
      {props.caret != null
        ? (
            <TooltipCaret
              placement={props.caret}
              color={tokens.container.color()}
              alongEdge={
                props.caret === 'above' || props.caret === 'below'
                  ? props.anchorMid
                  : undefined
              }
              onLayout={props.caretOnLayout}
              testID={props.testID
                ? `${props.testID}-caret`
                : undefined}
            />
          )
        : null}
      {/* The headline, and under it the caller's body or the text. */}
      {renderBody(props, tokens)}
      {props.link != null
        ? (
            <RichTooltipLinkRow
              label={props.link.label}
              onPress={props.link.onPress}
              tokens={tokens}
              layers={actionLayers}
              onFocus={props.onLinkFocus}
              onBlur={props.onLinkBlur}
              testID={props.testID
                ? `${props.testID}-link`
                : undefined}
            />
          )
        : null}
      {props.action != null || props.secondaryAction != null
        ? (
            <View style={{
              flexDirection: 'row',
              columnGap: 8,
              alignItems: 'center',
              marginTop: TEXT_ACTION_GAP,
            }}
            >
              {props.action != null
                ? (
                    <RichTooltipActionRow
                      label={props.action.label}
                      onPress={() => {
                        props.action?.onPress()
                        props.onHide()
                      }}
                      tokens={tokens}
                      layers={actionLayers}
                      onFocus={props.onActionFocus}
                      onBlur={props.onActionBlur}
                      testID={props.testID
                        ? `${props.testID}-action`
                        : undefined}
                    />
                  )
                : null}
              {props.secondaryAction != null
                ? (
                    <RichTooltipActionRow
                      label={props.secondaryAction.label}
                      onPress={() => {
                        props.secondaryAction?.onPress()
                        props.onHide()
                      }}
                      tokens={tokens}
                      layers={actionLayers}
                      onFocus={props.onActionFocus}
                      onBlur={props.onActionBlur}
                      testID={props.testID
                        ? `${props.testID}-action-secondary`
                        : undefined}
                    />
                  )
                : null}
            </View>
          )
        : null}
    </View>
  )
}
