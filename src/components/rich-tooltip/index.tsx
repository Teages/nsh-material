/**
 * MD3 rich tooltip for nsh — token-stack rebuild (md.comp.rich-tooltip):
 * `RichTooltip` — the multi-line tooltip with an optional headline and an
 * optional, PRESSABLE action; extends `tooltip.tsx`, which stays the plain
 * variant.
 *
 * Data: ./tokens.json — the hub's CURRENT rich set's MEASUREMENTS (the
 * top/bottom/side padding table, the 36dp action label, the gaps) +
 * androidx RichTooltipTokens.kt (v0_210), which agree on every applied row.
 * Every HUB TOKEN ROW (34 of the 35 — the deprecated surface-tint row is
 * deliberately unpublished, see ./tokens.ts and the JSON's notExposed) is a
 * component token in ./tokens.ts under the `comp.richTooltip` namespace: the
 * four container rows (color / elevation / shadow-color / shape), the three
 * typography rows with their columns, and the per-state action rows. THE
 * PALETTE CHANGED WITH THE SETS
 * (the prior-build change — spec-forced visual change): the pill now
 * rests on `surfaceContainer` (level-2 elevation, corner-medium,
 * 16/12/8 padding per the hub measurements table) with the headline and
 * body in `onSurfaceVariant` (title-small / body-medium) and the
 * action label in `primary` (label-large) — the pre-rebuild
 * inverse-surface/inverse-primary palette predates both sources' current
 * sets. Official layout (androidx RichTooltip): column — title → text →
 * action (min height 36dp, 8dp bottom padding) — with the text box
 * carrying 16dp bottom padding only above an action
 * (RichTooltipTokens/Tooltip.kt private constants). The 4dp gaps are the
 * paddingFromBaseline approximations (no nsh equivalent — JSON
 * rich.subhead.gapBelow).
 *
 * THE POINT OF THIS COMPONENT — the action is clickable while shown:
 * unlike `tooltip.tsx` (whose pill takes no touches), the rich tooltip's
 * pill is a normal hit target and the action row is a `role="button"`
 * view with the Material ink ripple + the hub's per-state rows
 * (action.(hover|focus|pressed).{label-text.color,state-layer.{color,
 * opacity}} — sys opacities 8/10/10). Never set
 * `pointerEvents="none"` on it.
 *
 * ## REVEAL + PERSISTENCE (the full policy matrix)
 *
 * - `trigger: "longpress"` (default) — a long press on the wrapper
 *   reveals the tooltip (hub: "tap and hold the element on mobile").
 *   Persistence follows the OFFICIAL rule: an actionable tooltip is
 *   PERSISTENT — with an action and no explicit `autoHideMs` no auto-hide
 *   timer runs at all, and dismissal is the action press or Escape
 *   (androidx rememberTooltipState: "isPersistent… Ideally, this should
 *   be set to true when there is actionable content"). The matrix:
 *
 *     action    autoHideMs   behavior
 *     present   omitted      persistent — no timer, Escape/action dismiss
 *     present   given        hides after the given ms (explicit choice)
 *     absent    omitted      hides after 1500 ms (the hub/androidx
 *                            transient duration; was 3000 pre-rebuild)
 *     absent    given        hides after the given ms
 *
 *   Hover: a pointer entering the wrapper reveals a TRANSIENT rich
 *   tooltip (hub §Behavior "hover on the parent element on desktop") but
 *   NOT a persistent one — hub §Persistent rich tooltips: "Hovering
 *   doesn't trigger the tooltip". Hover-out starts the 1.5 s linger
 *   (tooltip.tsx's timer machinery; androidx dismisses on Exit
 *   immediately — hub wins, delta recorded).
 *
 *   Keyboard focus: the wrapper is a Tab stop (it takes presses), and the
 *   keyboard focus REVEALS the tooltip and the blur that follows dismisses
 *   it — androidx BasicTooltip's keyboardBehavior is shared by the plain
 *   and rich boxes (tooltip.tsx §REVEAL: `onFocusChanged` →
 *   `show(PreventUserInput)`, blur → `dismiss()`), and the hub's
 *   accessibility table lists Tab as a way to "Activate a tooltip". The
 *   persistence matrix still governs the while-shown timing, exactly as
 *   androidx's `show(PreventUserInput)` does: a transient tooltip takes the
 *   1500 ms timeout, a persistent (actionable, no `autoHideMs`) one stays
 *   up until the blur or its own dismissal paths. Focus reveal is NOT
 *   filtered by persistence (only HOVER is — the hub's "hovering doesn't
 *   trigger it" is about pointers). FOCUS-WITHIN: on macOS/web Tab moves
 *   between pressables, so the wrapper's blur is deferred one turn and
 *   cancelled by the action's own `onFocus`; the action is reachable and
 *   activates (hub §Focus order: top to bottom between the tooltip's
 *   interactive elements). When focus leaves the pair (action → following
 *   stop), the deferred check dismisses. Windows/Linux/GPUI do not Tab
 *   between pressables at all (elements.md), a platform boundary rather
 *   than a faked handoff.
 *
 *   A press that reaches the wrapper: hides the PLAIN (transient) tooltip
 *   — the old convenience; a pressable child consumes its own presses —
 *   but deliberately does NOT hide an actionable one — an accidental tap
 *   on the anchor while moving toward the tooltip must not dismiss it
 *   mid-action-click.
 * - `trigger: "controlled"` — the caller owns visibility via `open`;
 *   `onDismiss` reports every hide request (Escape, action press). No
 *   auto-hide timer and no hover wiring run in this mode (the hub's
 *   page-load reveal is the caller's `open` — JSON notExposed).
 * - Escape hides while shown — a `keymap` binding on `"escape"` scoped to
 *   the shown state (effect + cleanup) with `when: "always"`, the
 *   menu.tsx/dialog.tsx pattern: the engine treats every non-typing key
 *   as one the focused input may use (keymap.rs `edits_text`'s catch-all),
 *   so the default `when` would drop Escape whenever any input holds the
 *   keyboard focus. The close path matches dialog.tsx's:
 *   `Keyboard.dismiss()` first (an open software keyboard must not linger
 *   over the gone tooltip), then hide (+ `onDismiss`).
 * - Pressing the action runs `action.onPress` and then hides the tooltip.
 * - Event ordering — the long-press reveal is not self-canceling: in nsh a
 *   completed long press never synthesizes the follow-up press
 *   (touch-and-gestures.md, `onLongPress`: "The press handler does not
 *   follow"), so the finger lift that ends the reveal gesture cannot fire
 *   the wrapper's `onPress`, and no reveal-timestamp guard is needed; and
 *   while an actionable tooltip shows, the wrapper's `onPress` is a no-op
 *   (above), so not even the NEXT tap can dismiss it before the action.
 * - Timers are cleared on hide and unmount (effect cleanup).
 * - The persistence policy is REACTIVE (the body runs once —
 *   `action`/`autoHideMs`/`hovering` are read inside the tracked timer
 *   effect, never captured at creation): while the tooltip is shown,
 *   giving it an action (with no explicit autoHideMs) clears a running
 *   auto-hide timer and goes persistent, taking the action away starts
 *   the 1500 ms timer, and setting/explicitly changing `autoHideMs`
 *   restarts the timer at the new delay. The action pill's own presence
 *   in the JSX is a reactive binding and follows `action` the same way.
 *
 * ## SIZING + POSITIONING + MOTION (approximations, all recorded)
 *
 * The pill is a FIXED width (280pt — JSON rich.container.pillWidth): nsh
 * measures absolutely-positioned children against the anchor's box, so an
 * auto-width pill collapses to the wrapper's width and wraps its body one
 * word per line (`max-w` only caps, it cannot widen). The official
 * intrinsic behavior — content-sized up to `richTooltipMaxWidth` (320dp)
 * — is approximated with that fixed width (JSON notApplied.richMaxWidth).
 * No flip/clamp positioning (no window-bounds channel), no cross-tooltip
 * mutex. Enter/exit = the fast-effects opacity spring
 * (createSpringFade("fastEffects") — the plain tooltip's androidx
 * citation applies; JSON behavior.motion).
 *
 * ## CARET (opt-in — androidx surface; the hub set has no caret rows)
 *
 * `caret` renders the 16×8 pointer triangle unioned into the pill's
 * anchor-facing edge — the SAME mechanic as the plain tooltip
 * (tooltip.tsx §CARET: androidx DefaultTooltipCaretShape + layoutCaret;
 * caretSize 16×8; default caret-less, so existing call sites are
 * unchanged). Placements mirror TooltipAnchorPosition; the leading-aligned
 * pill passes the anchor's MID as the caret's along-edge offset (androidx
 * caretX centers the caret on the ANCHOR, not the pill) — the wrapper's
 * own frame IS the anchor's, read via onLayout. The pre-measurement frame
 * is defined (the caret rests at the pill's midpoint) and self-corrects
 * when the measurement lands: the resolution sits in JSX expressions and
 * computeds, never in body captures (the icon-button wave's rule). The
 * platform adaptations (rotated-square construction, rectangular
 * elevation shadow, no flip, LTR start/end) are recorded in tooltip.tsx's
 * header and the JSON's behavior.caret.platformNotes.
 */

import type { Bounds, JSX, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/component-tokens'
import type { TooltipCaretPlacement } from '../tooltip'
import type { RichTooltipTokenContract } from './tokens'
import {
  cleanup,
  computed,
  effect,
  Keyboard,
  keymap,
  platform,
  signal,
  Text,
  View,
} from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createSpringFade } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  cornerRadius,
  shadowWithColor,
  stateLayerBackground,
  withAlpha,
} from '../../foundation/theme'
import { TooltipCaret, tooltipPillPlacement } from '../tooltip'
import tooltipData from '../tooltip/tokens.json'
import { RICH_TOOLTIP_TOKENS } from './tokens'
import data from './tokens.json'

export * from './tokens'

/**
 * Plain tooltip's transient default (the brief's hub/androidx 1500ms —
 * the legacy 3000 default is retired; JSON behavior.transient). With an
 * action and no explicit `autoHideMs` the tooltip is persistent instead —
 * see the persistence matrix in the header.
 */
const TRANSIENT_MS = tooltipData.behavior.transient.durationMs as number

/** The rich tooltip's optional action: pressed while the tooltip shows. */
export interface RichTooltipAction {
  /** The action button's label (text-button style, `primary`). */
  label: string
  /** Called when the action is pressed; the tooltip hides afterwards. */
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
  /** Optional pressable action (the hub's text button). */
  action?: RichTooltipAction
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
  caretOnLayout?: (bounds: Bounds) => void
  /**
   * `"longpress"` (default) reveals on long press (and, when transient,
   * on hover) with the persistence matrix; `"controlled"` shows while
   * `open` is true and reports `onDismiss`.
   */
  trigger?: 'longpress' | 'controlled'
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /**
   * Called on every hide request: Escape, the action press, and (in
   * controlled mode) the caller's own dismissal path.
   */
  onDismiss?: () => void
  /**
   * Long-press mode's auto-hide delay in ms. Default 1500 (the transient
   * duration) without an action; with an action the tooltip is PERSISTENT
   * unless this is set explicitly (the caller's explicit choice to time
   * it) — see the persistence matrix in the header.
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
 * A rich tooltip anchored above wrapped content, with an optional
 * headline and a pressable action (see the header for the official
 * counterpart and the approximations).
 */
export function RichTooltip(props: RichTooltipProps) {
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
  // Focus-within tracking: the wrapper and the action are separate Tab
  // stops (hub accessibility: focus order moves top to bottom between the
  // tooltip's interactive elements). A bare wrapper blur cannot dismiss
  // before the action's focus edge arrives, or the action would unmount
  // mid-Tab (macOS/web traverse pressables). A zero-delay check runs after
  // the next focus edge and hides only when focus truly left the pair.
  const wrapperFocused = signal(false)
  const actionFocused = signal(false)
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
  // The pill mounts when shown and STAYS mounted until its fade-out
  // finishes (RichTooltipPill reports back via `onExited`).
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })

  const dismiss = () => {
    visible.set(false)
    props.onDismiss?.()
  }

  /** Every hide path funnels through here. */
  const dismissIfFocusLeft = () => {
    setTimeout(() => {
      if (!wrapperFocused() && !actionFocused() && visible())
        dismiss()
    }, 0)
  }

  // Persistence: an action with no explicit autoHideMs is the official
  // persistent actionable tooltip — NO timer at all (header matrix). An
  // explicit autoHideMs wins even with an action: the caller chose timing.
  // A CLOSURE, not a body capture: the body runs once (reactivity.md), so
  // `props.action != null && props.autoHideMs == null` here would freeze
  // the policy at creation and dynamic updates would never respond. The
  // reads happen when the closure runs — inside the timer effect (tracked
  // scope) the effect therefore re-runs on action/autoHideMs changes.
  const persistent = () => props.action != null && props.autoHideMs == null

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
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ''}`}
      style={props.style}
      onLayout={bounds => anchorMid.set(bounds.size.width / 2)}
      onLongPress={
        props.trigger === 'controlled'
          ? undefined
          : () => visible.set(true)
      }
      onHoverIn={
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
      onHoverOut={props.trigger === 'controlled'
        ? undefined
        : () => hovering.set(false)}
      // Keyboard focus reveal (header §Reveal): the wrapper is a Tab stop
      // because it takes presses, so its own focus events are the channel
      // androidx's keyboardBehavior listens on.
      onFocus={
        props.trigger === 'controlled'
          ? undefined
          : () => {
              wrapperFocused.set(true)
              focusRevealed.set(true)
              visible.set(true)
            }
      }
      onBlur={
        props.trigger === 'controlled'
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
      onPress={
        props.trigger === 'controlled'
          ? undefined
          : () => {
              // Wrapper-tap policy (header matrix): a tap hides the PLAIN
              // tooltip only. An actionable (persistent) tooltip ignores
              // wrapper taps so an accidental anchor press can never dismiss
              // it mid-action-click; Escape and the action are its paths out.
              // Event handlers run untracked (reactivity.md), so the closure
              // reads the CURRENT action/autoHideMs at press time.
              if (visible() && !persistent())
                dismiss()
            }
      }
    >
      {props.children}
      <If when={mounted()}>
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
          onExited={() => mounted.set(false)}
        />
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
  onHide: () => void
  onActionFocus: () => void
  onActionBlur: () => void
  onExited: () => void
}

/**
 * The pill's container frame minus its background and anchor gap (read from
 * the token tree, the snackbar's `pillFrame` pattern): the hub's measurements
 * (16/12/8 padding, the fixed 280 width) come from ./tokens.json, while the
 * three CONTAINER spec rows are component tokens — `container.shape` feeds the
 * corner, and `container.elevation` (md.sys.elevation.level2) is re-tinted by
 * `container.shadowColor` through theme `shadowWithColor`, so a themed shadow
 * color paints instead of being a dead node.
 *
 * The anchor gap rides the per-placement style (tooltipPillPlacement — the
 * same 4dp on every facing side).
 */
function pillFrame(tokens: ComponentTokenTree<RichTooltipTokenContract>): ViewStyle {
  const elevation = tokens.container.elevation()
  const boxShadow = shadowWithColor(elevation.boxShadow, tokens.container.shadowColor())
  return {
    // The fixed-width approximation of the 320dp cap (JSON
    // rich.container.pillWidth / notApplied.richMaxWidth).
    width: data.rich.container.pillWidth as number,
    paddingLeft: data.rich.container.paddingH as number,
    paddingRight: data.rich.container.paddingH as number,
    paddingTop: data.rich.container.paddingTop as number,
    paddingBottom: data.rich.container.paddingBottom as number,
    // 48 = the recorded container min side for a `full` corner override (the
    // hub's corner-medium needs no per-side math).
    borderRadius: cornerRadius(tokens.container.shape(), 48),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
  }
}
/**
 * The headline→body gap (JSON rich.subhead.gapBelow — the
 * paddingFromBaseline 24dp derivation).
 */
const SUBHEAD_GAP = data.rich.subhead.gapBelow as number
/**
 * The body→action gap (JSON rich.supportingText.gapBelowWithAction —
 * androidx TextBottomPadding; applied ONLY above an action row).
 */
const TEXT_ACTION_GAP = data.rich.supportingText.gapBelowWithAction as number

/**
 * The pill (headline → text → action). Mounted fresh per show
 * (RichTooltip's `<If>` re-creates it); the fade spring starts from 0 and
 * the shown-effect below fades it in, so every appearance animates.
 */
function RichTooltipPill(props: RichTooltipPillProps) {
  // The alpha axis of androidx's tooltip pair (their FastEffects — the
  // plain tooltip's citation applies here too; see createSpringFade).
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md)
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
  // The per-placement frame (class + gap/centering style) — leading
  // aligned above/below (androidx rememberRichTooltipPositionProvider
  // anchors x at the anchor's left; the pre-rebuild left-0 kept).
  const placement = () =>
    tooltipPillPlacement(props.caret, {
      align: 'leading',
      halfHeight: halfHeight(),
    })

  // Exit bookkeeping (dialog.tsx's): `seq` invalidates stale fades —
  // only the LATEST may report the unmount. A re-show during a fade-out
  // just re-targets the one spring (no replay machinery).
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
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
    <View
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      accessibilityLabel={
        props.headline != null
          ? `${props.headline}, ${props.text}`
          : props.text
      }
      onLayout={bounds => halfHeight.set(bounds.size.height / 2)}
      // Explicit fixed width, not the official max-width-320 intrinsic
      // sizing — see "SIZING" in the header: an absolute pill's auto
      // width collapses to the anchor's box, and a definite width is what
      // makes the body wrap at the panel's own content width (280 − 32
      // padding). Above/below the pill leads at the wrapper's left edge;
      // beside it (start/end) the placement's insets take over. No
      // `h-*`/`inset-*` that could stretch the height — the pill must hug
      // its wrapped content. Geometry rides pillFrame (the JSON's
      // measurements 16/12/8 + 280 width, the container.shape token and the
      // elevation.row re-tinted from container.shadowColor) and the
      // per-placement frame; colors ride the reactive style (the snackbar
      // pattern).
      class={placement().class}
      style={[
        pill.style,
        placement().style,
        pillFrame(tokens),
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
            ...(props.action != null
              ? { marginBottom: TEXT_ACTION_GAP }
              : {}),
          },
        ]}
      >
        {props.text}
      </Text>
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
    </View>
  )
}

/**
 * The action text button: ripple + own-frame state layers over the
 * surface-container pill (the hub's per-state rows — action.(hover|focus|
 * pressed).{label-text.color,state-layer.{color,opacity}} — with the same
 * machinery as snackbar.tsx's action). 36dp min height
 * (ActionLabelMinHeight), 12px horizontal padding (engineering — no hub
 * row; JSON rich.action.hostPaddingH).
 *
 * THE LABEL'S FOUR COLOR ROWS ARE CONSUMED: `action.labelText.color` is the
 * resting label color and `action.<state>.labelText.color` the per-state ones
 * (all primary in the hub's values, but separate leaves a theme may
 * differentiate). nsh's `Text` has no hover/focus style of its own, so the
 * state is tracked here — the same onHoverIn/onHoverOut, onFocus/onBlur and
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
      testID={props.testID}
      onPress={props.onPress}
      onTouchStart={ripple.touchProps.onTouchStart}
      onHoverIn={() => setInteraction({ hover: true })}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={() => {
        ripple.touchProps.onHoverOut()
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
      onPressDown={() => {
        ripple.touchProps.onPressDown()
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
        minHeight: data.rich.action.minHeight as number,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: data.rich.action.hostPaddingH as number,
        paddingRight: data.rich.action.hostPaddingH as number,
        // corner-full on the 36dp min side = 18 (the pill/capsule action
        // host; no hub action-shape row — the pre-rebuild rounded-full
        // host carried).
        borderRadius: cornerRadius('full', data.rich.action.minHeight as number),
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
