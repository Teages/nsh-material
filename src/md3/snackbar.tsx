/**
 * MD3 snackbar for nsh.
 *
 * A brief confirmation message on an `md-inverse-surface` pill
 * (`rounded-md-xs`, min 48pt tall) anchored near the bottom of the screen,
 * with an optional `md-inverse-primary` action label
 * (material-catalog §Snackbar).
 *
 * Place inside a full-height container with room at the bottom edge (the
 * app root works): the snackbar positions itself with
 * `absolute bottom-4 left-4 right-4`. No scrim — the app stays
 * interactive while the snackbar shows.
 *
 * Auto-dismisses after `duration` ms (default 4000, per the MD3 guidance
 * of 4–10 seconds) by calling `onDismiss`; the timer restarts whenever
 * `open` or `duration` changes and is cleared on close and unmount.
 * Pressing the action calls `onAction` only — call `onDismiss` from your
 * handler if the action should also close the snackbar.
 *
 * Role: `alert` (the closest nsh role to the catalog's suggested
 * `role="status"`).
 *
 * State layer (audit FIX-1b): the action's press feedback is the standard
 * MD3 state layer — an `md-inverse-on-surface` overlay (hover 8%,
 * focus/pressed 12%, `duration-150` = DURATION.short3) replacing the old
 * `active:opacity-80` approximation. Android: native ripple via
 * `android.ripple` (./tokens `rippleColor` — the action's
 * `md-inverse-on-surface` content color at the 12% pressed state-layer
 * alpha); non-Android platforms ignore the `android` bag and keep the
 * state layers.
 *
 * Motion (audit overlay-exit fix): while `open` the snackbar stays
 * mounted; on a close it slides down and fades (slideOutDown + fadeOut) at
 * the motion.ts overlay exit pairing, and only then unmounts. The pill
 * lives in `SnackbarPill`, mounted fresh per open (`createMotion({ enter })`
 * plays at motion creation, so the entrance replays every time); a re-open
 * mid-exit replays the entrance, interrupting the exit. The entrance is
 * the nsh slideInUp+fadeIn combination — the presets are single-channel
 * (slideInUp is unfaded), so the combination is written out with the
 * presets' own 64pt distance and ENTER_TRANSIENT's timing (motion.ts);
 * the exit mirrors it with EXIT_OVERLAY's timing. SnackbarHost's rows
 * share these specs. Motions follow the system reduced-motion setting
 * natively (animation.md).
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, signal, Text, View } from "nsh";
import { ENTER_TRANSIENT, EXIT_OVERLAY } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

/** Snackbar enter: slideInUp + fadeIn combined — up from the presets'
 * 64pt below while fading in, at the transient pairing's timing
 * (motion.ts). Shared with ./snackbar-host's rows. */
export const SNACKBAR_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_TRANSIENT.duration,
  easing: ENTER_TRANSIENT.easing,
  keyframes: [
    { opacity: 0, translateY: 64 },
    { opacity: 1, translateY: 0 },
  ],
};

/** Snackbar exit: slideOutDown + fadeOut combined — dropping 64pt while
 * fading, at the overlay exit pairing's timing (motion.ts). Shared with
 * ./snackbar-host's rows. */
export const SNACKBAR_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: [
    { opacity: 1, translateY: 0 },
    { opacity: 0, translateY: 64 },
  ],
};

export interface SnackbarProps {
  /** Whether the snackbar shows. */
  open: boolean;
  /** The message. */
  message: string;
  /** Label of the optional action button. */
  actionLabel?: string;
  /** Called when the action is pressed. */
  onAction?: () => void;
  /** Called on scrim-less auto-dismiss after `duration` ms. */
  onDismiss?: () => void;
  /** Milliseconds before auto-dismiss (default 4000). */
  duration?: number;
  testID?: string;
  /** Extra classes, merged after the component's own. */
  class?: string;
  /** Style passthrough. */
  style?: any;
}

export function Snackbar(props: SnackbarProps) {
  // The snackbar mounts when opened and STAYS mounted until its pill's
  // exit animation finishes (SnackbarPill reports back via `onExited`).
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  effect(() => {
    if (!props.open) return;
    const id = setTimeout(() => props.onDismiss?.(), props.duration ?? 4000);
    cleanup(() => clearTimeout(id));
  });

  return (
    <If when={mounted()}>
      <SnackbarPill {...props} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** Props of the mounted snackbar pill: the snackbar's own plus the
 * unmount report. `{...props}` keeps every prop a getter. */
type SnackbarPillProps = SnackbarProps & { onExited: () => void };

/** The snackbar pill. Mounted fresh per open (Snackbar's `<If>`
 * re-creates it), so the `enter` motion — which plays when `createMotion`
 * runs, i.e. when this body runs — animates every appearance. */
function SnackbarPill(props: SnackbarPillProps) {
  const pill = createMotion({ enter: SNACKBAR_ENTER });

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight (a
  // re-open then replays the entrance); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.open) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void pill.play(SNACKBAR_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await pill.play(SNACKBAR_EXIT);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  return (
    <View
      role="alert"
      accessibilityLabel={props.message}
      testID={props.testID}
      class={`absolute bottom-4 left-4 right-4 z-50 min-h-12 flex-row items-center gap-2 rounded-md-xs bg-md-inverse-surface px-4 py-3 ${props.class ?? ""}`}
      style={[pill.style, props.style]}
    >
        <Text
          class="flex-1 text-md-body-md text-md-inverse-on-surface"
          style={typeStyle(TYPESCALE.bodyMd)}
        >
          {props.message}
        </Text>
        {props.actionLabel != null ? (
          <View
            role="button"
            hitSlop={8}
            accessibilityLabel={props.actionLabel}
            onPress={() => props.onAction?.()}
            class="group relative"
            testID={props.testID ? `${props.testID}-action` : undefined}
            android={{ ripple: { color: rippleColor("md-inverse-on-surface"), foreground: true } }}
          >
            <View
              pointerEvents="none"
              class="absolute inset-0 bg-md-inverse-on-surface/0 transition-colors duration-150 group-hover:bg-md-inverse-on-surface/8 group-focus:bg-md-inverse-on-surface/12 group-active:bg-md-inverse-on-surface/12"
            />
            <Text class="text-md-label-lg text-md-inverse-primary" style={typeStyle(TYPESCALE.labelLg)}>
              {props.actionLabel}
            </Text>
          </View>
        ) : null}
    </View>
  );
}
