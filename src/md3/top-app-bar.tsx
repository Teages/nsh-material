/**
 * MD3 top app bar for nsh: `TopAppBar` in the M3 sizes, plus the
 * center-aligned variant and elevate-on-scroll
 * (component-catalog.md §App Bar (Top), §624-661).
 *
 * - "small" (default): 64 high — a single row of the leading icon (24px
 *   slot), the `title-large` title and the trailing actions. Catalog CSS
 *   §648-657: `padding: 0 4px`, `gap: 4px`, title `padding: 0 12px`
 *   (px-1 / gap-1, title px-3). With `centerAligned` the title draws
 *   centered (`text-center`) — the catalog table §624-630 "Center-aligned"
 *   row: 64dp high, centered title, leading/actions at the sides; the
 *   center-aligned variant is 64dp only, so `centerAligned` applies just
 *   under `size="small"` (ignored for medium/large). The title centers
 *   within the leading↔actions span (flex-1); exact bar-centering would
 *   need measuring both sides.
 * - "medium": 112 high, "large": 152 high — the leading icon and actions
 *   stay in a 64-high top row while the `headline-*` title sits at the
 *   bottom left. These are the scrolled-down morph targets of the
 *   expressive spec and are drawn statically here.
 *
 * Elevate on scroll (`scrollValue`, catalog table §624-630 rows small and
 * center-aligned: "Elevate on scroll"; scrolled state CSS §659
 * `.md3-top-app-bar--scrolled { background: var(--md-sys-color-surface-container) }`):
 * pass the caller's `Scroll` `scrollValue` and once the content has
 * scrolled ≥ 8dp the bar tints `md-surface-container` and takes
 * `ELEVATION.L2` (./tokens; typography-and-shape.md §276-283 elevation
 * mapping). The background is scroll-linked natively —
 * `diffClamp(0, 8)` interpolated `md-surface` → `md-surface-container`,
 * bound as `backgroundColor` (animation.md §Interpolation clamps by
 * default, §diffClamp). `boxShadow` cannot be bound or interpolated, so it
 * flips on a signal at the threshold: an effect polls the value's
 * `getValue()` (AnimatedValue has no change event) every `DURATION.short2`
 * and the flip eases over `DURATION.short3` with `EASING_STANDARD`
 * (./motion) via a `box-shadow` transition.
 *
 * NOTE (audit P1 scope): the catalog's medium/large "Collapse to small on
 * scroll" needs a layout-animation handoff between the two heights — this
 * prop only elevates; the size morph (collapse) is future work. The 8dp
 * threshold is the audit's working value (the catalog gives no distance).
 * The interpolated colors are sampled at mount, so an appearance (light/
 * dark) switch mid-scroll would keep the mounted pair until remount.
 *
 * The bar is a `header` landmark. `leading` and `actions` are
 * caller-provided elements (typically `<Icon name="…" />` or
 * `<IconButton>`s from ./button) which draw their own colors — use
 * `md-on-surface` for plain icons.
 */

import type { JSX } from "nsh";
import { cleanup, effect, signal, token, Text, View } from "nsh";
import { DURATION, EASING_STANDARD } from "./motion";
import { ELEVATION } from "./tokens";

/** Scroll offset (dp) past which the bar elevates — the audit task's
 * threshold; the catalog's "Elevate on scroll" (§628) gives no distance. */
const ELEVATE_SCROLL_THRESHOLD = 8;

/** EASING_STANDARD (./motion) as the CSS string `transitionTimingFunction`
 * takes (animation.md §Transitions: names or `cubic-bezier(…)`); derived
 * from the export so no easing value is restated. The assertion narrows the
 * `Easing` union to the Bézier form EASING_STANDARD is documented as. */
const EASE_STANDARD_CSS = `cubic-bezier(${(EASING_STANDARD as [number, number, number, number]).join(", ")})` as `cubic-bezier(${string})`;

export type TopAppBarSize = "small" | "medium" | "large";

export interface TopAppBarProps {
  /** The page title. */
  title: string;
  /** Leading element — usually a menu/back `<Icon name="…" size={24} />`. */
  leading?: JSX.Element;
  /** Trailing action elements (usually icon buttons), spaced with gap-1. */
  actions?: JSX.Element[];
  /** "small" 64 (default), "medium" 112 or "large" 152 high. */
  size?: TopAppBarSize;
  /** Center-aligned small bar (catalog §624-630 "Center-aligned" row):
   * 64 high, title centered, leading/actions at the sides. Only applied
   * under `size="small"` — the center-aligned variant is 64dp only. */
  centerAligned?: boolean;
  /** A `Scroll`'s `scrollValue` (caller-owned): elevate on scroll — past
   * 8dp the bar tints `md-surface-container` (catalog §659) and gains
   * `ELEVATION.L2` (./tokens). Only elevates; the medium/large → small
   * collapse morph is not wired (see file header). */
  scrollValue?: import("nsh").AnimatedValue;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** Height and title style per size. */
const APP_BAR_SIZES: Record<TopAppBarSize, { height: string; title: string }> = {
  small: { height: "h-16", title: "text-md-title-lg" },
  medium: { height: "h-28", title: "text-md-headline-md" },
  large: { height: "h-38", title: "text-md-headline-lg" },
};

/** The top app bar of a screen: a title with optional leading icon and actions. */
export function TopAppBar(props: TopAppBarProps) {
  const size = () => props.size ?? "small";
  // Elevated (scrolled past the threshold) — flips the box-shadow.
  const elevated = signal(false);

  // Scroll-linked background, built once per instance: 0..8dp of scroll
  // maps md-surface → md-surface-container (catalog §648-659), clamped and
  // evaluated on the UI thread (animation.md §Interpolation / §diffClamp).
  const scrollBg = props.scrollValue
    ? props.scrollValue
        .diffClamp(0, ELEVATE_SCROLL_THRESHOLD)
        .interpolate({
          inputRange: [0, ELEVATE_SCROLL_THRESHOLD],
          outputRange: [token("md-surface"), token("md-surface-container")],
        })
    : undefined;

  // The shadow can't be bound (animation.md §Animated values: bindable
  // style props are opacity, colors, shadow color/opacity/radius and
  // transforms) and AnimatedValue has no change event, so poll `getValue()`
  // — every DURATION.short2; the flip itself eases over DURATION.short3,
  // hiding the poll's granularity. (A native-only alternative would stack
  // a transparent elevation layer whose opacity interpolates with the
  // scroll; the threshold flip follows the audit's prescription.)
  effect(() => {
    const scrollValue = props.scrollValue;
    if (!scrollValue) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      while (alive) {
        const y = await scrollValue.getValue();
        if (!alive) return;
        elevated.set(y >= ELEVATE_SCROLL_THRESHOLD);
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, DURATION.short2);
        });
      }
    };
    void poll();
    cleanup(() => {
      alive = false;
      clearTimeout(timer);
    });
  });

  return (
    <View
      testID={props.testID}
      role="header"
      class={`${APP_BAR_SIZES[size()].height} ${scrollBg ? "" : "bg-md-surface"} ${props.class ?? ""}`}
      style={[
        {
          // Scrolled state (catalog §659): surface → surface-container.
          ...(scrollBg
            ? {
                backgroundColor: scrollBg,
                transitionProperty: "box-shadow",
                transitionDuration: DURATION.short3,
                transitionTimingFunction: EASE_STANDARD_CSS,
              }
            : {}),
        },
        { boxShadow: elevated() ? ELEVATION.L2 : "none" },
        props.style,
      ]}
    >
      <If
        when={size() !== "small"}
        else={
          <If
            when={props.centerAligned}
            else={
              /* Small: catalog CSS §648-657 — padding 0 4px (px-1),
                 gap 4px (gap-1); title flex:1 + padding 0 12px (px-3). */
              <View class="flex-1 flex-row items-center gap-1 px-1">
                {props.leading}
                <Text
                  class="flex-1 px-3 text-md-title-lg text-md-on-surface"
                  numberOfLines={1}
                >
                  {props.title}
                </Text>
                <View class="flex-row items-center gap-1">
                  <Each of={props.actions ?? []}>
                    {(action) => <View class="items-center justify-center">{action()}</View>}
                  </Each>
                </View>
              </View>
            }
          >
            {/* Center-aligned small (catalog table §624-630
                "Center-aligned"): the title draws centered between the
                leading icon and the actions (flex-1 + text-center). */}
            <View class="flex-1 flex-row items-center gap-1 px-1">
              {props.leading}
              <Text
                class="flex-1 px-3 text-center text-md-title-lg text-md-on-surface"
                numberOfLines={1}
              >
                {props.title}
              </Text>
              <View class="flex-row items-center gap-1">
                <Each of={props.actions ?? []}>
                  {(action) => <View class="items-center justify-center">{action()}</View>}
                </Each>
              </View>
            </View>
          </If>
        }
      >
        {/* Medium/large: chrome row on top (same px-1/gap-1 as the small
            bar, catalog §648-656), headline title at the bottom left. */}
        <View class="flex-1">
          <View class="h-16 flex-row items-center gap-1 px-1">
            {props.leading}
            <View class="flex-1" />
            <View class="flex-row items-center gap-1">
              <Each of={props.actions ?? []}>
                {(action) => <View class="items-center justify-center">{action()}</View>}
              </Each>
            </View>
          </View>
          <View class="flex-1 justify-end px-4 pb-4">
            <Text class={`${APP_BAR_SIZES[size()].title} text-md-on-surface`}>
              {props.title}
            </Text>
          </View>
        </View>
      </If>
    </View>
  );
}
