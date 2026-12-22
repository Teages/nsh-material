/**
 * Sliders — the playground: the `Slider` behind its knobs, with the `thumb` and
 * `track` slots behind `slots`. `value` and `value2` remount: they seed the
 * controlled values the caller owns. Everything else the model reads through a
 * closure, so the knobs follow in place.
 */

import type { JSX } from 'nsh'
import type { SliderState } from 'nsh-material'

import { signal, View } from 'nsh'
import { Slider, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const INSET_ICONS = [
  'none',
  'remove',
  'add',
  'light-mode',
  'dark-mode',
] as const
const SLOTS = ['none', 'thumb', 'track', 'both'] as const

/** The thumb slot: a plain dot in the track's colour. */
function CustomThumb(): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View style={{
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: md.sys.color.primary(),
    }}
    />
  )
}

/**
 * The track slot: the default layer's geometry read from the slot state — the size row's track
 * height, the gap each side of the thumb (`handleWidth`), the outer corners and the end stop.
 */
function CustomTrack(state: SliderState): JSX.Element {
  const fraction = Math.max(0, Math.min(1, state.fraction))
  const stop = state.stopIndicator
  return (
    <View class="w-full items-center justify-center" style={{ height: '100%' }}>
      <View style={{ width: '100%', height: state.trackHeight }}>
        {/* Active fill: the leading rounded end to fraction × width − handleWidth. */}
        <View style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${fraction * 100}%`,
          paddingRight: state.handleWidth,
        }}
        >
          <View style={{
            flex: 1,
            borderRadius: state.trackCorner.leading,
            backgroundColor: state.activeTrackColor,
          }}
          />
        </View>
        {/* Inactive fill: fraction × width + handleWidth to the trailing rounded end. */}
        <View style={{
          position: 'absolute',
          left: `${fraction * 100}%`,
          right: 0,
          top: 0,
          bottom: 0,
          paddingLeft: state.handleWidth,
        }}
        >
          <View style={{
            flex: 1,
            borderRadius: state.trackCorner.trailing,
            backgroundColor: state.inactiveTrackColor,
          }}
          />
        </View>
        {/* The MD3 end stop: the trailing-end dot, centred across the inactive track. */}
        <If when={fraction < 1}>
          <View style={{
            position: 'absolute',
            top: (state.inactiveTrackHeight - stop.size) / 2,
            right: state.trackCorner.trailing - stop.size / 2,
            width: stop.size,
            height: stop.size,
            borderRadius: stop.size / 2,
            backgroundColor: stop.color,
          }}
          />
        </If>
      </View>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    range: toggle(false),
    value: number(50, {
      min: -100,
      max: 100,
      step: 1,
      remount: true,
    }),
    value2: number(75, {
      min: -100,
      max: 100,
      step: 1,
      remount: true,
    }),
    min: number(0, { min: -100, max: 100, step: 10 }),
    max: number(100, { min: -100, max: 100, step: 10 }),
    step: number(1, { min: 1, max: 50, step: 1 }),
    size: choice(['xs', 's', 'm', 'l', 'xl'], 'xs'),
    labeled: toggle(false),
    stops: toggle(false),
    insetIcon: choice(INSET_ICONS, 'none'),
    centered: toggle(false),
    orientation: choice(['horizontal', 'vertical'], 'horizontal'),
    topToBottom: toggle(false),
    slots: choice(SLOTS, 'none'),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    // The two values are the caller's: the drag reports the next one and the
    // playground answers with it, as a caller would.
    const first = signal(props.value)
    const second = signal(props.value2)
    return (
      // The track fills the stage; a vertical one needs a height of its own.
      <View
        style={{
          width: '100%',
          height: props.orientation === 'vertical'
            ? 240
            : undefined,
          alignItems: 'center',
        }}
      >
        <Slider
          value={first()}
          value2={props.range
            ? second()
            : undefined}
          min={props.min}
          max={props.max}
          step={props.step}
          size={props.size}
          labeled={props.labeled}
          stops={props.stops}
          insetIcon={props.insetIcon === 'none'
            ? undefined
            : demoIcon(props.insetIcon)}
          centered={props.centered}
          orientation={props.orientation}
          topToBottom={props.topToBottom}
          thumb={props.slots === 'thumb' || props.slots === 'both'
            ? CustomThumb
            : undefined}
          track={props.slots === 'track' || props.slots === 'both'
            ? CustomTrack
            : undefined}
          disabled={props.disabled}
          onChange={(next) => {
            first.set(next)
            ctx.emit('onChange', next)
          }}
          onChangeRange={(next) => {
            first.set(next[0])
            second.set(next[1])
            ctx.emit('onChangeRange', next.join('–'))
          }}
          accessibilityLabel="Slider"
          style={props.orientation === 'vertical'
            ? { height: '100%' }
            : undefined}
          testID={ctx.testID}
        />
      </View>
    )
  },
}, { fill: true })
