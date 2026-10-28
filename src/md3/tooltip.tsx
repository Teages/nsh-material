/**
 * MD3 plain tooltip for nsh — token-stack rebuild (R11b, md.comp.plain-tooltip).
 *
 * A short single-line label on an `md-inverse-surface` pill (corner
 * extra-small, `md-body-sm` in `md-inverse-on-surface`, 24dp min height,
 * 8/4 padding — hub measurements table) anchored 4dp ABOVE the wrapped
 * content (hub placement §Plain tooltips: "positioned directly above the
 * parent element… If there's a visual boundary, like a button, the
 * distance is 4dp"). Data: ./tokens/tooltip.json (hub specs.md 9-row set +
 * the measurements table; androidx PlainTooltipTokens.kt agrees on every
 * applied row and supplies min-width 40 / content padding 8h·4v).
 *
 * ## REVEAL (hub guidelines §Behavior)
 *
 * "To show a tooltip, hover on the parent element on desktop, or tap and
 * hold the element on mobile":
 * - a long press on the wrapper shows the tooltip (touch — and the
 *   pre-rebuild trigger, kept);
 * - a pointer entering the wrapper shows it too (ADDITIVE, desktop —
 *   androidx BasicTooltip mouse Enter→show);
 * - a press that reaches the wrapper hides it again (only when the press
 *   reaches the wrapper — a pressable child, e.g. an `IconButton`,
 *   consumes its own presses).
 *
 * ## TRANSIENT TIMING (1.5 s — hub + androidx)
 *
 * "Both plain and rich tooltips disappear 1.5 seconds after navigating
 * away from the target region" (hub §Behavior; androidx
 * BasicTooltipDefaults.TooltipDuration = 1500L). The timer runs while the
 * tooltip shows AND the pointer is not over the wrapper: on touch it
 * hides 1.5 s after the reveal; on desktop a resting pointer suspends it
 * (the tooltip stays while hovering) and leaving restarts the 1.5 s
 * linger (androidx dismisses on Exit immediately — hub wins, delta
 * recorded). The pre-rebuild 2000 ms is replaced (legacyDelta.timing in
 * the JSON). There is no persistent plain tooltip (no action slot).
 *
 * ## MOTION + A11Y
 *
 * Enter = fadeIn at motion.ts's transient pairing (150 ms), exit = the
 * overlay exit pairing (200 ms) before unmount; neither snapshot
 * publishes tooltip motion tokens (JSON behavior.motion; androidx's
 * FastSpatial-scale+FastEffects-alpha pair is recorded-not-applied — no
 * spring channel in createMotion). The pill takes no touches
 * (`pointerEvents="none"`) and carries the label as its
 * accessibilityLabel. The hub's "Tooltip role" and the live-region
 * announcement are KNOWN FRAMEWORK GAPS (JSON notExposed — nsh has no
 * tooltip AccessibilityRole and no announce primitive; androidx's own
 * snapshot carries the same gap behind TODO b/496338253).
 *
 * The pill keeps its INTRINSIC (content) width and marks the label
 * `whitespace-nowrap`: a plain tooltip is a single-line label (hub
 * guidelines: "Avoid wrapping text to multiple lines"), and a no-wrap
 * text measures at its full single-line width regardless of the available
 * space, so the pill's auto width resolves to the label's width even
 * though nsh measures absolutely-positioned children against the anchor's
 * box (the multi-line rich tooltip needs an explicit fixed width instead
 * — see rich-tooltip.tsx).
 *
 * The wrapper is `relative` and takes the presses/hover that drive the
 * behavior; it has no role of its own (it usually wraps an interactive
 * control that already has one).
 */

import type { JSX, ViewStyle } from "nsh";
import { cleanup, computed, createMotion, effect, signal, Text, View } from "nsh";
import { ENTER_TRANSIENT, EXIT_OVERLAY } from "./motion";
import { cornerRadius, role } from "./theme";
import { TYPESCALE, typeStyle } from "./typography";
import data from "./tokens/tooltip.json";

/** How long a transient tooltip stays up (and how long it lingers after
 * the pointer leaves): androidx TooltipDuration 1500ms + the hub's
 * "disappear 1.5 seconds after navigating away" (JSON
 * behavior.transient.durationMs). */
export const TOOLTIP_TRANSIENT_MS = data.behavior.transient.durationMs as number;

/** The plain tooltip's resolved colors (the test-visible resolver — the
 * headless engine reads no container colors, so probes ride these values;
 * evidence boundary per docs/tokens.md). */
export interface TooltipColors {
  /** md.comp.plain-tooltip.container.color — the pill background. */
  container: string;
  /** supporting-text.color — the label. */
  text: string;
}

/** The plain tooltip's color resolution (call inside JSX or a `computed`
 * — the theme read is reactive). */
export function tooltipColors(): TooltipColors {
  return {
    container: role("inverseSurface"),
    text: role("inverseOnSurface"),
  };
}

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
  // Whether the pointer is over the wrapper (desktop): while it is, the
  // transient timer suspends — the tooltip stays while hovering (hub
  // desktop placement note; androidx Enter-show runs untimed).
  const hovering = signal(false);
  // The pill mounts when shown and STAYS mounted until its fade-out
  // finishes (TooltipPill reports back via `onExited`).
  const mounted = signal(false);
  effect(() => {
    if (visible()) mounted.set(true);
  });
  // Transient auto-hide (header): 1.5 s while shown and not hovered —
  // touch hides after the reveal, a resting pointer suspends, hover-out
  // restarts the linger. `cleanup` clears the timer when the effect
  // re-runs (hide, hover flip) or the component goes away.
  effect(() => {
    if (!visible() || hovering()) return;
    const id = setTimeout(() => visible.set(false), TOOLTIP_TRANSIENT_MS);
    cleanup(() => clearTimeout(id));
  });

  return (
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ""}`}
      style={props.style}
      onLongPress={() => visible.set(true)}
      onHoverIn={() => {
        hovering.set(true);
        // Hub §Behavior: hover shows the tooltip on desktop (androidx
        // mouse Enter→show). Only the ENTER edge reveals — the OUT edge
        // is the linger's, handled by the timer effect above.
        visible.set(true);
      }}
      onHoverOut={() => hovering.set(false)}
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

/** Module statics (theme-independent geometry from the JSON — the lean
 * mount precedent; only colors are reactive): the pill frame minus its
 * background. Height math: 4 + 16 (body-sm line) + 4 = the hub's 24dp. */
const PILL_RADIUS = cornerRadius(
  data.plain.container.shape as Parameters<typeof cornerRadius>[0],
  24,
);
const PILL_FRAME: ViewStyle = {
  minHeight: data.plain.container.minHeight as number,
  minWidth: data.plain.container.minWidth as number,
  paddingLeft: data.plain.container.paddingH as number,
  paddingRight: data.plain.container.paddingH as number,
  paddingTop: data.plain.container.paddingV as number,
  paddingBottom: data.plain.container.paddingV as number,
  borderRadius: PILL_RADIUS,
  // The anchor gap (behavior.positioning.anchorGap): 4dp above the
  // wrapped content (hub placement row + androidx spacing constant).
  marginBottom: data.behavior.positioning.anchorGap as number,
};

/** The tooltip pill. Mounted fresh per show (Tooltip's `<If>` re-creates
 * it), so the `enter` fade — which plays when `createMotion` runs, i.e.
 * when this body runs — animates every appearance. */
function TooltipPill(props: TooltipPillProps) {
  const pill = createMotion({
    enter: "fadeIn",
    duration: ENTER_TRANSIENT.duration,
    easing: ENTER_TRANSIENT.easing,
  });
  const colors = computed(() => tooltipColors());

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
      accessibilityLabel={props.label}
      testID={props.testID ? `${props.testID}-tooltip` : undefined}
      // `whitespace-nowrap` (inherited by the label Text) keeps the
      // single-line label on one line AND makes the pill's intrinsic
      // width resolve to the full label width — see the header note.
      // Colors ride the reactive style (the snackbar pattern — one source
      // of truth), not classes; geometry rides PILL_FRAME (the JSON).
      class="absolute bottom-full z-50 self-center whitespace-nowrap"
      style={[pill.style, PILL_FRAME, { backgroundColor: colors().container }]}
    >
      <Text
        class="text-md-body-sm"
        style={[typeStyle(TYPESCALE.bodySm), { color: colors().text }]}
      >
        {props.label}
      </Text>
    </View>
  );
}
