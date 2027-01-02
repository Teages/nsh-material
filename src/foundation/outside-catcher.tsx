/**
 * The touch screens' outside-press catcher for anchored menus: press hosts
 * tiling the window around the anchor, that swallow the outside press
 * (nsh-base Popover's backdrop — on touch the press must only dismiss, not
 * also reach whatever is under the finger; the desktops mount no catcher,
 * their anchored Overlay closes on `onPressOutside` and lets the press go
 * on). Internal like ../ripple — component infrastructure, not API.
 *
 * The ANCHOR is exempt: the core defines a press on the anchor as INSIDE
 * the overlay (the PressOutside `inside` check in nsh-core's overlay.rs),
 * so the catcher mirrors that with a measured hole — four window-spanning
 * strips (each an unanchored Overlay carrying its own `onPress`, the same
 * shape as the backdrop) tile the window around the anchor's frame, and a
 * press on the anchor stays the anchor's own (its toggle, with its pressed
 * feedback, on every platform; a blunt full-window catcher would silence
 * the trigger while the menu is open). The hole measures after the layout
 * turn (`ref.measure()`) and re-measures whenever the panel is (re-)
 * placed — the core follows the anchor and reports the placement then.
 * Until the first measure lands the strips stay zero-size at the origin and
 * cover NOTHING (no test id, no press area): a stand-in full-window strip
 * would block the anchor whenever the measurement is missing (the one thing
 * the catcher must never do), and the unmeasured beat costs only a
 * press-through that `onPressOutside` still dismisses. A `Point` anchor has
 * no trigger view to leave a hole for, and a `Bounds` anchor's frame is
 * already known: both skip `measure()` and derive their frame directly. A
 * zero-size frame (a `Point`, or an empty box) has no panel-side hole, so
 * one full-window strip catches every press.
 *
 * Headless note: the desktop test host never sees this catcher (the
 * families mount it on touch screens only), and the headless press router
 * does not exercise unanchored overlays' presses at all — the interception
 * itself is device behavior (the anchored suites' `onPressOutside` tests
 * pin the desktop path it mirrors).
 */

import type { Accessor, Bounds, Point, ViewRef } from 'nsh'
import { cleanup, effect, Overlay, signal } from 'nsh'

/** The anchor's frame in its root view's coordinates (`ref.measure()`). */
interface AnchorFrame {
  x: number
  y: number
  width: number
  height: number
}

/** A `ViewRef`, `Point` or `Bounds` anchor (the same union `<Overlay>` takes). */
type CatcherAnchor = ViewRef | Point | Bounds

function isBoundsAnchor(anchor: CatcherAnchor): anchor is Bounds {
  return 'origin' in anchor && 'size' in anchor
}

function isPointAnchor(anchor: CatcherAnchor): anchor is Point {
  return 'x' in anchor && 'y' in anchor
}

/** The active frame: a known `Bounds`/`Point` directly, else the measured `ViewRef`. */
function anchorFrame(
  anchor: CatcherAnchor,
  measured: AnchorFrame | null | undefined,
): AnchorFrame | null | undefined {
  if (isBoundsAnchor(anchor)) {
    return {
      x: anchor.origin.x,
      y: anchor.origin.y,
      width: anchor.size.width,
      height: anchor.size.height,
    }
  }
  if (isPointAnchor(anchor)) {
    return {
      x: anchor.x,
      y: anchor.y,
      width: 0,
      height: 0,
    }
  }
  return measured
}

/**
 * The catcher: every press outside `anchor` reports `onDismiss` (and
 * reaches nothing underneath); a press on the anchor never lands here.
 * Mount it only while the menu is open — a catcher riding the leave
 * animation would swallow the very press that re-opens.
 */
export function OutsideCatcher(props: {
  /** The anchor: a view (presses on it stay its own), a point or a box. */
  anchor: CatcherAnchor
  /** The dismissal request: a press anywhere outside the anchor. */
  onDismiss: () => void
  /**
   * Whether the catcher is live (default `true`): a caller that keeps the
   * component mounted across opens passes its open state, and the strips
   * stay hidden (zero-size, no test id) while it is false. Keeping the
   * strips mounted from the caller's first render keeps their overlays
   * below the panel's in the overlay stack.
   */
  open?: boolean
  /**
   * The panel's placement, read to follow the anchor: the core re-places
   * (and reports) whenever the anchor moves, and each report re-measures.
   */
  placed?: Accessor<unknown>
  /** Test id: the stand-in strip gets `<testID>-catch`. */
  testID?: string
}) {
  // The measured view anchor's frame; `undefined` until the first measure
  // lands — the strips stay hidden until then (never a stand-in that blocks
  // the anchor). Point and Bounds anchors never measure.
  const measuredFrame = signal<AnchorFrame | null | undefined>(undefined)
  const live = () => props.open !== false
  effect(() => {
    if (!live())
      return
    props.placed?.()
    const anchor = props.anchor
    if (isBoundsAnchor(anchor) || isPointAnchor(anchor))
      return
    // `measure()` settles after this turn's layout, in issue order, so the
    // latest run's answer lands last; a run whose view went away reports
    // nothing.
    let alive = true
    cleanup(() => {
      alive = false
    })
    void anchor.measure().then((m) => {
      if (alive) {
        measuredFrame.set(m
          ? {
              x: m.pagePosition.x,
              y: m.pagePosition.y,
              width: m.bounds.size.width,
              height: m.bounds.size.height,
            }
          : null)
      }
    })
  })

  const catchTestID = () => props.testID
    ? `${props.testID}-catch`
    : undefined

  // The inactive style: a zero-size box at the origin. Mounting the strips
  // once, in this component's body, keeps their overlay nodes before the
  // panel's in the same commit; later frame updates only change their styles,
  // so they never rise above the panel. Until a ViewRef's measure lands (and
  // while a Point or empty Bounds needs the single full-window strip), the
  // inactive strips cover nothing, so they never block the anchor.
  const HIDDEN = {
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  } as const

  /** A non-empty anchor frame: four strips cut around it. */
  const boxedFrame = () => {
    if (!live())
      return null
    const f = anchorFrame(props.anchor, measuredFrame())
    return f && (f.width > 0 || f.height > 0)
      ? f
      : null
  }

  /** The single full-window strip: a zero-size (Point/empty) known frame. */
  const fullWindow = () => {
    if (!live())
      return false
    const f = anchorFrame(props.anchor, measuredFrame())
    return f !== null
      && f !== undefined
      && f.width <= 0
      && f.height <= 0
  }

  // Each strip is its own unanchored Overlay with the press on the
  // overlay itself (the backdrop's shape). Shown overlays stack in the
  // order they were made, so mounting these BEFORE the panel keeps the
  // panel above every strip.
  // A strip TAKES the outside press, and a pressable view is one accessibility
  // element on iOS unless `accessible` says otherwise (`a11y_element` in
  // nsh-platform-ios' native_view.rs: `accessible.unwrap_or(pressable || label)`;
  // `focusable` is the keyboard stop, a separate decision). Without
  // `accessible={false}` a screen reader would land on up to four nameless
  // elements tiling the window.
  const strip = (
    style: () => Record<string, number>,
    testID?: () => string | undefined,
  ) => (
    <Overlay
      focusable={false}
      accessible={false}
      testID={testID?.()}
      onPress={props.onDismiss}
      style={{
        position: 'absolute',
        ...style(),
      }}
    />
  )

  return [
    // Above the anchor: the window's top edge down to its top.
    strip(() => {
      const f = boxedFrame()
      if (!f || f.y <= 0)
        return HIDDEN
      return {
        left: 0,
        top: 0,
        right: 0,
        height: f.y,
      }
    }),
    // Below it: its bottom edge down to the window's bottom edge (the layout
    // clamps a strip that runs past it to nothing). A zero-size frame has no
    // hole to exempt, so this strip takes the whole window instead.
    strip(
      () => {
        if (fullWindow()) {
          return {
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
          }
        }
        const f = boxedFrame()
        if (!f)
          return HIDDEN
        return {
          left: 0,
          top: f.y + f.height,
          right: 0,
          bottom: 0,
        }
      },
      () => {
        if (!live())
          return undefined
        const f = anchorFrame(props.anchor, measuredFrame())
        return f
          ? catchTestID()
          : undefined
      },
    ),
    // Its sides, between its top and bottom edges.
    strip(() => {
      const f = boxedFrame()
      if (!f || f.x <= 0)
        return HIDDEN
      return {
        left: 0,
        top: f.y,
        width: f.x,
        height: f.height,
      }
    }),
    strip(() => {
      const f = boxedFrame()
      if (!f)
        return HIDDEN
      return {
        left: f.x + f.width,
        top: f.y,
        right: 0,
        height: f.height,
      }
    }),
  ]
}
