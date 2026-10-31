/**
 * Test fixture for tests/components/scroll-field/scroll-field.test.tsx — the generic ScrollField
 * (androidx ScrollField.kt) with the three catalog examples: numeric
 * 0..9, hour/minute fields and value+unit fields, plus wrap, disabled and
 * dynamic-value rows. Every caption echoes the component's committed
 * index through its real onValueChange.
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import {
  Button,
  ScrollField,
  scrollFieldColors,
  useCompTokens,
  SCROLL_FIELD_TOKENS,
} from "../../src";
import type { ScrollFieldTokenContract } from "../../src";

function Caption(props: { testID: string; children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  );
}

function WheelApp() {
  const tokens = useCompTokens<ScrollFieldTokenContract>("scroll-field", SCROLL_FIELD_TOKENS);
  const fieldColors = () => scrollFieldColors(tokens);
  const basic = signal(3);
  const wrap = signal(4);
  const hour = signal(9);
  const minute = signal(30);
  const value = signal(5);
  const unit = signal(1);
  const locked = signal(7);
  const dynamic = signal(2);
  const UNITS = ["mg", "g", "kg"] as const;

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-4 p-4">
        <View testID="sf-basic-wrap" class="flex-col gap-2">
          <ScrollField
            testID="sf-basic"
            count={10}
            value={basic()}
            onValueChange={(next) => basic.set(next)}
            width={120}
            accessibilityLabel="Basic value 0 to 9"
          />
          <Caption testID="sf-basic-caption">basic:{basic()}</Caption>
        </View>

        <View testID="sf-wrap-wrap" class="flex-col gap-2">
          <ScrollField
            testID="sf-wrap"
            count={5}
            value={wrap()}
            onValueChange={(next) => wrap.set(next)}
            width={120}
            accessibilityLabel="Wrapping value 0 to 4"
          />
          <Caption testID="sf-wrap-caption">wrap:{wrap()}</Caption>
        </View>

        <View class="flex-row items-start gap-3">
          <ScrollField
            testID="sf-hour"
            count={24}
            value={hour()}
            onValueChange={(next) => hour.set(next)}
            formatItem={(index) => String(index).padStart(2, "0")}
            width={88}
            accessibilityLabel="Hour 0 to 23"
          />
          <View class="pt-12">
            <Text>:</Text>
          </View>
          <ScrollField
            testID="sf-minute"
            count={60}
            value={minute()}
            onValueChange={(next) => minute.set(next)}
            formatItem={(index) => String(index).padStart(2, "0")}
            width={88}
            accessibilityLabel="Minute 0 to 59"
          />
        </View>
        <Caption testID="sf-time-caption">
          {String(hour()).padStart(2, "0")}:{String(minute()).padStart(2, "0")}
        </Caption>

        <View class="flex-row items-start gap-3">
          <ScrollField
            testID="sf-value"
            count={10}
            value={value()}
            onValueChange={(next) => value.set(next)}
            width={88}
            accessibilityLabel="Amount 0 to 9"
          />
          <ScrollField
            testID="sf-unit"
            values={UNITS}
            value={unit()}
            onValueChange={(next) => unit.set(next)}
            width={88}
            accessibilityLabel="Unit"
          />
        </View>
        <Caption testID="sf-unit-caption">
          {value()} {UNITS[unit()] ?? "?"}
        </Caption>

        <ScrollField
          testID="sf-disabled"
          count={10}
          value={locked()}
          onValueChange={(next) => locked.set(next)}
          disabled
          width={120}
          accessibilityLabel="Disabled value"
        />
        <Caption testID="sf-disabled-caption">disabled:{locked()}</Caption>

        <ScrollField
          testID="sf-dynamic"
          count={10}
          value={dynamic()}
          onValueChange={(next) => dynamic.set(next)}
          width={120}
          accessibilityLabel="Dynamic value"
        />
        <Caption testID="sf-dynamic-caption">dynamic:{dynamic()}</Caption>
        <Button
          label="Set 8"
          variant="tonal"
          onPress={() => dynamic.set(8)}
          testID="sf-dynamic-set"
        />
        {/* Color probes: the token resolver's real mounted values (the
            headless API reads text spans only). */}
        <Caption testID="sf-colors">container:{fieldColors().container} content:{fieldColors().content} selected:{fieldColors().selectedContent} disabledContainer:{fieldColors().disabledContainer} disabledContent:{fieldColors().disabledContent}</Caption>
      </View>
    </Scroll>
  );
}

mount(WheelApp);
