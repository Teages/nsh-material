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
 * Motion (audit overlay-exit fix): the pill fades in at motion.ts's
 * transient pairing (emphasized decelerate + 150 ms) and fades out at the
 * overlay exit pairing (emphasized accelerate + 200 ms — typography-
 * and-shape.md §338); the unmount waits for the fade. The pill lives in
 * `TooltipPill`, mounted fresh per show (`createMotion({ enter })` plays
 * at motion creation, so the fade-in replays every time); a re-show while
 * a fade-out is still playing replays the fade-in, interrupting it. The
 * auto-hide timer is unchanged — it only flips `visible`; the exit the
 * flip triggers now plays out before the pill unmounts. Motions follow the
 * system reduced-motion setting natively (animation.md).
 *
 * The wrapper is `relative` and takes the presses that drive the behavior;
 * it has no role of its own (it usually wraps an interactive control that
 * already has one).
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, signal, Text, View } from "nsh";
import { ENTER_TRANSIENT, EXIT_OVERLAY } from "./motion";
import { TYPESCALE, typeStyle } from "./typography";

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
  // The pill mounts when shown and STAYS mounted until its fade-out
  // finishes (TooltipPill reports back via `onExited`).
  const mounted = signal(false);
  effect(() => {
    if (visible()) mounted.set(true);
  });
  // Auto-hide 2s after each show; `cleanup` clears the timer when `visible`
  // turns false again or the component goes away. The hide itself plays the
  // pill's exit first — only the flip happens here.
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
      <If when={mounted()}>
        <TooltipPill {...props} shown={visible()} onExited={() => mounted.set(false)} />
      </If>
    </View>
  );
}

/** Props of the mounted tooltip pill: the tooltip's own plus the shown
 * state (a getter — `shown={visible()}` stays reactive) and the unmount
 * report. */
type TooltipPillProps = TooltipProps & { shown: boolean; onExited: () => void };

/** The tooltip pill. Mounted fresh per show (Tooltip's `<If>` re-creates
 * it), so the `enter` fade — which plays when `createMotion` runs, i.e.
 * when this body runs — animates every appearance. */
function TooltipPill(props: TooltipPillProps) {
  const pill = createMotion({
    enter: "fadeIn",
    duration: ENTER_TRANSIENT.duration,
    easing: ENTER_TRANSIENT.easing,
  });

  // Exit bookkeeping (dialog.tsx's): `exiting` marks a fade-out in flight
  // (a re-show then replays the fade-in); `seq` invalidates stale fades —
  // only the LATEST may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.shown) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void pill.play("fadeIn", {
          duration: ENTER_TRANSIENT.duration,
          easing: ENTER_TRANSIENT.easing,
        });
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await pill.play("fadeOut", {
        duration: EXIT_OVERLAY.duration,
        easing: EXIT_OVERLAY.easing,
      });
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown) props.onExited();
    })();
  });

  return (
    <View
      pointerEvents="none"
      testID={props.testID ? `${props.testID}-tooltip` : undefined}
      // `whitespace-nowrap` (inherited by the label Text) keeps the
      // single-line label on one line AND makes the pill's intrinsic
      // width resolve to the full label width — see the header note.
      class="absolute bottom-full z-50 mb-2 self-center whitespace-nowrap rounded-md-xs bg-md-inverse-surface px-2 py-1"
      style={pill.style}
    >
      <Text
        class="text-md-body-sm text-md-inverse-on-surface"
        style={typeStyle(TYPESCALE.bodySm)}
      >
        {props.label}
      </Text>
    </View>
  );
}
