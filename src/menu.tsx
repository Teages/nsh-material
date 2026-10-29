/**
 * MD3 menu for nsh, rebuilt on the token-data architecture (L1
 * ./tokens/menu.json → L2 ./theme.ts → this renderer; ./button.tsx is the
 * reference layering, ./navigation-drawer.tsx (R9a) the overlay/motion
 * precedent). `Menu` is the anchored dropdown panel, `MenuItem` its row
 * and `MenuDivider` the anatomy's divider entry. Sources: the hub
 * docs/components/menus/* — the BASELINE set md.comp.menu applied
 * (surface-container container @ level2, extra-small corners, 48dp
 * full-bleed rows — verified against androidx MenuTokens v0_210, which
 * agrees on every applied core row) + the Expressive vertical-menu sets
 * (md.comp.menus standard/vibrant, 213 rows) transcribed-not-applied in
 * the JSON. Every value's source is cited there; the notes below carry
 * only the renderer's own decisions.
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
 * split-button.tsx, fixture.tsx, visual-check.tsx and the overlays
 * showcase keep compiling; testIDs unchanged. Additions: MenuDivider,
 * MenuItem.trailingIcon/trailingText, icon slots widened to name|element,
 * menuColors()/menuItemColors() resolvers (the fixture-probe contract).
 * Reactivity: component bodies run once per mount — every reactive read
 * (role(), signals, props on the mounted surface) lives inside a JSX
 * expression or the accessor it calls.
 */

import type { JSX } from "nsh";
import { cleanup, createMotion, effect, Keyboard, keymap, platform, signal, Text, View } from "nsh";

import { Icon, type IconName } from "./icon";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  type RoleName,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  role,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "./theme";
import menuData from "./tokens/menu.json";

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
    color: RoleName;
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
    label: { color: RoleName; typeRole: TypeRole };
    icon: { color: RoleName };
    trailingText: { color: RoleName; typeRole: TypeRole };
    stateLayers: { hover: RoleName; focus: RoleName; pressed: RoleName };
    selected: { container: RoleName; content: RoleName };
    disabled: { content: RoleName; opacity: number };
  };
  divider: { height: number; color: RoleName; verticalPadding: number; horizontalInset: number };
}

const D = menuData as unknown as MenuData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** The colors of a menu item for a selection/disabled state, resolved
 * through the theme roles. Exported because the headless tests can only
 * read TEXT spans (spanStyle) while the row's fill and its state layers
 * draw on Views — the fixture binds probe Texts to this same resolver;
 * the CDP probe is the visual cross-check (docs/tokens.md verification
 * status). Pure data resolution: call it inside JSX/computed when it must
 * be reactive. */
export function menuItemColors(state: { selected?: boolean; disabled?: boolean }): {
  label: string;
  icon: string;
  trailingText: string;
  /** The selection fill; null = the row is transparent (the panel shows
   * through). */
  container: string | null;
  /** The state-layer/ink color (the content color of the row's own
   * container — on-surface plain, on-secondary-container selected). */
  stateLayer: string;
  hover: string;
  focus: string;
  pressed: string;
} {
  const I = D.item;
  if (state.disabled) {
    const dim = (name: RoleName) => withAlpha(role(name), I.disabled.opacity);
    return {
      label: dim(I.disabled.content),
      icon: dim(I.disabled.content),
      trailingText: dim(I.disabled.content),
      container: null,
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: role(I.stateLayers.pressed),
      hover: role(I.stateLayers.hover),
      focus: role(I.stateLayers.focus),
      pressed: role(I.stateLayers.pressed),
    };
  }
  if (state.selected) {
    return {
      label: role(I.selected.content),
      icon: role(I.selected.content),
      trailingText: role(I.selected.content),
      container: role(I.selected.container),
      stateLayer: role(I.selected.content),
      hover: role(I.selected.content),
      focus: role(I.selected.content),
      pressed: role(I.selected.content),
    };
  }
  return {
    label: role(I.label.color),
    icon: role(I.icon.color),
    trailingText: role(I.trailingText.color),
    container: null,
    stateLayer: role(I.stateLayers.hover),
    hover: role(I.stateLayers.hover),
    focus: role(I.stateLayers.focus),
    pressed: role(I.stateLayers.pressed),
  };
}

/** The panel's colors (the surface, the divider), through the theme roles.
 * Same evidence boundary as menuItemColors. */
export function menuColors(): { container: string; divider: string } {
  return {
    container: role(D.container.color),
    divider: role(D.divider.color),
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
          112–280 wide, 8dp vertical content padding (JSON container). */}
      <View
        role="menu"
        testID={props.testID}
        class={props.class}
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
            backgroundColor: role(D.container.color),
            ...elevationStyle(D.container.elevation),
            flexDirection: "column",
            alignItems: "stretch",
            overflow: "hidden",
            ...(props.align === "top"
              ? { bottom: "100%", marginBottom: D.container.anchorGap }
              : { top: "100%", marginTop: D.container.anchorGap }),
          },
          panel.style,
          { transformOrigin: origin() },
          props.style,
        ]}
      >
        {props.children}
      </View>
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
  const colors = () => menuItemColors({ selected: props.selected, disabled: props.disabled });

  /** The flat state-layer composite for hover/focus: a transparent row
   * gets the layer color at the alpha, the selected fill a pre-blended
   * background (theme.blend). */
  const layered = (layerColor: string, alpha: number): string => {
    const c = colors().container;
    return c === null ? withAlpha(layerColor, alpha) : blend(c, layerColor, alpha);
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
              props.onPress?.();
            }
      }
      onTouchStart={(e) => {
        if (!props.disabled) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!props.disabled) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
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
          minHeight: D.item.height,
          flexDirection: "row",
          alignItems: "center",
          columnGap: D.item.betweenSpace,
          paddingLeft: D.item.horizontalPadding,
          paddingRight: D.item.horizontalPadding,
          backgroundColor: colors().container ?? undefined,
          transitionProperty: "backgroundColor",
          ...springTransition(spring("defaultEffects")),
          overflow: "hidden",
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
    </View>
  );
}

export function MenuDivider(props: MenuDividerProps) {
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
          backgroundColor: role(D.divider.color),
        },
        props.style,
      ]}
    />
  );
}
