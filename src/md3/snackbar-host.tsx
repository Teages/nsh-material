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
 * State layer (audit FIX-1b): the action's press feedback is the standard
 * MD3 state layer — an `md-inverse-on-surface` overlay (hover 8%,
 * focus/pressed 12%, `duration-150` = DURATION.short3), matching
 * ./snackbar and replacing the old `active:opacity-80` approximation.
 *
 * ## MOTION + THE EXITING OVERLAY (audit overlay-exit fix)
 *
 * Entries slide up + fade in (./snackbar's SNACKBAR_ENTER) and, when they
 * leave, slide down + fade out (SNACKBAR_EXIT) BEFORE the row unmounts.
 * The host has no unmount of its own to delay — removal is the parent's
 * queue change — so the host keeps an EXITING OVERLAY: a snapshot map of
 * entries that have left the visible window and are playing their exit.
 * Departures are captured two ways:
 *
 * 1. AT REPORT TIME (the common paths): a timer fire or an action press
 *    snapshots the entry into the overlay BEFORE calling `onDismiss(id)` —
 *    the parent's removal then follows synchronously in the same handler,
 *    so the row never blinks out: it renders straight from the live block
 *    to the exiting block. (If the parent does NOT remove the entry, the
 *    snapshot is inert: exiting rows whose id is still in the visible
 *    window are not rendered — the header's "stays visible forever"
 *    contract stands.)
 * 2. VIA RECONCILIATION (parent-driven changes — the queue cleared, a
 *    maxVisible shrink): an effect diffs the last rendered ids against the
 *    visible window and snapshots the vanished ones. The effect runs after
 *    render, so a parent-driven clear can drop the row for a frame before
 *    its exit begins — report-time capture above covers the host's own
 *    paths frame-perfectly.
 *
 * An exiting row is a FRESH component instance born `departing`: no enter
 * motion, no timer (its 1.2-s-class timer died with the live row — no late
 * onDismiss), and presses are inert. When its exit finishes it reports
 * `onExited(id)` and the host drops the snapshot, unmounting the row. If
 * the id returns to the visible window mid-exit, the snapshot is dropped
 * and the entry remounts as a live row — a fresh enter and a fresh timer,
 * exactly the remove-then-re-add semantics.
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

import { cleanup, createMotion, effect, Keyboard, signal, Text, untracked, View } from "nsh";
import { SNACKBAR_ENTER, SNACKBAR_EXIT } from "./snackbar";
import { TYPESCALE, typeStyle } from "./typography";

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

/** One visible entry: the ./snackbar pill plus its own per-mount timer.
 * An instance is born either LIVE (`departing: false` — enter motion,
 * timer, presses) or DEPARTING (`departing: true` — plays the exit, then
 * reports `onExited`; see MOTION in this file's header). */
function SnackbarHostEntry(props: {
  entry: SnackbarEntry;
  departing: boolean;
  /** Report-time capture: snapshots the entry into the host's exiting
   * overlay before onDismiss runs (LIVE rows only). */
  onDepart?: (entry: SnackbarEntry) => void;
  /** Exit finished: the host drops the snapshot, unmounting this row. */
  onExited?: (id: string) => void;
  onDismiss?: (id: string) => void;
  onAction?: (id: string) => void;
  testID?: string;
}) {
  // LIVE rows enter with the shared snackbar enter spec; DEPARTING rows
  // start at rest (they are already on screen) and only ever exit.
  const pill = createMotion(props.departing ? {} : { enter: SNACKBAR_ENTER });

  // One timeout per mounted LIVE entry, per the header's TIMERS contract:
  // starts at mount, cleared on unmount, never restarted. Both fields are
  // captured `untracked` — a payload change (same id, new message/duration)
  // keeps its row and must not reset the clock, and the timeout must fire
  // for the id the timer was started with — so the id is captured as a
  // plain string too (CALLBACK ORDERING GUARANTEE in this file's header):
  // whatever the queue looks like when the timer fires, onDismiss names the
  // entry the timer was started for. A DEPARTING row runs NO timer: the
  // live row's timer died with it, so a departing exit can never produce a
  // late report (the lifecycle smoke tests lock this).
  effect(() => {
    if (props.departing) return;
    const entry = untracked(() => props.entry);
    const entryId = entry.id;
    const timer = setTimeout(() => {
      props.onDepart?.(entry);
      props.onDismiss?.(entryId);
    }, entry.duration ?? 4000);
    cleanup(() => clearTimeout(timer));
  });

  const pressAction = () => {
    if (props.departing) return; // an exiting row is inert
    Keyboard.dismiss();
    // Capture FIRST (header, CALLBACK ORDERING GUARANTEE): onAction may
    // mutate the queue synchronously, which must not retarget the
    // follow-up onDismiss at a different entry than the pressed one. The
    // departure is snapshotted before either callback so the parent's
    // synchronous removal hands the row straight to its exit.
    const entry = untracked(() => props.entry);
    props.onDepart?.(entry);
    props.onAction?.(entry.id);
    props.onDismiss?.(entry.id);
  };

  // DEPARTING rows play the exit and then ask to be unmounted. The check
  // after the await keeps a snapshot whose id was re-added mid-exit from
  // removing the (already remounted) live row.
  effect(() => {
    if (!props.departing) return;
    const entryId = untracked(() => props.entry).id;
    void (async () => {
      await pill.play(SNACKBAR_EXIT);
      if (props.departing) props.onExited?.(entryId);
    })();
  });

  return (
    <View
      role="alert"
      accessibilityLabel={props.entry.message}
      testID={props.testID}
      class="min-h-12 flex-row items-center gap-2 rounded-md-xs bg-md-inverse-surface px-4 py-3"
      style={pill.style}
    >
      <Text
        class="flex-1 text-md-body-md text-md-inverse-on-surface"
        style={typeStyle(TYPESCALE.bodyMd)}
      >
        {props.entry.message}
      </Text>
      {props.entry.actionLabel != null ? (
        <View
          role="button"
          hitSlop={8}
          accessibilityLabel={props.entry.actionLabel}
          onPress={pressAction}
          class="group relative"
          testID={props.testID ? `${props.testID}-action` : undefined}
        >
          <View
            pointerEvents="none"
            class="absolute inset-0 bg-md-inverse-on-surface/0 transition-colors duration-150 group-hover:bg-md-inverse-on-surface/8 group-focus:bg-md-inverse-on-surface/12 group-active:bg-md-inverse-on-surface/12"
          />
          <Text class="text-md-label-lg text-md-inverse-primary" style={typeStyle(TYPESCALE.labelLg)}>
            {props.entry.actionLabel}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function SnackbarHost(props: SnackbarHostProps) {
  const max = () => Math.max(1, Math.floor(props.maxVisible ?? 1));
  const visible = () => props.queue.slice(0, max());

  // The EXITING OVERLAY (header §MOTION): id → snapshot of entries left
  // the visible window and playing their exit. Captured at report time and
  // by the reconcile effect below; dropped when an exit finishes.
  const exiting = signal(new Map<string, SnackbarEntry>());
  // The ids rendered by the last reconcile pass (plain, untracked mirror).
  const prevRendered = new Map<string, SnackbarEntry>();

  // Reconcile: snapshot parent-driven departures (a cleared queue, a
  // maxVisible shrink) and cancel snapshots whose id returned to the
  // visible window. `exiting` is read untracked — this effect writes it,
  // so tracking it would re-run the write. Runs after render (the header
  // §MOTION: report-time capture is what keeps the host's own paths
  // frame-perfect; this pass is the safety net).
  effect(() => {
    const vis = visible();
    const ids = new Set(vis.map((e) => e.id));
    const current = untracked(() => exiting());
    for (const [id, entry] of prevRendered) {
      if (!ids.has(id) && !current.has(id)) {
        exiting.update((m) => {
          const next = new Map(m);
          next.set(id, entry);
          return next;
        });
      }
    }
    let changed = false;
    const next = new Map(current);
    for (const id of ids) {
      if (next.delete(id)) changed = true;
    }
    if (changed) exiting.set(next);
    prevRendered.clear();
    for (const e of vis) prevRendered.set(e.id, e);
  });

  const dropExited = (id: string) => {
    exiting.update((m) => {
      if (!m.has(id)) return m;
      const next = new Map(m);
      next.delete(id);
      return next;
    });
  };

  const live = () => visible();
  const exitingRows = () => {
    const ids = new Set(visible().map((e) => e.id));
    return [...exiting().values()].filter((e) => !ids.has(e.id));
  };

  return (
    <If when={live().length > 0 || exitingRows().length > 0}>
      <View
        testID={props.testID}
        class={`absolute bottom-4 left-4 right-4 z-50 flex-col gap-2 ${props.class ?? ""}`}
        style={props.style}
      >
        <Each of={live()} key={(entry) => entry.id}>
          {(entry) => (
            <SnackbarHostEntry
              entry={entry()}
              departing={false}
              onDepart={(e) =>
                exiting.update((m) => {
                  const next = new Map(m);
                  next.set(e.id, e);
                  return next;
                })
              }
              onDismiss={props.onDismiss}
              onAction={props.onAction}
              testID={props.testID ? `${props.testID}-item-${entry().id}` : undefined}
            />
          )}
        </Each>
        <Each of={exitingRows()} key={(entry) => entry.id}>
          {(entry) => (
            <SnackbarHostEntry
              entry={entry()}
              departing={true}
              onExited={dropExited}
              testID={props.testID ? `${props.testID}-item-${entry().id}` : undefined}
            />
          )}
        </Each>
      </View>
    </If>
  );
}
