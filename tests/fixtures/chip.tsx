/**
 * Test fixture for tests/components/chip/chip.test.tsx and
 * tests/components/badge/badge.test.tsx — what the chips and badges
 * playgrounds cannot hold: the chips' keyboard paths (a focused removable
 * input chip, a group's roving focus and its wrap), the element slots (the
 * input chip's avatar against its icon), the remove-only anatomy, the selection
 * roles (a single-select group's radios, a chip's own `selectionRole`, an
 * action chip's button role), and the two caller-owned toggles a wrapped and a
 * host-pinned badge follow, plus the caller's own `accessibilityLabel`.
 *
 * The prop combinations are driven through the playgrounds
 * (tests/components/chip/chip-playground.test.tsx and
 * tests/components/badge/badge-playground.test.tsx).
 */

import type { ViewRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Input } from 'nsh/base'
import {
  Badge,
  BadgeSlot,
  Chip,
  ChipGroup,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/** A caption prefixed with its row id so assertions cannot cross rows. */
function Caption(props: { id: string, text: string }) {
  return (
    <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {`${props.id}: ${props.text}`}
    </Text>
  )
}

function ChipDemoApp() {
  // Behavior signals (REAL components drive these).
  const inputTaps = signal(0)
  const removed = signal(0)
  const shapeTaps = signal(0)
  // The single-select group's caller-owned selection (ONE id, moved by each
  // press) and its focus caption.
  const radioValue = signal('r2')
  const radioFocus = signal('')
  const mixedValue = signal('m1')
  const loneSelected = signal(false)
  // The two caller-owned toggles a wrapped and a host-pinned badge follow.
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
  let radioBeforeNode: ViewRef | undefined

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{
        flexDirection: 'column',
        rowGap: 12,
        padding: 16,
        alignItems: 'flex-start',
      }}
      >
        {/* An action chip stays a button under the expressive default. */}
        <Chip
          variant="assist"
          label="Expressive assist"
          testID="chip-expr-assist"
          onPress={() => shapeTaps.update(n => n + 1)}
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
        {/* A pressable non-input chip: the key path must not fire here, so a
            press would move the remove counter. */}
        <Chip
          variant="assist"
          label="Assist"
          testID="chip-assist"
          ref={node => (assistChipNode = node)}
          onPress={() => removed.update(n => n + 5)}
        />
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

        {/* ── The caller's own badges ────────────────────────────────── */}
        {/* `accessibilityLabel` is an accessibility-only prop, so no playground
            knob carries it: the caller's wording wins over the dot's phrase and
            over a label. */}
        <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
          <Badge count={5} dot accessibilityLabel="5 unread alerts" testID="badge-forced-dot" />
          <Badge label="New" accessibilityLabel="3 new items" testID="badge-label-a11y" />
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

        {/* ── ChipGroup, single-select: radios in a radiogroup ─────────── */}
        {/* The caller owns the selection: ONE id, moved by each press
            (chips/accessibility.md §Selection: "Selecting another chip from
            the set deselects the current one"). The group reports the model
            (radiogroup / radio) and enters on the selected chip; the arrows
            move the focus alone. */}
        <View role="button" testID="chip-radio-focus-before" onPress={() => radioBeforeNode?.focus()} style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus single-select start</Text>
        </View>
        <View
          testID="chip-radio-before"
          role="button"
          accessibilityLabel="Before the single-select chips"
          focusable
          ref={node => (radioBeforeNode = node)}
          onFocus={() => radioFocus.set('before')}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Before the single-select chips</Text>
        </View>
        <ChipGroup
          label="Sort order"
          selectionMode="single"
          testID="chip-radio-group"
          items={[
            {
              id: 'r1',
              variant: 'filter',
              label: 'Relevance',
              testID: 'chip-radio-one',
              selected: radioValue() === 'r1',
              onPress: () => radioValue.set('r1'),
              onFocus: () => radioFocus.set('r1'),
            },
            {
              id: 'r2',
              variant: 'filter',
              label: 'Newest',
              testID: 'chip-radio-two',
              selected: radioValue() === 'r2',
              onPress: () => radioValue.set('r2'),
              onFocus: () => radioFocus.set('r2'),
            },
            {
              id: 'r3',
              variant: 'filter',
              label: 'Rating',
              testID: 'chip-radio-three',
              selected: radioValue() === 'r3',
              onPress: () => radioValue.set('r3'),
              onFocus: () => radioFocus.set('r3'),
            },
          ]}
        />
        <View
          testID="chip-radio-after"
          role="button"
          accessibilityLabel="After the single-select chips"
          focusable
          onFocus={() => radioFocus.set('after')}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>After the single-select chips</Text>
        </View>
        <Caption id="radio" text={`focus ${radioFocus() || 'none'} · selected ${radioValue()}`} />

        {/* ── The selection role: the chip's own word, and the standalone default ── */}
        {/* Outside a group a selectable chip is a checkbox; `selectionRole`
            names another; inside a single-select group an item inherits the
            radio unless it says otherwise. */}
        <Chip
          variant="filter"
          label="Lone checkbox"
          selected={loneSelected()}
          testID="chip-role-default"
          onPress={() => loneSelected.set(!loneSelected())}
        />
        <Chip
          variant="filter"
          label="Lone radio"
          selectionRole="radio"
          selected
          testID="chip-role-radio"
          onPress={() => shapeTaps.update(n => n + 1)}
        />
        <ChipGroup
          label="Mixed roles"
          selectionMode="single"
          testID="chip-mixed-group"
          items={[
            {
              id: 'm1',
              variant: 'filter',
              label: 'Inherited',
              testID: 'chip-mixed-inherited',
              selected: mixedValue() === 'm1',
              onPress: () => mixedValue.set('m1'),
            },
            {
              id: 'm2',
              variant: 'filter',
              label: 'Override',
              selectionRole: 'checkbox',
              testID: 'chip-mixed-override',
              selected: mixedValue() === 'm2',
              onPress: () => mixedValue.set('m2'),
            },
          ]}
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ChipDemoApp />
  </BaselineTheme>
))
