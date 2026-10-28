/**
 * MD3 modal bottom sheet for nsh.
 *
 * A `md-surface-container-low` surface over a 50% scrim, docked to the
 * bottom edge with the large (16) corner on its top corners and a 32×4
 * drag handle. Elevation (audit elevation fix, mapping table §276, L1 row
 * "modal bottom sheet"): the sheet rests at M3 Level 1 — the dual
 * key+ambient `ELEVATION.L1` shadow (./tokens), applied as a `boxShadow`
 * style. The sheet animates in with the default spatial spring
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
 * Motion (audit overlay-exit fix): the sheet enters with the default
 * spatial spring, translating up from 400pt below its resting place, and
 * leaves with the reverse: a timing back to the off-screen park plus a
 * scrim fade, both at the motion.ts overlay exit pairing (emphasized
 * accelerate + 200 ms; typography-and-shape.md §338). The unmount waits
 * for the exit: the surface (SheetSurface, mounted fresh per open —
 * `createMotion({ enter })` plays at motion creation) reports back via
 * `onExited` when its exit finishes. A re-open while an exit is still
 * playing re-springs the sheet up and replays the scrim's fade-in,
 * interrupting the exit. Motions follow the system reduced-motion setting
 * natively (animation.md).
 *
 * `children` render directly inside the sheet (below the handle); give
 * them your own `<Scroll>` when the content may exceed the 80%-height cap.
 */

import type { JSX } from "nsh";
import {
  cleanup,
  createAnimatedValue,
  createMotion,
  effect,
  Keyboard,
  keymap,
  signal,
  View,
} from "nsh";
import { ENTER_OVERLAY, EXIT_OVERLAY, SPRING_DEFAULT_SPATIAL } from "./motion";
import { ELEVATION } from "./tokens";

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

/** The sheet surface's props: the sheet's own plus the animated y (owned
 * by BottomSheet, whose open-effect drives the entrance spring) and the
 * unmount report. `{...props}` keeps the sheet's props reactive getters. */
type SheetSurfaceProps = BottomSheetProps & {
  y: import("nsh").AnimatedValue;
  onExited: () => void;
};

export function BottomSheet(props: BottomSheetProps) {
  const y = createAnimatedValue(OFFSCREEN);
  // The sheet mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (SheetSurface reports back via `onExited`).
  const mounted = signal(false);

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

  // The sheet enters from below whenever it opens: parked off-screen, then
  // sprung up. (No park on close — the exit's timing animation ends at the
  // park position, and a re-open re-parks first anyway.)
  effect(() => {
    if (!props.open) return;
    y.set(OFFSCREEN);
    y.spring(0, SPRING_DEFAULT_SPATIAL);
    mounted.set(true);
  });

  return (
    <If when={mounted()}>
      <SheetSurface {...props} y={y} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** The sheet surface: scrim + docked sheet. Mounted fresh per open
 * (BottomSheet's `<If>` re-creates it), so the scrim's `enter` fade —
 * which plays when `createMotion` runs, i.e. when this body runs —
 * animates every opening. The sheet itself enters by the spring on the
 * passed-in `y` (BottomSheet's open-effect). */
function SheetSurface(props: SheetSurfaceProps) {
  const scrim = createMotion({
    enter: "fadeIn",
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
  });

  // Exit bookkeeping (dialog.tsx's): `exiting` marks an exit in flight
  // (a re-open then replays the scrim's fade-in); `seq` invalidates stale
  // exits — only the LATEST exit may report the unmount. A re-open
  // mid-exit: the open-effect has re-parked and re-sprung `y` (interrupting
  // the exit timing), so only the scrim's fade-in is replayed here.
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
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await Promise.all([
        props.y.timing(OFFSCREEN, {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
        scrim.play("fadeOut", {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
      ]);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  return (
    <>
      <View
        /* M3 scrim: black @ 32% opacity — androidx material3 ScrimTokens.ContainerOpacity = 0.32f (Scrim.kt ScrimDefaults.color). */
        class="absolute inset-0 z-50 bg-md-scrim/32"
        style={scrim.style}
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
        testID={props.testID ? `${props.testID}-scrim` : undefined}
      />
      <View
        testID={props.testID}
        class={`absolute bottom-0 left-0 right-0 z-50 max-h-[80%] flex-col rounded-t-md-xl bg-md-surface-container-low px-4 pb-8 pt-2 ${props.class ?? ""}`}
        // Elevation (mapping table §276, L1 row "modal bottom sheet"): rest
        // = M3 Level 1 (ELEVATION.L1, ./tokens — dual key+ambient shadow).
        style={[{ transform: [{ translateY: props.y }] }, { boxShadow: ELEVATION.L1 }, props.style]}
      >
        <View class="mb-4 h-1 w-8 self-center rounded-md-full bg-md-on-surface-variant/40" />
        {props.children}
      </View>
    </>
  );
}
