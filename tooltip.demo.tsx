/**
 * Test fixture for src/md3/tooltip.test.tsx — mirrors
 * snackbar.demo.tsx (at the repo root so the bundler applies the app's
 * nsh.json theme when tests open it): a screen exercising the rebuilt
 * plain Tooltip (R11b md.comp.plain-tooltip) and RichTooltip
 * (md.comp.rich-tooltip) across their reveal paths (long press, desktop
 * hover), the transient timing (the hub/androidx 1500ms default, the
 * explicit-window rich variant, the persistent actionable matrix with
 * its action-press / Escape dismissals, and the mid-show persistence
 * flips), plus probe Texts bound to tooltipColors / richTooltipColors.
 *
 * EVIDENCE BOUNDARY (coordinator ruling; snackbar.demo.tsx precedent):
 * the headless API reads TEXT spans only — the pills are Views — so every
 * color assertion runs through resolver probes bound to tooltipColors()
 * / richTooltipColors(). Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry each resolved value as the
 * probe text's COLOR (span backgroundColor is a dead mechanism
 * headlessly). Behavior (long presses, hovers, timers, callbacks) runs on
 * the REAL components below.
 *
 * ROOT-HOSTED SURFACES (R7-h ruling; fixture.tsx fx-richtooltip
 * precedent): the tooltip wrappers mount as SIBLINGS of the Scroll,
 * directly under the app root — their pills open UPWARD from the wrapper,
 * and press-open mounts of deep-in-Scroll overlay subtrees have blown the
 * engine's JS budget before. The trigger buttons and probes live in the
 * Scroll (with the 200dp SCROLL-CLIP top spacer); the 48×48 wrapper tiles
 * live at the root.
 */

import type { JSX } from "nsh";
import { computed, mount, signal, Scroll, Text, View } from "nsh";

import { Button } from "./src/md3/button";
import { RichTooltip, richTooltipColors } from "./src/md3/rich-tooltip";
import { Tooltip, tooltipColors } from "./src/md3/tooltip";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the
 * header — span backgroundColor is a dead mechanism headlessly). */
function Probe(props: { id: string; color: string }) {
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
 * long-press + hover target — the fixture.tsx fx-richtooltip pattern). */
function Tile(props: { id: string; glyph: string; class?: string; children?: JSX.Element }) {
  return (
    <View
      testID={props.id}
      class={`h-12 w-12 items-center justify-center rounded-md-md bg-md-surface-container-high ${props.class ?? ""}`}
    >
      {props.children ?? (
        <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>{props.glyph}</Text>
      )}
    </View>
  );
}

function TooltipDemoApp() {
  // ── Rich tooltip event counters (the pills only REPORT).
  const persistentActions = signal(0);
  const dynamicActions = signal(0);
  const dynamicHasAction = signal(false);
  const dynamicAutoHide = signal<number | undefined>(undefined);

  // Resolver accessors for the probes (bodies run once — the computeds
  // keep the reads reactive for the theme-switch test).
  const pc = computed(() => tooltipColors());
  const rc = computed(() => richTooltipColors());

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
            <View style={{ flexDirection: "row", columnGap: 8, flexWrap: "wrap" }}>
              <Trigger
                id="tt-dynamic-give-action"
                label={dynamicHasAction() ? "Take action" : "Give action"}
                onPress={() => dynamicHasAction.update((v) => !v)}
              />
              <Trigger
                id="tt-dynamic-autohide"
                label="Set autoHide 600"
                onPress={() => dynamicAutoHide.set(600)}
              />
            </View>
          </View>

          {/* ── Resolver probes (evidence boundary — see the header): the
              plain container/text rows, the rich container/content rows
              and the action state-layer colors at full alpha. */}
          <View style={{ flexDirection: "column", rowGap: 4 }}>
            <Probe id="p-plain-container" color={pc().container} />
            <Probe id="p-plain-text" color={pc().text} />
            <Probe id="p-rich-container" color={rc().container} />
            <Probe id="p-rich-headline" color={rc().headline} />
            <Probe id="p-rich-body" color={rc().body} />
            <Probe id="p-rich-action" color={rc().action} />
            <Probe id="p-rich-layer" color={rc().actionLayer} />
            <Probe id="p-rich-ripple" color={rc().actionRipple} />
            <Probe id="p-rich-hover" color={rc().actionHover} />
            <Probe id="p-rich-focus" color={rc().actionFocus} />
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
            (the components.test.tsx fx-rt-dynamic contract). */}
        <RichTooltip
          text="Dynamic tooltip"
          action={
            dynamicHasAction()
              ? { label: "Redo", onPress: () => dynamicActions.update((n) => n + 1) }
              : undefined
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
    </View>
  );
}

mount(TooltipDemoApp);
