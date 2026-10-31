/**
 * MD3 menu for nsh, rebuilt on the token-data architecture (L1 component
 * tokens ./menu-tokens.ts + ./tokens.json → L2 ./theme.ts → this
 * renderer; ./button.tsx is the reference layering, ./navigation-drawer.tsx
 * (R9a) the overlay/motion precedent). `Menu` is the anchored dropdown
 * panel, `MenuItem` its row and `MenuDivider` the anatomy's divider entry.
 * Sources: the hub docs/components/menus/* — the BASELINE set md.comp.menu
 * applied (surface-container container @ level2, extra-small corners, 48dp
 * full-bleed rows — verified against androidx MenuTokens v0_210, which
 * agrees on every applied core row) + the Expressive vertical-menu sets
 * (md.comp.menus standard/vibrant, 213 rows) transcribed-not-applied in
 * the JSON. The color rows' sources live in ./menu-tokens.ts; the non-color
 * sources stay in the JSON. The notes below carry only the renderer's own
 * decisions.
 *
 * ── Anatomy (hub baseline specs + measurements) ────────────────────────
 * A panel (surface-container, extra-small 4dp corners, level-2 elevation
 * shadow, 112dp min / 280dp max width, 8dp vertical content padding,
 * androidx-agreed) holding 48dp item rows: label-large on-surface label,
 * optional leading icon (24dp, on-surface-variant — a NAME is sized +
 * colored by the item, an ELEMENT escapes; the Button contract), the
 * trailing slots (icon + text, the baseline anatomy's trailing entries;
 * trailing text rides the Expressive rows' label-large/on-surface-variant
 * — the baseline publishes none, JSON item.trailingText), and a trailing
 * check on the selected row (filled secondary-container, content
 * on-secondary-container — the deprecated selected rows, androidx-agreed;
 * legacyDelta.selection records the old primary-tint look). A MenuDivider
 * (1dp outline-variant per the deprecated rows' md.comp.divider redirect,
 * 8dp vertical padding, 12dp inset) groups entries.
 *
 * ── Anchoring (legacy API kept; engine limits recorded) ────────────────
 * The caller anchors the panel by wrapping its trigger in a relative view:
 *
 *   <View class="relative">
 *     <Button label="Options" onPress={() => open.set(true)} />
 *     <Menu open={open()} onDismiss={() => open.set(false)}>
 *       <MenuItem label="Edit" icon="edit" onPress={…} />
 *       <MenuItem label="Delete" icon="delete" onPress={…} />
 *     </Menu>
 *   </View>
 *
 * `align` names the anchor edge the panel hangs from: "bottom" (default)
 * hangs BELOW the trigger, "top" ABOVE it, each at the 8dp anchorGap.
 * Androidx positions through a platform popup window (edge-aware,
 * clamps into the window); nsh has no anchor-measurement layer —
 * menu.json notExposed.repositioning records the limit honestly. The
 * panel mounts while `open` and stays mounted through its exit motion
 * (R9a exit bookkeeping), so every close animates and a re-open
 * interrupts the exit and replays the entrance.
 *
 * ── Dismissal (hub a11y: "Tapping Escape or outside of the menu") ──────
 * While open, an invisible catcher (64pt beyond the anchor on every side)
 * swallows the taps that miss the menu and calls `onDismiss`; the panel
 * is a later sibling, so it draws — and takes presses — above the catcher
 * (taps further out reach the page: notExposed.outsidePress — absolute
 * positioning cannot reach a window-wide catcher). Escape dismisses
 * through a `when:"always"` keymap binding scoped to `open` (the default
 * drops Escape while a focused input holds the keyboard; nsh runs only
 * the newest binding, so stacked overlays close topmost first). Every
 * dismissal path — catcher, Escape, item press — runs Keyboard.dismiss()
 * first, so the software keyboard never lingers over a closed menu. Item
 * presses call the item's handler; the caller owns `open` (the legacy
 * contract). There is NO scrim: none exists in any hub set and androidx
 * draws none.
 *
 * ── Single press-feedback strategy (engine-verified, ./ripple header) ──
 * EACH ITEM is its own press host: Android draws the native
 * `android.ripple` (the state-layer color at the pressed alpha:
 * on-surface plain, on-secondary-container on a selected row), every
 * other platform renders the ported ./ripple ink, clipped by the row's
 * own frame and the panel's rounded overflow-hidden corners. Hover/focus
 * are flat state layers on the row itself — state-layer OVERLAY CHILDREN
 * are banned (CONVENTIONS L3); the legacy build's overlay child
 * (audit FIX-1b) is gone. The panel and the catcher draw no ripple
 * (dismiss tappers, the R10a dialog-scrim precedent).
 *
 * ── A11y (hub menus/accessibility.md) ──────────────────────────────────
 * The panel carries role "menu"; items role "menuitem" with
 * accessibilityLabel = label ("the accessibility label should be the same
 * as the menu item text") and accessibilityState {disabled, selected}.
 * Disabled rows keep focusable but take no presses ("Disabled menu items
 * can receive focus but aren't selectable"). Icons are decorative (the
 * Icon draws; no label). Initial focus / arrow-key navigation are the
 * framework's focus machinery (dialog precedent, JSON notExposed).
 *
 * ── Motion ─────────────────────────────────────────────────────────────
 * Neither source tokenizes the baseline menu's transition: the enter
 * fades in while growing from 90% out of the anchor-touching edge
 * (transformOrigin: top for a below-dropdown, bottom for an above one)
 * on ENTER_OVERLAY (emphasized decelerate, 400ms); the exit is the
 * reverse on EXIT_OVERLAY (emphasized accelerate, 200ms) and only then
 * unmounts. The surface lives in MenuSurface, mounted fresh per open, so
 * the entrance replays every time (createMotion plays `enter` at
 * creation). Documented approximations, JSON motion.
 *
 * Compatibility: the public API is a backward-compatible superset of the
 * pre-rebuild one (Menu open/onDismiss/align/children/testID/class/style;
 * MenuItem label/icon/onPress/disabled/selected/testID/class/style) —
 * split-button.tsx and playground/fixtures/library.tsx keep
 * compiling; testIDs unchanged. Additions: MenuDivider,
 * MenuItem.trailingIcon/trailingText, icon slots widened to name|element,
 * menuColors()/menuItemColors() resolvers (the fixture-probe contract).
 * Reactivity: component bodies run once per mount — every reactive read
 * (component token leaves, signals, props on the mounted surface) lives
 * inside a JSX expression or the accessor it calls.
 */

import type { Bounds, JSX } from "nsh";
import { Input } from "nsh/base";
import {
  cleanup,
  context,
  createMotion,
  effect,
  Keyboard,
  keymap,
  platform,
  Scroll,
  signal,
  Text,
  View,
  windowSize,
} from "nsh";

import { Chip } from "../chip";
import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { MENU_TOKENS, type MenuTokenContract, type MenuTokenTree } from "./tokens";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "../../foundation/motion";
import { TextField } from "../text-field";
import { createRipple } from "../../foundation/ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  role,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import menuData from "./tokens.json";

export * from "./tokens";

/** Which edge of the trigger the panel hangs from. */
export type MenuAlign = "top" | "bottom";

/** An item icon slot: a name from ./icon (sized + colored by the item —
 * the spec-true path) or a caller-built element (escape hatch, owns its
 * size and color). */
export type MenuIcon = IconName | JSX.Element;

export interface MenuProps {
  /** Whether the menu shows. */
  open: boolean;
  /** Called when the area around the menu is tapped or Escape pressed. */
  onDismiss?: () => void;
  /** The trigger's edge the panel hangs from (default `"bottom"` = below). */
  align?: MenuAlign;
  /** The `MenuItem`s (and optional `MenuDivider`s). */
  children?: JSX.Element;
  testID?: string;
  /** Extra classes for the panel, merged after the component's own. */
  class?: string;
  /** Style passthrough for the panel. */
  style?: any;
  /** Scrolls the entries once they no longer fit (hub guidelines
   * "Scrolling": "Menus can scroll when all menu items can't display at
   * once … persistent scrollbar"; never use gaps in a scrolling menu).
   * The height cap is `maxHeight` or the androidx-derived
   * `menuMaxHeight(windowSize().height)`. */
  scrollable?: boolean;
  /** Overrides the scrollable height cap (points). Defaults to
   * `menuMaxHeight(windowHeight)` — the androidx MenuVerticalMargin cap. */
  maxHeight?: number;
  /** Reports the panel's real frame (headless geometry evidence). */
  onLayout?: (bounds: Bounds) => void;
}

export interface MenuItemProps {
  /** The row's label. */
  label: string;
  /** Optional leading icon (24dp): a name (colored per the state) or an
   * element (caller owns size and color). */
  icon?: MenuIcon;
  /** Optional trailing icon (the baseline anatomy's trailing slot).
   * A SELECTED row draws its check first, then this. */
  trailingIcon?: MenuIcon;
  /** Optional trailing text (shortcuts, keyboard commands — the anatomy's
   * trailing text; label-large on-surface-variant). */
  trailingText?: string;
  onPress?: () => void;
  /** Takes no presses and dims the row (hub a11y: disabled items receive
   * focus but aren't selectable). */
  disabled?: boolean;
  /** Fills the row with the secondary-container selection and draws the
   * trailing check. */
  selected?: boolean;
  /** A cascading submenu (a list of `MenuItem`s) that opens at this row's
   * side when the row is pressed, hovered or focused. The row draws the
   * 24dp cascading-menu indicator in its trailing slot (the deprecated
   * md.comp.menu.cascading-menu-indicator rows). Selection inside the
   * submenu reports through the submenu items' own handlers — the same
   * contract as the parent menu. */
  submenu?: JSX.Element;
  /** testID for the submenu panel (default `${testID}-submenu`). */
  submenuTestID?: string;
  /** Reports this row's real frame (headless geometry evidence). */
  onLayout?: (bounds: Bounds) => void;
  /** Reports the submenu panel's real frame relative to this row. */
  onSubmenuLayout?: (bounds: Bounds) => void;
  testID?: string;
  /** Extra classes, merged after the component's own. */
  class?: string;
  /** Style passthrough. */
  style?: any;
}

/** A group divider between entries (1dp outline-variant — the deprecated
 * divider rows' md.comp.divider redirect; 8dp vertical padding, 12dp
 * inset to the item content edges). Dividers can't receive focus. */
export interface MenuDividerProps {
  testID?: string;
  /** Extra classes, merged after the component's own. */
  class?: string;
  /** Style passthrough. */
  style?: any;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface MenuData {
  container: {
    elevation: ElevationLevel;
    shape: CornerToken;
    minWidth: number;
    maxWidth: number;
    verticalPadding: number;
    anchorGap: number;
  };
  item: {
    height: number;
    horizontalPadding: number;
    betweenSpace: number;
    iconSize: number;
    label: { typeRole: TypeRole };
    trailingText: { typeRole: TypeRole };
  };
  divider: { height: number; verticalPadding: number; horizontalInset: number };
  submenu: {
    indicator: { size: number; icon: IconName };
    side: "right";
    offset: number;
    shape: CornerToken;
  };
  containerMaxHeight: { verticalMargin: number };
  scrollable: { scrollbar: boolean };
}

const D = menuData as unknown as MenuData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** The androidx-derived scroll cap: the visible window minus the
 * MenuVerticalMargin (48dp) on both sides. androidx's
 * ExposedDropdownMenu.calculateMaxHeight computes the same value from the
 * visible window bounds; nsh has no anchor-bounds/window-bounds API, so
 * the whole window minus the two margins is the safe upper bound. The hub
 * publishes no menu max-height row (only the 112–280dp WIDTH row), so
 * this is recorded as an androidx-sourced engineering constant in
 * Nonetokens.json container.maxHeight. */
export function menuMaxHeight(windowHeight: number): number {
  return Math.max(0, windowHeight - 2 * D.containerMaxHeight.verticalMargin);
}

/** The submenu context: the open CHAIN from the root item to the deepest
 * submenu (focus follows the hovered/focused submenu, hub guidelines
 * "Focus"). Keeping the ancestors on the path is what lets a nested
 * submenu open without unmounting its parent panel. */
interface MenuContextValue {
  /** The open tokens, root first; [] = no submenu open. */
  path: () => readonly unknown[];
  /** Opens `token` below `parent` (null = a root item), keeping the
   * ancestors on the path; a stale parent resets the chain to `token`. */
  openAt: (token: unknown, parent: unknown | null) => void;
  /** Closes every submenu ([]). */
  closeAll: () => void;
}

const MenuContext = context<MenuContextValue>({
  path: () => [],
  openAt: () => {},
  closeAll: () => {},
});

/** The token of the submenu panel a MenuItem sits in (null at the root
 * panel) — a nested item names its parent when it opens its own submenu. */
const SubmenuScope = context<unknown | null>(null);

/** The colors of a menu item for a selection/disabled state, read from the
 * component token tree (md.comp.menu.*). Exported because the headless
 * tests can only read TEXT spans (spanStyle) while the row's fill and its
 * state layers draw on Views — the fixture binds probe Texts to this same
 * resolver; the CDP probe is the visual cross-check (docs/tokens.md
 * verification status). `tokens` is the tree the component bound in its
 * body (never a hidden context read): pure data, so call it inside
 * JSX/computed when it must be reactive. */
export function menuItemColors(
  state: { selected?: boolean; disabled?: boolean },
  tokens: MenuTokenTree,
): {
  /** STATIC: the label field also paints the selected row's check through
   * the Icon's Canvas color. */
  label: string;
  /** STATIC: an Icon paint (leading/trailing icons, the disabled submenu
   * indicator). */
  icon: string;
  /** ANIMATED: the trailing Text's `color` (its only consumer). */
  trailingText: AnimatedColor;
  /** The selection fill; null = the row is transparent (the panel shows
   * through). STATIC: it also feeds the hover/focus `blend(...)` composite. */
  container: string | null;
  /** The state-layer/ink color (the content color of the row's own
   * container — on-surface plain, on-secondary-container selected). STATIC:
   * the `withAlpha` composites and the ripple ink read it. */
  stateLayer: string;
  hover: string;
  focus: string;
  pressed: string;
} {
  const I = tokens.item;
  if (state.disabled) {
    const dim = I.disabled.content();
    return {
      label: dim,
      icon: dim,
      trailingText: dim,
      container: null,
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: I.stateLayer.pressed(),
      hover: I.stateLayer.hover(),
      focus: I.stateLayer.focus(),
      pressed: I.stateLayer.pressed(),
    };
  }
  if (state.selected) {
    return {
      label: I.selected.content(),
      icon: I.selected.content(),
      trailingText: I.selected.content(),
      container: I.selected.container(),
      stateLayer: I.selected.content(),
      hover: I.selected.content(),
      focus: I.selected.content(),
      pressed: I.selected.content(),
    };
  }
  return {
    label: I.label(),
    icon: I.icon(),
    trailingText: I.trailingText(),
    container: null,
    stateLayer: I.stateLayer.hover(),
    hover: I.stateLayer.hover(),
    focus: I.stateLayer.focus(),
    pressed: I.stateLayer.pressed(),
  };
}

/** The panel's colors (the surface, the divider), read from the component
 * token tree. Same evidence boundary as menuItemColors. Both fields are
 * ANIMATED: the panel's and the submenu panel's View `backgroundColor` and
 * the MenuDivider's View `backgroundColor` are their only consumers. */
export function menuColors(tokens: MenuTokenTree): {
  container: AnimatedColor;
  divider: AnimatedColor;
} {
  return {
    container: tokens.container(),
    divider: tokens.divider(),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). */
function renderIconSlot(spec: MenuIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** The panel's enter: fades in while growing from 90%, from the anchor-
 * touching edge (see MenuSurface's transform origin). A documented
 * approximation — no menu transition tokens exist in either source
 * (JSON motion). */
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
  // exit animation finishes (MenuSurface reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open — the same path as the catcher tap. Binding
  // is scoped to `open` (effect + cleanup unbind on close and on unmount).
  // when:"always": the DEFAULT would drop Escape while a surface under the
  // menu holds the keyboard focus — keymap.rs `edits_text` treats every
  // non-typing key as one that input may use (the dialog/drawer/menu
  // overlays all bind the same way). Stacked bindings: nsh runs only the
  // NEWEST per Escape — the topmost overlay closes first.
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
 * report. `{...props}` keeps every prop a getter, so the surface follows
 * `open` reactively (jsx-and-components.md §Spreading props). */
type MenuSurfaceProps = MenuProps & { onExited: () => void };

/** The menu surface: the invisible outside-press catcher plus the panel.
 * Mounted fresh per open (Menu's `<If>` re-creates it), so the panel's
 * `enter` motion — which plays when `createMotion` runs, i.e. when this
 * body runs — animates every opening. */
function MenuSurface(props: MenuSurfaceProps) {
  /** The Menu's own component tokens (md.comp.menu.*), bound to the nearest
   * theme. Bound in the body because a context lookup happens once; the
   * leaves are read inside JSX so theme switches re-resolve. */
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKENS, "menu");
  // Scale about the edge that touches the anchor: a panel hanging BELOW
  // the trigger ("bottom") grows from its top edge; one hanging ABOVE
  // ("top") grows from its bottom edge.
  const origin = () => (props.align === "top" ? "bottom" : "top");
  const panel = createMotion({ enter: PANEL_ENTER });
  // The open cascading submenu (at most one). Submenus are absolutely
  // positioned descendants of their row, so the panel drops its clipping
  // WHILE one is open — otherwise the side panel would be cut off at the
  // parent's edge. Rows keep their own overflow-hidden frames for the ink.
  const submenuPath = signal<readonly unknown[]>([]);
  const menuContext: MenuContextValue = {
    path: () => submenuPath(),
    openAt: (token, parent) => {
      const current = submenuPath();
      const at = parent == null ? -1 : current.indexOf(parent);
      submenuPath.set(at >= 0 ? [...current.slice(0, at + 1), token] : [token]);
    },
    closeAll: () => submenuPath.set([]),
  };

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
      {/* The outside-press catcher (hub a11y dismissal: "Tapping … outside
          of the menu"): an invisible press host 64pt beyond the anchor on
          every side — the farthest a window-wide catcher can reach from
          inside the anchor's relative parent (notExposed.outsidePress).
          No ripple: a dismiss tapper, like the R10a dialog scrim. */}
      <View
        testID={props.testID ? `${props.testID}-catch` : undefined}
        focusable={false}
        onPress={() => {
          Keyboard.dismiss();
          props.onDismiss?.();
        }}
        style={{
          position: "absolute",
          left: -64,
          top: -64,
          right: -64,
          bottom: -64,
          zIndex: 10,
        }}
      />
      {/* The panel: surface-container, extra-small corners, level-2 shadow,
          112–280 wide, 8dp vertical content padding (JSON container). A
          scrolling menu caps its height at the androidx-derived window
          budget and puts the entries in a real Scroll (persistent native
          indicator); submenu panels escape the clip while open. */}
      <MenuContext.Provider value={menuContext}>
        <View
          role="menu"
          testID={props.testID}
          class={props.class}
          onLayout={props.onLayout}
          style={[
            {
              position: "absolute",
              left: 0,
              zIndex: 20,
              minWidth: D.container.minWidth,
              maxWidth: D.container.maxWidth,
              paddingTop: D.container.verticalPadding,
              paddingBottom: D.container.verticalPadding,
              borderRadius: cornerRadius(D.container.shape, D.container.minWidth),
              backgroundColor: tokens.container(),
              ...elevationStyle(D.container.elevation),
              flexDirection: "column",
              alignItems: "stretch",
              overflow: submenuPath().length > 0 ? "visible" : "hidden",
              ...(props.scrollable
                ? { maxHeight: props.maxHeight ?? menuMaxHeight(windowSize().height) }
                : {}),
              ...(props.align === "top"
                ? { bottom: "100%", marginBottom: D.container.anchorGap }
                : { top: "100%", marginTop: D.container.anchorGap }),
            },
            panel.style,
            { transformOrigin: origin() },
            props.style,
          ]}
        >
          {props.scrollable ? (
            <Scroll scrollbar={D.scrollable.scrollbar} style={{ flexShrink: 1 }}>
              {props.children}
            </Scroll>
          ) : (
            props.children
          )}
        </View>
      </MenuContext.Provider>
    </>
  );
}

export function MenuItem(props: MenuItemProps) {
  // Per-row state — the body runs once per mount; rows are static children
  // of the panel (the caller owns them), so the ripple instance and the
  // accessor closures live for the row's lifetime. Colors resolve through
  // the accessors below so selection/disability and theme switches
  // re-resolve inside the JSX.
  const ripple = createRipple();
  /** The Menu's component tokens, bound in this row's body (the tree is
   * shared per scope by useCompTokens, not re-built per row). */
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKENS, "menu");
  const menuCtx = MenuContext();
  const parentToken = SubmenuScope();
  // This row's submenu identity on the menu-wide open path (one CHAIN of
  // open submenus — hub guidelines "Focus: focus follows the current
  // hovered or focused submenu").
  const token = {};
  const submenuOpen = () => menuCtx.path().includes(token);
  const colors = () =>
    menuItemColors({ selected: props.selected, disabled: props.disabled }, tokens);

  /** The flat state-layer composite for hover/focus: a transparent row
   * gets the layer color at the alpha, the selected fill a pre-blended
   * background (theme.blend). */
  const layered = (layerColor: string, alpha: number): string => {
    const c = colors().container;
    return c === null ? withAlpha(layerColor, alpha) : blend(c, layerColor, alpha);
  };

  /** Hover/focus moves the chain's focus: a submenu row opens its panel,
   * every other row closes whatever submenu was open (desktop/web; touch
   * has no hover and opens by press). */
  const focusRow = () => {
    if (props.disabled) return;
    if (props.submenu != null) menuCtx.openAt(token, parentToken);
    else menuCtx.closeAll();
  };

  return (
    <View
      role="menuitem"
      accessibilityLabel={props.label}
      accessibilityState={
        props.disabled || props.selected
          ? {
              ...(props.disabled ? { disabled: true } : {}),
              ...(props.selected ? { selected: true } : {}),
            }
          : undefined
      }
      testID={props.testID}
      disabled={props.disabled}
      onPress={
        props.disabled
          ? undefined
          : () => {
              Keyboard.dismiss();
              if (props.submenu != null) {
                // A cascading row opens/ closes its submenu instead of
                // activating an action (the indicator's contract).
                if (submenuOpen()) menuCtx.closeAll();
                else menuCtx.openAt(token, parentToken);
                return;
              }
              // Any press outside an open submenu closes the chain.
              menuCtx.closeAll();
              props.onPress?.();
            }
      }
      onHoverIn={focusRow}
      onFocus={focusRow}
      onTouchStart={(e) => {
        if (!props.disabled) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!props.disabled) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={(bounds) => {
        ripple.touchProps.onLayout(bounds);
        props.onLayout?.(bounds);
      }}
      android={{
        ripple: {
          // The state-layer color at the pressed alpha: on-surface plain,
          // on-secondary-container on a selected row (JSON item.stateLayers
          // + item.selected).
          color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          position: "relative",
          minHeight: D.item.height,
          flexDirection: "row",
          alignItems: "center",
          columnGap: D.item.betweenSpace,
          paddingLeft: D.item.horizontalPadding,
          paddingRight: D.item.horizontalPadding,
          backgroundColor: colors().container ?? undefined,
          transitionProperty: "backgroundColor",
          ...springTransition(spring("defaultEffects")),
          // The row clips its ink; while ITS submenu is open the frame
          // must not clip the side panel (see the row's trailing panel).
          overflow: submenuOpen() ? "visible" : "hidden",
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layered(colors().hover, STATE_LAYER_OPACITY.hover),
      }}
      focusStyle={{
        backgroundColor: layered(colors().focus, STATE_LAYER_OPACITY.focus),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this row's own frame
          (overflow:hidden above) and the panel's rounded corners; color =
          the state layer's content color. */}
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      {renderIconSlot(props.icon, D.item.iconSize, colors().icon)}
      {/* The label: label-large, on-surface (on-secondary-container
          selected, 38% disabled); single line, truncates. */}
      <Text
        numberOfLines={1}
        style={[typeStyle(D.item.label.typeRole), { color: colors().label, flexShrink: 1 }]}
      >
        {props.label}
      </Text>
      {props.trailingText != null ? (
        <Text
          numberOfLines={1}
          style={[
            typeStyle(D.item.trailingText.typeRole),
            { color: colors().trailingText, flexShrink: 0 },
          ]}
        >
          {props.trailingText}
        </Text>
      ) : null}
      {/* The selected row's trailing check (the legacy affordance, now
          token-colored); an explicit trailingIcon renders after it. */}
      {props.selected ? (
        <Icon name="check" size={D.item.iconSize} color={colors().label} />
      ) : null}
      {renderIconSlot(props.trailingIcon, D.item.iconSize, colors().icon)}
      {/* The cascading-menu indicator (md.comp.menu.cascading-menu-
          indicator.icon.color = on-surface-variant, .size = 24dp; the
          deprecated rows, applied here): trailing chevron on a row whose
          `submenu` slot is set. */}
      {props.submenu != null ? (
        <Icon
          name={D.submenu.indicator.icon}
          size={D.submenu.indicator.size}
          color={props.disabled ? colors().icon : tokens.submenu.indicator()}
        />
      ) : null}
      {/* The submenu surface, at the row's side (left:100% = the row's
          trailing edge, top:0 = the row's top) — hub guidelines: "Submenus
          should open next to the parent menu item without overlapping it".
          The token offset is 0: the panel touches the parent item's edge
          instead of covering it. It paints above the parent panel (z 30)
          and follows the same surface tokens. */}
      {props.submenu != null ? (
        <If when={submenuOpen()}>
          <View
            role="menu"
            testID={props.submenuTestID ?? (props.testID ? `${props.testID}-submenu` : undefined)}
            onLayout={props.onSubmenuLayout}
            style={{
              position: "absolute",
              left: "100%",
              top: 0,
              marginLeft: D.submenu.offset,
              zIndex: 30,
              minWidth: D.container.minWidth,
              maxWidth: D.container.maxWidth,
              paddingTop: D.container.verticalPadding,
              paddingBottom: D.container.verticalPadding,
              borderRadius: cornerRadius(D.submenu.shape, D.container.minWidth),
              backgroundColor: tokens.container(),
              ...elevationStyle(D.container.elevation),
              flexDirection: "column",
              alignItems: "stretch",
              // A nested submenu (chain) must escape this panel too; with
              // none open the panel clips its own selected-row corners.
              overflow: menuCtx.path().length > 0 ? "visible" : "hidden",
            }}
          >
            <SubmenuScope.Provider value={token}>{props.submenu}</SubmenuScope.Provider>
          </View>
        </If>
      ) : null}
    </View>
  );
}

export function MenuDivider(props: MenuDividerProps) {
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKENS, "menu");
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          height: D.divider.height,
          marginTop: D.divider.verticalPadding,
          marginBottom: D.divider.verticalPadding,
          marginLeft: D.divider.horizontalInset,
          marginRight: D.divider.horizontalInset,
          backgroundColor: tokens.divider(),
        },
        props.style,
      ]}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════════
 * Exposed-dropdown and autocomplete fields
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Three field-like triggers over the same anchored Menu:
 *
 * - ExposedDropdown: a READ-ONLY text field showing the current value and
 *   the expand-more trailing icon; pressing it (or focusing its input)
 *   opens the options menu. Hub guidelines Configurations: "A baseline
 *   menu appears when a person interacts with … Text field"; androidx
 *   ExposedDropdownMenuBox is the same field+popup pair.
 * - AutocompleteField: an editable text field whose typing NARROWS the
 *   option list ("A menu can include a text field to filter options…
 *   also known as autocomplete", hub guidelines Filtering). Selecting an
 *   option reports it and closes the menu.
 * - MultiAutocompleteField: the multi-select form ("Multi-select menus
 *   can have many selected items. They stay open until the person
 *   dismisses the menu", hub guidelines Selecting; the selected values
 *   render as input chips with the Chip component's remove affordance).
 *
 * The menu panel reuses Menu/MenuItem, so Escape, the outside-press
 * catcher, selection fills and the disabled rows are the same code path.
 * The editor reports the keyboard boundary: TextField does not forward
 * arrow/Enter keys, so the field's filtering is driven by Input.onChange
 * only; Up/Down/Enter inside the option list remain the framework's focus
 * machinery (Nonetokens.json notExposed.keyboardNavigation) — the tests
 * record that boundary instead of faking a key path.
 */

/** The autocomplete filter: case-insensitive substring, whole list when
 * the query is blank. Pure — pinned by src/menu.test.tsx. */
export function filterMenuOptions(options: readonly string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (q === "") return options.slice();
  return options.filter((option) => option.toLowerCase().includes(q));
}

export interface ExposedDropdownProps {
  /** The field's floating label. */
  label: string;
  /** The committed value shown in the read-only field. */
  value: string;
  /** The options the menu lists. */
  options: readonly string[];
  /** Called with the chosen option. */
  onChange: (value: string) => void;
  disabled?: boolean;
  testID?: string;
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string;
  class?: string;
  style?: any;
}

/** The exposed dropdown: a read-only field + a value menu. */
export function ExposedDropdown(props: ExposedDropdownProps) {
  const open = signal(false);
  /** The menu's own tokens, for the exposed-dropdown field's colors
   * (md.comp.menu.autocomplete.*) — the same group the autocomplete field
   * reads, because both draw the same filled-field anatomy. */
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKENS, "menu");
  const options = () => props.options;
  return (
    <View class={`relative self-stretch ${props.class ?? ""}`} style={props.style}>
      {/* A genuinely read-only field trigger: the framework Input's
          `readonly` channel (website/docs/forms-and-keyboard.md line 183:
          "The user can select and copy the text but not change it") keeps
          the input focusable and selectable while rejecting typing and
          paste. It is NOT simulated with a no-op onChange — the native
          text buffer would keep typed characters when the controlled
          value does not change. The outlined chrome mirrors the
          text-field rows (56dp, 1dp outline, extra-small 4dp corners,
          16dp horizontal padding, bodyLarge input). */}
      <View
        role="combobox"
        accessibilityLabel={props.label}
        testID={props.testID}
        disabled={props.disabled}
        onPress={() => {
          if (!props.disabled) open.set(true);
        }}
        style={{
          position: "relative",
          minHeight: 56,
          flexDirection: "row",
          alignItems: "center",
          columnGap: 12,
          paddingHorizontal: 16,
          borderWidth: 1,
          borderColor: tokens.autocomplete.outline(),
          borderRadius: cornerRadius("extraSmall", 56),
          backgroundColor: tokens.autocomplete.container(),
        }}
      >
        <Text
          style={[
            typeStyle("bodySmall"),
            {
              position: "absolute",
              top: -8,
              left: 12,
              paddingHorizontal: 4,
              backgroundColor: tokens.autocomplete.container(),
              color: tokens.autocomplete.label(),
            },
          ]}
        >
          {props.label}
        </Text>
        <Input
          testID={props.testID != null ? `${props.testID}-input` : undefined}
          value={props.value}
          readonly
          disabled={props.disabled}
          accessibilityLabel={props.label}
          onFocus={() => {
            if (!props.disabled) open.set(true);
          }}
          style={[
            typeStyle("bodyLarge"),
            { flex: 1, color: tokens.autocomplete.input(), selectionColor: tokens.autocomplete.selection() },
          ]}
        />
        <Icon name="expand-more" size={24} color={tokens.autocomplete.label()} />
      </View>
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        testID={props.menuTestID ?? (props.testID ? `${props.testID}-menu` : undefined)}
      >
        <Each of={options()} key={(option) => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              selected={option() === props.value}
              testID={props.testID != null ? `${props.testID}-opt-${index()}` : undefined}
              onPress={() => {
                props.onChange(option());
                open.set(false);
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  );
}

export interface AutocompleteFieldProps {
  /** The field's floating label. */
  label: string;
  /** The field's text — also the filter query (controlled). */
  value: string;
  /** Called with the next text on every edit. */
  onChange: (next: string) => void;
  /** The full option list; the menu narrows it with `filterMenuOptions`. */
  options: readonly string[];
  /** Called with the chosen option (defaults to `onChange`). */
  onSelect?: (option: string) => void;
  /** Placeholder while the field is empty. */
  placeholder?: string;
  disabled?: boolean;
  testID?: string;
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string;
  class?: string;
  style?: any;
}

/** The editable exposed dropdown: typing filters the menu (autocomplete). */
export function AutocompleteField(props: AutocompleteFieldProps) {
  const open = signal(false);
  /** The menu's own tokens, for the exposed-dropdown field's colors
   * (md.comp.menu.autocomplete.*). */
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKENS, "menu");
  const filtered = () => filterMenuOptions(props.options, props.value);
  return (
    <View class={`relative self-stretch ${props.class ?? ""}`} style={props.style}>
      <View
        role="combobox"
        accessibilityLabel={props.label}
        testID={props.testID}
        onPress={() => {
          if (!props.disabled) open.set(true);
        }}
      >
        <TextField
          label={props.label}
          placeholder={props.placeholder}
          value={props.value}
          trailingIcon="expand-more"
          disabled={props.disabled}
          onChange={(next) => {
            props.onChange(next);
            if (!props.disabled) open.set(true);
          }}
          onFocusChange={(focused) => {
            if (focused && !props.disabled) open.set(true);
          }}
          testID={props.testID != null ? `${props.testID}-field` : undefined}
        />
      </View>
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        testID={props.menuTestID ?? (props.testID ? `${props.testID}-menu` : undefined)}
      >
        <Each of={filtered()} key={(option) => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              testID={props.testID != null ? `${props.testID}-opt-${index()}` : undefined}
              onPress={() => {
                if (props.onSelect) props.onSelect(option());
                else props.onChange(option());
                open.set(false);
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  );
}

export interface MultiAutocompleteFieldProps {
  /** The field's floating label. */
  label: string;
  /** The selected values (rendered as removable input chips). */
  values: readonly string[];
  /** Called with the next selection after a toggle or a chip removal. */
  onChange: (next: string[]) => void;
  /** The full option list; the menu narrows it by the typed query. */
  options: readonly string[];
  disabled?: boolean;
  testID?: string;
  /** The menu panel's testID (default `${testID}-menu`). */
  menuTestID?: string;
  class?: string;
  style?: any;
}

/** The multi-select autocomplete: chips for the selection, a filter field,
 * and a menu that toggles entries and stays open (hub guidelines
 * Selecting — multi-select). */
export function MultiAutocompleteField(props: MultiAutocompleteFieldProps) {
  const open = signal(false);
  const query = signal("");
  const filtered = () => filterMenuOptions(props.options, query());
  const toggle = (option: string) => {
    const current = props.values;
    props.onChange(
      current.includes(option)
        ? current.filter((value) => value !== option)
        : [...current, option],
    );
  };
  return (
    <View class={`relative self-stretch ${props.class ?? ""}`} style={props.style}>
      {props.values.length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            columnGap: 8,
            rowGap: 8,
            marginBottom: 8,
          }}
        >
          <Each of={props.values} key={(value) => value}>
            {(value, index) => (
              <Chip
                variant="input"
                selected
                label={value()}
                onDelete={() => toggle(value())}
                disabled={props.disabled}
                testID={props.testID != null ? `${props.testID}-chip-${index()}` : undefined}
              />
            )}
          </Each>
        </View>
      ) : null}
      <View
        role="combobox"
        accessibilityLabel={props.label}
        testID={props.testID}
        onPress={() => {
          if (!props.disabled) open.set(true);
        }}
      >
        <TextField
          label={props.label}
          value={query()}
          trailingIcon="expand-more"
          disabled={props.disabled}
          onChange={(next) => {
            query.set(next);
            if (!props.disabled) open.set(true);
          }}
          onFocusChange={(focused) => {
            if (focused && !props.disabled) open.set(true);
          }}
          testID={props.testID != null ? `${props.testID}-field` : undefined}
        />
      </View>
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        testID={props.menuTestID ?? (props.testID ? `${props.testID}-menu` : undefined)}
      >
        <Each of={filtered()} key={(option) => option}>
          {(option, index) => (
            <MenuItem
              label={option()}
              selected={props.values.includes(option())}
              testID={props.testID != null ? `${props.testID}-opt-${index()}` : undefined}
              onPress={() => toggle(option())}
            />
          )}
        </Each>
      </Menu>
    </View>
  );
}
