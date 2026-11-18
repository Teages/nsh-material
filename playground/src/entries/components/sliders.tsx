/**
 * Sliders — catalog entry.
 *
 * The real `Slider` (src/components/slider/index.tsx) supports a single value, range mode
 * (`value2`), steps + stops, labeled dragging, five sizes, one inset icon
 * at the leading end of the track, the centered variant (`centered`), the
 * vertical orientation (`orientation` + `topToBottom` — the hub's
 * "zero at the bottom" default) and the androidx-style render slots
 * (`thumb`/`track`, each a function of the live slider state; the default
 * bar is exported as `SliderThumb` for slots to compose). The "Track
 * icons" row is split per B.12: the inset icon at the leading end
 * (standard sliders, sizes M–XL), icons OUTSIDE both ends (the
 * guidelines' plus/minus composition — they may replace the end stops'
 * contrast job) and an icon riding AT the thumb (a thumb slot composing
 * the default bar with an icon, androidx's own samples' pattern).
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import { Icon, Slider, SliderThumb, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/** Icon (16) plus the 2dp gap, reserved above the handle so the mark stays in the card. */
const THUMB_ICON_CLEARANCE = 18

function Caption(props: { testID?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children}
      </Text>
    </View>
  )
}

function ContinuousSliderDemo() {
  const md = useMaterialTheme()
  const value = signal(50)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Volume
      </Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        labeled
        onChange={next => value.set(next)}
        accessibilityLabel="Volume"
        testID="demo-slider"
      />
      <Caption testID="demo-slider-caption">Value: {value()}</Caption>
    </View>
  )
}

function DiscreteSliderDemo() {
  const md = useMaterialTheme()
  const value = signal(30)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Brightness
      </Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        step={10}
        stops
        labeled
        onChange={next => value.set(next)}
        accessibilityLabel="Brightness"
        testID="demo-slider-discrete"
      />
      <Caption testID="demo-slider-discrete-caption">
        Value: {value()} — snaps to steps of 10, one stop per grid value.
      </Caption>
    </View>
  )
}

function TrackIconInsetSliderDemo() {
  const md = useMaterialTheme()
  const value = signal(40)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Inset icon
      </Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        size="m"
        insetIcon="remove"
        onChange={next => value.set(next)}
        accessibilityLabel="Inset icon slider"
        testID="demo-slider-track-icon"
      />
      <Caption testID="demo-slider-track-icon-caption">
        Value: {value()} — the inset icon sits inside the active track (sizes M–XL).
      </Caption>
    </View>
  )
}

function CustomThumbDemo() {
  const md = useMaterialTheme()
  const value = signal(40)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Custom thumb
      </Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        size="m"
        thumb={() => (
          <View
            class="rounded-full"
            style={{
              width: 20,
              height: 20,
              backgroundColor: md.sys.color.primary(),
            }}
          />
        )}
        onChange={next => value.set(next)}
        accessibilityLabel="Custom thumb slider"
        testID="demo-slider-custom-thumb"
      />
      <Caption testID="demo-slider-custom-thumb-caption">
        Value: {value()} — the thumb slot replaces the bar; the anchor positioning
        stays the component's.
      </Caption>
    </View>
  )
}

function CustomTrackAndThumbDemo() {
  const md = useMaterialTheme()
  const value = signal(60)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Custom track and thumb
      </Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        track={s => (
          <View class="w-full items-center justify-center" style={{ height: '100%' }}>
            <View
              style={{
                backgroundColor: md.sys.color.secondaryContainer(),
              }}
              class="h-2 w-full rounded-full"
            >
              <View
                class="h-2 rounded-full"
                style={{
                  width: `${s.fraction * 100}%`,
                  backgroundColor: md.sys.color.primary(),
                }}
              />
            </View>
          </View>
        )}
        thumb={() => <Icon name="favorite" size={20} color={md.sys.color.primary()} />}
        onChange={next => value.set(next)}
        accessibilityLabel="Custom track and thumb slider"
        testID="demo-slider-custom-track-and-thumb"
      />
      <Caption testID="demo-slider-custom-track-and-thumb-caption">
        Value: {value()} — both slots replace the default layers; the state's
        fraction drives the fill.
      </Caption>
    </View>
  )
}

function TrackIconsBothEndsDemo() {
  const md = useMaterialTheme()
  const value = signal(40)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Track icons at both ends
      </Text>
      {/* The guidelines' own composition: plus/minus icons OUTSIDE the
          slider's ends ("icons or text can be added to the left and right
          of the slider"; accessibility: they may replace the end stops'
          contrast job). Decorative — the a11y button-role rule is for
          INTERACTIVE icons outside the slider. */}
      <View class="flex-row items-center gap-2">
        <Icon name="remove" size={24} color={md.sys.color.onSurfaceVariant()} />
        <Slider
          value={value()}
          min={0}
          max={100}
          class="flex-1"
          onChange={next => value.set(next)}
          accessibilityLabel="Volume"
          testID="demo-slider-track-icons-both-ends"
        />
        <Icon name="add" size={24} color={md.sys.color.onSurfaceVariant()} />
      </View>
      <Caption testID="demo-slider-track-icons-both-ends-caption">
        Value: {value()} — an icon at each end of the track, outside the slider.
      </Caption>
    </View>
  )
}

function TrackIconAtThumbDemo() {
  const md = useMaterialTheme()
  const value = signal(60)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Track icon at the thumb
      </Text>
      <View style={{ paddingTop: THUMB_ICON_CLEARANCE }}>
        <Slider
          value={value()}
          min={0}
          max={100}
          size="m"
          thumb={s => (
            <View class="h-full items-center">
              <View style={{ position: 'absolute', bottom: '100%', marginBottom: 2 }}>
                <Icon name="light-mode" size={16} color={md.sys.color.onSurface()} />
              </View>
              <SliderThumb state={s} size="m" />
            </View>
          )}
          onChange={next => value.set(next)}
          accessibilityLabel="Track icon at the thumb slider"
          testID="demo-slider-track-icon-at-thumb"
        />
      </View>
      <Caption testID="demo-slider-track-icon-at-thumb-caption">
        Value: {value()} — an icon riding at the thumb: the thumb slot composing
        the default bar (SliderThumb) with an icon.
      </Caption>
    </View>
  )
}

function CenteredSliderDemo() {
  const md = useMaterialTheme()
  const value = signal(-20)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Centered
      </Text>
      <Slider
        value={value()}
        min={-50}
        max={50}
        centered
        onChange={next => value.set(next)}
        accessibilityLabel="Color temperature"
        testID="demo-slider-centered"
      />
      <Caption testID="demo-slider-centered-caption">
        Value: {value()} — the fill grows from the middle (0 is the default at the
        center axis); end stops at both ends.
      </Caption>
    </View>
  )
}

function VerticalSliderDemo() {
  const md = useMaterialTheme()
  const value = signal(30)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Vertical
      </Text>
      <View class="flex-row items-center gap-4" style={{ height: 240 }}>
        <Slider
          value={value()}
          min={0}
          max={100}
          size="m"
          orientation="vertical"
          style={{ height: '100%' }}
          onChange={next => value.set(next)}
          accessibilityLabel="Brightness"
          testID="demo-slider-vertical"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurface(),
        }}
        >{value()}
        </Text>
      </View>
      <Caption testID="demo-slider-vertical-caption">
        Value: {value()} — zero at the bottom (the hub's vertical default); drag
        along the axis.
      </Caption>
    </View>
  )
}

function VerticalCenteredSliderDemo() {
  const md = useMaterialTheme()
  const value = signal(-25)
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Vertical centered
      </Text>
      <View class="flex-row items-center gap-4" style={{ height: 240 }}>
        <Slider
          value={value()}
          min={-50}
          max={50}
          centered
          orientation="vertical"
          style={{ height: '100%' }}
          onChange={next => value.set(next)}
          accessibilityLabel="Vertical centered slider"
          testID="demo-slider-vertical-centered"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurface(),
        }}
        >{value()}
        </Text>
      </View>
      <Caption testID="demo-slider-vertical-centered-caption">
        Value: {value()} — the vertical fill also grows from the middle.
      </Caption>
    </View>
  )
}

function RangeSliderDemo() {
  const md = useMaterialTheme()
  const range = signal<[number, number]>([25, 75])
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Price range
      </Text>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        onChangeRange={next => range.set(next)}
        accessibilityLabel="Price range"
        testID="demo-slider-range"
      />
      <Caption testID="demo-slider-range-caption">
        Range: {range()[0]} – {range()[1]}
      </Caption>
    </View>
  )
}

function RangeStepsSliderDemo() {
  const md = useMaterialTheme()
  const range = signal<[number, number]>([20, 80])
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >Budget range
      </Text>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        step={10}
        stops
        onChangeRange={next => range.set(next)}
        accessibilityLabel="Budget range"
        testID="demo-slider-range-steps"
      />
      <Caption testID="demo-slider-range-steps-caption">
        Range: {range()[0]} – {range()[1]} — both handles snap to steps of 10.
      </Caption>
    </View>
  )
}

function SizesSliderDemo() {
  const md = useMaterialTheme()
  const xs = signal(10)
  const s = signal(20)
  const m = signal(30)
  const l = signal(40)
  const xl = signal(50)
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >XS
        </Text>
        <Slider
          value={xs()}
          size="xs"
          onChange={next => xs.set(next)}
          accessibilityLabel="XS size"
          testID="demo-slider-size-xs"
        />
      </View>
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >S
        </Text>
        <Slider
          value={s()}
          size="s"
          onChange={next => s.set(next)}
          accessibilityLabel="S size"
          testID="demo-slider-size-s"
        />
      </View>
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >M
        </Text>
        <Slider
          value={m()}
          size="m"
          onChange={next => m.set(next)}
          accessibilityLabel="M size"
          testID="demo-slider-size-m"
        />
      </View>
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >L
        </Text>
        <Slider
          value={l()}
          size="l"
          onChange={next => l.set(next)}
          accessibilityLabel="L size"
          testID="demo-slider-size-l"
        />
      </View>
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >XL
        </Text>
        <Slider
          value={xl()}
          size="xl"
          onChange={next => xl.set(next)}
          accessibilityLabel="XL size"
          testID="demo-slider-size-xl"
        />
      </View>
      <Caption>All five Expressive size sets render in one example.</Caption>
    </View>
  )
}

export const entry: Entry = {
  id: 'sliders',
  section: 'components',
  group: 'Selection',
  title: 'Sliders',
  description: 'Sliders let users make selections from a range of values.',
  spec: 'components/sliders',
  examples: [
    {
      id: 'continuous',
      title: 'Continuous',
      source: 'catalog',
      Demo: ContinuousSliderDemo,
    },
    {
      id: 'discrete',
      title: 'Discrete',
      description: 'Snaps to steps along the track.',
      source: 'catalog',
      Demo: DiscreteSliderDemo,
    },
    {
      id: 'custom-thumb',
      title: 'Custom thumb',
      source: 'catalog',
      Demo: CustomThumbDemo,
    },
    {
      id: 'custom-track-and-thumb',
      title: 'Custom track and thumb',
      source: 'catalog',
      Demo: CustomTrackAndThumbDemo,
    },
    {
      id: 'track-icon-inset',
      title: 'Track icon (inset)',
      description: 'An inset icon at the leading end of the track.',
      source: 'catalog',
      Demo: TrackIconInsetSliderDemo,
    },
    {
      id: 'track-icons-both-ends',
      title: 'Track icons at both ends',
      description: 'An icon at each end of the track.',
      source: 'catalog',
      Demo: TrackIconsBothEndsDemo,
    },
    {
      id: 'track-icon-at-thumb',
      title: 'Track icon at the thumb',
      description: 'An icon riding at the thumb.',
      source: 'catalog',
      Demo: TrackIconAtThumbDemo,
    },
    {
      id: 'centered',
      title: 'Centered',
      source: 'catalog',
      Demo: CenteredSliderDemo,
    },
    {
      id: 'range',
      title: 'Range',
      source: 'catalog',
      Demo: RangeSliderDemo,
    },
    {
      id: 'range-with-steps',
      title: 'Range with steps',
      source: 'catalog',
      Demo: RangeStepsSliderDemo,
    },
    {
      id: 'vertical',
      title: 'Vertical',
      description: 'The slider standing on end.',
      source: 'spec',
      Demo: VerticalSliderDemo,
    },
    {
      id: 'vertical-centered',
      title: 'Vertical centered',
      description: 'A vertical slider whose fill grows from the middle.',
      source: 'spec',
      Demo: VerticalCenteredSliderDemo,
    },
    {
      id: 'sizes',
      title: 'Sizes',
      description: 'XS, S, M, L, XL.',
      source: 'catalog',
      Demo: SizesSliderDemo,
    },
  ],
}
