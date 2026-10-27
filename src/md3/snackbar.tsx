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
 */

import type { JSX } from "nsh";
import { cleanup, effect, Text, View } from "nsh";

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
  effect(() => {
    if (!props.open) return;
    const id = setTimeout(() => props.onDismiss?.(), props.duration ?? 4000);
    cleanup(() => clearTimeout(id));
  });

  return (
    <If when={props.open}>
      <View
        role="alert"
        accessibilityLabel={props.message}
        testID={props.testID}
        class={`absolute bottom-4 left-4 right-4 z-50 min-h-12 flex-row items-center gap-2 rounded-md-xs bg-md-inverse-surface px-4 py-3 ${props.class ?? ""}`}
        style={props.style}
      >
        <Text class="flex-1 text-md-body-md text-md-inverse-on-surface">{props.message}</Text>
        {props.actionLabel != null ? (
          <View
            role="button"
            hitSlop={8}
            accessibilityLabel={props.actionLabel}
            onPress={() => props.onAction?.()}
            class="active:opacity-80"
            testID={props.testID ? `${props.testID}-action` : undefined}
          >
            <Text class="text-md-label-lg text-md-inverse-primary">{props.actionLabel}</Text>
          </View>
        ) : null}
      </View>
    </If>
  );
}
