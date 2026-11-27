/**
 * Test fixture for tests/components/chip/chip.test.tsx — mirrors tests/fixtures/checkbox.tsx: the
 * four chip token sets (assist / filter / input / suggestion) across selection,
 * elevation, disabled and delete states, plus the badge rows (dot / pill / cap /
 * visibility).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import type { ViewRef } from 'nsh'
import type { AssistChipTokenContract, ChipTokenTrees, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Input } from 'nsh/base'
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,

  Badge,
  BadgeSlot,
  Chip,
  CHIP_SHAPES,
  chipContainer,
  ChipGroup,
  chipIconSize,
  chipShape,

  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,

  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,
  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,

  useCompTokens,
  useMaterialTheme,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). Typed as the
 * consuming `TextStyle["color"]` — the resolvers may hand through an
 * `AnimatedNode` theme override.
 */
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
  // The reading scope the shape ladder resolves its corner tokens in.
  const md = useMaterialTheme()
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
  // Badge visibility demos: each press clears/restores the count — one through
  // a wrapped anchor, one through a host's pin slot.
  const bellCount = signal(3)
  const pinnedCount = signal(42)
  // Keyboard / group demos: the focused-chip captions, the group selection,
  // the wrapping group, and the editing field the key gate must respect.
  const editText = signal('hello')
  const groupSelected = signal<string[]>([])
  const wrapSelected = signal<string[]>([])
  const groupFocus = signal('')
  const wrapFocus = signal('')
  const toggleIn = (ids: typeof groupSelected, id: string) =>
    ids.update(list => list.includes(id)
      ? list.filter(x => x !== id)
      : [...list, id])
  // The native refs the focus triggers call (Chip.ref / the group's roving).
  let inputChipNode: ViewRef | undefined
  let inputOnlyNode: ViewRef | undefined
  let assistChipNode: ViewRef | undefined
  let filterRemoveNode: ViewRef | undefined
  let groupBeforeNode: ViewRef | undefined
  let wrapBeforeNode: ViewRef | undefined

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
          ref={node => (assistChipNode = node)}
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
          ref={node => (inputChipNode = node)}
          onPress={() => inputTaps.update(n => n + 1)}
          onDelete={() => removed.update(n => n + 1)}
        />
        <Caption id="input" text={`taps ${inputTaps()} · removed ${removed()}`} />

        {/* Input chip with ONLY remove: the whole chip is the one focusable
            element (chips/accessibility.md); the ✕ is visual. */}
        <Chip
          variant="input"
          label="only@example.com"
          testID="chip-input-only"
          ref={node => (inputOnlyNode = node)}
          onDelete={() => removed.update(n => n + 1)}
        />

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

        {/* ── The input chip's avatar (md.comp.input-chip.with-avatar.*) ─ */}
        {/* The caller's element is sized/clipped by the family to the 24dp
            full-corner slot and takes precedence over a leading icon
            (Chip.kt:1135-1136); the avatar is input-only. */}
        <Chip
          variant="input"
          label="Avatar chip"
          avatar={<Text>AVATAR</Text>}
          icon={<Text>ICON-HIDDEN</Text>}
          testID="chip-avatar"
          onPress={() => inputTaps.update(n => n + 1)}
        />
        <Chip
          variant="input"
          label="Icon still"
          icon={<Text>ICON-SHOWN</Text>}
          testID="chip-icon-only"
        />
        <Chip
          variant="assist"
          label="Avatar ignored"
          avatar={<Text>AVATAR-ASSIST</Text>}
          testID="chip-avatar-assist"
          onPress={() => assistTaps.update(n => n + 1)}
        />

        {/* ── Backspace/Delete on a focused removable input chip ─────── */}
        {/* The focus triggers use the chips' native refs (macOS keyboard
            focus); the editing field proves the editing-key gate. */}
        <View style={{ flexDirection: 'row', columnGap: 8, flexWrap: 'wrap' }}>
          <View role="button" testID="chip-input-focus" onPress={() => inputChipNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee' }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus input chip</Text>
          </View>
          <View role="button" testID="chip-input-only-focus" onPress={() => inputOnlyNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee' }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus remove-only chip</Text>
          </View>
          <View role="button" testID="chip-assist-focus" onPress={() => assistChipNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee' }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus assist chip</Text>
          </View>
          <View role="button" testID="chip-filter-remove-focus" onPress={() => filterRemoveNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee' }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus filter remove</Text>
          </View>
        </View>
        {/* A non-input removable chip: the hub's remove row is input-only, so
            Backspace must not fire here (its onDelete bumps by 10). */}
        <Chip
          variant="filter"
          label="Filter removable"
          testID="chip-filter-remove"
          ref={node => (filterRemoveNode = node)}
          onDelete={() => removed.update(n => n + 10)}
        />
        <Input
          testID="chip-edit"
          value={editText()}
          onChange={({ value }: { value: string }) => editText.set(value)}
          placeholder="Editing field"
          style={{
            height: 40,
            width: 220,
            fontSize: 14,
            lineHeight: 20,
          }}
        />

        {/* ── ChipGroup: one Tab stop, arrows, Home/End, skip disabled ── */}
        {/* The focus sinks make the group's single stop observable: the Tab
            after the before sink lands on the group's active chip, the next
            Tab leaves to the after sink. The chips stay individually
            activatable (Enter toggles the focused filter chip). */}
        <View style={{ flexDirection: 'row', columnGap: 8, flexWrap: 'wrap' }}>
          <View role="button" testID="chip-group-focus-before" onPress={() => groupBeforeNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee' }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus group start</Text>
          </View>
        </View>
        <View
          testID="chip-group-before"
          role="button"
          accessibilityLabel="Before the chips"
          focusable
          ref={node => (groupBeforeNode = node)}
          onFocus={() => groupFocus.set('before')}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Before the chips</Text>
        </View>
        <ChipGroup
          label="Filters"
          testID="chip-group"
          items={[
            {
              id: 'one',
              variant: 'filter',
              label: 'One',
              testID: 'chip-group-one',
              selected: groupSelected().includes('one'),
              onPress: () => toggleIn(groupSelected, 'one'),
              onFocus: () => groupFocus.set('one'),
            },
            {
              id: 'two',
              variant: 'filter',
              label: 'Two',
              testID: 'chip-group-two',
              selected: groupSelected().includes('two'),
              onPress: () => toggleIn(groupSelected, 'two'),
              onFocus: () => groupFocus.set('two'),
            },
            {
              id: 'three',
              variant: 'filter',
              label: 'Three',
              testID: 'chip-group-three',
              disabled: true,
              onFocus: () => groupFocus.set('three'),
            },
            {
              id: 'four',
              variant: 'filter',
              label: 'Four',
              testID: 'chip-group-four',
              selected: groupSelected().includes('four'),
              onPress: () => toggleIn(groupSelected, 'four'),
              onFocus: () => groupFocus.set('four'),
            },
          ]}
        />
        <View
          testID="chip-group-after"
          role="button"
          accessibilityLabel="After the chips"
          focusable
          onFocus={() => groupFocus.set('after')}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>After the chips</Text>
        </View>
        <Caption id="group" text={`focus ${groupFocus()} · selected ${groupSelected().join(',') || 'none'}`} />

        {/* ── ChipGroup with the opt-in wrap ─────────────────────────── */}
        <View role="button" testID="chip-group-wrap-focus-before" onPress={() => wrapBeforeNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus wrapping group start</Text>
        </View>
        <View
          testID="chip-group-wrap-before"
          role="button"
          accessibilityLabel="Before the wrapping chips"
          focusable
          ref={node => (wrapBeforeNode = node)}
          onFocus={() => wrapFocus.set('before')}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Before the wrapping chips</Text>
        </View>
        <ChipGroup
          label="Wrapping filters"
          testID="chip-group-wrap"
          wrap
          items={[
            {
              id: 'w1',
              variant: 'filter',
              label: 'Wrap one',
              testID: 'chip-group-wrap-one',
              selected: wrapSelected().includes('w1'),
              onPress: () => toggleIn(wrapSelected, 'w1'),
              onFocus: () => wrapFocus.set('w1'),
            },
            {
              id: 'w2',
              variant: 'filter',
              label: 'Wrap two',
              testID: 'chip-group-wrap-two',
              selected: wrapSelected().includes('w2'),
              onPress: () => toggleIn(wrapSelected, 'w2'),
              onFocus: () => wrapFocus.set('w2'),
            },
          ]}
        />
        <Caption id="group-wrap" text={`wrap focus ${wrapFocus()}`} />

        {/* ── Resolver probes — the assist/suggestion sets ───────────── */}
        {/* The recorded borrow: a selected assist chip resolves the FILTER
            selected rows (secondary-container / on-secondary-container). */}

        {/* ── Resolver probes — the filter set (incl. the swapped
            pressed rows) ────────────────────────────────────────────── */}
        {/* The selected chip's flat HOVER composite (state layer over the
            secondary-container fill — what the host's hoverStyle paints). */}

        {/* ── Resolver probes — the input set (its own selected rows) ── */}

        {/* ── Resolver probes — the disabled rows ────────────────────── */}

        {/* ── Badge probes + rows ────────────────────────────────────── */}
        {/* Token geometry read through the same trees the component binds:
            the 32dp container, the 18dp icon rows. */}
        <Caption id="geometry" text={`h ${chipContainer(trees, 'assist').height} · assist icon ${assistIcon} · input icon ${inputIcon}`} />

        <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
          {/* Standalone: dot (no count), pill, 0 hidden, showZero, cap. */}
          <Badge testID="badge-dot" />
          <Badge count={7} testID="badge-pill" />
          <Badge count={0} testID="badge-zero" />
          <Badge count={0} showZero testID="badge-show-zero" />
          <Badge count={5} dot accessibilityLabel="5 unread alerts" testID="badge-forced-dot" />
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
        {/* The four-character cap and the text label (badges/overview.md
            "Limit content to four characters, including a +", "Can contain
            labels or numbers"): 999 prints as is, 1000 caps to "999+", a label
            makes the large pill on its own and wins over a count, and a forced
            dot draws no text. */}
        <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
          <Badge count={999} testID="badge-cap-999" />
          <Badge count={1000} testID="badge-cap-over" />
          <Badge label="New" testID="badge-label" />
          <Badge label="New" count={7} testID="badge-label-count" />
          <Badge label="New" accessibilityLabel="3 new items" testID="badge-label-a11y" />
          <Badge dot label="New" testID="badge-dot-label" />
          <Badge label="" count={0} testID="badge-label-empty" />
        </View>
        <Caption id="bell" text={`count ${bellCount()}`} />
        {/* Pinned by a host slot (the navigation chrome's own placement): the
            count is live, so a cleared badge must empty the slot. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 16 }}>
          <View style={{ position: 'relative', width: 24, height: 24 }}>
            <BadgeSlot>
              <Badge count={pinnedCount()} testID="badge-pinned" />
            </BadgeSlot>
          </View>
          <View
            role="button"
            testID="badge-pinned-toggle"
            onPress={() => pinnedCount.update(n => (n > 0
              ? 0
              : 42))}
          >
            <Text>pinned: count {pinnedCount()}</Text>
          </View>
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ChipDemoApp />
  </BaselineTheme>
))
