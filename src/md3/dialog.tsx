/**
 * MD3 dialog for nsh.
 *
 * A modal surface over a 50% scrim (material-catalog §Dialog): the card is
 * `md-surface-container-high` with the extra-large (28) corner, 24 padding
 * and 280pt width — resting at M3 Level 3, the dual key+ambient
 * `ELEVATION.L3` shadow (./tokens; mapping table §276, L3 row "modal
 * dialogs"), applied as a `boxShadow` style — holding an optional leading
 * icon, the headline
 * (`md-headline-sm`), the body and a right-aligned row of text actions —
 * the dismiss action before the confirm one, per MD3 ordering.
 *
 * Place inside the app root or a full-screen container: the overlay
 * positions itself with `absolute inset-0`. Tapping the scrim calls
 * `onDismiss`; taps on the card do not (the card swallows presses with a
 * no-op handler so they never reach the scrim). Every close path — the
 * scrim tap, the dismiss/confirm action presses and Escape — calls
 * `Keyboard.dismiss()` first, so an open software keyboard never lingers
 * over a dismissed dialog.
 *
 * Keyboard: while open, Escape closes the dialog through a `keymap`
 * binding on `"escape"` that takes exactly the scrim-tap path
 * (`Keyboard.dismiss()` then `onDismiss`). The binding passes
 * `when: "always"`: the engine treats every non-typing key as one the
 * focused input may use (keymap.rs `edits_text`'s catch-all), so the
 * DEFAULT would not fire while a form field holds the keyboard focus —
 * and Escape-while-typing is exactly when the dialog must close (web.md:
 * "Escape leaves a field, closes the dialog"). The binding is made in an
 * effect keyed on `open` and unbound by its cleanup, so it exists only
 * while the dialog shows and never double-fires. It also does not fight
 * the framework's own Escape semantics (Escape closes the newest
 * nsh/base Dialog, else pops a stack — web.md §Keyboard): this overlay is
 * an in-tree `View`, not an nsh/base Dialog, and it sits on no stack, so
 * when no binding is active the framework simply has nothing to close;
 * and while the binding IS active the platform consumes the key that
 * fired it (nsh `Keymap` docs), so the fallback never runs on top.
 *
 * Motion (audit overlay-exit fix): while `open` the overlay stays mounted;
 * on a close the scrim fades and the card scales/fades out — the motion.ts
 * overlay pairings (enter: emphasized decelerate + 400 ms, exit:
 * emphasized accelerate + 200 ms; typography-and-shape.md §338) — and only
 * when both finish does the overlay unmount. The surface lives in
 * `DialogOverlay`, mounted fresh per open: `createMotion({ enter })`
 * plays at motion creation, so the entrance replays on every open. A
 * re-open while an exit is still playing replays the entrance
 * (interrupting the exit, per `play`'s "a new one interrupts the one
 * playing"). Motions follow the system reduced-motion setting natively
 * (animation.md).
 *
 * The body (`children`) renders inside a `md-body-md md-on-surface-variant`
 * `<Text>`, so strings and `<Text>` spans both pick the dialog's body style;
 * deeper views in `children` are not supported. Block content — the M3
 * text-field dialog pattern: a form of text fields, switches and the
 * like — goes in the `form` prop instead, rendered as a plain view
 * between the body text and the actions.
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, Keyboard, keymap, signal, Text, View } from "nsh";
import { Button } from "./button";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
import { ELEVATION } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

/** A dialog action button, rendered as a text button. */
export interface DialogAction {
  /** The action's label. */
  label: string;
  /** Called when the action is pressed (close the dialog yourself). */
  onPress: () => void;
}

export interface DialogProps {
  /** Whether the dialog shows. */
  open: boolean;
  /** Called when the scrim is tapped. */
  onDismiss?: () => void;
  /** Leading icon element above the headline (typically `<Icon …/>`). */
  icon?: JSX.Element;
  /** The dialog's title. */
  headline: string;
  /** Body content, rendered inside the body-styled `<Text>`. */
  children?: JSX.Element;
  /** Block content between the body text and the actions — a form: text
   * fields, switches and the like (the M3 text-field dialog pattern).
   * Rendered as a plain view, NOT inside the body `<Text>` (a view in
   * text lays out inline on the text baseline). */
  form?: JSX.Element;
  /** The primary action (rightmost). */
  confirm?: DialogAction;
  /** The cancel action, left of `confirm`. */
  dismiss?: DialogAction;
  testID?: string;
  /** Extra classes for the card, merged after the component's own. */
  class?: string;
  /** Style passthrough for the card. */
  style?: any;
}

/** The card's enter: fades in while growing from 80% (the M3 dialog
 * scale-in), with the enter pairing's timing. */
const CARD_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { opacity: [0, 1], scale: [0.8, 1] },
};

/** The card's exit: the mirror image — shrinks to 90% while fading out
 * (the exit never returns to the enter scale's 80%), with the exit
 * pairing's timing. */
const CARD_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { opacity: [1, 0], scale: [1, 0.9] },
};

export function Dialog(props: DialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (DialogOverlay reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open — the same path as the scrim tap. The binding
  // is scoped to `open` (effect + cleanup unbind on close and on unmount);
  // see the header note for why it cannot double-fire with the framework.
  // when:"always" (see the header): the default would drop Escape while a
  // form field in the dialog holds the keyboard focus — keymap.rs
  // `edits_text` treats every non-typing key, Escape included, as one the
  // focused input may use.
  effect(() => {
    if (!props.open) return;
    const unbind = keymap.bind(
      "escape",
      () => {
        Keyboard.dismiss();
        props.onDismiss?.();
      },
      { when: "always" },
    );
    cleanup(unbind);
  });

  return (
    <If when={mounted()}>
      <DialogOverlay {...props} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** Props of the mounted dialog surface: the dialog's own plus the
 * unmount report. `{...props}` keeps every prop a getter, so the surface
 * follows `open` reactively (jsx-and-components.md §Spreading props). */
type DialogOverlayProps = DialogProps & { onExited: () => void };

/** The dialog surface: scrim + card, each with its own motion. Mounted
 * fresh per open (Dialog's `<If>` re-creates it), so the `enter` motions
 * — which play when `createMotion` runs, i.e. when this body runs —
 * animate every opening. */
function DialogOverlay(props: DialogOverlayProps) {
  // Scrim: fade in/out at the overlay pairings' timing.
  const scrim = createMotion({
    enter: "fadeIn",
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
  });
  const card = createMotion({ enter: CARD_ENTER });

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open then
  // replays the entrances, interrupting it); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount, so a late-resolving
  // interrupted exit (superseded by a re-open → close) can never unmount a
  // newly-playing one.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.open) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void scrim.play("fadeIn", {
          duration: ENTER_OVERLAY.duration,
          easing: ENTER_OVERLAY.easing,
        });
        void card.play(CARD_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await Promise.all([
        scrim.play("fadeOut", {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
        card.play(CARD_EXIT),
      ]);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  return (
    <View
      /* M3 scrim: black @ 32% opacity — androidx material3 ScrimTokens.ContainerOpacity = 0.32f (Scrim.kt ScrimDefaults.color). */
      class="absolute inset-0 z-50 justify-center bg-md-scrim/32"
      style={scrim.style}
      onPress={() => {
        Keyboard.dismiss();
        props.onDismiss?.();
      }}
      testID={props.testID ? `${props.testID}-scrim` : undefined}
      accessibilityLabel={props.headline}
      role="alert"
    >
      <View
        testID={props.testID}
        onPress={() => {}}
        focusable={false}
        class={`w-[280px] flex-col gap-4 self-center rounded-md-xl bg-md-surface-container-high p-6 ${props.class ?? ""}`}
        // Elevation (mapping table §276, L3 row "modal dialogs"): rest =
        // M3 Level 3 (ELEVATION.L3, ./tokens — dual key+ambient shadow).
        style={[{ boxShadow: ELEVATION.L3 }, card.style, props.style]}
      >
          {props.icon ? <View class="self-start">{props.icon}</View> : null}
          <Text class="text-md-headline-sm text-md-on-surface">{props.headline}</Text>
          {props.children != null ? (
            <Text
              class="text-md-body-md text-md-on-surface-variant"
              style={typeStyle(TYPESCALE.bodyMd)}
            >
              {props.children}
            </Text>
          ) : null}
          {props.form != null ? <View class="self-stretch">{props.form}</View> : null}
          {props.dismiss != null || props.confirm != null ? (
            <View class="flex-row justify-end gap-2">
              {props.dismiss != null ? (
                <Button
                  variant="text"
                  size="sm"
                  label={props.dismiss.label}
                  onPress={() => {
                    Keyboard.dismiss();
                    props.dismiss?.onPress();
                  }}
                  testID={props.testID ? `${props.testID}-dismiss` : undefined}
                />
              ) : null}
              {props.confirm != null ? (
                <Button
                  variant="text"
                  size="sm"
                  label={props.confirm.label}
                  onPress={() => {
                    Keyboard.dismiss();
                    props.confirm?.onPress();
                  }}
                  testID={props.testID ? `${props.testID}-confirm` : undefined}
                />
              ) : null}
            </View>
          ) : null}
      </View>
    </View>
  );
}
