/**
 * Overview — the playground: a track whose box springs between its ends on
 * press, using the chosen scheme's preset. No knob remounts: the scheme and
 * the spring are read where the animation starts.
 */

import type { SpringToken } from 'nsh-material'

import { createAnimatedValue, signal, Text, View } from 'nsh'
import {
  createMotionScheme,
  spring,
  springTo,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

/** How far the box travels, in points. */
const TRAVEL = 160

const SPRING_LABELS: Record<SpringToken, string> = {
  fastSpatial: 'Fast spatial',
  defaultSpatial: 'Default spatial',
  slowSpatial: 'Slow spatial',
  fastEffects: 'Fast effects',
  defaultEffects: 'Default effects',
  slowEffects: 'Slow effects',
}

const SPRING_NAMES = Object.keys(SPRING_LABELS) as SpringToken[]

const SPRING_SLOTS = {
  fastSpatial: ['spatial', 'fast'],
  defaultSpatial: ['spatial', 'default'],
  slowSpatial: ['spatial', 'slow'],
  fastEffects: ['effects', 'fast'],
  defaultEffects: ['effects', 'default'],
  slowEffects: ['effects', 'slow'],
} as const

const SCHEMES = ['expressive', 'standard'] as const

export const playground = definePlayground(entry, {
  knobs: {
    motionScheme: choice(SCHEMES, 'expressive'),
    spring: choice(SPRING_NAMES, 'defaultSpatial', { labels: SPRING_LABELS }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const x = createAnimatedValue(0)
    const runs = signal(0)
    let forward = false

    const config = () => spring(props.spring, props.motionScheme)
    const play = () => {
      forward = !forward
      runs.update(n => n + 1)
      const scheme = createMotionScheme(props.motionScheme)
      const [kind, speed] = SPRING_SLOTS[props.spring]
      void springTo(x, forward ? TRAVEL : 0, scheme[kind][speed])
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
          {`${SPRING_LABELS[props.spring]} · ${props.motionScheme}`}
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
          {`stiffness ${config().stiffness} · damping ${config().damping} · ${runs()} ${runs() === 1
            ? 'run'
            : 'runs'}`}
        </Text>
      </View>
    )
  },
}, { fill: true })
