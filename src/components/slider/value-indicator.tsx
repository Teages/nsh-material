/**
 * Slider's value indicator: the pill above the active handle that names the value while a drag or
 * a press is in flight (it mounts on that transition and only its own fade-out unmounts it).
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { MotionSpec } from 'nsh'
import type { SliderTokenContract } from './tokens'

import { createMotion, effect, Text, View } from 'nsh'
import { enterTransientFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { sliderColors, sliderValueTextStyle } from './data'
import { SLIDER_TOKENS } from './tokens'

/** Props of the mounted value indicator: where and what to draw. */
export interface SliderValueIndicatorProps {
  shown: boolean
  onExited: () => void
  /** The active handle's position, in % of the track width. */
  pct: number
  text: string
  testID?: string
}

/**
 * The pill's enter motion: opacity 0→1 with a 4pt rise (a re-grab reverses from the held
 * progress).
 */
function pillEnter(): MotionSpec {
  return {
    keyframes: {
      opacity: [0, 1],
      translateY: [4, 0],
    },
  }
}

/**
 * The slider's value indicator — the visual cue that the handle is pressed (accessibility.md).
 * Fresh per drag, so the enter motion plays on every appearance.
 *
 * NOTE: the pill sits `bottomSpace` above the handle top; a zero-size anchor wrapped each digit
 * onto its own line, and the pill cannot carry a class translate (the motion owns its
 * transform), so the `-translate-x-1/2` sits on a wrapper. Paddings and the corner are house
 * values — no active token row sizes the container.
 */
export function SliderValueIndicator(props: SliderValueIndicatorProps) {
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const md = useMaterialTheme()
  const colors = () => sliderColors({}, tokens)
  const pill = createMotion({
    enter: pillEnter(),
    ...enterTransientFrom(md),
  })

  // `exiting` marks a fade-out in flight; `seq` invalidates stale fades, so only the latest
  // reports the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          pill.play(
            await specFromCurrent(pill, pillEnter()),
            enterTransientFrom(md),
          )
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // Spelled out so the exit starts where the channels really are: a release during the
      // enter reverses the held progress instead of jumping to rest.
      await pill.play(await specFromCurrent(pill, {
        ...exitOverlayFrom(md),
        keyframes: {
          opacity: [1, 0],
        },
      }))
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    <View
      testID={props.testID}
      // Decorative: the slider's own `accessibilityValue` speaks the number, so the bubble must
      // not become a second text stop (iOS hides a pressable ancestor's children; Android would
      // expose the Text on its own).
      accessibilityElementsHidden
      class="-translate-x-1/2"
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        bottom: '100%',
        left: `${props.pct}%`,
        marginBottom: tokens.valueIndicator.active.bottomSpace(),
        flexDirection: 'row',
        alignSelf: 'flex-start',
      }}
    >
      {/* The wrapper carries `-translate-x-1/2`: nsh's TransformStep takes numeric translates only,
          and the motion owns the pill's transform while it plays. */}
      <View
        style={{
          borderRadius: cornerRadiusFrom(md, 'extraSmall', 20),
          backgroundColor: colors().valueIndicatorContainer,
          paddingHorizontal: 8,
          paddingVertical: 2,
          flexShrink: 0,
          flexDirection: 'row',
          ...pill.style,
        }}
      >
        <Text
          class="whitespace-nowrap"
          style={[
            sliderValueTextStyle(tokens),
            { color: colors().valueIndicatorText },
          ]}
        >
          {props.text}
        </Text>
      </View>
    </View>
  )
}
