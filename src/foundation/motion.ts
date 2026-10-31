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

import { Animated, createMotion } from "nsh";

import { springConfig } from "./theme";
import motionTokens from "./tokens/motion.json";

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
export function createSpringFade(token: "defaultEffects" | "fastEffects") {
  const motion = createMotion({ initial: { opacity: 0 } });
  const spec = springConfig(token);
  return {
    /** Style fragment binding the animated opacity — spread it on the
     * scrim View after its static styles. */
    style: motion.style,
    /** Fade the scrim in (spring to 1). */
    fadeIn(): void {
      Animated.spring(motion.opacity, { toValue: 1, ...spec }).start();
    },
    /** Fade the scrim out (spring to 0); resolves `true` when the fade
     * finished, `false` if something stopped it (a re-open's fadeIn). */
    fadeOut(): Promise<boolean> {
      return Animated.spring(motion.opacity, { toValue: 0, ...spec }).start();
    },
  };
}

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
export const SWIPE_DISMISS_VELOCITY = 500;
export const SWIPE_DISMISS_DISTANCE = 0.4;

/** An enter/exit pair for a whole page or pane (the TRANSITION_* presets). */
export interface PageTransition {
  /** The incoming surface's motion — `createMotion({ enter: … })` or `play`. */
  enter: import("nsh").MotionSpec;
  /** The outgoing surface's motion — `play`, awaited, before unmounting. */
  exit: import("nsh").MotionSpec;
  /** Which hierarchy direction the pair plays; `withDirection` writes it. */
  direction?: TransitionDirection;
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
 * Source level: typography-and-shape.md names the pattern class in passing
 * only (§299 "transitions (entering, exiting, shared-axis)"), so the 92 %
 * scale factor and the pattern (M2 Fade Through, material.io motion
 * patterns) are documented approximations keyed to the local duration
 * scale (§317) and pairing table (§338).
 */
export const TRANSITION_FADE_THROUGH: PageTransition = {
  enter: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_DECELERATE,
    keyframes: { opacity: [0, 1], scale: [0.92, 1] },
  },
  exit: {
    duration: DURATION.short4,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: { opacity: [1, 0], scale: [1, 0.92] },
  },
};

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
    keyframes: { opacity: [0, 1], translateX: [30, 0] },
  },
  exit: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: { opacity: [1, 0], translateX: [0, -30] },
  },
};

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
    keyframes: { opacity: [0, 1], translateY: [30, 0] },
  },
  exit: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: { opacity: [1, 0], translateY: [0, -30] },
  },
};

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
    keyframes: { opacity: [0, 1], scale: [0.92, 1] },
  },
  exit: {
    duration: DURATION.medium2,
    easing: EASING_EMPHASIZED_ACCELERATE,
    keyframes: { opacity: [1, 0], scale: [1, 0.92] },
  },
};

/** Which spatial direction a page transition plays: forward = deeper into
 * the hierarchy (the incoming page enters from the right/below), backward =
 * the pop back out (the signs mirror). */
export type TransitionDirection = "forward" | "backward";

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
  keyframes: import("nsh").MotionSpec["keyframes"],
): import("nsh").MotionSpec["keyframes"] {
  const flip = (value: import("nsh").KeyframeValue): import("nsh").KeyframeValue => {
    if (typeof value === "number") return -value;
    if (typeof value === "object" && typeof value.value === "number") {
      return { ...value, value: -value.value };
    }
    return value;
  };
  if (Array.isArray(keyframes)) {
    // MotionFrame channel values are plain numbers/strings (Keyframe objects
    // only exist in the per-channel form), so mirror only the numbers.
    return keyframes.map((frame) => {
      const next: import("nsh").MotionFrame = { ...frame };
      if (typeof frame.translateX === "number") next.translateX = -frame.translateX;
      if (typeof frame.translateY === "number") next.translateY = -frame.translateY;
      return next;
    });
  }
  return {
    ...keyframes,
    ...(keyframes.translateX === undefined
      ? {}
      : { translateX: keyframes.translateX.map(flip) }),
    ...(keyframes.translateY === undefined
      ? {}
      : { translateY: keyframes.translateY.map(flip) }),
  };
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
  if (direction === "forward") return { ...transition, direction };
  return {
    direction,
    enter: { ...transition.enter, keyframes: mirrorTranslate(transition.enter.keyframes) },
    exit: { ...transition.exit, keyframes: mirrorTranslate(transition.exit.keyframes) },
  };
}

/** The androidx shared-axis slide distance as a fraction of the content
 * width (MaterialTransitions.kt:159 `SlideFraction = 0.2f`) — read by demos
 * that measure their pane instead of using a fixed point distance. */
export const SHARED_AXIS_SLIDE_FRACTION = motionTokens.sharedAxis.slideFraction;

/**
 * Shared-axis X factory with an explicit direction and a measured slide
 * distance. The catalog measures its pane width and passes
 * `width × motionTokens.sharedAxis.slideFraction` so the motion is the
 * androidx fraction of the content (MaterialTransitions.kt:159, 71-86),
 * not a fixed point guess. The default 30 preserves the M2 preset's value.
 *
 * Timing: Emphasized Decelerate entering / Emphasized Accelerate exiting over
 * medium2 (300 ms) — the existing TRANSITION_SHARED_AXIS_X pairing.
 */
export function sharedAxisX(
  direction: TransitionDirection,
  distance: number = motionTokens.sharedAxis.slideDistance,
): PageTransition {
  const forward: PageTransition = {
    direction: "forward",
    enter: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_DECELERATE,
      keyframes: { opacity: [0, 1], translateX: [distance, 0] },
    },
    exit: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_ACCELERATE,
      keyframes: { opacity: [1, 0], translateX: [0, -distance] },
    },
  };
  return withDirection(forward, direction);
}

/**
 * Lateral factory: peers at the same hierarchy level slide together with NO
 * fade or parallax. The incoming sibling starts one measured width to the
 * right for `forward` (next) and one width to the left for `backward` (prev).
 *
 * Source: hub transition-patterns.md:158-172 — "Lateral transitions use a
 * sliding motion similar to a forward and backward pattern, but it does not
 * use a fade or parallax effect. Instead elements are grouped and slide in
 * unison, creating a strong peer relationship." Token data:
 * src/foundation/src/foundation/tokens/motion.json §lateral.
 */
export function lateralX(
  direction: TransitionDirection,
  distance: number,
): PageTransition {
  const forward: PageTransition = {
    direction: "forward",
    enter: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_DECELERATE,
      keyframes: { translateX: [distance, 0] },
    },
    exit: {
      duration: DURATION.medium2,
      easing: EASING_EMPHASIZED_ACCELERATE,
      keyframes: { translateX: [0, -distance] },
    },
  };
  return withDirection(forward, direction);
}

/**
 * Enter within screen bounds — the element's own entrance: Emphasized
 * Decelerate over medium4 (400 ms), fading in while scaling up from 80 %.
 *
 * Sources: src/foundation/motion.ts ENTER_OVERLAY (§338 enter-screen pairing);
 * MaterialTransitions.kt:246 `InitialScale = 0.8f` (the androidx transition
 * scale; the hub gives enter/exit no numeric row). The hub
 * (transition-patterns.md:190-249) describes scale as the iOS reading and
 * x/y expansion as Android's; nsh has no per-axis expand channel, so the
 * scale+fade form is the library's documented approximation.
 */
export const TRANSITION_ENTER: import("nsh").MotionSpec = {
  duration: DURATION.medium4,
  easing: EASING_EMPHASIZED_DECELERATE,
  keyframes: { opacity: [0, 1], scale: [motionTokens.enterExit.scale, 1] },
};

/** Enter's exit counterpart: Emphasized Accelerate over short4 (200 ms),
 * fading out while scaling down to 80 % (the same token rows as
 * TRANSITION_ENTER). */
export const TRANSITION_EXIT: import("nsh").MotionSpec = {
  duration: DURATION.short4,
  easing: EASING_EMPHASIZED_ACCELERATE,
  keyframes: { opacity: [1, 0], scale: [1, motionTokens.enterExit.scale] },
};

/**
 * Container transform timing: Emphasized over long2 (500 ms) — the hub's own
 * duration-table caption for "a card expanding into a full screen with a
 * 500ms duration and emphasized easing" (tokens-specs.md:133-137). The
 * wrapper in ./transition measures the start/end frames; see
 * src/foundation/src/foundation/tokens/motion.json §containerTransform for the exact approximation.
 */
export const TRANSITION_CONTAINER = {
  duration: DURATION.long2,
  easing: EASING_EMPHASIZED,
} as const;

/**
 * Skeleton pulse: a subtle three-stop breathing loop (1 → 0.45 → 1) over
 * extra-long4 (1000 ms). The hub (transition-patterns.md:261) asks for a
 * "subtle pulsing animation to indicate indeterminate progress" but publishes
 * no rows; the duration reuses the ambient extra-long4 token and the opacity
 * floor is recorded in src/foundation/src/foundation/tokens/motion.json §skeleton. The loop ENDS at 1,
 * so reduced motion lands on a visible static placeholder.
 */
export const SKELETON_PULSE: import("nsh").MotionSpec = {
  duration: DURATION.extraLong4,
  easing: EASING_EMPHASIZED,
  iterations: "infinite",
  keyframes: { opacity: [1, motionTokens.skeleton.minOpacity, 1] },
};

/** A motion scheme: the six springs (spatial + effects, fast/default/slow)
 * plus the enter/exit pairings, as one coherent object — pick a scheme once
 * at the app/theme level and read the springs from it instead of reaching
 * for individual SPRING_* constants. */
export interface MotionScheme {
  spatial: { fast: SpringPreset; default: SpringPreset; slow: SpringPreset };
  effects: { fast: SpringPreset; default: SpringPreset; slow: SpringPreset };
  /** §338 "Element enters screen": Emphasized Decelerate over medium4. */
  enter: typeof ENTER_OVERLAY;
  /** §338 "Element exits permanently": Emphasized Accelerate over short4. */
  exit: typeof EXIT_OVERLAY;
}

/** Standard-scheme fast spatial — the expressive fast spring hardened to
 * critical damping (dampingFraction 1.0). It is the only overshooting
 * spring in the set (the default/slow spatial and all effects springs ship
 * critically damped), so it is the only spring the standard scheme needs
 * to change. STANDARD SCHEME ENGINEERING APPROXIMATION: typography §289-291
 * describes the two schemes only qualitatively ("standard (utilitarian)",
 * "expressive (bouncy)") and gives no per-scheme constants — the value
 * mirrors the Compose standard MotionScheme's no-bounce fast spring.
 */
const SPRING_STANDARD_FAST_SPATIAL: SpringPreset = {
  stiffness: 1400,
  damping: 1.0 * 2 * Math.sqrt(1400), // ≈ 74.83
  mass: 1,
};

/**
 * A motion scheme by name (typography-and-shape.md §289-291, "Two schemes:
 * standard (utilitarian) and expressive (bouncy)"):
 *
 * - "expressive" — the scheme this module ships by default: the SPRING_*
 *   constants above unchanged (fast spatial overshoots at
 *   dampingFraction 0.9).
 * - "standard" — fully critically damped (dampingFraction ≈ 1.0), i.e. the
 *   harder, utilitarian feel: the fast spatial spring hardened to 1.0
 *   (STANDARD SCHEME ENGINEERING APPROXIMATION — see
 *   SPRING_STANDARD_FAST_SPATIAL), the rest already critically damped, and
 *   the effects springs reused as-is (they were derived from the standard
 *   scheme to begin with — see their doc comments).
 *
 * Both schemes share the §338 enter/exit pairings: the easing/duration
 * system (§297-335) is scheme-independent — the spring schemes and the
 * transition pairings are two layers of the same system.
 */
export function createMotionScheme(scheme: "standard" | "expressive"): MotionScheme {
  const effects: MotionScheme["effects"] = {
    fast: SPRING_FAST_EFFECTS,
    default: SPRING_DEFAULT_EFFECTS,
    slow: SPRING_SLOW_EFFECTS,
  };
  const enterExit = { enter: ENTER_OVERLAY, exit: EXIT_OVERLAY } as const;
  if (scheme === "standard") {
    return {
      spatial: {
        fast: SPRING_STANDARD_FAST_SPATIAL,
        default: SPRING_DEFAULT_SPATIAL, // already critically damped
        slow: SPRING_SLOW_SPATIAL, // already critically damped
      },
      effects,
      ...enterExit,
    };
  }
  return {
    spatial: {
      fast: SPRING_FAST_SPATIAL,
      default: SPRING_DEFAULT_SPATIAL,
      slow: SPRING_SLOW_SPATIAL,
    },
    effects,
    ...enterExit,
  };
}
