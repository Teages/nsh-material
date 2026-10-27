/**
 * MD3 menu for nsh: `Menu` (an anchored dropdown panel) + `MenuItem`
 * (a 48pt row with an optional leading icon and, when `selected`, a
 * trailing check — material-catalog §Menu).
 *
 * The caller anchors the menu by wrapping its trigger in a relative view:
 *
 *   <View class="relative">
 *     <Button label="Options" onPress={() => open.set(true)} />
 *     <Menu open={open()} onDismiss={() => open.set(false)}>
 *       <MenuItem label="Edit" icon="edit" onPress={…} />
 *       <MenuItem label="Delete" icon="delete" onPress={…} />
 *     </Menu>
 *   </View>
 *
 * While open, an invisible catcher (64pt beyond the anchor on every side)
 * swallows the taps that miss the menu and calls `onDismiss`; the panel is
 * a later sibling, so it draws — and takes presses — above the catcher.
 * Taps further out are not caught. Selecting an item, tapping the catcher
 * or pressing Escape calls `Keyboard.dismiss()` first, so the software
 * keyboard never lingers over a closed menu.
 *
 * Keyboard: while open, Escape dismisses the menu through a `keymap`
 * binding on `"escape"` taking the same path as the catcher tap
 * (`Keyboard.dismiss()` then `onDismiss`). The binding passes
 * `when: "always"` for consistency with the other overlays: the menu
 * itself has no inputs, but it commonly opens over a surface whose
 * focused input holds the keyboard focus — and the engine treats every
 * non-typing key as one that input may use (keymap.rs `edits_text`'s
 * catch-all), so the DEFAULT would not fire there. The binding is made in an
 * effect keyed on `open` and unbound by its cleanup — active only while
 * the menu shows, never double-firing. It does not fight the framework's
 * own Escape semantics (close the newest nsh/base Dialog, else go back —
 * web.md §Keyboard): this panel is an in-tree `View`, not an nsh/base
 * Dialog, on no stack, so with no binding active the framework has
 * nothing to close; with the binding active the platform consumes the key
 * (nsh `Keymap` docs). When two of our overlays are open at once, the
 * newest binding wins (nsh `Keymap`: "the newest that may fire runs") —
 * the topmost overlay closes first, like stacked dialogs.
 *
 * `align` names the anchor edge the panel hangs from: `"bottom"` (default)
 * hangs BELOW the trigger (a classic dropdown, `top-full mt-2`); `"top"`
 * hangs ABOVE it, anchored to the trigger's top edge (`bottom-full mb-2`).
 */

import type { JSX } from "nsh";
import { cleanup, effect, Keyboard, keymap, Text, token, View } from "nsh";
import type { IconName } from "./icon";
import { Icon } from "./icon";

/** Which edge of the trigger the panel hangs from. */
export type MenuAlign = "top" | "bottom";

export interface MenuProps {
  /** Whether the menu shows. */
  open: boolean;
  /** Called when the area around the menu is tapped. */
  onDismiss?: () => void;
  /** The trigger's edge the panel hangs from (default `"bottom"` = below). */
  align?: MenuAlign;
  /** The `MenuItem`s. */
  children?: JSX.Element;
  testID?: string;
  /** Extra classes for the panel, merged after the component's own. */
  class?: string;
  /** Style passthrough for the panel. */
  style?: any;
}

export function Menu(props: MenuProps) {
  // Escape closes while open — the same path as the catcher tap. Binding
  // is scoped to `open` (effect + cleanup); see the header note for why it
  // cannot double-fire with the framework's own Escape behavior.
  // when:"always" for consistency with the other overlays (the header has
  // the rationale): the menu has no inputs, but it opens over surfaces
  // whose focused input would swallow Escape under the default `when` —
  // keymap.rs `edits_text` treats every non-typing key as one it may use.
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
        class="absolute -inset-16 z-10"
        focusable={false}
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
      />
      <View
        role="menu"
        testID={props.testID}
        class={`absolute left-0 z-20 min-w-[180px] max-w-[280px] overflow-hidden rounded-md-xs bg-md-surface-container py-2 shadow-lg ${
          props.align === "top" ? "bottom-full mb-2" : "top-full mt-2"
        } ${props.class ?? ""}`}
        style={props.style}
      >
        {props.children}
      </View>
    </If>
  );
}

export interface MenuItemProps {
  /** The row's label. */
  label: string;
  /** Optional leading icon (from `IconName`), `md-on-surface-variant`. */
  icon?: IconName;
  onPress?: () => void;
  /** Takes no presses and dims the row. */
  disabled?: boolean;
  /** Shows the row in `md-primary` with a trailing check icon. */
  selected?: boolean;
  testID?: string;
  /** Extra classes, merged after the component's own. */
  class?: string;
  /** Style passthrough. */
  style?: any;
}

export function MenuItem(props: MenuItemProps) {
  return (
    <View
      role="menuitem"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled, selected: props.selected }}
      testID={props.testID}
      disabled={props.disabled}
      onPress={
        props.disabled
          ? undefined
          : () => {
              Keyboard.dismiss();
              props.onPress?.();
            }
      }
      class={`h-12 flex-row items-center gap-3 px-4 active:bg-md-on-surface/8 disabled:opacity-38 ${props.class ?? ""}`}
      style={props.style}
    >
      {props.icon ? (
        <Icon name={props.icon} size={20} color={token("md-on-surface-variant")} />
      ) : null}
      <Text
        class={`flex-1 text-md-label-lg ${
          props.selected ? "text-md-primary" : "text-md-on-surface"
        }`}
      >
        {props.label}
      </Text>
      {props.selected ? (
        <Icon name="check" size={20} color={token("md-primary")} />
      ) : null}
    </View>
  );
}
