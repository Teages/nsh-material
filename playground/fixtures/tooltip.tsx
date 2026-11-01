/**
 * Test fixture for tests/components/tooltip/tooltip.test.tsx — mirrors playground/snackbar.tsx: a
 * screen exercising the rebuilt plain Tooltip (R11b md.comp.plain-tooltip) and
 * RichTooltip (md.comp.rich-tooltip) across their reveal paths (long press,
 * desktop hover), the transient timing (the hub/androidx 1500ms default, the
 * explicit-window rich variant, the persistent actionable matrix with its
 * action-press / Escape dismissals, and the mid-show persistence flips), plus
 * probe Texts bound to the plain/rich tooltip token nodes.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; playground/snackbar.tsx precedent): the
 * headless API reads TEXT spans only — the pills are Views — so every color
 * assertion runs through probes bound to the tooltip token nodes. Probes are
 * queried as `id:<probeID> >> text:<probeID>`
 * and carry each resolved value as the probe text's COLOR (span backgroundColor
 * is a dead mechanism headlessly). Behavior (long presses, hovers, timers,
 * callbacks) runs on the REAL components below.
 *
 * ROOT-HOSTED SURFACES (R7-h ruling; library.tsx fx-richtooltip precedent): the
 * tooltip wrappers mount as SIBLINGS of the Scroll, directly under the app root
 * — their pills open UPWARD from the wrapper, and press-open mounts of
 * deep-in-Scroll overlay subtrees have blown the engine's JS budget before. The
 * trigger buttons and probes live in the Scroll (with the 200dp SCROLL-CLIP top
 * spacer); the 48×48 wrapper tiles live at the root. A second root row
 * (additive) hosts the CONTROLLED plain tooltip (caller `open` toggle) and the
 * caret tiles — one per placement, plus the rich caret (16×8 pointer on the
 * anchor-facing edge; src/components/tooltip/index.tsx §CARET), with 140dp bottom clearance for
 * the downward-opening placement.
 */

import type { JSX, TextStyle } from "nsh";
import { computed, mount, signal, Scroll, Text, View } from "nsh";

import {
  Button,
  useCompTokens,
  STATE_LAYER_OPACITY,
  stateLayerBackground,
  withAlpha,
  RICH_TOOLTIP_TOKENS,
  RichTooltip,
  Tooltip,
  type TooltipCaretPlacement,
  TOOLTIP_TOKENS,
  useMaterialTheme,
} from "../../src";
import type { TooltipTokenContract, RichTooltipTokenContract } from "../../src";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). Typed as the
 * consuming `TextStyle["color"]` — the resolvers may hand through an
 * `AnimatedNode` theme override. */
function Probe(props: { id: string; color: TextStyle["color"] }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  );
}

/** A labelled trigger button (its own testID + a stable label). */
function Trigger(props: { id: string; label: string; onPress: () => void }) {
  return (
    <Button variant="outlined" size="sm" label={props.label} testID={props.id} onPress={props.onPress} />
  );
}

/** A 48×48 wrapper tile the tooltips anchor to (sizable, scroll-free
 * long-press + hover target — the library.tsx fx-richtooltip pattern). */
function Tile(props: { id: string; glyph: string; class?: string; children?: JSX.Element }) {
  const md = useMaterialTheme();
  return (
    <View
      testID={props.id}
      class={`h-12 w-12 items-center justify-center ${props.class ?? ""}`}
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        backgroundColor: md.sys.color.surfaceContainerHigh(),
      }}
    >
      {props.children ?? (
        <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>{props.glyph}</Text>
      )}
    </View>
  );
}

/** The caret-follows probe (icon-button's DynamicGeometryProbe pattern):
 * ONE rich tooltip whose tile width flips after mount and whose caret
 * placement cycles; the caret's REAL laid-out frame rides `caretOnLayout`
 * into a self-labelled caption — the headless API has no view-frame read,
 * so this text is the observable that fails if the caret ever captures
 * its geometry once at mount (the anchor mid arrives from the async
 * wrapper onLayout, so a capture regression freezes the caret at the
 * pill-midpoint fallback). */
function RichCaretProbe() {
  const md = useMaterialTheme();
  const wide = signal(false);
  const placements: TooltipCaretPlacement[] = ["above", "below", "start", "end"];
  const placement = signal<TooltipCaretPlacement>("above");
  const frame = signal("");
  return (
    <View style={{ flexDirection: "column", alignItems: "flex-start", rowGap: 4 }}>
      <View style={{ flexDirection: "row", columnGap: 8 }}>
        <Trigger id="rt-probe-wide" label="Toggle width" onPress={() => wide.update((v) => !v)} />
        <Trigger
          id="rt-probe-place"
          label="Cycle placement"
          onPress={() =>
            placement.update((p) => placements[(placements.indexOf(p) + 1) % placements.length])
          }
        />
      </View>
      <RichTooltip
        caret={placement()}
        text="Rich caret probe"
        testID="rt-probe"
        caretOnLayout={(b) =>
          frame.set(`c-rt-caret:${Math.round(b.origin.x)},${Math.round(b.origin.y)}`)
        }
      >
        <View
          testID="rt-probe-tile"
          class={`h-12 items-center justify-center ${wide() ? "w-24" : "w-12"}`}
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            backgroundColor: md.sys.color.surfaceContainerHigh(),
          }}
        />
      </RichTooltip>
      <Text testID="c-rt-caret-frame">{frame()}</Text>
    </View>
  );
}

/** The plain caret-cycle probe: ONE Tooltip switching caret placement
 * above → below → start → end after mount (fixed 24dp pill height, so
 * the caret's y flips are exact: 18 / −6 / 12) — the caret must follow
 * every switch (the caret's laid-out frame → caption, see
 * RichCaretProbe). */
function PlainCaretCycleProbe() {
  const placements: TooltipCaretPlacement[] = ["above", "below", "start", "end"];
  const placement = signal<TooltipCaretPlacement>("above");
  const frame = signal("");
  return (
    <View style={{ flexDirection: "column", alignItems: "flex-start", rowGap: 4 }}>
      <Trigger
        id="tt-caret-cycle"
        label="Cycle caret"
        onPress={() =>
          placement.update((p) => placements[(placements.indexOf(p) + 1) % placements.length])
        }
      />
      <Tooltip
        label="Caret cycle"
        caret={placement()}
        testID="tt-caret-cycle-tip"
        caretOnLayout={(b) =>
          frame.set(`c-plain-caret:${Math.round(b.origin.x)},${Math.round(b.origin.y)}`)
        }
      >
        <Tile id="tt-caret-cycle-tile" glyph="S" />
      </Tooltip>
      <Text testID="c-plain-caret-frame">{frame()}</Text>
    </View>
  );
}

function TooltipDemoApp() {
  // ── Rich tooltip event counters (the pills only REPORT).
  const persistentActions = signal(0);
  const dynamicActions = signal(0);
  const dynamicHasAction = signal(false);
  const dynamicAutoHide = signal<number | undefined>(undefined);
  // The controlled PLAIN tooltip's caller-owned visibility.
  const manualOpen = signal(false);
  // The controlled RICH tooltip's caller-owned visibility + its reports
  // (the action fires while shown; onDismiss is the hide REQUEST — the
  // caller closes here, the canonical controlled wiring).
  const richManualOpen = signal(false);
  const richManualActions = signal(0);
  const richManualDismissals = signal(0);

  // The components' token trees, bound once in this body (the components
  // bind their own; the probes read the same paths) — and the resolver
  // accessors for the probes (bodies run once — the computeds keep the
  // reads reactive for the theme-switch test).
  const plainTokens = useCompTokens<TooltipTokenContract>("tooltip", TOOLTIP_TOKENS);
  const richTokens = useCompTokens<RichTooltipTokenContract>("rich-tooltip", RICH_TOOLTIP_TOKENS);
  const richLayer = () => richTokens.action.stateLayer();

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: "column", rowGap: 20, padding: 16 }}>
          {/* Headless clip clearance (SCROLL-CLIP ruling; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* ── Behavior captions ── */}
          <View style={{ flexDirection: "column", rowGap: 8 }}>
            <Text testID="tt-caption" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {`persistent actions:${persistentActions()} dynamic actions:${dynamicActions()}`}
            </Text>
            <Text testID="rt-manual-caption" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {`rich manual actions:${richManualActions()} dismissals:${richManualDismissals()}`}
            </Text>
            <View style={{ flexDirection: "row", columnGap: 8, flexWrap: "wrap" }}>
              <Trigger
                id="tt-dynamic-give-action"
                label={dynamicHasAction() ? "Take action": "Give action"}
                onPress={() => dynamicHasAction.update((v) => !v)}
              />
              <Trigger
                id="tt-dynamic-autohide"
                label="Set autoHide 600"
                onPress={() => dynamicAutoHide.set(600)}
              />
              {/* The controlled plain tooltip's toggle (the rich manual
                  invocation's mirror): no gestures, no timer — the
                  caller's `open` is the only visibility channel. */}
              <Trigger
                id="tt-manual-toggle"
                label={manualOpen() ? "Hide plain tooltip" : "Show plain tooltip"}
                onPress={() => manualOpen.update((v) => !v)}
              />
              {/* The controlled RICH tooltip's toggle: no gestures, no
                  timer — `open` is the only visibility channel and every
                  hide REQUEST (Escape, the action) reports onDismiss. */}
              <Trigger
                id="rt-manual-toggle"
                label={richManualOpen() ? "Hide rich tooltip" : "Show rich tooltip"}
                onPress={() => richManualOpen.update((v) => !v)}
              />
            </View>
          </View>

          {/* ── Resolver probes (evidence boundary — see the header): the
              plain container/text rows, the rich container/content rows
              and the action state-layer colors at full alpha. */}
          <View style={{ flexDirection: "column", rowGap: 4 }}>
            <Probe id="p-plain-container" color={plainTokens.container()} />
            <Probe id="p-plain-text" color={plainTokens.supportingText()} />
            <Probe id="p-rich-container" color={richTokens.container()} />
            <Probe id="p-rich-headline" color={richTokens.subhead()} />
            <Probe id="p-rich-body" color={richTokens.supportingText()} />
            <Probe id="p-rich-action" color={richTokens.action.labelText()} />
            <Probe id="p-rich-layer" color={richTokens.action.stateLayer()} />
            <Probe id="p-rich-ripple" color={withAlpha(richLayer(), STATE_LAYER_OPACITY.pressed)} />
            <Probe id="p-rich-hover" color={stateLayerBackground(richTokens.container(), richLayer(), STATE_LAYER_OPACITY.hover)} />
            <Probe id="p-rich-focus" color={stateLayerBackground(richTokens.container(), richLayer(), STATE_LAYER_OPACITY.focus)} />
          </View>

          {/* ── The hover-away landing pad (root level, see below). ── */}
          <View style={{ height: 40 }} />
        </View>
      </Scroll>

      {/* ── The tooltip wrappers, root-hosted (header note): the pills
          open upward from these tiles, against the app root. The row
          WRAPS — five 48dp tiles + gaps + the away pad exceed the 390pt
          headless viewport, and the hover-away pad must stay on screen. ── */}
      <View
        style={{
          flexDirection: "row",
          columnGap: 16,
          rowGap: 12,
          flexWrap: "wrap",
          padding: 16,
          alignItems: "flex-end",
        }}
      >
        {/* The plain tooltip: long-press (or desktop hover) reveals
            "Copy settings"; the transient timer (or a wrapper press)
            hides it. */}
        <Tooltip label="Copy settings" testID="tt-plain">
          <Tile id="tt-plain-tile" glyph="P" />
        </Tooltip>

        {/* The persistent actionable rich tooltip (action + no
            autoHideMs): no timer runs — the dismissal paths are the Undo
            action and Escape; a wrapper tap deliberately does NOT hide
            it, and neither does hovering. */}
        <RichTooltip
          headline="Photo archived"
          text="Moved to your archive. Changed your mind?"
          action={{ label: "Undo", onPress: () => persistentActions.update((n) => n + 1) }}
          testID="rt-persistent"
        >
          <Tile id="rt-persistent-tile" glyph="A" />
        </RichTooltip>

        {/* The default transient rich tooltip (no action, no autoHideMs):
            the 1500ms hub/androidx duration, and the hover-reveal/linger
            surface (a TRANSIENT tooltip — hover reveals it). */}
        <RichTooltip text="Transient tooltip" testID="rt-transient">
          <Tile id="rt-transient-tile" glyph="R" />
        </RichTooltip>

        {/* The explicitly timed rich tooltip (no action, 600ms): the
            timer machinery of long-press mode, plus the wrapper-tap
            convenience. */}
        <RichTooltip text="Timed tooltip" autoHideMs={600} testID="rt-timed">
          <Tile id="rt-timed-tile" glyph="T" />
        </RichTooltip>

        {/* The dynamic rich tooltip: BOTH `action` and `autoHideMs` read
            fixture signals, so the persistence policy flips mid-show
            (the library.test.tsx fx-rt-dynamic contract). */}
        <RichTooltip
          text="Dynamic tooltip"
          action={
            dynamicHasAction()
              ? { label: "Redo", onPress: () => dynamicActions.update((n) => n + 1) }: undefined
          }
          autoHideMs={dynamicAutoHide()}
          testID="rt-dynamic"
        >
          <Tile id="rt-dynamic-tile" glyph="D" />
        </RichTooltip>

        {/* The hover-out landing pad: hovering it ENDS the wrapper hover
            and starts the linger timer. */}
        <View testID="tt-hover-away" class="h-12 w-24 items-center justify-center">
          <Text style={{ fontSize: 12, lineHeight: 16, color: "#000000" }}>away</Text>
        </View>
      </View>

      {/* ── Caret + controlled rows (additive; the same root-hosting
          ruling): the controlled plain tooltip takes its visibility from
          the toggle above; the caret tiles reveal the 16×8 pointer on
          the anchor-facing edge per placement. ── */}
      <View
        style={{
          flexDirection: "row",
          columnGap: 16,
          rowGap: 12,
          flexWrap: "wrap",
          padding: 16,
          // The caret-below pill opens DOWNWARD from this row (the app's
          // last content): the bottom padding keeps it inside the
          // viewport the way the Scroll's 200dp top spacer clears the
          // upward pills.
          paddingBottom: 140,
          alignItems: "flex-end",
        }}
      >
        <Tooltip
          label="Manual tooltip"
          trigger="controlled"
          open={manualOpen()}
          testID="tt-manual"
        >
          <Tile id="tt-manual-tile" glyph="M" />
        </Tooltip>

        <RichTooltip
          trigger="controlled"
          open={richManualOpen()}
          headline="Controlled rich"
          text="The caller owns this visibility"
          action={{
            label: "Apply",
            onPress: () => richManualActions.update((n) => n + 1),
          }}
          onDismiss={() => {
            richManualDismissals.update((n) => n + 1);
            richManualOpen.set(false);
          }}
          testID="rt-manual"
        >
          <Tile id="rt-manual-tile" glyph="R" />
        </RichTooltip>

        <Tooltip label="Caret above" caret="above" testID="tt-caret-above">
          <Tile id="tt-caret-above-tile" glyph="↑" />
        </Tooltip>
        <Tooltip label="Caret below" caret="below" testID="tt-caret-below">
          <Tile id="tt-caret-below-tile" glyph="↓" />
        </Tooltip>
        <Tooltip label="Caret start" caret="start" testID="tt-caret-start">
          <Tile id="tt-caret-start-tile" glyph="←" />
        </Tooltip>
        <Tooltip label="Caret end" caret="end" testID="tt-caret-end">
          <Tile id="tt-caret-end-tile" glyph="→" />
        </Tooltip>

        <RichTooltip caret="above" text="Rich caret tooltip" testID="rt-caret">
          <Tile id="rt-caret-tile" glyph="C" />
        </RichTooltip>

        {/* The dynamic caret-follows probes (the caption texts are the
            observables — see the components' docs). */}
        <PlainCaretCycleProbe />
        <RichCaretProbe />
      </View>
    </View>
  );
}

mount(TooltipDemoApp);
