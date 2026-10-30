/**
 * MD3 Expressive buttons for nsh, rebuilt on the token-data architecture
 * (L1 ./tokens/button.json + ./tokens/icon-button.json + sys.json →
 * L2 ./theme.ts → this renderer). `Button` is the reference
 * implementation of the layering; `IconButton` follows it exactly — its
 * official token sets (md.comp.icon-button.*) live in
 * ./tokens/icon-button.json (icon-button wave, R1a).
 *
 * ── Where every value comes from (all in ./tokens/button.json, sources
 *    cited there and in docs/tokens.md) ─────────────────────────────────
 * - Sizes xs/sm/md/lg/xl: height 32/40/56/96/136, leading/trailing space
 *   12/16/24/48/64, icon-label space 8/8/8/12/16, icon size 20/20/24/32/40,
 *   outlined border width 1/1/1/2/3, typescale label-large ×2,
 *   title-medium, headline-small, headline-large.
 * - Shape: every size rests ROUND (`full` = half the height); on press the
 *   corner MORPHS DOWN to small(8)/medium(12)/large(16) per size — the
 *   Expressive press shape shift, spring `fast.spatial` per the token
 *   set. (The pre-rebuild library morphed lg/xl UP to a pill — reversed.)
 * - Variants per the current md.comp.button.* color sets: outlined uses an
 *   `outline-variant` border with `on-surface-variant` content; disabled
 *   containers are `on-surface` at 0.10 with content at 0.38.
 * - State layers: hover 8% / focus 10% / pressed 10% of the content
 *   color (md.sys.state.*). Elevated rests at elevation level 1; hover
 *   elevation is NOT applied (hub marks that token obsolete).
 *
 * ── Single press-feedback strategy (engine-verified) ───────────────────
 * nsh applies `activeStyle` on every platform and draws `android.ripple`
 * on Android at the same time (platform-specific.md shows both active),
 * so layering both would double the pressed feedback. M3 on Android
 * renders the PRESSED state layer as a native ripple; on other platforms
 * it is a flat overlay. Therefore: on Android the pressed feedback is the
 * ripple alone (content color at the 10% pressed alpha) and activeStyle
 * carries only the shape morph; hover/focus state layers stay on every
 * platform (Android pointers hover without rippling).
 *
 * ── Icon contract ──────────────────────────────────────────────────────
 * `icon`/`trailingIcon` accept an icon NAME or a JSX element. A name is
 * rendered by this component at the size token of the button's size, in
 * the variant's content color (disabled included) — the spec-true path.
 * A passed element renders as-is and owns its size and color (escape
 * hatch; icons draw on Canvas and cannot inherit the container color).
 *
 * ── Deviations from the token data (framework limits, not choices) ─────
 * - The press corner morph runs on a CSS transition approximating the
 *   `fast.spatial` spring (springTransition, ./theme.ts documents the
 *   math); AnimatedValue cannot bind borderRadius in nsh.
 * - The leading-space tokens are applied uniformly; androidx shrinks the
 *   40dp baseline start padding to 16dp only with a leading icon, which
 *   equals that size's token anyway (behavior.minWidthSource note).
 */

import type { Accessor, JSX } from "nsh";
import { computed } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "./icon";
import { useMaterialTheme } from "./material-theme";
import { CircularProgress } from "./progress";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  type RoleName,
  type SpringToken,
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
import buttonData from "./tokens/button.json";
import iconButtonData from "./tokens/icon-button.json";

export type ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "elevated";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
export type ButtonShape = "round" | "square";
/** An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color). */
export type ButtonIcon = IconName | JSX.Element;

/** One toggle-state color row (toggle.unselected / toggle.selected): the
 * container/content/state-layer triple, an optional outline (only the
 * outlined rows carry one; null = the fill replaces the border) and an
 * optional disabled-container override (only the selected outlined toggle
 * has one — it fills when it disables selected). */
interface ToggleStateData {
  container: RoleName | null;
  content: RoleName;
  stateLayer: RoleName;
  outlineColor?: RoleName | null;
  disabledContainer?: { color: RoleName; opacity: number } | null;
}

export interface ButtonProps {
  /** Visual emphasis: "filled" (default) > "tonal" > "elevated" > "outlined" > "text". */
  variant?: ButtonVariant;
  /** Expressive size: xs 32, sm 40, md 56 (default), lg 96, xl 136 high. */
  size?: ButtonSize;
  /** Container silhouette: "round" (default, pill) or "square" (per-size corner). */
  shape?: ButtonShape;
  /** Label text (rendered unless `children` is given). */
  label?: string;
  /** Custom content; overrides `label` and the icon slots. */
  children?: JSX.Element;
  /** Leading icon: a name (recommended) or an element. */
  icon?: ButtonIcon;
  /** Trailing icon: a name (recommended) or an element. */
  trailingIcon?: ButtonIcon;
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean;
  /** Swaps the leading slot to an indeterminate spinner and gates presses
   * (like `disabled`) while keeping the variant colors and the label;
   * reports `accessibilityState.busy`. */
  loading?: boolean;
  /** Toggle state: selected containers/colors and the inverted rest shape
   * per the MD3 Expressive toggle spec. Passing it at all makes the button
   * a toggle (its accessibility state reports `checked`); the caller flips
   * it from `onPress` (controlled, like IconButton's contract). A toggle
   * uses the TOGGLE color rows — a toggle-filled button rests
   * surface-container/on-surface-variant, not primary/on-primary (hub
   * color table). The text variant has no toggle per the hub spec
   * ("There is no toggle text button") — `selected` is a documented no-op
   * there. */
  selected?: boolean;
  /** Stretch to the parent's width instead of hugging the content. */
  fullWidth?: boolean;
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
interface VariantData {
  container: RoleName | null;
  content: RoleName;
  stateLayer: RoleName;
  outlineColor?: RoleName;
  disabledContainer: { color: RoleName; opacity: number } | null;
  disabledContent: { color: RoleName; opacity: number };
  disabledOutline?: { color: RoleName };
  elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel; disabled?: ElevationLevel };
  /** The toggle (selection) color rows, md.comp.button.*.toggle.* — null
   * on "text" (the hub has no toggle text button). The UNSELECTED rows
   * are the toggle's rest colors, which need not equal the default
   * button's (toggle-filled rests surface-container, not primary). */
  toggle?: { unselected: ToggleStateData; selected: ToggleStateData } | null;
  toggleNote?: string;
}
interface SizeData {
  height: number;
  outlineWidth: number;
  typeRole: TypeRole;
  iconSize: number;
  shapeRound: CornerToken | "full";
  shapeSquare: CornerToken | "full";
  leadingSpace: number;
  trailingSpace: number;
  iconLabelSpace: number;
  pressedShape: CornerToken | "full";
  pressSpring: SpringToken;
  /** The selected toggle's resting shape per configuration (hub
   * md.comp.button.(size).selected.container.shape.(round|square)). */
  selectedShapeRound: CornerToken | "full";
  selectedShapeSquare: CornerToken | "full";
}

const VARIANTS = buttonData.variant as unknown as Record<ButtonVariant, VariantData>;
const SIZES = buttonData.size as unknown as Record<ButtonSize, SizeData>;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the pressed state layer. */
const IS_ANDROID = platform.os === "android";

/** A theme's color-role reader — `md.sys.color` from useMaterialTheme().
 * Passing it in (instead of the resolver reading the context itself) is what
 * lets the exported color helpers stay pure functions usable from a fixture
 * or a test that has no component to look a context up from. */
export type ColorRoles = Readonly<Record<RoleName, Accessor<string>>>;

/** The role reader: the caller's theme when given, else `role()` (the app's
 * static tokens / nearest scope) so the helpers keep working unchanged. */
function roleReader(colors?: ColorRoles): (name: RoleName) => string {
  return colors === undefined ? role : (name) => colors[name]();
}

/** The enabled/rest corner radius of a size + shape + toggle state: a
 * selected toggle inverts its configuration (specs.md "When selected" —
 * round rests on the per-size selected corner, square on full). */
function restCorner(size: ButtonSize, shape: ButtonShape, selected: boolean): number {
  const s = SIZES[size];
  const token =
    shape === "square"
      ? selected
        ? s.selectedShapeSquare
        : s.shapeSquare
      : selected
        ? s.selectedShapeRound
        : s.shapeRound;
  return cornerRadius(token, s.height);
}

/** The pressed corner radius (the Expressive shape-shift target). */
function pressedCorner(size: ButtonSize): number {
  return cornerRadius(SIZES[size].pressedShape, SIZES[size].height);
}

/** The colors of a Button for a variant + toggle/disabled state, resolved
 * through the theme roles (null = transparent / no border). Exported
 * because the headless tests can only read TEXT spans (the label span
 * color IS this resolver's `content` — same mechanism as the IconButton
 * fixture probes). Pure data: call it inside JSX/computed when it must
 * be reactive. The toggle rows engage only when the caller passed
 * `selected` (making the button a toggle) — the resulting colors are the
 * TOGGLE rows, which for filled differ from the default button's
 * (surface-container vs primary). */
export function buttonColors(
  variant: ButtonVariant,
  state: { selected?: boolean; disabled?: boolean },
  colors?: ColorRoles,
): { container: string | null; content: string; stateLayer: string; outline: string | null } {
  const read = roleReader(colors);
  const v = VARIANTS[variant];
  const st: VariantData | ToggleStateData =
    state.selected !== undefined && v.toggle
      ? state.selected
        ? v.toggle.selected
        : v.toggle.unselected
      : v;

  if (state.disabled) {
    // Disabled rows are shared across the toggle states except where a
    // toggle state carries its own container (the selected outlined
    // toggle fills on-surface@0.1 instead of staying transparent).
    const dc = st.disabledContainer ?? v.disabledContainer;
    return {
      container: dc === null ? null : withAlpha(read(dc.color), dc.opacity),
      content: withAlpha(read(v.disabledContent.color), v.disabledContent.opacity),
      stateLayer: read(st.stateLayer),
      outline:
        variant === "outlined" && dc === null && st.outlineColor !== null
          ? read(st.outlineColor ?? v.outlineColor ?? "outlineVariant")
          : null,
    };
  }
  return {
    container: st.container === null ? null : read(st.container),
    content: read(st.content),
    stateLayer: read(st.stateLayer),
    // A selected outlined toggle's fill replaces the border (no selected
    // outline rows in the hub set; androidx drops the border when checked
    // — same convention as icon-button.json).
    outline:
      variant === "outlined" && st.outlineColor !== null
        ? read(st.outlineColor ?? v.outlineColor ?? "outlineVariant")
        : null,
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). */
function renderIconSlot(
  spec: ButtonIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** The leading slot while loading: with an icon, the icon stays mounted but
 * hidden so the slot keeps its size and the spinner overlays it (no width
 * change); without one the spinner is the slot and the button widens. */
function LoadingSlot(props: { icon?: JSX.Element; spinner: JSX.Element }) {
  if (!props.icon) return props.spinner;
  return (
    <View style={{ position: "relative", flexShrink: 0 }}>
      <View style={{ opacity: 0 }}>{props.icon}</View>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
        {props.spinner}
      </View>
    </View>
  );
}

/** The primary action buttons of MD3: filled, tonal, elevated, outlined
 * and text, in the five Expressive sizes.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — the theme is bound once with
 * `useMaterialTheme()` and every color is READ (`md.sys.color.*()`) inside a
 * `computed` or a JSX expression, so theme, provider and appearance switches
 * re-resolve the colors.
 *
 * Press feedback: hover/focus are state layers on every platform; the
 * PRESSED indication is the Material ink ripple — Android's native
 * `android.ripple`, the ported ./ripple ink elsewhere (the ink REPLACES
 * the former flat pressed blend, matching Android and material-web). The
 * root carries overflow:hidden so its (morphing) corner clips the ink.
 *
 * Toggle behavior (M3 Expressive): passing `selected` at all makes the
 * button a toggle — it reports `accessibilityState.checked` under the
 * `checkbox` role (see the body comment for why button+checked is not a
 * valid combo), uses the variant's TOGGLE color rows (a toggle-filled
 * button rests surface-container/on-surface-variant, selected fills
 * primary), and inverts its resting shape (round → the per-size selected
 * corner, square → full); pressed still wins with the shared pressed
 * shape. The text variant has no toggle per the hub spec ("There is no
 * toggle text button") — `selected` is a documented no-op there. */
export function Button(props: ButtonProps) {
  const variant = props.variant ?? "filled";
  const size = props.size ?? "md";
  const shape = props.shape ?? "round";
  const v = VARIANTS[variant];
  const s = SIZES[size];
  const ripple = createRipple();
  /** The nearest Material theme's color roles (md.sys.color). Bound here, in
   * the body, because a context lookup happens once. */
  const md = useMaterialTheme();

  /** The button's colors for its current toggle/disabled state (null
   * container = transparent; null outline = no border). Reading
   * `props.selected`/`props.disabled` keeps it reactive; the roles come from
   * the bound theme, so a provider change re-resolves them. */
  const colors = computed(() =>
    buttonColors(
      variant,
      { selected: props.selected, disabled: props.disabled },
      md.sys.color,
    ),
  );

  /** The flat state-layer composite for hover/focus over the CURRENT
   * toggle state's container (theme helper: a null container gets the
   * layer color at alpha, an opaque one a pre-blended background). Reads
   * `colors()` → reactive to selection. */
  const layeredBackground = (alpha: number): string | null => {
    const c = colors();
    return c.container === null
      ? withAlpha(c.stateLayer, alpha)
      : blend(c.container, c.stateLayer, alpha);
  };

  /** Toggle engagement: the caller passed `selected` and the variant has
   * toggle rows (text has none). */
  const engaged = () => props.selected !== undefined && v.toggle !== null && v.toggle !== undefined;

  // Accessibility role: an engaged toggle reports `checkbox` +
  // `accessibilityState.checked`, NOT `button` + checked — ARIA's button
  // role supports no checked state (the W3C APG button pattern expresses
  // toggles with `aria-pressed`, which nsh v0.3.0 has no pressed state
  // for), and the web mapping renders button+checked as the invalid
  // `role="button" aria-checked` combo. `checkbox` + checked is valid on
  // every platform mapping (web role=checkbox + aria-checked, GTK
  // Checked, AXCheckBox value, UIA Toggle pattern, Android checked state)
  // and matches androidx's ToggleButton (Role.Checkbox). Plain buttons
  // keep role="button" (and carry no checked state). The ternary lives
  // in the JSX expression, not a body local: nsh runs component bodies
  // once per mount, so a frozen `const` would desync the role from the
  // (reactive) checked state when `selected` crosses the undefined
  // boundary (undefined→false must swap the role, false→undefined must
  // swap it back).

  return (
    <View
      role={engaged() ? "checkbox" : "button"}
      disabled={props.disabled}
      onPress={props.loading ? undefined : props.onPress}
      accessibilityState={
        engaged() || props.loading || props.disabled
          ? {
              ...(engaged() ? { checked: !!props.selected } : {}),
              ...(props.loading ? { busy: true } : {}),
              ...(props.disabled ? { disabled: true } : {}),
            }
          : undefined
      }
      hitSlop={hitSlopForTarget(s.height, s.height)}
      testID={props.testID}
      onTouchStart={(e) => {
        if (!props.disabled && !props.loading) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!props.disabled && !props.loading) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          height: s.height,
          paddingLeft: s.leadingSpace,
          paddingRight: s.trailingSpace,
          borderRadius: restCorner(size, shape, engaged() && props.selected === true),
          borderWidth: variant === "outlined" && colors().outline ? s.outlineWidth : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          ...elevationStyle(v.elevation.rest),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          columnGap: s.iconLabelSpace,
          minWidth: buttonData.behavior.minWidth,
          alignSelf: props.fullWidth ? undefined : "flex-start",
          ...(props.fullWidth ? { width: "100%" } : {}),
          transitionProperty: "backgroundColor, borderRadius, borderColor",
          ...springTransition(spring(s.pressSpring)),
          overflow: "hidden",
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layeredBackground(STATE_LAYER_OPACITY.hover) ?? undefined,
      }}
      focusStyle={{
        backgroundColor: layeredBackground(STATE_LAYER_OPACITY.focus) ?? undefined,
      }}
      activeStyle={{ borderRadius: pressedCorner(size) }}
      disabledStyle={{
        // The disabled container/content/outline colors come from the
        // base style via `colors()` (disabled-aware); the patch only has
        // to strip the elevated shadow.
        ...(v.elevation.disabled ? { boxShadow: "none" } : {}),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded,
       morphing frame (overflow:hidden above); color = the state layer's
       content color, selection-aware. */}
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      {props.loading ? (
        <LoadingSlot
          icon={typeof props.icon === "object" ? props.icon : undefined}
          spinner={
            <CircularProgress
              size={18}
              strokeWidth={2.5}
              color={colors().stateLayer}
            />
          }
        />
      ) : (
        renderIconSlot(props.icon, s.iconSize, colors().content)
      )}
      {props.children ??
        (props.label != null ? (
          <Text style={[typeStyle(s.typeRole), { color: colors().content }]}>{props.label}</Text>
        ) : null)}
      {renderIconSlot(props.trailingIcon, s.iconSize, colors().content)}
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
 * IconButton — rebuilt on the token stack (md.comp.icon-button.*, see
 * ./tokens/icon-button.json): the same L1→L4 layering and the single
 * ripple strategy as Button above. Expressive configurations are on the
 * API: the five hub size sets via `size` (Button's xs/sm/md/lg/xl names)
 * and the three hub width configurations via `width` (narrow/default/
 * wide); the `tinted` variant is component-owned (see the JSON's
 * variant.tinted.sourceNote — no hub or androidx token set exists).
 * ═══════════════════════════════════════════════════════════════════════ */

export type IconButtonVariant = "standard" | "filled" | "tonal" | "outlined" | "tinted";

/** The five hub size sets (md.comp.icon-button.xsmall…xlarge), named
 * like Button's scale — "sm" (40dp) is the default. */
export type IconButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

/** The three hub width configurations (specs.md Measurements: "Default
 * width size; Narrow width size; Wide width size") — the container grows
 * around the icon via the width's per-size leading/trailing spaces. */
export type IconButtonWidth = "narrow" | "default" | "wide";

export interface IconButtonProps {
  /** Emphasis: "standard" (icon only, default), "filled", "tonal",
   * "outlined" (contained) or "tinted" (component-owned tint — see the
   * JSON's variant.tinted.sourceNote). */
  variant?: IconButtonVariant;
  /** The hub size set: "xs" (32dp), "sm" (40dp, default), "md" (56dp),
   * "lg" (96dp) or "xl" (136dp). */
  size?: IconButtonSize;
  /** The hub width configuration: "narrow", "default" (the default) or
   * "wide" — the container's horizontal padding around the icon. */
  width?: IconButtonWidth;
  /** The icon: a name from ./icon (recommended — colored per the variant,
   * selection and disabled states) or an element (caller owns its color). */
  icon: ButtonIcon;
  /** What screen readers read. Icon-only buttons have no text, so callers
   * should always label them (no default is provided). */
  accessibilityLabel?: string;
  /** Toggle state: selected containers/colors and the inverted rest shape
   * per the MD3 icon button spec. Passing it at all makes the button a
   * toggle (its accessibility state reports `checked`); the caller flips
   * it from `onPress` (controlled, like Button's contract). */
  selected?: boolean;
  /** Ignores presses and applies the disabled container/content tokens. */
  disabled?: boolean;
  onPress?: () => void;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

/** Typed views over the JSON data (same cast rationale as VariantData
 * above). One color set per toggle state; `outline` rows exist only on
 * transparent-container states (a filled selected container replaces the
 * outlined border — see the JSON's outlined.sourceNote). */
interface IconButtonStateData {
  container: RoleName | null;
  content: RoleName;
  stateLayer: RoleName;
  outline: RoleName | null;
}
interface IconButtonVariantData {
  unselected: IconButtonStateData;
  selected: IconButtonStateData;
  disabled: {
    /** Unselected disabled container; null = stays transparent. */
    container: { color: RoleName; opacity: number } | null;
    /** Selected disabled container (the outlined toggle fills when it
     * disables selected). */
    selectedContainer: { color: RoleName; opacity: number } | null;
    content: { color: RoleName; opacity: number };
    outline: RoleName | null;
  };
}
interface IconButtonSizeData {
  height: number;
  iconSize: number;
  narrowLeadingSpace: number;
  narrowTrailingSpace: number;
  defaultLeadingSpace: number;
  defaultTrailingSpace: number;
  wideLeadingSpace: number;
  wideTrailingSpace: number;
  shapeRound: CornerToken | "full";
  shapeSquare: CornerToken | "full";
  selectedShapeRound: CornerToken | "full";
  selectedShapeSquare: CornerToken | "full";
  pressedShape: CornerToken | "full";
  pressSpring: SpringToken;
  outlineWidth: number;
}

const ICON_BUTTON_VARIANTS = iconButtonData.variant as unknown as Record<
  IconButtonVariant,
  IconButtonVariantData
>;
const ICON_BUTTON_SIZES = iconButtonData.size as unknown as Record<string, IconButtonSizeData>;

/** Button-scale names → the JSON's hub token-set keys (the JSON keeps the
 * hub's md.comp.icon-button.(x)small… names; the API speaks Button). */
const ICON_BUTTON_SIZE_KEYS: Record<IconButtonSize, string> = {
  xs: "xsmall",
  sm: "small",
  md: "medium",
  lg: "large",
  xl: "xlarge",
};

/** The leading/trailing space pair per hub width configuration. */
const ICON_BUTTON_WIDTH_SPACES: Record<
  IconButtonWidth,
  (s: IconButtonSizeData) => { leading: number; trailing: number }
> = {
  narrow: (s) => ({ leading: s.narrowLeadingSpace, trailing: s.narrowTrailingSpace }),
  default: (s) => ({ leading: s.defaultLeadingSpace, trailing: s.defaultTrailingSpace }),
  wide: (s) => ({ leading: s.wideLeadingSpace, trailing: s.wideTrailingSpace }),
};

/** The colors of an IconButton for a variant + toggle/disabled state,
 * resolved through the theme roles (null = transparent / no border).
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) and the button's content is a Canvas icon — the fixture
 * binds probe Texts to this same resolver; the CDP probe is the visual
 * cross-check (docs/tokens.md verification status). Pure data
 * resolution: call it inside JSX/computed when it must be reactive. */
export function iconButtonColors(
  variant: IconButtonVariant,
  state: { selected?: boolean; disabled?: boolean },
  colors?: ColorRoles,
): { container: string | null; content: string; stateLayer: string; outline: string | null } {
  const read = roleReader(colors);
  const v = ICON_BUTTON_VARIANTS[variant];
  const selected = state.selected ?? false;
  if (state.disabled) {
    const d = v.disabled;
    const row = (selected ? d.selectedContainer : d.container) ?? null;
    return {
      container: row === null ? null : withAlpha(read(row.color), row.opacity),
      content: withAlpha(read(d.content.color), d.content.opacity),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: read((selected ? v.selected : v.unselected).stateLayer),
      outline: d.outline === null || row !== null ? null : read(d.outline),
    };
  }
  const st = selected ? v.selected : v.unselected;
  return {
    container: st.container === null ? null : read(st.container),
    content: read(st.content),
    stateLayer: read(st.stateLayer),
    outline: st.outline === null ? null : read(st.outline),
  };
}

/** The icon-only actions of MD3: standard (icon only), filled, tonal,
 * outlined and the component-owned tinted (see the JSON's
 * variant.tinted.sourceNote), in the Expressive round configuration at
 * any of the five hub sizes (`size`, default sm/40dp) and the three hub
 * width configurations (`width`, default) — width grows the container
 * around the icon via the width's per-size leading/trailing spaces.
 *
 * Toggle behavior: passing `selected` at all makes the button a toggle —
 * it reports `accessibilityState.checked`, and the selected state swaps
 * the container/content/state-layer colors AND inverts the rest shape
 * (round full → the per-size selected.container.shape.round, per the
 * JSON's selectedShapeRound); pressed still wins with the shared pressed
 * shape.
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve in a `computed`/JSX, hover/focus are flat state layers
 * on the element, the PRESSED indication is the ink (Android native
 * ripple, ported ink elsewhere), and the host's own rounded frame clips
 * it. The size/width/variant lookups sit inside `computed`s (geo/colors)
 * for the same reason: bodies run once, so post-mount prop flips must
 * re-resolve there or the frame/colors would freeze at mount. The 48dp
 * accessibility target (hub: "Extra small and small icon buttons must
 * have a target size of 48x48dp or larger") is lifted by hit-slop over
 * BOTH axes — the narrow widths of the two small sizes are under 48dp
 * wide. */
export function IconButton(props: IconButtonProps) {
  const ripple = createRipple();

  /** The configured size set + width spaces and the resulting container
   * width. The props are read INSIDE the computed — component bodies run
   * once (CONVENTIONS.md expression-level reactivity), so a post-mount
   * `size`/`width` flip must re-resolve here or the frame would freeze
   * at the mount-time values. */
  const geo = computed(() => {
    const s = ICON_BUTTON_SIZES[ICON_BUTTON_SIZE_KEYS[props.size ?? "sm"]];
    const spaces = ICON_BUTTON_WIDTH_SPACES[props.width ?? "default"](s);
    return { s, width: s.iconSize + spaces.leading + spaces.trailing };
  });

  /** Colors for the configured variant + toggle/disabled state — the
   * variant is read inside the computed for the same reason (the
   * pre-extension code captured it in the body once). */
  const md = useMaterialTheme();
  const colors = computed(() =>
    iconButtonColors(
      props.variant ?? "standard",
      {
        selected: props.selected,
        disabled: props.disabled,
      },
      md.sys.color,
    ),
  );

  /** The flat state-layer composite for hover/focus (theme helper: a null
   * container gets the layer color at alpha, an opaque one a pre-blended
   * background). Reads `colors()` → reactive to selection. */
  const layeredBackground = (alpha: number): string | null => {
    const c = colors();
    return c.container === null
      ? withAlpha(c.stateLayer, alpha)
      : blend(c.container, c.stateLayer, alpha);
  };

  /** Rest corner: the selected toggle's shape inverts (round full →
   * selected corner); the pressed shape overrides it in activeStyle.
   * Called from JSX style expressions, so the `props.selected` read
   * re-runs with them. */
  const restRadius = () => {
    const { s } = geo();
    return cornerRadius(props.selected ? s.selectedShapeRound : s.shapeRound, s.height);
  };

  return (
    <View
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={
        props.selected !== undefined || props.disabled
          ? {
              ...(props.selected !== undefined ? { checked: !!props.selected } : {}),
              ...(props.disabled ? { disabled: true } : {}),
            }
          : undefined
      }
      hitSlop={hitSlopForTarget(geo().width, geo().s.height)}
      testID={props.testID}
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
          color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          width: geo().width,
          height: geo().s.height,
          borderRadius: restRadius(),
          borderWidth: colors().outline ? geo().s.outlineWidth : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          alignItems: "center",
          justifyContent: "center",
          transitionProperty: "backgroundColor, borderRadius, borderColor",
          ...springTransition(spring(geo().s.pressSpring)),
          overflow: "hidden",
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layeredBackground(STATE_LAYER_OPACITY.hover) ?? undefined,
      }}
      focusStyle={{
        backgroundColor: layeredBackground(STATE_LAYER_OPACITY.focus) ?? undefined,
      }}
      activeStyle={{ borderRadius: cornerRadius(geo().s.pressedShape, geo().s.height) }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded,
       morphing frame (overflow:hidden above); color = the state layer's
       content color, selection-aware. */}
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      {renderIconSlot(props.icon, geo().s.iconSize, colors().content)}
    </View>
  );
}
