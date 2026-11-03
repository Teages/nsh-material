/**
 * Motion overview — catalog entry.
 *
 * The playground rows animate
 * real `AnimatedValue`s with the library's `SPRING_*` presets from
 * `src/foundation/motion.ts`. Spatial springs (movement on screen) and effects
 * springs (in-place scale changes) are shown side by side, and the third
 * demo compares the standard and expressive schemes' fast spatial springs
 * with `createMotionScheme`. Everything is press-driven, so mounting a
 * demo starts no animation.
 */

import type { SpringPreset } from '@teages/native-shell-material'
import type { CompositeAnimation } from 'nsh'

import type { Entry } from '../../model'
import {
  createMotionScheme,
  Icon,
  SPRING_DEFAULT_EFFECTS,
  SPRING_DEFAULT_SPATIAL,
  SPRING_FAST_EFFECTS,
  SPRING_FAST_SPATIAL,
  SPRING_SLOW_EFFECTS,
  SPRING_SLOW_SPATIAL,

  typeStyleFrom,
  useMaterialTheme,
  withAlpha,
} from '@teages/native-shell-material'
import {
  Animated,
  cleanup,
  createAnimatedValue,
  signal,
  Text,
  View,
} from 'nsh'

/** How far a spring row travels, in points. */
const TRAVEL = 160

/** One spatial-spring track: the box springs between both ends on press. */
function SpringRow(props: { label: string, detail: string, preset: SpringPreset, testID: string }) {
  const md = useMaterialTheme()
  const x = createAnimatedValue(0)
  const runs = signal(0)
  let forward = false
  const run = () => {
    forward = !forward
    runs.update(n => n + 1)
    x.spring(forward ? TRAVEL : 0, props.preset)
  }
  return (
    <View class="w-full flex-row items-center gap-3">
      <View class="w-32 flex-col">
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onSurface(),
        }}
        >
          {props.label}
        </Text>
        <Text
          class="opacity-60"
          style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          {props.detail}
        </Text>
      </View>
      <View
        role="button"
        testID={props.testID}
        onPress={run}
        class="h-14 flex-1 flex-row items-center rounded-full p-1"
        style={{
          backgroundColor: md.sys.color.surfaceContainerHighest(),
        }}
        activeStyle={{
          backgroundColor: withAlpha(md.sys.color.surfaceContainerHighest(), 0.8),
        }}
      >
        <View
          class="h-12 w-12"
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            backgroundColor: md.sys.color.primaryContainer(),
            transform: [
              { translateX: x },
            ],
          }}
        />
      </View>
      <View class="w-24">
        <Text style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`${props.label}: ${runs()} runs`}
        </Text>
      </View>
    </View>
  )
}

/** One effects-spring tile: the icon pops 1 → 1.35 → 1 per press. */
function EffectRow(props: { label: string, detail: string, preset: SpringPreset, testID: string }) {
  const md = useMaterialTheme()
  const scale = createAnimatedValue(1)
  const runs = signal(0)
  let anim: CompositeAnimation | undefined
  cleanup(() => anim?.stop())
  const run = () => {
    runs.update(n => n + 1)
    anim?.stop()
    anim = Animated.sequence([
      Animated.spring(scale, { toValue: 1.35, ...props.preset }),
      Animated.spring(scale, { toValue: 1, ...props.preset }),
    ])
    void anim.start()
  }
  return (
    <View class="w-full flex-row items-center gap-3">
      <View class="w-32 flex-col">
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onSurface(),
        }}
        >
          {props.label}
        </Text>
        <Text
          class="opacity-60"
          style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          {props.detail}
        </Text>
      </View>
      <View
        role="button"
        testID={props.testID}
        onPress={run}
        class="h-14 flex-1 flex-row items-center justify-center rounded-full"
        style={{
          backgroundColor: md.sys.color.surfaceContainerHighest(),
        }}
        activeStyle={{
          backgroundColor: withAlpha(md.sys.color.surfaceContainerHighest(), 0.8),
        }}
      >
        <View
          class="h-10 w-10 items-center justify-center"
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            backgroundColor: md.sys.color.tertiaryContainer(),
            transform: [
              { scale },
            ],
          }}
        >
          <Icon name="favorite" size={20} color={md.sys.color.onTertiaryContainer()} />
        </View>
      </View>
      <View class="w-24">
        <Text style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`${props.label}: ${runs()} runs`}
        </Text>
      </View>
    </View>
  )
}

function SpatialSpringsDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <SpringRow
        label="Fast spatial"
        detail={`stiffness ${SPRING_FAST_SPATIAL.stiffness} · slight overshoot`}
        preset={SPRING_FAST_SPATIAL}
        testID="demo-spring-fast"
      />
      <SpringRow
        label="Default spatial"
        detail={`stiffness ${SPRING_DEFAULT_SPATIAL.stiffness} · critically damped`}
        preset={SPRING_DEFAULT_SPATIAL}
        testID="demo-spring-medium"
      />
      <SpringRow
        label="Slow spatial"
        detail={`stiffness ${SPRING_SLOW_SPATIAL.stiffness} · large transitions`}
        preset={SPRING_SLOW_SPATIAL}
        testID="demo-spring-slow"
      />
    </View>
  )
}

function EffectsSpringsDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <EffectRow
        label="Fast effects"
        detail={`stiffness ${SPRING_FAST_EFFECTS.stiffness} · brief pops`}
        preset={SPRING_FAST_EFFECTS}
        testID="demo-effects-fast"
      />
      <EffectRow
        label="Default effects"
        detail={`stiffness ${SPRING_DEFAULT_EFFECTS.stiffness} · medium pops`}
        preset={SPRING_DEFAULT_EFFECTS}
        testID="demo-effects-default"
      />
      <EffectRow
        label="Slow effects"
        detail={`stiffness ${SPRING_SLOW_EFFECTS.stiffness} · larger in-place changes`}
        preset={SPRING_SLOW_EFFECTS}
        testID="demo-effects-slow"
      />
    </View>
  )
}

/** The standard and expressive schemes' fast spatial springs, same press. */
function SchemeComparisonDemo() {
  const md = useMaterialTheme()
  const expressive = createAnimatedValue(0)
  const standard = createAnimatedValue(0)
  const expressiveScheme = createMotionScheme('expressive')
  const standardScheme = createMotionScheme('standard')
  const runs = signal(0)
  let forward = false
  const run = () => {
    forward = !forward
    runs.update(n => n + 1)
    const to = forward ? TRAVEL : 0
    expressive.spring(to, expressiveScheme.spatial.fast)
    standard.spring(to, standardScheme.spatial.fast)
  }
  return (
    <View class="w-full flex-col gap-4">
      <View class="w-full flex-row items-center gap-3">
        <View class="w-32">
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.onSurface(),
          }}
          >
            Expressive
          </Text>
          <Text
            class="opacity-60"
            style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
          >
            overshoots
          </Text>
        </View>
        <View
          class="h-12 flex-1 flex-row items-center rounded-full p-1"
          style={{
            backgroundColor: md.sys.color.surfaceContainerHighest(),
          }}
        >
          <View
            class="h-10 w-10 rounded-full"
            style={{
              backgroundColor: md.sys.color.primary(),
              transform: [
                { translateX: expressive },
              ],
            }}
          />
        </View>
      </View>
      <View class="w-full flex-row items-center gap-3">
        <View class="w-32">
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.onSurface(),
          }}
          >
            Standard
          </Text>
          <Text
            class="opacity-60"
            style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
          >
            utilitarian
          </Text>
        </View>
        <View
          class="h-12 flex-1 flex-row items-center rounded-full p-1"
          style={{
            backgroundColor: md.sys.color.surfaceContainerHighest(),
          }}
        >
          <View
            class="h-10 w-10 rounded-full"
            style={{
              backgroundColor: md.sys.color.secondary(),
              transform: [
                { translateX: standard },
              ],
            }}
          />
        </View>
      </View>
      <View class="flex-row items-center gap-3">
        <View
          role="button"
          testID="demo-motion-scheme"
          onPress={run}
          class="rounded-full px-5 py-2 active:opacity-90"
          style={{
            backgroundColor: md.sys.color.primary(),
          }}
        >
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.onPrimary(),
          }}
          >
            Play both
          </Text>
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`Scheme runs: ${runs()}`}
        </Text>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'motion-overview',
  section: 'styles',
  group: 'Motion',
  title: 'Overview',
  description:
    'The motion physics system replaces easing curves with springs, so movement stays fluid and can be interrupted at any moment.',
  spec: 'styles/motion/overview/how-it-works',
  examples: [
    {
      id: 'spatial-springs',
      title: 'Spatial springs',
      description: 'Fast, default and slow springs for elements that move across the screen.',
      source: 'spec',
      Demo: SpatialSpringsDemo,
    },
    {
      id: 'effects-springs',
      title: 'Effects springs',
      description: 'Fast, default and slow springs for properties that change in place, like color.',
      source: 'spec',
      Demo: EffectsSpringsDemo,
    },
    {
      id: 'scheme-comparison',
      title: 'Standard vs expressive scheme',
      description: 'The standard and expressive spring schemes applied to the same motion.',
      source: 'spec',
      Demo: SchemeComparisonDemo,
    },
  ],
}
