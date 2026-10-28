/**
 * MD3 search view for nsh: `SearchView`, the expanded search surface that
 * complements the static `SearchBar` (./search-bar.tsx). Official anchors
 * (fetched live):
 *
 * - Compose package summary — the search family exists as `SearchBar` +
 *   `SearchBarDefaults.InputField(query, onQueryChange, onSearch, expanded,
 *   onExpandedChange, …)` (controlled expand/collapse, search callback) and
 *   the expanded surfaces `ExpandedFullScreenSearchBar` /
 *   `ExpandedDockedSearchBar` / `TopSearchBar` / `AppBarWithSearch` (I/O
 *   2026) driven by `SearchBarState`/`rememberSearchState`.
 * - `ExpandedFullScreenSearchBar` page — "represents a search bar that is
 *   currently expanding or in the expanded state, showing search results…
 *   displayed in a new full-screen dialog"; the results are the trailing
 *   `content: ColumnScope.() -> Unit` slot BELOW the input field.
 * - material-3 catalog §Search — "Search view: Expandable search overlay
 *   with suggestions"; for custom stacks (nsh) "implement search as a
 *   custom component using MD3 shape, color, spacing, and motion tokens".
 *
 * Shape of the API: `open` is CONTROLLED — false renders nothing, true
 * mounts the full-width surface, which animates its own entrance and stays
 * mounted through its exit (Motion below). The caller owns the state and
 * animates nothing; the official collapsed→expanded morph is approximated
 * with a fade+slide (see Approximations). Per the official pattern the APP
 * supplies the results: `results` is caller-rendered and hosted in a
 * `Scroll` below the bar.
 *
 * Look: a 56-pt bar row on the plain `md-surface` — leading back-arrow
 * `IconButton` ("arrow-back" → close; the official expanded search's
 * leading affordance), a transparent single-line input (return key
 * "search", `submitBehavior="submit"` so submitting keeps the focus) and a
 * trailing slot: the caller's `trailing` element when given, else the
 * default clear button (40-pt target) that appears only while the query is
 * non-empty and calls `onChange?.("")`. Below the bar the results `Scroll`
 * fills the rest of the surface.
 *
 * Close paths — every one is routed through ONE `close()` helper that calls
 * `Keyboard.dismiss()` first (so the software keyboard never lingers over
 * the revealed page) and then reports `onOpenChange(false)`:
 * - back arrow (the primary close, per the official expanded search);
 * - Escape, bound via `keymap` ONLY while open, with `when: "always"`
 *   (web.md keyboard semantics:
 *   "Escape leaves a field, closes the dialog, then goes back" — here the
 *   field is the view's own, so Escape closes the surface). The binding is
 *   removed before the effect's next run / on unmount (reactivity.md
 *   §cleanup). The `when` matters: the engine treats every non-typing key
 *   as one the focused input may use (keymap.rs `edits_text`'s catch-all),
 *   so the DEFAULT would not fire while the query input holds focus — and
 *   Escape-while-typing is exactly when the view must close (web.md:
 *   "Escape leaves a field, closes the dialog"). "always" fires wherever
 *   the focus is; while the binding is active the platform consumes the
 *   key (nsh Keymap docs), so the framework's Escape fallback never runs.
 *
 * Submitting (keyboard return) reports `onSubmit(query)` and keeps the view
 * open — collapsing after search is the app's call (the official sample
 * animates its state to collapsed in `onSearch`, but that is sample
 * behavior, not the contract).
 *
 * Focus: the input gets `autoFocus` (fresh mount on every open — the
 * motion-gated `<If>` re-creates the surface) plus an imperative
 * `node.focus()` in an open effect — belt and braces for hosts that race a
 * full-screen layer's mount (jsx-and-components.md §Refs). The imperative
 * pass also covers a re-open that interrupts a still-playing exit, where
 * the surface never unmounted and `autoFocus` cannot re-fire.
 *
 * Motion (expand/collapse): the whole surface — bar row and results as one
 * face — enters with the overlay pairing's fade plus an 8 pt downward
 * settle from the bar that spawned it (translateY −8 → 0, Emphasized
 * Decelerate over medium4/400 ms — typography-and-shape.md §338 "Element
 * enters screen") and exits to the mirror image (Emphasized Accelerate
 * over short4/200 ms, §338 "Element exits permanently"). While `open` the
 * surface stays mounted; only when the exit finishes does it unmount —
 * dialog.tsx's mounted/seq discipline: only the latest exit may report the
 * unmount, and a re-open replays the entrance, interrupting the exit.
 * Motions follow the system reduced-motion setting natively (animation.md).
 *
 * State layer (audit FIX-1b): the bar row carries a hover-only MD3 state
 * layer — an `md-on-surface` 8% tint on an absolute overlay (`duration-150`
 * = DURATION.short3). No focus/pressed tint: focus is already expressed by
 * the native input, and the row itself takes no presses. (The clear button
 * keeps its correct 12% pressed tint.)
 *
 * DOCUMENTED APPROXIMATIONS:
 * - One full-width surface for all window sizes; the official library
 *   splits `ExpandedFullScreenSearchBar` (phones) from
 *   `ExpandedDockedSearchBar` (tablets/large screens).
 * - The expand/collapse is a fade + 8 pt vertical settle (Motion above),
 *   not the official container-transform morph: the real effect scales and
 *   moves the expanded surface out of the collapsed bar's measured frame
 *   (a shared-element transition); nsh motions animate one view's
 *   opacity/transform channels only (animation.md) — no shared-element or
 *   measured-frame morph — so the entrance approximates the DIRECTION
 *   (settling from the bar above) and the pairing, not the geometry.
 * - The leading icon is fixed to the back arrow; the official `InputField`
 *   exposes a `leadingIcon` slot.
 * - No `SearchBarState` / `SearchBarScrollBehavior` machinery — no
 *   hide-on-scroll, no `animateToCollapsed`; the caller drives `open`.
 * - Window insets come from safe-area `env()` classes, not an insets API.
 */

import {
  cleanup,
  createMotion,
  effect,
  Keyboard,
  keymap,
  Scroll,
  signal,
  token,
  View,
} from "nsh";
import type { JSX, YNode } from "nsh";
import { Input } from "nsh/base";
import { IconButton } from "./button";
import { Icon } from "./icon";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export interface SearchViewProps {
  /** Controlled expand state: false renders nothing, true the full-width
   * search surface. Flip it back to false in `onOpenChange` to close. */
  open: boolean;
  /** Called with the next state on every close path (back arrow, Escape).
   * The view animates its own enter/exit; the caller only flips `open`. */
  onOpenChange?: (open: boolean) => void;
  /** The controlled query text. */
  query: string;
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (next: string) => void;
  /** Shown while the query is empty. */
  placeholder?: string;
  /** Results/suggestions below the bar, hosted in a `Scroll` — the app
   * supplies them, per the official expanded-search pattern
   * (`ExpandedFullScreenSearchBar`'s trailing content slot). */
  results?: JSX.Element;
  /** Replaces the default trailing clear button (the official InputField
   * trailingIcon slot) — e.g. a submit action or a more-flexible-icon
   * treatment. Color it against `md-surface` yourself. */
  trailing?: JSX.Element;
  /** Called with the current query when the keyboard's return key fires.
   * The view stays open; collapse in here (via `onOpenChange`) if wanted. */
  onSubmit?: (query: string) => void;
  testID?: string;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
}

/** The surface's enter: fades in while settling 8 pt down from the bar that
 * spawned it — a fade+slide approximation of the official collapsed→expanded
 * container transform (header, Approximations), at the overlay enter
 * pairing (Emphasized Decelerate over medium4/400 ms —
 * typography-and-shape.md §338 "Element enters screen"). */
const SURFACE_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { opacity: [0, 1], translateY: [-8, 0] },
};

/** The exit mirrors the enter — back up toward the bar and out — at the
 * overlay exit pairing (Emphasized Accelerate over short4/200 ms, §338
 * "Element exits permanently"); the unmount waits for it (seq below). */
const SURFACE_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { opacity: [1, 0], translateY: [0, -8] },
};

/** The MD3 expanded search surface: bar row + caller-rendered results. */
export function SearchView(props: SearchViewProps) {
  // Focus handle for the imperative open focus (autoFocus covers the usual
  // path — the surface remounts on every open via the <If> below; the
  // imperative pass also re-focuses a re-open that interrupts an exit, see
  // the header). Assigned inside the mounted SearchSurface.
  let input: YNode | undefined;

  // THE one close path: dismiss the software keyboard, then hand the close
  // to the caller. The back arrow and the Escape binding below both go
  // through here — no close site may call onOpenChange directly.
  const close = () => {
    Keyboard.dismiss();
    props.onOpenChange?.(false);
  };

  // The surface mounts when opened and STAYS mounted until its exit
  // animation finishes (SearchSurface reports back via `onExited`): the
  // unmount decision lives with the motion, so a close always animates out
  // (dialog.tsx's overlay-exit pattern).
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open (web.md semantics, see header); re-bound per
  // open, removed before the next effect run / on unmount. when:"always"
  // so it fires while the query input holds the focus (the default would
  // not — see the header).
  effect(() => {
    if (!props.open) return;
    const unbind = keymap.bind("escape", close, { when: "always" });
    cleanup(unbind);
  });

  // autoFocus can race a full-screen layer's mount on some hosts, so the
  // open transition also focuses the input imperatively.
  effect(() => {
    if (props.open) input?.focus();
  });

  // Branch on state in JSX, not in the body (jsx-and-components.md §Props):
  // closed the view renders nothing; `mounted` (not `open`) gates the
  // surface so the exit animation plays out before the unmount.
  return (
    <If when={mounted()}>
      <SearchSurface
        {...props}
        inputRef={(node) => {
          input = node;
        }}
        onClose={close}
        onExited={() => mounted.set(false)}
      />
    </If>
  );
}

/** Props of the mounted search surface: the view's own plus the focus
 * handle and the unmount report. `{...props}` keeps every prop a getter,
 * so the surface follows `open` reactively (jsx-and-components.md
 * §Spreading props). */
type SearchSurfaceProps = SearchViewProps & {
  inputRef: (node: YNode) => void;
  /** SearchView's one close path (Keyboard.dismiss + onOpenChange(false));
   * the back arrow inside the surface routes through it. */
  onClose: () => void;
  onExited: () => void;
};

/** The search surface: bar row + results under ONE motion — bar and results
 * move as a single face, like the official expanded view (one surface).
 * Mounted fresh per open (SearchView's `<If>` re-creates it), so the
 * `enter` motion — which plays when `createMotion` runs, i.e. when this
 * body runs — animates every opening; a re-open that interrupts an exit
 * replays it from the effect below instead. */
function SearchSurface(props: SearchSurfaceProps) {
  const surface = createMotion({ enter: SURFACE_ENTER });

  // Exit bookkeeping (dialog.tsx): `exiting` marks an exit in flight (a
  // re-open then replays the entrance, interrupting it); `seq` invalidates
  // stale exits — only the LATEST exit may report the unmount, so a
  // late-resolving interrupted exit (superseded by a re-open → close) can
  // never unmount a newly-playing one.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.open) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void surface.play(SURFACE_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await surface.play(SURFACE_EXIT);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  return (
    <View
      testID={props.testID}
      class={
        "absolute inset-0 z-50 flex-col bg-md-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] " +
        (props.class ?? "")
      }
      // The motion binds the surface's opacity + transform; the caller's
      // style merges after and may override (dialog.tsx convention).
      style={[surface.style, props.style]}
    >
      <View
        role="search"
        testID={props.testID != null ? `${props.testID}-bar` : undefined}
        class="group relative h-14 flex-row items-center gap-1 px-2"
      >
        <View
          pointerEvents="none"
          class="absolute inset-0 bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8"
        />
        <IconButton
          icon={<Icon name="arrow-back" size={24} color={token("md-on-surface")} />}
          accessibilityLabel="Back"
          onPress={props.onClose}
          testID={props.testID != null ? `${props.testID}-back` : undefined}
        />
        <Input
          ref={props.inputRef}
          autoFocus
          value={props.query}
          onChange={props.onChange}
          placeholder={props.placeholder}
          returnKeyType="search"
          submitBehavior="submit"
          onSubmit={() => props.onSubmit?.(props.query)}
          testID={props.testID != null ? `${props.testID}-input` : undefined}
          class="min-w-0 flex-1 bg-transparent text-md-body-lg text-md-on-surface placeholder:text-md-on-surface-variant"
          style={typeStyle(TYPESCALE.bodyLg)}
        />
        {props.trailing != null ? (
          <View class="h-10 w-10 shrink-0 items-center justify-center">{props.trailing}</View>
        ) : (
          <If when={props.query !== ""}>
            <View
              role="button"
              accessibilityLabel="Clear search"
              onPress={() => props.onChange?.("")}
              testID={props.testID != null ? `${props.testID}-clear` : undefined}
              class="h-10 w-10 shrink-0 items-center justify-center rounded-md-full hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
              android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
            >
              <Icon name="close" size={22} color={token("md-on-surface-variant")} />
            </View>
          </If>
        )}
      </View>
      <Scroll testID={props.testID != null ? `${props.testID}-results` : undefined} class="flex-1">
        {props.results}
      </Scroll>
    </View>
  );
}
