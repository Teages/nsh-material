/**
 * `DemoPanel` — one example section of a detail page (§4.2), the successor
 * of the showcase's `DemoSection`.
 *
 * The frame is the example's title (and optional description); the body is
 * either the demo on `surface-container-low` (so demos that paint their own
 * surface tokens still read against the page) or the example-level dashed
 * placeholder. The section itself owns the example's test id
 * (`example-<entry>-<example>`).
 */

import type { Component, JSX } from "nsh";
import { Text, View } from "nsh";

import { ExamplePlaceholder } from "./placeholder";

/** Calls the example's demo. A component is a plain function, so one demo
 * type covers every example and each mounts (and disposes) with its panel. */
function DemoSurface(props: { demo: Component }) {
  return (
    <View class="w-full flex-col gap-4 rounded-md-md bg-md-surface-container-low p-4">
      {props.demo({})}
    </View>
  );
}

export function DemoPanel(props: {
  title: string;
  description?: string;
  /** The example's test id (`example-<entry>-<example>`). */
  testID: string;
  /** The demo; without it the panel is the example-level placeholder. */
  demo?: Component;
  /** The placeholder's test id (`not-implemented-<entry>-<example>`). */
  placeholderID?: string;
  children?: JSX.Element;
}) {
  return (
    <View class="flex-col gap-3" testID={props.testID}>
      <Text class="text-md-title-md text-md-on-surface">{props.title}</Text>
      <If when={props.description}>
        <Text class="text-md-body-sm text-md-on-surface-variant">{props.description}</Text>
      </If>
      <If when={props.demo} else={<ExamplePlaceholder testID={props.placeholderID ?? ""} />}>
        {(demo) => <DemoSurface demo={demo()} />}
      </If>
    </View>
  );
}
