/**
 * MD3 rich tooltip: a multi-line pill (headline, body, optional action) that
 * extends the plain variant. The action is pressable while shown, and an
 * actionable tooltip with no `autoHideMs` is persistent instead of transient.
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
 * `richTooltipMaxWidth` 320dp is the recorded approximation). There is no
 * window-bounds channel, so no edge flip/clamp. The pill container has no
 * tooltip ROLE in nsh (see the UNIMPLEMENTED note): it stays neutral, its
 * headline/text/action are labeled by their own guidance, and the show edge
 * announces the text. The wrapper mirrors the plain tooltip's anchor/neutral
 * contracts; the pill is a SIBLING of the pressable wrapper (not its child),
 * so the wrapper's one-element anchor representation cannot hide the pill's
 * action on iOS. The persistence matrix lives in `RICH_TOOLTIP`'s docs below
 * and the token rows in ./tokens.ts.
 */

import type { Bounds, JSX, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipCaretPlacement } from '../tooltip'
import type { RichTooltipTokenContract } from './tokens'
import {
  announce,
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
import { createSpringFade } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, shadowWithColor, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { TOOLTIP_TRANSIENT_MS, TooltipCaret, tooltipPillPlacement } from '../tooltip'
import { RICH_TOOLTIP_TOKENS } from './tokens'

export * from './tokens'

// UNIMPLEMENTED(role, platform limitation): nsh's AccessibilityRole has no `tooltip` — .agents/skills/material-design/references/components/tooltips/accessibility.md §Labeling elements "Tooltips should have the Tooltip role, or similar." The pill stays role-less (no unrelated role), its headline/text/action are labeled by their own guidance, and the show edge announces the text — the plain variant's "or similar" live-region channel.
// UNIMPLEMENTED(component): the inline link slot — .agents/skills/material-design/references/components/tooltips/accessibility.md §Focus order "Focus order within the rich tooltip moves top to bottom between interactive elements" (the figure: parent element → inline link → text button) / guidelines.md §Usage "They can optionally contain a subhead, buttons, and hyperlinks."; RichTooltipProps has one `action` button and no hyperlink slot (a link would report role="link").
// UNIMPLEMENTED(component): the second text button — .agents/skills/material-design/references/components/tooltips/guidelines.md §Text buttons "Rich tooltips can have up to two text buttons." / specs.md §Rich tooltip configurations "Rich tooltips can have a headline, body, and up to two buttons."; the API exposes one `action`.
// UNIMPLEMENTED(behavior): the outside-interaction dismissal of a persistent tooltip — .agents/skills/material-design/references/components/tooltips/guidelines.md §Persistent rich tooltips "Persistent rich tooltips remain active even when leaving the target region. They only disappear once a person interacts with another UI element."; the in-place pill owns no outside-press layer, so Escape, the action and (transient) a wrapper tap are the current paths out.
// UNIMPLEMENTED(behavior): one tooltip at a time — .agents/skills/material-design/references/components/tooltips/guidelines.md §Transient by default "Triggering a new tooltip immediately closes any other open tooltip." / "Only display one tooltip at a time"; each instance owns its own visibility (no shared registry), so two can be shown at once.
// UNIMPLEMENTED(placement): the rich tooltip's default bottom-trailing position and its 8dp dynamic repositioning — .agents/skills/material-design/references/components/tooltips/guidelines.md §Placement "By default, rich tooltips are positioned to the bottom right of the parent element. They adjust position to avoid going off screen. Tooltips shouldn't cover the parent element." / "The position of the tooltip adjusts in increments of 8dp to avoid going off-screen."; the shared `tooltipPillPlacement` defaults to the plain variant's above-anchor spot (the caret placement can move it below/start/end) and there is no window-bounds channel.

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
   * Long-press mode's auto-hide delay in ms. Default 1500 without an action;
   * with an action the tooltip is PERSISTENT unless this is set explicitly
   * (the caller's explicit choice to time it).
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
 * A rich tooltip anchored above wrapped content, with an optional headline and
 * a pressable action.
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
  // `wrapper="neutral"` keeps the wrapper out of the tree and the Tab order
  // (props doc): the control inside stays the one element and the one stop.
  const neutral = () => props.wrapper === 'neutral'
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
    // The outer box is the pill's positioned ancestor and holds the caller's
    // layout; the press/focus host is the inner wrapper around the anchor
    // content. Keeping the pill a SIBLING (not a child) of that wrapper is
    // what keeps the wrapper's one-element anchor contract from swallowing
    // the pill's action on iOS (a pressable element hides its children) —
    // the focus order stays parent -> tooltip elements.
    <View
      class={`relative ${props.class ?? ''}`}
      style={props.style}
    >
      <View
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
        onLayout={({ bounds }) => anchorMid.set(bounds.size.width / 2)}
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
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      onLayout={({ bounds }) => halfHeight.set(bounds.size.height / 2)}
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
