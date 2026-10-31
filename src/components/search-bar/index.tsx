/**
 * MD3 search bar for nsh, rebuilt on the token-data architecture (L1
 * component tokens ./search-bar/tokens.ts + the non-color columns of
 * ./tokens.json → L2 ./theme.ts → this renderer) — the
 * unfocused bar of the M3 "search" family (md.comp.search-bar, "For
 * baseline search bar and expressive search"); the focused docked /
 * full-screen surfaces belong to SearchView (./search-view.tsx) and the
 * related md.comp.search-view rows are owned there (the JSON's
 * focusedSurface keeps the recorded configuration axes).
 *
 * ── Where every value comes from (./search-bar/tokens.ts + the JSON,
 *    sources cited there and in docs/tokens.md) ─────────────────────────
 * - Container: 56dp corner-full pill (radius pinned to 28) on
 *   surface-container-high at M3 level 3 (the dual key+ambient shadow) —
 *   the hub's ONE container.elevation row for the enabled bar, so the
 *   legacy `hint` flag stays a no-op (the official hint elevation IS
 *   level3; androidx ContainerElevation agrees).
 * - Styles: contained (default, the recommended expressive style) and
 *   divided (baseline: "Doesn't have the latest visual style, motion, or
 *   flexibility") — both share the Common-token container; they differ in
 *   the spacing rows (4dp-from-target vs 16dp baseline), the outer
 *   margins and the motion.
 * - The Expressive focus morph: the contained bar's margins shrink
 *   24dp → 12dp when the input takes focus ("The search bar grows wider
 *   when focused", overview; guidelines Anatomy pins the two margin
 *   values; the numeric 12dp rows live in md.comp.search-view.contained.*)
 *   and spring back on blur. Container shape/color/elevation NEVER change
 *   ("remains the same shape in both the unfocused and focused states").
 * - Colors: COMPONENT TOKENS (md.comp.search-bar.*) in
 *   ./search-bar/tokens.ts — leading icon on-surface (legacyDelta — the
 *   pre-rebuild build drew on-surface-variant; hub + androidx pin
 *   on-surface), trailing icon + supporting text (the placeholder hint)
 *   on-surface-variant, input text on-surface, all at body-large. The
 *   bar's hover state layer is on-surface at the 8% hover opacity,
 *   pre-composited into the background (flat blend — no overlay children,
 *   CONVENTIONS L3).
 * - Focus INDICATOR (secondary): transcribed, NOT applied — the sys
 *   thickness/offset values are absent from both snapshots (sys.json
 *   state.focusIndicator); the platform input carries the focus
 *   expression. Escalated for the sys-values wave.
 *
 * ── Press semantics (single-ripple strategy) ───────────────────────────
 * The BAR itself is not a press target — it hosts the platform Input
 * directly (the collapsed-bar press-to-expand belongs to the SearchView
 * flow), so the pressed state rows apply to the bar's interactive
 * CHILDREN: the trailing icon button / default clear affordance, which
 * render as 48dp action targets with the ink ripple on non-Android and
 * the native android.ripple on Android, hover/focus state layers on the
 * element itself (state-layer rule: the layer uses the content color —
 * the trailing icon's on-surface-variant), per Button's wiring. CLEAR
 * KEEPS INPUT FOCUS (coordinator ruling, 2026-10-31): hub + androidx are
 * silent (the guidelines define the affordance as a focused-state
 * element; androidx ships no built-in clear — a caller slot), ruled by
 * affordance placement + text-field clear precedents; the handler
 * re-focuses the input imperatively after reporting onChange("") (the
 * JSON's behavior.clearKeepsFocus).
 *
 * ── Slots ──────────────────────────────────────────────────────────────
 * Leading: default the non-functional `search` icon (guidelines: "either
 * a navigational icon button, such as a menu or arrow, or a
 * non-functional search icon"); `null` removes it. Trailing: default the
 * clear affordance while the query is non-empty (accessibility use case
 * "Clear the input text"); an explicit icon replaces it (one or two
 * trailing icons is the guideline cap — compose a pair inside the slot
 * element); `null` removes every trailing action. Avatar: a 30dp round
 * stage inside a 48dp target ("Combine an avatar with up to one other
 * trailing icon button"). Icon names are rendered at the token size and
 * color; elements are the escape hatch and own their look.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every role()/signal read lives in a
 * JSX expression or a closure the expression calls, so theme switches and
 * focus flips re-resolve.
 */

import type { JSX, YNode } from "nsh";
import { effect, signal, LayoutAnimation } from "nsh";
import { Input } from "nsh/base";
import { View, platform } from "nsh";

import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor, StaticColor } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { createRipple } from "../../foundation/ripple";
import { SEARCH_BAR_TOKENS, type SearchBarTokenContract, type SearchBarTokenTree } from "./tokens";
import {
  blend,
  cornerRadius,
  elevationStyle,
  withAlpha,
  type ElevationLevel,
  type SpringToken,
  type TypeRole,
  typeStyle,
} from "../../foundation/theme";
import searchBarData from "./tokens.json";

export * from "./tokens";

export type SearchBarVariant = "contained" | "divided";
/** An icon slot: a name from ./icon (sized + colored by the component) or
 * a caller-built element (caller owns size, color and handlers). `null`
 * removes the slot (leading: no icon; trailing: no actions at all). */
export type SearchBarIcon = IconName | JSX.Element | null;

export interface SearchBarProps {
  /** The controlled query text. */
  value: string;
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (next: string) => void;
  /** The hinted search text — the set's supporting-text rows
   * (on-surface-variant, body-large); doubles as the accessibility label
   * per the hub ("The hinted search text should be used as the
   * accessibility label describing the search bar"). */
  placeholder?: string;
  /** The style axis: "contained" (default — the recommended expressive
   * style: 24↔12dp margin morph on focus, 4dp-from-target spacing, spring
   * motion) or "divided" (baseline 16dp spacing, no margins/motion). */
  variant?: SearchBarVariant;
  /** Leading icon; default the non-functional "search" icon, `null` for
   * none. A name renders at 24dp in on-surface; an element owns itself. */
  leadingIcon?: SearchBarIcon;
  /** Trailing icon; default the clear affordance while the query is
   * non-empty, `null` for no trailing actions. A name renders at 24dp in
   * on-surface-variant and reports presses to `onTrailingIconPress`; an
   * element owns its press handling (and its accessibility label). */
  trailingIcon?: SearchBarIcon;
  /** Press report for a NAMED trailingIcon (elements handle their own). */
  onTrailingIconPress?: () => void;
  /** The optional avatar: a 30dp round stage (corner full) inside a 48dp
   * target — an image, initials, any element; it owns its look. */
  avatar?: JSX.Element;
  /** The return key ("search") submits the query. */
  onSubmit?: (query: string) => void;
  /** The input took or lost the focus (the focused-search trigger — the
   * caller opens its suggestions/results surface here; it also drives the
   * contained style's margin morph internally). */
  onFocusChange?: (focused: boolean) => void;
  /** What screen readers call the bar's input; default the placeholder
   * (the hinted search text, per the hub labeling rule). */
  accessibilityLabel?: string;
  /** Legacy hint-elevation flag. The official container elevation is ONE
   * level3 row in both states, so this prop no longer changes the look
   * (kept for API compatibility; the JSON's legacy.hint). */
  hint?: boolean;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface SearchBarTokenData {
  container: {
    elevation: ElevationLevel;
    shape: "full";
    height: number;
  };
  focus: {
    indicatorThicknessToken: string;
    indicatorOutlineOffsetToken: string;
    indicatorStatus: string;
    marginMorph: { unfocused: number; focused: number; source: string; status: string };
  };
  leadingIcon: { size: number };
  trailingIcon: { size: number };
  avatar: { size: number; shape: "full"; targetSize: number };
  supportingText: { typeRole: TypeRole };
  inputText: { typeRole: TypeRole };
  baseline: {
    leadingSpace: number;
    trailingSpace: number;
    leadingIconLabelSpace: number;
    labelTrailingIconSpace: number;
    actionTarget: { size: number; source: string };
  };
  contained: {
    leadingMargin: number;
    trailingMargin: number;
    leadingSpace: number;
    trailingSpace: number;
    noActionsLeadingSpace: number;
    noActionsTrailingSpace: number;
    iconLabelGap: number;
    avatarTargetSize: number;
    trailingActionsGap: number;
    trailingActionsLeadingSpace: number;
    trailingActionsTrailingSpace: number;
  };
  motion: {
    spring: SpringToken;
    springSource: string;
    springDamping: number;
    springDurationMs: number;
  };
}

const DATA = searchBarData as unknown as SearchBarTokenData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** The container pill's radius: corner full at the 56dp height = 28 (an
 * exact number, not 9999, keeps color transitions step-free). */
const CONTAINER_RADIUS = cornerRadius(DATA.container.shape, DATA.container.height);

/** The focus margin-morph LayoutAnimation projection (the JSON's motion
 * appliedNote): margins are layout — AnimatedValue cannot bind them and
 * style transitions do not apply — so the fast-spatial spring is
 * projected onto ONE config (damping fraction + settle duration) that
 * serves both directions. Read from the data so the renderer and the
 * tests share one source. */
const MORPH_LAYOUT_SPRING: import("nsh").LayoutAnimationConfig = {
  duration: DATA.motion.springDurationMs,
  update: { type: "spring", springDamping: DATA.motion.springDamping },
};

/** The state a resolver call resolves. */
export interface SearchBarColorState {
  /** The hovered bar (the 8% on-surface layer blended into the fill). */
  hovered?: boolean;
}

/** The colors of a SearchBar, read from the component token tree
 * (md.comp.search-bar.*). Exported because the headless tests can only read
 * TEXT spans (spanStyle): the fixture binds probe Texts to this same
 * resolver — the CDP probe is the visual cross-check (docs/tokens.md). The
 * focus INDICATOR color is the transcribed token (not applied to the
 * render — see the header). Pure data resolution: call it inside
 * JSX/computed when it must be reactive (each token read is tracked). */
export function searchBarColors(
  tokens: SearchBarTokenTree,
  state: SearchBarColorState = {},
): {
  /** The pill fill — the hover state blends INTO it (`StaticColor`). */
  container: StaticColor;
  /** The leading icon color (the static `Icon` paint). */
  leadingIcon: StaticColor;
  /** The trailing icon color (Icon paint + the actions' layers). */
  trailingIcon: StaticColor;
  /** The query text color (the Input's animatable Text `color`). */
  inputText: AnimatedColor;
  /** The query placeholder color (`placeholderTextColor`, not animatable). */
  placeholder: StaticColor;
  /** The recorded focus-indicator color (not applied to the render). */
  focusIndicator: StaticColor;
} {
  const container = tokens.container();
  return {
    container: state.hovered
      ? blend(container, tokens.hover.stateLayer(), tokens.hover.opacity())
      : container,
    leadingIcon: tokens.leadingIcon(),
    trailingIcon: tokens.trailingIcon(),
    inputText: tokens.inputText(),
    placeholder: tokens.supportingText(),
    focusIndicator: tokens.focusIndicator(),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched; null/undefined → nothing). */
function renderIconSlot(
  spec: SearchBarIcon,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === null || spec === undefined) return null;
  return typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
}

/** One 48dp trailing action target (the clear affordance or a named
 * trailing icon): the ink ripple on non-Android, the native ripple on
 * Android, hover/focus state layers on the element itself — the pressed
 * state-layer rows apply to the bar's interactive children (see the
 * header). The layer color follows the content-color rule (the trailing
 * icon's on-surface-variant; the JSON's pressed.applied). */
function TrailingAction(props: {
  icon: Exclude<SearchBarIcon, null>;
  target: number;
  /** The action content color (the trailing-icon token leaf) — a getter so
   * the state layers follow theme/override changes. */
  color: () => string;
  accessibilityLabel: string;
  onPress?: () => void;
  testID?: string;
}) {
  const ripple = createRipple();
  const layer = props.color;
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      testID={props.testID}
      {...ripple.touchProps}
      android={{
        ripple: { color: layer(), foreground: true },
      }}
      style={{
        width: props.target,
        height: props.target,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: props.target / 2,
      }}
      hoverStyle={{ backgroundColor: withAlpha(layer(), 0.08) }}
      focusStyle={{ backgroundColor: withAlpha(layer(), 0.1) }}
    >
      {IS_ANDROID ? null : ripple.ink(layer())}
      {renderIconSlot(props.icon, DATA.trailingIcon.size, layer())}
    </View>
  );
}

/**
 * The MD3 search bar: the unfocused query pill of the search family (see
 * the header). Hosts the platform input directly — the bar takes no
 * presses itself; its trailing actions ripple.
 */
export function SearchBar(props: SearchBarProps) {
  /** The bar's own component tokens (md.comp.search-bar.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED bar still resolves its defaults. */
  const tokens = useCompTokens<SearchBarTokenContract>(SEARCH_BAR_TOKENS, "search-bar");
  const variant = props.variant ?? "contained";
  const contained = variant === "contained";
  // The contained style's focus response: the 24↔12dp margin morph (the
  // divided baseline animates nothing).
  const focused = signal(false);
  // The clear affordance's re-focus target (imperative node, the
  // time-picker/search-view ref precedent).
  let input: YNode | null = null;
  let prevFocused = false;
  effect(() => {
    const now = focused();
    if (now === prevFocused) return;
    prevFocused = now;
    if (contained) LayoutAnimation.configureNext(MORPH_LAYOUT_SPRING);
  });

  // Slot resolution (undefined = the spec default, null = removed).
  const leading = () => (props.leadingIcon === undefined ? "search" : props.leadingIcon);
  const clearActive = () => props.trailingIcon === undefined && props.value !== "";
  const trailingSlot = () => (props.trailingIcon === undefined ? "close" : props.trailingIcon);

  // Whether each side carries action slots (the contained 4/16 padding
  // split): the trailing side reserves its target whenever ANY trailing
  // action can exist (the clear pops inside it mid-typing, so the
  // padding must not flip under the user's hands); only a bar with every
  // trailing action removed (trailingIcon = null, no avatar) drops to the
  // no-actions rows.
  const hasLeading = () => leading() !== null;
  const hasTrailing = () => props.trailingIcon !== null || props.avatar !== undefined;

  // Spacing: contained = 4dp from the 48dp targets on slot sides, the
  // 16dp no-actions rows otherwise; divided = the flat 16dp baseline.
  const actionTarget = contained ? DATA.contained.avatarTargetSize : DATA.baseline.actionTarget.size;
  const slotLeadingSpace = contained ? DATA.contained.leadingSpace : DATA.baseline.leadingSpace;
  const bareLeadingSpace = contained
    ? DATA.contained.noActionsLeadingSpace
    : DATA.baseline.leadingSpace;
  const slotTrailingSpace = contained ? DATA.contained.trailingSpace : DATA.baseline.trailingSpace;
  const bareTrailingSpace = contained
    ? DATA.contained.noActionsTrailingSpace
    : DATA.baseline.trailingSpace;
  // Icon↔label gaps: 4dp in the expressive style; the baseline's 16dp
  // rows apply only where the corresponding slot exists (they measure to
  // the icon, and a removed slot measures 0).
  const iconLabelGap = () =>
    contained ? DATA.contained.iconLabelGap : hasLeading() ? DATA.baseline.leadingIconLabelSpace : 0;
  const labelTrailingGap = () =>
    contained
      ? DATA.contained.iconLabelGap
      : props.trailingIcon !== null
        ? DATA.baseline.labelTrailingIconSpace
        : 0;

  // Margins: the contained morph (24 unfocused ↔ 12 focused); divided 0.
  const margin = () =>
    contained
      ? focused()
        ? DATA.focus.marginMorph.focused
        : DATA.contained.leadingMargin
      : 0;

  return (
    <View
      role="search"
      testID={props.testID}
      class={props.class}
      style={[
        {
          height: DATA.container.height,
          borderRadius: CONTAINER_RADIUS,
          backgroundColor: tokens.container(),
          marginLeft: margin(),
          marginRight: margin(),
          ...elevationStyle(DATA.container.elevation),
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: hasLeading() ? slotLeadingSpace : bareLeadingSpace,
          paddingRight: hasTrailing() ? slotTrailingSpace : bareTrailingSpace,
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: searchBarColors(tokens, { hovered: true }).container,
      }}
    >
      {/* Leading icon: the non-functional search (or the caller's slot) in
          its 48dp target; the input sits iconLabelGap away. */}
      <If when={hasLeading()}>
        <View
          style={{
            width: contained ? actionTarget : DATA.leadingIcon.size,
            height: contained ? actionTarget : DATA.leadingIcon.size,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {renderIconSlot(leading(), DATA.leadingIcon.size, tokens.leadingIcon())}
        </View>
      </If>
      <View style={{ width: iconLabelGap() }} />
      <Input
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder}
        returnKeyType="search"
        accessibilityLabel={props.accessibilityLabel ?? props.placeholder}
        onFocus={() => {
          focused.set(true);
          props.onFocusChange?.(true);
        }}
        onBlur={() => {
          focused.set(false);
          props.onFocusChange?.(false);
        }}
        onSubmit={(e) => props.onSubmit?.(e.text)}
        ref={(node: YNode) => {
          input = node;
        }}
        testID={props.testID != null ? `${props.testID}-input` : undefined}
        style={[
          typeStyle(DATA.inputText.typeRole),
          {
            flex: 1,
            minWidth: 0,
            color: tokens.inputText(),
            placeholderColor: tokens.supportingText(),
          },
        ]}
      />
      <View style={{ width: labelTrailingGap() }} />
      <If when={clearActive()}>
        <TrailingAction
          icon="close"
          target={actionTarget}
          color={tokens.trailingIcon}
          accessibilityLabel="Clear search"
          onPress={() => {
            props.onChange?.("");
            // Clear keeps input focus (the JSON's behavior.clearKeepsFocus
            // ruling): the user continues typing after the affordance.
            input?.focus();
          }}
          testID={props.testID != null ? `${props.testID}-clear` : undefined}
        />
      </If>
      <If when={props.trailingIcon != null}>
        <TrailingAction
          icon={props.trailingIcon as Exclude<SearchBarIcon, null>}
          target={actionTarget}
          color={tokens.trailingIcon}
          // Named icons get a generic label — callers needing a specific
          // one pass the element escape hatch (it owns its label).
          accessibilityLabel="Search action"
          onPress={typeof props.trailingIcon === "string" ? props.onTrailingIconPress : undefined}
          testID={props.testID != null ? `${props.testID}-action` : undefined}
        />
      </If>
      <If when={props.avatar !== undefined}>
        <View
          testID={props.testID != null ? `${props.testID}-avatar` : undefined}
          style={{
            width: actionTarget,
            height: actionTarget,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* The 30dp corner-full stage (avatar.size/shape): the element
              renders clipped inside it. */}
          <View
            style={{
              width: DATA.avatar.size,
              height: DATA.avatar.size,
              borderRadius: DATA.avatar.size / 2,
              overflow: "hidden",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {props.avatar}
          </View>
        </View>
      </If>
    </View>
  );
}
