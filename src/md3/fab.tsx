/**
 * MD3 Expressive FAB (floating action button) for nsh, rebuilt on the
 * token-data architecture (L1 ./tokens/fab.json + sys.json → L2
 * ./theme.ts; ./button.tsx is the reference implementation this follows).
 *
 * ── Where every value comes from (fab.json cites sources per value) ───
 * - Sizes: small 40 (corner medium 12 — hub-deprecated set, kept for
 *   compat), medium 56 = the hub's REGULAR FAB (corner large 16), large
 *   96 (corner extra-large 28), extended 56 with a label (corner large
 *   16, title-medium label, 16/8/16 spacing). A label on `large` uses
 *   the extended-fab.large metrics (96, headline-small); a label on
 *   small/medium lifts the container to the 56dp extended-fab.small
 *   metrics (the smallest official labeled form — no 40dp extended set
 *   exists).
 * - Colorways: primary/secondary/tertiary map to the hub's DEFAULT
 *   *-container color styles (the API names predate the hub's rename of
 *   primary → primary container); surface is the baseline surface style
 *   (hub: not recommended with expressive FABs). All rest at elevation
 *   level 3 and lift to level 4 ON HOVER — the FAB token sets KEEP the
 *   hover elevation, unlike the button sets where the hub marked it
 *   obsolete; focus/pressed stay at level 3.
 * - State layers: hover 8% / focus 10% / pressed 10% of the content
 *   (on-*) color (md.sys.state.*). The hub FAB sets have NO disabled
 *   rows — disabled uses the md.sys.state defaults (container on-surface
 *   @12%, content @38%, shadow dropped per the Button elevated
 *   precedent). Hub a11y guidance is "Don't disable the FAB" — the prop
 *   stays for callers that need it (fab-menu).
 *
 * ── Single press-feedback strategy (same as Button) ───────────────────
 * nsh applies `activeStyle` on every platform and draws `android.ripple`
 * on Android at the same time, so layering both would double the pressed
 * feedback. Here the PRESSED indication is the ink ripple alone:
 * Android's native `android.ripple` (content color at the pressed
 * state-layer alpha), the ported ./ripple ink everywhere else, clipped
 * by the root's own rounded frame (overflow hidden). hover/focus are
 * flat state-layer blends on the element itself — no overlay children.
 * On top of the ripple the container keeps the previous build's
 * Expressive press squash (scale 0.97, fast spatial spring): the FAB
 * token sets define no pressed shape, so unlike Button there is no
 * corner morph.
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * `icon` accepts an icon NAME (rendered at the size token of the FAB's
 * form, in the colorway's content color — disabled included) or a JSX
 * element (escape hatch: caller owns size and color).
 *
 * ── Deviations from the token data (framework limits, recorded) ───────
 * - The 80dp Expressive medium FAB (md.comp.fab.medium) and the NEW
 *   plain primary/secondary/tertiary color styles have no API slot (the
 *   legacy names own "medium" and "primary/secondary/tertiary"); their
 *   token sets are transcribed in fab.json (notExposed) for the data
 *   migration.
 * - The previous build applied elevation level 1 to the whole surface
 *   colorway; the hub's surface container.elevation is level 3 (level 1
 *   is the OPTIONAL lowered variant, not exposed) — the hub value is
 *   applied, delta recorded in fab.json.
 * - The hover L3→L4 elevation bump animates as a CSS box-shadow
 *   transition approximating the fast.effects spring (springTransition,
 *   ./theme.ts documents the math).
 * - Extended FABs may officially omit the icon; the API keeps `icon`
 *   required for backward compatibility.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (the body runs once per mount) — size/variant/label resolution
 * therefore lives in `computed`s (fab-menu flips size with its label
 * dynamically), and every role() read sits inside a JSX expression.
 */

import type { JSX } from "nsh";
import { Animated, computed, createMotion } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "./icon";
import { SPRING_FAST_SPATIAL } from "./motion";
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
  hitSlopForTarget,
  role,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "./theme";

import fabData from "./tokens/fab.json";

export type FabVariant = "primary" | "secondary" | "tertiary" | "surface";
export type FabSize = "small" | "medium" | "large" | "extended";
/** An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color). */
export type FabIcon = IconName | JSX.Element;

export interface FabProps {
  /** Container emphasis: "primary" (default), "secondary", "tertiary",
   * "surface" — the hub's *-container color styles and the baseline
   * surface style (see fab.json apiMapping; the plain primary/secondary/
   * tertiary color styles are not exposed). */
  variant?: FabVariant;
  /** "small" (40), "medium" (56, default), "large" (96) icon-only forms;
   * "extended" (56 + label). A `label` renders the extended form of the
   * size (56dp — 96dp for `large`). */
  size?: FabSize;
  /** The icon: a name (recommended — sized + colored per the form and
   * colorway) or an element (caller owns size and color). */
  icon: FabIcon;
  /** Label text; its presence renders the extended (labeled) form. */
  label?: string;
  /** What screen readers read. Icon-only FABs draw no text, so callers
   * should always label them (hub a11y: "Always provide aria-label since
   * FABs are icon-only"). */
  accessibilityLabel?: string;
  /** Ignores presses and applies the disabled treatment (no disabled
   * tokens exist in the hub FAB sets — md.sys.state defaults; the hub
   * a11y guidance is not to disable FABs at all). */
  disabled?: boolean;
  onPress?: () => void;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface SizeData {
  height: number;
  width?: number;
  iconSize: number;
  shape: CornerToken | "full";
  leadingSpace?: number;
  iconLabelSpace?: number;
  trailingSpace?: number;
  typeRole?: TypeRole;
}
interface VariantData {
  container: RoleName;
  content: RoleName;
  stateLayer: RoleName;
  elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel };
  hoverElevation: { level: ElevationLevel };
  disabledContainer: { color: RoleName; opacity: number };
  disabledContent: { color: RoleName; opacity: number };
  disabledElevation: { level: ElevationLevel };
}

const SIZES = fabData.size as unknown as Record<
  "small" | "medium" | "large" | "extended" | "extendedLarge",
  SizeData
>;
const VARIANTS = fabData.variant as unknown as Record<FabVariant, VariantData>;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink. */
const IS_ANDROID = platform.os === "android";

/** The metrics of a form: the size's own tokens icon-only; with a label
 * the extended metrics (56dp — 96dp for the large size). */
function metrics(size: FabSize, hasLabel: boolean): SizeData {
  if (!hasLabel) return SIZES[size];
  return size === "large" ? SIZES.extendedLarge : SIZES.extended;
}

/** The flat composite of the state layer over the container color (all
 * four FAB colorways have opaque containers), per ./theme
 * stateLayerBackground. */
function layerBackground(v: VariantData, alpha: number): string {
  return blend(role(v.container), role(v.stateLayer), alpha);
}

/** Renders the icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). */
function renderIconSlot(spec: FabIcon, size: number, color: string): JSX.Element {
  return typeof spec === "string" ? (
    <Icon name={spec as IconName} size={size} color={color} />
  ) : (
    spec
  );
}

/** The screen's most important action, floating above the content —
 * small/medium/large icon-only forms plus the labeled extended form, in
 * the four hub colorways. */
export function Fab(props: FabProps) {
  const ripple = createRipple();
  const press = createMotion();

  // Reactive resolution: fab-menu switches size (and label) dynamically,
  // so the merged form and colorway data must track the props.
  const m = computed(() => metrics(props.size ?? "medium", props.label != null));
  const v = computed(() => VARIANTS[props.variant ?? "primary"]);
  // icon.color and (extended) label-text.color are the same token in
  // every FAB colorway set — one color serves both.
  const contentColor = computed(() =>
    props.disabled
      ? withAlpha(role(v().disabledContent.color), v().disabledContent.opacity)
      : role(v().content),
  );
  // The extended form's typescale (icon-only forms carry no label; the
  // ternary narrows a local, not two separate computed calls).
  const labelTypeStyle = computed(() => {
    const typeRole = m().typeRole;
    return typeRole ? typeStyle(typeRole) : undefined;
  });

  return (
    <View
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={props.disabled ? { disabled: true } : undefined}
      hitSlop={hitSlopForTarget(m().height, m().height)}
      testID={props.testID}
      onTouchStart={(e) => {
        if (!props.disabled) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!props.disabled) {
          ripple.touchProps.onPressDown();
          Animated.spring(press.scale, { toValue: 0.97, ...SPRING_FAST_SPATIAL }).start();
        }
      }}
      onPressUp={() => {
        ripple.touchProps.onPressUp();
        if (!props.disabled) {
          Animated.spring(press.scale, { toValue: 1, ...SPRING_FAST_SPATIAL }).start();
        }
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(role(v().stateLayer), STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          height: m().height,
          width: props.label != null ? undefined : m().width,
          paddingLeft: props.label != null ? m().leadingSpace : undefined,
          paddingRight: props.label != null ? m().trailingSpace : undefined,
          borderRadius: cornerRadius(m().shape, m().height),
          backgroundColor: role(v().container),
          ...elevationStyle(v().elevation.rest),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          columnGap: props.label != null ? m().iconLabelSpace : undefined,
          alignSelf: "flex-start",
          transitionProperty: "backgroundColor, boxShadow",
          ...springTransition(spring("fastEffects")),
          overflow: "hidden",
        },
        press.style,
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layerBackground(v(), STATE_LAYER_OPACITY.hover),
        // The hub FAB sets KEEP hover elevation (L3 → L4), unlike buttons.
        ...elevationStyle(v().hoverElevation.level),
      }}
      focusStyle={{
        backgroundColor: layerBackground(v(), STATE_LAYER_OPACITY.focus),
      }}
      disabledStyle={{
        backgroundColor: withAlpha(
          role(v().disabledContainer.color),
          v().disabledContainer.opacity,
        ),
        // No disabled tokens in the hub sets: shadow dropped per the
        // Button elevated precedent (see fab.json disabledSource).
        boxShadow: "none",
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded
       * frame (overflow:hidden above); color = content color. */}
      {IS_ANDROID ? null : ripple.ink(role(v().stateLayer))}
      {renderIconSlot(props.icon, m().iconSize, contentColor())}
      {props.label != null ? (
        <Text style={[labelTypeStyle(), { color: contentColor() }]}>{props.label}</Text>
      ) : null}
    </View>
  );
}

/** Alias of [[Fab]] (the plan's name for the component). */
export const FAB = Fab;
export type FABProps = FabProps;
