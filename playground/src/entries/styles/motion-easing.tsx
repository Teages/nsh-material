/**
 * Motion easing and duration — catalog entry.
 *
 * Every row binds a real
 * `Animated.timing` to the library's easing presets and `DURATION` tokens
 * from `src/foundation/motion.ts`. Press a track to run its curve; a new press
 * reverses it from where it is. The duration example lists every token, so
 * the four-step scale (and its effect variants) is visible rather than
 * implied.
 */

import type { CompositeAnimation, Easing } from 'nsh'
import type { Entry } from '../../model'

import {
  DURATION,
  EASING_EMPHASIZED,
  EASING_EMPHASIZED_ACCELERATE,
  EASING_EMPHASIZED_DECELERATE,
  EASING_STANDARD,
  EASING_STANDARD_ACCELERATE,
  EASING_STANDARD_DECELERATE,
  typeStyleFrom,
  useMaterialTheme,
  withAlpha,
} from '@teages/native-shell-material'
import { Animated, cleanup, createAnimatedValue, signal, Text, View } from 'nsh'

/** How far an eased row travels, in points. */
const TRAVEL = 160

/** One easing playground row: the box slides with the row's curve. */
function EasingRow(props: {
  label: string
  detail: string
  duration: number
  easing: Easing
  testID: string
  onRun?: () => void
}) {
  const md = useMaterialTheme()
  const x = createAnimatedValue(0)
  const runs = signal(0)
  let anim: CompositeAnimation | undefined
  let forward = false
  cleanup(() => anim?.stop())
  const run = () => {
    forward = !forward
    runs.update(n => n + 1)
    props.onRun?.()
    anim?.stop()
    anim = Animated.timing(x, {
      toValue: forward ? TRAVEL : 0,
      duration: props.duration,
      easing: props.easing,
    })
    void anim.start()
  }
  return (
    <View class="w-full flex-col gap-1">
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
              backgroundColor: md.sys.color.secondaryContainer(),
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
            {`${props.label} runs: ${runs()}`}
          </Text>
        </View>
      </View>
    </View>
  )
}

function EmphasizedSetDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <EasingRow
        label="Emphasized"
        detail="cubic-bezier(0.2, 0, 0, 1)"
        duration={DURATION.long2}
        easing={EASING_EMPHASIZED}
        testID="demo-easing-emphasized"
      />
      <EasingRow
        label="Emphasized decelerate"
        detail="cubic-bezier(0.05, 0.7, 0.1, 1) · entering"
        duration={DURATION.medium4}
        easing={EASING_EMPHASIZED_DECELERATE}
        testID="demo-easing-decelerate"
      />
      <EasingRow
        label="Emphasized accelerate"
        detail="cubic-bezier(0.3, 0, 0.8, 0.15) · exiting"
        duration={DURATION.short4}
        easing={EASING_EMPHASIZED_ACCELERATE}
        testID="demo-easing-accelerate"
      />
    </View>
  )
}

function StandardSetDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <EasingRow
        label="Standard"
        detail="cubic-bezier(0.2, 0, 0, 1)"
        duration={DURATION.medium2}
        easing={EASING_STANDARD}
        testID="demo-standard-emphasized"
      />
      <EasingRow
        label="Standard decelerate"
        detail="cubic-bezier(0, 0, 0, 1) · entering"
        duration={DURATION.medium4}
        easing={EASING_STANDARD_DECELERATE}
        testID="demo-standard-decelerate"
      />
      <EasingRow
        label="Standard accelerate"
        detail="cubic-bezier(0.3, 0, 1, 1) · exiting"
        duration={DURATION.short4}
        easing={EASING_STANDARD_ACCELERATE}
        testID="demo-standard-accelerate"
      />
    </View>
  )
}

function SuggestedPairsDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <EasingRow
        label="Enter"
        detail={`Emphasized decelerate · ${DURATION.medium4} ms`}
        duration={DURATION.medium4}
        easing={EASING_EMPHASIZED_DECELERATE}
        testID="demo-pair-enter"
      />
      <EasingRow
        label="Exit"
        detail={`Emphasized accelerate · ${DURATION.short4} ms`}
        duration={DURATION.short4}
        easing={EASING_EMPHASIZED_ACCELERATE}
        testID="demo-pair-exit"
      />
      <EasingRow
        label="On-screen"
        detail={`Emphasized · ${DURATION.long2} ms`}
        duration={DURATION.long2}
        easing={EASING_EMPHASIZED}
        testID="demo-pair-onscreen"
      />
    </View>
  )
}

/** The duration tokens, in scale order, each runnable on its own track. */
const DURATIONS = (
  Object.keys(DURATION) as (keyof typeof DURATION)[]
).map(name => ({ name, ms: DURATION[name] }))

function DurationTokensDemo() {
  const md = useMaterialTheme()
  const last = signal<keyof typeof DURATION>('medium4')
  return (
    <View class="w-full flex-col gap-2">
      <Each of={DURATIONS} key={row => row.name}>
        {row => (
          <EasingRow
            label={row().name}
            detail={`${row().ms} ms`}
            duration={row().ms}
            easing={EASING_EMPHASIZED}
            testID={`demo-duration-${row().name}`}
            onRun={() => last.set(row().name)}
          />
        )}
      </Each>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {`Last run: ${last()} · ${DURATION[last()]} ms`}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'motion-easing',
  section: 'styles',
  group: 'Motion',
  title: 'Easing and duration',
  description:
    'Easing curves and duration tokens time a transition, and the legacy system still drives transitions in Material 3.',
  spec: 'styles/motion/easing-and-duration/tokens-specs',
  examples: [
    {
      id: 'emphasized-set',
      title: 'Emphasized set',
      description: 'The curve set that captures the expressive style of Material 3.',
      source: 'spec',
      Demo: EmphasizedSetDemo,
    },
    {
      id: 'standard-set',
      title: 'Standard set',
      description: 'The curve set for small, utility movements inside a screen.',
      source: 'spec',
      Demo: StandardSetDemo,
    },
    {
      id: 'suggested-pairs',
      title: 'Suggested pairs',
      description: 'Recommended easing and duration combinations for common changes.',
      source: 'spec',
      Demo: SuggestedPairsDemo,
    },
    {
      id: 'duration-tokens',
      title: 'Duration tokens',
      description: 'Short, medium, long and extra long durations, and their effect variants.',
      source: 'spec',
      Demo: DurationTokensDemo,
    },
  ],
}
