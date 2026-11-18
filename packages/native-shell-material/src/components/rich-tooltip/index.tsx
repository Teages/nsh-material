/**
 * MD3 rich tooltip: a multi-line pill (headline, body, optional inline link and
 * up to two actions) that a plain tooltip's wrapper attaches to wrapped content.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Tooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/internal/BasicTooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/RichTooltipTokens.kt
 */

import type { Bounds, JSX, ViewRef, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipCaretPlacement } from '../tooltip'
import type { RichTooltipFrame } from './placement'
import type { RichTooltipTokenContract } from './tokens'
import {
  announce,
  cleanup,
  computed,
  effect,
  Keyboard,
  keymap,
  Overlay,
  platform,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, shadowWithColor, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { TOOLTIP_TRANSIENT_MS, TooltipCaret, tooltipPillPlacement } from '../tooltip'
import { holdTooltip } from '../tooltip/open-tooltips'
import { RICH_TOOLTIP_ANCHOR_GAP, RICH_TOOLTIP_WINDOW_MARGIN } from './placement'
import { RICH_TOOLTIP_TOKENS } from './tokens'

export * from './placement'
export * from './tokens'

// UNIMPLEMENTED(role, nsh): AccessibilityRole has no `tooltip`, so the pill stays role-less, its
// children are labeled by their own guidance, and the show edge announces the text instead.
// A labeled container would also be one iOS element and hide the interactive children.

const TRANSIENT_MS = TOOLTIP_TRANSIENT_MS

// NOTE: a fixed stand-in for the hub's `richTooltipMaxWidth` (320dp) — an absolutely-positioned
// pill's auto width collapses to the anchor's box and wraps one word per line.
const PILL_WIDTH = 280
const PILL_PADDING_H = 16
const PILL_PADDING_TOP = 12
const PILL_PADDING_BOTTOM = 8

/** androidx `ActionLabelMinHeight` (36dp). */
const ACTION_MIN_HEIGHT = 36

const FOCUS_RING = 3

/** No action padding row in either source; androidx delegates to the TextButton default (12). */
const ACTION_PADDING_H = 12

/** The rich tooltip's optional action: pressed while the tooltip shows. */
export interface RichTooltipAction {
  label: string
  onPress: () => void
}

/** One inline link in the rich tooltip (guidelines §Usage: hyperlinks). */
export interface RichTooltipLink {
  label: string
  /** Runs on press; unlike an action, the tooltip stays shown. */
  onPress: () => void
}

export interface RichTooltipProps {
  /** Optional headline line (title-small; the hub's subhead slot). */
  headline?: string
  /** The tooltip's body text (the hub's supporting text). */
  text: string
  /** First text button; hides the tooltip after `onPress` (rendered before `secondaryAction`). */
  action?: RichTooltipAction
  /** Second text button ("up to two"); either action keeps a no-`autoHideMs` tooltip persistent. */
  secondaryAction?: RichTooltipAction
  /** `role="link"` stop between body and buttons (accessibility.md §Focus order); keeps it shown. */
  link?: RichTooltipLink
  /** Opt-in caret triangle pointing at the anchor (default: none, as in androidx). */
  caret?: TooltipCaretPlacement
  /** Observes the caret's real rendered frame within the pill (the headless-evidence channel). */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  /** `"longpress"` (default) reveals on long press/hover/tap; `"controlled"` shows while `open`. */
  trigger?: 'longpress' | 'controlled'
  /**
   * The anchor's name when the content has no readable text (an icon-only tile). Ignored by
   * `"neutral"` and `"controlled"`, which leave the name to the control inside.
   */
  anchorLabel?: string
  /**
   * `"anchor"` (default): the wrapper is one accessibility element that offers the tooltip as a
   * labeled action. `"neutral"`: it stays out of the tree and the Tab order, so a control inside
   * keeps its own role and focus (drive the reveal with `trigger="controlled"`).
   */
  wrapper?: 'anchor' | 'neutral'
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /** Every hide request: Escape, an action press, or another tooltip taking the slot. */
  onDismiss?: () => void
  /** Auto-hide delay in ms, default 1500; with a link or action the tooltip is persistent instead. */
  autoHideMs?: number
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string
  /** Style passthrough for the wrapper. */
  style?: any
}

const IS_ANDROID = platform.os === 'android'

/** A rich tooltip anchored to wrapped content, below/trailing by default. */
export function RichTooltip(props: RichTooltipProps) {
  const md = useMaterialTheme()
  const visible = signal(false)
  const hovering = signal(false)
  // androidx's `receivedKeyboardFocus`: only a blur that follows a focus reveal dismisses.
  const focusRevealed = signal(false)
  // Focus-within: the wrapper, link and action are separate Tab stops, so a wrapper blur waits a turn.
  const wrapperFocused = signal(false)
  const actionFocused = signal(false)
  const linkFocused = signal(false)
  /** The anchor's mid, for the caret (androidx `caretX` centers on the ANCHOR); undefined until layout. */
  const anchorMid = signal<number | undefined>(undefined)
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible())
  const neutral = () => props.wrapper === 'neutral'
  // The anchor and pill frames feed the persistent tooltip's outside-press strips.
  const anchorPage = signal<RichTooltipFrame | undefined>(undefined)
  const pillPage = signal<RichTooltipFrame | undefined>(undefined)
  // A signal, not a `let`: the Overlay reads `anchor` from JSX after the first commit.
  const anchorRef = signal<ViewRef | undefined>(undefined)
  let pillNode: ViewRef | undefined
  /** What the show edge announces and the anchor's own action is labeled with. */
  const announcement = () =>
    props.headline != null
      ? `${props.headline}, ${props.text}`
      : props.text
  // The pill mounts when shown and stays mounted until its fade-out finishes.
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })

  // One tooltip at a time, shared with plain tooltips; a controlled instance asks through `onDismiss`.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          visible.set(false)
      })
    }
    else if (!isShown && releaseSlot !== undefined) {
      releaseSlot()
      releaseSlot = undefined
    }
    cleanup(() => {
      if (releaseSlot !== undefined) {
        releaseSlot()
        releaseSlot = undefined
      }
    })
  })

  const measureWrapper = () => {
    const anchor = anchorRef()
    if (anchor === undefined)
      return
    void anchor.measure().then((a) => {
      if (a !== null) {
        anchorPage.set({
          x: a.pagePosition.x,
          y: a.pagePosition.y,
          width: a.bounds.size.width,
          height: a.bounds.size.height,
        })
      }
    })
  }
  effect(() => {
    if (!shown())
      return
    windowSize()
    measureWrapper()
  })

  const dismiss = () => {
    visible.set(false)
    props.onDismiss?.()
  }

  const dismissIfFocusLeft = () => {
    setTimeout(() => {
      if (!wrapperFocused() && !actionFocused() && !linkFocused() && visible())
        dismiss()
    }, 0)
  }

  // Interactive content with no explicit `autoHideMs` is persistent; the closure keeps the timer
  // effect tracking a mid-show flip.
  const persistent = () =>
    (props.action != null || props.secondaryAction != null || props.link != null)
    && props.autoHideMs == null

  // Four fixed strips around the anchor+pill union, so the anchor's toggle and the pill stay pressable.
  const outsideStrips = computed(() => {
    if (!persistent() || !shown())
      return null
    const anchor = anchorPage()
    const pill = pillPage()
    if (anchor === undefined || pill === undefined)
      return null
    const window = windowSize()
    const left = Math.min(anchor.x, pill.x)
    const top = Math.min(anchor.y, pill.y)
    const right = Math.max(anchor.x + anchor.width, pill.x + pill.width)
    const bottom = Math.max(anchor.y + anchor.height, pill.y + pill.height)
    const strips: Array<{ left: number, top: number, width: number, height: number, testID?: string }> = []
    if (top > 0) {
      strips.push({
        left: 0,
        top: 0,
        width: window.width,
        height: top,
      })
    }
    if (bottom < window.height) {
      strips.push({
        left: 0,
        top: bottom,
        width: window.width,
        height: window.height - bottom,
        testID: props.testID
          ? `${props.testID}-catch`
          : undefined,
      })
    }
    if (left > 0) {
      strips.push({
        left: 0,
        top,
        width: left,
        height: bottom - top,
      })
    }
    if (right < window.width) {
      strips.push({
        left: right,
        top,
        width: window.width - right,
        height: bottom - top,
      })
    }
    return strips
  })

  // Transient auto-hide; the cleanup on re-run restarts or kills the timer on a mid-show flip.
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || persistent() || hovering())
      return
    const id = setTimeout(dismiss, props.autoHideMs ?? TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })

  // `when: "always"`: the default would drop Escape while any input holds the keyboard focus
  // (keymap.rs `edits_text` treats every non-typing key as one it may use).
  effect(() => {
    if (!shown())
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        dismiss()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    // The pill is a SIBLING of the pressable wrapper, which hides its children on iOS.
    <View
      class={`relative ${props.class ?? ''}`}
      style={props.style}
      onLayout={() => measureWrapper()}
    >
      <View
        ref={node => anchorRef.set(node)}
        testID={props.testID}
        accessible={neutral()
          ? false
          : undefined}
        focusable={neutral()
          ? false
          : undefined}
        // androidx `anchorSemantics`: the AT channel for "Receive a tooltip message" — nsh's long
        // press is a platform gesture, which iOS lists as no action.
        accessibilityActions={neutral() || props.trigger === 'controlled'
          ? undefined
          : [
              {
                name: 'showTooltip',
                label: announcement(),
              },
            ]}
        onAccessibilityAction={(e) => {
          if (!neutral() && props.trigger !== 'controlled' && e.actionName === 'showTooltip')
            visible.set(true)
        }}
        // An icon-only wrapped content has no readable text, so the wrapper would be unnamed.
        accessibilityLabel={neutral() || props.trigger === 'controlled'
          ? undefined
          : props.anchorLabel}
        onLayout={({ bounds }) => {
          anchorMid.set(bounds.size.width / 2)
          measureWrapper()
        }}
        onLongPress={
          props.trigger === 'controlled'
            ? undefined
            : () => visible.set(true)
        }
        onMouseEnter={
          props.trigger === 'controlled'
            ? undefined
            : () => {
                hovering.set(true)
                // Hub §Persistent: "Hovering doesn't trigger the tooltip" — so only a transient one.
                if (!persistent())
                  visible.set(true)
              }
        }
        onMouseLeave={props.trigger === 'controlled'
          ? undefined
          : () => hovering.set(false)}
        // The wrapper is a Tab stop because it takes presses, so its own focus is the reveal channel.
        onFocus={
          neutral() || props.trigger === 'controlled'
            ? undefined
            : () => {
                wrapperFocused.set(true)
                focusRevealed.set(true)
                visible.set(true)
              }
        }
        onBlur={
          neutral() || props.trigger === 'controlled'
            ? undefined
            : () => {
                wrapperFocused.set(false)
                if (!focusRevealed())
                  return
                focusRevealed.set(false)
                dismissIfFocusLeft()
              }
        }
        focusStyle={neutral()
          ? undefined
          : {
              backgroundColor: withAlpha(
                md.sys.color.onSurface(),
                md.sys.state.focus.stateLayerOpacity(),
              ),
            }}
        focusVisibleStyle={neutral()
          ? undefined
          : {
              outlineWidth: FOCUS_RING,
              outlineColor: md.sys.color.secondary(),
              outlineOffset: FOCUS_RING,
              outlineStyle: 'solid' as const,
            }}
        onPress={
          props.trigger === 'controlled'
            ? undefined
            : () => {
              // Hub §Behavior: a persistent tooltip appears on tap and goes only when another UI
              // element is used, so an anchor tap reveals but never dismisses a shown one.
                if (visible()) {
                  if (!persistent())
                    dismiss()
                }
                else if (persistent()) {
                  visible.set(true)
                }
              }
        }
      >
        {props.children}
      </View>
      {outsideStrips()?.map(strip => (
        <View
          accessible={false}
          focusable={false}
          onPress={dismiss}
          testID={strip.testID}
          style={{
            position: 'fixed',
            left: strip.left,
            top: strip.top,
            width: strip.width,
            height: strip.height,
            zIndex: 60,
          }}
        />
      ))}
      {/* Caret pills stay in the anchor's box; the caret-less pill is an Overlay (no clipping). */}
      <If when={mounted() && props.caret != null}>
        <RichTooltipPill
          {...props}
          shown={shown()}
          anchorMid={anchorMid()}
          onHide={dismiss}
          onActionFocus={() => actionFocused.set(true)}
          onActionBlur={() => {
            actionFocused.set(false)
            dismissIfFocusLeft()
          }}
          onLinkFocus={() => linkFocused.set(true)}
          onLinkBlur={() => {
            linkFocused.set(false)
            dismissIfFocusLeft()
          }}
          onPillRef={(node) => {
            pillNode = node
          }}
          onPillSize={() => {
            void pillNode?.measure().then((frame) => {
              if (frame !== null) {
                pillPage.set({
                  x: frame.pagePosition.x,
                  y: frame.pagePosition.y,
                  width: frame.bounds.size.width,
                  height: frame.bounds.size.height,
                })
              }
            })
          }}
          onExited={() => mounted.set(false)}
        />
      </If>
      <If when={mounted() && props.caret == null && anchorRef() != null}>
        <Overlay
          anchor={anchorRef() ?? null}
          placement="bottom"
          align="start"
          offset={RICH_TOOLTIP_ANCHOR_GAP}
          margin={RICH_TOOLTIP_WINDOW_MARGIN}
        >
          <RichTooltipPill
            {...props}
            portaled
            shown={shown()}
            anchorMid={anchorMid()}
            onHide={dismiss}
            onActionFocus={() => actionFocused.set(true)}
            onActionBlur={() => {
              actionFocused.set(false)
              dismissIfFocusLeft()
            }}
            onLinkFocus={() => linkFocused.set(true)}
            onLinkBlur={() => {
              linkFocused.set(false)
              dismissIfFocusLeft()
            }}
            onPillRef={(node) => {
              pillNode = node
            }}
            onPillSize={() => {
              void pillNode?.measure().then((frame) => {
                if (frame !== null) {
                  pillPage.set({
                    x: frame.pagePosition.x,
                    y: frame.pagePosition.y,
                    width: frame.bounds.size.width,
                    height: frame.bounds.size.height,
                  })
                }
              })
            }}
            onExited={() => mounted.set(false)}
          />
        </Overlay>
      </If>
    </View>
  )
}

/** The rich tooltip's own props plus the mounted pill's shown state, hide path and reports. */
type RichTooltipPillProps = RichTooltipProps & {
  shown: boolean
  anchorMid?: number
  /** The surrounding Overlay places the pill; it stays in normal flow. */
  portaled?: boolean
  onHide: () => void
  onActionFocus: () => void
  onActionBlur: () => void
  onLinkFocus: () => void
  onLinkBlur: () => void
  onPillRef: (node: ViewRef) => void
  onPillSize: (size: { width: number, height: number }) => void
  onExited: () => void
}

/** The pill's container frame: shape/elevation rows plus the 16/12/8 padding and the fixed width. */
function pillFrame(md: BaseTheme, tokens: ComponentTokenTree<RichTooltipTokenContract>): ViewStyle {
  const elevation = tokens.container.elevation()
  const boxShadow = shadowWithColor(elevation.boxShadow, tokens.container.shadowColor())
  return {
    width: PILL_WIDTH,
    paddingLeft: PILL_PADDING_H,
    paddingRight: PILL_PADDING_H,
    paddingTop: PILL_PADDING_TOP,
    paddingBottom: PILL_PADDING_BOTTOM,
    // 48 = the container min side for a `full` corner override.
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 48),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
  }
}
/** androidx `HeightFromSubheadToTextFirstLine` (24dp baseline) minus the title-small line box. */
const SUBHEAD_GAP = 4
/** androidx `TextBottomPadding`, only above an action. */
const TEXT_ACTION_GAP = 16

/** The pill (headline → text → link → actions), mounted fresh per show. */
function RichTooltipPill(props: RichTooltipPillProps) {
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /** The rich Tooltip's own `md.comp.rich-tooltip.*` rows, bound to the nearest theme. */
  const tokens = useCompTokens<RichTooltipTokenContract>('richTooltip', RICH_TOOLTIP_TOKENS)
  // Each composite reads its own per-state row, so a themed color or opacity reaches the paint.
  const actionLayers = computed(() => {
    const container = tokens.container.color()
    const hover = tokens.action.hover.stateLayer
    const focus = tokens.action.focus.stateLayer
    const pressed = tokens.action.pressed.stateLayer
    return {
      ripple: withAlpha(pressed.color(), pressed.opacity()),
      hover: stateLayerBackground(container, hover.color(), hover.opacity()),
      focus: stateLayerBackground(container, focus.color(), focus.opacity()),
    }
  })
  // For the side placements' vertical centering (a percentage translate does not exist).
  const halfHeight = signal(0)
  const placement = () => {
    if (props.portaled)
      return { class: '', style: {} }
    if (props.caret != null) {
      return tooltipPillPlacement(props.caret, {
        align: 'leading',
        halfHeight: halfHeight(),
      })
    }
    return {
      class: 'absolute top-full left-0 z-50',
      style: { marginTop: RICH_TOOLTIP_ANCHOR_GAP },
    }
  }

  // `seq` invalidates stale fades: only the latest may report the unmount.
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // The container has no tooltip role, so the show edge's announcement is the AT channel.
      announce(props.headline != null
        ? `${props.headline}, ${props.text}`
        : props.text)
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
        pillFrame(md, tokens),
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
      {props.headline != null
        ? (
            <Text style={[
              tokens.subhead.type(),
              {
                color: tokens.subhead.color(),
              },
            ]}
            >
              {props.headline}
            </Text>
          )
        : null}
      <Text
        style={[
          tokens.supportingText.type(),
          {
            color: tokens.supportingText.color(),
            ...(props.headline != null
              ? { marginTop: SUBHEAD_GAP }
              : {}),
          },
        ]}
      >
        {props.text}
      </Text>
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

/** The inline link: the action label's rows plus a house underline (no link row exists). */
function RichTooltipLinkRow(props: {
  label: string
  onPress: () => void
  tokens: ComponentTokenTree<RichTooltipTokenContract>
  layers: () => { ripple: string, hover: string, focus: string }
  onFocus: () => void
  onBlur: () => void
  testID?: string
}) {
  const focused = signal(false)
  const hovered = signal(false)
  return (
    <View
      role="link"
      accessibilityLabel={props.label}
      focusable
      hitSlop={hitSlopForTarget(ACTION_MIN_HEIGHT, ACTION_MIN_HEIGHT)}
      testID={props.testID}
      onPress={props.onPress}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
      onFocus={() => {
        focused.set(true)
        props.onFocus()
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur()
      }}
      hoverStyle={{ backgroundColor: props.layers().hover }}
      focusStyle={{ backgroundColor: props.layers().focus }}
      style={{
        alignSelf: 'flex-start',
        marginTop: 8,
        marginBottom: 8,
        paddingLeft: 4,
        paddingRight: 4,
        borderRadius: 4,
      }}
    >
      <Text style={[
        props.tokens.action.labelText.type(),
        {
          color: focused()
            ? props.tokens.action.focus.labelText.color()
            : hovered()
              ? props.tokens.action.hover.labelText.color()
              : props.tokens.action.labelText.color(),
          textDecorationLine: 'underline',
        },
      ]}
      >
        {props.label}
      </Text>
    </View>
  )
}

/**
 * The action text button: ripple + own-frame state layers over the pill, 36dp min height.
 * NOTE: `Text` has no hover/focus style, so the four label color rows resolve here, from the
 * same edges that drive the layers (pressed > focused > hovered > rest).
 */
function RichTooltipActionRow(props: {
  label: string
  onPress: () => void
  tokens: ComponentTokenTree<RichTooltipTokenContract>
  layers: () => { ripple: string, hover: string, focus: string }
  onFocus: () => void
  onBlur: () => void
  testID?: string
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const interaction = signal({ hover: false, focus: false, pressed: false })
  const setInteraction = (patch: Partial<{ hover: boolean, focus: boolean, pressed: boolean }>) =>
    interaction.update(s => ({
      ...s,
      ...patch,
    }))
  const labelColor = () => {
    const s = interaction()
    const row = s.pressed
      ? props.tokens.action.pressed
      : s.focus
        ? props.tokens.action.focus
        : s.hover
          ? props.tokens.action.hover
          : null
    return row === null
      ? props.tokens.action.labelText.color()
      : row.labelText.color()
  }
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      // The 48dp accessibility target comes from the invisible hit slop, not the 36dp visible row.
      hitSlop={hitSlopForTarget(ACTION_MIN_HEIGHT, ACTION_MIN_HEIGHT)}
      testID={props.testID}
      onPress={props.onPress}
      onTouchStart={ripple.touchProps.onTouchStart}
      onMouseEnter={() => setInteraction({ hover: true })}
      onMouseLeave={() => {
        setInteraction({ hover: false })
      }}
      onFocus={() => {
        setInteraction({ focus: true })
        props.onFocus()
      }}
      onBlur={() => {
        setInteraction({ focus: false })
        props.onBlur()
      }}
      onPressDown={(e) => {
        ripple.touchProps.onPressDown(e)
        setInteraction({ pressed: true })
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp()
        setInteraction({ pressed: false })
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: props.layers().ripple, foreground: true },
      }}
      style={{
        minHeight: ACTION_MIN_HEIGHT,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: ACTION_PADDING_H,
        paddingRight: ACTION_PADDING_H,
        // corner-full on the 36dp min side; no hub action-shape row.
        borderRadius: cornerRadiusFrom(md, 'full', ACTION_MIN_HEIGHT),
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: props.layers().hover }}
      focusStyle={{ backgroundColor: props.layers().focus }}
    >
      {/* The pressed ink (non-Android), clipped by this view's `overflow: hidden`. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.tokens.action.pressed.stateLayer.color())}
      <Text style={[
        props.tokens.action.labelText.type(),
        {
          color: labelColor(),
        },
      ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
