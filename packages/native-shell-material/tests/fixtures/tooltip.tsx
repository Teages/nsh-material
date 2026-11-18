/**
 * Test fixture for tests/components/tooltip/tooltip.spec.tsx — mirrors tests/fixtures/snackbar.tsx: a
 * screen exercising the rebuilt plain Tooltip (md.comp.plain-tooltip) and
 * RichTooltip (md.comp.rich-tooltip) across their reveal paths (long press,
 * desktop hover), the transient timing (the hub/androidx 1500ms default, the
 * explicit-window rich variant, the persistent actionable matrix with its
 * action-press / Escape dismissals, and the mid-show persistence flips), plus
 * probe Texts bound to the plain/rich tooltip token nodes.
 *
 * EVIDENCE BOUNDARY (same approach as tests/fixtures/snackbar.tsx): the
 * headless API reads TEXT spans only — the pills are Views — so every color
 * assertion runs through probes bound to the tooltip token nodes. Probes are
 * queried as `id:<probeID> >> text:<probeID>`
 * and carry each resolved value as the probe text's COLOR (span backgroundColor
 * is a dead mechanism headlessly). Behavior (long presses, hovers, timers,
 * callbacks) runs on the REAL components below.
 *
 * ROOT-HOSTED SURFACES (library.tsx's fx-richtooltip pattern): the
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

import type { JSX, TextStyle } from 'nsh'
import type { RichTooltipTokenContract, TooltipCaretPlacement, TooltipTokenContract } from '../../src/index'

import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { Button, darkSys, defineMaterialTheme, lightSys, materialRef, RICH_TOOLTIP_TOKENS, RichTooltip, Tooltip, TOOLTIP_TOKENS, useCompTokens, useMaterialTheme } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * The hub's `*.type` TYPOGRAPHY row as one caption: the fields spanStyle does
 * NOT report (line height, tracking) plus the two it does — so the aggregate a
 * component's Text consumes is readable without a renderer (the
 * token-columns fixture's helper).
 */
function typeCaption(style: Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing'>): string {
  return `${style.fontSize}/${style.lineHeight}/${style.fontWeight}/${style.letterSpacing}`
}

/**
 * The caption style of every `c-*` text (tiny, fixed, off the tokens under
 * test).
 */
const CAPTION: TextStyle = { fontSize: 9, lineHeight: 12, color: '#000000' }

/**
 * The two tooltip families' token namespaces registered on a fixture theme, so
 * the typography COLUMN overrides below are typed and reachable
 * (`overrides.comp.plainTooltip.…` / `overrides.comp.richTooltip.…`).
 * Registration only adds the typed override surface: the components render with
 * their own defaults everywhere else.
 */
const app = defineMaterialTheme<{
  plainTooltip: TooltipTokenContract
  richTooltip: RichTooltipTokenContract
}>({
  comp: { plainTooltip: TOOLTIP_TOKENS, richTooltip: RICH_TOOLTIP_TOKENS },
})

/** A labelled trigger button (its own testID + a stable label). */
function Trigger(props: { id: string, label: string, onPress: () => void }) {
  return (
    <Button variant="outlined" size="sm" label={props.label} testID={props.id} onPress={props.onPress} />
  )
}

/**
 * A 48×48 wrapper tile the tooltips anchor to (sizable, scroll-free
 * long-press + hover target — the library.tsx fx-richtooltip pattern).
 */
function Tile(props: { id: string, glyph: string, class?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View
      testID={props.id}
      class={`h-12 w-12 items-center justify-center ${props.class ?? ''}`}
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        backgroundColor: md.sys.color.surfaceContainerHigh(),
      }}
    >
      {props.children ?? (
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.glyph}</Text>
      )}
    </View>
  )
}

/**
 * The caret-follows probe (icon-button's DynamicGeometryProbe pattern):
 * ONE rich tooltip whose tile width flips after mount and whose caret
 * placement cycles; the caret's REAL laid-out frame rides `caretOnLayout`
 * into a self-labelled caption — the headless API has no view-frame read,
 * so this text is the observable that fails if the caret ever captures
 * its geometry once at mount (the anchor mid arrives from the async
 * wrapper onLayout, so a capture regression freezes the caret at the
 * pill-midpoint fallback).
 */
function RichCaretProbe() {
  const md = useMaterialTheme()
  const wide = signal(false)
  const placements: TooltipCaretPlacement[] = ['above', 'below', 'start', 'end']
  const placement = signal<TooltipCaretPlacement>('above')
  const frame = signal('')
  return (
    <View style={{ flexDirection: 'column', alignItems: 'flex-start', rowGap: 4 }}>
      {/* The pill opens ABOVE the tile: the triggers sit BELOW it so the
          tooltip never covers an actionable element (accessibility.md:
          "Tooltip containers should not block important information or
          prevent a person from completing an action") — a control under the
          pill would be a covered press, not a tooltip contract. */}
      <RichTooltip
        caret={placement()}
        text="Rich caret probe"
        testID="rt-probe"
        caretOnLayout={({ bounds: b }) =>
          frame.set(`c-rt-caret:${Math.round(b.origin.x)},${Math.round(b.origin.y)}`)}
      >
        <View
          testID="rt-probe-tile"
          class={`h-12 items-center justify-center ${wide()
            ? 'w-24'
            : 'w-12'}`}
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            backgroundColor: md.sys.color.surfaceContainerHigh(),
          }}
        />
      </RichTooltip>
      <Text testID="c-rt-caret-frame">{frame()}</Text>
      <View style={{ flexDirection: 'row', columnGap: 8 }}>
        <Trigger id="rt-probe-wide" label="Toggle width" onPress={() => wide.update(v => !v)} />
        <Trigger
          id="rt-probe-place"
          label="Cycle placement"
          onPress={() =>
            placement.update(p => placements[(placements.indexOf(p) + 1) % placements.length])}
        />
      </View>
    </View>
  )
}

/**
 * The plain caret-cycle probe: ONE Tooltip switching caret placement
 * above → below → start → end after mount (fixed 24dp pill height, so
 * the caret's y flips are exact: 18 / −6 / 12) — the caret must follow
 * every switch (the caret's laid-out frame → caption, see
 * RichCaretProbe).
 */
function PlainCaretCycleProbe() {
  const placements: TooltipCaretPlacement[] = ['above', 'below', 'start', 'end']
  const placement = signal<TooltipCaretPlacement>('above')
  const frame = signal('')
  return (
    <View style={{ flexDirection: 'column', alignItems: 'flex-start', rowGap: 4 }}>
      <Trigger
        id="tt-caret-cycle"
        label="Cycle caret"
        onPress={() =>
          placement.update(p => placements[(placements.indexOf(p) + 1) % placements.length])}
      />
      <Tooltip
        label="Caret cycle"
        caret={placement()}
        testID="tt-caret-cycle-tip"
        caretOnLayout={({ bounds: b }) =>
          frame.set(`c-plain-caret:${Math.round(b.origin.x)},${Math.round(b.origin.y)}`)}
      >
        <Tile id="tt-caret-cycle-tile" glyph="S" />
      </Tooltip>
      <Text testID="c-plain-caret-frame">{frame()}</Text>
    </View>
  )
}

function TooltipDemoApp() {
  // ── Rich tooltip event counters (the pills only REPORT).
  const persistentActions = signal(0)
  const dynamicActions = signal(0)
  const dynamicHasAction = signal(false)
  const dynamicAutoHide = signal<number | undefined>(undefined)
  // The controlled PLAIN tooltip's caller-owned visibility.
  const manualOpen = signal(false)
  // The neutral wrapper's anchor is a real Button: its presses are counted so
  // a test can prove the wrapper never took them.
  const neutralPresses = signal(0)
  // The controlled RICH tooltip's caller-owned visibility + its reports
  // (the action fires while shown; onDismiss is the hide REQUEST — the
  // caller closes here, the canonical controlled wiring).
  const richManualOpen = signal(false)
  const richManualActions = signal(0)
  const richManualDismissals = signal(0)

  // The components' token trees, bound once in this body (the components
  // bind their own; the probes read the same paths) — and the resolver
  // accessors for the probes (bodies run once — the computeds keep the
  // reads reactive for the theme-switch test).
  const plainTokens = useCompTokens<TooltipTokenContract>('plainTooltip', TOOLTIP_TOKENS)
  const richTokens = useCompTokens<RichTooltipTokenContract>('richTooltip', RICH_TOOLTIP_TOKENS)
  // The per-state action rows are separate leaves now — the probes carry each
  // one so a per-state color/opacity override is observable (see the README).

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 20, padding: 16 }}>
          {/* Headless clip clearance (SCROLL-CLIP ruling; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* ── Behavior captions ── */}
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <Text testID="tt-caption" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`persistent actions:${persistentActions()} dynamic actions:${dynamicActions()}`}
            </Text>
            <Text testID="rt-manual-caption" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`rich manual actions:${richManualActions()} dismissals:${richManualDismissals()}`}
            </Text>
          </View>

          {/* ── Resolver probes (evidence boundary — see the header): the
              plain container/supporting-text rows, the rich container/content
              rows, and the action's per-state label + state-layer rows at full
              alpha (every published color leaf has its probe). */}
          <View style={{ flexDirection: 'column', rowGap: 4 }}>
            {/* The composites: the pressed ink alpha and the hover/focus
                layers blended from each state's OWN color + opacity rows. */}
          </View>

          {/* ── The typography aggregate rows (hub `*.type` = its five
              columns): the resolved aggregate as a caption, so line height /
              tracking (which spanStyle cannot report) are observable in the
              baseline scope. */}
          <View style={{ flexDirection: 'column', rowGap: 4 }}>
            <Text testID="c-type-plain-base" style={CAPTION}>
              {`plain ${typeCaption(plainTokens.supportingText.type())}`}
            </Text>
            <Text testID="c-type-rich-subhead-base" style={CAPTION}>
              {`subhead ${typeCaption(richTokens.subhead.type())}`}
            </Text>
            <Text testID="c-type-rich-body-base" style={CAPTION}>
              {`body ${typeCaption(richTokens.supportingText.type())}`}
            </Text>
            <Text testID="c-type-rich-action-base" style={CAPTION}>
              {`action ${typeCaption(richTokens.action.labelText.type())}`}
            </Text>
          </View>

          {/* ── The hover-away landing pad (root level, see below). ── */}
          <View style={{ height: 40 }} />
        </View>
      </Scroll>

      {/* ── The behavior triggers, ROOT-hosted with the overlays they drive.
          While these lived inside the Scroll they slid under this file's own
          root rows as the caret/override tiles grew: the harness refused the
          press ("id:tt-manual-toggle is covered: a press there reaches
          id:tt-hover-away") — a fixture layout fact, not a component one. ── */}
      <View
        style={{
          flexDirection: 'row',
          columnGap: 8,
          rowGap: 8,
          flexWrap: 'wrap',
          paddingHorizontal: 16,
          paddingTop: 8,
        }}
      >
        <Trigger
          id="tt-dynamic-give-action"
          label={dynamicHasAction()
            ? 'Take action'
            : 'Give action'}
          onPress={() => dynamicHasAction.update(v => !v)}
        />
        <Trigger
          id="tt-dynamic-autohide"
          label="Set autoHide 600"
          onPress={() => dynamicAutoHide.set(600)}
        />
        {/* The controlled plain tooltip's toggle (the rich manual
            invocation's mirror): no gestures, no timer — the caller's
            `open` is the only visibility channel. */}
        <Trigger
          id="tt-manual-toggle"
          label={manualOpen()
            ? 'Hide plain tooltip'
            : 'Show plain tooltip'}
          onPress={() => manualOpen.update(v => !v)}
        />
        {/* The controlled RICH tooltip's toggle: no gestures, no timer —
            `open` is the only visibility channel and every hide REQUEST
            (Escape, the action) reports onDismiss. */}
        <Trigger
          id="rt-manual-toggle"
          label={richManualOpen()
            ? 'Hide rich tooltip'
            : 'Show rich tooltip'}
          onPress={() => richManualOpen.update(v => !v)}
        />
      </View>

      {/* ── The tooltip wrappers, root-hosted (header note): the pills
          open upward from these tiles, against the app root. The row
          WRAPS — five 48dp tiles + gaps + the away pad exceed the 390pt
          headless viewport, and the hover-away pad must stay on screen. ── */}
      <View
        style={{
          flexDirection: 'row',
          columnGap: 16,
          rowGap: 12,
          flexWrap: 'wrap',
          padding: 16,
          // The rich default now opens BELOW its tile: lift this row above
          // the later root-hosted row so its pill's actions stay
          // pointer-reachable (sibling paint order).
          position: 'relative',
          zIndex: 50,
          alignItems: 'flex-end',
        }}
      >
        {/* The plain tooltip: long-press (or desktop hover) reveals
            "Copy settings"; the transient timer (or a wrapper press)
            hides it. */}
        <Tooltip label="Copy settings" testID="tt-plain">
          <Tile id="tt-plain-tile" glyph="P" />
        </Tooltip>

        {/* The NEUTRAL wrapper (`wrapper="neutral"`): a control of its own
            inside. The wrapper keeps the pointer/touch reveals but stays out
            of the tree and the Tab order, so the Button remains one element
            with its own label, and the Button's presses are its own. */}
        <Tooltip label="Neutral tip" wrapper="neutral" testID="tt-neutral">
          <Button
            variant="outlined"
            size="sm"
            label="Neutral anchor"
            testID="tt-neutral-button"
            onPress={() => neutralPresses.update(n => n + 1)}
          />
        </Tooltip>
        <Text testID="tt-neutral-caption" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {`neutral presses:${neutralPresses()}`}
        </Text>

        {/* The persistent actionable rich tooltip (action + no
            autoHideMs): no timer runs — the dismissal paths are the Undo
            action and Escape. A wrapper tap REVEALS it while hidden (the
            hub's "appear when clicked or tapped") but never dismisses an
            up one, and hovering does neither (hub ruling). */}
        <RichTooltip
          headline="Photo archived"
          text="Moved to your archive. Changed your mind?"
          action={{
            label: 'Undo',
            onPress: () => persistentActions.update(n => n + 1),
          }}
          anchorLabel="Archive status"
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
            (the tests/library-tooltip.spec.tsx fx-rt-dynamic contract). */}
        <RichTooltip
          text="Dynamic tooltip"
          action={
            dynamicHasAction()
              ? {
                  label: 'Redo',
                  onPress: () => dynamicActions.update(n => n + 1),
                }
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
          <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>away</Text>
        </View>

        {/* The typography COLUMN / AGGREGATE override tiles (see
            ColumnOverrideTiles): their pills' label spans are the
            consumers the column-override tests read. */}
        <ColumnOverrideTiles />
        <AggregateOverrideTile />
      </View>

      {/* ── Caret + controlled rows (additive; the same root-hosting
          ruling): the controlled plain tooltip takes its visibility from
          the toggle above; the caret tiles reveal the 16×8 pointer on
          the anchor-facing edge per placement. ── */}
      <View
        style={{
          flexDirection: 'row',
          columnGap: 16,
          rowGap: 12,
          flexWrap: 'wrap',
          padding: 16,
          // The caret-below pill opens DOWNWARD from this row (the app's
          // last content): the bottom padding keeps it inside the
          // viewport the way the Scroll's 200dp top spacer clears the
          // upward pills.
          paddingBottom: 140,
          alignItems: 'flex-end',
        }}
      >
        <Tooltip
          label="Manual tooltip"
          trigger="controlled"
          open={manualOpen()}
          onDismiss={() => manualOpen.set(false)}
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
            label: 'Apply',
            onPress: () => richManualActions.update(n => n + 1),
          }}
          onDismiss={() => {
            richManualDismissals.update(n => n + 1)
            richManualOpen.set(false)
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
  )
}

/**
 * The typography COLUMN evidence (the token-columns fixture's pattern, kept
 * inside this family's own fixture so that shared fixture stays untouched):
 *
 * - the "ov" tiles render one plain and one rich tooltip under a provider that
 *   overrides the five COLUMN leaves of every type row, so the pill's own label
 *   span has to move (spanStyle fontSize/weight) — which only holds when
 *   `*.type` is DERIVED from the columns rather than a second, independent
 *   value;
 * - the "agg" tile overrides the AGGREGATE `supportingText.type` directly: an
 *   explicit assignment replaces the derived leaf, so it wins over the columns.
 *
 * The tiles live in the first root row (a 48dp tile each, no extra row — the
 * Scroll above needs its height for the trigger buttons).
 */
function ColumnOverrideTiles() {
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        plainTooltip: {
          supportingText: {
            size: 20,
            lineHeight: 28,
            weight: 700,
            tracking: 2,
          },
        },
        richTooltip: {
          subhead: {
            size: 22,
            lineHeight: 30,
            weight: 600,
            tracking: 1,
          },
          supportingText: {
            size: 18,
            lineHeight: 26,
            weight: 700,
            tracking: 0.5,
          },
          action: {
            // The type COLUMNS…
            labelText: {
              size: 17,
              lineHeight: 24,
              weight: 700,
              tracking: 1.5,
            },
            // …and the per-STATE label rows: each state paints a distinct
            // color here, so the test sees WHICH row the pointer state
            // reached (at rest the label stays on the enabled primary row).
            hover: {
              labelText: { color: '#ff0000' },
            },
            focus: {
              labelText: { color: '#00ff00' },
            },
            pressed: {
              labelText: { color: '#0000ff' },
            },
          },
        },
      }}
    >
      <Tooltip label="Columns plain" testID="tt-cols">
        <Tile id="tt-cols-tile" glyph="C" />
      </Tooltip>
      <RichTooltip
        headline="Columns rich"
        text="Column body"
        action={{
          label: 'Cols',
          onPress: () => undefined,
        }}
        testID="rt-cols"
      >
        <Tile id="rt-cols-tile" glyph="C" />
      </RichTooltip>
    </app.Provider>
  )
}

function AggregateOverrideTile() {
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        plainTooltip: {
          supportingText: {
            type: {
              fontSize: 13,
              lineHeight: 14,
              fontWeight: 300,
              letterSpacing: 0,
            },
          },
        },
      }}
    >
      <Tooltip label="Aggregate plain" testID="tt-agg">
        <Tile id="tt-agg-tile" glyph="A" />
      </Tooltip>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <TooltipDemoApp />
  </BaselineTheme>
))
