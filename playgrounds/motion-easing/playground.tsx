/**
 * Easing and duration — the playground: a track whose box runs the named
 * easing over the named duration when pressed, and reverses from where it is
 * on the next press. No knob remounts: each is read where the animation
 * starts, so a change reaches the next press.
 */

import type { CompositeAnimation } from 'nsh'
import type { DurationToken } from 'nsh-material'

import { Animated, cleanup, createAnimatedValue, signal, Text, View } from 'nsh'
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
} from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

/** How far the box travels, in points. */
const TRAVEL = 160

const EASING_PRESETS = {
  emphasized: { label: 'Emphasized', curve: EASING_EMPHASIZED, cubic: 'cubic-bezier(0.2, 0, 0, 1)' },
  emphasizedDecelerate: { label: 'Emphasized decelerate', curve: EASING_EMPHASIZED_DECELERATE, cubic: 'cubic-bezier(0.05, 0.7, 0.1, 1)' },
  emphasizedAccelerate: { label: 'Emphasized accelerate', curve: EASING_EMPHASIZED_ACCELERATE, cubic: 'cubic-bezier(0.3, 0, 0.8, 0.15)' },
  standard: { label: 'Standard', curve: EASING_STANDARD, cubic: 'cubic-bezier(0.2, 0, 0, 1)' },
  standardDecelerate: { label: 'Standard decelerate', curve: EASING_STANDARD_DECELERATE, cubic: 'cubic-bezier(0, 0, 0, 1)' },
  standardAccelerate: { label: 'Standard accelerate', curve: EASING_STANDARD_ACCELERATE, cubic: 'cubic-bezier(0.3, 0, 1, 1)' },
} as const

const EASING_NAMES = Object.keys(EASING_PRESETS) as (keyof typeof EASING_PRESETS)[]
const DURATION_NAMES = Object.keys(DURATION) as DurationToken[]
const EASING_LABELS: Record<string, string> = Object.fromEntries(
  EASING_NAMES.map(name => [name, EASING_PRESETS[name].label]),
)

export const playground = definePlayground(entry, {
  knobs: {
    easing: choice(EASING_NAMES, 'emphasizedDecelerate', { labels: EASING_LABELS }),
    duration: choice(DURATION_NAMES, 'medium4'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const x = createAnimatedValue(0)
    const runs = signal(0)
    let anim: CompositeAnimation | undefined
    let forward = false
    cleanup(() => anim?.stop())

    const preset = () => EASING_PRESETS[props.easing]
    const play = () => {
      forward = !forward
      runs.update(n => n + 1)
      anim?.stop()
      anim = Animated.timing(x, {
        toValue: forward ? TRAVEL : 0,
        duration: DURATION[props.duration],
        easing: preset().curve,
      })
      void anim.start()
      ctx.emit('onPress')
    }

    return (
      <View
        class="w-full flex-col gap-2"
        testID={ctx.testID}
        role="button"
        onPress={play}
      >
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          {`${preset().label} · ${DURATION[props.duration]} ms`}
        </Text>
        <View
          class="h-14 w-full flex-row items-center rounded-full p-1"
          style={{
            backgroundColor: md.sys.color.surfaceContainerHighest(),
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
        <Text style={{
          ...typeStyleFrom(md, 'labelSmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {`${preset().cubic} · ${runs()} ${runs() === 1
            ? 'run'
            : 'runs'}`}
        </Text>
      </View>
    )
  },
}, { fill: true })
