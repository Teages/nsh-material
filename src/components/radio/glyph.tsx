/**
 * The radio glyph: the 40dp state-layer circle with the 20dp ring and the resident dot.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { RadioTokenContract } from './tokens'
import { createAnimatedValue, effect, View } from 'nsh'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { springTransition } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { DOT_SIZE, RING_STROKE } from './geometry'
import { radioFocusRing, radioStateLayerCircleStyle } from './layout'

/** The radio glyph: the 40dp state-layer circle with the 20dp ring and the resident dot. */
export function RadioGlyph(props: {
  selected: boolean
  iconColor: AnimatedColor
  layerColor: string | undefined
  hidden: boolean
  disabled?: boolean
  tokens: ComponentTokenTree<RadioTokenContract>
}) {
  const md = useMaterialTheme()
  const dotScale = createAnimatedValue(props.selected ? 1 : 0)
  const dotOpacity = createAnimatedValue(props.selected ? 1 : 0)
  const layerSize = () => props.tokens.stateLayer.size()
  /** The keyboard's ring, on the icon box; a disabled glyph draws none. */
  const ring = () => (props.disabled
    ? null
    : radioFocusRing(md))
  effect(() => {
    if (props.selected) {
      void springTo(dotScale, 1, springPresetFrom(md, 'fastEffects'))
      dotOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      void timingTo(dotScale, 0, exitOverlayFrom(md))
      dotOpacity.timing(0, exitOverlayFrom(md))
    }
  })
  return (
    <View
      accessibilityElementsHidden={props.hidden || undefined}
      style={{
        ...radioStateLayerCircleStyle({
          size: layerSize(),
          radius: cornerRadiusFrom(md, 'full', layerSize()),
        }),
        backgroundColor: props.layerColor,
      }}
    >
      {/* The ring: the hub's 20dp icon box with androidx's 2dp stroke inside the
          bounds, and the keyboard's focus ring just outside it. The color
          transitions on the DefaultEffects approximation. */}
      <View
        class={ring() !== null
          ? 'outline-none group-focus-visible/md-radio:outline-solid'
          : 'outline-none'}
        style={{
          width: props.tokens.icon.size(),
          height: props.tokens.icon.size(),
          borderRadius: cornerRadiusFrom(md, 'full', props.tokens.icon.size()),
          borderWidth: RING_STROKE,
          borderColor: props.iconColor,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          // The ring paints from the 20dp icon box, so it needs no focus stop of its own: the
          // host's `group/md-radio` class turns the outline solid on `focus-visible` and this
          // resting `outline-none` keeps it off otherwise. The helper returns no `outlineStyle`,
          // so the class is the only switch.
          ...(ring() ?? {}),
        }}
      >
        {/* The dot: androidx's 12dp nominal minus the stroke = 10dp rendered. */}
        <View
          style={{
            width: DOT_SIZE,
            height: DOT_SIZE,
            borderRadius: cornerRadiusFrom(md, 'full', DOT_SIZE),
            backgroundColor: props.iconColor,
            opacity: dotOpacity,
            transform: [
              { scale: dotScale },
            ],
          }}
        />
      </View>
    </View>
  )
}
