/**
 * Test fixture for tests/components/chip/chip.test.tsx — mirrors playground/fixtures/checkbox.tsx: the
 * four chip token sets (assist / filter / input / suggestion) across selection,
 * elevation, disabled and delete states, plus the badge rows (dot / pill / cap /
 * visibility).
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/checkbox.tsx): the
 * headless API reads TEXT spans only and does not surface container colors —
 * chip CONTAINERS, state layers and the Canvas icons are View/Canvas-drawn.
 * Color assertions therefore run through fixture probes bound to the component's
 * own `chipColors` state resolver and the badge token nodes (chip LABELS are
 * real spans and
 * assert on the components themselves). That verifies the resolvers' values and
 * reactivity, NOT that the real nodes visually render those colors. Probes are queried
 * as `id:<probeID> >> text:<probeID>` (a bare top-level Text testID registers no
 * span range — only nested texts do) and carry every resolved value as the probe
 * text's COLOR. Behavior (press cycles, delete routing, gating, visibility) runs
 * on the REAL components below.
 */

import type { AssistChipTokenContract, BadgeTokenContract, ChipTokenTrees, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from '@teages/native-shell-material'
import type { TextStyle } from 'nsh'

import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,

  Badge,
  BADGE_TOKENS,

  blend,
  Chip,
  CHIP_SHAPES,
  chipColors,
  chipContainer,
  chipIconSize,
  chipShape,

  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,

  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,

  STATE_LAYER_OPACITY,
  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,

  useCompTokens,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). Typed as the
 * consuming `TextStyle["color"]` — the resolvers may hand through an
 * `AnimatedNode` theme override.
 */
function Probe(props: { id: string, color: TextStyle['color'] }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

/** A caption prefixed with its row id so assertions cannot cross rows. */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {`${props.id}: ${props.text}`}
    </Text>
  )
}

function ChipDemoApp() {
  // The probes read the same FOUR component-token trees the component does
  // (one registration namespace per hub set; defaults live in the definitions).
  const trees: ChipTokenTrees = {
    assist: useCompTokens<AssistChipTokenContract>(ASSIST_CHIP_TOKEN_NAME, ASSIST_CHIP_TOKENS),
    filter: useCompTokens<FilterChipTokenContract>(FILTER_CHIP_TOKEN_NAME, FILTER_CHIP_TOKENS),
    input: useCompTokens<InputChipTokenContract>(INPUT_CHIP_TOKEN_NAME, INPUT_CHIP_TOKENS),
    suggestion: useCompTokens<SuggestionChipTokenContract>(
      SUGGESTION_CHIP_TOKEN_NAME,
      SUGGESTION_CHIP_TOKENS,
    ),
  }
  const badgeTokens = useCompTokens<BadgeTokenContract>('badge', BADGE_TOKENS)
  // The reading scope the shape ladder resolves its corner tokens in.
  const md = useMaterialTheme()
  const c = (state: Parameters<typeof chipColors>[0]) => chipColors(state, trees)
  const filterContainer = chipContainer(trees, 'filter')
  const inputContainer = chipContainer(trees, 'input')
  // The 18dp icon rows the captions/geometry read (assist + input families).
  const assistIcon = chipIconSize(trees, 'assist')
  const inputIcon = chipIconSize(trees, 'input')
  // Behavior signals (REAL components drive these).
  const assistTaps = signal(0)
  const suggestionTaps = signal(0)
  const filterSel = signal(false)
  const filterIconSel = signal(false)
  const morphFilterSel = signal(false)
  const morphInputSel = signal(false)
  const inputTaps = signal(0)
  const removed = signal(0)
  const elementTaps = signal(0)
  // Badge visibility demo: the anchor press clears/restores the count.
  const bellCount = signal(3)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{
        flexDirection: 'column',
        rowGap: 12,
        padding: 16,
        alignItems: 'flex-start',
      }}
      >
        {/* ── Behavior on REAL components (captions track state) ─────── */}
        <Chip
          variant="assist"
          label="Assist"
          testID="chip-assist"
          onPress={() => assistTaps.update(n => n + 1)}
        />
        <Caption id="assist" text={`taps ${assistTaps()}`} />

        <Chip
          variant="suggestion"
          label="Suggestion"
          testID="chip-suggestion"
          onPress={() => suggestionTaps.update(n => n + 1)}
        />
        <Caption id="suggestion" text={`taps ${suggestionTaps()}`} />

        <Chip
          variant="filter"
          label="Filter"
          selected={filterSel()}
          testID="chip-filter"
          onPress={() => filterSel.set(!filterSel())}
        />
        <Caption id="filter" text={`selected ${filterSel()}`} />

        {/* Name-icon filter: the leading slot swaps to the check when selected. */}
        <Chip
          variant="filter"
          label="Wifi"
          icon="settings"
          selected={filterIconSel()}
          testID="chip-filter-icon"
          onPress={() => filterIconSel.set(!filterIconSel())}
        />
        <Caption id="filter-icon" text={`selected ${filterIconSel()}`} />

        {/* Opt-in corner morphing (androidx ChipShapes): filter + input
            apply the 12dp/16dp/8dp ladder; the caption prints the target. */}
        <Chip
          variant="filter"
          label="Morph filter"
          selected={morphFilterSel()}
          shapes={CHIP_SHAPES}
          testID="chip-morph-filter"
          onPress={() => morphFilterSel.set(!morphFilterSel())}
        />
        <Caption
          id="morph-filter"
          text={`${morphFilterSel()
            ? 'selected'
            : 'unselected'} radius ${chipShape(md, {
            variant: 'filter',
            selected: morphFilterSel(),
            shapes: CHIP_SHAPES,
          }, filterContainer).radius}`}
        />
        <Chip
          variant="input"
          label="Morph input"
          selected={morphInputSel()}
          shapes={CHIP_SHAPES}
          testID="chip-morph-input"
          onPress={() => morphInputSel.set(!morphInputSel())}
        />
        <Caption
          id="morph-input"
          text={`${morphInputSel()
            ? 'selected'
            : 'unselected'} radius ${chipShape(md, {
            variant: 'input',
            selected: morphInputSel(),
            shapes: CHIP_SHAPES,
          }, inputContainer).radius}`}
        />

        {/* Input chip with both handlers: the ✕ removes without pressing
            the chip (the innermost-pressable rule; fx-chip contract). */}
        <Chip
          variant="input"
          label="ada@example.com"
          testID="chip-input"
          onPress={() => inputTaps.update(n => n + 1)}
          onDelete={() => removed.update(n => n + 1)}
        />
        <Caption id="input" text={`taps ${inputTaps()} · removed ${removed()}`} />

        {/* Element icon (the escape hatch — owns its own size/color). */}
        <Chip
          variant="assist"
          label="Element"
          icon={(
            <View style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: '#000000',
            }}
            />
          )}
          testID="chip-element"
          onPress={() => elementTaps.update(n => n + 1)}
        />
        <Caption id="element" text={`taps ${elementTaps()}`} />

        {/* Elevated form (assist): surface-container-low + L1 shadow, no outline. */}
        <Chip variant="assist" label="Elevated" elevated testID="chip-elevated" />

        {/* Disabled rows: presses gated; the filter mounts selected-disabled
            (its container fills on-surface @0.12), the input keeps its ✕. */}
        <Chip variant="assist" label="Off assist" disabled testID="chip-off-assist" />
        <Chip
          variant="filter"
          label="Off filter"
          selected
          disabled
          testID="chip-off-filter"
        />
        <Chip
          variant="input"
          label="off@example.com"
          disabled
          testID="chip-off-input"
          onDelete={() => removed.update(n => n + 1000)}
        />

        {/* ── Resolver probes — the assist/suggestion sets ───────────── */}
        <Probe id="probe-assist-container" color={c({ variant: 'assist' }).container ?? 'transparent'} />
        <Probe id="probe-assist-outline-rest" color={c({ variant: 'assist' }).outline ?? 'transparent'} />
        <Probe
          id="probe-assist-outline-focus"
          color={c({ variant: 'assist', interaction: 'focus' }).outline ?? 'transparent'}
        />
        <Probe id="probe-assist-state-layer" color={c({ variant: 'assist' }).stateLayer} />
        <Probe id="probe-assist-pressed-layer" color={c({ variant: 'assist' }).pressedLayer} />
        <Probe
          id="probe-assist-elevated-container"
          color={c({ variant: 'assist', elevated: true }).container ?? 'transparent'}
        />
        <Probe id="probe-assist-lead-icon" color={c({ variant: 'assist' }).leadingIcon} />
        <Probe id="probe-assist-trailing" color={c({ variant: 'assist' }).trailingIcon} />
        {/* The recorded borrow: a selected assist chip resolves the FILTER
            selected rows (secondary-container / on-secondary-container). */}
        <Probe
          id="probe-assist-selected-container"
          color={c({ variant: 'assist', selected: true }).container ?? 'transparent'}
        />
        <Probe
          id="probe-assist-selected-lead-icon"
          color={c({ variant: 'assist', selected: true }).leadingIcon}
        />
        <Probe id="probe-suggestion-state-layer" color={c({ variant: 'suggestion' }).stateLayer} />
        <Probe id="probe-suggestion-pressed-layer" color={c({ variant: 'suggestion' }).pressedLayer} />
        <Probe id="probe-suggestion-trailing" color={c({ variant: 'suggestion' }).trailingIcon} />

        {/* ── Resolver probes — the filter set (incl. the swapped
            pressed rows) ────────────────────────────────────────────── */}
        <Probe id="probe-filter-container" color={c({ variant: 'filter' }).container ?? 'transparent'} />
        <Probe id="probe-filter-outline-rest" color={c({ variant: 'filter' }).outline ?? 'transparent'} />
        <Probe id="probe-filter-state-layer" color={c({ variant: 'filter' }).stateLayer} />
        <Probe id="probe-filter-pressed-layer" color={c({ variant: 'filter' }).pressedLayer} />
        <Probe id="probe-filter-lead-icon" color={c({ variant: 'filter' }).leadingIcon} />
        <Probe id="probe-filter-trailing" color={c({ variant: 'filter' }).trailingIcon} />
        <Probe
          id="probe-filter-selected-container"
          color={c({ variant: 'filter', selected: true }).container ?? 'transparent'}
        />
        <Probe
          id="probe-filter-selected-state-layer"
          color={c({ variant: 'filter', selected: true }).stateLayer}
        />
        <Probe
          id="probe-filter-selected-pressed-layer"
          color={c({ variant: 'filter', selected: true }).pressedLayer}
        />
        <Probe
          id="probe-filter-selected-lead-icon"
          color={c({ variant: 'filter', selected: true }).leadingIcon}
        />
        <Probe
          id="probe-filter-selected-trailing"
          color={c({ variant: 'filter', selected: true }).trailingIcon}
        />
        {/* The selected chip's flat HOVER composite (state layer over the
            secondary-container fill — what the host's hoverStyle paints). */}
        <Probe
          id="probe-filter-selected-hover-bg"
          color={blend(
            c({ variant: 'filter', selected: true }).container ?? '#000000',
            c({ variant: 'filter', selected: true }).stateLayer,
            STATE_LAYER_OPACITY.hover,
          )}
        />

        {/* ── Resolver probes — the input set (its own selected rows) ── */}
        <Probe id="probe-input-outline-rest" color={c({ variant: 'input' }).outline ?? 'transparent'} />
        <Probe id="probe-input-state-layer" color={c({ variant: 'input' }).stateLayer} />
        <Probe
          id="probe-input-selected-container"
          color={c({ variant: 'input', selected: true }).container ?? 'transparent'}
        />
        <Probe
          id="probe-input-selected-lead-icon"
          color={c({ variant: 'input', selected: true }).leadingIcon}
        />
        <Probe
          id="probe-input-selected-trailing"
          color={c({ variant: 'input', selected: true }).trailingIcon}
        />

        {/* ── Resolver probes — the disabled rows ────────────────────── */}
        <Probe id="probe-disabled-label" color={c({ variant: 'assist', disabled: true }).label} />
        <Probe
          id="probe-disabled-outline"
          color={c({ variant: 'assist', disabled: true }).outline ?? 'transparent'}
        />
        <Probe
          id="probe-disabled-lead-icon"
          color={c({ variant: 'assist', disabled: true }).leadingIcon}
        />
        <Probe
          id="probe-disabled-filter-selected-container"
          color={c({ variant: 'filter', selected: true, disabled: true }).container ?? 'transparent'}
        />
        <Probe
          id="probe-disabled-elevated-container"
          color={c({ variant: 'assist', elevated: true, disabled: true }).container ?? 'transparent'}
        />
        <Probe
          id="probe-disabled-input-trailing"
          color={c({ variant: 'input', disabled: true }).trailingIcon}
        />
        <Probe
          id="probe-disabled-filter-trailing"
          color={c({ variant: 'filter', disabled: true }).trailingIcon}
        />

        {/* ── Badge probes + rows ────────────────────────────────────── */}
        {/* Token geometry read through the same trees the component binds:
            the 32dp container, the 18dp icon rows. */}
        <Caption id="geometry" text={`h ${chipContainer(trees, 'assist').height} · assist icon ${assistIcon} · input icon ${inputIcon}`} />

        <Probe id="probe-badge-container" color={badgeTokens.color()} />
        <Probe id="probe-badge-pill-container" color={badgeTokens.large.color()} />
        <Probe id="probe-badge-content" color={badgeTokens.large.labelText.color()} />
        <Probe id="probe-badge-label-color" color={badgeTokens.large.labelText.color()} />

        <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
          {/* Standalone: dot (no count), pill, 0 hidden, showZero, cap. */}
          <Badge testID="badge-dot" />
          <Badge count={7} testID="badge-pill" />
          <Badge count={0} testID="badge-zero" />
          <Badge count={0} showZero testID="badge-show-zero" />
          <Badge count={5} dot testID="badge-forced-dot" />
          <Badge count={150} testID="badge-cap" />
          {/* Wrapped: the anchor press clears/restores the count. */}
          <Badge count={bellCount()} testID="badge-wrapped">
            <View
              role="button"
              testID="badge-anchor"
              onPress={() => bellCount.set(bellCount() === 0
                ? 3
                : 0)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 8,
                backgroundColor: '#cccccc',
              }}
            />
          </Badge>
        </View>
        <Caption id="bell" text={`count ${bellCount()}`} />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ChipDemoApp />
  </BaselineTheme>
))
