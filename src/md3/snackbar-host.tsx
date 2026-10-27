/**
 * MD3 snackbar host for nsh: a queueing container over the Snackbar
 * visuals, per the Compose `SnackbarHost` / `SnackbarHostState` semantics
 * (material-catalog §Snackbar; docs/expressive-matrix.md fast-follow #11).
 *
 * ## CONTROLLED QUEUE — read before use
 *
 * The host is a **controlled renderer, not a state owner**: it shows
 * `queue[0 .. maxVisible-1]` (oldest first — with `maxVisible > 1` the
 * newest entry lands at the bottom of the stack) and only REPORTS. It
 * never mutates the queue. **Removal is the parent's job:** on a timeout
 * the host calls `onDismiss(id)`; the parent then removes that entry from
 * the `queue` array. If the parent forgets, the entry stays visible
 * forever — the timer fired once and will not refire.
 *
 * ## TIMERS
 *
 * Each visible entry runs its OWN timeout (default 4000 ms from
 * `SnackbarEntry.duration`, per the MD3 guidance of 4–10 s): it starts
 * when the entry first becomes visible (its `<Each>` row mounts), is
 * cleared via effect cleanup when the entry leaves the visible window or
 * the host unmounts, and is NOT restarted by later prop changes — rows
 * are keyed by `id`, so a re-sent entry with the same id keeps its row
 * (and its timer) rather than starting over. Documented timer API:
 * plain `setTimeout` + `clearTimeout`, exactly like ./snackbar.
 *
 * ## ACTION PRESS
 *
 * Pressing an entry's action calls, in order: `Keyboard.dismiss()`, then
 * `onAction(id)`, then `onDismiss(id)` — the action auto-completes the
 * entry (Compose's `showSnackbar` returns `ActionPerformed` and the
 * current snackbar leaves), so the parent can react in `onAction` and
 * remove the entry in `onDismiss`.
 *
 * ## CALLBACK ORDERING GUARANTEE
 *
 * Both report paths (action press and timeout) CAPTURE the entry's id
 * before either callback runs and pass that captured string to both
 * `onAction(id)` and `onDismiss(id)`. A callback that mutates the queue
 * synchronously (e.g. `onAction` replacing the toast with a confirmation
 * entry) therefore cannot retarget the follow-up `onDismiss` at a
 * different entry: the pair of callbacks always names the SAME entry, in
 * that order, exactly once per press (and once per timer fire). The
 * components.test host suite locks this with a fixture whose `onAction`
 * replaces the whole queue mid-press.
 *
 * Entry visuals are identical to ./snackbar: `md-inverse-surface` pill
 * (`rounded-md-xs`, min 48 pt tall) with an `md-inverse-primary` action
 * label, anchored `absolute bottom-4 left-4 right-4` — mount the host
 * inside a full-height container (the app root works). No scrim — the
 * app stays interactive. Each entry carries `role="alert"` with the
 * message as its label (same role choice as ./snackbar).
 */

import { cleanup, effect, Keyboard, Text, untracked, View } from "nsh";

export interface SnackbarEntry {
  /** Stable identity — keys the `<Each>` row and names the entry's testID. */
  id: string;
  /** The message. */
  message: string;
  /** Label of the optional action button. */
  actionLabel?: string;
  /** Milliseconds before auto-dismiss (default 4000). */
  duration?: number;
}

export interface SnackbarHostProps {
  /** The controlled queue, oldest first. The host renders
   * `queue[0 .. maxVisible-1]` and never mutates it — remove dismissed
   * entries yourself in `onDismiss`. */
  queue: SnackbarEntry[];
  /** Called when an entry's timer fires, or right after its action press
   * (see ACTION PRESS above). Remove the entry from `queue` here. */
  onDismiss?: (id: string) => void;
  /** Called when an entry's action is pressed, before `onDismiss(id)`. */
  onAction?: (id: string) => void;
  /** How many entries show at once (default 1; >1 stacks a column, oldest
   * first / newest at the bottom). */
  maxVisible?: number;
  testID?: string;
  /** Extra classes for the anchor, merged after the component's own. */
  class?: string;
  /** Style passthrough for the anchor. */
  style?: any;
}

/** One visible entry: the ./snackbar pill plus its own per-mount timer. */
function SnackbarHostEntry(props: {
  entry: SnackbarEntry;
  onDismiss?: (id: string) => void;
  onAction?: (id: string) => void;
  testID?: string;
}) {
  // One timeout per mounted (visible) entry, per the header's TIMERS
  // contract: starts at mount, cleared on unmount, never restarted. Both
  // fields are captured `untracked` — a payload change (same id, new
  // message/duration) keeps its row and must not reset the clock, and the
  // timeout must fire for the id the timer was started with — so the id is
  // captured as a plain string too (CALLBACK ORDERING GUARANTEE in this
  // file's header): whatever the queue looks like when the timer fires,
  // onDismiss names the entry the timer was started for.
  effect(() => {
    const entry = untracked(() => props.entry);
    const entryId = entry.id;
    const timer = setTimeout(() => props.onDismiss?.(entryId), entry.duration ?? 4000);
    cleanup(() => clearTimeout(timer));
  });

  const pressAction = () => {
    Keyboard.dismiss();
    // Capture FIRST (header, CALLBACK ORDERING GUARANTEE): onAction may
    // mutate the queue synchronously, which must not retarget the
    // follow-up onDismiss at a different entry than the pressed one.
    const entryId = props.entry.id;
    props.onAction?.(entryId);
    props.onDismiss?.(entryId);
  };

  return (
    <View
      role="alert"
      accessibilityLabel={props.entry.message}
      testID={props.testID}
      class="min-h-12 flex-row items-center gap-2 rounded-md-xs bg-md-inverse-surface px-4 py-3"
    >
      <Text class="flex-1 text-md-body-md text-md-inverse-on-surface">{props.entry.message}</Text>
      {props.entry.actionLabel != null ? (
        <View
          role="button"
          hitSlop={8}
          accessibilityLabel={props.entry.actionLabel}
          onPress={pressAction}
          class="active:opacity-80"
          testID={props.testID ? `${props.testID}-action` : undefined}
        >
          <Text class="text-md-label-lg text-md-inverse-primary">{props.entry.actionLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function SnackbarHost(props: SnackbarHostProps) {
  const max = () => Math.max(1, Math.floor(props.maxVisible ?? 1));
  const visible = () => props.queue.slice(0, max());

  return (
    <If when={visible().length > 0}>
      <View
        testID={props.testID}
        class={`absolute bottom-4 left-4 right-4 z-50 flex-col gap-2 ${props.class ?? ""}`}
        style={props.style}
      >
        <Each of={visible()} key={(entry) => entry.id}>
          {(entry) => (
            <SnackbarHostEntry
              entry={entry()}
              onDismiss={props.onDismiss}
              onAction={props.onAction}
              testID={props.testID ? `${props.testID}-item-${entry().id}` : undefined}
            />
          )}
        </Each>
      </View>
    </If>
  );
}
