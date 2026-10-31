/**
 * MD3 Expressive FAB (floating action button) for nsh, rebuilt on the
 * token-data architecture (L1 ./tokens.json + sys.json → L2
 * ../../foundation/theme.ts; the COLOR rows are component tokens in ./tokens.ts;
 * ../button/index.tsx is the reference implementation this follows).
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
 * - Colors: COMPONENT TOKENS (md.comp.fab.*) in ./tokens.ts —
 *   primary/secondary/tertiary map to the hub's DEFAULT *-container color
 *   styles (the API names predate the hub's rename of primary → primary
 *   container); surface is the baseline surface style (hub: not
 *   recommended with expressive FABs).
 * - Elevation (fab.json): every colorway rests at level 3 and lifts to
 *   level 4 ON HOVER — the FAB token sets KEEP the hover elevation,
 *   unlike the button sets where the hub marked it obsolete; focus/pressed
 *   stay at level 3.
 * - State layers: hover 8% / focus 10% / pressed 10% of the content
 *   (on-*) color (md.sys.state.*). The hub FAB sets have NO disabled
 *   rows — disabled uses the md.sys.state defaults (container on-surface
 *   @12%, content @38%, shadow dropped per the Button elevated
 *   precedent), defined as derivations in ./tokens.ts. Hub a11y
 *   guidance is "Don't disable the FAB" — the prop stays for callers
 *   that need it (fab-menu).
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
 *   ../../foundation/theme.ts documents the math).
 *
 * ── The animated forms (androidx expressive evidence) ─────────────────
 * - The extended FAB's icon is OPTIONAL (hub extended-fab guidelines:
 *   "Unlike standard FABs, extended FABs don't require an icon";
 *   anatomy "Icon (optional)") — a label with no icon hugs the 16/16
 *   leading/trailing space (the icon-label gap exists only between an
 *   icon and a label). fab.json behavior.extendedAnatomy records the
 *   rule (and its inverse: no icon without a label).
 * - `expanded` (androidx's controlled ExtendedFloatingActionButton
 *   boolean) animates the icon-only ↔ labeled states: expanded shows
 *   icon + label, collapsed the tier's icon-only row (`extended` —
 *   extended-fab.small, the labeled form of the REGULAR tier — collapses
 *   to the 56dp medium row: androidx's baseline pair collapses to
 *   FabBaselineTokens.ContainerWidth; the expressive per-size minimums
 *   live in FabTokens files that are NOT vendored). androidx springs the
 *   width on FastSpatial and fades the label on FastEffects (the private
 *   ExtendedFloatingActionButton overload: expandedWidthProgress /
 *   expandedAlphaProgress); nsh AnimatedValue cannot bind width, so the
 *   frames ride ONE LayoutAnimation spring and the label fades through
 *   the create/delete opacity phases — the floating-toolbar expandMorph
 *   mapping (damping 0.9 / 250 ms, the fastSpatial projection).
 * - [[AnimatedFab]] is the hub FABs page's "Animated" example (the
 *   Expressive shape-morphing FAB; guidelines §Behaviors/Expanding: "the
 *   FAB can expand and adapt to any shape"): the container draws on a
 *   Canvas (a cookie silhouette has no borderRadius form) and springs
 *   between the circle and the official 9-sided cookie per the
 *   controlled `shape` prop, on the default spatial spring (motion.ts:
 *   "container morphs"). Deltas: no elevation shadow and no hover/focus/
 *   pressed state layers on the morphing silhouette — nsh Canvas shadows
 *   cannot offset downward (CanvasProperties has no shadowOffset), and
 *   the View state layers + the ported ink need a rounded frame to
 *   clip/blend against; pressed feedback is the morph plus the shared
 *   0.97 squash (no native Android ripple either).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (the body runs once per mount) — size/variant/label resolution
 * therefore lives in `computed`s (fab-menu flips size with its label
 * dynamically), and every token read sits inside a JSX expression.
 */

import type { JSX } from "nsh";
import { Animated, computed, createAnimatedValue, createMotion, effect, LayoutAnimation } from "nsh";
import { Canvas, Text, View, platform } from "nsh";

import { FAB_TOKENS } from "./tokens";
import { useCompTokens } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { SPRING_DEFAULT_SPATIAL, SPRING_FAST_SPATIAL } from "../../foundation/motion";
import { createRipple } from "../../foundation/ripple";
import type { Shape, Vertex } from "../../foundation/shape";
import { LOADING_INDICATOR_SHAPES } from "../loading-indicator";
import {toVertices, VERTEX_COUNT} from "../../foundation/shape";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";

import fabData from "./tokens.json";

import type { FabTokenContract } from "./tokens";

export * from "./tokens";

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
   * colorway) or an element (caller owns size and color). OPTIONAL on a
   * labeled (extended) form — the hub extended-fab guidelines: extended
   * FABs don't require an icon (and can't show one without a label).
   * Icon-only forms need one or there is nothing to press into. */
  icon?: FabIcon;
  /** Label text; its presence renders the extended (labeled) form. */
  label?: string;
  /** CONTROLLED, androidx's ExtendedFloatingActionButton boolean: true
   * shows icon + label, false collapses to the tier's icon-only FAB
   * (width/padding spring via one LayoutAnimation, the label fades —
   * see the header §animated forms). Leave undefined for the static
   * form (labeled iff `label` is set). Meaningless without a `label`. */
  expanded?: boolean;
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
/** The NON-COLOR columns of one colorway row in ./tokens.json — the
 * elevation set only; the color rows are ./tokens.ts. */
interface VariantData {
  elevation: { rest: ElevationLevel; focus: ElevationLevel; pressed: ElevationLevel };
  hoverElevation: { level: ElevationLevel };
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

/** The icon-only form the controlled `expanded` collapse lands on: the
 * tier's own row — except `extended` (extended-fab.small IS the labeled
 * form of the REGULAR tier), which collapses to the 56dp medium row
 * (androidx's baseline pair: collapsed minWidth =
 * FabBaselineTokens.ContainerWidth, the regular FAB width). */
function collapsedMetrics(size: FabSize): SizeData {
  return size === "extended" ? SIZES.medium : SIZES[size];
}

/** The animated expand/collapse morph (header §animated forms): ONE
 * LayoutAnimation config for both directions — the frames spring carries
 * the width/padding collapse (androidx: FastSpatial), the create/delete
 * opacity phases fade the label (androidx: FastEffects). AnimatedValue
 * cannot bind width; this is the floating-toolbar expandMorph mapping
 * (the fastSpatial projection: damping 0.9 / 250 ms). */
const EXPAND_LAYOUT_SPRING: import("nsh").LayoutAnimationConfig = {
  duration: 250,
  update: { type: "spring", springDamping: 0.9 },
  create: { type: "spring", springDamping: 0.9, property: "opacity" },
  delete: { type: "spring", springDamping: 0.9, property: "opacity" },
};

/** The flat composite of the state layer over the container color (all
 * four FAB colorways have opaque containers), per ./theme
 * stateLayerBackground. */
function layerBackground(container: string, stateLayer: string, alpha: number): string {
  return blend(container, stateLayer, alpha);
}

/** Renders the icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched; absent → nothing — the text-only extended
 * form). */
function renderIconSlot(spec: FabIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? (
    <Icon name={spec as IconName} size={size} color={color} />
  ) : (
    spec
  );
}

/** The screen's most important action, floating above the content —
 * small/medium/large icon-only forms plus the labeled extended form, in
 * the four hub colorways; the extended form may omit the icon, and a
 * controlled `expanded` animates the icon-only ↔ labeled states. */
export function Fab(props: FabProps) {
  const ripple = createRipple();
  const press = createMotion();
  /** The FAB's own component tokens (md.comp.fab.*), bound to the nearest
   * theme. Bound here, in the body, because a context lookup happens once;
   * this is also why an UNREGISTERED FAB still renders: the color defaults
   * live in the component's definition, not in the app's theme type. */
  const tokens = useCompTokens<FabTokenContract>("fab", FAB_TOKENS);

  // The visible label: static (labeled iff `label`) unless the caller
  // controls `expanded` — then only while expanded (header §animated).
  const labeled = () =>
    props.expanded === undefined
      ? props.label != null
      : props.expanded && props.label != null;

  // Announce the frame change BEFORE the caller's commit lands (the
  // floating-toolbar §expanded pattern): the effect re-runs on the
  // controlled prop flip; a layout-animation command LEADS the batch it
  // lands in, so the commit the signal write produces animates.
  let prevExpanded = props.expanded;
  effect(() => {
    const expanded = props.expanded;
    if (expanded === undefined || expanded === prevExpanded) return;
    prevExpanded = expanded;
    LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING);
  });

  // Reactive resolution: fab-menu switches size (and label) dynamically,
  // so the merged form and colorway data must track the props.
  const m = computed(() => {
    const size = props.size ?? "medium";
    if (props.expanded === undefined) return metrics(size, props.label != null);
    return labeled() ? metrics(size, true) : collapsedMetrics(size);
  });
  const v = computed(() => VARIANTS[props.variant ?? "primary"]);
  // icon.color and (extended) label-text.color are the same token in
  // every FAB colorway set — one color serves both.
  const set = () => tokens[props.variant ?? "primary"];
  const contentColor = computed(() =>
    props.disabled ? set().disabledContent() : set().content(),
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
          color: withAlpha(set().stateLayer(), STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        {
          height: m().height,
          width: labeled() ? undefined : m().width,
          paddingLeft: labeled() ? m().leadingSpace : undefined,
          paddingRight: labeled() ? m().trailingSpace : undefined,
          borderRadius: cornerRadius(m().shape, m().height),
          backgroundColor: set().container(),
          ...elevationStyle(v().elevation.rest),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          columnGap: labeled() ? m().iconLabelSpace : undefined,
          alignSelf: "flex-start",
          transitionProperty: "backgroundColor, boxShadow, borderRadius",
          ...springTransition(spring("fastEffects")),
          overflow: "hidden",
        },
        press.style,
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layerBackground(
          set().container(),
          set().stateLayer(),
          STATE_LAYER_OPACITY.hover,
        ),
        // The hub FAB sets KEEP hover elevation (L3 → L4), unlike buttons.
        ...elevationStyle(v().hoverElevation.level),
      }}
      focusStyle={{
        backgroundColor: layerBackground(
          set().container(),
          set().stateLayer(),
          STATE_LAYER_OPACITY.focus,
        ),
      }}
      disabledStyle={{
        backgroundColor: set().disabledContainer(),
        // No disabled tokens in the hub sets: shadow dropped per the
        // Button elevated precedent (see fab.json disabledSource).
        boxShadow: "none",
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded
       * frame (overflow:hidden above); color = content color. */}
      {IS_ANDROID ? null : ripple.ink(set().stateLayer())}
      {renderIconSlot(props.icon, m().iconSize, contentColor())}
      {labeled() ? (
        <Text style={[labelTypeStyle(), { color: contentColor() }]}>{props.label}</Text>
      ) : null}
    </View>
  );
}

/** Alias of [[Fab]] (the plan's name for the component). */
export const FAB = Fab;
export type FABProps = FabProps;

// ── The Animated FAB (the hub FABs page's Expressive shape morph) ──────

/** The two container silhouettes [[AnimatedFab]] morphs between, as
 * radius tables on the shared 72-vertex grid (./shape): the circle is
 * the trivial r(θ) = 1 table; the cookie is the official 9-sided cookie —
 * LOADING_INDICATOR_SHAPES[1] (../loading-indicator/tokens.json
 * officialSequence; construction src/foundation/tokens/material-shapes.json
 * `cookie9Sided`, verbatim androidx MaterialShapes.kt). Exported so the
 * headless tests can pin the geometry (they cannot read canvas pixels —
 * the evidence-boundary pattern). */
export const ANIMATED_FAB_SHAPES: { circle: Shape; cookie: Shape } = {
  circle: new Array<number>(VERTEX_COUNT).fill(1),
  cookie: LOADING_INDICATOR_SHAPES[1],
};

/** The canvas points of one [[AnimatedFab]] endpoint: the endpoint's
 * radius table scaled to the canvas (half-point inset keeps the
 * anti-aliased edge inside) and CENTERED on the canvas middle. The pure
 * transform the draw paths — its bounds are pinned headlessly (the
 * centering is a draw-origin regression this export exists to catch; see
 * fab.test.tsx). Pure data-in/data-out: call it inside the draw when the
 * measured canvas size is known. */
export function animatedFabPoints(shape: AnimatedFabShape, canvasSize: number): readonly Vertex[] {
  const radii = shape === "cookie" ? ANIMATED_FAB_SHAPES.cookie : ANIMATED_FAB_SHAPES.circle;
  const radius = Math.max(0, canvasSize / 2 - 0.5);
  return toVertices(radii).map(([x, y]) => [
    canvasSize / 2 + x * radius,
    canvasSize / 2 + y * radius,
  ] as const);
}

export type AnimatedFabShape = "circle" | "cookie";

export interface AnimatedFabProps {
  /** Container emphasis — the same four colorways as [[Fab]]. */
  variant?: FabVariant;
  /** CONTROLLED silhouette: "circle" (default) or "cookie". Flips ride
   * the default spatial spring (motion.ts: "container morphs") — the
   * hub FABs page's "Animated" example, the Expressive FAB whose shape
   * morphs on interaction (guidelines §Behaviors/Expanding: "the FAB
   * can expand and adapt to any shape"). */
  shape?: AnimatedFabShape;
  /** The icon: a name (sized + colored per the medium form's tokens) or
   * an element (caller owns size and color). */
  icon: FabIcon;
  /** What screen readers read (the canvas draws no text). */
  accessibilityLabel?: string;
  /** Ignores presses and draws the md.sys.state disabled treatment
   * (container 12% / content 38% — the Fab precedent). */
  disabled?: boolean;
  onPress?: () => void;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

/**
 * The Expressive "Animated" FAB: the container draws as a Canvas path
 * (a cookie silhouette has no borderRadius form) and springs between
 * the circle and the official 9-sided cookie behind the icon. Press
 * feedback is the morph plus the shared 0.97 squash — no elevation
 * shadow, no state layers, no ink/ripple on the morphing silhouette
 * (header §animated forms records the framework limits).
 */
export function AnimatedFab(props: AnimatedFabProps) {
  const press = createMotion();
  /** The FAB's own component tokens (md.comp.fab.*) — the animated form
   * draws the same colorway rows (see [[Fab]]). */
  const tokens = useCompTokens<FabTokenContract>("fab", FAB_TOKENS);
  // The morph progress: 0 = circle, 1 = cookie — ONE spring retargeted
  // per silhouette flip (critically damped: it never overshoots past an
  // endpoint, so no clamping).
  const morph = createAnimatedValue(0);
  effect(() => {
    Animated.spring(morph, {
      toValue: props.shape === "cookie" ? 1 : 0,
      ...SPRING_DEFAULT_SPATIAL,
    }).start();
  });

  const set = () => tokens[props.variant ?? "primary"];
  const containerColor = () =>
    props.disabled ? set().disabledContainer() : set().container();
  const contentColor = () =>
    props.disabled ? set().disabledContent() : set().content();

  // The Expressive recommended tier (md.comp.fab — the 56dp regular FAB)
  // pins the footprint and the icon size.
  const size = SIZES.medium;

  return (
    <View
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={props.disabled ? { disabled: true } : undefined}
      testID={props.testID}
      onPressDown={() => {
        if (!props.disabled) {
          Animated.spring(press.scale, { toValue: 0.97, ...SPRING_FAST_SPATIAL }).start();
        }
      }}
      onPressUp={() => {
        if (!props.disabled) {
          Animated.spring(press.scale, { toValue: 1, ...SPRING_FAST_SPATIAL }).start();
        }
      }}
      class={props.class}
      style={[
        {
          height: size.height,
          width: size.width,
          alignItems: "center",
          justifyContent: "center",
          alignSelf: "flex-start",
        },
        press.style,
        props.style,
      ]}
    >
      {/* The morphing silhouette: per-vertex radius interpolation on the
       * shared grid (the loading-indicator draw pattern — animated
       * values replay natively, no JS per frame). The points come from
       * [[animatedFabPoints]] — already CENTERED in canvas space (the
       * bounds pin in fab.test.tsx guards the origin). The draw re-runs
       * when the colorway/disabled signals change; the morph animates
       * without re-running it. */}
      <Canvas
        style={{ position: "absolute", left: 0, top: 0, width: size.width, height: size.height }}
        draw={(cx, { width }) => {
          const circle = animatedFabPoints("circle", width);
          const cookie = animatedFabPoints("cookie", width);
          cx.fillStyle = containerColor();
          cx.beginPath();
          for (let i = 0; i < VERTEX_COUNT; i++) {
            const x = morph.interpolate({
              inputRange: [0, 1],
              outputRange: [circle[i][0], cookie[i][0]],
            });
            const y = morph.interpolate({
              inputRange: [0, 1],
              outputRange: [circle[i][1], cookie[i][1]],
            });
            if (i === 0) {
              cx.moveTo(x, y);
            } else {
              cx.lineTo(x, y);
            }
          }
          cx.closePath();
          cx.fill();
        }}
      />
      {renderIconSlot(props.icon, size.iconSize, contentColor())}
    </View>
  );
}
