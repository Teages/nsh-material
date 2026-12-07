/**
 * A cross-platform Material ink ripple: the M3 Expressive press wave (the
 * port of Android's expressive patterned ripple). Hosts use the native
 * `android.ripple` on Android by default and this ink everywhere else.
 *
 * WHY: M3 renders the PRESSED state as ink from the press point (Android:
 * RippleDrawable, whose expressive patterned style is the platform default
 * since API 36). nsh exposes the native ripple only through `android.ripple`,
 * so this module reproduces the wave with ONE animated
 * progress value plus a noise-phase value, and a GPU shader that derives
 * every visual from them: the full patterned ripple of AOSP's
 * RippleShader (soft wave + sparkle/turbulence noise).
 *
 * References (AOSP, API 36 to 37.2, identical for this tier):
 * - graphics/drawable/RippleAnimationSession.java: enter 450 ms on
 *   fast-out-slow-in (0.4, 0, 0.2, 1) to progress 0.5 and hold; exit
 *   0.5 → 1 over 375 ms linear, delayed by the enter remainder (a tap
 *   lasts ~825 ms); the noise loop advances 1 phase unit per 214 ms and
 *   only matters while the sparkle layer is visible (progress < 0.5), so
 *   the driver stops with the enter.
 * - graphics/drawable/RippleShader.java: progress mapping. The center
 *   migrates from the touch to the bounds center (saturate(p × 2)); the
 *   radius grows 2.3 × half-diagonal × p; the alpha rises over p 0 to 0.13
 *   and decays 0.4 to 1.0; the edge is a wide soft gradient
 *   (smoothstep 0.5r to 1.5r), not a 1 to 2 px border.
 * - graphics/drawable/RippleDrawable.java: STYLE_PATTERNED default.
 *
 * ORIGIN resolution, in priority order:
 * 1. the touch position (`onTouchStart`, engine-verified to report
 *    host-relative coordinates even when the finger is over a child
 *    label; Android skips it, see ANDROID below);
 * 2. the press point itself (`onPressDown`'s PressEvent.position: nsh
 *    0.4 carries the pointer position on every View press handler, "on
 *    backends that know it"; a mouse press lands here);
 * 3. the host's center (a press without a pointer, a keyboard or an
 *    accessibility activation, which `isPointerPress` tells by its page
 *    point).
 *
 * ANDROID starts the ink on `onPressDown` alone. A touch down reports at
 * once, even inside a scroll view, before Android has recognized a press;
 * inside a scroll view the press down is posted after its tap timeout
 * instead, and a release that comes sooner sends it just before the press
 * up. A scroll that takes the touch before that timeout cancels the press
 * down, and it sends no press up either, so an ink started from
 * `onTouchStart` would sit at its held wave; a scroll that takes it later
 * has already sent the press down and ends it with a press up. Every ink
 * `onPressDown` starts therefore has a press up to end it.
 *
 * LIFETIME: the layer joins the tree on the first press and leaves it when
 * the exit fade ends, EXIT_MS after the fade starts (an app timer, like the
 * wait before it), and a host that goes away sooner takes the pending timer
 * with it. An idle host therefore holds no shader frame, and on Android no
 * shader bitmap, texture or staging buffer. A press during a fade restarts
 * that one layer at its own origin.
 *
 * NO SHADER: where the platform draws no shader views (shadersAvailable() is
 * false), the wave is replaced by a flat layer in the same pressed color and
 * opacity, which stays as long as the wave would.
 *
 * ACTIVATION: hosts wrap their `onPress` with `wrapOnPress`, which matches the
 * activation against the ink in flight. A pointer activation (a mouse click, a
 * finger's tap) is its own press down's: a press down with a pointer started
 * that ink, so the activation adds no second pulse. A pointerless activation
 * (a keyboard, TalkBack, Android's `performClick`) matches a press down
 * without a pointer, which is what the web reports for a focused control
 * through `pressIn`. One press down matches one activation: the second
 * activation during the same fade pulses on its own and holds the layer past
 * the first press's deadline. An activation that matches nothing pulses from
 * the host's center: Android's keyboard on a fresh host, a pointerless
 * activation after a press down a scroll cancelled, and a press that carries a
 * pointer where no press down came before it. `wrapOnPress` always calls the
 * host's handler.
 *
 * REDUCED MOTION: the expansion lands at once (progress set to 0.5) and
 * the exit fade keeps playing (foundation/motion's policy); the noise
 * phase freezes at its seed (a decorative loop, not essential feedback).
 *
 * NOISE PHASE: an animated UNIFORM reseeded per press, not `nsh.time`,
 * because a shader reading `nsh.time` is marked animated and redraws every
 * frame for its whole life, while the uniform only invalidates while the
 * enter animates (an idle or held layer is static, so nothing repaints).
 *
 * CLIPPING is the host's job: give the host `overflow: "hidden"` (its
 * borderRadius, animated or not, then clips the ink); this layer never clips
 * on its own so it cannot fall out of step with a press shape-morph. A host
 * that must not clip its own content passes `ink`'s `clip` frame instead,
 * and the ink is clipped by that frame.
 *
 * ALPHA: the shader outputs straight alpha (the engine premultiplies);
 * the peak is the host's pressed state layer, the layer's own color at the
 * opacity its pressed row carries, the same row the native ripple takes. A
 * theme override of that row therefore reaches the pressed feedback on every
 * platform.
 *
 * Usage (see button.tsx for the wired example):
 *
 *   const ripple = createRipple();
 *   const pressed = { color: pressedColor, opacity: pressedOpacity };
 *   <View
 *     role="button"
 *     style={{ overflow: "hidden", ... }}
 *     {...ripple.touchProps}
 *     android={ripple.android(pressed)}
 *   >
 *     {ripple.ink(pressed)}
 *     …content…
 *   </View>
 *
 * The host passes ONE pressed layer: `android` paints it as the native ripple
 * (the prop is Android-only, inert elsewhere) and `ink` paints the same layer
 * and skips Android by default. A host that uses ink on Android opts in
 * with `inkOnAndroid` and omits the native ripple prop.
 *
 * A host whose border box is larger than the box the ink draws in (the web
 * 48dp target, grown because `hitSlop` never grows `elementFromPoint`) takes
 * `ripple.inFrame(inset)`'s two handlers in place of the matching
 * `touchProps`: they subtract the inset from the press point, so the ink still
 * starts where the finger is on the drawn box.
 */

import type { Bounds, GestureResponderEvent, JSX, PressEvent, ViewStyle } from 'nsh'
import { Animated, cleanup, createAnimatedValue, Easing, platform, reduceMotion, Shader, shadersAvailable, signal, View } from 'nsh'
import { timingTo } from './motion'
import { isPointerPress } from './press'
import { withAlpha } from './style'

/**
 * Android: no ink on `onTouchStart` (see ANDROID in the header), and ink only
 * for a host that opted out of the native ripple.
 */
const IS_ANDROID = platform.os === 'android'
/** Enter duration (ms): progress 0 → 0.5 (AOSP RippleAnimationSession). */
const ENTER_MS = 450
/** Exit duration (ms): progress 0.5 → 1 (AOSP RippleAnimationSession). */
const EXIT_MS = 375
/** AOSP FAST_OUT_SLOW_IN. */
const STANDARD = Easing.bezier(0.4, 0, 0.2, 1)

/**
 * The full patterned ripple (AOSP RippleShader): the wave from ONE progress
 * value, plus the sparkle/turbulence noise layer driven by a separate phase
 * value. `touch` and `half_diag` are in view px; the output is straight
 * alpha over the host's own paint.
 */
const WAVE_WGSL = /* wgsl */ `
const PI: f32 = 3.14159265358979;

struct Uniforms {
  touch: vec2f,
  progress: f32,
  phase: f32,
  half_diag: f32,
  tint: vec4f,
}

fn sub_progress(start: f32, end: f32, p: f32) -> f32 {
  return clamp((p - start) / (end - start), 0.0, 1.0);
}

fn soft_circle(p: vec2f, xy: vec2f, radius: f32, blur: f32) -> f32 {
  let blur_half = blur * 0.5;
  let d = distance(p, xy);
  return 1.0 - smoothstep(1.0 - blur_half, 1.0 + blur_half, d / radius);
}

// AOSP triangleNoise.
fn triangle_noise(n: vec2f) -> f32 {
  var m = fract(n * vec2f(5.3987, 5.4421));
  m = m + dot(m.yx, m.xy + vec2f(21.5351, 14.3137));
  let xy = m.x * m.y;
  return fract(xy * 95.4307) + fract(xy * 75.04961) - 1.0;
}

fn band(v: f32, l: f32, h: f32) -> f32 {
  return step(l, v) * (1.0 - step(h, v));
}

// AOSP sparkles: four 0.05-wide bands of triangle noise twinkling with the
// phase (only deltas matter; the per-press seed gives the variety).
fn sparkles(uv: vec2f, t: f32, sparkle_alpha: f32) -> f32 {
  let n = triangle_noise(uv);
  var s = 0.0;
  for (var i = 0.0; i < 4.0; i += 1.0) {
    let l = i * 0.1;
    let h = l + 0.05;
    let o = sin(PI * (t + 0.35 * i));
    s = s + band(n + o, l, h);
  }
  return saturate(s) * sparkle_alpha;
}

// GLSL mod (sign follows y) — WGSL's % follows x and would break the
// negative coords the rotation produces.
fn mod_glsl(x: vec2f, y: vec2f) -> vec2f {
  return x - y * floor(x / y);
}

fn soft_ring(p: vec2f, xy: vec2f, radius: f32, progress: f32, blur: f32) -> f32 {
  let thickness = 0.05 * radius;
  let current = radius * progress;
  let outer = soft_circle(p, xy, current + thickness, blur);
  let inner = soft_circle(p, xy, max(current - thickness, 0.0), blur);
  return saturate(outer - inner);
}

fn rotate2d(rad: vec2f) -> mat2x2<f32> {
  return mat2x2<f32>(rad.x, -rad.y, rad.y, rad.x);
}

fn circle_grid(resolution: vec2f, coord_in: vec2f, center: vec2f, rotation: vec2f, cell: f32) -> f32 {
  var coord = rotate2d(rotation) * (center - coord_in) + center;
  coord = mod_glsl(coord, vec2f(cell)) / resolution;
  let normal_radius = cell / resolution.y * 0.5;
  let radius = 0.65 * normal_radius;
  return soft_circle(coord, vec2f(normal_radius), radius, radius * 50.0);
}

// AOSP turbulence: three rotated circle grids summed into a modulation
// field (the centers/rotations drift with the phase; the math lives in the
// caller so this stays a pure function of the grids).
fn turbulence(uv: vec2f, tc1: vec2f, tc2: vec2f, tc3: vec2f, tr1: vec2f, tr2: vec2f, tr3: vec2f) -> f32 {
  let scale = vec2f(0.8);
  let p = uv * scale;
  let g1 = circle_grid(scale, p, tc1, tr1, 0.17);
  let g2 = circle_grid(scale, p, tc2, tr2, 0.2);
  let g3 = circle_grid(scale, p, tc3, tr3, 0.275);
  let v = (g1 * g1 + g2 - g3) * 0.5;
  return saturate(0.45 + 0.8 * v);
}

fn shade(uv: vec2f) -> vec4f {
  let px = uv * nsh.size;
  let bounds_center = nsh.size * 0.5;
  let p = max(uniforms.progress, 0.0001);
  // The wave center migrates from the touch to the bounds center.
  let c = mix(uniforms.touch, bounds_center, saturate(p * 2.0));
  let max_radius = 2.3 * uniforms.half_diag;

  let fade_in = sub_progress(0.0, 0.13, p);
  let scale_in = sub_progress(0.0, 1.0, p);
  let fade_out_noise = sub_progress(0.4, 0.5, p);
  let fade_out_ripple = sub_progress(0.4, 1.0, p);

  // The noise layer: sparkles in a leading ring, modulated by the
  // turbulence field. Phase advances 32.71 AOSP units per 7 s; the caller
  // reseeds it per press.
  let ring = soft_ring(px, c, max_radius, scale_in, 1.0);
  let noise_alpha = min(fade_in, 1.0 - fade_out_noise);
  // AOSP builds the sparkle cells from PHYSICAL pixels (bounds.width() is
  // px), so the grain is 2.1 device px on every screen; nsh.size is points,
  // hence the /nsh.scale. Coarser cells read as a heavier, blobbier grain.
  let noise_scale = vec2f(2.1 / nsh.scale) / nsh.size;
  let density_uv = uv - mod_glsl(uv, noise_scale);
  let scale = 1.5;
  let tc1 = vec2f(scale * 0.5 + uniforms.phase * 0.01 * cos(scale * 0.55), scale * 0.5 + uniforms.phase * 0.01 * sin(scale * 0.55));
  let tc2 = vec2f(scale * 0.2 + uniforms.phase * -0.0066 * cos(scale * 0.45), scale * 0.2 + uniforms.phase * -0.0066 * sin(scale * 0.45));
  let tc3 = vec2f(scale + uniforms.phase * -0.0066 * cos(scale * 0.35), scale + uniforms.phase * -0.0066 * sin(scale * 0.35));
  let tr1 = vec2f(cos(uniforms.phase * PI * 0.0078125 + 1.7 * PI), sin(uniforms.phase * PI * 0.0078125 + 1.7 * PI));
  let tr2 = vec2f(cos(uniforms.phase * PI * -0.0078125 + 2.0 * PI), sin(uniforms.phase * PI * -0.0078125 + 2.0 * PI));
  let tr3 = vec2f(cos(uniforms.phase * PI * 0.0078125 + 2.75 * PI), sin(uniforms.phase * PI * 0.0078125 + 2.75 * PI));
  let turb = turbulence(uv, tc1, tc2, tc3, tr1, tr2, tr3);
  // The sparkle color: AOSP DEFAULT_EFFECT_COLOR 0x8dffffff.
  let sparkle_alpha = sparkles(density_uv, uniforms.phase * 0.001, 0x8d / 255.0) * ring * noise_alpha * turb;

  let fade = min(fade_in, 1.0 - fade_out_ripple);
  let wave_alpha = soft_circle(px, c, max_radius * scale_in, 1.0) * fade * uniforms.tint.a;

  // AOSP mixes PREMULTIPLIED wave and sparkle colors; the engine wants
  // straight alpha, so un-premultiply the mix (guarding a_out 0).
  let a_out = mix(wave_alpha, 0x8d / 255.0, sparkle_alpha);
  let rgb_premul = uniforms.tint.rgb * wave_alpha * (1.0 - sparkle_alpha) + vec3f(1.0) * (0x8d / 255.0) * sparkle_alpha;
  let rgb_out = rgb_premul / max(a_out, 0.0001);
  return vec4f(rgb_out, a_out);
}
`

/**
 * One host's pressed state layer: the layer's color and the opacity of the
 * pressed row it paints at. One value feeds both platforms, so the native
 * ripple and the ported ink cannot drift.
 */
export interface PressedLayer {
  color: string
  opacity: number
}

export interface RippleApi {
  /**
   * Spread onto the pressable host view (they own onLayout and touch
   * tracking; the host's hover/focus state layers are its OWN
   * onMouseEnter/onFocus handlers, not these; compose by wrapping).
   */
  touchProps: {
    /** The ink's origin where a touch reports it before a press; a no-op on Android. */
    onTouchStart: (e: GestureResponderEvent) => void
    /**
     * A press began, with the pointer position where the backend reports it,
     * or at the host's center when the press carries none (the web's keyboard
     * press). The press is the ink's start on Android and for a mouse; a touch
     * elsewhere has usually started it already. Wrappers must thread the event
     * through, as the parameter is deliberately required so a bare call cannot
     * compile.
     */
    onPressDown: (e: PressEvent) => void
    /** The press ended (released, moved away or cancelled): fade the ink. */
    onPressUp: () => void
    /** Tracks the host's size for the half-diagonal and center fallback. */
    onLayout: (e: { bounds: Bounds }) => void
  }
  /**
   * The ink overlay element — render it as the FIRST child of the host,
   * under the content. `layer` is the host's pressed state layer: its color at
   * the pressed row's opacity (see ALPHA above). Null until the first press
   * mounts the layer, and null again once the exit fade ends. On Android it
   * also needs the `inkOnAndroid` opt-in. `clip` wraps it in a clipping view
   * that is in the tree from mount (a host that cannot clip its own content).
   */
  ink: (layer: PressedLayer, clip?: ViewStyle) => JSX.Element
  /**
   * The host's `onPress`, wrapped: an activation that no press down of its own
   * kind started (a keyboard or TalkBack press on a fresh host, a press whose
   * press down a scroll cancelled, a press with no press down before it, a
   * second activation after the press down's own) pulses the ink from the
   * host's center and then runs `handler`. An activation its press down started
   * (a mouse or finger click by its pointer press down, the web's keyboard by
   * its pointerless one) adds no second pulse, and consumes that match, so the
   * next activation pulses again. `handler` runs in every case.
   */
  wrapOnPress: (handler: (e: PressEvent) => void) => (e: PressEvent) => void
  /**
   * Android's native ripple for a pressed layer, as the host's `android`
   * prop: the layer's color at its own opacity, over the host's content.
   * Inert off Android, so it is passed unconditionally.
   */
  android: (layer: PressedLayer) => { ripple: { color: string, foreground: boolean } }
  /**
   * The point-carrying handlers for a host whose border box is larger than
   * the box the ink draws in: `inset` is how far the ink's frame sits in from
   * the host's edges, and an undefined inset passes the event through.
   */
  inFrame: (inset: () => { x: number, y: number } | undefined) => {
    onTouchStart: (e: GestureResponderEvent) => void
    onPressDown: (e: PressEvent) => void
  }
}

/** `e` with its touch point moved into the ink's frame. */
function touchInFrame(e: GestureResponderEvent, inset: { x: number, y: number }): GestureResponderEvent {
  return { ...e, locationX: e.locationX - inset.x, locationY: e.locationY - inset.y }
}

/**
 * `e` with its press point moved into the ink's frame. `pagePosition` stays the
 * host's: it is what tells a pointer press from one without a pointer.
 */
function pressInFrame(e: PressEvent, inset: { x: number, y: number }): PressEvent {
  return {
    ...e,
    position: e.position
      ? { x: e.position.x - inset.x, y: e.position.y - inset.y }
      : e.position,
  }
}

/**
 * What started the ink layer in flight: a press down with a pointer, one
 * without, or an activation's own center pulse (which no press down started).
 */
type InkStart = 'pointer' | 'pointerless' | 'activation'

/**
 * Creates one ink ripple. One instance per host view (the returned
 * handlers and element share its state); a new press while an ink fades
 * restarts it at the new origin.
 */
export function createRipple(options: { inkOnAndroid?: boolean } = {}): RippleApi {
  // The ink origin in host coordinates (null until the first press).
  const origin = signal<{ x: number, y: number } | null>(null)
  // The host's last measured size (for the half-diagonal and center).
  const size = signal<{ width: number, height: number }>({ width: 48, height: 48 })
  // Whether the ink layer is in the tree: from the first press until the
  // exit fade ends (so an idle host holds no shader frame).
  const active = signal(false)
  // The single driver: 0 → 0.5 on press (hold), 0.5 → 1 on release.
  const progress = createAnimatedValue(0)
  // The sparkle/turbulence phase (AOSP noisePhase): reseeded per press,
  // advanced at the AOSP rate (32.71 units per 7 s) as an animated
  // uniform — see the header for why this is not `nsh.time`.
  const phase = createAnimatedValue(0)
  let enterAt = 0
  // Increments on every press: a pending exit timeout from an older press
  // must not fire its fade, nor its unmount, into the newer one.
  let generation = 0
  // What started the ink in flight, cleared with it and spent by the
  // activation it belongs to. An activation pulses unless a press down of its
  // own kind started this ink: a pointer activation matches a press down with
  // a pointer, a pointerless one (the keyboard, TalkBack) matches a press down
  // without (the web presses a focused control through `pressIn`, which is
  // that press down). A pulse matches neither, so the next activation pulses
  // again, and neither does a press down a scroll cancelled, whatever the
  // earlier press was.
  let startedBy: InkStart | null = null
  // The pending exit timer: the wait for the enter window, and the wait for
  // the fade to complete (cleared by the next press, which restarts the
  // layer).
  let exitTimer: ReturnType<typeof setTimeout> | null = null
  // A host that goes away mid-tap (a menu row closing on its own activation)
  // takes the pending fade with it, so nothing of this instance writes after
  // disposal.
  cleanup(() => {
    if (exitTimer) {
      clearTimeout(exitTimer)
      exitTimer = null
    }
  })

  const start = (x: number, y: number, by: InkStart) => {
    generation++
    if (exitTimer) {
      clearTimeout(exitTimer)
      exitTimer = null
    }
    active.set(true)
    startedBy = by
    origin.set({ x, y })
    enterAt = Date.now()
    // Restart owned by this press: setting the value stops any running
    // enter/exit, so every press visibly expands from its own origin.
    progress.set(0)
    void timingTo(progress, 0.5, { duration: ENTER_MS, easing: STANDARD })
    // Reseed the noise and advance it through the enter window only (the
    // AOSP rate is 1 phase unit per 214 ms): the sparkle layer is invisible
    // past progress 0.5, so a longer loop would just repaint a dead layer
    // while held. Frozen under reduced motion (decorative).
    const seed = Date.now() % 100_000
    phase.set(seed)
    if (!reduceMotion())
      void Animated.timing(phase, { toValue: seed + ENTER_MS / 214, duration: ENTER_MS, easing: Easing.linear }).start()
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
      // The fade is the layer's last use: once it ends, the ink leaves the
      // tree and its host releases the frame. The timer is an app timer for
      // the same reason the wait below is one, at the fade's own length.
      exitTimer = setTimeout(() => {
        exitTimer = null
        if (mine !== generation)
          return
        active.set(false)
        startedBy = null
      }, EXIT_MS)
    }
    const remaining = reduceMotion()
      ? 0
      : Math.max(0, ENTER_MS - (Date.now() - enterAt))
    if (remaining > 0)
      exitTimer = setTimeout(go, remaining)
    else
      go()
  }

  const touchProps = {
    // Android reports a touch down before it has recognized a press, and a
    // scroll that takes the touch before its tap timeout sends neither a press
    // down nor a press up: the ink starts on `onPressDown` there (ANDROID in
    // the header).
    onTouchStart: (e: GestureResponderEvent) => {
      if (IS_ANDROID)
        return
      start(e.locationX, e.locationY, 'pointer')
    },
    onPressDown: (e: PressEvent) => {
      const s = size()
      if (isPointerPress(e)) {
        start(e.position.x, e.position.y, 'pointer')
        return
      }
      // A press down with no pointer (the web's keyboard press): the ink
      // starts from the center, and the activation that follows matches it.
      start(s.width / 2, s.height / 2, 'pointerless')
    },
    onPressUp: fade,
    onLayout: ({ bounds }: { bounds: Bounds }) => size.set({ width: bounds.size.width, height: bounds.size.height }),
  }

  const paint = (layer: PressedLayer): JSX.Element => {
    if (!active())
      return null
    const s = size()
    // No shader view to draw the wave with: the flat pressed layer stands in,
    // in the same color and opacity, for the same time.
    if (!shadersAvailable()) {
      return (
        <View
          class="absolute inset-0"
          style={{
            pointerEvents: 'none',
            backgroundColor: withAlpha(layer.color, layer.opacity),
          }}
        />
      )
    }
    // All reads are inside this JSX expression — reactive per press and
    // per layout.
    const o = origin()
    const x = o?.x ?? s.width / 2
    const y = o?.y ?? s.height / 2
    return (
      <Shader
        source={WAVE_WGSL}
        uniforms={{
          touch: [x, y],
          progress,
          phase,
          half_diag: Math.hypot(s.width, s.height) / 2,
          tint: withAlpha(layer.color, layer.opacity),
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
  }

  return {
    touchProps,
    wrapOnPress: handler => (e) => {
      // An activation pulses from the host's center unless a press down of its
      // own kind started the ink in flight: a pointer activation (a mouse or a
      // finger click) is its press down's, a pointerless one is the web's
      // pointerless press down's (Android's keyboard and TalkBack arrive with
      // no press down at all, so they always pulse).
      const own = isPointerPress(e)
        ? 'pointer'
        : 'pointerless'
      const matches = active() && startedBy === own
      if (matches) {
        // The press down has had the activation it started the ink for, and
        // that match is spent: a second activation during this fade is one of
        // its own and pulses (the fade it already scheduled runs on).
        startedBy = null
      }
      else {
        const s = size()
        start(s.width / 2, s.height / 2, 'activation')
        fade()
      }
      handler(e)
    },
    android: layer => ({
      ripple: {
        color: withAlpha(layer.color, layer.opacity),
        foreground: true,
      },
    }),
    ink: (layer, clip) => {
      if (IS_ANDROID && !options.inkOnAndroid)
        return null
      // The clip frame is in the tree from mount, the layer joins it on the
      // first press.
      return clip
        ? <View style={clip}>{paint(layer)}</View>
        : paint(layer)
    },
    inFrame: inset => ({
      onTouchStart: (e) => {
        const i = inset()
        touchProps.onTouchStart(i
          ? touchInFrame(e, i)
          : e)
      },
      onPressDown: (e) => {
        const i = inset()
        touchProps.onPressDown(i
          ? pressInFrame(e, i)
          : e)
      },
    }),
  }
}
