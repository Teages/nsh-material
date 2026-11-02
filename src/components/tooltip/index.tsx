/**
 * MD3 plain tooltip for nsh — token-stack rebuild (md.comp.plain-tooltip).
 *
 * A short single-line label on an `inverseSurface` pill (corner
 * extra-small, `bodySmall` in `inverseOnSurface`, 24dp min height,
 * 8/4 padding — hub measurements table) anchored 4dp ABOVE the wrapped
 * content (hub placement §Plain tooltips: "positioned directly above the
 * parent element… If there's a visual boundary, like a button, the
 * distance is 4dp"). Data: ./tokens.json (the measurements table the hub
 * publishes as prose — 24dp height, 8dp padding — plus androidx's min-width
 * 40 and content padding 8h·4v). Every HUB TOKEN ROW of
 * `md.comp.plain-tooltip` (9 rows) is a component token in ./tokens.ts —
 * `comp.plainTooltip.*`: the container color AND shape, and the supporting
 * text's color plus its five type columns and their `type` aggregate.
 *
 * ## REVEAL (hub guidelines §Behavior)
 *
 * "To show a tooltip, hover on the parent element on desktop, or tap and
 * hold the element on mobile":
 * - a long press on the wrapper shows the tooltip (touch — and the
 *   pre-rebuild trigger, kept);
 * - a pointer entering the wrapper shows it too (ADDITIVE, desktop —
 *   androidx BasicTooltip mouse Enter→show);
 * - the wrapper taking the KEYBOARD focus shows it, and losing that focus
 *   hides it again (androidx BasicTooltip keyboardBehavior:
 *   `onFocusChanged` → `state.show(PreventUserInput)`, and on blur, when the
 *   focus is what revealed it, `state.dismiss()`; hub accessibility
 *   "Activate a tooltip with a keyboard or switch input"). The wrapper takes
 *   presses, so it IS a Tab stop on macOS/web (elements.md §Keyboard focus) —
 *   the reveal rides that same node, no extra focusable box. Two boundaries
 *   are recorded rather than faked: a wrapped control that is itself a stop
 *   keeps its own focus (nsh has no focus bubbling from a child to the
 *   wrapper — the OUTER stop reveals first, the inner control does not), and
 *   Windows/Linux/GPUI move the keyboard focus between fields only
 *   (elements.md), so on those hosts Tab never reaches the wrapper; a focus
 *   reveal keeps androidx's timing — the 1.5 s transient still runs (their
 *   `show(PreventUserInput)` is neither `UserInput` nor persistent, so it
 *   goes through `withTimeout(TooltipDuration)`);
 * - a press that reaches the wrapper hides it again (only when the press
 *   reaches the wrapper — a pressable child, e.g. an `IconButton`,
 *   consumes its own presses).
 *
 * ## TRANSIENT TIMING (1.5 s — hub + androidx)
 *
 * "Both plain and rich tooltips disappear 1.5 seconds after navigating
 * away from the target region" (hub §Behavior; androidx
 * BasicTooltipDefaults.TooltipDuration = 1500L). The timer runs while the
 * tooltip shows AND the pointer is not over the wrapper: on touch it
 * hides 1.5 s after the reveal; on desktop a resting pointer suspends it
 * (the tooltip stays while hovering) and leaving restarts the 1.5 s
 * linger (androidx dismisses on Exit immediately — hub wins, delta
 * recorded). The pre-rebuild 2000 ms is replaced (the prior-build change in
 * the JSON). There is no persistent plain tooltip (no action slot).
 *
 * ## MOTION + A11Y
 *
 * Enter/exit = one opacity spring on the fast-effects token (motion.ts
 * createSpringFade("fastEffects") — androidx Tooltip.kt animates the
 * tooltip's alpha with MotionSchemeKeyTokens.FastEffects, one spec for
 * both directions; JSON behavior.motion). The pill takes no touches
 * (`pointerEvents="none"`) and carries the label as its
 * accessibilityLabel. The hub's "Tooltip role" and the live-region
 * announcement are KNOWN FRAMEWORK GAPS (JSON notExposed — nsh has no
 * tooltip AccessibilityRole and no announce primitive; androidx's own
 * snapshot carries the same gap behind TODO b/496338253).
 *
 * The pill keeps its INTRINSIC (content) width and marks the label
 * `whitespace-nowrap`: a plain tooltip is a single-line label (hub
 * guidelines: "Avoid wrapping text to multiple lines"), and a no-wrap
 * text measures at its full single-line width regardless of the available
 * space, so the pill's auto width resolves to the label's width even
 * though nsh measures absolutely-positioned children against the anchor's
 * box (the multi-line rich tooltip needs an explicit fixed width instead
 * — see rich-tooltip.tsx).
 *
 * ## CONTROLLED INVOCATION (the rich tooltip's controlled mode, mirrored)
 *
 * `trigger="controlled"` + `open` hand visibility to the caller: no
 * long-press, no hover wiring and no transient timer run in this mode.
 * There is deliberately NO `onDismiss` here: the plain tooltip has no
 * internal hide events to report — no action slot, and Escape is not a
 * plain-tooltip path (JSON behavior.dismiss.escape).
 *
 * ## CARET (opt-in — ANDROIDX surface; the hub set has no caret rows)
 *
 * `caret` renders the little pointer triangle unioned into the pill's
 * anchor-facing edge (androidx `DefaultTooltipCaretShape` + `layoutCaret`):
 * a 16×8 triangle (TooltipDefaults.caretSize) whose base sits flush on the
 * edge and whose apex points at the anchor. The hub publishes NO caret
 * tokens in either set (9 + 35 rows contain none) — every caret row below
 * cites androidx; the JSON behavior.caret records the ruling. Placements
 * mirror androidx TooltipAnchorPosition: "above"/"below" (the pill
 * above/below the anchor, caret centered on it) and "start"/"end" (the
 * pill beside the anchor, caret vertically centered). The DEFAULT is
 * caret-less — androidx's caretShape default is null and the pre-rebuild
 * components had none, so existing call sites render exactly as before.
 *
 * Platform adaptations (all recorded in the JSON):
 * - nsh has no Canvas/Path on a View, so the triangle is the protruding
 *   half of a square of side 16/√2 rotated 45° with the container color,
 *   its center on the pill edge — the visible half IS the 16×8 triangle;
 * - androidx unions the caret into the container outline, so its shadow
 *   follows the union; the rich pill's shadow (theme elevationStyle) keeps
 *   the rectangular outline (tooltip.tsx's plain pill has none — no delta
 *   there);
 * - no window-bounds channel: androidx's caretX edge corrections and the
 *   position providers' flip/clamp are not applied (JSON
 *   behavior.positioning.flip);
 * - no layout-direction channel: start = the pill left of the anchor
 *   (caret on its trailing edge), end = right.
 *
 * The wrapper is `relative` and takes the presses/hover that drive the
 * behavior; it has no role of its own (it usually wraps an interactive
 * control that already has one).
 */

import type { Bounds, DimensionValue, JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { TooltipTokenContract } from './tokens'
import { cleanup, effect, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createSpringFade } from '../../foundation/motion'
import { cornerRadius } from '../../foundation/theme'
import { TOOLTIP_TOKENS } from './tokens'

import data from './tokens.json'

export * from './tokens'

/**
 * How long a transient tooltip stays up (and how long it lingers after
 * the pointer leaves): androidx TooltipDuration 1500ms + the hub's
 * "disappear 1.5 seconds after navigating away" (JSON
 * behavior.transient.durationMs).
 */
export const TOOLTIP_TRANSIENT_MS = data.behavior.transient.durationMs as number

/* ─── CARET GEOMETRY (pure, exported for the tests — androidx surface) ─── */

/**
 * The caret triangle's dimensions: androidx TooltipDefaults.caretSize =
 * DpSize(16.dp, 8.dp) — the base across the pill edge and the protrusion
 * pointing at the anchor (JSON behavior.caret.size).
 */
export const TOOLTIP_CARET_WIDTH = 16
export const TOOLTIP_CARET_HEIGHT = 8

/**
 * The square that RENDERS the caret (the nsh construction — no
 * Canvas/Path): rotated 45° about its center, its protruding half is the
 * 16×8 triangle. The diagonal = base → side = 16/√2; the half-diagonal =
 * 8 = the protrusion, exactly.
 */
export const TOOLTIP_CARET_SQUARE = TOOLTIP_CARET_WIDTH / Math.SQRT2

/**
 * Where the tooltip (and its caret) sits relative to the anchor — the
 * androidx TooltipAnchorPosition values the caret samples use. Start/end
 * map to LTR left/right (no layout-direction channel in nsh — JSON
 * behavior.caret.platformNotes).
 */
export type TooltipCaretPlacement = 'above' | 'below' | 'start' | 'end'

/**
 * One placement's resolved caret: the pill edge it rides, the triangle's
 * dimensions, and the rotated-square View's frame — pure, so tests pin
 * the geometry without a renderer.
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
   * The rotated square's side and angle (the rendering construction —
   * the visible half is the triangle above).
   */
  squareSide: number
  rotationDeg: number
  /**
   * The caret View's insets within the pill: the negative edge inset
   * puts the square's center ON the edge line (half protruding); the
   * along-edge axis is the "50%" percentage unless an absolute offset is
   * known (the leading-aligned rich pill passes the anchor's mid).
   */
  inset: {
    left?: DimensionValue
    right?: DimensionValue
    top?: DimensionValue
    bottom?: DimensionValue
  }
  /**
   * Numeric translate corrections (points, before the rotation) that
   * center the square when its along-edge inset is the "50%" percentage
   * (a percentage inset places the box's EDGE, not its center).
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
  const half = TOOLTIP_CARET_SQUARE / 2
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
      // rotated square's protruding top half (androidx flips the same
      // triangle with rotateX 180 when the pill lands below).
      return {
        edge: 'top',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        squareSide: TOOLTIP_CARET_SQUARE,
        rotationDeg: 45,
        inset: { left: along().inset, top: -half },
        translate: { x: along().translate, y: 0 },
      }
    case 'start':
      // Pill at the anchor's start side (LTR: left): caret on its
      // trailing (right) edge, vertically centered (androidx layoutCaret:
      // caretY = tooltipHeight/2, caretX = tooltipWidth, rotateZ ±90 —
      // the same union shape).
      return {
        edge: 'trailing',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        squareSide: TOOLTIP_CARET_SQUARE,
        rotationDeg: 45,
        inset: { top: along().inset, right: -half },
        translate: { x: 0, y: along().translate },
      }
    case 'end':
      // Pill at the anchor's end side (LTR: right): caret on its leading
      // (left) edge, vertically centered.
      return {
        edge: 'leading',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        squareSide: TOOLTIP_CARET_SQUARE,
        rotationDeg: 45,
        inset: { top: along().inset, left: -half },
        translate: { x: 0, y: along().translate },
      }
    default:
      // "above" (and the default): pill above the anchor, caret on its
      // bottom edge, apex down — the default union orientation.
      return {
        edge: 'bottom',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        squareSide: TOOLTIP_CARET_SQUARE,
        rotationDeg: 45,
        inset: { left: along().inset, bottom: -half },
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
  const gap = data.behavior.positioning.anchorGap as number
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
   * Controlled visibility (read only when `trigger` is `"controlled"`).
   * No `onDismiss` exists here — the plain tooltip has no internal hide
   * events to report (header §CONTROLLED).
   */
  open?: boolean
  /**
   * Observes the caret's REAL rendered frame within the pill (the
   * headless-evidence channel — no frame reads exist in the test API, so
   * the reactivity probes bind this, the icon-button hugging-wrapper
   * precedent). Omitted = the caret reports nothing.
   */
  caretOnLayout?: (bounds: Bounds) => void
  testID?: string
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string
  /** Style passthrough for the wrapper. */
  style?: any
}

export function Tooltip(props: TooltipProps) {
  const visible = signal(false)
  // Whether the pointer is over the wrapper (desktop): while it is, the
  // transient timer suspends — the tooltip stays while hovering (hub
  // desktop placement note; androidx Enter-show runs untimed).
  const hovering = signal(false)
  // Whether the KEYBOARD focus is what put the tooltip up (androidx's
  // `receivedKeyboardFocus`): only a blur that follows a focus reveal
  // dismisses — a blur while the pointer hover keeps it up must not.
  const focusRevealed = signal(false)
  // Controlled mode takes its visibility from the caller's `open`; the
  // internal signal only drives long-press mode (the rich tooltip's
  // split — rich-tooltip.tsx).
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible())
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
  // Whether a caret rides the pill (read in the JSX — the body runs
  // once; reactivity.md): `{...props}` carries it into the pill.
  // The pill's per-placement frame (class + gap/centering style); the
  // plain pill's height is the fixed 24dp frame (minHeight = the single
  // line's content height), so its centering half is static.
  const placement = () =>
    tooltipPillPlacement(props.caret, {
      align: 'center',
      halfHeight: (data.plain.container.minHeight as number) / 2,
    })

  return (
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ''}`}
      style={props.style}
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
              // Hub §Behavior: hover shows the tooltip on desktop (androidx
              // mouse Enter→show). Only the ENTER edge reveals — the OUT edge
              // is the linger's, handled by the timer effect above.
              visible.set(true)
            }
      }
      onHoverOut={props.trigger === 'controlled'
        ? undefined
        : () => hovering.set(false)}
      // Keyboard focus (header §REVEAL): the wrapper is a Tab stop because
      // it takes presses, so its own focus events are the reveal channel
      // androidx's keyboardBehavior listens on.
      onFocus={
        props.trigger === 'controlled'
          ? undefined
          : () => {
              focusRevealed.set(true)
              visible.set(true)
            }
      }
      onBlur={
        props.trigger === 'controlled'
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
 * per-placement style — tooltipPillPlacement). Height math: 4 + 16 (body-sm
 * line) + 4 = the hub's 24dp.
 *
 * SIZE rows are design data (./tokens.json: the hub's measurements table +
 * androidx's min-width/padding) and read here; the CORNER is the spec row
 * `md.comp.plain-tooltip.container.shape` — a component TOKEN
 * (`comp.plainTooltip.container.shape`, ./tokens.ts), so it is read off the
 * tree (per render, `cornerRadius` clamps against the 24dp frame) instead of
 * being baked into a module static.
 */
function pillFrame(tokens: ComponentTokenTree<TooltipTokenContract>): ViewStyle {
  const minHeight = data.plain.container.minHeight as number
  return {
    minHeight,
    minWidth: data.plain.container.minWidth as number,
    paddingLeft: data.plain.container.paddingH as number,
    paddingRight: data.plain.container.paddingH as number,
    paddingTop: data.plain.container.paddingV as number,
    paddingBottom: data.plain.container.paddingV as number,
    borderRadius: cornerRadius(tokens.container.shape(), minHeight),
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
   * Painted into the square View's `backgroundColor` — animatable
   * (`AnimatedColor`); the plain and rich pills hand their resolved
   * container color straight through.
   */
  color: AnimatedColor
  /**
   * The absolute along-edge center offset (the anchor's mid for the
   * leading-aligned rich pill; undefined = the edge's midpoint).
   */
  alongEdge?: number
  onLayout?: (bounds: Bounds) => void
  testID?: string
}) {
  const g = () => tooltipCaretGeometry(props.placement, props.alongEdge)
  return (
    <View
      pointerEvents="none"
      testID={props.testID}
      onLayout={props.onLayout}
      style={{
        position: 'absolute',
        width: g().squareSide,
        height: g().squareSide,
        backgroundColor: props.color,
        ...g().inset,
        transform: [
          { translateX: g().translate.x },
          { translateY: g().translate.y },
          { rotate: `${g().rotationDeg}deg` },
        ],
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
  // The alpha axis of androidx's tooltip pair (their FastEffects — see
  // createSpringFade; their FastSpatial scale stays notApplied — the
  // JSON's notApplied row).
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md)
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
      pointerEvents="none"
      accessibilityLabel={props.label}
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      // `whitespace-nowrap` (inherited by the label Text) keeps the
      // single-line label on one line AND makes the pill's intrinsic
      // width resolve to the full label width — see the header note.
      // Colors ride the reactive style (the snackbar pattern — one source
      // of truth), not classes; geometry rides pillFrame (the shape token +
      // the JSON's measurements) and the per-placement frame (anchor gap +
      // centering).
      class={`${props.placement.class} whitespace-nowrap`}
      style={[
        pill.style,
        props.placement.style,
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
      <Text style={[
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
