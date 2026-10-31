/**
 * MD3 Expressive split button for nsh, rebuilt on the token-data
 * architecture (L1 component tokens ./split-button/tokens.ts +
 * ./tokens.json's non-color columns + sys.json → L2
 * ../../foundation/theme.ts → this renderer; ../button/index.tsx is the family reference this
 * follows).
 *
 * ── Where every value comes from (JSON = non-color columns only) ──────
 * - Sizes: the hub's five sets md.comp.split-button.(xsmall|small|medium|
 *   large|xlarge) — height 32/40/56/96/136; the API's sm/md map to the
 *   hub's small/medium (xs/lg/xl are additive, mirroring Button's union).
 *   The trailing toggle's width comes from its own tokens (leading/trailing
 *   space + icon size): 48/48/56/96/136.
 * - Shape: every size rests on the full pill (outer corners at 50%);
 *   the INNER corners — the segments' facing edges, here the divider
 *   junction — morph per state: rest corner-value.extra-small (xs/sm/md;
 *   small for lg, medium for xl) → the hovered/pressed corner values per
 *   size, and the TRAILING segment's inner corners go FULL while the menu
 *   is open (inner-corner.selected = 50%; androidx uses CircleShape).
 *   Morph spring: the hub split-button sets define NO motion tokens;
 *   androidx animates the shape with MotionSchemeKeyTokens.DefaultEffects
 *   (transcribed as pressSpring — the sibling button sets use fast.spatial;
 *   family difference recorded in the JSON).
 * - Colors: COMPONENT TOKENS (md.comp.split-button.*) in
 *   ./split-button/tokens.ts — the hub's split-button Color section reuses
 *   the CURRENT md.comp.button.* sets (elevated/filled/tonal/outlined)
 *   unselected rows; "the split button color doesn't change when selected —
 *   only a state layer is applied". State layers: hover 8% / focus 10% /
 *   pressed 10% of the content color (md.sys.state.*). Disabled: container
 *   on-surface @10%, content on-surface @38%, outlined border stays
 *   outline-variant (hub; the pre-rebuild build used the generic 12%/38%
 *   and md-outline — corrected). The source deltas (hub wins, androidx
 *   deltas recorded) live in the token file's header.
 * - Chevron: icon size 22/22/26/38/50 per size; it sits menuIconOffset
 *   (-1/-1/-2/-3/-6dp, hub Measurements) left of center while collapsed
 *   (optical centering) and centers when open — the offset rides the same
 *   motion's translateX channel as the 180° rotation. Rotation scheme is
 *   fixed by the hub ("standard motion scheme (not the expressive motion
 *   scheme)"), resolved as springConfig("fastSpatial", "standard") —
 *   springConfig converts the token's damping FRACTION (androidx ζ 0.9)
 *   into the damping coefficient nsh's Animated.spring integrates; the
 *   raw token read ζ ≈ 0.012 and the chevron rang visibly for seconds.
 *
 * ── Deviations (recorded, not silent) ─────────────────────────────────
 * - JOINED-PILL TREATMENT (kept from the previous build): the hub lays the
 *   two buttons side by side with a 2dp between-space and per-button inner
 *   corners; this component joins them under one overflow-hidden pill with
 *   a 1pt hairline divider. The inner-corner tokens apply as per-corner
 *   radii on the two segments (the pill frame clips the outer corners);
 *   betweenSpace is transcribed but not rendered.
 * - The divider color has NO official token: the previous approximation is
 *   now a token row (./split-button/tokens.ts: filled/tonal/elevated =
 *   content color @20%, outlined = md-outline; disabled = on-surface @12%).
 * - Per-corner radius transitions ride transitionProperty's "borderRadius"
 *   group; if an engine maps that to the uniform radius only, the morph
 *   snaps instead of springing (visual-only degradation, JSON motion note
 *   still applies).
 * - The attached menu reuses ./menu (Menu/MenuItem); selecting closes and
 *   reports onChange(id). Compose leaves popup wiring to the caller.
 * - Menu-item icons stay IconName (MenuItem's surface); the LEADING
 *   action's icon slot accepts a NAME or element (Button precedent).
 * - Icon-only leading action (hub anatomy: "The leading button in split
 *   buttons can have an icon, label text, or both" — the customization
 *   row lists Label + icon / Label / Icon): `label` is optional. The
 *   icon-only segment centers its content at a 48dp min width
 *   (androidx LeadingButton: LeadingButtonMinWidth = 48.dp with the
 *   content in Arrangement.Center under the size's content padding; hub
 *   Measurements: symmetrical buttons "centered normally"). The
 *   trailing chevron arm is unchanged. An icon-only action has no text
 *   name, so `actionAccessibilityLabel` supplies its accessible name
 *   (the trailing toggle's fixed "More options" precedent).
 * - The trailing toggle reports accessibilityState {checked, expanded}
 *   (androidx models it as a toggle; the pre-rebuild build reported
 *   {expanded} only) plus the fixed accessibilityLabel "More options".
 *
 * ── Single press-feedback strategy (Button precedent) ─────────────────
 * EACH segment is its own press host: Android draws the native
 * android.ripple (state-layer color at the pressed alpha, foreground);
 * every other platform renders the ported ./ripple ink, clipped by the
 * segment's own rounded frame (overflow hidden) — never both. hover/focus
 * are flat state-layer blends on the segment itself (state-layer OVERLAY
 * CHILDREN for interaction states are banned). nsh applies activeStyle on
 * every platform, so the active style carries only the corner morph (the
 * ink/ripple is the pressed indication everywhere).
 *
 * Reactivity: nsh re-evaluates JSX EXPRESSIONS, not component bodies —
 * variant/size resolution stays in closures called inside JSX; every
 * token/props read sits inside an expression (or a closure one calls), so
 * theme/appearance/prop switches re-resolve.
 */

import type { JSX, ViewStyle } from "nsh";
import { Animated, createMotion, effect, platform, signal, Text, View } from "nsh";

import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import type { MenuAlign } from "../menu";
import { Menu, MenuItem } from "../menu";
import { createRipple } from "../../foundation/ripple";
import {
  SPLIT_BUTTON_TOKENS,
  type SplitButtonTokenContract,
} from "./tokens";
import {
  STATE_LAYER_OPACITY,
  type CornerToken,
  type ElevationLevel,
  type SpringToken,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  spring,
  springConfig,
  springTransition,
  stateLayerBackground,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import splitButtonData from "./tokens.json";

export * from "./tokens";

export type SplitButtonVariant = "filled" | "tonal" | "elevated" | "outlined";
export type SplitButtonSize = "xs" | "sm" | "md" | "lg" | "xl";
/** An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color). */
export type SplitButtonIcon = IconName | JSX.Element;

export interface SplitButtonItem {
  id: string;
  label: string;
  /** Optional leading icon of the menu row (`IconName`). */
  icon?: IconName;
}

export interface SplitButtonProps {
  /** The leading action's label. OPTIONAL: omit it (keeping `icon`) for
   * the hub anatomy's icon-only leading button — the segment then
   * centers the icon at a 48dp min width (androidx LeadingButton).
   * Supply `actionAccessibilityLabel` so the action keeps a name. */
  label?: string;
  /** Optional leading icon of the action: a name (recommended — sized +
   * colored per the variant) or an element (caller owns size and color). */
  icon?: SplitButtonIcon;
  /** Accessible name of the leading action, overriding the label text
   * (Button's accessibilityLabel precedent). The only name an icon-only
   * action has — pass it whenever `label` is omitted. */
  actionAccessibilityLabel?: string;
  /** The attached menu's entries, in order. */
  items: SplitButtonItem[];
  /** Called when the leading action is pressed. */
  onAction?: () => void;
  /** Called with a menu item's id when it is selected (the menu closes). */
  onChange?: (id: string) => void;
  /** "filled" (default), "tonal", "elevated" or "outlined" — the hub's
   * four color configurations (md.comp.button.* sets). */
  variant?: SplitButtonVariant;
  /** "xs" (32), "sm" (40), "md" (56, default), "lg" (96), "xl" (136) high
   * — the hub's five size sets. */
  size?: SplitButtonSize;
  /** Disables both segments (the menu can no longer be opened). */
  disabled?: boolean;
  /** Which edge of the button the attached menu hangs from: "bottom"
   * (default, below) or "top" (above) — Menu's `align`, exposed because the
   * button often sits inside scrollable content where a downward panel
   * could clip at the scroll viewport. */
  menuAlign?: MenuAlign;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  /** Test id: the leading segment gets `<testID>-action`, the trailing
   * toggle `<testID>-menu`, the panel `<testID>-panel` and each menu item
   * `<testID>-item-<id>`. */
  testID?: string;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface SizeData {
  height: number;
  betweenSpace: number;
  outerCorner: CornerToken | "full";
  innerCornerRest: CornerToken | "full";
  innerCornerHovered: CornerToken | "full";
  innerCornerPressed: CornerToken | "full";
  innerCornerSelected: CornerToken | "full";
  leadingSpace: number;
  leadingTrailingSpace: number;
  trailingIconSize: number;
  trailingLeadingSpace: number;
  trailingTrailingSpace: number;
  menuIconOffset: number;
  outlineWidth: number;
  typeRole: TypeRole;
  leadingIconSize: number;
  iconLabelSpace: number;
  pressSpring: SpringToken;
}
/** The non-color column of one variant row: its elevation set. The COLOR
 * tables are component tokens (./split-button/tokens.ts). */
interface VariantData {
  elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel; disabled?: ElevationLevel };
  hoverElevation?: { level: string; status: string };
}

const SIZES = splitButtonData.size as unknown as Record<SplitButtonSize, SizeData>;
const VARIANTS = splitButtonData.variant as unknown as Record<SplitButtonVariant, VariantData>;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink. */
const IS_ANDROID = platform.os === "android";

/** The icon-only leading segment's min width (androidx
 * LeadingButtonMinWidth = 48.dp; the hub publishes no icon-only width
 * row). */
const ICON_ONLY_MIN_WIDTH = 48;

/** The four-corner radii of one segment: the outer (pill) side at the
 * full radius, the inner (divider) side at `inner` — the hub's
 * inner-corner tokens, applied inside the joined-pill frame. */
function segmentRadii(side: "leading" | "trailing", outer: number, inner: number): ViewStyle {
  return side === "leading"
    ? {
        borderTopLeftRadius: outer,
        borderBottomLeftRadius: outer,
        borderTopRightRadius: inner,
        borderBottomRightRadius: inner,
      }
    : {
        borderTopRightRadius: outer,
        borderBottomRightRadius: outer,
        borderTopLeftRadius: inner,
        borderBottomLeftRadius: inner,
      };
}

/** Renders a leading-icon slot per the icon contract (name → sized +
 * colored Icon; element → untouched). */
function renderIconSlot(spec: SplitButtonIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** The resolved colors of a SplitButton for a variant + disabled state, read
 * from the component token tree (md.comp.split-button.*) — null =
 * transparent / no border.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.split-button.*` reads, so a caller cannot observe a
 * different value than the one painted. `tokens` is REQUIRED (a context read
 * belongs in a component body, not a parameter default) — the component
 * passes the tree it bound in its body. Exported because the headless tests
 * can only read TEXT spans (spanStyle) — the fixture binds probe Texts to this
 * same resolver (the iconButtonColors precedent; see split-button.test.tsx's
 * evidence boundary). Pure data: call it inside JSX/computed when it must be
 * reactive (each token read is tracked). */
export function splitButtonColors(
  variant: SplitButtonVariant,
  state: { disabled?: boolean } = {},
  tokens: ComponentTokenTree<SplitButtonTokenContract>,
): { container: string | null; content: string; stateLayer: string; divider: AnimatedColor; outline: AnimatedColor | null } {
  const row = tokens[variant];
  if (state.disabled) {
    return {
      container: row.disabled.container(),
      content: row.disabled.content(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: row.stateLayer(),
      divider: row.disabled.divider(),
      outline: row.disabled.outline(),
    };
  }
  return {
    container: row.container(),
    content: row.content(),
    stateLayer: row.stateLayer(),
    divider: row.divider(),
    outline: row.outline(),
  };
}

/** A joined action + menu-toggle button (see the header for the official
 * counterpart, the token sources and the recorded deviations). */
export function SplitButton(props: SplitButtonProps) {
  const open = signal(false);
  const actionRipple = createRipple();
  const menuRipple = createRipple();
  /** The Split Button's own component tokens (md.comp.split-button.*), bound
   * to the nearest theme. Bound here, in the body, because a context lookup
   * happens once; this is also why an UNREGISTERED split button still renders:
   * the defaults live in the component's definition, not in the app's theme. */
  const tokens = useCompTokens<SplitButtonTokenContract>("split-button", SPLIT_BUTTON_TOKENS);

  // The chevron: rotates 180° when the menu opens, and the icon's optical
  // offset (-menuIconOffset while collapsed, 0 when open — hub
  // Measurements/States) rides translateX. Both on the hub's STANDARD
  // scheme spring (fastSpatial — springConfig: sys.json's damping is the
  // androidx fraction, nsh's Animated takes the coefficient); the initial
  // translateX starts collapsed so mounting never plays the offset slide.
  const chevron = createMotion({
    initial: { translateX: -SIZES[props.size ?? "md"].menuIconOffset },
  });
  effect(() => {
    const spec = springConfig("fastSpatial", "standard");
    const opened = open();
    Animated.spring(chevron.rotate, { toValue: opened ? 180 : 0, ...spec }).start();
    Animated.spring(chevron.translateX, {
      toValue: opened ? 0 : -SIZES[props.size ?? "md"].menuIconOffset,
      ...spec,
    }).start();
  });

  // Reactive closures, called inside JSX expressions only (a component
  // body runs once — a resolved value captured here would freeze).
  const variant = () => props.variant ?? "filled";
  const size = () => props.size ?? "md";
  const v = () => VARIANTS[variant()];
  const row = () => tokens[variant()];
  const s = () => SIZES[size()];
  const colors = () =>
    splitButtonColors(variant(), { disabled: props.disabled === true }, tokens);
  const contentColor = () => colors().content;
  /** The flat state-layer composite for hover/focus (theme helper: a null
   * container gets the layer color at alpha, an opaque one a pre-blended
   * background). */
  const layerBg = (alpha: number) => stateLayerBackground(colors().container, colors().stateLayer, alpha);
  /** The pill frame's border color (outlined): outline-variant, staying
   * outline-variant while disabled per the hub token. */
  const frameOutline = (): AnimatedColor | null => {
    const o = colors().outline;
    if (o === null) return null;
    if (props.disabled) {
      const d = row().disabled.outline();
      if (d !== null) return d;
    }
    return o;
  };
  /** Shared transition spec of the corner morph (pressSpring from the
   * JSON; the colors ride the same transition). */
  const morph = () => springTransition(spring(s().pressSpring));
  /** The disabled container color, or undefined for the transparent rows
   * (the outlined variant's null disabled container). */
  const disabledContainerBg = (): string | undefined => row().disabled.container() ?? undefined;

  return (
    <View class={`relative self-start ${props.class ?? ""}`} style={props.style}>
      {/* The joined pill: full-radius frame clipping the two segments'
          outer corners; the outlined border rides the frame (one continuous
          outline), the elevation too (one shadow, not two). */}
      <View
        style={[
          {
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "stretch",
            borderRadius: cornerRadius(s().outerCorner, s().height),
            borderWidth: colors().outline ? s().outlineWidth : 0,
            borderColor: frameOutline() ?? undefined,
            overflow: "hidden",
            ...elevationStyle(v().elevation.rest),
          },
          props.disabled && v().elevation.disabled ? { boxShadow: "none" } : {},
        ]}
      >
        {/* Leading action — its own press host (ripple per platform; the
            ink is clipped by this segment's own morphing corners). */}
        <View
          role="button"
          disabled={props.disabled}
          accessibilityLabel={props.actionAccessibilityLabel}
          onPress={props.disabled ? undefined : props.onAction}
          hitSlop={hitSlopForTarget(s().height, s().height)}
          testID={props.testID ? `${props.testID}-action` : undefined}
          onTouchStart={(e) => {
            if (!props.disabled) actionRipple.touchProps.onTouchStart(e);
          }}
          onHoverMove={actionRipple.touchProps.onHoverMove}
          onHoverOut={actionRipple.touchProps.onHoverOut}
          onPressDown={() => {
            if (!props.disabled) actionRipple.touchProps.onPressDown();
          }}
          onPressUp={actionRipple.touchProps.onPressUp}
          onLayout={actionRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
              foreground: true,
            },
          }}
          style={[
            {
              height: s().height,
              paddingLeft: s().leadingSpace,
              paddingRight: s().leadingTrailingSpace,
              columnGap: s().iconLabelSpace,
              flexDirection: "row",
              alignItems: "center",
              overflow: "hidden",
              backgroundColor: colors().container ?? undefined,
              transitionProperty: "backgroundColor, borderColor, borderRadius",
              ...morph(),
              // Icon-only (hub anatomy "Icon"): the symmetrical segment
              // centers its content at the androidx leading min width
              // (hub Measurements: symmetrical buttons "centered
              // normally").
              ...(props.label == null
                ? { justifyContent: "center", minWidth: ICON_ONLY_MIN_WIDTH }
                : {}),
            },
            segmentRadii(
              "leading",
              cornerRadius(s().outerCorner, s().height),
              cornerRadius(s().innerCornerRest, s().height),
            ),
          ]}
          hoverStyle={[
            segmentRadii(
              "leading",
              cornerRadius(s().outerCorner, s().height),
              cornerRadius(s().innerCornerHovered, s().height),
            ),
            { backgroundColor: layerBg(STATE_LAYER_OPACITY.hover) },
          ]}
          focusStyle={[
            segmentRadii(
              "leading",
              cornerRadius(s().outerCorner, s().height),
              cornerRadius(s().innerCornerHovered, s().height),
            ),
            { backgroundColor: layerBg(STATE_LAYER_OPACITY.focus) },
          ]}
          activeStyle={segmentRadii(
            "leading",
            cornerRadius(s().outerCorner, s().height),
            cornerRadius(s().innerCornerPressed, s().height),
          )}
          disabledStyle={{ backgroundColor: disabledContainerBg() }}
        >
          {/* The pressed ink (non-Android); the native ripple carries
              Android's (see the header). */}
          {IS_ANDROID ? null : actionRipple.ink(colors().stateLayer)}
          {renderIconSlot(props.icon, s().leadingIconSize, contentColor())}
          {props.label != null ? (
            <Text style={[typeStyle(s().typeRole), { color: contentColor() }]}>{props.label}</Text>
          ) : null}
        </View>

        {/* The hairline divider of the joined treatment (the hub's 2dp
            between-space; divider color = the JSON's approximation row). */}
        <View style={{ width: 1, backgroundColor: colors().divider }} />

        {/* Trailing menu toggle — its own press host; while the menu is
            open its inner corners go FULL (checkedStyle, hub
            inner-corner.selected; nsh's active > checked precedence keeps
            the pressed corner winning while pressing). */}
        <View
          role="button"
          disabled={props.disabled}
          accessibilityLabel="More options"
          accessibilityState={{ checked: open(), expanded: open(), disabled: props.disabled }}
          testID={props.testID ? `${props.testID}-menu` : undefined}
          onPress={props.disabled ? undefined : () => open.update((o) => !o)}
          hitSlop={hitSlopForTarget(
            s().trailingLeadingSpace + s().trailingIconSize + s().trailingTrailingSpace,
            s().height,
          )}
          onTouchStart={(e) => {
            if (!props.disabled) menuRipple.touchProps.onTouchStart(e);
          }}
          onHoverMove={menuRipple.touchProps.onHoverMove}
          onHoverOut={menuRipple.touchProps.onHoverOut}
          onPressDown={() => {
            if (!props.disabled) menuRipple.touchProps.onPressDown();
          }}
          onPressUp={menuRipple.touchProps.onPressUp}
          onLayout={menuRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
              foreground: true,
            },
          }}
          style={[
            {
              height: s().height,
              width: s().trailingLeadingSpace + s().trailingIconSize + s().trailingTrailingSpace,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              backgroundColor: colors().container ?? undefined,
              transitionProperty: "backgroundColor, borderColor, borderRadius",
              ...morph(),
            },
            segmentRadii(
              "trailing",
              cornerRadius(s().outerCorner, s().height),
              cornerRadius(s().innerCornerRest, s().height),
            ),
          ]}
          hoverStyle={[
            segmentRadii(
              "trailing",
              cornerRadius(s().outerCorner, s().height),
              cornerRadius(s().innerCornerHovered, s().height),
            ),
            { backgroundColor: layerBg(STATE_LAYER_OPACITY.hover) },
          ]}
          focusStyle={[
            segmentRadii(
              "trailing",
              cornerRadius(s().outerCorner, s().height),
              cornerRadius(s().innerCornerHovered, s().height),
            ),
            { backgroundColor: layerBg(STATE_LAYER_OPACITY.focus) },
          ]}
          activeStyle={segmentRadii(
            "trailing",
            cornerRadius(s().outerCorner, s().height),
            cornerRadius(s().innerCornerPressed, s().height),
          )}
          checkedStyle={segmentRadii(
            "trailing",
            cornerRadius(s().outerCorner, s().height),
            cornerRadius(s().innerCornerSelected, s().height),
          )}
          disabledStyle={{ backgroundColor: disabledContainerBg() }}
        >
          {IS_ANDROID ? null : menuRipple.ink(colors().stateLayer)}
          <View style={chevron.style}>
            <Icon name="expand-more" size={s().trailingIconSize} color={contentColor()} />
          </View>
        </View>
      </View>

      {/* Attached menu, anchored to the wrapper (menu.tsx's documented
          pattern); selecting an item closes and reports. */}
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        align={props.menuAlign}
        testID={props.testID ? `${props.testID}-panel` : undefined}
      >
        <Each of={props.items} key={(item) => item.id}>
          {(item) => (
            <MenuItem
              label={item().label}
              icon={item().icon}
              testID={props.testID ? `${props.testID}-item-${item().id}` : undefined}
              onPress={() => {
                open.set(false);
                props.onChange?.(item().id);
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  );
}
