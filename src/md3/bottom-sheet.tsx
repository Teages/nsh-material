/**
 * MD3 modal bottom sheet for nsh.
 *
 * A `md-surface-container-low` surface over a 50% scrim, docked to the
 * bottom edge with the large (16) corner on its top corners and a 32×4
 * drag handle. The sheet animates in with the default spatial spring
 * (translating up from 400pt below its resting place).
 *
 * Place inside the app root or a full-screen container: the scrim
 * positions itself with `absolute inset-0`, the sheet with
 * `absolute bottom-0 left-0 right-0`. Tapping the scrim calls
 * `onDismiss` — after `Keyboard.dismiss()`, so an open software keyboard
 * never lingers over a dismissed sheet; the sheet is the scrim's sibling,
 * so taps on it never do.
 *
 * Keyboard: while open, Escape dismisses the sheet through a `keymap`
 * binding on `"escape"` taking the same path as the scrim tap
 * (`Keyboard.dismiss()` then `onDismiss`). The binding passes
 * `when: "always"` — the engine treats every non-typing key as one the
 * focused input may use (keymap.rs `edits_text`'s catch-all), so the
 * DEFAULT would not fire while a focused input (say, a text field in the
 * sheet's content) holds the keyboard focus — and Escape-while-typing is
 * exactly when the sheet must close. The binding is made in an
 * effect keyed on `open` and unbound by its cleanup — active only while
 * the sheet shows, never double-firing. It does not fight the framework's
 * own Escape semantics (close the newest nsh/base Dialog, else go back —
 * web.md §Keyboard): this overlay is an in-tree `View`, not an nsh/base
 * Dialog, on no stack, so with no binding active the framework has
 * nothing to close; with the binding active the platform consumes the key
 * (nsh `Keymap` docs).
 *
 * Deviation from the plan: the exit is not animated. The sheet unmounts
 * with its `<If when={open}>` the moment `open` turns false, so an exit
 * animation would need a delayed unmount; only the entrance animates.
 *
 * `children` render directly inside the sheet (below the handle); give
 * them your own `<Scroll>` when the content may exceed the 80%-height cap.
 */

import type { JSX } from "nsh";
import { cleanup, createAnimatedValue, effect, Keyboard, keymap, View } from "nsh";
import { SPRING_DEFAULT_SPATIAL } from "./motion";

/** Where the sheet rests before its entrance, in points below the bottom edge. */
const OFFSCREEN = 400;

export interface BottomSheetProps {
  /** Whether the sheet shows. */
  open: boolean;
  /** Called when the scrim is tapped. */
  onDismiss?: () => void;
  /** The sheet's content, laid out below the drag handle. */
  children?: JSX.Element;
  testID?: string;
  /** Extra classes for the sheet, merged after the component's own. */
  class?: string;
  /** Style passthrough for the sheet. */
  style?: any;
}

export function BottomSheet(props: BottomSheetProps) {
  const y = createAnimatedValue(OFFSCREEN);

  // Escape closes while open — the same path as the scrim tap. Binding is
  // scoped to `open` (effect + cleanup); see the header note for why it
  // cannot double-fire with the framework's own Escape behavior.
  // when:"always" (see the header): the default would drop Escape while a
  // focused input holds the keyboard focus — keymap.rs `edits_text`
  // treats every non-typing key, Escape included, as one it may use.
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

  // The sheet enters from below whenever it opens; while closed it parks
  // off-screen so the next open starts the spring from the bottom again.
  effect(() => {
    if (props.open) {
      y.set(OFFSCREEN);
      y.spring(0, SPRING_DEFAULT_SPATIAL);
    } else {
      y.set(OFFSCREEN);
    }
  });

  return (
    <If when={props.open}>
      <View
        class="absolute inset-0 z-50 bg-md-scrim/50"
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
        testID={props.testID ? `${props.testID}-scrim` : undefined}
      />
      <View
        testID={props.testID}
        class={`absolute bottom-0 left-0 right-0 z-50 max-h-[80%] flex-col rounded-t-md-xl bg-md-surface-container-low px-4 pb-8 pt-2 ${props.class ?? ""}`}
        style={[{ transform: [{ translateY: y }] }, props.style]}
      >
        <View class="mb-4 h-1 w-8 self-center rounded-md-full bg-md-on-surface-variant/40" />
        {props.children}
      </View>
    </If>
  );
}
