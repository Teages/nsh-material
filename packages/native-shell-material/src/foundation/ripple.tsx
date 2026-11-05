/**
 * A cross-platform Material ink ripple — the M3 Expressive press wave (the
 * port of Android's expressive patterned ripple to nsh's non-Android
 * platforms, replacing the former solid-circle ink that modeled
 * material-web's <md-ripple>).
 *
 * WHY: M3 renders the PRESSED state as ink from the press point (Android:
 * RippleDrawable — the expressive patterned style is the platform default
 * since API 36). nsh exposes the native ripple only through `android.ripple`,
 * so this module reproduces the wave everywhere else with ONE animated
 * progress value and a GPU shader that derives every visual from it: the
 * soft-wave tier of AOSP's RippleShader (no sparkle/turbulence noise yet —
 * a later tier can add it without touching the events or the animation).
 *
 * References (AOSP, API 36–37.2 — identical for this tier):
 * - graphics/drawable/RippleAnimationSession.java — enter 450 ms on
 *   fast-out-slow-in (0.4, 0, 0.2, 1) to progress 0.5 and hold; exit
 *   0.5 → 1 over 375 ms linear, delayed by the enter remainder (a tap
 *   lasts ~825 ms); the 7 s noise loop drives the not-yet-ported sparkle.
 * - graphics/drawable/RippleShader.java — progress mapping: the center
 *   migrates from the touch to the bounds center (saturate(p × 2)); the
 *   radius grows 2.3 × half-diagonal × p; the alpha rises over p 0–0.13
 *   and decays 0.4–1.0; the edge is a wide soft gradient
 *   (smoothstep 0.5r–1.5r), not a 1–2 px border.
 * - graphics/drawable/RippleDrawable.java — STYLE_PATTERNED default.
 *
 * ORIGIN resolution, in priority order (unchanged):
 * 1. the touch position (`onTouchStart` — engine-verified to report
 *    host-relative coordinates even when the finger is over a child
 *    label);
 * 2. the press point itself (`onPressDown`'s PressEvent.position — nsh
 *    0.4 carries the pointer position on every View press handler, "on
 *    backends that know it"; a mouse press lands here);
 * 3. the host's center (keyboard activation, programmatic presses, and
 *    any backend that reports no position).
 *
 * REDUCED MOTION: the expansion lands at once (progress set to 0.5) and
 * the exit fade keeps playing (foundation/motion's policy).
 *
 * MOUNT: the shader layer mounts with the first press and stays. An idle
 * layer is static — its uniforms change only while a press animates — so
 * nothing repaints while idle; there is no idle cost to reclaim by
 * unmounting.
 *
 * CLIPPING is the host's job: give the host `overflow: "hidden"` (its
 * borderRadius — animated or not — then clips the ink); this layer never
 * clips on its own so it cannot fall out of step with a press shape-morph.
 *
 * ALPHA: the shader outputs straight alpha (the engine premultiplies);
 * the peak is the pressed state-layer alpha over the host's content color.
 *
 * Usage (see button.tsx for the wired example) — unchanged:
 *
 *   const ripple = createRipple();
 *   <View role="button" style={{ overflow: "hidden", ... }} {...ripple.touchProps}>
 *     {ripple.ink("#ffffff")}
 *     …content…
 *   </View>
 */

import type { Bounds, GestureResponderEvent, JSX, PressEvent } from 'nsh'
import { Animated, createAnimatedValue, Easing, reduceMotion, Shader, signal } from 'nsh'
import { timingTo } from './motion'
import { withAlpha } from './style'

/** The wave's peak opacity: the pressed state-layer alpha (theme/tokens/sys SYS_STATE). */
const PRESSED_ALPHA = 0.1
/** Enter duration (ms): progress 0 → 0.5 (AOSP RippleAnimationSession). */
const ENTER_MS = 450
/** Exit duration (ms): progress 0.5 → 1 (AOSP RippleAnimationSession). */
const EXIT_MS = 375
/** AOSP FAST_OUT_SLOW_IN. */
const STANDARD = Easing.bezier(0.4, 0, 0.2, 1)

/**
 * The soft wave (AOSP RippleShader, sparkle/turbulence tier not ported):
 * everything is a function of `progress`. `touch` and `half_diag` are in
 * view px; the output is straight alpha over the host's own paint.
 */
const WAVE_WGSL = /* wgsl */ `
struct Uniforms {
  touch: vec2f,
  progress: f32,
  half_diag: f32,
  tint: vec4f,
}

fn soft_circle(p: vec2f, xy: vec2f, radius: f32, blur: f32) -> f32 {
  let blur_half = blur * 0.5;
  let d = distance(p, xy);
  return 1.0 - smoothstep(1.0 - blur_half, 1.0 + blur_half, d / radius);
}

fn shade(uv: vec2f) -> vec4f {
  let px = uv * nsh.size;
  let bounds_center = nsh.size * 0.5;
  let p = max(uniforms.progress, 0.0001);
  // The wave center migrates from the touch to the bounds center.
  let c = mix(uniforms.touch, bounds_center, saturate(p * 2.0));
  // Radius = 2.3 x half-diagonal x progress.
  let r = 2.3 * uniforms.half_diag * p;
  // Alpha rises over p 0..0.13, decays over p 0.4..1.0.
  let fade_in = min(p / 0.13, 1.0);
  let fade_out = clamp((p - 0.4) / 0.6, 0.0, 1.0);
  let fade = min(fade_in, 1.0 - fade_out);
  let wave_alpha = clamp(soft_circle(px, c, r, 1.0) * fade * uniforms.tint.a, 0.0, 1.0);
  return vec4f(uniforms.tint.rgb, wave_alpha);
}
`

export interface RippleApi {
  /**
   * Spread onto the pressable host view (they own onLayout and touch
   * tracking; the host's hover/focus state layers are its OWN
   * onMouseEnter/onFocus handlers, not these; compose by wrapping).
   */
  touchProps: {
    onTouchStart: (e: GestureResponderEvent) => void
    /**
     * A press began, with the pointer position where the backend reports
     * it (the touch path has usually started the ink already; the press
     * point covers a mouse). Wrappers must thread the event through — the
     * parameter is deliberately required so a bare call cannot compile.
     */
    onPressDown: (e: PressEvent) => void
    /** The press ended (released, moved away or cancelled): fade the ink. */
    onPressUp: () => void
    /** Tracks the host's size for the half-diagonal and center fallback. */
    onLayout: (e: { bounds: Bounds }) => void
  }
  /**
   * The ink overlay element — render it as the FIRST child of the host,
   * under the content. `color` is the ink color (the host's content
   * color); the peak opacity is the pressed state-layer alpha. Null until
   * the first press mounts the layer.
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
  // The host's last measured size (for the half-diagonal and center).
  const size = signal<{ width: number, height: number }>({ width: 48, height: 48 })
  // Whether the shader layer is in the tree (mounts on the first press).
  const mounted = signal(false)
  // The single driver: 0 → 0.5 on press (hold), 0.5 → 1 on release.
  const progress = createAnimatedValue(0)
  let enterAt = 0
  // Increments on every press: a pending exit timeout from an older press
  // must not fire its fade into the newer one.
  let generation = 0
  // The pending exit timer (cleared by the next press; a stale firing
  // after unmount only animates a detached value, like any running exit).
  let exitTimer: ReturnType<typeof setTimeout> | null = null

  const start = (x: number, y: number) => {
    generation++
    if (exitTimer) {
      clearTimeout(exitTimer)
      exitTimer = null
    }
    mounted.set(true)
    origin.set({ x, y })
    enterAt = Date.now()
    // Restart owned by this press: setting the value stops any running
    // enter/exit, so every press visibly expands from its own origin.
    progress.set(0)
    void timingTo(progress, 0.5, { duration: ENTER_MS, easing: STANDARD })
  }

  const fade = () => {
    // AOSP: the exit waits for the enter window to elapse (a tap plays the
    // full wave). Reduced motion skips the wait; the fade itself keeps
    // playing (foundation/motion's policy). The wait is an app timer, NOT
    // an animation delay: a pending engine animation with a delay stalls
    // the manual clock's other timers (the tooltip suites caught it).
    const mine = generation
    const go = () => {
      if (mine !== generation)
        return
      void Animated.timing(progress, { toValue: 1, duration: EXIT_MS, easing: Easing.linear }).start()
    }
    const remaining = reduceMotion()
      ? 0
      : Math.max(0, ENTER_MS - (Date.now() - enterAt))
    if (remaining > 0)
      exitTimer = setTimeout(go, remaining)
    else
      go()
  }

  return {
    touchProps: {
      onTouchStart: e => start(e.locationX, e.locationY),
      onPressDown: (e) => {
        // `position` is typed non-optional but documented "on backends
        // that know it", so a missing one falls through to the center.
        const at = e.position
        if (at) {
          start(at.x, at.y)
        }
        else {
          const s = size()
          start(s.width / 2, s.height / 2)
        }
      },
      onPressUp: fade,
      onLayout: ({ bounds }) => size.set({ width: bounds.size.width, height: bounds.size.height }),
    },
    ink: (color) => {
      if (!mounted())
        return null
      // All reads are inside this JSX expression — reactive per press and
      // per layout.
      const o = origin()
      const s = size()
      const x = o?.x ?? s.width / 2
      const y = o?.y ?? s.height / 2
      return (
        <Shader
          source={WAVE_WGSL}
          uniforms={{
            touch: [x, y],
            progress,
            half_diag: Math.hypot(s.width, s.height) / 2,
            tint: withAlpha(color, PRESSED_ALPHA),
          }}
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            left: 0,
            top: 0,
            width: s.width,
            height: s.height,
          }}
        />
      )
    },
  }
}
