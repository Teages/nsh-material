/**
 * MD3 menu for nsh: `Menu` (an anchored dropdown panel) + `MenuItem`
 * (a 48pt row with an optional leading icon and, when `selected`, a
 * trailing check — material-catalog §Menu).
 *
 * State layer (audit FIX-1b): item feedback is the standard MD3 state layer
 * — an `md-on-surface` tint on an absolute overlay clipped to the row's
 * `rounded-md-xs` (hover 8%, focus/pressed 12%, `duration-150` =
 * DURATION.short3), replacing the old `active:bg-md-on-surface/8`.
 * Android: native ripple via `android.ripple` (./tokens `rippleColor` — the
 * `md-on-surface` content color at the 12% pressed state-layer alpha);
 * non-Android platforms ignore the `android` bag and keep the state
 * layers.
 *
 * Elevation (audit elevation fix, mapping table §276, L2 row "menus"): the
 * panel rests at M3 Level 2 — the dual key+ambient `ELEVATION.L2` shadow
 * (./tokens), applied as a `boxShadow` style, replacing the old `shadow-lg`
 * approximation.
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
 *
 * Motion (audit overlay-exit fix): while `open` the panel stays mounted;
 * on a close it scales/fades out (the reverse of its entrance) and only
 * then unmounts. The transform origin is the panel edge that touches the
 * anchor — the top edge for a `"bottom"`-aligned dropdown, the bottom edge
 * for a `"top"`-aligned one (`transformOrigin` view style, styling.md
 * §Transforms) — so the panel grows out of, and shrinks back into, the
 * trigger. Timing comes from motion.ts's overlay pairings (enter:
 * emphasized decelerate + 400 ms, exit: emphasized accelerate + 200 ms;
 * typography-and-shape.md §338). The surface lives in `MenuSurface`,
 * mounted fresh per open (`createMotion({ enter })` plays at motion
 * creation, so the entrance replays every time); a re-open mid-exit
 * replays the entrance, interrupting the exit. Motions follow the system
 * reduced-motion setting natively (animation.md).
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, Keyboard, keymap, signal, Text, token, View } from "nsh";
import type { IconName } from "./icon";
import { Icon } from "./icon";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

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

/** The panel's enter: fades in while growing from 90%, from the anchor-
 * touching edge (see MenuSurface's transform origin). */
const PANEL_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { opacity: [0, 1], scale: [0.9, 1] },
};

/** The panel's exit: the entrance reversed. */
const PANEL_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { opacity: [1, 0], scale: [1, 0.9] },
};

export function Menu(props: MenuProps) {
  // The panel mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (MenuSurface reports back via `onExited`).
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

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
    <If when={mounted()}>
      <MenuSurface {...props} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** Props of the mounted menu surface: the menu's own plus the unmount
 * report. `{...props}` keeps every prop a getter. */
type MenuSurfaceProps = MenuProps & { onExited: () => void };

/** The menu surface: the invisible catcher plus the panel. Mounted fresh
 * per open (Menu's `<If>` re-creates it), so the panel's `enter` motion —
 * which plays when `createMotion` runs, i.e. when this body runs —
 * animates every opening. */
function MenuSurface(props: MenuSurfaceProps) {
  // Scale about the edge that touches the anchor: a panel hanging BELOW
  // the trigger ("bottom") grows from its top edge; one hanging ABOVE
  // ("top") grows from its bottom edge.
  const origin = () => (props.align === "top" ? "bottom" : "top");
  const panel = createMotion({ enter: PANEL_ENTER });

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
        void panel.play(PANEL_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await panel.play(PANEL_EXIT);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  return (
    <>
      <View
        class="absolute -inset-16 z-10"
        focusable={false}
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
      />
      {/* Shape (audit P1-7): menus use corner `small` (8) — the component
          mapping table (typography-and-shape.md §193) row "Menus → small";
          small = 8 per the corner scale (typography-and-shape.md §167).
          Previously extra-small (4). */}
      <View
        role="menu"
        testID={props.testID}
        class={`absolute left-0 z-20 min-w-[180px] max-w-[280px] overflow-hidden rounded-md-sm bg-md-surface-container py-2 ${
          props.align === "top" ? "bottom-full mb-2" : "top-full mt-2"
        } ${props.class ?? ""}`}
        // M3 Level 2 rest shadow (ELEVATION.L2, ./tokens; mapping table
        // §276, L2 row "menus") — replaces the old `shadow-lg` class.
        style={[{ boxShadow: ELEVATION.L2 }, panel.style, { transformOrigin: origin() }, props.style]}
      >
        {props.children}
      </View>
    </>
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
      class={`group relative h-12 flex-row items-center gap-3 px-4 disabled:opacity-38 ${props.class ?? ""}`}
      style={props.style}
      android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
    >
      <View
        pointerEvents="none"
        class="absolute inset-0 rounded-md-xs bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 group-focus:bg-md-on-surface/12 group-active:bg-md-on-surface/12"
      />
      {props.icon ? (
        <Icon name={props.icon} size={20} color={token("md-on-surface-variant")} />
      ) : null}
      <Text
        class={`flex-1 text-md-label-lg ${
          props.selected ? "text-md-primary" : "text-md-on-surface"
        }`}
        style={typeStyle(TYPESCALE.labelLg)}
      >
        {props.label}
      </Text>
      {props.selected ? (
        <Icon name="check" size={20} color={token("md-primary")} />
      ) : null}
    </View>
  );
}
