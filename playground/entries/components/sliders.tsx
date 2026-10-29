/**
 * Sliders — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * Ported from `showcase/pages/selection.tsx`. The real `Slider` supports a
 * single value, range mode (`value2`), steps + stops, labeled dragging, five
 * sizes and one inset icon at the leading end of the track. It has no
 * vertical, centered, custom-thumb, custom-track or per-end/at-thumb icon
 * API, so those rows stay honest placeholders. The "Track icons" row is
 * split per B.12: only the leading inset icon renders.
 */

import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";

import { Slider } from "../../../src";
import type { Entry } from "../../model";

function Caption(props: { testID?: string; children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text class="text-md-body-sm text-md-on-surface-variant">{props.children}</Text>
    </View>
  );
}

function ContinuousSliderDemo() {
  const value = signal(50);
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">Volume</Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        labeled
        onChange={(next) => value.set(next)}
        accessibilityLabel="Volume"
        testID="demo-slider"
      />
      <Caption testID="demo-slider-caption">Value: {value()}</Caption>
    </View>
  );
}

function DiscreteSliderDemo() {
  const value = signal(30);
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">Brightness</Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        step={10}
        stops
        labeled
        onChange={(next) => value.set(next)}
        accessibilityLabel="Brightness"
        testID="demo-slider-discrete"
      />
      <Caption testID="demo-slider-discrete-caption">
        Value: {value()} — snaps to steps of 10, one stop per grid value.
      </Caption>
    </View>
  );
}

function TrackIconInsetSliderDemo() {
  const value = signal(40);
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">Inset icon</Text>
      <Slider
        value={value()}
        min={0}
        max={100}
        size="m"
        insetIcon="remove"
        onChange={(next) => value.set(next)}
        accessibilityLabel="Inset icon slider"
        testID="demo-slider-track-icon"
      />
      <Caption testID="demo-slider-track-icon-caption">
        Value: {value()} — the inset icon sits inside the active track (sizes M–XL).
      </Caption>
    </View>
  );
}

function RangeSliderDemo() {
  const range = signal<[number, number]>([25, 75]);
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">Price range</Text>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        onChangeRange={(next) => range.set(next)}
        accessibilityLabel="Price range"
        testID="demo-slider-range"
      />
      <Caption testID="demo-slider-range-caption">
        Range: {range()[0]} – {range()[1]}
      </Caption>
    </View>
  );
}

function RangeStepsSliderDemo() {
  const range = signal<[number, number]>([20, 80]);
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">Budget range</Text>
      <Slider
        value={range()[0]}
        value2={range()[1]}
        min={0}
        max={100}
        step={10}
        stops
        onChangeRange={(next) => range.set(next)}
        accessibilityLabel="Budget range"
        testID="demo-slider-range-steps"
      />
      <Caption testID="demo-slider-range-steps-caption">
        Range: {range()[0]} – {range()[1]} — both handles snap to steps of 10.
      </Caption>
    </View>
  );
}

function SizesSliderDemo() {
  const xs = signal(10);
  const s = signal(20);
  const m = signal(30);
  const l = signal(40);
  const xl = signal(50);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-col gap-1">
        <Text class="text-md-label-md text-md-on-surface-variant">XS</Text>
        <Slider
          value={xs()}
          size="xs"
          onChange={(next) => xs.set(next)}
          accessibilityLabel="XS size"
          testID="demo-slider-size-xs"
        />
      </View>
      <View class="flex-col gap-1">
        <Text class="text-md-label-md text-md-on-surface-variant">S</Text>
        <Slider
          value={s()}
          size="s"
          onChange={(next) => s.set(next)}
          accessibilityLabel="S size"
          testID="demo-slider-size-s"
        />
      </View>
      <View class="flex-col gap-1">
        <Text class="text-md-label-md text-md-on-surface-variant">M</Text>
        <Slider
          value={m()}
          size="m"
          onChange={(next) => m.set(next)}
          accessibilityLabel="M size"
          testID="demo-slider-size-m"
        />
      </View>
      <View class="flex-col gap-1">
        <Text class="text-md-label-md text-md-on-surface-variant">L</Text>
        <Slider
          value={l()}
          size="l"
          onChange={(next) => l.set(next)}
          accessibilityLabel="L size"
          testID="demo-slider-size-l"
        />
      </View>
      <View class="flex-col gap-1">
        <Text class="text-md-label-md text-md-on-surface-variant">XL</Text>
        <Slider
          value={xl()}
          size="xl"
          onChange={(next) => xl.set(next)}
          accessibilityLabel="XL size"
          testID="demo-slider-size-xl"
        />
      </View>
      <Caption>All five Expressive size sets render in one example.</Caption>
    </View>
  );
}

export const entry: Entry = {
  id: "sliders",
  section: "components",
  group: "Selection",
  title: "Sliders",
  description: "Sliders let users make selections from a range of values.",
  spec: "components/sliders",
  examples: [
    { id: "continuous", title: "Continuous", source: "catalog", Demo: ContinuousSliderDemo },
    {
      id: "discrete",
      title: "Discrete",
      description: "Snaps to steps along the track.",
      source: "catalog",
      Demo: DiscreteSliderDemo,
    },
    { id: "custom-thumb", title: "Custom thumb", source: "catalog" },
    { id: "custom-track-and-thumb", title: "Custom track and thumb", source: "catalog" },
    {
      id: "track-icon-inset",
      title: "Track icon (inset)",
      description: "An inset icon at the leading end of the track.",
      source: "catalog",
      Demo: TrackIconInsetSliderDemo,
    },
    {
      id: "track-icons-both-ends",
      title: "Track icons at both ends",
      description: "An icon at each end of the track.",
      source: "catalog",
    },
    {
      id: "track-icon-at-thumb",
      title: "Track icon at the thumb",
      description: "An icon riding at the thumb.",
      source: "catalog",
    },
    { id: "centered", title: "Centered", source: "catalog" },
    { id: "range", title: "Range", source: "catalog", Demo: RangeSliderDemo },
    {
      id: "range-with-steps",
      title: "Range with steps",
      source: "catalog",
      Demo: RangeStepsSliderDemo,
    },
    {
      id: "vertical",
      title: "Vertical",
      description: "The slider standing on end.",
      source: "spec",
    },
    {
      id: "vertical-centered",
      title: "Vertical centered",
      description: "A vertical slider whose fill grows from the middle.",
      source: "spec",
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "XS, S, M, L, XL.",
      source: "catalog",
      Demo: SizesSliderDemo,
    },
  ],
};
