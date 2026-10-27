/**
 * MD3 plain tooltip for nsh.
 *
 * A short label in an `md-inverse-surface` pill (`md-body-sm`,
 * `md-inverse-on-surface`, extra-small corner) shown above the wrapped
 * content (material-catalog §Tooltip, plain type — "Short text label").
 *
 * The pill keeps its INTRINSIC (content) width and marks the label
 * `whitespace-nowrap`: a plain tooltip is a single-line label, and a no-wrap
 * text measures at its full single-line width regardless of the available
 * space, so the pill's auto width resolves to the label's width even though
 * nsh measures absolutely-positioned children against the anchor's box (the
 * multi-line rich tooltip needs an explicit `w-[280px]` instead — see
 * rich-tooltip.tsx; a fixed width here would make short labels like
 * "Copy" sit in an oversized pill).
 *
 * Behavior:
 * - a long press (~0.5s) on the wrapper shows the tooltip;
 * - the next press on the wrapper hides it (only when the press reaches
 *   the wrapper — a pressable child, e.g. an `IconButton`, consumes its
 *   own presses, so it hides the tooltip only through the auto-hide);
 * - the tooltip hides itself after 2s (timer cleared on hide, unmount and
 *   on each re-show);
 * - the pill takes no touches (`pointerEvents="none"`).
 *
 * The wrapper is `relative` and takes the presses that drive the behavior;
 * it has no role of its own (it usually wraps an interactive control that
 * already has one).
 */

import type { JSX } from "nsh";
import { cleanup, effect, signal, Text, View } from "nsh";

/** How long the tooltip stays up before hiding itself. */
const AUTO_HIDE_MS = 2000;

export interface TooltipProps {
  /** The tooltip's text. */
  label: string;
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element;
  testID?: string;
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string;
  /** Style passthrough for the wrapper. */
  style?: any;
}

export function Tooltip(props: TooltipProps) {
  const visible = signal(false);
  // Auto-hide 2s after each show; `cleanup` clears the timer when `visible`
  // turns false again or the component goes away.
  effect(() => {
    if (!visible()) return;
    const id = setTimeout(() => visible.set(false), AUTO_HIDE_MS);
    cleanup(() => clearTimeout(id));
  });

  return (
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ""}`}
      style={props.style}
      onLongPress={() => visible.set(true)}
      onPress={() => {
        if (visible()) visible.set(false);
      }}
    >
      {props.children}
      <If when={visible()}>
        <View
          pointerEvents="none"
          testID={props.testID ? `${props.testID}-tooltip` : undefined}
          // `whitespace-nowrap` (inherited by the label Text) keeps the
          // single-line label on one line AND makes the pill's intrinsic
          // width resolve to the full label width — see the header note.
          class="absolute bottom-full z-50 mb-2 self-center whitespace-nowrap rounded-md-xs bg-md-inverse-surface px-2 py-1"
        >
          <Text class="text-md-body-sm text-md-inverse-on-surface">{props.label}</Text>
        </View>
      </If>
    </View>
  );
}
