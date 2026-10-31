/**
 * MD3 Expressive segmented buttons for nsh, rebuilt on the token-data
 * architecture (L1 component tokens ./segmented-button/tokens.ts +
 * ./tokens.json's non-color columns + sys.json → L2
 * ../../foundation/theme.ts → this renderer; ../button/index.tsx is the reference
 * implementation this follows).
 *
 * ── Where every value comes from (segmented-button.json cites sources)
 * ──────────────────────────────────────────────────────────────────────
 * - The hub ships ONE token set, md.comp.outlined-segmented-button, and
 *   marks the component "no longer recommended" (→ connected button
 *   group, rebuilt separately in its own wave). This set is the active
 *   design data; the deprecation status is recorded, not applied.
 * - Sizes: the API keeps its legacy sm (40) / md (56, default) names.
 *   40 = the hub's only container height; 56 is an API-only size kept
 *   for backward compatibility (no token set defines it). Both share
 *   label-large text, an 18dp icon token, corner-full shape, 12dp
 *   leading/trailing space (hub minimum + androidx ContentPadding; the
 *   legacy 16px is superseded) and an 8dp icon-label space.
 * - Colors: COMPONENT TOKENS (md.comp.segmented-button.*) in
 *   ./segmented-button/tokens.ts — the selected container is
 *   secondary-container with on-secondary-container content; UNSELECTED containers are
 *   transparent (no unselected container token; androidx draws
 *   Color.Transparent) — the legacy group's bg-md-surface fill is
 *   dropped (recorded deviation). Outline md-outline at 1dp forms the
 *   group border; the same color reads as the 1dp dividers (androidx
 *   per-segment-border overlap derivation).
 * - Disabled: content (labels, named icons, the check) on-surface @0.38;
 *   the SELECTED container keeps its secondary-container fill at full
 *   opacity (androidx — the hub has no disabled container row); the
 *   outline reads on-surface @0.12, projected onto the shared group
 *   border (all segments disabled) and each segment's own divider (that
 *   segment disabled). The legacy whole-segment 38% fade is replaced by
 *   these token rows; element icons (caller-owned color) still fade at
 *   the disabled content opacity (the `contentOpacity` leaf) to keep the
 *   legacy look.
 * - State layers: unselected layers tint on-surface, selected layers
 *   on-secondary-container, at hover 8% / focus 10% / pressed 10%
 *   (md.sys.state; the hub's pressed token cites the FOCUS opacity —
 *   numerically equal at 0.1). The source deltas (hub wins, androidx
 *   deltas recorded) live in ./segmented-button/tokens.ts's header.
 *
 * ── Single press-feedback strategy (same as Button) ───────────────────
 * EACH SEGMENT is its own press host: Android draws the native
 * `android.ripple` (the segment's state-layer color at the pressed
 * alpha), every other platform renders the ported ./ripple ink, clipped
 * by the segment's own frame (overflow hidden) and the group's rounded
 * corners (root overflow hidden). Hover/focus are flat state-layer
 * blends on the segment itself — state-layer overlay children are
 * banned (CONVENTIONS.md), so activeStyle carries nothing (this token
 * set defines no pressed shape, unlike buttons).
 *
 * ── Selection semantics (unchanged from the legacy build) ─────────────
 * Single-select groups keep one id selected (pressing selects it, like
 * a radio group); `multiple` toggles ids in the `value` array;
 * `onChange` receives the next array. Disabled segments swallow presses
 * and show the disabled tokens. Each segment reports
 * `accessibilityState.selected` (aria-pressed semantics; the hub's
 * radiogroup/checkbox role guidance is recorded in the JSON's
 * behavior.a11yRoles, not applied — API compatibility).
 *
 * ── Check motion (radio.tsx dot precedent, unchanged) ─────────────────
 * The selected segment's check is resident — it springs in (scale +
 * opacity, SPRING_FAST_EFFECTS, ./motion "selection pops") when the
 * segment selects and fades out over EXIT_OVERLAY when it deselects
 * (the §338 exit pairing). With a leading `icon` the two share one slot
 * (the icon keeps its old hard swap while selected); without one the
 * check occupies its slot only while selected. Values start from the
 * mount state, so a group mounted with a selection doesn't play the
 * entrance.
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * A segment's `icon` accepts an icon NAME (rendered at the 18dp icon
 * token, colored on-surface unselected / the disabled content color) or
 * a JSX element (escape hatch: caller owns size and color; the legacy
 * element-only contract keeps working).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (bodies run once per mount) — every token/props read sits
 * inside a JSX expression or behind a computed; the per-segment state
 * lives in accessor closures inside the Each row (rows persist across
 * selection changes, so each row's ripple instance and the check's
 * animated values persist with it).
 */

import type { JSX } from "nsh";
import { computed, createAnimatedValue, effect } from "nsh";
import { Text, View, platform } from "nsh";

import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { EXIT_OVERLAY, SPRING_FAST_EFFECTS } from "../../foundation/motion";
import { createRipple } from "../../foundation/ripple";
import {
  SEGMENTED_BUTTON_TOKENS,
  type SegmentedButtonTokenContract,
} from "./tokens";
import {
  STATE_LAYER_OPACITY,
  type CornerToken,
  type TypeRole,
  cornerRadius,
  hitSlopForTarget,
  spring,
  springTransition,
  stateLayerBackground,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import data from "./tokens.json";

export * from "./tokens";

export type SegmentedButtonSize = "sm" | "md";
/** An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color). */
export type SegmentedButtonIcon = IconName | JSX.Element;

export interface SegmentedButtonOption {
  id: string;
  label?: string;
  /** Leading icon: a name (recommended — colored per the selection and
   * disabled states) or an element (caller owns its color). Replaced by
   * the selection check while selected. */
  icon?: SegmentedButtonIcon;
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean;
}

export interface SegmentedButtonProps {
  /** The segments, in order. */
  options: SegmentedButtonOption[];
  /** Selected ids (one of them for single-select, any set with `multiple`). */
  value: string[];
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean;
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void;
  /** "sm" (40 high) or "md" (56 high, default). */
  size?: SegmentedButtonSize;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string;
}

/** Typed view over the JSON data (JSON values arrive widened to string; the
 * cast documents the schema, which is ours and reviewed by tests). The COLOR
 * tables are component tokens (./segmented-button/tokens.ts) — the JSON
 * carries only sizes, shapes, behavior and motion. */
interface SizeData {
  height: number;
  leadingSpace: number;
  trailingSpace: number;
  iconLabelSpace: number;
  iconSize: number;
  typeRole: TypeRole;
  shape: CornerToken | "full";
}
const SIZES = data.size as unknown as Record<SegmentedButtonSize, SizeData>;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink. */
const IS_ANDROID = platform.os === "android";

/** The colors of one segment for a selection/disabled state, read from the
 * component token tree (md.comp.segmented-button.*) — null = transparent.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.segmented-button.*` reads, so a caller cannot observe a
 * different value than the one painted. `tokens` is REQUIRED (a context read
 * belongs in a component body, not a parameter default) — the component
 * passes the tree it bound in its body. Pure data: call it inside JSX/computed
 * when it must be reactive (each token read is tracked).
 *
 * Exported because the headless tests can only read TEXT spans (spanStyle):
 * the fixture binds probe Texts to this same resolver — the CDP probe is the
 * visual cross-check (docs/tokens.md). */
export function segmentedButtonColors(
  state: {
    selected?: boolean;
    disabled?: boolean;
  },
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): { container: string | null; content: string; stateLayer: string; divider: string } {
  const enabled = state.selected ? tokens.selected : tokens.unselected;
  if (state.disabled) {
    const d = enabled.disabled;
    return {
      container: d.container(),
      content: d.content(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: enabled.stateLayer(),
      divider: d.divider(),
    };
  }
  return {
    container: enabled.container(),
    content: enabled.content(),
    stateLayer: enabled.stateLayer(),
    divider: tokens.divider(),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched). */
function renderIconSlot(
  spec: SegmentedButtonIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** The group outline: full md-outline while any segment is enabled; the
 * hub's disabled.outline (on-surface @0.12) when ALL are — the shared
 * border projects the per-segment token (see ./segmented-button/tokens.ts's
 * projection note). */
function groupOutlineColor(
  allDisabled: boolean,
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): AnimatedColor {
  return allDisabled ? tokens.unselected.disabled.divider() : tokens.outline();
}

/** A segment's leading slot: the selection check is resident (radio.tsx
 * dot precedent) — scale + opacity spring in when the segment selects
 * (SPRING_FAST_EFFECTS — ./motion "selection pops") and fade out over
 * EXIT_OVERLAY when it deselects (§338 exit pairing). Rendered once per
 * segment row (Each rows persist across selection changes), with values
 * started from the mount state so a group mounted selected doesn't play
 * the entrance (animation.md §Animated values). With a leading `icon`
 * the two share one slot — the icon keeps its hard swap (unmounts while
 * selected, exactly the old ternary) while the absolute check layer
 * springs in over it; the slot keeps the icon token's metrics (18dp), so
 * resting widths match the old check-or-icon ternary. Without an `icon`
 * the check occupies its slot only while selected, exactly as before
 * (its entrance still plays there — the layer mounts reading the 0
 * value, then the effect springs it). A disabled element icon fades at
 * the content opacity (it owns its color); named icons arrive
 * pre-colored. */
function SegmentLead(props: {
  selected: boolean;
  iconSize: number;
  icon?: JSX.Element | null;
  checkColor: string;
  disabled: boolean;
  disabledOpacity: number;
}) {
  const checkScale = createAnimatedValue(props.selected ? 1 : 0);
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0);
  effect(() => {
    if (props.selected) {
      checkScale.spring(1, SPRING_FAST_EFFECTS);
      checkOpacity.spring(1, SPRING_FAST_EFFECTS);
    } else {
      checkScale.timing(0, EXIT_OVERLAY);
      checkOpacity.timing(0, EXIT_OVERLAY);
    }
  });
  return props.icon ? (
    <View
      style={{
        position: "relative",
        minWidth: props.iconSize,
        minHeight: props.iconSize,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <If when={!props.selected}>
        {props.disabled ? (
          <View style={{ opacity: props.disabledOpacity }}>{props.icon}</View>
        ) : (
          props.icon
        )}
      </If>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: "center",
          justifyContent: "center",
          opacity: checkOpacity,
          transform: [{ scale: checkScale }],
        }}
      >
        <Icon name="check" size={props.iconSize} color={props.checkColor} />
      </View>
    </View>
  ) : (
    <If when={props.selected}>
      <View style={{ opacity: checkOpacity, transform: [{ scale: checkScale }] }}>
        <Icon name="check" size={props.iconSize} color={props.checkColor} />
      </View>
    </If>
  );
}

/** A connected group of selectable segments (single- or multi-select). */
export function SegmentedButton(props: SegmentedButtonProps) {
  /** The Segmented Button's own component tokens (md.comp.segmented-button.*),
   * bound to the nearest theme. Bound here, in the body, because a context
   * lookup happens once; this is also why an UNREGISTERED segmented button
   * still renders: the defaults live in the component's definition, not in the
   * app's theme. */
  const tokens = useCompTokens<SegmentedButtonTokenContract>("segmented-button", SEGMENTED_BUTTON_TOKENS);

  // Body runs once: the size data resolves through a computed so a
  // dynamic `size` prop still re-resolves the metrics.
  const s = computed(() => SIZES[props.size ?? "md"]);

  /** The symmetric hitSlop would push a segment's touch target into its
   * neighbors (the group is connected), so the 48dp target is lifted
   * VERTICALLY only (the 40dp sm size gains 4pt top/bottom). */
  const verticalSlop = (height: number): { top: number; bottom: number } | undefined => {
    const v = hitSlopForTarget(height, height);
    return v === undefined ? undefined : { top: v, bottom: v };
  };

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: "row",
          alignItems: "stretch",
          alignSelf: "flex-start",
          // Clips the end segments' ink at the pill's rounded corners.
          overflow: "hidden",
          borderRadius: cornerRadius(s().shape, s().height),
          borderWidth: tokens.outlineWidth(),
          borderColor: groupOutlineColor(
            props.options.every((o) => o.disabled === true),
            tokens,
          ),
          // No group fill: unselected containers are transparent per the
          // token set (see ./segmented-button/tokens.ts's unselected note).
        },
        props.style,
      ]}
    >
      <Each of={props.options} key={(o) => o.id}>
        {(o, index) => {
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the ripple instance and the segment's
          // accessor closures live for the row's lifetime.
          const ripple = createRipple();
          const segDisabled = () => o().disabled === true;
          const segSelected = () => props.value.includes(o().id);
          const colors = () =>
            segmentedButtonColors({ selected: segSelected(), disabled: segDisabled() }, tokens);
          /** The flat state-layer composite for hover/focus (theme
           * helper: the selected segment's opaque container gets a
           * pre-blended background, the transparent unselected one a
           * semi-transparent layer color over the parent). */
          const layered = (alpha: number): string =>
            stateLayerBackground(colors().container, colors().stateLayer, alpha);

          return (
            <View
              role="button"
              disabled={segDisabled()}
              accessibilityState={{ selected: segSelected() }}
              testID={props.testID ? `${props.testID}-${o().id}` : o().id}
              hitSlop={verticalSlop(s().height)}
              onPress={() => {
                if (segDisabled()) return;
                const id = o().id;
                if (props.multiple) {
                  const current = props.value;
                  props.onChange?.(
                    current.includes(id)
                      ? current.filter((v) => v !== id)
                      : [...current, id],
                  );
                } else {
                  props.onChange?.([id]);
                }
              }}
              onTouchStart={(e) => {
                if (!segDisabled()) ripple.touchProps.onTouchStart(e);
              }}
              onHoverMove={ripple.touchProps.onHoverMove}
              onHoverOut={ripple.touchProps.onHoverOut}
              onPressDown={() => {
                if (!segDisabled()) ripple.touchProps.onPressDown();
              }}
              onPressUp={ripple.touchProps.onPressUp}
              onLayout={ripple.touchProps.onLayout}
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
                  paddingRight: s().trailingSpace,
                  columnGap: s().iconLabelSpace,
                  minWidth: data.behavior.minSegmentWidth,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  // The 1dp divider between segments (the left segment's
                  // own border piece; none on the first).
                  borderLeftWidth: index() > 0 ? tokens.dividerWidth() : 0,
                  borderLeftColor: colors().divider,
                  backgroundColor: colors().container ?? undefined,
                  transitionProperty: "backgroundColor",
                  ...springTransition(spring("fastEffects")),
                  // Clips this segment's ink to its own (rectangular)
                  // frame; the group's corners clip the ends.
                  overflow: "hidden",
                },
              ]}
              hoverStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.hover) }}
              focusStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.focus) }}
            >
              {/* The pressed ink (non-Android): clipped by this segment's
                  own frame; color = the segment's state-layer color,
                  selection-aware. */}
              {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
              <SegmentLead
                selected={segSelected()}
                iconSize={s().iconSize}
                icon={renderIconSlot(o().icon, s().iconSize, colors().content)}
                checkColor={colors().content}
                disabled={segDisabled()}
                disabledOpacity={tokens.unselected.disabled.contentOpacity()}
              />
              {o().label != null ? (
                <Text style={[typeStyle(s().typeRole), { color: colors().content }]}>
                  {o().label}
                </Text>
              ) : null}
            </View>
          );
        }}
      </Each>
    </View>
  );
}
