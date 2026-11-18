/**
 * MD3 plain tooltip: a short single-line label pill (inverse-surface,
 * extra-small corner, body-small inverse-on-surface) anchored 4dp above the
 * wrapped content. Reveal on long press, hover and keyboard focus; the
 * transient pill hides 1.5s after the pointer leaves.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Tooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/internal/BasicTooltip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/PlainTooltipTokens.kt
 *
 * nsh limits: the pill takes no touches of its own (`pointerEvents="none"`)
 * and nsh has no `tooltip` accessibility ROLE — the pill carries the label
 * as `accessibilityLabel` (the hub's "tooltip container should have the
 * Tooltip role", as far as the framework expresses it) and the show edge
 * announces it (`announce()`, androidx's `LiveRegionMode.Assertive` pane).
 * The wrapper has two contracts (props `wrapper`): `"anchor"` (default) is
 * the reveal host — one element that reads the wrapped content — and also
 * offers the tooltip as an accessibility ACTION labelled with its text
 * (androidx `anchorSemantics`: `onLongClick(label = tooltipDescription)`);
 * `"neutral"` keeps the wrapper out of the accessibility tree and the Tab
 * order for anchors that are controls of their own (the hub's plain-tooltip
 * case: icon buttons), so the control stays the one element; its `reveal`
 * prop carries the control's focus into the same reveal channel. Escape
 * dismisses a shown plain tooltip (androidx BasicTooltip keyboardBehavior).
 * One tooltip at a time (guidelines §Behavior) is shared with the rich
 * tooltip (`./open-tooltips`): a newly shown instance closes every other
 * open one, and a controlled instance reports that through `onDismiss`.
 * Keyboard focus on the anchor draws the focus state layer plus a 3dp
 * secondary ring. The hub publishes no tooltip focus-indicator row
 * (`md.sys.state.focusIndicator` is null); the ring is the states figure,
 * drawn by this component.
 *
 * The caret is an androidx-only surface (the hub sets publish no caret
 * rows): the 16×8 triangle draws on a 0.4 `Canvas` (under 0.3 it was the
 * protruding half of a rotated square). The pill's shadow keeps its
 * rectangular outline either way — wrapping the caret would mean redrawing
 * the whole pill.
 */

import type { Bounds, DimensionValue, JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipTokenContract } from './tokens'
import { announce, Canvas, cleanup, effect, keymap, signal, Text, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'

import { holdTooltip } from './open-tooltips'
import { TOOLTIP_TOKENS } from './tokens'

export * from './tokens'

/**
 * How long a transient tooltip stays up (and how long it lingers after the
 * pointer leaves): androidx `TooltipDuration` 1500ms and the hub's "disappear
 * 1.5 seconds after navigating away".
 */
export const TOOLTIP_TRANSIENT_MS = 1500

/** The anchor gap: androidx `SpacingBetweenTooltipAndAnchor` (4dp). */
const ANCHOR_GAP = 4

/**
 * Keyboard-focus ring on the anchor. The hub's focus-indicator thickness is
 * unpublished (null); the states figure's 3dp secondary outline is drawn
 * here, outside the control, with the focus state layer behind it.
 */
const FOCUS_RING = 3

/**
 * The pill's measurements: the hub's "Plain tooltip measurements" table (24dp
 * container height, 8dp padding) plus androidx's `TooltipMinWidth` (40dp) and
 * `PlainTooltipContentPadding` (8 horizontal / 4 vertical, which composes with
 * the body-small line to the hub's 24dp).
 */
const MIN_HEIGHT = 24
const MIN_WIDTH = 40
const PADDING_H = 8
const PADDING_V = 4

/* ─── CARET GEOMETRY (pure, exported for the tests — androidx surface) ─── */

/**
 * The caret triangle's dimensions: androidx `TooltipDefaults.caretSize` =
 * DpSize(16.dp, 8.dp) — the base across the pill edge, the protrusion 8.
 */
export const TOOLTIP_CARET_WIDTH = 16
export const TOOLTIP_CARET_HEIGHT = 8

/**
 * Where the tooltip (and its caret) sits relative to the anchor — the
 * androidx TooltipAnchorPosition values the caret samples use. Start/end
 * map to LTR left/right (no layout-direction channel in nsh — data
 * behavior.caret.platformNotes).
 */
export type TooltipCaretPlacement = 'above' | 'below' | 'start' | 'end'

/**
 * One placement's resolved caret: the pill edge it rides, the triangle's
 * dimensions, and the 16×8 Canvas's frame — pure, so tests pin the
 * geometry without a renderer.
 */
export interface TooltipCaretGeometry {
  /**
   * The anchor-facing pill edge: bottom/top for above/below; trailing
   * (right in LTR) for start — the pill sits LEFT of the anchor — and
   * leading for end.
   */
  edge: 'bottom' | 'top' | 'trailing' | 'leading'
  /**
   * The triangle: 16 across the edge, 8 pointing at the anchor
   * (androidx caretSize width × height).
   */
  base: number
  protrusion: number
  /**
   * The caret Canvas's insets within the pill: the negative edge inset
   * hugs the box to the edge line from OUTSIDE it (the base sits on the
   * line, the apex protruding); the along-edge axis is the "50%"
   * percentage unless an absolute offset is known (the leading-aligned
   * rich pill passes the anchor's mid).
   */
  inset: {
    left?: DimensionValue
    right?: DimensionValue
    top?: DimensionValue
    bottom?: DimensionValue
  }
  /**
   * Numeric translate corrections (points) that center the box when its
   * along-edge inset is the "50%" percentage (a percentage inset places
   * the box's EDGE, not its center).
   */
  translate: { x: number, y: number }
}

/**
 * Resolves one placement's caret geometry. `alongEdge` (points) is the
 * caret center's absolute offset along the edge — the rich tooltip's
 * leading-aligned pill passes the anchor's mid there (androidx caretX
 * centers the caret on the ANCHOR, not the pill); omitted = the edge's
 * midpoint (the plain pill is anchor-centered itself).
 */
export function tooltipCaretGeometry(
  placement: TooltipCaretPlacement,
  alongEdge?: number,
): TooltipCaretGeometry {
  const half = TOOLTIP_CARET_WIDTH / 2
  // The shared along-edge pair: a "50%" percentage inset plus the −half
  // translate that re-centers the box — or, with an absolute offset, the
  // box's left/top inset shifted back by half so its CENTER lands there.
  const along = (): {
    inset: DimensionValue
    translate: number
  } => (alongEdge == null
    ? { inset: '50%', translate: -half }
    : { inset: alongEdge - half, translate: 0 })
  switch (placement) {
    case 'below':
      // Tooltip below the anchor: caret on the top edge, apex up — the
      // triangle's base on the edge line, its box hugging it from above.
      return {
        edge: 'top',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { left: along().inset, top: -TOOLTIP_CARET_HEIGHT },
        translate: { x: along().translate, y: 0 },
      }
    case 'start':
      // Pill at the anchor's start side (LTR: left): caret on its
      // trailing (right) edge, vertically centered (androidx layoutCaret:
      // caretY = tooltipHeight/2, caretX = tooltipWidth).
      return {
        edge: 'trailing',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { top: along().inset, right: -TOOLTIP_CARET_HEIGHT },
        translate: { x: 0, y: along().translate },
      }
    case 'end':
      // Pill at the anchor's end side (LTR: right): caret on its leading
      // (left) edge, vertically centered.
      return {
        edge: 'leading',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { top: along().inset, left: -TOOLTIP_CARET_HEIGHT },
        translate: { x: 0, y: along().translate },
      }
    default:
      // "above" (and the default): pill above the anchor, caret on its
      // bottom edge, apex down — the default union orientation.
      return {
        edge: 'bottom',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { left: along().inset, bottom: -TOOLTIP_CARET_HEIGHT },
        translate: { x: along().translate, y: 0 },
      }
  }
}

/**
 * Where the pill sits for one caret placement: the absolute-anchor class
 * (inset edge + cross-axis alignment) and the style (the 4dp anchor gap
 * on the facing side — androidx SpacingBetweenTooltipAndAnchor applies to
 * EVERY placement — plus the side placements' vertical centering). The
 * pill must know its own half height for that centering (a percentage
 * translate does not exist): the plain pill passes its fixed 24dp-half,
 * the rich pill passes its measured half.
 */
export function tooltipPillPlacement(
  placement: TooltipCaretPlacement | undefined,
  opts?: { align?: 'center' | 'leading', halfHeight?: number },
): { class: string, style: ViewStyle } {
  const gap = ANCHOR_GAP
  const center = {
    top: '50%' as const,
    transform: [
      { translateY: -(opts?.halfHeight ?? 0) },
    ],
  }
  switch (placement) {
    case 'below':
      return {
        class: `absolute top-full z-50 ${opts?.align === 'leading'
          ? 'left-0'
          : 'self-center'}`,
        style: { marginTop: gap },
      }
    case 'start':
      return {
        class: 'absolute right-full z-50',
        style: { ...center, marginRight: gap },
      }
    case 'end':
      return {
        class: 'absolute left-full z-50',
        style: { ...center, marginLeft: gap },
      }
    default:
      // "above" and the caret-less default: the pre-caret placement.
      return {
        class: `absolute bottom-full z-50 ${opts?.align === 'leading'
          ? 'left-0'
          : 'self-center'}`,
        style: { marginBottom: gap },
      }
  }
}

export interface TooltipProps {
  /** The tooltip's text. */
  label: string
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  /**
   * Opt-in caret triangle pointing at the anchor (androidx surface —
   * see the header §CARET; default: none, as in androidx). The placement
   * also positions the pill (above/below the anchor or beside it).
   */
  caret?: TooltipCaretPlacement
  /**
   * `"longpress"` (default) reveals on long press (and on desktop hover)
   * with the transient timer; `"controlled"` shows while `open` is true
   * and runs no gestures or timers (the rich tooltip's controlled mode).
   */
  trigger?: 'longpress' | 'controlled'
  /**
   * How the wrapper sits in the accessibility tree and the Tab order:
   * - `"anchor"` (default): the wrapper is the reveal/activation host. It
   *   takes presses and focus, so nsh makes it ONE accessibility element
   *   that reads the wrapped content, and it offers the tooltip as an
   *   accessibility action labelled with the tooltip's text (androidx's
   *   `anchorSemantics`). Use it around plain, non-interactive content.
   * - `"neutral"`: the wrapper stays out of the tree and out of the Tab
   *   order (`accessible={false}`, `focusable={false}`) while keeping the
   *   pointer/touch reveals, so a CONTROL inside keeps its own element,
   *   role and focus. Use it around a button or any other labelled control
   *   (the hub's plain-tooltip case: icon-only buttons). The control owns
   *   its focus then — pass `reveal` from its focus state for the sighted-
   *   keyboard reveal (a focused control does not bubble focus here).
   */
  wrapper?: 'anchor' | 'neutral'
  /**
   * A caller-supplied reveal reason, OR-ed into the long-press/hover channel
   * for a control inside a `"neutral"` wrapper (e.g. its keyboard focus).
   * Ignored by `trigger="controlled"`, whose `open` remains the sole source.
   * Escape dismisses the resulting reveal until the reason goes false and
   * true again.
   */
  reveal?: boolean
  /**
   * Controlled visibility (read only when `trigger` is `"controlled"`).
   * The caller's `open` stays the source of truth; `onDismiss` is only the
   * one-at-a-time hide request.
   */
  open?: boolean
  /**
   * Called when another tooltip takes the single open slot (guidelines
   * §Behavior). Controlled visibility stays the caller's: this is the hide
   * request, the same contract as the rich tooltip's `onDismiss`.
   */
  onDismiss?: () => void
  /**
   * Observes the caret's REAL rendered frame within the pill (the
   * headless-evidence channel — no frame reads exist in the test API, so
   * the reactivity probes bind this, the icon-button hugging-wrapper
   * precedent). Omitted = the caret reports nothing.
   */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string
  /** Style passthrough for the wrapper. */
  style?: any
}

export function Tooltip(props: TooltipProps) {
  const md = useMaterialTheme()
  const visible = signal(false)
  // Whether the pointer is over the wrapper (desktop): while it is, the
  // transient timer suspends — the tooltip stays while hovering (hub
  // desktop placement note; androidx Enter-show runs untimed).
  const hovering = signal(false)
  // Whether the KEYBOARD focus is what put the tooltip up (androidx's
  // `receivedKeyboardFocus`): only a blur that follows a focus reveal
  // dismisses — a blur while the pointer hover keeps it up must not.
  const focusRevealed = signal(false)
  // `wrapper="neutral"` keeps the wrapper out of the tree and the Tab order
  // (props doc): the anchor inside stays the one element and the one stop.
  const neutral = () => props.wrapper === 'neutral'
  // Escape dismisses a caller-driven focus reveal without mutating the
  // caller's state; a fresh reveal edge (false → true) clears it again.
  const revealDismissed = signal(false)
  effect(() => {
    if (props.reveal !== true && revealDismissed())
      revealDismissed.set(false)
  })
  // Controlled mode takes its visibility from the caller's `open`; the
  // internal signal only drives long-press mode (the rich tooltip's
  // split — rich-tooltip.tsx). A neutral control's own focus can add the
  // long-press-mode reveal without making the wrapper a second stop.
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible() || (props.reveal === true && !revealDismissed()))
  // The pill mounts when shown and STAYS mounted until its fade-out
  // finishes (TooltipPill reports back via `onExited`).
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })
  // Transient auto-hide (header): 1.5 s while shown and not hovered —
  // touch hides after the reveal, a resting pointer suspends, hover-out
  // restarts the linger. `cleanup` clears the timer when the effect
  // re-runs (hide, hover flip) or the component goes away. Controlled
  // mode runs no timers (the caller owns visibility).
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || hovering())
      return
    const id = setTimeout(() => visible.set(false), TOOLTIP_TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })
  const dismissShown = () => {
    visible.set(false)
    focusRevealed.set(false)
    if (props.reveal === true)
      revealDismissed.set(true)
  }
  // One tooltip at a time, shared with rich tooltips. A controlled instance
  // cannot clear `open` itself — it asks the caller through `onDismiss`.
  // `revealDismissed` keeps a still-focused neutral control from popping
  // straight back open.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          dismissShown()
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
  // Escape dismisses a shown plain tooltip (androidx BasicTooltip
  // keyboardBehavior: "Escape key should dismiss a currently displayed
  // tooltip"). The binding exists only while the pill is shown, so a hidden
  // tooltip never steals the key. Controlled visibility stays the caller's.
  effect(() => {
    if (props.trigger === 'controlled' || !shown())
      return
    const unbind = keymap.bind(
      'escape',
      dismissShown,
      { when: 'always' },
    )
    cleanup(unbind)
  })

  // Whether a caret rides the pill (read in the JSX — the body runs
  // once; reactivity.md): `{...props}` carries it into the pill.
  // The pill's per-placement frame (class + gap/centering style); the
  // plain pill's height is the fixed 24dp frame (minHeight = the single
  // line's content height), so its centering half is static.
  const placement = () =>
    tooltipPillPlacement(props.caret, {
      align: 'center',
      halfHeight: MIN_HEIGHT / 2,
    })

  return (
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ''}`}
      style={[
        props.style,
        // A neutral wrapper is not a stop: the control inside owns focus
        // and passes it through `reveal`. The ring follows that focus so
        // the icon button shows one outline while its tooltip stays up — a
        // projected frame, so the caller's `reveal` gate stands in for
        // `focus-visible:` (the wrapper itself carries the one below).
        props.reveal === true
          ? {
              outlineWidth: FOCUS_RING,
              outlineColor: md.sys.color.secondary(),
              outlineOffset: FOCUS_RING,
              outlineStyle: 'solid' as const,
            }
          : {},
      ]}
      focusStyle={neutral()
        ? undefined
        : {
            backgroundColor: withAlpha(
              md.sys.color.onSurface(),
              md.sys.state.focus.stateLayerOpacity(),
            ),
          }}
      // The anchor wrapper's ring: the KEYBOARD cue (`focus-visible:`); the
      // state layer above stays on `focus:`.
      focusVisibleStyle={neutral()
        ? undefined
        : {
            outlineWidth: FOCUS_RING,
            outlineColor: md.sys.color.secondary(),
            outlineOffset: FOCUS_RING,
            outlineStyle: 'solid' as const,
          }}
      // The wrapper's accessibility contract (props `wrapper`): a neutral
      // wrapper is not an element and not a stop, so a control inside keeps
      // its own role/name/focus (nsh `accessible` also keeps pressable
      // wrappers out of the tree on iOS, where a pressable view otherwise
      // becomes one element and hides its children).
      accessible={neutral()
        ? false
        : undefined}
      focusable={neutral()
        ? false
        : undefined}
      // androidx `anchorSemantics`: the anchor offers the tooltip as an
      // accessibility action labelled with the tooltip's text — the AT
      // channel for "receive a tooltip message" (a CUSTOM name: nsh's
      // `longpress` is a platform gesture, which iOS does not list as an
      // action). A neutral wrapper has no element to hang it on, and a
      // controlled one has no visibility to change (the caller owns it).
      accessibilityActions={neutral() || props.trigger === 'controlled'
        ? undefined
        : [
            { name: 'showTooltip', label: props.label },
          ]}
      onAccessibilityAction={(e) => {
        if (!neutral() && props.trigger !== 'controlled' && e.actionName === 'showTooltip')
          visible.set(true)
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
              // Hub §Behavior: hover shows the tooltip on desktop (androidx
              // mouse Enter→show). Only the ENTER edge reveals — the OUT edge
              // is the linger's, handled by the timer effect above.
              visible.set(true)
            }
      }
      onMouseLeave={props.trigger === 'controlled'
        ? undefined
        : () => hovering.set(false)}
      // Keyboard focus (header §REVEAL): the wrapper is a Tab stop because
      // it takes presses, so its own focus events are the reveal channel
      // androidx's keyboardBehavior listens on. A neutral wrapper is not a
      // stop (focusable={false}): the control inside owns focus and passes
      // its own focus state through `reveal`.
      onFocus={
        neutral() || props.trigger === 'controlled'
          ? undefined
          : () => {
              focusRevealed.set(true)
              visible.set(true)
            }
      }
      onBlur={
        neutral() || props.trigger === 'controlled'
          ? undefined
          : () => {
              // Leave the tooltip alone unless THIS focus put it up
              // (androidx: `receivedKeyboardFocus && isVisible && !focused`).
              if (!focusRevealed())
                return
              focusRevealed.set(false)
              if (visible())
                visible.set(false)
            }
      }
      onPress={
        props.trigger === 'controlled'
          ? undefined
          : () => {
              if (visible())
                visible.set(false)
            }
      }
    >
      {props.children}
      <If when={mounted()}>
        <TooltipPill {...props} shown={shown()} placement={placement()} onExited={() => mounted.set(false)} />
      </If>
    </View>
  )
}

/**
 * Props of the mounted tooltip pill: the tooltip's own plus the shown
 * state (a getter — `shown={visible()}` stays reactive), the resolved
 * per-placement frame, the caret placement, and the unmount report.
 */
type TooltipPillProps = TooltipProps & {
  shown: boolean
  placement: { class: string, style: ViewStyle }
  caret?: TooltipCaretPlacement
  onExited: () => void
}

/**
 * The pill's frame minus its background and anchor gap (the gap rides the
 * per-placement style — tooltipPillPlacement). Height math: 4 + 16 (the
 * body-small line) + 4 = the hub's 24dp. The corner is the spec row
 * `md.comp.plain-tooltip.container.shape`, read off the tree per render
 * (`cornerRadiusFrom` clamps it against the 24dp frame). `md` is the
 * reading theme the caller bound in its body.
 */
function pillFrame(md: BaseTheme, tokens: ComponentTokenTree<TooltipTokenContract>): ViewStyle {
  return {
    minHeight: MIN_HEIGHT,
    minWidth: MIN_WIDTH,
    paddingLeft: PADDING_H,
    paddingRight: PADDING_H,
    paddingTop: PADDING_V,
    paddingBottom: PADDING_V,
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), MIN_HEIGHT),
  }
}

/**
 * The caret View: the rotated square whose protruding half is the
 * triangle (header §CARET). Same container color as the pill (androidx
 * unions the caret into the container outline); takes no touches and
 * carries no semantics of its own. The geometry comes from the pure
 * `tooltipCaretGeometry` — the tests pin it there.
 *
 * REACTIVE RESOLUTION (src/CONVENTIONS.md: bodies run once, JSX
 * expressions re-evaluate): the geometry accessor is consumed INSIDE the
 * style expression — a body-level `const g = tooltipCaretGeometry(...)`
 * would freeze the caret on its first frame, missing the rich pill's
 * async anchor measurement (`alongEdge`) and any runtime placement flip.
 * Pre-measurement frame: an undefined `alongEdge` resolves to the edge's
 * midpoint (the "50%" fallback) — defined from the first frame, and the
 * caret self-corrects when the measurement lands. `onLayout` observes the
 * REAL rendered frame (the headless-evidence channel — the fixture's
 * caret-follows probes bind it, the icon-button hugging-wrapper
 * precedent).
 */
export function TooltipCaret(props: {
  placement: TooltipCaretPlacement
  /**
   * Painted as the Canvas fill — animatable (`AnimatedColor`, the docs'
   * animated-paint channel); the plain and rich pills hand their resolved
   * container color straight through.
   */
  color: AnimatedColor
  /**
   * The absolute along-edge center offset (the anchor's mid for the
   * leading-aligned rich pill; undefined = the edge's midpoint).
   */
  alongEdge?: number
  onLayout?: (e: { bounds: Bounds }) => void
  testID?: string
}) {
  const g = () => tooltipCaretGeometry(props.placement, props.alongEdge)
  // The box's orientation follows the edge: top/bottom edges run the base
  // (16) along the width; side edges run it along the height.
  const horizontal = () => g().edge === 'top' || g().edge === 'bottom'
  return (
    <Canvas
      testID={props.testID}
      onLayout={props.onLayout}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        width: horizontal()
          ? g().base
          : g().protrusion,
        height: horizontal()
          ? g().protrusion
          : g().base,
        ...g().inset,
        transform: [
          { translateX: g().translate.x },
          { translateY: g().translate.y },
        ],
      }}
      draw={(cx, { width, height }) => {
        // The triangle fills the box: its base spans the pill-facing side,
        // its apex the opposite side's midpoint (pointing at the anchor).
        cx.beginPath()
        if (g().edge === 'top') {
          cx.moveTo(0, height)
          cx.lineTo(width, height)
          cx.lineTo(width / 2, 0)
        }
        else if (g().edge === 'bottom') {
          cx.moveTo(0, 0)
          cx.lineTo(width, 0)
          cx.lineTo(width / 2, height)
        }
        else if (g().edge === 'trailing') {
          cx.moveTo(0, 0)
          cx.lineTo(0, height)
          cx.lineTo(width, height / 2)
        }
        else {
          cx.moveTo(width, 0)
          cx.lineTo(width, height)
          cx.lineTo(0, height / 2)
        }
        cx.closePath()
        cx.fillStyle = props.color
        cx.fill()
      }}
    />
  )
}

/**
 * The tooltip pill. Mounted fresh per show (Tooltip's `<If>` re-creates
 * it); the fade spring starts from 0 and the shown-effect below fades it
 * in, so every appearance animates.
 */
function TooltipPill(props: TooltipPillProps) {
  // The full androidx tooltip pair: alpha on FastEffects, scale 0.8 ↔ 1 on
  // FastSpatial (Tooltip.kt) — see createSpringFade's `spatial` axis.
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /**
   * The plain Tooltip's own component tokens (`md.comp.plain-tooltip.*` —
   * the `comp.plainTooltip` namespace), bound to the nearest theme. The pill
   * reads the nodes where it paints them, so the definition is the one source
   * of truth (no mirror resolver).
   */
  const tokens = useCompTokens<TooltipTokenContract>('plainTooltip', TOOLTIP_TOKENS)
  // The plain pill is anchor-centered (self-center), so the caret rides
  // the edge's midpoint — androidx caretX centers on the anchor and the
  // pill's mid IS the anchor's mid; no along-edge offset is passed.

  // Exit bookkeeping (dialog.tsx's): `seq` invalidates stale fades —
  // only the LATEST may report the unmount. A re-show during a fade-out
  // just re-targets the one spring (no replay machinery).
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // Announce the label on the show edge: the pill is
      // `pointerEvents: 'none'` and the anchor carries no label, so this
      // is the only delivery channel to a screen reader (nsh ≥0.4's
      // live-region primitive; the focus/long-press reveals reach it
      // exactly once — headless cannot observe announce, verified by
      // inspection).
      announce(props.label)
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

  // PLATFORM LIMIT: nsh has no `tooltip` accessibility role (its role set has
  // no tooltip), so the hub's "the tooltip container should have the Tooltip
  // role" is expressed the only way the framework can: the container carries
  // the label, and the show edge announces it.
  return (
    <View
      accessibilityLabel={props.label}
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      // `whitespace-nowrap` (inherited by the label Text) keeps the
      // single-line label on one line AND makes the pill's intrinsic
      // width resolve to the full label width — see the header note.
      // Colors ride the reactive style (the snackbar pattern — one source
      // of truth), not classes; geometry rides pillFrame (the shape token +
      // the data's measurements) and the per-placement frame (anchor gap +
      // centering).
      class={`${props.placement.class} whitespace-nowrap`}
      style={[
        pill.style,
        props.placement.style,
        pillFrame(md, tokens),
        {
          pointerEvents: 'none',
          backgroundColor: tokens.container.color(),
        },
      ]}
    >
      {props.caret != null
        ? (
            <TooltipCaret
              placement={props.caret}
              color={tokens.container.color()}
              onLayout={props.caretOnLayout}
              testID={props.testID
                ? `${props.testID}-caret`
                : undefined}
            />
          )
        : null}
      {/* The label's TextStyle is the hub's `supporting-text.type` row — the
       * aggregate of the five column tokens (so a column override reaches
       * this Text); the color is `supporting-text.color`. */}
      {/* The container's label above IS this text: hiding the Text keeps
          the pill one accessibility stop on Android, where a labelled view
          and its child Text would otherwise be read twice. */}
      <Text
        accessibilityElementsHidden
        style={[
          tokens.supportingText.type(),
          {
            color: tokens.supportingText.color(),
          },
        ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
