/**
 * MD3 Expressive motion presets for nsh.
 *
 * Everything animated in the library takes its timing from here — never
 * redefine spring constants in a component.
 *
 * Sources:
 * - Springs: MD3 Expressive (May 2025) spring-based motion. The vendored
 *   reference (.agents/skills/material-3/references/typography-and-shape.md
 *   §Motion) documents the two schemes (standard = utilitarian, expressive =
 *   bouncy) but no exact constants, so the values below are documented
 *   approximations of the Jetpack Compose expressive MotionScheme springs
 *   (dampingFraction × stiffness): damping is derived as
 *   `dampingFraction * 2 * sqrt(stiffness * mass)` with mass 1.
 * - Easings + durations: the same reference's §Easing and Duration tables
 *   (exact MD3 token values).
 *
 * Usage (nsh `AnimatedValue.spring(to, options)`):
 *   x.spring(props.checked() ? 1 : 0, { ...SPRING_FAST_SPATIAL });
 * or composite:
 *   Animated.spring(x, { toValue: 1, ...SPRING_DEFAULT_SPATIAL });
 */

/** A spring without its target: spread it over a `toValue`. */
export type SpringPreset = Omit<
  import("nsh").SpringConfig,
  "toValue"
>;

/**
 * Fast spatial spring — small movements of elements on screen (pressed
 * states, thumb slides, chips snapping). Expressive scheme: dampingFraction
 * 0.9 (a slight overshoot) × stiffness 1400.
 */
export const SPRING_FAST_SPATIAL: SpringPreset = {
  stiffness: 1400,
  damping: 0.9 * 2 * Math.sqrt(1400), // ≈ 67.35
  mass: 1,
};

/**
 * Default spatial spring — medium-sized transformations of elements on
 * screen (sheets, cards, container morphs). Expressive scheme:
 * dampingFraction 1.0 (critically damped) × stiffness 800.
 */
export const SPRING_DEFAULT_SPATIAL: SpringPreset = {
  stiffness: 800,
  damping: 1.0 * 2 * Math.sqrt(800), // ≈ 56.57
  mass: 1,
};

/**
 * Slow spatial spring — large transformations of elements on screen
 * (full-screen transitions, big shape morphs). Expressive scheme:
 * dampingFraction 1.0 × stiffness 380.
 */
export const SPRING_SLOW_SPATIAL: SpringPreset = {
  stiffness: 380,
  damping: 1.0 * 2 * Math.sqrt(380), // ≈ 38.99
  mass: 1,
};

/**
 * Fast effects spring — opacity/icon/indicator effects that move briefly
 * (selection pops, badge appear). Standard scheme: dampingFraction 1.0 ×
 * stiffness 1400.
 */
export const SPRING_FAST_EFFECTS: SpringPreset = {
  stiffness: 1400,
  damping: 1.0 * 2 * Math.sqrt(1400), // ≈ 74.83
  mass: 1,
};

/**
 * Default effects spring — medium-sized opacity/icon/indicator effects
 * (checkbox check, ripple fade). Standard scheme: dampingFraction 1.0 ×
 * stiffness 800.
 */
export const SPRING_DEFAULT_EFFECTS: SpringPreset = {
  stiffness: 800,
  damping: 1.0 * 2 * Math.sqrt(800), // ≈ 56.57
  mass: 1,
};

/**
 * Slow effects spring — larger opacity/icon/indicator effects. Standard
 * scheme: dampingFraction 1.0 × stiffness 500.
 */
export const SPRING_SLOW_EFFECTS: SpringPreset = {
  stiffness: 500,
  damping: 1.0 * 2 * Math.sqrt(500), // ≈ 44.72
  mass: 1,
};

/** The easing type nsh accepts for timings and transitions. */
type Easing = import("nsh").Easing;

/** Easing emphasized — most transitions; begin and end on screen. `cubic-bezier(0.2, 0, 0, 1)`. */
export const EASING_EMPHASIZED: Easing = [0.2, 0, 0, 1];

/** Easing emphasized decelerate — elements entering the screen. `cubic-bezier(0.05, 0.7, 0.1, 1)`. */
export const EASING_EMPHASIZED_DECELERATE: Easing = [0.05, 0.7, 0.1, 1];

/** Easing emphasized accelerate — elements exiting the screen. `cubic-bezier(0.3, 0, 0.8, 0.15)`. */
export const EASING_EMPHASIZED_ACCELERATE: Easing = [0.3, 0, 0.8, 0.15];

/** Easing standard — utility transitions. `cubic-bezier(0.2, 0, 0, 1)`. */
export const EASING_STANDARD: Easing = [0.2, 0, 0, 1];

/** Easing standard decelerate — utility transitions entering. `cubic-bezier(0, 0, 0, 1)`. */
export const EASING_STANDARD_DECELERATE: Easing = [0, 0, 0, 1];

/** Easing standard accelerate — utility transitions exiting. `cubic-bezier(0.3, 0, 1, 1)`. */
export const EASING_STANDARD_ACCELERATE: Easing = [0.3, 0, 1, 1];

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
} as const;

/**
 * Overlay enter pairing — an element entering the screen: Emphasized
 * Decelerate over medium4 (400 ms). Overlay components (dialog, bottom
 * sheet, menu, drawer scrims and panels) use it for their entrances.
 *
 * Spread it over a call: `m.play("fadeIn", { duration:
 * ENTER_OVERLAY.duration, easing: ENTER_OVERLAY.easing })` or
 * `createMotion({ enter: "fadeIn", …ENTER_OVERLAY })`.
 *
 * Source: typography-and-shape.md §338 "Suggested Pairings" (Element
 * enters screen → Emphasized Decelerate, 400 ms).
 */
export const ENTER_OVERLAY = {
  duration: DURATION.medium4,
  easing: EASING_EMPHASIZED_DECELERATE,
} as const;

/**
 * Overlay exit pairing — an element leaving the screen: Emphasized
 * Accelerate over short4 (200 ms). Every overlay's exit (and the transient
 * elements' exits — a snackbar dropping away, a tooltip fading) uses it;
 * the unmount waits for the exit to finish.
 *
 * Source: typography-and-shape.md §338 "Suggested Pairings" (Element exits
 * permanently → Emphasized Accelerate, 200 ms).
 */
export const EXIT_OVERLAY = {
  duration: DURATION.short4,
  easing: EASING_EMPHASIZED_ACCELERATE,
} as const;

/**
 * Transient enter pairing — a light, short-lived element coming in
 * (snackbar, tooltip): Emphasized Decelerate over short3 (150 ms). Its
 * exits use EXIT_OVERLAY (the same accelerate curve, slightly longer —
 * leaving may take a beat more than a brief appearance).
 *
 * Source: typography-and-shape.md §338 duration scale (Short 3 — small
 * transitions) with the enter-screen curve.
 */
export const ENTER_TRANSIENT = {
  duration: DURATION.short3,
  easing: EASING_EMPHASIZED_DECELERATE,
} as const;
