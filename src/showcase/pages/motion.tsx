/**
 * MotionPage — the MD3 Expressive motion system as a set of playgrounds:
 *
 * (a) Springs — three tracks (fast / default / slow spatial presets from
 *     `src/md3/motion.ts`). Pressing a track springs its 48pt box between
 *     both ends over 160pt, so the stiffness/damping differences are felt
 *     side by side (fast = slight overshoot, default/slow = critically
 *     damped).
 * (b) Overshoot — a 96pt box that pops: scale springs 1 → 1.2 → 1 with the
 *     default effects spring, with a press counter as signal state.
 * (c) Easings & durations — the emphasized curves paired with their MD3
 *     duration tokens (enter = decelerate 400ms, exit = accelerate 200ms,
 *     on-screen = emphasized 500ms), animated with `Animated.timing`.
 * (d) Entrances — `createMotion` playing the popIn / bounceIn / rubberBand
 *     presets; pressing a tile replays it and counts plays.
 *
 * Every demo owns its animated values and stops any running composite on
 * unmount via `cleanup`. Page contract: root `<Scroll class="flex-1">`,
 * inner column `p-4 pb-8 gap-8`.
 */

import {
  Animated,
  cleanup,
  createAnimatedValue,
  createMotion,
  signal,
  token,
} from "nsh";
import type { CompositeAnimation, Easing, MotionName } from "nsh";
import { Scroll, Text, View } from "nsh";
import { Icon } from "../../md3/icon";
import type { IconName } from "../../md3/icon";
import {
  DURATION,
  EASING_EMPHASIZED,
  EASING_EMPHASIZED_ACCELERATE,
  EASING_EMPHASIZED_DECELERATE,
  SPRING_DEFAULT_EFFECTS,
  SPRING_DEFAULT_SPATIAL,
  SPRING_FAST_SPATIAL,
  SPRING_SLOW_SPATIAL,
} from "../../md3/motion";
import type { SpringPreset } from "../../md3/motion";
import { DemoSection, Row } from "../ui";

/** How far the moving boxes travel, in points. */
const TRAVEL = 160;

/**
 * One spring playground row: a labeled track whose box springs between the
 * ends of the track on each press.
 */
function SpringRow(props: { label: string; detail: string; preset: SpringPreset; testID: string }) {
  const x = createAnimatedValue(0);
  let forward = false;
  const run = () => {
    forward = !forward;
    x.spring(forward ? TRAVEL : 0, props.preset);
  };
  return (
    <Row>
      <View class="w-32 flex-col">
        <Text class="text-md-label-lg text-md-on-surface">{props.label}</Text>
        <Text class="text-md-label-sm text-md-on-surface-variant opacity-60">{props.detail}</Text>
      </View>
      <View
        role="button"
        testID={props.testID}
        onPress={run}
        class="h-14 flex-1 flex-row items-center rounded-md-full bg-md-surface-container-highest p-1 active:bg-md-surface-container-highest/80"
      >
        <View
          class="h-12 w-12 rounded-md-md bg-md-primary-container"
          style={{ transform: [{ translateX: x }] }}
        />
      </View>
    </Row>
  );
}

/**
 * One easing/duration playground row: the same track, moved by
 * `Animated.timing` with the row's curve and duration.
 */
function EasingRow(props: {
  label: string;
  detail: string;
  duration: number;
  easing: Easing;
  testID: string;
}) {
  const x = createAnimatedValue(0);
  let anim: CompositeAnimation | undefined;
  let forward = false;
  cleanup(() => anim?.stop());
  const run = () => {
    forward = !forward;
    anim = Animated.timing(x, {
      toValue: forward ? TRAVEL : 0,
      duration: props.duration,
      easing: props.easing,
    });
    void anim.start();
  };
  return (
    <Row>
      <View class="w-32 flex-col">
        <Text class="text-md-label-lg text-md-on-surface">{props.label}</Text>
        <Text class="text-md-label-sm text-md-on-surface-variant opacity-60">{props.detail}</Text>
      </View>
      <View
        role="button"
        testID={props.testID}
        onPress={run}
        class="h-14 flex-1 flex-row items-center rounded-md-full bg-md-surface-container-highest p-1 active:bg-md-surface-container-highest/80"
      >
        <View
          class="h-12 w-12 rounded-md-md bg-md-secondary-container"
          style={{ transform: [{ translateX: x }] }}
        />
      </View>
    </Row>
  );
}

/** The overshoot playground: a big box that pops 1 → 1.2 → 1 per press. */
function OvershootDemo() {
  const scale = createAnimatedValue(1);
  const pops = signal(0);
  let anim: CompositeAnimation | undefined;
  cleanup(() => anim?.stop());
  const run = () => {
    pops.update((n) => n + 1);
    anim?.stop();
    anim = Animated.sequence([
      Animated.spring(scale, { toValue: 1.2, ...SPRING_DEFAULT_EFFECTS }),
      Animated.spring(scale, { toValue: 1, ...SPRING_DEFAULT_EFFECTS }),
    ]);
    void anim.start();
  };
  return (
    <View class="flex-col gap-3">
      <Row>
        <View
          role="button"
          testID="demo-overshoot"
          onPress={run}
          class="h-24 w-24 items-center justify-center rounded-md-md bg-md-primary-container active:bg-md-primary-container/90"
          style={{ transform: [{ scale }] }}
        >
          <Icon name="favorite" size={32} color={token("md-on-primary-container")} />
        </View>
        <Text class="flex-1 text-md-body-sm text-md-on-surface-variant">
          Scale springs to 1.2 and settles back with the default effects spring
          (stiffness 800, damping 57). The bouncy landing is easier to see on
          the fast spatial spring above — it overshoots by design.
        </Text>
      </Row>
      <Text class="text-md-label-md text-md-on-surface-variant">Popped {pops()} times</Text>
    </View>
  );
}

/** An entrance-preset tile: pressing replays the motion and counts plays. */
function PresetTile(props: { label: string; preset: MotionName; icon: IconName; testID: string }) {
  const motion = createMotion({});
  const plays = signal(0);
  const run = () => {
    plays.update((n) => n + 1);
    void motion.play(props.preset);
  };
  return (
    <View
      role="button"
      testID={props.testID}
      onPress={run}
      class="flex-col items-center gap-2"
    >
      <View
        class="h-16 w-16 items-center justify-center rounded-md-lg bg-md-tertiary-container active:bg-md-tertiary-container/90"
        style={motion.style}
      >
        <Icon name={props.icon} size={28} color={token("md-on-tertiary-container")} />
      </View>
      <Text class="text-md-label-md text-md-on-surface">{props.label}</Text>
      <Text class="text-md-label-sm text-md-on-surface-variant opacity-60">{plays()} plays</Text>
    </View>
  );
}

/** The motion page: springs, overshoot, easings and entrance presets. */
export function MotionPage() {
  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Springs"
          description="The three spatial spring presets every container transformation takes, from src/md3/motion.ts. Press a track to spring its box to the far end; press again to bring it back."
        >
          <SpringRow
            label="Fast spatial"
            detail={`stiffness ${SPRING_FAST_SPATIAL.stiffness} · damping ${Math.round(
              SPRING_FAST_SPATIAL.damping ?? 0,
            )} · slight overshoot`}
            preset={SPRING_FAST_SPATIAL}
            testID="demo-spring-fast"
          />
          <SpringRow
            label="Default spatial"
            detail={`stiffness ${SPRING_DEFAULT_SPATIAL.stiffness} · damping ${Math.round(
              SPRING_DEFAULT_SPATIAL.damping ?? 0,
            )} · critically damped`}
            preset={SPRING_DEFAULT_SPATIAL}
            testID="demo-spring-medium"
          />
          <SpringRow
            label="Slow spatial"
            detail={`stiffness ${SPRING_SLOW_SPATIAL.stiffness} · damping ${Math.round(
              SPRING_SLOW_SPATIAL.damping ?? 0,
            )} · large transitions`}
            preset={SPRING_SLOW_SPATIAL}
            testID="demo-spring-slow"
          />
        </DemoSection>

        <DemoSection
          title="Overshoot"
          description="Effects springs pop a control and settle it back — the scale runs 1 → 1.2 → 1 as a sequence of two springs."
        >
          <OvershootDemo />
        </DemoSection>

        <DemoSection
          title="Easings & durations"
          description="The emphasized curves paired with the duration tokens they are meant for: entering (decelerate, medium4 = 400ms), exiting (accelerate, short4 = 200ms) and on-screen movement (emphasized, long2 = 500ms). Press a track to run its timing."
        >
          <EasingRow
            label="Emphasized"
            detail={`${DURATION.long2} ms · cubic-bezier(0.2, 0, 0, 1)`}
            duration={DURATION.long2}
            easing={EASING_EMPHASIZED}
            testID="demo-easing-emphasized"
          />
          <EasingRow
            label="Emphasized decelerate"
            detail={`${DURATION.medium4} ms · cubic-bezier(0.05, 0.7, 0.1, 1)`}
            duration={DURATION.medium4}
            easing={EASING_EMPHASIZED_DECELERATE}
            testID="demo-easing-decelerate"
          />
          <EasingRow
            label="Emphasized accelerate"
            detail={`${DURATION.short4} ms · cubic-bezier(0.3, 0, 0.8, 0.15)`}
            duration={DURATION.short4}
            easing={EASING_EMPHASIZED_ACCELERATE}
            testID="demo-easing-accelerate"
          />
        </DemoSection>

        <DemoSection
          title="Entrances"
          description="Ready-made motions played through createMotion. Press a tile to replay its entrance; a new play interrupts the one running."
        >
          <Row>
            <PresetTile label="popIn" preset="popIn" icon="star" testID="demo-motion-popin" />
            <PresetTile label="bounceIn" preset="bounceIn" icon="favorite" testID="demo-motion-bouncein" />
            <PresetTile
              label="rubberBand"
              preset="rubberBand"
              icon="animation"
              testID="demo-motion-rubberband"
            />
          </Row>
        </DemoSection>
      </View>
    </Scroll>
  );
}
