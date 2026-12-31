/**
 * MD3 Expressive motion presets for nsh.
 *
 * Everything animated in the library takes its timing from here — never
 * redefine spring constants in a component.
 *
 * Sources:
 * - Springs: the pinned androidx tables — ExpressiveMotionTokens.kt (GM3's
 *   default scheme) and StandardMotionTokens.kt — carried by
 *   ./theme/tokens/sys (SYS_SPRING). The presets below are DERIVED from
 *   that one source, never typed a second time; damping converts androidx's
 *   damping FRACTION ζ to nsh's coefficient c = ζ·2·√(k·m) with mass 1.
 * - Easings + durations: the vendored motion reference's §Easing and
 *   Duration tables (exact MD3 token values).
 *
 * Usage inside a component (nsh `AnimatedValue.spring(to, options)`):
 *   const md = useMaterialTheme();
 *   springTo(x, target, springPresetFrom(md, "fastSpatial"));
 * so a `md.sys.motion.spring.*` override reaches the actual animation. The
 * static SPRING_* presets are the baseline for code outside any scope.
 *
 * REDUCED MOTION (nsh `reduceMotion()`; MD3 applying-transitions.md:55-59 —
 * "subtle fades instead of intense sliding or scaling", no parallax or shape
 * morphing). Every animation in the library follows one policy:
 * - SPATIAL motion — translate/scale/rotate channels, layout animations and
 *   shape (border-radius) transitions — lands at its end at once. Use
 *   [[springTo]] / [[timingTo]] instead of `value.spring`/`value.timing`,
 *   [[layoutAnimationAllowed]] before `LayoutAnimation`, and
 *   [[noTransitionWhenReduced]] in style transitions.
 * - OPACITY fades and color transitions keep playing: a short fade IS the
 *   spec's reduced-motion substitute, and it carries no vestibular motion.
 * - ESSENTIAL indicators (indeterminate progress, loading loops) keep
 *   playing — they carry meaning, not decoration (animation.md §Reduced
 *   motion: `ignoreReduceMotion` exists for them).
 * `createMotion` already lands its motions at their end when reduced
 * (nsh does this itself), so overlay panels built on it need no guard.
 */

import type { Accessor, AnimatedNode, AnimatedValue } from 'nsh'
import type { BaseTheme } from './token/material-theme'

import { Animated, computed, createAnimatedValue, createMotion, reduceMotion, signal, untracked } from 'nsh'
import { springConfig } from './theme/static'
import { durationFrom, easingFrom, springConfigFrom } from './token/read'

/** A spring without its target: spread it over a `toValue`. */
export type SpringPreset = Omit<
  import('nsh').SpringConfig,
  'toValue'
>

/**
 * The static baseline presets, derived from the ONE spring source
 * (`theme/tokens/sys` SYS_SPRING, itself pinned to androidx
 * ExpressiveMotionTokens.kt / StandardMotionTokens.kt). These are the values
 * OUTSIDE every theme scope; a component that animates inside a scope reads
 * [[springPresetFrom]] at its animation setup, so a `sys.motion.spring.*`
 * override reaches the real spring. Never hardcode these numbers again.
 */
export const SPRING_FAST_SPATIAL: SpringPreset = springConfig('fastSpatial')

/** Default spatial spring — see [[SPRING_FAST_SPATIAL]] (expressive scheme). */
export const SPRING_DEFAULT_SPATIAL: SpringPreset = springConfig('defaultSpatial')

/** Slow spatial spring — see [[SPRING_FAST_SPATIAL]] (expressive scheme). */
export const SPRING_SLOW_SPATIAL: SpringPreset = springConfig('slowSpatial')

/**
 * Fast effects spring — see [[SPRING_FAST_SPATIAL]] (effects are identical in
 * both schemes).
 */
export const SPRING_FAST_EFFECTS: SpringPreset = springConfig('fastEffects')

/** Default effects spring — see [[SPRING_FAST_EFFECTS]]. */
export const SPRING_DEFAULT_EFFECTS: SpringPreset = springConfig('defaultEffects')

/** Slow effects spring — see [[SPRING_FAST_EFFECTS]]. */
export const SPRING_SLOW_EFFECTS: SpringPreset = springConfig('slowEffects')

/**
 * The nsh spring config for a token in the READING theme scope. Components
 * call this inside their animation setup / event handlers (with the theme
 * bound in their body) instead of spreading a static preset, so a patched
 * `md.sys.motion.spring.<speed>.<kind>` row (an `extendSys` layer the app
 * provides) changes the actual animation. The static `SPRING_*` constants
 * remain the baseline for code outside any scope.
 */
export function springPresetFrom(
  md: BaseTheme,
  name: import('./token/keys').SpringToken,
  scheme: 'expressive' | 'standard' = 'expressive',
): SpringPreset {
  return springConfigFrom(md, name, scheme)
}

/**
 * The timing [[timingTo]] takes (nsh's AnimatedValue.timing options).
 */
export interface TimingOptions {
  duration?: number
  easing?: Easing
  delay?: number
}

/**
 * Spring an animated value to `toValue`, or jump there at once when the user
 * asked for less motion. Returns the same promise shape as `value.spring`
 * (`{ finished: true }` = finished, `{ finished: false }` = stopped), so an
 * exit that awaits it still unmounts on the reduced path. Call it where the
 * animation starts (inside the effect/handler): the `reduceMotion()` read is
 * then reactive.
 *
 * The parameter is the structural slice the helper needs (`set` + `spring`),
 * so a test can pass a recording stub. Pass `reduced` explicitly only from
 * tests; components use the default.
 */
export function springTo(
  value: Pick<AnimatedValue, 'set' | 'spring'>,
  toValue: number,
  config: SpringPreset,
  reduced: boolean = reduceMotion(),
): Promise<{ finished: boolean }> {
  if (reduced) {
    value.set(toValue)
    return Promise.resolve({ finished: true })
  }
  return value.spring(toValue, config)
}

/**
 * The `timing` twin of [[springTo]]: land at `toValue` at once under reduced
 * motion, otherwise run the duration/easing.
 */
export function timingTo(
  value: Pick<AnimatedValue, 'set' | 'timing'>,
  toValue: number,
  options: TimingOptions,
  reduced: boolean = reduceMotion(),
): Promise<{ finished: boolean }> {
  if (reduced) {
    value.set(toValue)
    return Promise.resolve({ finished: true })
  }
  return value.timing(toValue, options)
}

/**
 * A style-transition fragment for SPATIAL/shape properties (border radius,
 * size, margin): zero duration when the user asked for less motion, nothing
 * otherwise. Spread it after the transition values:
 * `...springTransition(...), ...noTransitionWhenReduced()`.
 */
export function noTransitionWhenReduced(
  reduced: boolean = reduceMotion(),
): { transitionDuration?: number } {
  return reduced
    ? { transitionDuration: 0 }
    : {}
}

/**
 * Whether the next commit's layout changes may animate. Guard
 * `LayoutAnimation.configureNext` / `LayoutAnimation.spring` with it.
 */
export function layoutAnimationAllowed(
  reduced: boolean = reduceMotion(),
): boolean {
  return !reduced
}

export interface MountLatch {
  /** Whether the overlay should stay mounted (`true` while open and during exit). */
  readonly mounted: Accessor<boolean>
  /** Reports that the exit finished while closed, unmounting the overlay. */
  readonly markExited: () => void
}

/**
 * Exit-retention mount latch for overlays: turns `true` synchronously when `open()` becomes
 * truthy, stays `true` after `open()` turns false so exit animations can finish, and returns to
 * `false` once `markExited()` is called while closed.
 */
export function createMountLatch(open: () => boolean): MountLatch {
  const exitEpoch = signal(0)
  const state = computed<{ mounted: boolean, epoch: number }>((prev) => {
    const isOpen = Boolean(open())
    const epoch = exitEpoch()
    if (isOpen)
      return { mounted: true, epoch }
    if (prev !== undefined && prev.mounted && epoch === prev.epoch)
      return { mounted: true, epoch }
    return { mounted: false, epoch }
  })
  const mounted = computed(() => state().mounted)
  return {
    mounted,
    markExited: () => {
      if (!untracked(open))
        exitEpoch.update(n => n + 1)
    },
  }
}

/**
 * An overlay's show/hide timeline over ONE "shown" flag — the exit bookkeeping every modal
 * overlay shares (the modal navigation drawer, the dismissible navigation rail). Bind it from an
 * effect over the flag (`effect(timeline.sync)`); the overlay mounts fresh per open, so the first
 * pass with the flag up is the entrance.
 *
 * - `show` runs on every pass with the flag up: the entrance, or a re-show that retargets the
 *   panel's one channel and the scrim's one fade from where an exit had them.
 * - `hide` runs once per close: the panel's exit and the scrim's fade-out, started together. The
 *   exit ends once every one of them finished; a `{ finished: false }` means something else moved
 *   that channel. A re-show (a newer pass) owns the overlay then and the stale exit never
 *   reports; anything else merely interrupted the exit, which hides again from where the channels
 *   were left. So `onExited` — the unmount — follows only the LATEST, FINISHED exit.
 */
export function createOverlayTimeline(input: {
  /** Whether the overlay shows; `false` runs the exit. */
  shown: () => boolean
  /** Shows it: the panel's entrance and the scrim's fade-in. */
  show: () => void
  /** Hides it: starts the panel's exit and the scrim's fade-out, each resolving `{ finished }`. */
  hide: () => Promise<{ finished: boolean }>[]
  /** Reports the finished exit (the overlay unmounts then). */
  onExited: () => void
}): { sync: () => void } {
  // `exiting` marks an exit in flight; `seq` numbers the shows, so only the LATEST exit unmounts.
  let exiting = false
  const seq = { n: 0 }
  return {
    sync() {
      if (input.shown()) {
        seq.n++
        exiting = false
        input.show()
        return
      }
      if (exiting)
        return
      exiting = true
      const s = seq.n
      void (async () => {
        for (;;) {
          const axes = await Promise.all(input.hide())
          if (s !== seq.n || input.shown())
            return
          if (axes.every(axis => axis.finished))
            break
        }
        input.onExited()
      })()
    },
  }
}

/** The easing type nsh accepts for timings and transitions. */
type Easing = import('nsh').Easing

/** Easing emphasized — most transitions; begin and end on screen. `cubic-bezier(0.2, 0, 0, 1)`. */
export const EASING_EMPHASIZED: Easing = [0.2, 0, 0, 1]

/** Easing emphasized decelerate — elements entering the screen. `cubic-bezier(0.05, 0.7, 0.1, 1)`. */
export const EASING_EMPHASIZED_DECELERATE: Easing = [0.05, 0.7, 0.1, 1]

/** Easing emphasized accelerate — elements exiting the screen. `cubic-bezier(0.3, 0, 0.8, 0.15)`. */
export const EASING_EMPHASIZED_ACCELERATE: Easing = [0.3, 0, 0.8, 0.15]

/** Easing standard — utility transitions. `cubic-bezier(0.2, 0, 0, 1)`. */
export const EASING_STANDARD: Easing = [0.2, 0, 0, 1]

/** Easing standard decelerate — utility transitions entering. `cubic-bezier(0, 0, 0, 1)`. */
export const EASING_STANDARD_DECELERATE: Easing = [0, 0, 0, 1]

/** Easing standard accelerate — utility transitions exiting. `cubic-bezier(0.3, 0, 1, 1)`. */
export const EASING_STANDARD_ACCELERATE: Easing = [0.3, 0, 1, 1]

/**
 * The MD3 duration scale (exact token values), for `timing` durations and
 * `transitionDuration`. Pair with the easings above per the suggested
 * pairings: enter = emphasized decelerate + medium4 (400), exit = emphasized
 * accelerate + short4 (200), on-screen = emphasized + long2 (500).
 */
export const DURATION = {
  short1: 50,
  short2: 100,
  short3: 150,
  short4: 200,
  medium1: 250,
  medium2: 300,
  medium3: 350,
  medium4: 400,
  long1: 450,
  long2: 500,
  long3: 550,
  long4: 600,
  extraLong1: 700,
  extraLong2: 800,
  extraLong3: 900,
  extraLong4: 1000,
} as const

/**
 * Overlay enter pairing — an element entering the screen: Emphasized
 * Decelerate over medium4 (400 ms). Overlay components (dialog, bottom
 * sheet, menu, drawer scrims and panels) use it for their entrances.
 *
 * Spread it over a call: `m.play("fadeIn", { duration:
 * ENTER_OVERLAY.duration, easing: ENTER_OVERLAY.easing })` or
 * `createMotion({ enter: "fadeIn", …ENTER_OVERLAY })`.
 *
 * Source: the MD3 motion spec (Element enters screen → Emphasized Decelerate, 400 ms).
 */
export const ENTER_OVERLAY = {
  duration: DURATION.medium4,
  easing: EASING_EMPHASIZED_DECELERATE,
} as const

/**
 * Overlay exit pairing — an element leaving the screen: Emphasized
 * Accelerate over short4 (200 ms). Every overlay's exit (and the transient
 * elements' exits — a snackbar dropping away, a tooltip fading) uses it;
 * the unmount waits for the exit to finish.
 *
 * Source: the MD3 motion spec (Element exits permanently → Emphasized Accelerate, 200 ms).
 */
export const EXIT_OVERLAY = {
  duration: DURATION.short4,
  easing: EASING_EMPHASIZED_ACCELERATE,
} as const

/**
 * A fade on the motion physics system — one opacity spring, spec-chosen:
 * - "defaultEffects" — the modal overlays' SCRIM (dialog, bottom sheet,
 *   modal drawer, the picker dialogs). androidx ModalBottomSheet.kt
 *   animates its scrim alpha with MotionSchemeKeyTokens.DefaultEffects
 *   ("ScrimAlphaAnimation"), one spec for both directions;
 *   DefaultEffects is identical in both schemes (stiffness 1600,
 *   dampingFraction 1.0 — critically damped, monotonic, no overshoot).
 * - "fastEffects" — the transient pills' fades (tooltip, rich tooltip,
 *   snackbar). androidx Tooltip.kt animates the tooltip's alpha with
 *   MotionSchemeKeyTokens.FastEffects ("tooltip transition: alpha") and
 *   SnackbarHost.kt its snackbar opacity with FastEffects — again one
 *   spec per direction (stiffness 3800, dampingFraction 1.0).
 *
 * `spatial: true` adds the paired SCALE axis the androidx effects ride on:
 * Tooltip.kt scales its pill 0.8 ↔ 1 on the FastSpatial spring (k 1400 /
 * ζ 0.9 standard, the expressive scheme's own fastSpatial row here)
 * alongside the FastEffects alpha. Opt-in because the other consumers are
 * full-screen scrims — a scaling scrim would pull its edges in while
 * fading. The axis binds a bare AnimatedValue (not a second motion) so its
 * style fragment carries no opacity to fight the fade's own.
 *
 * Per the hub, opacity is an EFFECTS property: "Effects spring tokens are
 * used to animate properties such as color and opacity animations, where
 * there shouldn't be any overshoot." NOT the §338 enter/exit-screen
 * pairings (ENTER_OVERLAY/EXIT_OVERLAY): those ease SPATIAL transitions —
 * on an opacity, emphasized accelerate's near-zero initial velocity
 * covers <20% of the fade by half-time and collapses the rest in the last
 * ~40 ms ("nothing moves, then it snaps away" — the reported scrim bug).
 * The pairings remain right for the overlays' PANELS (card scale/fade,
 * sheet slide), where the hub still directs the legacy easing/duration
 * system at transitions.
 *
 * fadeIn()/fadeOut() re-target ONE spring, so a show interrupting a hide
 * (or vice versa) continues from the current value and velocity — no
 * restart snap. fadeIn() is safe to call on every show; fadeOut()
 * resolves when the fade ends (await it before unmounting).
 */
export function createSpringFade(
  token: 'defaultEffects' | 'fastEffects',
  md: BaseTheme,
  options?: { spatial?: boolean },
) {
  const motion = createMotion({
    initial: { opacity: 0 },
  })
  /**
   * The theme's spring, resolved WHERE THE ANIMATION STARTS.
   * A component body that captured this at mount would keep the first
   * theme's spring forever (nsh re-runs JSX/effects/handlers, not bodies);
   * `fadeIn`/`fadeOut` call it at setup time instead, so a
   * `sys.motion.spring.*` override made after the overlay mounted reaches
   * the next fade. Tested through the fade's observable settle time on a
   * manual clock (an override is applied between two fades of one mounted
   * instance), not through a debug read of this function.
   */
  const spring = () => springConfigFrom(md, token)
  const animate = (toValue: number) => Animated.spring(motion.opacity, {
    toValue,
    ...spring(),
  })
  // The paired spatial axis (androidx scales the tooltip 0.8 ↔ 1 on
  // FastSpatial while the alpha runs on FastEffects). A bare value — a
  // second motion's style would bind its own (rest) opacity over the
  // fade's. Both springs resolve where the animation starts, like above.
  const spatialScale = options?.spatial
    ? createAnimatedValue(0.8)
    : null
  const animateSpatial = (toValue: number) => spatialScale
    ? Animated.spring(spatialScale, {
        toValue,
        ...springConfigFrom(md, 'fastSpatial'),
      })
    : null
  return {
    /**
     * Style fragment binding the animated opacity (and the spatial scale
     * when opted in) — spread it on the scrim View after its static
     * styles.
     */
    style: spatialScale
      ? [
          motion.style,
          {
            transform: [
              { scale: spatialScale },
            ],
          },
        ]
      : motion.style,
    /** Fade the scrim in (spring to 1). */
    fadeIn(): void {
      animate(1).start()
      animateSpatial(1)?.start()
    },
    /**
     * Fade the scrim out (spring to 0); resolves `{ finished: true }` when
     * every axis finished, `{ finished: false }` if something stopped it (a
     * re-open's fadeIn). The spatial spring settles slower than the
     * effects one, so this waits for both.
     */
    fadeOut(): Promise<{ finished: boolean }> {
      const alpha = animate(0).start()
      const spatial = animateSpatial(0)?.start()
      if (!spatial)
        return alpha
      return Promise.all([alpha, spatial]).then(
        ([a, b]) => ({ finished: a.finished && b.finished }),
      )
    },
  }
}

/**
 * Transient enter pairing — a light, short-lived element coming in
 * (snackbar, tooltip): Emphasized Decelerate over short3 (150 ms). Its
 * exits use EXIT_OVERLAY (the same accelerate curve, slightly longer —
 * leaving may take a beat more than a brief appearance).
 *
 * Source: the MD3 motion duration scale (Short 3 — small
 * transitions) with the enter-screen curve.
 */
export const ENTER_TRANSIENT = {
  duration: DURATION.short3,
  easing: EASING_EMPHASIZED_DECELERATE,
} as const

/** A duration + easing pairing, as the overlay presets spread it. */
export interface TimingPairing {
  readonly duration: number
  readonly easing: Easing
}

/**
 * [[ENTER_OVERLAY]] in the given theme (`md.sys.motion.duration.medium4` +
 * `easing.emphasized.decelerate`). Call it where the animation starts, with
 * the theme bound in the component body.
 */
export function enterOverlayFrom(md: BaseTheme): TimingPairing {
  return {
    duration: durationFrom(md, 'medium4'),
    easing: easingFrom(md, 'emphasized.decelerate'),
  }
}

/** [[EXIT_OVERLAY]] in the given theme (`duration.short4` + `easing.emphasized.accelerate`). */
export function exitOverlayFrom(md: BaseTheme): TimingPairing {
  return {
    duration: durationFrom(md, 'short4'),
    easing: easingFrom(md, 'emphasized.accelerate'),
  }
}

/**
 * The stretch factors of an overshoot past a rest edge, as androidx draws it
 * (SheetDefaults.kt `verticalScaleUp`/`verticalScaleDown`,
 * NavigationDrawer.kt `horizontalScaleUp`/`horizontalScaleDown`): the surface
 * grows by the overflow away from the edge it is anchored to, and the content
 * shrinks by the exact reciprocal, so the rows keep their size —
 * `surface × content = 1`, i.e. a linear counter-scale would leave a fraction
 * of the stretch in. `extent` is the rest length along the stretched axis
 * (must be > 0; a caller guards its own unmeasured state) and `overflow` the
 * clamped overshoot past it, 0 at rest.
 */
export function counterStretched(overflow: AnimatedNode, extent: number): {
  surface: AnimatedNode
  content: AnimatedNode
} {
  return {
    surface: overflow.div(extent).add(1),
    content: overflow.div(overflow.add(extent)).mul(-1).add(1),
  }
}

/** [[ENTER_TRANSIENT]] in the given theme (`duration.short3` + `easing.emphasized.decelerate`). */
export function enterTransientFrom(md: BaseTheme): TimingPairing {
  return {
    duration: durationFrom(md, 'short3'),
    easing: easingFrom(md, 'emphasized.decelerate'),
  }
}

/**
 * Rewrite a keyframe motion so every channel STARTS where the view really
 * is: each channel's first keyframe becomes its current value (a UI-thread
 * read, hence the promise). An overlay interrupted mid-flight then reverses
 * from the progress it holds — androidx retargeting its persistent
 * animatables — instead of jumping to the spec's first frame; a settled
 * overlay reads its rest values and plays the spec unchanged. Frame-list
 * specs (not the channel-map shape the overlays build) pass through.
 *
 * Await it where the motion plays:
 * `void (async () => { panel.play(await specFromCurrent(panel, panelEnter(...))) })()`.
 * A phase flip between the read and the play is self-correcting: the newer
 * effect run interrupts this play with its own.
 */
export async function specFromCurrent(
  motion: import('nsh').Motion,
  spec: import('nsh').MotionSpec,
): Promise<import('nsh').MotionSpec> {
  const keyframes = spec.keyframes
  if (Array.isArray(keyframes))
    return spec
  const channels = Object.keys(keyframes) as import('nsh').MotionChannel[]
  const starts = await Promise.all(
    channels.map(channel => motion[channel].getValue()),
  )
  const rewritten = { ...keyframes }
  channels.forEach((channel, c) => {
    rewritten[channel] = [
      starts[c],
      ...(keyframes[channel]?.slice(1) ?? []),
    ]
  })
  return { ...spec, keyframes: rewritten }
}

/**
 * Gesture-dismiss thresholds, shared by the drag/swipe-to-dismiss gestures
 * (bottom sheet drag-down, snackbar row swipe, modal drawer swipe-close).
 *
 * The spec defines the GESTURES but no numbers — material-catalog: the
 * modal bottom sheet and the modal drawer close on a drag, and the M3
 * Expressive snackbar swipes away — so both values are engineering
 * approximations:
 * - VELOCITY: a release fling of ~0.5 pt/ms. `PanEvent` velocities are
 *   points per SECOND, hence 500.
 * - DISTANCE: 40 % of the dragged surface's own extent (the sheet's
 *   measured height, the row's width, the drawer's width) — the commit
 *   point Apple's sheet/drawer gestures use; either criterion alone
 *   dismisses.
 */
export const SWIPE_DISMISS_VELOCITY = 500
export const SWIPE_DISMISS_DISTANCE = 0.4

/** An enter/exit pair for a whole page or pane (the TRANSITION_* presets). */
export interface PageTransition {
  /** The incoming surface's motion — `createMotion({ enter: … })` or `play`. */
  enter: import('nsh').MotionSpec
  /** The outgoing surface's motion — `play`, awaited, before unmounting. */
  exit: import('nsh').MotionSpec
  /** Which hierarchy direction the pair plays; `withDirection` writes it. */
  direction?: TransitionDirection
}

/**
 * Fade through — content replaces itself in place (top-level destination
 * switches, opening a page): the outgoing surface fades out while scaling
 * to 92 %, then the incoming one fades in scaling up from 92 %. The
 * directionless pattern — use it where the two surfaces have no spatial
 * relationship.
 *
 * Timing: enter = Emphasized Decelerate over medium2 (300 ms — the
 * pattern's total duration on the M2 duration scale), exit = Emphasized
 * Accelerate over short4 (200 ms; §338 "Element exits permanently").
 *
 * Source level: the MD3 motion reference names the pattern class in passing
 * only (§299 "transitions (entering, exiting, shared-axis)"), so the 92 %
 * scale factor and the pattern (M2 Fade Through, material.io motion
 * patterns) are documented approximations keyed to the local duration
 * scale (§317) and pairing table (§338).
 */
export const TRANSITION_FADE_THROUGH: PageTransition = {
  enter: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_DECELERATE,
    keyframes: {
      opacity: [0, 1],
      scale: [0.92, 1],
    },
  },
  exit: {
    duration: DURATION.short4,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.92],
    },
  },
}

/**
 * Shared axis on X — forward/backward navigation between peer surfaces
 * (push/pop of sibling pages): the incoming surface slides in from +30
 * while fading, the outgoing one slides out to -30. Mirrored for the
 * backward direction (swap the signs of the translate pairs).
 *
 * Timing: Emphasized Decelerate entering, Emphasized Accelerate exiting,
 * both over medium2 (300 ms — the M2 Shared Axis pattern's duration).
 *
 * Source level: §299 lists shared-axis among the transitions the
 * easing/duration system drives, but the vendored reference gives no
 * per-pattern values; the 30-point distance is the M2 Shared Axis pattern's
 * documented 30 dp (material.io motion patterns), taken as a 1 dp = 1 pt
 * engineering approximation, and the 300 ms matches the M2 pattern and the
 * §317 medium2 "standard transitions" token.
 */
export const TRANSITION_SHARED_AXIS_X: PageTransition = {
  enter: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_DECELERATE,
    keyframes: {
      opacity: [0, 1],
      translateX: [30, 0],
    },
  },
  exit: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: {
      opacity: [1, 0],
      translateX: [0, -30],
    },
  },
}

/**
 * Shared axis on Y — the vertical sibling of TRANSITION_SHARED_AXIS_X:
 * forward = the page moves up, so the incoming surface rises from +30
 * (below) while fading and the outgoing one departs to -30 (above).
 *
 * Source level: same as TRANSITION_SHARED_AXIS_X — §299 + the M2 Shared
 * Axis pattern's 30 dp, as a 1 dp = 1 pt engineering approximation.
 */
export const TRANSITION_SHARED_AXIS_Y: PageTransition = {
  enter: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_DECELERATE,
    keyframes: {
      opacity: [0, 1],
      translateY: [30, 0],
    },
  },
  exit: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: {
      opacity: [1, 0],
      translateY: [0, -30],
    },
  },
}

/**
 * Shared axis on Z — the depth sibling: the incoming surface scales up
 * from 92 % while fading toward the viewer, the outgoing one scales away
 * to 92 %. The scale factor is an engineering approximation: the M2
 * pattern scales about the same magnitude as Fade Through, and neither the
 * vendored reference (§299) nor this file's other presets give a Z value —
 * 0.92 reuses Fade Through's one documented scale (see TRANSITION_FADE_THROUGH).
 */
export const TRANSITION_SHARED_AXIS_Z: PageTransition = {
  enter: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_DECELERATE,
    keyframes: {
      opacity: [0, 1],
      scale: [0.92, 1],
    },
  },
  exit: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.92],
    },
  },
}

/**
 * Which spatial direction a page transition plays: forward = deeper into
 * the hierarchy (the incoming page enters from the right/below), backward =
 * the pop back out (the signs mirror).
 */
export type TransitionDirection = 'forward' | 'backward'

/**
 * Mirrors a transition's translate channels (and nothing else) so the same
 * preset can play the backward direction: every translateX/translateY
 * keyframe flips sign, while opacity/scale keep their values. This is the
 * shared-axis contract — backward is the forward motion reversed along the
 * same axis, not a different animation.
 *
 * Source: androidx MaterialTransitions.HorizontalSharedAxis
 * (MaterialTransitions.kt:71-86) builds forward with slideIn(+…)/slideOut(-…)
 * and backward with slideIn(-…)/slideOut(+…); the fade stays identical.
 */
function mirrorTranslate(
  keyframes: import('nsh').MotionSpec['keyframes'],
): import('nsh').MotionSpec['keyframes'] {
  const flip = (value: import('nsh').KeyframeValue): import('nsh').KeyframeValue => {
    if (typeof value === 'number')
      return -value
    if (typeof value === 'object' && typeof value.value === 'number') {
      return { ...value, value: -value.value }
    }
    return value
  }
  if (Array.isArray(keyframes)) {
    // MotionFrame channel values are plain numbers/strings (Keyframe objects
    // only exist in the per-channel form), so mirror only the numbers.
    return keyframes.map((frame) => {
      const next: import('nsh').MotionFrame = { ...frame }
      if (typeof frame.translateX === 'number')
        next.translateX = -frame.translateX
      if (typeof frame.translateY === 'number')
        next.translateY = -frame.translateY
      return next
    })
  }
  return {
    ...keyframes,
    ...(keyframes.translateX === undefined
      ? {}
      : {
          translateX: keyframes.translateX.map(flip),
        }),
    ...(keyframes.translateY === undefined
      ? {}
      : {
          translateY: keyframes.translateY.map(flip),
        }),
  }
}

/**
 * Give a page transition an explicit direction. `forward` keeps the preset
 * as written; `backward` mirrors its translate channels (see
 * mirrorTranslate). The result records `direction` so a controller/demo can
 * report which way it ran.
 *
 * Source: hub transition-patterns.md:127-155 (forward/backward = a horizontal
 * slide that indicates moving into or out of a hierarchy); androidx
 * MaterialTransitions.kt:71-89 (forward vs backward transforms).
 */
export function withDirection(
  transition: PageTransition,
  direction: TransitionDirection,
): PageTransition {
  if (direction === 'forward')
    return { ...transition, direction }
  return {
    direction,
    enter: {
      ...transition.enter,
      keyframes: mirrorTranslate(transition.enter.keyframes),
    },
    exit: {
      ...transition.exit,
      keyframes: mirrorTranslate(transition.exit.keyframes),
    },
  }
}

/**
 * The androidx shared-axis slide distance as a fraction of the content width
 * (`SlideFraction = 0.2f` in androidx-material3/MaterialTransitions.kt) — read by
 * demos that measure their pane instead of using a fixed point distance.
 */
export const SHARED_AXIS_SLIDE_FRACTION = 0.2

/** The androidx shared-axis fallback distance in pt, for a pane that is not measured. */
const SHARED_AXIS_SLIDE_DISTANCE = 30

/** The androidx enter/exit scale floor (the transition starts/ends at this scale). */
export const ENTER_EXIT_SCALE = 0.8

/** The skeleton pulse's opacity floor (the loop always ends at 1). */
const SKELETON_MIN_OPACITY = 0.45

/**
 * Shared-axis X factory with an explicit direction and a measured slide
 * distance. The catalog measures its pane width and passes
 * `width × SHARED_AXIS_SLIDE_FRACTION` so the motion is the androidx fraction
 * of the content, not a fixed point guess; the unmeasured default preserves
 * the M2 preset's 30pt.
 *
 * Timing: Emphasized Decelerate entering / Emphasized Accelerate exiting over
 * medium2 (300 ms) — the existing TRANSITION_SHARED_AXIS_X pairing.
 *
 * The androidx incoming delta (+0.05 → the enter starts at scale 1.05) is
 * implemented on the 0.4 scale channel. The other two androidx details stay
 * unimplemented for STRUCTURAL reasons, not missing channels any more: the
 * outgoing content's z-index -10 is meaningless under the sequential
 * exit→swap→enter single-pane controller (./transition) — the two contents
 * never coexist — and the incoming fade's 50 ms delay is absorbed by the same
 * sequencing (the exit finishes before the enter starts, which is what the
 * delay was for). The 90 ms fade ramp is folded into the spec's single
 * opacity keyframe pair.
 */
export function sharedAxisX(
  direction: TransitionDirection,
  distance: number = SHARED_AXIS_SLIDE_DISTANCE,
): PageTransition {
  const forward: PageTransition = {
    direction: 'forward',
    enter: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_DECELERATE,
      keyframes: {
        opacity: [0, 1],
        scale: [1.05, 1],
        translateX: [distance, 0],
      },
    },
    exit: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_ACCELERATE,
      keyframes: {
        opacity: [1, 0],
        translateX: [0, -distance],
      },
    },
  }
  return withDirection(forward, direction)
}

/**
 * Lateral factory: peers at the same hierarchy level slide together with NO
 * fade or parallax. The incoming sibling starts one measured width to the
 * right for `forward` (next) and one width to the left for `backward` (prev).
 *
 * Source: hub transition-patterns.md:158-172 — "Lateral transitions use a
 * sliding motion similar to a forward and backward pattern, but it does not
 * use a fade or parallax effect. Instead elements are grouped and slide in
 * unison, creating a strong peer relationship." The androidx duration is the
 * same medium2 as the shared axis, and the distance is the measured content
 * width (no fixed point distance exists).
 */
export function lateralX(
  direction: TransitionDirection,
  distance: number,
): PageTransition {
  const forward: PageTransition = {
    direction: 'forward',
    enter: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_DECELERATE,
      keyframes: {
        translateX: [distance, 0],
      },
    },
    exit: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_ACCELERATE,
      keyframes: {
        translateX: [0, -distance],
      },
    },
  }
  return withDirection(forward, direction)
}

/**
 * Enter within screen bounds — the element's own entrance: Emphasized
 * Decelerate over medium4 (400 ms), fading in while scaling up from 80 %.
 *
 * Sources: src/foundation/motion.ts ENTER_OVERLAY (§338 enter-screen pairing);
 * androidx MaterialTransitions.kt `InitialScale = 0.8f` (the hub gives
 * enter/exit no numeric row). The hub
 * (transition-patterns.md:190-249) describes scale as the iOS reading and
 * x/y expansion as Android's; the symmetric uniform `scale` is the library's
 * documented approximation (nsh ≥0.4 has per-axis `scaleX`/`scaleY` motion
 * channels — this spec simply has no reason to differentiate the axes).
 */
export const TRANSITION_ENTER: import('nsh').MotionSpec = {
  duration: DURATION.medium4,
  easing: EASING_EMPHASIZED_DECELERATE,
  keyframes: {
    opacity: [0, 1],
    scale: [ENTER_EXIT_SCALE, 1],
  },
}

/**
 * Enter's exit counterpart: Emphasized Accelerate over short4 (200 ms),
 * fading out while scaling down to 80 % (the same token rows as
 * TRANSITION_ENTER).
 */
export const TRANSITION_EXIT: import('nsh').MotionSpec = {
  duration: DURATION.short4,
  easing: EASING_EMPHASIZED_ACCELERATE,
  keyframes: {
    opacity: [1, 0],
    scale: [1, ENTER_EXIT_SCALE],
  },
}

/**
 * Container transform timing: Emphasized over long2 (500 ms) — the hub's own
 * duration-table caption for "a card expanding into a full screen with a
 * 500ms duration and emphasized easing" (tokens-specs.md:133-137). The
 * wrapper in ./transition measures the start/end frames. The androidx content
 * fade (90 ms after a 50 ms delay) is not part of it: the target content
 * crossfades once the container arrives, which is the documented approximation
 * (nsh's motion channels are opacity + transform only — no shared-element
 * layout morph).
 */
export const TRANSITION_CONTAINER = {
  duration: DURATION.long2,
  easing: EASING_EMPHASIZED,
} as const

/**
 * Skeleton pulse: a subtle three-stop breathing loop (1 → 0.45 → 1) over
 * extra-long4 (1000 ms). The hub (transition-patterns.md:261) asks for a
 * "subtle pulsing animation to indicate indeterminate progress" but publishes
 * no rows; the duration reuses the ambient extra-long4 token and the opacity
 * floor is SKELETON_MIN_OPACITY. The loop ENDS at 1, so reduced motion lands on
 * a visible static placeholder.
 */
export const SKELETON_PULSE: import('nsh').MotionSpec = {
  duration: DURATION.extraLong4,
  easing: EASING_EMPHASIZED,
  iterations: 'infinite',
  keyframes: {
    opacity: [1, SKELETON_MIN_OPACITY, 1],
  },
}

/**
 * A motion scheme: the six springs (spatial + effects, fast/default/slow)
 * plus the enter/exit pairings, as one coherent object — pick a scheme once
 * at the app/theme level and read the springs from it instead of reaching
 * for individual SPRING_* constants.
 */
export interface MotionScheme {
  spatial: { fast: SpringPreset, default: SpringPreset, slow: SpringPreset }
  effects: { fast: SpringPreset, default: SpringPreset, slow: SpringPreset }
  /** §338 "Element enters screen": Emphasized Decelerate over medium4. */
  enter: typeof ENTER_OVERLAY
  /** §338 "Element exits permanently": Emphasized Accelerate over short4. */
  exit: typeof EXIT_OVERLAY
}

/**
 * The pinned standard-scheme springs (StandardMotionTokens.kt), read from
 * the same data as the expressive scheme.
 */
const STANDARD_SPATIAL = {
  fast: springConfig('fastSpatial', 'standard'),
  default: springConfig('defaultSpatial', 'standard'),
  slow: springConfig('slowSpatial', 'standard'),
} as const

/**
 * A motion scheme by name (the MD3 motion reference ("Two schemes:
 * standard (utilitarian) and expressive (bouncy)"):
 *
 * - "expressive" — the scheme this module ships by default: the SPRING_*
 *   constants above unchanged (fast spatial ζ0.6, default/slow spatial
 *   ζ0.8 — the ExpressiveMotionTokens.kt table).
 * - "standard" — the pinned StandardMotionTokens.kt springs: all spatial
 *   rows at dampingFraction 0.9 (fast 1400, default 700, slow 300); the
 *   effects rows are identical in both schemes.
 *
 * Both schemes share the §338 enter/exit pairings: the easing/duration
 * system (§297-335) is scheme-independent — the spring schemes and the
 * transition pairings are two layers of the same system.
 */
export function createMotionScheme(scheme: 'standard' | 'expressive'): MotionScheme {
  const effects: MotionScheme['effects'] = {
    fast: SPRING_FAST_EFFECTS,
    default: SPRING_DEFAULT_EFFECTS,
    slow: SPRING_SLOW_EFFECTS,
  }
  const enterExit = { enter: ENTER_OVERLAY, exit: EXIT_OVERLAY } as const
  if (scheme === 'standard') {
    return {
      spatial: STANDARD_SPATIAL,
      effects,
      ...enterExit,
    }
  }
  return {
    spatial: {
      fast: SPRING_FAST_SPATIAL,
      default: SPRING_DEFAULT_SPATIAL,
      slow: SPRING_SLOW_SPATIAL,
    },
    effects,
    ...enterExit,
  }
}
