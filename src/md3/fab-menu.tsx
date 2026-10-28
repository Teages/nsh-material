/**
 * MD3 Expressive FAB menu for nsh: `FabMenu` — a FAB that expands into a
 * vertical menu of labeled pill items above it (matrix §
 * FloatingActionButtonMenu + ToggleFloatingActionButton).
 *
 * Official Compose counterpart (fetched live from the androidx source,
 * compose/material3/src/commonMain/kotlin/androidx/compose/material3/
 * FloatingActionButtonMenu.kt, all `@ExperimentalMaterial3ExpressiveApi`):
 *
 *   fun FloatingActionButtonMenu(
 *       expanded: Boolean,
 *       button: @Composable () -> Unit,
 *       modifier, horizontalAlignment: Alignment.Horizontal = Alignment.End,
 *       content: FloatingActionButtonMenuScope.() -> Unit)
 *
 *   fun FloatingActionButtonMenuScope.FloatingActionButtonMenuItem(
 *       onClick: () -> Unit, text: @Composable () -> Unit,
 *       icon: @Composable () -> Unit, modifier,
 *       containerColor: Color = MaterialTheme.colorScheme.primaryContainer,
 *       contentColor: Color = contentColorFor(containerColor))
 *
 *   fun ToggleFloatingActionButton(checked: Boolean, onCheckedChange, …)
 *
 * Doc comments, verbatim: the menu's `expanded` "will trigger a staggered
 * animation of the FAB Menu Items"; the toggle FAB's content is "typically
 * an Icon that switches from an Add to a Close sign at 50% checked
 * progress". Internally the official stagger animates the visible item
 * COUNT with a SlowEffects spring while each item expands its width with a
 * FastSpatial spring and its alpha with a FastEffects spring; the toggle
 * FAB drives its progress with FastSpatial.
 *
 * Our mapping (documented approximations):
 * - The anchor is our `Fab` (./fab, all four `fabVariant` colorways; a
 *   `label` turns it into the extended form). Its "add" icon rotates 135°
 *   with SPRING_FAST_SPATIAL (./motion) when open — a plus at 135° reads as
 *   the close sign the official swaps in (the icon itself is procedural and
 *   cannot cross-fade, so rotation is the morph).
 * - The stagger is a per-item ENTRANCE delay: each row fades in
 *   (`EASING_EMPHASIZED_DECELERATE`, short4) and rises
 *   (`SPRING_FAST_SPATIAL`) 40 ms after the previous one
 *   (`Animated.delay` per index). Chosen over `LayoutAnimation`: nsh's
 *   `LayoutAnimation` animates frame changes as a group and cannot delay
 *   per item, while the official effect is explicitly per-item staggered.
 * - Items are 48-pt pill rows (`bg-md-surface-container`, `rounded-md-full`,
 *   icon + `text-md-label-lg` label; NO shadow — the mapping table's only
 *   FAB-menu entry is the close button, at L3, and that is the ./fab
 *   anchor's own `ELEVATION.L3`; official menu items carry no shadow).
 *   DELTA vs the official
 *   default `containerColor = primaryContainer`: the brief's neutral
 *   surface container keeps the pills quieter under the colorful anchor.
 *   State layer (audit FIX-1b): rows show the standard MD3 feedback — an
 *   `md-on-surface` overlay (hover 8%, focus/pressed 12%, `duration-150` =
 *   DURATION.short3) replacing the `active:bg-md-on-surface/8` press tint.
 *   Android: native ripple via `android.ripple` (./tokens `rippleColor` —
 *   the row's `md-on-surface` content color at the 12% pressed state-layer
 *   alpha); non-Android platforms ignore the `android` bag and keep the
 *   state layers.
 * - Rows hang ABOVE the FAB, right-aligned (`items-end`, Compose's default
 *   `horizontalAlignment = Alignment.End`).
 * - NO SCRIM — the official menu has none, and taps outside do not close
 *   it; item presses, a FAB press, or Escape close it. Escape uses a
 *   `keymap` binding scoped to the open state (effect + cleanup — the
 *   menu.tsx "always" pattern); closing dismisses the keyboard first so it
 *   never lingers over the menu.
 * - `open` is CONTROLLED (caller state via `onChange`), matching the
 *   official `expanded` + `onCheckedChange` wiring of the sample, where the
 *   menu and the toggle FAB share one hoisted state.
 *
 * `disabled` FABs never open (and an open state forced by the caller while
 * disabled renders no items). `itemDisabled` rows render at 38% opacity and
 * take no presses.
 */

import { Animated, cleanup, createMotion, effect, Keyboard, keymap, Text, token, View } from "nsh";
import { Fab } from "./fab";
import type { FabVariant } from "./fab";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { DURATION, EASING_EMPHASIZED_DECELERATE, SPRING_FAST_SPATIAL } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

/** Delay between successive item entrances. */
const STAGGER_MS = 40;

/** One FAB menu entry. */
export interface FabMenuItem {
  id: string;
  label: string;
  /** Optional leading icon (`IconName`), drawn in `md-on-surface-variant`. */
  icon?: IconName;
}

export interface FabMenuProps {
  /** The menu's entries, in order (first at the top). */
  items: FabMenuItem[];
  /** Whether the menu is open — CONTROLLED; the FAB press reports
   * `onChange(!open)` instead of mutating internal state. */
  open: boolean;
  /** Open-state requests: FAB toggle, item selection (always `false`), Escape. */
  onChange?: (open: boolean) => void;
  /** Called with a pressed item's id (before the closing `onChange(false)`). */
  onAction?: (id: string) => void;
  /** The anchor FAB's label (turns it into the extended form). */
  label?: string;
  /** Screen-reader label for the anchor FAB, passed through as the inner
   * Fab's `accessibilityLabel`. The icon-only form (no `label`) draws no
   * text, so callers should provide `anchorLabel` — catalog §125 FAB a11y:
   * "Always provide `aria-label` since FABs are icon-only." Unneeded in the
   * extended form, which already shows the visible `label`. */
  anchorLabel?: string;
  /** Anchor FAB colorway (default `"primary"`). */
  fabVariant?: FabVariant;
  /** Disables the anchor FAB; no menu can open. */
  disabled?: boolean;
  /** Rows whose id maps to true render disabled and take no presses. */
  itemDisabled?: (id: string) => boolean;
  /** Test id: the anchor gets `<testID>-fab`, the column `<testID>-menu`,
   * each row `<testID>-item-<id>`. */
  testID?: string;
  /** Extra classes for the wrapper, merged after the component's own. */
  class?: string;
  /** Style passthrough for the wrapper. */
  style?: any;
}

/** Anchor icon color per `fabVariant` — the variant's `on-*` token (fab.tsx's table). */
type FabMenuIconToken =
  | "md-on-primary-container"
  | "md-on-secondary-container"
  | "md-on-tertiary-container"
  | "md-primary";

const FAB_ICON_TOKEN: Record<FabVariant, FabMenuIconToken> = {
  primary: "md-on-primary-container",
  secondary: "md-on-secondary-container",
  tertiary: "md-on-tertiary-container",
  surface: "md-primary",
};

/** A FAB that expands into a vertical menu of pill items above it (see the
 * header for the official counterpart and the approximations). */
export function FabMenu(props: FabMenuProps) {
  // The anchor icon: "add" rotating 135° into a close affordance while
  // open, per the expressive fast spatial spring (split-button's chevron
  // pattern; see header for the official Add→Close swap).
  const icon = createMotion();
  effect(() => {
    Animated.spring(icon.rotate, {
      toValue: props.open ? 135 : 0,
      ...SPRING_FAST_SPATIAL,
    }).start();
  });

  // Escape closes while open — binding scoped to the open state (effect +
  // cleanup; menu.tsx's "always" pattern), keyboard dismissed first.
  effect(() => {
    if (!props.open || props.disabled) return;
    const unbind = keymap.bind("escape", () => {
      Keyboard.dismiss();
      props.onChange?.(false);
    });
    cleanup(unbind);
  });

  return (
    <View
      testID={props.testID}
      class={`relative self-start ${props.class ?? ""}`}
      style={props.style}
    >
      <If when={props.open && !props.disabled}>
        <View
          role="menu"
          testID={props.testID ? `${props.testID}-menu` : undefined}
          class="absolute bottom-full right-0 z-10 mb-3 flex-col items-end gap-2"
        >
          <Each of={props.items} key={(item) => item.id}>
            {(item, index) => (
              <FabMenuItemRow
                item={item()}
                index={index()}
                disabled={props.itemDisabled?.(item().id) ?? false}
                testID={props.testID ? `${props.testID}-item-${item().id}` : undefined}
                onPress={() => {
                  Keyboard.dismiss();
                  props.onAction?.(item().id);
                  props.onChange?.(false);
                }}
              />
            )}
          </Each>
        </View>
      </If>
      <Fab
        variant={props.fabVariant}
        size={props.label != null ? "extended" : "medium"}
        label={props.label}
        // Icon-only anchor needs an accessible name (catalog §125 FAB a11y);
        // extended form has its visible label, anchorLabel is simply unset.
        accessibilityLabel={props.anchorLabel}
        disabled={props.disabled}
        onPress={props.disabled ? undefined : () => props.onChange?.(!props.open)}
        testID={props.testID ? `${props.testID}-fab` : undefined}
        icon={
          <View style={icon.style}>
            <Icon
              name="add"
              size={24}
              color={
                props.disabled
                  ? token("md-on-surface")
                  : token(FAB_ICON_TOKEN[props.fabVariant ?? "primary"])
              }
            />
          </View>
        }
      />
    </View>
  );
}

/** One pill row with its own staggered entrance (mount = open, so the
 * effect plays once; unmount cleanup stops a mid-flight animation). */
function FabMenuItemRow(props: {
  item: FabMenuItem;
  index: number;
  disabled: boolean;
  onPress?: () => void;
  testID?: string;
}) {
  // Fade + rise, delayed by `index * STAGGER_MS` (header §stagger).
  const motion = createMotion({ initial: { opacity: 0, translateY: 12 } });
  effect(() => {
    const enter = Animated.parallel([
      Animated.timing(motion.opacity, {
        toValue: 1,
        duration: DURATION.short4,
        easing: EASING_EMPHASIZED_DECELERATE,
      }),
      Animated.spring(motion.translateY, { toValue: 0, ...SPRING_FAST_SPATIAL }),
    ]);
    const delayed =
      props.index > 0
        ? Animated.sequence([Animated.delay(props.index * STAGGER_MS), enter])
        : enter;
    delayed.start();
    cleanup(() => delayed.stop());
  });

  return (
    <View
      role="menuitem"
      accessibilityLabel={props.item.label}
      accessibilityState={{ disabled: props.disabled }}
      testID={props.testID}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      style={motion.style}
      // No shadow (mapping table §276: FAB-menu items aren't listed; only
      // the close button is, at L3 — and that is the ./fab anchor's shadow).
      class={`group relative h-12 flex-row items-center gap-3 rounded-md-full bg-md-surface-container px-4 ${
        props.disabled ? "opacity-38" : ""
      }`}
      android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
    >
      <View
        pointerEvents="none"
        class="absolute inset-0 rounded-md-full bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 group-focus:bg-md-on-surface/12 group-active:bg-md-on-surface/12"
      />
      {props.item.icon ? (
        <Icon name={props.item.icon} size={20} color={token("md-on-surface-variant")} />
      ) : null}
      <Text class="text-md-label-lg text-md-on-surface" style={typeStyle(TYPESCALE.labelLg)}>
        {props.item.label}
      </Text>
    </View>
  );
}
