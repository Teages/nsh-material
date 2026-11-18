/**
 * MD3 rich tooltip: a multi-line pill (headline, body, optional inline link
 * and up to two actions) that extends the plain variant. Its interactive
 * content is pressable while shown, and an interactive tooltip with no
 * `autoHideMs` is persistent instead of transient.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Tooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/internal/BasicTooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/RichTooltipTokens.kt
 *
 * nsh limits: the pill is a FIXED 280pt width — absolutely-positioned children
 * are measured against the anchor's box, so an auto-width pill would collapse
 * and wrap one word per line (the official intrinsic sizing up to
 * `richTooltipMaxWidth` 320dp is the recorded approximation). The caret-less
 * pill is an Overlay below the anchor and aligned to its leading edge
 * (guidelines "bottom right": the card extends into the free space beside
 * the parent, and the core flips/clamps it to stay on screen). An Overlay
 * sits outside ancestor clipping and above later siblings, so a scroll view
 * cannot crop it and the next section cannot paint over it. ./placement is
 * the 8dp-snapped form of that rule. The pill container has no tooltip ROLE
 * in nsh (see the UNIMPLEMENTED note):
 * it stays neutral, its headline/text/link/actions are labeled by their own
 * guidance, and the show edge announces the text. The wrapper mirrors the plain tooltip's anchor/neutral
 * contracts; the pill is a SIBLING of the pressable wrapper (not its child),
 * so the wrapper's one-element anchor representation cannot hide the pill's
 * action on iOS. The persistence matrix lives in `RICH_TOOLTIP`'s docs below
 * and the token rows in ./tokens.ts.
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

// UNIMPLEMENTED(role, platform limitation): nsh's AccessibilityRole has no `tooltip` — .nsh/types/nsh/types.d.ts:644 lists 41 values and none is tooltip. The pill therefore stays role-less (no unrelated role), its headline/text/link/actions are labeled by their own guidance, and the show edge announces the text — the plain variant's "or similar" live-region channel. The neutral wrapper keeps the pill's interactive children reachable; a labeled container would be one iOS element and hide them.

/**
 * The transient default, shared with the plain variant (hub/androidx 1500ms).
 * With an action and no explicit `autoHideMs` the tooltip is persistent
 * instead.
 */
const TRANSIENT_MS = TOOLTIP_TRANSIENT_MS

/**
 * The pill's measurements from the hub's "Rich tooltip measurements" table
 * (sides 16, top 12, bottom 8). `PILL_WIDTH` is the recorded engineering
 * approximation of `richTooltipMaxWidth` (320dp) — see the header.
 */
const PILL_WIDTH = 280
const PILL_PADDING_H = 16
const PILL_PADDING_TOP = 12
const PILL_PADDING_BOTTOM = 8

/** The action label's minimum height: androidx `ActionLabelMinHeight` (36dp). */
const ACTION_MIN_HEIGHT = 36

/**
 * Keyboard-focus ring on the anchor. Same local 3dp secondary outline as
 * the plain tooltip: the hub publishes no tooltip focus-indicator row.
 */
const FOCUS_RING = 3

/**
 * The action host's horizontal padding. Neither source publishes an action
 * padding row (androidx delegates to the TextButton defaults).
 */
const ACTION_PADDING_H = 12

/** The rich tooltip's optional action: pressed while the tooltip shows. */
export interface RichTooltipAction {
  /** The action button's label (text-button style, `primary`). */
  label: string
  /** Called when the action is pressed; the tooltip hides afterwards. */
  onPress: () => void
}

/** One inline link in the rich tooltip (guidelines §Usage: hyperlinks). */
export interface RichTooltipLink {
  /** Its visible and accessible name. */
  label: string
  /** Called on press; unlike an action, the tooltip stays shown. */
  onPress: () => void
}

export interface RichTooltipProps {
  /**
   * Optional headline line (the `titleSmall` typescale, the hub's
   * subhead slot).
   */
  headline?: string
  /** The tooltip's body text (required; the hub's supporting text). */
  text: string
  /**
   * The first text button (the primary action). It hides the tooltip after
   * `onPress`; with `secondaryAction` it renders first, so focus reaches it
   * before the secondary one.
   */
  action?: RichTooltipAction
  /**
   * The second text button (guidelines §Text buttons: "up to two"). Rendered
   * after `action` and also hides the tooltip after its press. Either action
   * keeps a no-`autoHideMs` tooltip persistent.
   */
  secondaryAction?: RichTooltipAction
  /**
   * One inline link between the body and the text buttons (accessibility.md
   * §Focus order: parent → inline link → text button; guidelines §Usage:
   * "subhead, buttons, and hyperlinks"). It is its own `role="link"` Tab stop;
   * pressing it keeps the tooltip shown. A link alone also makes the tooltip
   * persistent (it is interactive content).
   */
  link?: RichTooltipLink
  /**
   * Opt-in caret triangle pointing at the anchor (androidx surface —
   * the plain tooltip's §CARET applies; default: none, as in androidx).
   * The placement also positions the pill.
   */
  caret?: TooltipCaretPlacement
  /**
   * Observes the caret's REAL rendered frame within the pill (the
   * headless-evidence channel — the plain tooltip's prop doc applies).
   */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  /**
   * `"longpress"` (default) reveals on long press (and, when transient,
   * on hover; when persistent, on the wrapper tap — the hub's click/tap
   * trigger) with the persistence matrix; `"controlled"` shows while
   * `open` is true and reports `onDismiss`.
   */
  trigger?: 'longpress' | 'controlled'
  /**
   * The anchor element's own name when the wrapped content has no readable
   * text — the pressable wrapper IS the trigger (an icon-only tile), so it
   * needs the trigger's label (accessibility.md §Labeling elements: "Label
   * all elements in the tooltip according to their own accessibility
   * guidance"). Omitted, the wrapper reads the wrapped content's text. A
   * `wrapper="neutral"` wrapper ignores it (the control inside names itself),
   * and so does `trigger="controlled"` (the wrapper is not the trigger then —
   * the caller's control owns the reveal and its own name).
   */
  anchorLabel?: string
  /**
   * How the wrapper sits in the accessibility tree and the Tab order (the
   * plain tooltip's contract):
   * - `"anchor"` (default): the wrapper is the reveal host and ONE
   *   accessibility element reading the wrapped content; it also offers the
   *   tooltip as an accessibility action labeled with its text (the AT
   *   channel for "Receive a tooltip message"). Use it around plain,
   *   non-interactive content.
   * - `"neutral"`: the wrapper stays out of the tree and the Tab order
   *   (`accessible={false}`, `focusable={false}`), so a CONTROL inside keeps
   *   its own element, role and focus. The control owns the focus (a focused
   *   control does not bubble focus here); drive the reveal with
   *   `trigger="controlled"` for keyboard/AT users, or let pointer hover
   *   reveal a transient one.
   */
  wrapper?: 'anchor' | 'neutral'
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /**
   * Called on every hide request: Escape, the action press, and (in
   * controlled mode) the caller's own dismissal path.
   */
  onDismiss?: () => void
  /**
   * Long-press mode's auto-hide delay in ms. Default 1500 without
   * interactive content; with a link or any action the tooltip is PERSISTENT
   * unless this is set explicitly (the caller's explicit choice to time it).
   */
  autoHideMs?: number
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string
  /** Style passthrough for the wrapper. */
  style?: any
}

/**
 * Android gets its pressed feedback from the native ripple (the single
 * press-feedback strategy); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * A rich tooltip anchored to wrapped content — below/trailing by default,
 * with an optional headline, inline link and up to two pressable actions.
 */
export function RichTooltip(props: RichTooltipProps) {
  const md = useMaterialTheme()
  const visible = signal(false)
  // Pointer-over flag (desktop): suspends the transient timer while the
  // pointer rests on the wrapper, and reveals TRANSIENT tooltips on the
  // enter edge (a persistent one is long-press/click-only — hub:
  // "Hovering doesn't trigger the tooltip").
  const hovering = signal(false)
  // Whether the KEYBOARD focus is what put the tooltip up (androidx's
  // `receivedKeyboardFocus`): only a blur that follows a focus reveal
  // dismisses — a blur while the pointer keeps it up must not.
  const focusRevealed = signal(false)
  // Focus-within tracking: the wrapper, link and action buttons are
  // separate Tab stops (hub accessibility: focus order moves top to bottom
  // between the tooltip's interactive elements). A bare wrapper blur cannot
  // dismiss before the next content focus edge arrives, or that control
  // would unmount mid-Tab (macOS/web traverse pressables). A zero-delay
  // check runs after the next focus edge and hides only when focus truly
  // left the content group.
  const wrapperFocused = signal(false)
  const actionFocused = signal(false)
  const linkFocused = signal(false)
  // The anchor's horizontal mid within the pill's coordinate space, for
  // the caret (androidx caretX centers the caret on the ANCHOR): the
  // wrapper IS the anchor (absolute children don't contribute to its
  // layout), so its half width is the caret's along-edge offset for the
  // leading-aligned pill. Undefined until the first layout — the caret
  // defaults to the pill's midpoint.
  const anchorMid = signal<number | undefined>(undefined)
  // Controlled mode takes its visibility from the caller's `open`; the
  // internal signal only drives long-press mode.
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible())
  // `wrapper="neutral"` keeps the wrapper out of the tree and the Tab order
  // (props doc): the control inside stays the one element and the one stop.
  const neutral = () => props.wrapper === 'neutral'
  // The anchor's page frame feeds the persistent tooltip's outside-press
  // hole. The caret-less pill itself is placed by an Overlay on this anchor,
  // so it follows the anchor and is not clipped by a scroll ancestor.
  const anchorPage = signal<RichTooltipFrame | undefined>(undefined)
  const pillPage = signal<RichTooltipFrame | undefined>(undefined)
  // A signal, not a plain let: the Overlay's `anchor` is read from JSX, and
  // the ref is assigned after the first commit. A let captured at body time
  // would stay undefined.
  const anchorRef = signal<ViewRef | undefined>(undefined)
  let pillNode: ViewRef | undefined
  /**
   * What the show edge announces and what the anchor's accessibility action
   * is labeled with: the subhead and supporting text (the action is a control
   * with its own label; accessibility.md §Labeling elements labels the
   * tooltip's elements by their own guidance).
   */
  const announcement = () =>
    props.headline != null
      ? `${props.headline}, ${props.text}`
      : props.text
  // The pill mounts when shown and STAYS mounted until its fade-out
  // finishes (RichTooltipPill reports back via `onExited`).
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })

  // One tooltip at a time, shared with plain tooltips. A controlled
  // instance cannot clear `open` itself — it asks through `onDismiss`.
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
  // Measure on show (and when the window changes); onLayout below re-measures
  // runtime anchor resizes.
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

  /** Every hide path funnels through here. */
  const dismissIfFocusLeft = () => {
    setTimeout(() => {
      if (!wrapperFocused() && !actionFocused() && !linkFocused() && visible())
        dismiss()
    }, 0)
  }

  // Persistence: an action (either button) or an inline link with no
  // explicit autoHideMs is the official persistent interactive tooltip — NO
  // timer at all (the link is interactive content and must stay reachable).
  // An explicit autoHideMs wins: the caller chose timing.
  // A CLOSURE, not a body capture: the body runs once (reactivity.md), so
  // `props.action != null && props.autoHideMs == null` here would freeze
  // the policy at creation and dynamic updates would never respond. The
  // reads happen when the closure runs — inside the timer effect (tracked
  // scope) the effect therefore re-runs on action/autoHideMs changes.
  const persistent = () =>
    (props.action != null || props.secondaryAction != null || props.link != null)
    && props.autoHideMs == null

  // A persistent tooltip's outside-interaction layer: four fixed views around
  // the measured anchor+pill union, leaving the anchor and the pill pressable
  // (the anchor's own toggle and the pill's link/actions stay live). This is
  // the in-place form of OutsideCatcher's anchor hole; fixed positioning
  // reaches the root window from the tooltip's place in the tree.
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

  // Auto-hide while shown in long-press mode — transient tooltips (the
  // 1500 default) and any explicitly timed one; never when persistent,
  // controlled, or pointer-hovered. The effect's cleanup clears the timer
  // on hide and unmount (tooltip.tsx's pattern) — and on RE-RUN, which is
  // what makes mid-show flips behave: all five reads (`trigger`,
  // `visible`, `persistent`'s action/autoHideMs, `hovering` — the delay
  // also read before `setTimeout` is called) happen while the effect body
  // runs, so e.g. an action arriving mid-show re-runs the effect, the
  // cleanup kills the pending timer, and the persistent early-return
  // leaves it dead; losing the action re-runs and starts the 1500ms
  // timer; a new autoHideMs restarts it at the new delay; a pointer
  // entering suspends, leaving resumes the linger. Nothing is read
  // asynchronously (reactivity.md §Common mistakes).
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || persistent() || hovering())
      return
    const id = setTimeout(dismiss, props.autoHideMs ?? TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })

  // Escape hides while shown — binding scoped to the shown state (effect +
  // cleanup) with when:"always" and dialog.tsx's close path
  // (Keyboard.dismiss() then hide): the default `when` would drop Escape
  // while any input holds the keyboard focus — keymap.rs `edits_text`
  // treats every non-typing key as one it may use (header note §Keyboard).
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
    // The outer box is the pill's positioned ancestor and holds the caller's
    // layout; the press/focus host is the inner wrapper around the anchor
    // content. Keeping the pill a SIBLING (not a child) of that wrapper is
    // what keeps the wrapper's one-element anchor contract from swallowing
    // the pill's action on iOS (a pressable element hides its children) —
    // the focus order stays parent -> tooltip elements.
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
        // androidx `anchorSemantics`: the anchor offers the tooltip as an
        // accessibility action labeled with its text — the switch/AT channel
        // for "Receive a tooltip message" (nsh's long press is a platform
        // gesture, which iOS does not list as an action). A neutral wrapper has
        // no element to hang it on, and a controlled one has no visibility to
        // change (the caller owns it).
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
        // The trigger's name: an icon-only wrapped content has no readable
        // text, so the wrapper would be an unnamed button. A neutral wrapper
        // leaves the name to the control inside.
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
                // Hub §Behavior: hover shows on desktop — but §Persistent
                // rich tooltips: "Hovering doesn't trigger the tooltip".
                if (!persistent())
                  visible.set(true)
              }
        }
        onMouseLeave={props.trigger === 'controlled'
          ? undefined
          : () => hovering.set(false)}
        // Keyboard focus reveal (header §Reveal): the wrapper is a Tab stop
        // because it takes presses, so its own focus events are the channel
        // androidx's keyboardBehavior listens on.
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
                // The action may be the very next Tab stop: defer the hide one
                // turn so its onFocus can cancel this blur (focus-within).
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
        // The action's ring is the KEYBOARD cue (`focus-visible:`); the state
        // layer above stays on `focus:`.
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
              // Wrapper-tap policy (hub §Behavior): "Persistent rich tooltips
              // only appear when clicked or tapped" — a tap on the parent
              // element reveals a HIDDEN persistent one, and an up one stays
              // ("only disappear once a person interacts with another UI
              // element" — an accidental anchor tap must never dismiss it
              // mid-action-click; Escape and the action are its paths out;
              // the long press stays as androidx's touch gesture). A transient
              // tooltip keeps the section's hover / tap-and-hold reveal — its
              // tap only dismisses a shown one. Event handlers run untracked
              // (reactivity.md), so the closure reads the CURRENT
              // action/autoHideMs at press time.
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
      {/* Caret placements stay in the anchor's box: the triangle is
          positioned against that box. The caret-less card is an Overlay
          so a scroll ancestor cannot clip it and the next section cannot
          paint over it. `shown` is a prop of a stable pill either way, so
          the exit fade runs on the same instance. */}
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

/**
 * Props of the mounted pill: the rich tooltip's own plus the shown state
 * (a getter — `shown={shown()}` stays reactive), the anchor's horizontal
 * mid (the caret's along-edge offset), the outer hide path (the action
 * press funnels through it — every hide ends in the same `shown` flip
 * that drives the exit) and the unmount report.
 */
type RichTooltipPillProps = RichTooltipProps & {
  shown: boolean
  anchorMid?: number
  /**
   * Caret-less pills are placed by the surrounding Overlay, so the pill
   * itself stays in normal flow. Caret pills keep their absolute frame.
   */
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

/**
 * The pill's container frame minus its background and anchor gap: the container
 * spec rows are component tokens (`container.shape` feeds the corner,
 * `container.elevation` is re-tinted by `container.shadowColor` through
 * `shadowWithColor`), the 16/12/8 padding and the fixed width are the renderer
 * constants above. The anchor gap rides the per-placement style
 * (`tooltipPillPlacement`). `md` is the reading theme the calling component
 * bound in its body.
 */
function pillFrame(md: BaseTheme, tokens: ComponentTokenTree<RichTooltipTokenContract>): ViewStyle {
  const elevation = tokens.container.elevation()
  const boxShadow = shadowWithColor(elevation.boxShadow, tokens.container.shadowColor())
  return {
    width: PILL_WIDTH,
    paddingLeft: PILL_PADDING_H,
    paddingRight: PILL_PADDING_H,
    paddingTop: PILL_PADDING_TOP,
    paddingBottom: PILL_PADDING_BOTTOM,
    // 48 = the recorded container min side for a `full` corner override (the
    // hub's corner-medium needs no per-side math).
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 48),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
  }
}
/**
 * The headline→body gap: androidx `HeightFromSubheadToTextFirstLine` (24dp
 * baseline-to-baseline) minus the 20px title-small line box; nsh has no
 * `paddingFromBaseline`, so the box gap is the approximation.
 */
const SUBHEAD_GAP = 4
/** The body→action gap: androidx `TextBottomPadding`, only above an action. */
const TEXT_ACTION_GAP = 16

/**
 * The pill (headline → text → action). Mounted fresh per show
 * (RichTooltip's `<If>` re-creates it); the fade spring starts from 0 and
 * the shown-effect below fades it in, so every appearance animates.
 */
function RichTooltipPill(props: RichTooltipPillProps) {
  // The full androidx tooltip pair: alpha on FastEffects, scale on
  // FastSpatial — the plain tooltip's citation applies here too; see
  // createSpringFade's `spatial` axis.
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /**
   * The rich Tooltip's own component tokens (`md.comp.rich-tooltip.*` — the
   * `comp.richTooltip` namespace), bound to the nearest theme — so an
   * unregistered tooltip still resolves the defaults, and the caller reads the
   * value the pill paints.
   */
  const tokens = useCompTokens<RichTooltipTokenContract>('richTooltip', RICH_TOOLTIP_TOKENS)
  // Only the action's genuine state-layer composites stay computed; every
  // plain leaf is read at the View/Text that consumes it.
  // The three per-state rows are separate leaves now
  // (action.<hover|focus|pressed>.state-layer.{color,opacity}), so each
  // composite reads ITS OWN row — a themed per-state color or opacity reaches
  // the paint (no shared shorthand left).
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
  // The pill's own half height, for the side placements' vertical
  // centering (a percentage translate does not exist): measured from the
  // first layout — 0 until then, corrected on the next frame.
  const halfHeight = signal(0)
  // Explicit caret placements keep the shared plain-tooltip geometry.
  // A portaled caret-less pill is positioned by its Overlay (below, leading
  // edge, window clamp). The absolute fallback is the same leading edge,
  // used only if the pill is mounted before the anchor ref exists.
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

  // Exit bookkeeping (dialog.tsx's): `seq` invalidates stale fades —
  // only the LATEST may report the unmount. A re-show during a fade-out
  // just re-targets the one spring (no replay machinery).
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // Announce the subhead + text on the show edge: the container has no
      // tooltip role, so the live-region primitive is the "or similar" AT
      // delivery channel (the plain tooltip's show edge does the same). The
      // action is not announced — it is its own labeled button.
      announce(props.headline != null
        ? `${props.headline}, ${props.text}`
        : props.text)
      return
    }
    const s = seq.n
    void (async () => {
      await pill.fadeOut()
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    // The container stays ROLE-LESS and LABEL-LESS: nsh has no tooltip role
    // (the UNIMPLEMENTED note at the top), and a labeled non-container would
    // be one iOS element that hides the action inside. The children are
    // labeled by their own guidance; the show edge announces the text.
    <View
      // Always a function: the compiler writes anything a ref is not (a
      // signal or a function) back into `props`, which is read-only.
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
      // Explicit fixed width, not the official max-width-320 intrinsic
      // sizing: an absolute pill's auto width collapses to the anchor's box,
      // and a definite width is what makes the body wrap at the panel's own
      // content width (280 − 32 padding). Above/below the pill leads at the
      // wrapper's left edge; beside it (start/end) the placement's insets take
      // over. No `h-*`/`inset-*` that could stretch the height — the pill must
      // hug its wrapped content. Geometry rides pillFrame and the per-placement
      // frame; colors ride the reactive style.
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
      {/* The headline's TextStyle is the hub's `subhead.type` row (title-small
       * composed from the subhead column tokens). */}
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
      {/* The body's TextStyle is the hub's `supporting-text.type` row
       * (body-medium composed from the supporting-text column tokens). */}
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

/**
 * The inline link: its own `role="link"` stop between the body and the text
 * buttons (accessibility.md §Focus order), with the action label's type/color
 * rows as the nearest published rich-tooltip text style and a house underline.
 * Pressing it does NOT hide the tooltip; focus/hover use the action state
 * layers so the link has a visible focus treatment.
 */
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
 * The action text button: ripple + own-frame state layers over the
 * surface-container pill (the hub's per-state rows — action.(hover|focus|
 * pressed).{label-text.color,state-layer.{color,opacity}} — with the same
 * machinery as snackbar.tsx's action). 36dp min height
 * (`ActionLabelMinHeight`), 12px horizontal padding (engineering — no hub row).
 *
 * THE LABEL'S FOUR COLOR ROWS ARE CONSUMED: `action.labelText.color` is the
 * resting label color and `action.<state>.labelText.color` the per-state ones
 * (all primary in the hub's values, but separate leaves a theme may
 * differentiate). nsh's `Text` has no hover/focus style of its own, so the
 * state is tracked here — the same onMouseEnter/onMouseLeave, onFocus/onBlur and
 * onPressDown/onPressUp edges that drive the layer backgrounds — and the label
 * reads the matching row. Precedence follows M3's: pressed > focused >
 * hovered > rest.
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
  // The interaction state of this button (M3 precedence below). Plain flags,
  // so a press inside a hover keeps the pressed color until release.
  const interaction = signal({ hover: false, focus: false, pressed: false })
  const setInteraction = (patch: Partial<{ hover: boolean, focus: boolean, pressed: boolean }>) =>
    interaction.update(s => ({
      ...s,
      ...patch,
    }))
  /**
   * The label color row for the current state — action.labelText.color at
   * rest, the per-state rows otherwise (pressed > focus > hover).
   */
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
      // The visible row is androidx's 36dp `ActionLabelMinHeight`; the
      // accessibility target is the M3 48dp floor (foundations), met by the
      // invisible hit slop (6 each side — inside the pill's 16dp side
      // padding and the 16/8 vertical gaps).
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
        // corner-full on the 36dp min side = 18 (the pill/capsule action
        // host; no hub action-shape row — the pre-rebuild rounded-full
        // host carried).
        borderRadius: cornerRadiusFrom(md, 'full', ACTION_MIN_HEIGHT),
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: props.layers().hover }}
      focusStyle={{ backgroundColor: props.layers().focus }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own frame
       * (overflow:hidden above); color = the pressed state-layer color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.tokens.action.pressed.stateLayer.color())}
      {/* The label's TextStyle is the hub's `action.label-text.type` row
       * (label-large composed from the action column tokens); its color is the
       * per-state label row resolved above. */}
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
