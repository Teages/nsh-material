/**
 * Shared showcase helpers: the chrome every demo page is built from.
 *
 * - `DemoSection` — a titled, optionally-described card that groups one
 *   component's demos. Children sit on `md-surface-container-low` so demos
 *   using `md-surface*` fills still read against the page.
 * - `Row` — a horizontal, wrapping layout for variant comparisons
 *   (buttons of several sizes, swatches, boxes...).
 *
 * Pages keep the page contract themselves: root `<Scroll class="flex-1">`
 * with an inner `p-4 pb-8 gap-8` column of `DemoSection`s.
 */

import type { JSX } from "nsh";
import { Text, View } from "nsh";

/** A titled group of demos on a low container. */
export function DemoSection(props: {
  title: string;
  description?: string;
  children?: JSX.Element;
}) {
  return (
    <View class="flex-col gap-3">
      <Text class="text-md-title-md text-md-on-surface">{props.title}</Text>
      <If when={props.description}>
        <Text class="text-md-body-sm text-md-on-surface-variant">{props.description}</Text>
      </If>
      <View class="w-full flex-col gap-4 rounded-md-md bg-md-surface-container-low p-4">
        {props.children}
      </View>
    </View>
  );
}

/** A horizontal, wrapping row for variants and small demos. */
export function Row(props: { children?: JSX.Element }) {
  return <View class="flex-row flex-wrap items-center gap-3">{props.children}</View>;
}
