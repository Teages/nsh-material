/**
 * A cross-platform Material ink ripple (the port of Android's native
 * ripple / material-web's <md-ripple> to nsh's non-Android platforms).
 *
 * WHY: M3 renders the PRESSED state as an expanding ink circle from the
 * press point (Android: RippleDrawable; web: material-web draws it in JS).
 * nsh exposes the native ripple only through `android.ripple`, so this
 * module reproduces the ink everywhere else with two UI-thread
 * AnimatedValues (scale + opacity — both bindable), keeping the single
 * press-feedback strategy: Android = native ripple, other platforms =
 * this ink; hover/focus remain state layers on every platform
 *.
 *
 * ORIGIN resolution, in priority order:
 * 1. the touch position (`onTouchStart` — engine-verified to report
 *    host-relative coordinates even when the finger is over a child
 *    label);
 * 2. the press point itself (`onPressDown`'s PressEvent.position — nsh
 *    0.4 carries the pointer position on every View press handler, "on
 *    backends that know it"); a backend that reports no position falls
 *    through to the next;
 * 3. the last hover position inside the host (`onMouseMove` — payload
 *    `{ position }` is host-local and properly bridged on every
 *    platform; cleared when the mouse leaves via `onMouseLeave`) — the
 *    0.3-era primary for a mouse press, now only the fallback;
 * 4. the host's center (keyboard activation, programmatic presses).
 *
 * Timing follows the material-web ripple's shape (approximation, not a
 * transcribed token — no public numeric spec exists in either snapshot):
 * the ink scales up over ~300 ms (decelerating) at the pressed
 * state-layer alpha, holds while pressed, and fades out over ~375 ms on
 * release. EVERY press restarts the ink at its own origin — a new press
 * stops the running animations first, and a finishing fade only resets
 * the scale when no newer press owns the values (rapid-click safe).
 * Reduced motion drops the EXPANSION (the scale lands at its end at once —
 * Android's animator-scale-0 behaviour) and keeps the short alpha fade
 * (foundation/motion's policy).
 *
 * CLIPPING is the host's job: give the host `overflow: "hidden"` (its
 * borderRadius — animated or not — then clips the ink); this element
 * never clips on its own so it cannot fall out of step with a press
 * shape-morph.
 *
 * Usage (see button.tsx for the wired example):
 *
 *   const ripple = createRipple();
 *   <View role="button" style={{ overflow: "hidden", ... }} {...ripple.touchProps}>
 *     {ripple.ink("#ffffff")}
 *     …content…
 *   </View>
 */

import type { Bounds, GestureResponderEvent, JSX, MouseEvent, PressEvent } from 'nsh'
import { Animated, createAnimatedValue, Easing, signal, View } from 'nsh'
import { timingTo } from './motion'

/** The ink's peak opacity: the pressed state-layer alpha (theme/tokens/sys SYS_STATE). */
const PRESSED_ALPHA = 0.1
/** Ink scale-up duration (ms), decelerating. */
const ENTER_MS = 300
/** Ink fade-out duration (ms) after the press ends. */
const EXIT_MS = 375

export interface RippleApi {
  /**
   * Spread onto the pressable host view (they own onLayout, hover and
   * touch tracking; compose with the host's own handlers by wrapping).
   */
  touchProps: {
    onTouchStart: (e: GestureResponderEvent) => void
    /**
     * Hover tracking for the ink origin on desktops and web (a real mouse
     * fires no touch events there; the mouse must be over the host for a
     * click anyway).
     */
    onMouseMove: (e: MouseEvent) => void
    onMouseLeave: () => void
    /**
     * A press began, with the pointer position where the backend reports
     * it (the touch path has usually started the ink already; the press
     * point covers a mouse). Wrappers must thread the event through — the
     * parameter is deliberately required so a bare call cannot compile.
     */
    onPressDown: (e: PressEvent) => void
    /** The press ended (released, moved away or cancelled): fade the ink. */
    onPressUp: () => void
    /** Tracks the host's size for the cover radius and center fallback. */
    onLayout: (e: { bounds: Bounds }) => void
  }
  /**
   * The ink overlay element — render it as the FIRST child of the host,
   * under the content. `color` is the ink color (the host's content
   * color); the peak opacity is the pressed state-layer alpha.
   */
  ink: (color: string) => JSX.Element
}

/**
 * Creates one ink ripple. One instance per host view (the returned
 * handlers and element share its state); a new press while an ink fades
 * restarts it at the new origin.
 */
export function createRipple(): RippleApi {
  // The ink origin in host coordinates (null until the first press).
  const origin = signal<{ x: number, y: number } | null>(null)
  // The host's last measured size (for the cover radius and center).
  const size = signal<{ width: number, height: number }>({ width: 48, height: 48 })
  // The last mouse position inside the host, null once it left — the
  // origin fallback for a press whose backend reports no position.
  const mouseAt = signal<{ x: number, y: number } | null>(null)
  // Whether a press currently owns the animation values — a finishing fade
  // must not collapse a newer press's ink (rapid clicks).
  const pressing = signal(false)
  // 0 = collapsed, 1 = covers the host.
  const scale = createAnimatedValue(0)
  // 0 = invisible, peaks at PRESSED_ALPHA.
  const alpha = createAnimatedValue(0)

  const start = (x: number, y: number) => {
    pressing.set(true)
    origin.set({ x, y })
    // Restart owned by this press: collapse (stopping any running
    // animation) so every press visibly expands from its own origin.
    scale.set(0)
    alpha.stop()
    void timingTo(scale, 1, {
      duration: ENTER_MS,
      easing: Easing.out(Easing.cubic),
    })
    Animated.timing(alpha, {
      toValue: PRESSED_ALPHA,
      duration: ENTER_MS / 4,
      easing: Easing.out(Easing.quad),
    }).start()
  }

  const fade = () => {
    pressing.set(false)
    Animated.timing(alpha, {
      toValue: 0,
      duration: EXIT_MS,
      easing: Easing.in(Easing.quad),
    }).start(
      () => {
        // Collapse without animating once invisible — unless a newer
        // press has taken the values over meanwhile.
        if (!pressing())
          scale.set(0)
      },
    )
  }

  return {
    touchProps: {
      onTouchStart: e => start(e.locationX, e.locationY),
      onMouseMove: e => mouseAt.set({ x: e.position.x, y: e.position.y }),
      onMouseLeave: () => mouseAt.set(null),
      onPressDown: (e) => {
        // The press point beats the hover tracking (it is where the
        // pointer WAS, not where it last passed). `position` is typed
        // non-optional but documented "on backends that know it", so a
        // missing one still falls through to the hover position, then
        // the center.
        const at = e.position
        if (at) {
          start(at.x, at.y)
        }
        else {
          const m = mouseAt()
          if (m) {
            start(m.x, m.y)
          }
          else {
            const s = size()
            start(s.width / 2, s.height / 2)
          }
        }
      },
      onPressUp: fade,
      onLayout: ({ bounds }) => size.set({ width: bounds.size.width, height: bounds.size.height }),
    },
    ink: (color) => {
      // Cover radius: the farthest corner of the host from the origin. All
      // reads are inside this JSX expression — reactive per press.
      const o = origin()
      const s = size()
      const x = o?.x ?? s.width / 2
      const y = o?.y ?? s.height / 2
      const r = Math.max(
        Math.hypot(x, y),
        Math.hypot(s.width - x, y),
        Math.hypot(x, s.height - y),
        Math.hypot(s.width - x, s.height - y),
      )
      return (
        <View
          accessibilityElementsHidden
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            left: x - r,
            top: y - r,
            width: 2 * r,
            height: 2 * r,
            borderRadius: r,
            backgroundColor: color,
            opacity: alpha,
            transform: [
              { scale },
            ],
          }}
        />
      )
    },
  }
}
