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
 * Until the first measure lands the catcher mounts NOTHING: a stand-in
 * full-window strip would block the anchor whenever the measurement is
 * missing (the one thing the catcher must never do), and the unmeasured
 * beat costs only a press-through that `onPressOutside` still dismisses.
 *
 * Headless note: the desktop test host never sees this catcher (the
 * families mount it on touch screens only), and the headless press router
 * does not exercise unanchored overlays' presses at all — the interception
 * itself is device behavior (the anchored suites' `onPressOutside` tests
 * pin the desktop path it mirrors).
 */

import type { Accessor, ViewRef } from 'nsh'
import { cleanup, effect, Overlay, signal } from 'nsh'

/** The anchor's frame in its root view's coordinates (`ref.measure()`). */
interface AnchorFrame {
  x: number
  y: number
  width: number
  height: number
}

/**
 * The catcher: every press outside `anchor` reports `onDismiss` (and
 * reaches nothing underneath); a press on the anchor never lands here.
 * Mount it only while the menu is open — a catcher riding the leave
 * animation would swallow the very press that re-opens.
 */
export function OutsideCatcher(props: {
  /** The anchored view: presses on it are the anchor's own. */
  anchor: ViewRef
  /** The dismissal request: a press anywhere outside the anchor. */
  onDismiss: () => void
  /**
   * The panel's placement, read to follow the anchor: the core re-places
   * (and reports) whenever the anchor moves, and each report re-measures.
   */
  placed?: Accessor<unknown>
  /** Test id: the stand-in strip gets `<testID>-catch`. */
  testID?: string
}) {
  // The anchor's frame; `undefined` until the first measure lands — no
  // strips at all until then (never a stand-in that blocks the anchor).
  const frame = signal<AnchorFrame | null | undefined>(undefined)
  effect(() => {
    props.placed?.()
    // `measure()` settles after this turn's layout, in issue order, so the
    // latest run's answer lands last; a run whose view went away reports
    // nothing.
    let live = true
    cleanup(() => {
      live = false
    })
    void props.anchor.measure().then((m) => {
      if (live) {
        frame.set(m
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
  const f = frame()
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
  const strip = (style: Record<string, number>, testID?: string) => (
    <Overlay
      focusable={false}
      accessible={false}
      testID={testID}
      onPress={props.onDismiss}
      style={{ position: 'absolute', ...style }}
    />
  )
  return f
    ? [
        // Above the anchor: the window's top edge down to its top.
        f.y > 0
          ? strip({
              left: 0,
              top: 0,
              right: 0,
              height: f.y,
            })
          : null,
        // Below it: its bottom edge down to the window's bottom edge
        // (the layout clamps a strip that runs past it to nothing).
        strip(
          {
            left: 0,
            top: f.y + f.height,
            right: 0,
            bottom: 0,
          },
          props.testID
            ? `${props.testID}-catch`
            : undefined,
        ),
        // Its sides, between its top and bottom edges.
        f.x > 0
          ? strip({
              left: 0,
              top: f.y,
              width: f.x,
              height: f.height,
            })
          : null,
        strip({
          left: f.x + f.width,
          top: f.y,
          right: 0,
          height: f.height,
        }),
      ]
    : []
}
