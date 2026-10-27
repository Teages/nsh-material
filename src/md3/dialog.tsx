/**
 * MD3 dialog for nsh.
 *
 * A modal surface over a 50% scrim (material-catalog §Dialog): the card is
 * `md-surface-container-high` with the extra-large (28) corner, 24 padding
 * and 280pt width, holding an optional leading icon, the headline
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
 * The body (`children`) renders inside a `md-body-md md-on-surface-variant`
 * `<Text>`, so strings and `<Text>` spans both pick the dialog's body style;
 * deeper views in `children` are not supported. Block content — the M3
 * text-field dialog pattern: a form of text fields, switches and the
 * like — goes in the `form` prop instead, rendered as a plain view
 * between the body text and the actions.
 */

import type { JSX } from "nsh";
import { cleanup, effect, Keyboard, keymap, Text, View } from "nsh";
import { Button } from "./button";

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

export function Dialog(props: DialogProps) {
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
    <If when={props.open}>
      <View
        class="absolute inset-0 z-50 justify-center bg-md-scrim/50"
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
          style={props.style}
        >
          {props.icon ? <View class="self-start">{props.icon}</View> : null}
          <Text class="text-md-headline-sm text-md-on-surface">{props.headline}</Text>
          {props.children != null ? (
            <Text class="text-md-body-md text-md-on-surface-variant">{props.children}</Text>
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
    </If>
  );
}
