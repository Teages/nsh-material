/**
 * MD3 Expressive app bars for nsh: the `TopAppBar` family, rebuilt on the
 * token-data architecture (L1 ./tokens/top-app-bar.json → L2 ./theme.ts →
 * this renderer; wave R8a). The hub renamed the component to APP BAR —
 * the active sets are md.comp.app-bar (common) + .small +
 * .medium-flexible + .large-flexible; this file keeps the legacy
 * top-app-bar name/API and maps it onto them (apiMapping in the JSON).
 *
 * ── Where every value comes from (all in ./tokens/top-app-bar.json,
 *    sources cited there and in docs/tokens.md) ─────────────────────────
 * - Sizes: small → md.comp.app-bar.small (64dp, title-large); medium →
 *   medium flexible (112dp, headline-medium; 136dp with a subtitle);
 *   large → large flexible (120dp, display-small; 152dp with a subtitle).
 *   The hub deprecates the baseline medium/large bars ("Not recommended —
 *   use the flexible bars"), so the API large bar's no-subtitle height is
 *   120 (was 152) with a display-small title — spec-forced legacyDelta,
 *   recorded in the JSON (the 152 survives as the with-subtitle height).
 * - Colors: container surface, ON SCROLL surface-container, title
 *   on-surface, subtitle on-surface-variant, leading icon on-surface,
 *   trailing icon on-surface-variant (common set; androidx v14 agrees).
 * - Elevation: level0 at rest, level2 on scroll — the M3 separation from
 *   body content is the tonal FILL; the level-2 shadow rides with it per
 *   the active set (the deprecated sets' on-scroll shadow-color row is a
 *   hub-recorded bug and is NOT applied).
 * - Layout: container leading/trailing space 4dp, icon-button space 0dp,
 *   icon 24dp; two-row bars split at the small height (64dp) with the
 *   small title styles in the top row (androidx TwoRowsTopAppBar); the
 *   expanded title sits titleBottomPadding (24/28dp) above the bottom
 *   edge, fit-clamped to the row height (androidx measures from the
 *   BASELINE — no nsh metric; projection recorded in the JSON).
 * - Title start inset 12dp when no leading icon (androidx
 *   TopAppBarTitleInset = 16 − 4).
 *
 * ── Single press-feedback strategy ─────────────────────────────────────
 * The bar is a header LANDMARK, not a control: no app-bar set defines a
 * press state, and hub accessibility pins the touch ripple to the icon
 * BUTTONS inside the slots. Those are caller elements (typically
 * IconButtons) carrying their own ripple per the strategy (Android native
 * `android.ripple`, the ported ./ripple ink elsewhere) — the bar adds no
 * ripple host and no interaction-state overlay children.
 *
 * ── Icon contract (Button precedent) ───────────────────────────────────
 * `leading` and each action accept an icon NAME or a JSX element. A name
 * is rendered at 24dp in the set's slot color (leading on-surface,
 * actions on-surface-variant — decorative, non-interactive); an element
 * renders as-is (typically an IconButton, which owns its colors/press).
 *
 * ── Scroll behavior (caller-controlled divergence) ─────────────────────
 * androidx drives bars with a nested-scroll TopAppBarScrollBehavior
 * (pinned / enter-always / exit-until-collapsed with snap+fling); nsh
 * offers only a caller-owned `scrollValue`. Kept from the legacy build:
 * past 8dp of scroll the bar tints surface-container and gains the level-2
 * shadow (scroll-LINKED color interpolation + polled threshold flip —
 * boxShadow cannot be bound and AnimatedValue has no change event, so the
 * poll runs every 100ms; the color pair is sampled at MOUNT, an appearance
 * switch mid-scroll keeps the mounted pair until remount), and
 * `collapseOnScroll` flips medium/large bars to their small phase past
 * expandedHeight − 64 (LayoutAnimation.spring phase flip; the collapsed
 * phase renders the SMALL set's title/subtitle styles). All thresholds and
 * projections are recorded in the JSON; exit-off-screen behaviors are
 * notExposed (no offset animation host).
 *
 * ── Deviations (framework limits, not choices) ─────────────────────────
 * - The centered title centers within the leading↔actions span (no side
 *   measuring); androidx centers across the full bar width.
 * - Small/collapsed titles clamp to 1 line (hub: don't wrap small);
 *   flexible titles wrap freely (hub: don't truncate; a 2-line cap needs
 *   measurement).
 *
 * The bar is a `header` landmark. Legacy API surface preserved:
 * `title`, `leading`, `actions`, `size`, `centerAligned`, `scrollValue`,
 * `collapseOnScroll`, `class`, `style`, `testID`; new additive
 * capabilities: `subtitle`, icon-name slots.
 */

import type { JSX } from "nsh";
import { cleanup, effect, LayoutAnimation, signal, Text, View } from "nsh";

import { Icon, type IconName } from "./icon";
import {
  bezier,
  duration,
  elevationStyle,
  role,
  typeStyle,
  type RoleName,
  type TypeRole,
} from "./theme";
import barData from "./tokens/top-app-bar.json";

export type TopAppBarSize = "small" | "medium" | "large";

/** An icon slot: a name from ./icon (rendered at the icon-size token in
 * the slot's color) or a caller-built element (caller owns size, color
 * and interaction — typically an IconButton). */
export type TopAppBarIcon = IconName | JSX.Element;

export interface TopAppBarProps {
  /** The page title. */
  title: string;
  /** Optional subtitle under the title (hub anatomy; drives the
   * with-subtitle heights 136/152 on medium/large). */
  subtitle?: string;
  /** Leading element — a navigation icon NAME or usually a menu/back
   * `<IconButton>` / `<Icon name="…" size={24} />` element. */
  leading?: TopAppBarIcon;
  /** Trailing action elements (usually IconButtons), spaced with the
   * 0dp icon-button-space token. */
  actions?: TopAppBarIcon[];
  /** "small" 64 (default), "medium" 112/136 or "large" 120/152 high —
   * the hub's small / medium-flexible / large-flexible sets. */
  size?: TopAppBarSize;
  /** Centered title configuration (hub: the center-aligned top app bar
   * merged into the small bar's configuration; applied on ALL sizes —
   * androidx expressive centers every bar's title on request). */
  centerAligned?: boolean;
  /** A `Scroll`'s `scrollValue` (caller-owned): past 8dp of scroll the
   * bar tints `surface-container` and gains the level-2 elevation; with
   * `collapseOnScroll` it also drives the medium/large → small collapse. */
  scrollValue?: import("nsh").AnimatedValue;
  /** Collapse to the small phase on scroll: only effective on
   * medium/large bars that also receive `scrollValue` — past
   * expandedHeight − 64 the bar springs to the small phase (64 high,
   * title-large title, label-medium subtitle) and scrolling back past
   * the threshold re-expands it. Ignored on small bars (nothing to
   * collapse) and without `scrollValue`. */
  collapseOnScroll?: boolean;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface CommonData {
  containerColor: RoleName;
  onScrollContainerColor: RoleName;
  titleColor: RoleName;
  subtitleColor: RoleName;
  leadingIconColor: RoleName;
  trailingIconColor: RoleName;
  leadingSpace: number;
  trailingSpace: number;
  iconButtonSpace: number;
  iconSize: number;
}
interface SizeData {
  height: number;
  withSubtitleHeight: number | null;
  titleFont: string;
  subtitleFont: string;
  titleBottomPadding?: number;
}
interface LayoutData {
  titleHorizontalPadding: number;
  titleInset: number;
  actionsGap: number;
  smallRowHeight: number;
}

const COMMON = barData.common as unknown as CommonData;
const SIZES = barData.size as unknown as Record<TopAppBarSize, SizeData>;
const LAYOUT = barData.layout as unknown as LayoutData;

/** The scrolled box-shadow (elevation level2, sys.json legacy-mirror
 * strings) — extracted once; the rest state is "none". */
const SCROLLED_SHADOW = elevationStyle("level2").boxShadow as string;

/** The colors of the bar for a scroll state, resolved through the theme
 * roles. Exported because the headless tests can only read TEXT spans
 * (spanStyle) and the bar's containers are Views — the fixture binds
 * probe Texts to this same resolver; the CDP probe is the visual
 * cross-check (docs/tokens.md verification status). Pure role resolution:
 * call it inside JSX/computed when it must be reactive. */
export function topAppBarColors(state: { scrolled?: boolean } = {}): {
  container: string;
  title: string;
  subtitle: string;
  leadingIcon: string;
  trailingIcon: string;
} {
  return {
    container: role(state.scrolled ? COMMON.onScrollContainerColor : COMMON.containerColor),
    title: role(COMMON.titleColor),
    subtitle: role(COMMON.subtitleColor),
    leadingIcon: role(COMMON.leadingIconColor),
    trailingIcon: role(COMMON.trailingIconColor),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). */
function renderSlot(
  spec: TopAppBarIcon | undefined,
  color: string,
): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? (
    <Icon name={spec as IconName} size={COMMON.iconSize} color={color} />
  ) : (
    spec
  );
}

/** The expanded container height of a size, honoring the with-subtitle
 * row (null on small — the small bar stays 64 with a subtitle). */
function expandedHeight(size: TopAppBarSize, subtitle: string | undefined): number {
  const s = SIZES[size];
  return subtitle !== undefined && s.withSubtitleHeight !== null ? s.withSubtitleHeight : s.height;
}

/** The fit-clamped bottom padding of an expanded title block (see
 * layout.titleBottomPaddingProjection in the JSON): the token, never
 * exceeding what the row can hold (androidx measures from the title
 * BASELINE and clamps the same way — no nsh baseline metric). */
function titleBottomPadding(size: TopAppBarSize, subtitle: string | undefined): number {
  const s = SIZES[size];
  const token = s.titleBottomPadding ?? 0;
  const row = expandedHeight(size, subtitle) - LAYOUT.smallRowHeight;
  const subtitleLh = subtitle !== undefined ? (typeStyle(s.subtitleFont as TypeRole).lineHeight ?? 0) : 0;
  const titleLh = typeStyle(s.titleFont as TypeRole).lineHeight ?? 0;
  return Math.max(0, Math.min(token, row - titleLh - subtitleLh));
}

/** The top app bar of a screen: a title (and optional subtitle) with a
 * leading navigation icon and trailing actions, in the three Expressive
 * sizes, tinting/elevating on scroll and (medium/large, opted in)
 * collapsing to the small phase.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every role() read therefore lives
 * directly inside a JSX expression, so theme and appearance switches
 * re-resolve the colors. */
export function TopAppBar(props: TopAppBarProps) {
  // Elevated (scrolled past the threshold) — flips the box-shadow.
  const elevated = signal(false);
  // Collapsed (scrolled past the collapse threshold) — flips the bar's
  // layout phase (height + title styles). Only ever set when a
  // medium/large bar gets both `collapseOnScroll` and `scrollValue`
  // (guarded at the single write site in the poll below).
  const collapsed = signal(false);

  // Scroll-linked background, built once per instance: 0..threshold dp of
  // scroll maps surface → surface-container (the on-scroll rows), clamped
  // and evaluated on the UI thread. DEVIATION (JSON motion.tintInterpolation):
  // the color pair is sampled at MOUNT — an appearance switch mid-scroll
  // keeps the mounted pair until remount.
  const scrollBg = props.scrollValue
    ? props.scrollValue
        .diffClamp(0, barData.scroll.elevateThreshold)
        .interpolate({
          inputRange: [0, barData.scroll.elevateThreshold],
          outputRange: [role("surface"), role("surfaceContainer")],
        })
    : undefined;

  // The shadow can't be bound (boxShadow is outside the bindable set) and
  // AnimatedValue has no change event, so poll `getValue()` every
  // duration short2 (100ms); the flip itself eases over short3 with the
  // standard easing (JSON motion.shadowFlip). The same read drives the
  // collapse phase below — one poll, two threshold flips, no extra timer.
  effect(() => {
    const scrollValue = props.scrollValue;
    if (!scrollValue) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      while (alive) {
        const y = await scrollValue.getValue();
        if (!alive) return;
        elevated.set(y >= barData.scroll.elevateThreshold);
        // Collapse phase flip (guidelines: flexible bars "can transform
        // into small app bars… until the page is scrolled back to the
        // top"): only when the bar opted in via `collapseOnScroll` and is
        // actually a medium/large bar. Reads of `props.*` here run after
        // the first `await`, outside the effect's tracking scope, so a
        // prop change is picked up per tick without re-subscribing.
        const collapsingSize =
          props.collapseOnScroll && (props.size === "medium" || props.size === "large")
            ? props.size
            : undefined;
        if (collapsingSize) {
          const next =
            y >= expandedHeight(collapsingSize, props.subtitle) - LAYOUT.smallRowHeight;
          if (next !== collapsed()) {
            // CSS can't morph continuously between the two phases (the
            // height and the title styles swap in one commit), so the
            // switch is a phase flip: configure the spring for the NEXT
            // commit (animation.md §LayoutAnimation), then flip.
            LayoutAnimation.spring();
            collapsed.set(next);
          }
        }
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, duration("short2"));
        });
      }
    };
    void poll();
    cleanup(() => {
      alive = false;
      clearTimeout(timer);
    });
  });

  // Height follows the collapse phase: the small height (64) when
  // collapsed, the size's own (with-subtitle honored) otherwise.
  const barHeight = () =>
    collapsed() ? LAYOUT.smallRowHeight : expandedHeight(props.size ?? "small", props.subtitle);

  // The actions row (shared by both phases): icon names render at the
  // icon-size token in the trailing-icon color (decorative); elements
  // (IconButtons) pass through, spaced with the 0dp icon-button-space.
  const actionsRow = (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        columnGap: COMMON.iconButtonSpace,
      }}
    >
      <Each of={props.actions ?? []}>
        {(action) =>
          typeof action === "string" ? (
            <Icon
              name={action as IconName}
              size={COMMON.iconSize}
              color={role(COMMON.trailingIconColor)}
            />
          ) : (
            action
          )
        }
      </Each>
    </View>
  );

  // The title + subtitle texts of the CURRENT phase, inlined per phase
  // (nsh re-evaluates JSX expressions, so the reads below are live).
  // Collapsed uses the SMALL set's styles (androidx renders the small
  // title/subtitle in its top row); the expanded flexible phase uses the
  // size's own. Small/collapsed titles clamp to 1 line (hub: don't wrap
  // small); flexible titles wrap freely (hub: don't truncate).

  // The single-row phase: small bars always, flexible bars when collapsed.
  // Title start inset: the title's own 4dp horizontal padding, plus the
  // 12dp inset only when no leading icon fills it (androidx
  // TopAppBarTitleInset). The title centers within the leading↔actions
  // span (deviation — androidx centers across the full bar width).
  const singleRow = (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: COMMON.leadingSpace,
        paddingRight: COMMON.trailingSpace,
      }}
    >
      {renderSlot(props.leading, role(COMMON.leadingIconColor))}
      <View
        style={{
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
          alignItems: props.centerAligned ? "center" : "stretch",
          paddingLeft: props.leading
            ? LAYOUT.titleHorizontalPadding
            : LAYOUT.titleInset + LAYOUT.titleHorizontalPadding,
          paddingRight: LAYOUT.titleHorizontalPadding,
        }}
      >
        <Text
          numberOfLines={collapsed() || (props.size ?? "small") === "small" ? 1 : undefined}
          style={[
            typeStyle(
              (collapsed() ? SIZES.small : SIZES[props.size ?? "small"]).titleFont as TypeRole,
            ),
            {
              color: role(COMMON.titleColor),
              textAlign: props.centerAligned ? "center" : undefined,
            },
          ]}
        >
          {props.title}
        </Text>
        {props.subtitle !== undefined ? (
          <Text
            numberOfLines={collapsed() || (props.size ?? "small") === "small" ? 1 : undefined}
            style={[
              typeStyle(
                (collapsed() ? SIZES.small : SIZES[props.size ?? "small"]).subtitleFont as TypeRole,
              ),
              {
                color: role(COMMON.subtitleColor),
                textAlign: props.centerAligned ? "center" : undefined,
              },
            ]}
          >
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {actionsRow}
    </View>
  );

  // The two-row phase (expanded medium/large): chrome row on top at the
  // small height (androidx row 1 = collapsedHeight with the small styles
  // — the phase flip replaces the nodes, so only the bottom row carries
  // text here), the expanded title stack bottom-arranged below with the
  // fit-clamped titleBottomPadding (JSON layout projection).
  const size = () => props.size ?? "small";
  const twoRows = (
    <View style={{ flex: 1, flexDirection: "column" }}>
      <View
        style={{
          height: LAYOUT.smallRowHeight,
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: COMMON.leadingSpace,
          paddingRight: COMMON.trailingSpace,
        }}
      >
        {renderSlot(props.leading, role(COMMON.leadingIconColor))}
        <View style={{ flex: 1 }} />
        {actionsRow}
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: props.centerAligned ? "center" : "stretch",
          paddingLeft: LAYOUT.titleHorizontalPadding,
          paddingRight: LAYOUT.titleHorizontalPadding,
          paddingBottom: titleBottomPadding(size(), props.subtitle),
        }}
      >
        <Text
          style={[
            typeStyle(SIZES[size()].titleFont as TypeRole),
            {
              color: role(COMMON.titleColor),
              textAlign: props.centerAligned ? "center" : undefined,
            },
          ]}
        >
          {props.title}
        </Text>
        {props.subtitle !== undefined ? (
          <Text
            style={[
              typeStyle(SIZES[size()].subtitleFont as TypeRole),
              {
                color: role(COMMON.subtitleColor),
                textAlign: props.centerAligned ? "center" : undefined,
              },
            ]}
          >
            {props.subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <View
      testID={props.testID}
      role="header"
      class={props.class}
      style={[
        {
          height: barHeight(),
          // Scrolled state (on-scroll rows): surface → surface-container.
          backgroundColor: scrollBg ?? role("surface"),
          ...(scrollBg
            ? {
                transitionProperty: "box-shadow",
                transitionDuration: duration("short3"),
                transitionTimingFunction: bezier("standard"),
              }
            : {}),
          boxShadow: elevated() ? SCROLLED_SHADOW : "none",
        },
        props.style,
      ]}
    >
      {(props.size ?? "small") === "small" || collapsed() ? singleRow : twoRows}
    </View>
  );
}
