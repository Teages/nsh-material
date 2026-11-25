/**
 * Transition-pattern controllers and primitives for nsh.
 *
 * The MD3 transition patterns are *behavior*, not styling: they need a
 * measured frame (container transform), a direction (forward/backward,
 * lateral), a phase that a caller can observe (enter/exit) or placeholders
 * that outlive the loading state (skeletons). src/foundation/motion.ts owns the timing
 * data; this file owns the state machines around it.
 *
 * Sources:
 * - Patterns/behavior: .agents/skills/material-design/references/styles/motion/
 *   transitions/{transition-patterns,applying-transitions}.md
 * - Values: src/foundation/motion.ts (hub token table + androidx
 *   MaterialTransitions.kt; the reference paths are in its header).
 *
 * Approximations are stated where they exist:
 * - Container transform measures source/target frames and maps them with
 *   translate + scaleX/scaleY. nsh motions cannot animate layout, so the
 *   persistent element is a container (not a hero image/slot composition) and
 *   its content crossfades instead of morphing (see `TRANSITION_CONTAINER`).
 * - Enter/exit uses fade + scale; the hub's per-axis Android expansion is
 *   rendered as the symmetric uniform scale (nsh ≥0.4 has per-axis scale
 *   channels — the patterns here just have no reason to split the axes).
 */

import type { Accessor, Bounds, JSX, Motion, MotionSpec, ViewStyle } from 'nsh'
import type { PageTransition, TransitionDirection } from './motion'

import {
  cleanup,
  createMotion,
  effect,
  reduceMotion,
  signal,
  View,
} from 'nsh'
import {
  DURATION,
  EASING_EMPHASIZED_ACCELERATE,
  EASING_EMPHASIZED_DECELERATE,
  ENTER_EXIT_SCALE,
  SKELETON_PULSE,
  specFromCurrent,
  TRANSITION_CONTAINER,
  TRANSITION_ENTER,
  TRANSITION_EXIT,
  withDirection,
} from './motion'
import { useMaterialTheme } from './token/material-theme'

/** The observable phase of a page/presence transition. */
export type TransitionPhase = 'idle' | 'exiting' | 'entering'

/**
 * A page-transition controller: one motion bound to the pane, plus the
 * exit → swap → enter sequence the MD3 patterns prescribe. It is deliberately
 * generation-guarded (latest request wins, like the catalog's fade-through
 * demo): a stale transition that finishes its exit cannot swap content.
 *
 * Sources: hub transition-patterns.md:53-55 (the six patterns); the exit →
 * swap → enter sequence is the shared structure of forward/backward, lateral
 * and fade-through (applying-transitions.md:127 "Fully fade out content before
 * fading new content in").
 */
export interface PageTransitionController {
  /** Current phase, observable for a status line or a test. */
  readonly phase: Accessor<TransitionPhase>
  /** Direction the current/last transition ran. */
  readonly direction: Accessor<TransitionDirection>
  /** Bind this to the pane: `style={controller.style}`. */
  readonly style: Motion['style']
  /**
   * Run `preset` in `direction`, calling `swap` between exit and enter.
   * Resolves true when this generation completed.
   */
  go: (
    preset: PageTransition,
    direction: TransitionDirection,
    swap: () => void,
  ) => Promise<boolean>
  /** Stop the in-flight motion (unmount/cleanup). */
  stop: () => void
}

/**
 * Create a page-transition controller. Call it in the component that owns
 * the pane (its cleanup stops the motion on unmount).
 */
export function createPageTransition(): PageTransitionController {
  const pane = createMotion()
  const phase = signal<TransitionPhase>('idle')
  const direction = signal<TransitionDirection>('forward')
  let generation = 0
  let disposed = false
  cleanup(() => {
    disposed = true
    pane.stop()
  })

  const go = async (
    preset: PageTransition,
    dir: TransitionDirection,
    swap: () => void,
  ): Promise<boolean> => {
    const mine = ++generation
    direction.set(dir)
    const run = withDirection(preset, dir)
    phase.set('exiting')
    // play() resolves `{ finished: false }` when stopped or replaced
    // (animation.md §Animated values; Rust AnimationEnd: "false when it was
    // stopped or replaced"). A cancelled exit must NOT swap or enter, even
    // if stop() raced the generation bump.
    const { finished: exited } = await pane.play({ ...run.exit })
    if (!exited || disposed || mine !== generation) {
      if (mine === generation)
        phase.set('idle')
      return false
    }
    swap()
    phase.set('entering')
    const { finished: entered } = await pane.play({ ...run.enter })
    if (!entered || disposed || mine !== generation) {
      if (mine === generation)
        phase.set('idle')
      return false
    }
    phase.set('idle')
    return true
  }

  return {
    phase,
    direction,
    style: pane.style,
    go,
    stop: () => {
      // Invalidate the running continuation BEFORE cancelling the motion:
      // play() then resolves false, and even if a stale generation somehow
      // wins the microtask race it cannot swap/enter. Resetting the phase
      // makes the public state safe (no "exiting"/"entering" left stuck).
      generation += 1
      pane.stop()
      phase.set('idle')
    },
  }
}

/** The observable lifecycle of an enter/exit element. */
export type PresencePhase = 'hidden' | 'entering' | 'shown' | 'exiting'

/**
 * An enter/exit controller for an element that appears and leaves on its own
 * (hub transition-patterns.md:190-249). The element stays mounted while it
 * exits; `present()` turns false only after the exit finishes, so a demo can
 * unmount (or hide) it at the right frame without a jump cut.
 *
 * Enter: TRANSITION_ENTER (Emphasized Decelerate, medium4, scale 0.8 → 1).
 * Exit: TRANSITION_EXIT (Emphasized Accelerate, short4, scale 1 → 0.8).
 */
export interface Presence {
  readonly phase: Accessor<PresencePhase>
  /** Whether the element should render at all (true during the exit). */
  readonly present: Accessor<boolean>
  /** Bind this to the element: `style={presence.style}`. */
  readonly style: Motion['style']
  /** Play the entrance. A no-op when already present/entering. */
  enter: () => Promise<boolean>
  /** Play the exit; `present()` turns false when it completes. */
  exit: () => Promise<boolean>
  /** Enter when hidden, exit when present. */
  toggle: () => Promise<boolean>
  stop: () => void
}

/** Create an enter/exit controller. Starts hidden (opacity 0, scale 0.8). */
export function createPresence(): Presence {
  const element = createMotion({
    initial: { opacity: 0, scale: ENTER_EXIT_SCALE },
  })
  const phase = signal<PresencePhase>('hidden')
  const present = signal(false)
  let generation = 0
  let disposed = false
  cleanup(() => {
    disposed = true
    element.stop()
  })

  const enter = async (): Promise<boolean> => {
    if (present() && phase() !== 'exiting')
      return false
    const mine = ++generation
    present.set(true)
    // A re-enter during an exit resumes from the current frame (no reset snap).
    phase.set('entering')
    // A timing motion starts at its FIRST keyframe — "a jump, as in CSS"
    // (crates/nsh-core/src/animation/motion.rs, website/docs/animation.md) — so
    // both plays here re-target that keyframe to the frame the element holds:
    // an interrupted presence continues, it does not snap to the spec's opening one.
    const spec = await specFromCurrent(element, TRANSITION_ENTER)
    // The read is a turn of its own: a request that superseded this one must not play.
    if (disposed || mine !== generation)
      return false
    const { finished } = await element.play(spec)
    if (disposed || mine !== generation)
      return false
    if (finished)
      phase.set('shown')
    return finished
  }

  const exit = async (): Promise<boolean> => {
    if (!present() || phase() === 'exiting')
      return false
    const mine = ++generation
    phase.set('exiting')
    const spec = await specFromCurrent(element, TRANSITION_EXIT)
    // The read is a turn of its own: a request that superseded this one must not play.
    if (disposed || mine !== generation)
      return false
    const { finished } = await element.play(spec)
    if (disposed || mine !== generation)
      return false
    if (finished) {
      phase.set('hidden')
      present.set(false)
    }
    return finished
  }

  return {
    phase,
    present,
    style: element.style,
    enter,
    exit,
    toggle: () => (present() && phase() !== 'exiting'
      ? exit()
      : enter()),
    stop: () => element.stop(),
  }
}

/** A frame in parent-relative points, or null before the first layout. */
export type TransitionBounds = Bounds | null

/**
 * The affine mapping that draws a target rect on a source rect: translate the
 * target center onto the source center, then scale by source/target per axis
 * (about the target's center; nsh's transform order is translate → rotate →
 * scale — animation.md §Motion).
 */
export function containerTransformValues(
  source: Bounds,
  target: Bounds,
): { translateX: number, translateY: number, scaleX: number, scaleY: number } {
  const targetWidth = target.size.width
  const targetHeight = target.size.height
  const sourceCenterX = source.origin.x + source.size.width / 2
  const sourceCenterY = source.origin.y + source.size.height / 2
  const targetCenterX = target.origin.x + targetWidth / 2
  const targetCenterY = target.origin.y + targetHeight / 2
  return {
    translateX: sourceCenterX - targetCenterX,
    translateY: sourceCenterY - targetCenterY,
    scaleX: targetWidth > 0
      ? source.size.width / targetWidth
      : 1,
    scaleY: targetHeight > 0
      ? source.size.height / targetHeight
      : 1,
  }
}

/** A container-transform keyframe spec from one measured frame to another. */
function containerMorph(from: {
  translateX: number
  translateY: number
  scaleX: number
  scaleY: number
}): MotionSpec {
  return {
    duration: TRANSITION_CONTAINER.duration,
    easing: TRANSITION_CONTAINER.easing,
    keyframes: {
      translateX: [from.translateX, 0],
      translateY: [from.translateY, 0],
      scaleX: [from.scaleX, 1],
      scaleY: [from.scaleY, 1],
    },
  }
}

export interface ContainerTransformProps {
  /**
   * Reactive open state: when true the destination surface expands out of
   * the source card; false collapses it back.
   */
  expanded: Accessor<boolean>
  /** The collapsed content (a card/list row). */
  source: () => JSX.Element
  /**
   * The expanded content (a detail surface). Rendered once, always mounted
   * (opacity 0 while collapsed) so its frame can be measured before opening.
   */
  destination: () => JSX.Element
  /** Called whenever both frames are known (real layout evidence). */
  onFrames?: (source: Bounds, target: Bounds) => void
  /**
   * Called on every phase change: expanding → expanded → collapsing →
   * collapsed.
   */
  onPhase?: (phase: ContainerTransformPhase) => void
  testID?: string
  /**
   * The stage's own style (give it the target height so the absolute
   * destination does not extend past the stage while collapsed).
   */
  style?: ViewStyle
  class?: string
}

export type ContainerTransformPhase
  = | 'collapsed'
    | 'expanding'
    | 'expanded'
    | 'collapsing'

/**
 * Container transform (hub transition-patterns.md:67-105): a card becomes a
 * detail surface and back. Both frames are measured with onLayout; the
 * destination surface is absolutely positioned at its measured target rect
 * and its transform maps it onto the source rect, then springs/tweens to rest.
 * Content fades in only after the container arrives (applying-transitions.md:127
 * "Fully fade out content before fading new content in").
 *
 * APPROXIMATE (see `TRANSITION_CONTAINER` in src/foundation/motion.ts): nsh
 * cannot animate layout or morph arbitrary hero slots, so the shared element
 * is the measured CONTAINER; its content is a delayed crossfade, not a
 * shared-element morph.
 */
export function ContainerTransform(props: ContainerTransformProps) {
  const morph = createMotion({
    initial: { opacity: 0 },
  })
  const content = createMotion({
    initial: { opacity: 0 },
  })
  const sourceFrame = signal<TransitionBounds>(null)
  const targetFrame = signal<TransitionBounds>(null)
  const phase = signal<ContainerTransformPhase>('collapsed')
  let generation = 0
  let lastExpanded: boolean | undefined
  let disposed = false

  cleanup(() => {
    disposed = true
    morph.stop()
    content.stop()
  })

  const setPhase = (next: ContainerTransformPhase) => {
    phase.set(next)
    props.onPhase?.(next)
  }

  const apply = (from: {
    translateX: number
    translateY: number
    scaleX: number
    scaleY: number
  }) => {
    morph.translateX.set(from.translateX)
    morph.translateY.set(from.translateY)
    morph.scaleX.set(from.scaleX)
    morph.scaleY.set(from.scaleY)
  }

  const publishFrames = (source: Bounds, target: Bounds) => {
    props.onFrames?.(source, target)
  }

  const animate = async (
    open: boolean,
    source: Bounds,
    target: Bounds,
  ): Promise<void> => {
    const mine = ++generation
    // The rest pose is the target frame; the source mapping is the start/end
    // of the morph (both transforms are relative to the target rect).
    const mapped = containerTransformValues(source, target)
    if (!open) {
      setPhase('collapsing')
      await content.play({
        duration: DURATION.short4,
        easing: EASING_EMPHASIZED_ACCELERATE,
        keyframes: {
          opacity: [1, 0],
        },
      })
      if (disposed || mine !== generation)
        return
      await morph.play({
        duration: TRANSITION_CONTAINER.duration,
        easing: TRANSITION_CONTAINER.easing,
        keyframes: {
          translateX: [0, mapped.translateX],
          translateY: [0, mapped.translateY],
          scaleX: [1, mapped.scaleX],
          scaleY: [1, mapped.scaleY],
        },
      })
      if (disposed || mine !== generation)
        return
      morph.opacity.set(0)
      setPhase('collapsed')
      return
    }

    // Open: park the container exactly on the source frame, make it visible,
    // then expand to its own frame; content fades in once it has arrived.
    apply(mapped)
    morph.opacity.set(1)
    content.opacity.set(0)
    setPhase('expanding')
    await morph.play(containerMorph(mapped))
    if (disposed || mine !== generation)
      return
    setPhase('expanded')
    await content.play({
      duration: DURATION.short4,
      easing: EASING_EMPHASIZED_DECELERATE,
      keyframes: {
        opacity: [0, 1],
      },
    })
  }

  effect(() => {
    const open = props.expanded()
    const source = sourceFrame()
    const target = targetFrame()
    if (source === null || target === null)
      return
    publishFrames(source, target)
    if (lastExpanded === undefined && !open) {
      // Mounted collapsed: never play a close; just park the invisible
      // target on the source frame.
      lastExpanded = false
      apply(containerTransformValues(source, target))
      morph.opacity.set(0)
      return
    }
    if (open === lastExpanded) {
      // First layout while collapsed: park the invisible target on the
      // source frame so the first open starts from the card, not from a
      // full-size flash.
      if (!open) {
        apply(containerTransformValues(source, target))
        morph.opacity.set(0)
      }
      return
    }
    lastExpanded = open
    void animate(open, source, target)
  })

  return (
    <View
      class={props.class}
      style={[
        { position: 'relative' },
        props.style,
      ]}
    >
      <View testID={props.testID
        ? `${props.testID}-source`
        : undefined}
      >
        <View
          onLayout={({ bounds }) => sourceFrame.set(bounds)}
          testID={props.testID
            ? `${props.testID}-source-frame`
            : undefined}
        >
          {props.source()}
        </View>
      </View>
      <View
        testID={props.testID
          ? `${props.testID}-target`
          : undefined}
        onLayout={({ bounds }) => targetFrame.set(bounds)}
        style={[
          {
            pointerEvents: props.expanded()
              ? 'auto'
              : 'none',
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            overflow: 'hidden',
          },
          morph.style,
        ]}
      >
        <View style={content.style}>{props.destination()}</View>
      </View>
    </View>
  )
}

export interface SkeletonProps {
  /** Width in points or a CSS-like dimension (`"70%"`). */
  width?: ViewStyle['width']
  /** Height in points. */
  height?: number
  /** Corner radius in points (defaults to the skeleton pill, radius 8). */
  radius?: number
  /**
   * Pulse delay in ms. The hub's pulse starts top-left and sweeps
   * down-right, so a stack of rows passes index × 60.
   */
  delay?: number
  testID?: string
  class?: string
  style?: ViewStyle
}

/**
 * One skeleton placeholder shape (hub transition-patterns.md:249-269). It is a
 * rounded surface-container-highest block pulsing its OPACITY via the existing
 * motion primitive (no gradient primitive exists; the hub asks for a subtle
 * pulse, not a gradient sweep). The pulse follows `reduceMotion()`: with
 * reduced motion it stays static and fully visible instead of breathing.
 */
export function Skeleton(props: SkeletonProps) {
  const md = useMaterialTheme()
  const pulse = createMotion()
  cleanup(() => pulse.stop())
  effect(() => {
    if (reduceMotion()) {
      pulse.stop()
      pulse.opacity.set(1)
      return
    }
    // Restart whenever the reduced-motion preference flips back.
    void pulse.play({ ...SKELETON_PULSE, delay: props.delay ?? 0 })
  })
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: props.width ?? '100%',
          height: props.height ?? 16,
          borderRadius: props.radius ?? 8,
          backgroundColor: md.sys.color.surfaceContainerHighest(),
        },
        pulse.style,
        props.style,
      ]}
    />
  )
}

/**
 * The standard loaded-content fade used after a skeleton: short4 (200 ms) of
 * Emphasized Decelerate. Exported so a demo can play the same row the library
 * documents (hub transition-patterns.md:263 "Once content is loaded, it quickly
 * fades in").
 */
export const SKELETON_CONTENT_ENTER: MotionSpec = {
  duration: DURATION.short4,
  easing: EASING_EMPHASIZED_DECELERATE,
  keyframes: {
    opacity: [0, 1],
  },
}
