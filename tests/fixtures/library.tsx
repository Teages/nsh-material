/**
 * Headless-test fixture for the MD3 Expressive components.
 *
 * A tiny app that mounts the library's interactive components with
 * `fx-*` test IDs and echoes every controlled state into a caption
 * `<Text>`, so `nsh/test` can drive a press/type and assert the state
 * changed. Opened by the `tests/library-*.test.tsx` suites and the picker family suites
 * via `open('./tests/fixtures/library.tsx')`; it
 * calls `mount()`
 * exactly like `App.tsx` (that is how `open` starts an entry). Imports go
 * through the barrel (`../../src/index`) so the tests exercise the public
 * exports too.
 *
 * Layout: the inline controls live in a `Scroll` (they overflow the
 * 390×844 phone viewport; steps match anywhere in scrollable content),
 * while the overlay demos sit outside it in a trigger row — their
 * absolute overlays resolve against the window, like in a real app root.
 * The four slider ranges under test (drag, step-capped, offset and
 * disabled) come first, so they sit in view at scroll 0 for drag steps.
 * The Tabs rows (primary + secondary) are the fixture's LAST pressable
 * subtree: the keyboard tests reach them via Shift+Tab from no focus
 * through the tabs themselves (every enabled tab is a stop — the tablist
 * is a pure container), without counting the scroll content's stops.
 */

import type { SnackbarEntry, TimePickerVariant } from '../../src/index'

import { cleanup, computed, effect, keymap, mount, Scroll, signal, Text, View } from 'nsh'
import {
  BottomSheet,
  Button,
  Checkbox,
  Chip,
  ConnectedButtonGroup,
  DatePicker,
  DatePickerDialog,
  DatePickerInputDialog,
  DateRangePicker,
  Dialog,
  formatLongISO,
  IconButton,
  isoOf,
  List,
  ListItem,
  Menu,
  MenuItem,
  NavigationDrawer,
  parseISODate,
  RadioGroup,
  RichTooltip,
  SearchView,
  SegmentedButton,
  Slider,
  Snackbar,

  SnackbarHost,
  SplitButton,
  Switch,
  Tabs,
  TextField,
  TimeInput,
  TimePickerDialog,

  typeStyleFrom,
  useMaterialTheme,
} from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const STAR_ICON = testIcon('star')
const IMAGE_ICON = testIcon('image')
const FAVORITE_ICON = testIcon('favorite')

export function FixtureApp() {
  const md = useMaterialTheme()
  const taps = signal(0)
  const starred = signal(false)
  const checked = signal(false)
  // Tri-state select-all children: one pre-checked → parent opens mixed.
  const tri1 = signal(false)
  const tri2 = signal(true)
  const tri3 = signal(false)
  // The documented parent pattern: all → true, none → false, else "mixed".
  const triState = computed<boolean | 'mixed'>(() =>
    tri1() && tri2() && tri3()
      ? true
      : tri1() || tri2() || tri3()
        ? 'mixed'
        : false,
  )
  const triWord = computed(() =>
    tri1() && tri2() && tri3()
      ? 'on'
      : tri1() || tri2() || tri3()
        ? 'mixed'
        : 'off',
  )
  const power = signal(false)
  const plan = signal('days')
  const name = signal('')
  const level = signal(20)

  // Slider ranges (drag / step semantics / disabled).
  const dragLevel = signal(0)
  const capped = signal(0)
  const offset = signal(20)
  const frozen = signal(40)
  const frozenTaps = signal(0)

  // Radio group, chip.
  const pick = signal('a')
  const chipTaps = signal(0)
  const removed = signal(0)

  // Connected button group (single select) and split button.
  const group = signal<string[]>(['All'])
  const splitTaps = signal(0)
  const splitPick = signal('none')

  // Disabled controls.
  const disabledTaps = signal(0)
  const disabledFlips = signal(0)

  // Loading button: a fake save that auto-resets after 5 s. The window must
  // outlast a press step's settle wait — a step resolves only once the app
  // is quiet (no renders for 100 ms, no native animation, 2 s at most), and
  // the loading spinner is an endless animation, so starting it holds the
  // press step for the full 2 s cap while timers keep running. A shorter
  // window (the original 600 ms) would be consumed entirely inside the
  // toggle press, before any waitFor could observe the loading state. The
  // gated test also needs it to outlast two such capped steps (~4 s).
  const saving = signal(false)
  const saved = signal(0)

  effect(() => {
    if (!saving())
      return
    const id = setTimeout(() => saving.set(false), 5000)
    cleanup(() => clearTimeout(id))
  })

  // Lifecycle smoke section: a toggle signal mounting/unmounting an <If>
  // branch that contains an already-loading button + its toggle, and a
  // sibling control whose counter must keep advancing after the churn.
  const sectionShown = signal(false)
  const sectionSaving = signal(true)
  const sectionSaved = signal(0)
  const siblingTaps = signal(0)

  // Overlays.
  const dialogOpen = signal(false)
  const confirmed = signal(0)
  const dismissed = signal(0)
  // Form dialog (fx-formdialog): a TextField in the Dialog's form slot,
  // autoFocus — fresh mount per open. The escape-while-editing test's
  // fixture: with the field holding the keyboard focus, Escape must still
  // close (keymap when:"always"). Saved echoes only a confirm press;
  // formDismissed counts close paths that took onDismiss.
  const formOpen = signal(false)
  const formName = signal('')
  const formSaved = signal('')
  const formDismissed = signal(0)
  // Nested dialogs (fx-nested-outer/inner, fixture-only): the outer's
  // confirm opens a SECOND dialog on top without closing the first — two
  // escape bindings exist at once, and nsh's "newest binding runs" rule
  // must close only the topmost per press. The counters distinguish which
  // dialog each Escape actually dismissed (outer/inner order).
  const nestedOpen = signal(false)
  const nestedInnerOpen = signal(false)
  const nestedOuterDismissed = signal(0)
  const nestedInnerDismissed = signal(0)
  const sheetOpen = signal(false)
  const sheetPick = signal('none')
  const snackOpen = signal(false)
  const menuOpen = signal(false)
  const choice = signal('A')
  const drawerOpen = signal(false)
  const drawerValue = signal('mail')

  // Rich tooltip (fx-richtooltip): LONG-PRESS trigger with an action — the
  // actionable official tooltip is PERSISTENT (no auto-hide timer), so the
  // action-press counter is the only caption observable (visibility reads
  // off the tooltip's own testIDs). fx-richtooltip-plain is the no-action
  // variant with an explicit 600 ms autoHideMs (a short window the tests
  // stand well clear of, like the snackbar timings above): it keeps the
  // wrapper-tap-hides convenience and the timer machinery.
  const rtActions = signal(0)

  // Dynamic rich tooltip (fx-rt-dynamic): the SAME wrapper drives `action`
  // and `autoHideMs` from these signals so the tests can flip the
  // persistence policy mid-show. Start plain: no action + 800 ms autoHide
  // (auto-hides). "Give action" toggles the action on/off (persistent ⇄
  // plain); the autoHide knob pins an explicit 600 ms (explicit timing
  // beats persistence). The action counter echoes the pill's presses.
  const rtDynHasAction = signal(false)
  const rtDynAutoHide = signal<number | undefined>(undefined)
  const rtDynActions = signal(0)
  const rtDynAction = () =>
    rtDynHasAction()
      ? {
          label: 'Redo',
          onPress: () => rtDynActions.update(n => n + 1),
        }
      : undefined

  // Search view (fx-searchview): controlled open + query, with the submit
  // echo in the caption. The query OUTLIVES a close (the caller owns it —
  // reopening shows the text as it was left, per the controlled contract).
  const svOpen = signal(false)
  const svQuery = signal('')
  const svSubmitted = signal('')

  // Tabs (primary + secondary variants) and their caption echoes.
  const tab = signal('albums')
  const secTab = signal('overview')

  // --- Date pickers (see the fx-datepicker* sections below) -----------------
  //
  // Docked picker A (fx-datepicker): the raw committed string is echoed
  // straight into the picker, but the caption normalizes it through the
  // library's own parseISODate — that is the demo contract: garbage renders
  // as no selection, never as a date. minA starts unconstrained and the
  // tighten knob pins it to 2025-08-01 mid-session.
  const dateA = signal<string | undefined>(undefined)
  const minA = signal<string | undefined>(undefined)
  const captionA = () => {
    const d = parseISODate(dateA() ?? '')
    return d === null
      ? 'Date: none'
      : `Date: ${isoOf(d)} · ${formatLongISO(isoOf(d))}`
  }

  // Docked picker B (fx-datemin): hard-coded min/max boundaries.
  const dateB = signal<string | undefined>(undefined)

  // Dialog (fx-datedialog): committed value + a dynamic min. committedD
  // holds the raw string (the dialog seeds its draft from it); the caption
  // normalizes so a garbage commit still reads as none.
  const dialogOpenD = signal(false)
  const committedD = signal<string | undefined>(undefined)
  const minD = signal<string | undefined>(undefined)
  const captionD = () => {
    const d = parseISODate(committedD() ?? '')
    return d === null
      ? 'Committed: none'
      : `Committed: ${isoOf(d)}`
  }

  // Date input dialog (fx-dateinput): the typed modal, constrained to
  // 2024–2030 with Jan 12 2026 disabled so every validator branch is
  // reachable; it seeds from the committed 2026-01-15.
  const dinputOpen = signal(false)
  const committedI = signal<string | undefined>('2026-01-15')

  // --- SnackbarHost (fx-snackhost): a controlled queue the tests drive ----
  //
  // The parent owns the queue (the host only REPORTS): onDismiss removes
  // the dismissed id; onAction counts — and, for the act entry, REPLACES
  // the whole queue synchronously (the realistic "react to the action" path
  // — swap the toast for a follow-up), so the tests can prove the host's
  // id-capture guarantee: the follow-up onDismiss must still name the
  // PRESSED entry, exactly once. Durations: 60 s entries never auto-dismiss
  // inside a test; the short ones (0.9 s / 1.2 s / 2.6 s) exist for the
  // timing tests, which stand well clear of them on the system clock.
  const hostMounted = signal(true)
  const hostQueue = signal<SnackbarEntry[]>([])
  const hostActions = signal(0)
  const hostDismissals = signal(0)
  const hostLastDismiss = signal<string | undefined>(undefined)
  const hostDismiss = (id: string) => {
    hostDismissals.update(n => n + 1)
    hostLastDismiss.set(id)
    hostQueue.update(q => q.filter(e => e.id !== id))
  }
  const hostAction = (_id: string) => {
    hostActions.update(n => n + 1)
    hostQueue.set([
      { id: 'followup', message: 'Follow-up toast', duration: 60000 },
    ])
  }

  // --- DateRangePicker (fx-range): controlled start/end + constraint knobs
  //
  // The caption echoes the controlled range ("none" placeholders, so texts
  // never have trailing/leading spaces to trim); the preset knob is the
  // "externally controlled" update path (parent sets BOTH endpoints, the
  // picker re-anchors), and the min/max knobs tighten the boundaries
  // mid-session.
  const rangeStart = signal<string | undefined>(undefined)
  const rangeEnd = signal<string | undefined>(undefined)
  const rangeMin = signal<string | undefined>(undefined)
  const rangeMax = signal<string | undefined>(undefined)

  // --- Time pickers (the fx-time* sections below) ---------------------------
  //
  // Standalone TimeInput (fx-timeinput): the committed value + the validity
  // echo from onValidityChange. timeStep feeds minuteStep — undefined is
  // the default step; NaN and Infinity are the hostile knob values the
  // clamp policy must neutralize.
  const timeA = signal<string | undefined>(undefined)
  const timeAValid = signal(true)
  const timeStep = signal<number | undefined>(undefined)
  const stepWord = () => {
    const s = timeStep()
    return s === undefined
      ? 'default'
      : Number.isNaN(s)
        ? 'NaN'
        : String(s)
  }

  // TimePickerDialog (fx-timedialog): committed value + a clock knob (`f9`
  // flips the variant while the modal scrim covers the window) and a seed
  // knob that changes the COMMITTED value behind a closed dialog.
  const tdialogOpen = signal(false)
  const committedT = signal<string | undefined>(undefined)
  const tdialogVariant = signal<TimePickerVariant>(24)
  const disabledTimeTaps = signal(0)

  // Caller-driven prop flips while an overlay covers the window (modal scrim
  // or a persistent rich tooltip's outside-press catcher): keystrokes model
  // external state updates without pressing through the covering overlay.
  const unbindAutoHide = keymap.bind('f8', () => rtDynAutoHide.set(600), { when: 'always' })
  const unbindTimeVariant = keymap.bind('f9', () => tdialogVariant.update(v => (v === 12
    ? 24
    : 12)), { when: 'always' })
  cleanup(() => {
    unbindAutoHide()
    unbindTimeVariant()
  })

  return (
    <View
      class="flex-1 flex-col"
      style={{
        backgroundColor: md.sys.color.surface(),
      }}
    >
      <Scroll class="flex-1">
        <View class="flex-col gap-4 p-4">
          {/* Slider: a tap seeks to where it landed; the caption echoes. */}
          <Slider
            value={level()}
            min={0}
            max={100}
            step={1}
            testID="fx-slider"
            onChange={next => level.set(next)}
          />
          <Text testID="fx-slider-caption">Level: {level()}</Text>

          {/* Drag slider: full range, coarse step — drag tests assert the
              finger's final position respects the step rounding. */}
          <Slider
            value={dragLevel()}
            min={0}
            max={100}
            step={5}
            testID="fx-slider-drag"
            onChange={next => dragLevel.set(next)}
          />
          <Text testID="fx-slider-drag-caption">Drag: {dragLevel()}</Text>

          {/* Step-capped slider: max is NOT on the step grid (0, 6 are the
              only in-range steps) — seeks to the end must stay inside it. */}
          <Slider
            value={capped()}
            min={0}
            max={10}
            step={6}
            testID="fx-slider-capped"
            onChange={next => capped.set(next)}
          />
          <Text testID="fx-slider-capped-caption">Capped: {capped()}</Text>

          {/* Offset slider: non-zero min, range not divisible by step
              (20…80 by 7 → the last in-range step is 76). */}
          <Slider
            value={offset()}
            min={20}
            max={80}
            step={7}
            testID="fx-slider-offset"
            onChange={next => offset.set(next)}
          />
          <Text testID="fx-slider-offset-caption">Offset: {offset()}</Text>

          {/* Disabled slider: seeks and drags must change nothing (its
              onChange bumps a counter so a leak would show). */}
          <Slider
            value={frozen()}
            min={0}
            max={100}
            step={1}
            disabled={true}
            testID="fx-slider-disabled"
            onChange={() => frozenTaps.update(n => n + 1)}
          />
          <Text testID="fx-slider-disabled-caption">
            Frozen: {frozen()} · {frozenTaps()}
          </Text>

          {/* Filled button: every press bumps the counter. */}
          <Button
            variant="filled"
            label="Tap"
            testID="fx-button"
            onPress={() => taps.update(n => n + 1)}
          />
          <Text testID="fx-button-caption">Taps: {taps()}</Text>

          {/* Loading button: presses are gated while loading (the toggle
              starts the fake save); the caption echoes both the
              counter and the loading state. */}
          <Button
            variant="filled"
            label="Save"
            loading={saving()}
            testID="fx-loading"
            onPress={() => saved.update(n => n + 1)}
          />
          <Text testID="fx-loading-caption">Saved: {saved()} · Loading: {saving()
            ? 'yes'
            : 'no'}
          </Text>
          <Button
            variant="tonal"
            label="Start save"
            testID="fx-loading-toggle"
            onPress={() => saving.set(true)}
          />

          {/* Mount/unmount smoke section: flipping fx-loading-section mounts
              and unmounts an <If> branch holding a loading button that is
              ALREADY loading when the branch mounts (its spinner animation
              is live from the first frame) plus that loading state's toggle.
              The sibling button sits outside the branch — its counter proves
              presses still land after the subtree churns. The branch's
              loading state never auto-resets, so the button is spinning
              whenever the branch is mounted. */}
          <Button
            variant="text"
            label="Toggle loading section"
            testID="fx-loading-section"
            onPress={() => sectionShown.update(s => !s)}
          />
          <If when={sectionShown()}>
            <View class="flex-col gap-2">
              <Button
                variant="filled"
                label="Section save"
                loading={sectionSaving()}
                testID="fx-loading-section-save"
                onPress={() => sectionSaved.update(n => n + 1)}
              />
              <Button
                variant="text"
                label="Stop section save"
                testID="fx-loading-section-toggle"
                onPress={() => sectionSaving.set(false)}
              />
            </View>
          </If>
          <Button
            variant="outlined"
            label="Sibling"
            testID="fx-loading-sibling"
            onPress={() => siblingTaps.update(n => n + 1)}
          />
          <Text testID="fx-loading-sibling-caption">Sibling: {siblingTaps()}</Text>

          {/* Toggleable icon button: selected state mirrored in the caption. */}
          <View class="flex-row items-center gap-3">
            <IconButton
              variant="filled"
              testID="fx-iconbutton"
              accessibilityLabel="Star"
              selected={starred()}
              onPress={() => starred.update(s => !s)}
              icon={STAR_ICON}
            />
            <Text testID="fx-iconbutton-caption">Star: {starred()
              ? 'on'
              : 'off'}
            </Text>
          </View>

          {/* Controlled checkbox. */}
          <View class="flex-row items-center gap-3">
            <Checkbox
              checked={checked()}
              testID="fx-checkbox"
              onChange={next => checked.set(next)}
            />
            <Text testID="fx-checkbox-caption">Box: {checked()
              ? 'checked'
              : 'unchecked'}
            </Text>
          </View>

          {/* Tri-state select-all: the parent's `checked` is derived from
              three boolean children (all → true, none → false, else
              "mixed") — the documented parent pattern. Pressing the mixed
              parent resolves to `true` and fans out to every child. One
              child starts pre-checked, so the parent opens mixed. */}
          <View class="flex-col gap-2">
            <Checkbox
              checked={triState()}
              testID="fx-tristate-parent"
              accessibilityLabel="Select all"
              onChange={(next) => {
                tri1.set(next)
                tri2.set(next)
                tri3.set(next)
              }}
            />
            <View class="flex-row items-center gap-3">
              <Checkbox checked={tri1()} testID="fx-tristate-c1" accessibilityLabel="Task 1" onChange={n => tri1.set(n)} />
              <Checkbox checked={tri2()} testID="fx-tristate-c2" accessibilityLabel="Task 2" onChange={n => tri2.set(n)} />
              <Checkbox checked={tri3()} testID="fx-tristate-c3" accessibilityLabel="Task 3" onChange={n => tri3.set(n)} />
            </View>
            <Text testID="fx-tristate-caption">
              Parent: {triWord()} · Selected: {(tri1()
                ? 1
                : 0) + (tri2()
                ? 1
                : 0) + (tri3()
                ? 1
                : 0)}/3
            </Text>
          </View>

          {/* Controlled switch. */}
          <View class="flex-row items-center gap-3">
            <Switch
              checked={power()}
              testID="fx-switch"
              onChange={next => power.set(next)}
            />
            <Text testID="fx-switch-caption">Power: {power()
              ? 'on'
              : 'off'}
            </Text>
          </View>

          {/* Single-select segmented button; segments are fx-segmented-<id>. */}
          <SegmentedButton
            testID="fx-segmented"
            options={[
              { id: 'days', label: 'Days' },
              { id: 'weeks', label: 'Weeks' },
              { id: 'months', label: 'Months' },
            ]}
            value={[
              plan(),
            ]}
            onChange={next => plan.set(next[0] ?? 'days')}
          />
          <Text testID="fx-segmented-caption">Plan: {plan()}</Text>

          {/* Connected button group: single select; segments are
              fx-buttongroup-<id>. expandOnPress grows the held segment via
              a native layout spring (no lasting state after release). */}
          <ConnectedButtonGroup
            testID="fx-buttongroup"
            expandOnPress
            options={[
              {
                id: 'All',
                label: 'All',
                icon: testIcon('image'),
              },
              {
                id: 'Starred',
                label: 'Starred',
                icon: testIcon('star'),
              },
              {
                id: 'Shared',
                label: 'Shared',
                icon: testIcon('share'),
              },
            ]}
            value={group()}
            onChange={next => group.set(next)}
          />
          <Text testID="fx-buttongroup-caption">Group: {group()[0] ?? 'none'}</Text>

          {/* Split button: the leading segment counts actions, the trailing
              toggle opens the attached menu (fx-splitbutton-panel, items
              fx-splitbutton-item-<id>) whose selection echoes in the pick. */}
          <SplitButton
            testID="fx-splitbutton"
            label="Save"
            items={[
              {
                id: 'draft',
                label: 'Save as draft',
                icon: testIcon('edit'),
              },
              {
                id: 'offline',
                label: 'Save offline',
                icon: testIcon('download'),
              },
              {
                id: 'scheduled',
                label: 'Schedule save',
                icon: testIcon('event'),
              },
            ]}
            onAction={() => splitTaps.update(n => n + 1)}
            onChange={id => splitPick.set(id)}
          />
          <Text testID="fx-splitbutton-caption">
            Split: {splitTaps()} · Pick: {splitPick()}
          </Text>

          {/* Controlled text field; typed text echoes below. */}
          <TextField
            variant="outlined"
            label="Name"
            value={name()}
            testID="fx-textfield"
            onChange={({ value }) => name.set(value)}
          />
          <Text testID="fx-textfield-caption">Echo: {name()}</Text>

          {/* Radio group; rows are fx-radio-<id>. */}
          <RadioGroup
            testID="fx-radio"
            options={[
              { id: 'a', label: 'Alpha' },
              { id: 'b', label: 'Beta' },
              { id: 'c', label: 'Gamma' },
            ]}
            value={pick()}
            onChange={id => pick.set(id)}
          />
          <Text testID="fx-radio-caption">Pick: {pick()}</Text>

          {/* Input chip with both handlers: pressing the ✕ must remove
              without firing the chip's own onPress (two counters). */}
          <Chip
            variant="input"
            label="ada@example.com"
            testID="fx-chip"
            onPress={() => chipTaps.update(n => n + 1)}
            onDelete={() => removed.update(n => n + 1)}
          />
          <Text testID="fx-chip-caption">
            Chip taps: {chipTaps()} · Removed: {removed()}
          </Text>

          {/* Disabled button and switch: presses change nothing (each would
              bump its counter / flip its caption if a press leaked). */}
          <Button
            variant="filled"
            label="No tap"
            disabled={true}
            testID="fx-button-disabled"
            onPress={() => disabledTaps.update(n => n + 1)}
          />
          <Text testID="fx-button-disabled-caption">Disabled taps: {disabledTaps()}</Text>
          <View class="flex-row items-center gap-3">
            <Switch
              checked={false}
              disabled={true}
              testID="fx-switch-disabled"
              onChange={() => disabledFlips.update(n => n + 1)}
            />
            <Text testID="fx-switch-disabled-caption">Disabled flips: {disabledFlips()}</Text>
          </View>

          {/* Docked date picker A: unconstrained until the tighten knob pins
              min to 2025-08-01; the invalid/bad knobs feed it garbage to
              prove it degrades to no-selection (caption normalizes via
              parseISODate — the documented demo contract). */}
          <View class="flex-col gap-2">
            <DatePicker
              value={dateA()}
              onChange={iso => dateA.set(iso)}
              min={minA()}
              testID="fx-datepicker"
            />
            <Text testID="fx-datepicker-caption">{captionA()}</Text>
            <View class="flex-row flex-wrap gap-2">
              <Button
                variant="outlined"
                size="sm"
                label="Invalid value"
                testID="fx-datepicker-invalid"
                onPress={() => dateA.set('2023-02-29')}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Bad month"
                testID="fx-datepicker-badmonth"
                onPress={() => dateA.set('2024-13-01')}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Tighten min"
                testID="fx-datepicker-tighten"
                onPress={() => minA.set('2025-08-01')}
              />
            </View>
          </View>

          {/* Docked date picker B: hard min/max (Dec 15 2024 … Jan 15 2025).
              Days outside the window are inert; navigation clamps at the
              boundary months. Lives in its own month (2024/2025 boundary) so
              its header text never collides with picker A's. */}
          <View class="flex-col gap-2">
            <DatePicker
              value={dateB()}
              onChange={iso => dateB.set(iso)}
              min="2024-12-15"
              max="2025-01-15"
              disabledDates={['2024-12-25']}
              testID="fx-datemin"
            />
            <Text testID="fx-datemin-caption">Picked: {dateB() ?? 'none'}</Text>
          </View>
          {/* Date range picker: controlled start/end echoed in the caption;
              the preset/min/max knobs drive it from the parent side. */}
          <View class="flex-col gap-2">
            <DateRangePicker
              start={rangeStart()}
              end={rangeEnd()}
              onChange={(r) => {
                rangeStart.set(r.start)
                rangeEnd.set(r.end)
              }}
              min={rangeMin()}
              max={rangeMax()}
              testID="fx-range"
            />
            <Text testID="fx-range-caption">
              Range: {rangeStart() ?? 'none'} → {rangeEnd() ?? 'none'}
            </Text>
            <View class="flex-row flex-wrap gap-2">
              <Button
                variant="outlined"
                size="sm"
                label="Preset range"
                testID="fx-range-preset"
                onPress={() => {
                  rangeStart.set('2026-12-24')
                  rangeEnd.set('2026-12-31')
                }}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Toggle min"
                testID="fx-range-min"
                onPress={() => rangeMin.update(v => (v === undefined
                  ? '2026-11-10'
                  : undefined))}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Toggle max"
                testID="fx-range-max"
                onPress={() => rangeMax.update(v => (v === undefined
                  ? '2026-11-20'
                  : undefined))}
              />
            </View>
          </View>

          {/* Time input (standalone): committed + validity echo. The step
              knobs feed HOSTILE minuteStep values (NaN / Infinity — the
              clamp policy); the preset knob is the external controlled
              update mid-edit (buffers re-seed, validity recomputes). */}
          <View class="flex-col gap-2">
            <TimeInput
              value={timeA()}
              onChange={t => timeA.set(t)}
              onValidityChange={v => timeAValid.set(v)}
              minuteStep={timeStep()}
              testID="fx-timeinput"
            />
            <Text testID="fx-timeinput-caption">
              Time: {timeA() ?? 'none'} · Valid: {timeAValid()
                ? 'yes'
                : 'no'} · Step: {stepWord()}
            </Text>
            <View class="flex-row flex-wrap gap-2">
              <Button variant="outlined" size="sm" label="Step NaN" testID="fx-time-step-nan" onPress={() => timeStep.set(Number.NaN)} />
              <Button variant="outlined" size="sm" label="Step Inf" testID="fx-time-step-inf" onPress={() => timeStep.set(Number.POSITIVE_INFINITY)} />
              <Button variant="outlined" size="sm" label="Step default" testID="fx-time-step-default" onPress={() => timeStep.set(undefined)} />
              <Button variant="outlined" size="sm" label="Preset 09:05" testID="fx-time-preset" onPress={() => timeA.set('09:05')} />
            </View>

            {/* Disabled time input: fields and steppers inert (onChange
                would bump the counter if anything leaked). */}
            <TimeInput
              value="09:05"
              disabled={true}
              onChange={() => disabledTimeTaps.update(n => n + 1)}
              testID="fx-timedisabled"
            />
            <Text testID="fx-timedisabled-caption">Frozen time: 09:05 · {disabledTimeTaps()}</Text>
          </View>

          {/* SnackbarHost demo: the queue lives HERE (the parent owns it —
              the host only reports); these knobs drive it. See the signals
              block above for the durations' timing contract. */}
          <View class="flex-col gap-2">
            <View class="flex-row flex-wrap gap-2">
              <Button
                variant="outlined"
                size="sm"
                label="Queue A+B"
                testID="fx-snackhost-queue2"
                onPress={() =>
                  hostQueue.set([
                    { id: 'a', message: 'Alpha toast', duration: 900 },
                    { id: 'b', message: 'Beta toast', duration: 2600 },
                  ])}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Queue two"
                testID="fx-snackhost-queue-static"
                onPress={() =>
                  hostQueue.set([
                    { id: 's1', message: 'First toast', duration: 60000 },
                    { id: 's2', message: 'Second toast', duration: 60000 },
                  ])}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Queue short"
                testID="fx-snackhost-queue-short"
                onPress={() =>
                  hostQueue.set([
                    { id: 'short', message: 'Short toast', duration: 1200 },
                  ])}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Queue action"
                testID="fx-snackhost-queue-action"
                onPress={() =>
                  hostQueue.set([
                    {
                      id: 'act',
                      message: 'Uploaded',
                      actionLabel: 'Undo',
                      duration: 60000,
                    },
                  ])}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Pop front"
                testID="fx-snackhost-pop"
                onPress={() => hostQueue.update(q => q.slice(1))}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Clear queue"
                testID="fx-snackhost-clear"
                onPress={() => hostQueue.set([])}
              />
              <Button
                variant="outlined"
                size="sm"
                label="Toggle host"
                testID="fx-snackhost-toggle"
                onPress={() => hostMounted.update(s => !s)}
              />
            </View>
            <Text testID="fx-snackhost-caption">
              Host: {hostMounted()
                ? 'on'
                : 'off'} · A:{hostActions()} D:{hostDismissals()} ·
              Last: {hostLastDismiss() ?? 'none'}
            </Text>
          </View>
        </View>
      </Scroll>

      {/* Overlay triggers (with their caption echoes), outside the Scroll:
          the overlays position themselves against the app root/window. */}
      <View class="flex-row flex-wrap items-center gap-3 p-4">
        <Button
          variant="tonal"
          label="Dialog"
          testID="fx-dialog-open"
          onPress={() => dialogOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Sheet"
          testID="fx-sheet-open"
          onPress={() => sheetOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Snack"
          testID="fx-snackbar-open"
          onPress={() => snackOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Date"
          testID="fx-datedialog-open"
          onPress={() => dialogOpenD.set(true)}
        />
        <Button
          variant="tonal"
          label="Time"
          testID="fx-timedialog-open"
          onPress={() => tdialogOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Type a date"
          testID="fx-dateinput-open"
          onPress={() => dinputOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Drawer"
          testID="fx-drawer-open"
          onPress={() => drawerOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Search"
          testID="fx-searchview-open"
          onPress={() => svOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Form"
          testID="fx-formdialog-open"
          onPress={() => formOpen.set(true)}
        />
        <Button
          variant="tonal"
          label="Nested"
          testID="fx-nested-open"
          onPress={() => nestedOpen.set(true)}
        />
        {/* Feeds the dialog a garbage value while it is closed: reopening
            must seed NO draft (normalize-to-undefined policy). */}
        <Button
          variant="outlined"
          label="Bad value"
          testID="fx-datedialog-invalid"
          onPress={() => committedD.set('2023-02-29')}
        />
        {/* Rich tooltip: a LONG-PRESS trigger with a persistent action (the
            actionable official tooltip never auto-hides). The wrapper is a
            fixed 48×48 icon tile OUTSIDE the Scroll — a sizable, scroll-free
            long-press target whose absolute tooltip resolves against the
            window like the other overlays here. Its dismissal paths are the
            Undo action and Escape; a wrapper tap deliberately does NOT hide
            an actionable tooltip (fx-richtooltip-plain keeps that
            convenience for the no-action variant). */}
        <RichTooltip
          text="Photo archived. Changed your mind?"
          action={{
            label: 'Undo',
            onPress: () => rtActions.update(n => n + 1),
          }}
          testID="fx-richtooltip"
          class="h-12 w-12 items-center justify-center"
        >
          <IMAGE_ICON size={24} color={md.sys.color.onSurfaceVariant()} />
        </RichTooltip>
        {/* The plain variant: no action, explicit 600 ms autoHideMs — timed
            even though it has no action (the timer machinery of long-press
            mode), and a wrapper tap hides it early (no action to protect). */}
        <RichTooltip
          text="Plain tooltip"
          autoHideMs={600}
          testID="fx-richtooltip-plain"
          class="h-12 w-12 items-center justify-center"
        >
          <STAR_ICON size={24} color={md.sys.color.onSurfaceVariant()} />
        </RichTooltip>
        {/* The dynamic variant: BOTH `action` and `autoHideMs` read fixture
            signals, so the persistence policy flips mid-show — giving the
            action (knob) must go persistent (killing a running auto-hide
            timer), and an explicit autoHideMs (other knob) must time it
            even with an action. The component must re-read these props per
            effect run; a creation-time capture would freeze them.
            The autoHide knob sits before the anchor: the caret-less card
            opens below the anchor and extends to its right, and a knob on
            that side would be under the card. */}
        <Button
          variant="outlined"
          size="sm"
          label="Set autoHide 600"
          testID="fx-rt-dynamic-autohide"
          onPress={() => rtDynAutoHide.set(600)}
        />
        <RichTooltip
          text="Dynamic tooltip"
          action={rtDynAction()}
          autoHideMs={rtDynAutoHide()}
          testID="fx-rt-dynamic"
          class="h-12 w-12 items-center justify-center"
        >
          <FAVORITE_ICON size={24} color={md.sys.color.onSurfaceVariant()} />
        </RichTooltip>
        {/* "Give action" toggles the action on/off. It stays beside the
            anchor: the tests press it while the card is open, and its hit
            target is the icon's row, above the card. */}
        <Button
          variant="outlined"
          size="sm"
          label={rtDynHasAction()
            ? 'Take action'
            : 'Give action'}
          testID="fx-rt-dynamic-give-action"
          onPress={() => rtDynHasAction.update(v => !v)}
        />
        <View class="relative">
          <Button
            variant="outlined"
            label="Menu"
            testID="fx-menu-open"
            onPress={() => menuOpen.set(true)}
          />
          {/* align="top": the row sits near the window's bottom edge, so
              the panel hangs above the trigger to stay in view. */}
          <Menu open={menuOpen()} align="top" onDismiss={() => menuOpen.set(false)} testID="fx-menu">
            <MenuItem
              label="Choice A"
              testID="fx-menu-a"
              onPress={() => {
                choice.set('A')
                menuOpen.set(false)
              }}
            />
            <MenuItem
              label="Choice B"
              testID="fx-menu-b"
              onPress={() => {
                choice.set('B')
                menuOpen.set(false)
              }}
            />
          </Menu>
        </View>
      </View>
      <View class="flex-row flex-wrap items-center gap-3 px-4 pb-4">
        <Text testID="fx-dialog-caption">
          Confirmed: {confirmed()} · Dismissed: {dismissed()}
        </Text>
        <Text testID="fx-sheet-caption">Sheet: {sheetPick()}</Text>
        <Text testID="fx-snackbar-caption">Snack: {snackOpen()
          ? 'open'
          : 'closed'}
        </Text>
        <Text testID="fx-menu-caption">Choice: {choice()}</Text>
        <Text testID="fx-drawer-caption">Drawer: {drawerValue()}</Text>
        <Text testID="fx-searchview-caption">
          Search: {svOpen()
            ? 'open'
            : 'closed'} · Query: {svQuery() || '—'} · Submitted: {svSubmitted() || 'none'}
        </Text>
        <Text testID="fx-formdialog-caption">
          Saved: {formSaved() || '—'} · Form dismissed: {formDismissed()}
        </Text>
        <Text testID="fx-nested-caption">
          Nested: {nestedOpen()
            ? 'outer open'
            : 'outer closed'} · {nestedInnerOpen()
            ? 'inner open'
            : 'inner closed'} · Dismissed: {nestedOuterDismissed()}/{nestedInnerDismissed()}
        </Text>
        <Text testID="fx-richtooltip-caption">RT actions: {rtActions()}</Text>
        <Text testID="fx-rt-dynamic-caption">RT dyn actions: {rtDynActions()}</Text>
      </View>

      {/* Dialog: onDismiss counts as a dismissal; the card's own buttons
          close it themselves. `mb-96` lifts the card off the window's
          center so a press at the scrim testID's middle lands on the
          scrim, not on the card. */}
      <Dialog
        open={dialogOpen()}
        headline="Remove playlist?"
        onDismiss={() => {
          dismissed.update(n => n + 1)
          dialogOpen.set(false)
        }}
        confirm={{
          label: 'Remove',
          onPress: () => {
            confirmed.update(n => n + 1)
            dialogOpen.set(false)
          },
        }}
        dismiss={{
          label: 'Keep',
          onPress: () => {
            dismissed.update(n => n + 1)
            dialogOpen.set(false)
          },
        }}
        testID="fx-dialog"
        style={{ marginBottom: 384 }}
      >
        This removes the playlist from your library. This cannot be undone.
      </Dialog>

      {/* Form dialog: a TextField in the Dialog's form slot, autoFocus (the
          content remounts per open). The escape-while-editing test's
          fixture — see the signal block above. Confirm saves the typed
          name and clears the field for the next open; every close path
          that takes onDismiss bumps formDismissed (visible in the
          caption). */}
      <Dialog
        open={formOpen()}
        headline="Rename playlist"
        onDismiss={() => {
          formDismissed.update(n => n + 1)
          formOpen.set(false)
        }}
        confirm={{
          label: 'Save',
          onPress: () => {
            formSaved.set(formName())
            formName.set('')
            formOpen.set(false)
          },
        }}
        form={(
          <TextField
            variant="outlined"
            label="Name"
            value={formName()}
            onChange={({ value }) => formName.set(value)}
            autoFocus
            testID="fx-formdialog-field"
          />
        )}
        testID="fx-formdialog"
      >
        Choose a new name for the playlist.
      </Dialog>

      {/* Nested dialogs (fixture-only stacking): the outer's confirm opens
          the inner WITHOUT closing the outer, so both escape keymap
          bindings exist at once — the inner mounted later, so ITS binding
          is the "newest" and nsh runs only that one per Escape (nsh
          Keymap docs), closing the topmost dialog first; the tree order
          below (inner after outer) also draws it on top. */}
      <Dialog
        open={nestedOpen()}
        headline="Outer dialog"
        onDismiss={() => {
          nestedOuterDismissed.update(n => n + 1)
          nestedOpen.set(false)
        }}
        confirm={{
          label: 'Open inner',
          onPress: () => nestedInnerOpen.set(true),
        }}
        testID="fx-nested-outer"
      >
        Confirming opens another dialog on top of this one.
      </Dialog>
      <Dialog
        open={nestedInnerOpen()}
        headline="Inner dialog"
        onDismiss={() => {
          nestedInnerDismissed.update(n => n + 1)
          nestedInnerOpen.set(false)
        }}
        confirm={{
          label: 'Done',
          onPress: () => nestedInnerOpen.set(false),
        }}
        testID="fx-nested-inner"
      >
        Pressing Escape closes only the topmost dialog.
      </Dialog>

      {/* Bottom sheet: an item press records the pick and closes. */}
      <BottomSheet open={sheetOpen()} onDismiss={() => sheetOpen.set(false)} testID="fx-sheet">
        <Text
          class="pb-2"
          style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
        >
          Actions
        </Text>
        <Button
          variant="text"
          label="Share it"
          testID="fx-sheet-share"
          onPress={() => {
            sheetPick.set('shared')
            sheetOpen.set(false)
          }}
        />
        <Button
          variant="text"
          label="Edit it"
          testID="fx-sheet-edit"
          onPress={() => {
            sheetPick.set('edited')
            sheetOpen.set(false)
          }}
        />
      </BottomSheet>

      {/* Snackbar: a short duration so the auto-dismiss is testable. */}
      <Snackbar
        open={snackOpen()}
        message="Photo archived"
        duration={500}
        onDismiss={() => snackOpen.set(false)}
        testID="fx-snackbar"
      />

      {/* Modal navigation drawer: an item press records the destination
          (selection alone does not close it — per M3 the caller dismisses). */}
      <NavigationDrawer
        variant="modal"
        open={drawerOpen()}
        onDismiss={() => drawerOpen.set(false)}
        items={[
          {
            id: 'mail',
            label: 'Mail',
            icon: testIcon('mail'),
          },
          {
            id: 'star',
            label: 'Starred',
            icon: testIcon('star'),
          },
          {
            id: 'settings',
            label: 'Settings',
            icon: testIcon('settings'),
          },
        ]}
        value={drawerValue()}
        onChange={id => drawerValue.set(id)}
        testID="fx-drawer"
      />

      {/* Search view: the expanded search surface. Every close path (back
          arrow, Escape) funnels into onOpenChange(false); submit reports
          the query and KEEPS the view open (the caller collapses if it
          wants — here it does not, so the tests can see it stay open). */}
      <SearchView
        open={svOpen()}
        onOpenChange={o => svOpen.set(o)}
        query={svQuery()}
        onChange={({ value }) => svQuery.set(value)}
        placeholder="Search planets"
        onSubmit={q => svSubmitted.set(q)}
        results={(
          <List class="p-2">
            <ListItem
              headline="Mars"
              supporting="The red planet"
              onPress={() => svQuery.set('Mars')}
              testID="fx-searchview-item"
            />
          </List>
        )}
        testID="fx-searchview"
      />

      {/* Date dialog: draft + confirm (draft semantics inside the dialog;
            confirm commits only a draft the CURRENT min/max allow). */}
      <DatePickerDialog
        open={dialogOpenD()}
        onDismiss={() => dialogOpenD.set(false)}
        value={committedD()}
        onChange={iso => committedD.set(iso)}
        min={minD()}
        headline="Select date"
        confirm={{
          label: 'OK',
          onPress: () => dialogOpenD.set(false),
        }}
        testID="fx-datedialog"
      />

      {/* Date INPUT dialog (md.comp.date-input.modal): typed MM/DD/YYYY entry
          into the header's draft, committed through the confirm action. */}
      <DatePickerInputDialog
        open={dinputOpen()}
        onDismiss={() => dinputOpen.set(false)}
        value={committedI()}
        onChange={iso => committedI.set(iso)}
        min="2024-01-01"
        max="2030-12-31"
        disabledDates={['2026-01-12']}
        headline="Select date"
        confirm={{
          label: 'OK',
          onPress: () => dinputOpen.set(false),
        }}
        testID="fx-dateinput"
      />

      {/* Time dialog: draft + confirm, gated by the inner buffers' validity
          (confirm disables while they're invalid — the VISIBLE-BUFFER
          VALIDITY and DRAFT + CONFIRM POLICY headers in time-picker.tsx). */}
      <TimePickerDialog
        open={tdialogOpen()}
        onDismiss={() => tdialogOpen.set(false)}
        value={committedT()}
        onChange={t => committedT.set(t)}
        variant={tdialogVariant()}
        headline="Select time"
        confirm={{
          label: 'OK',
          onPress: () => tdialogOpen.set(false),
        }}
        // The headless press targets a view's centre; a centred card's
        // centre is the TimeInput (a pressable), so the scrim's centre must
        // fall OUTSIDE the card for the scrim-tap test. This fixture is a
        // test surface, not a showcase; the offset is test-only.
        style={{ marginTop: 400 }}
        testID="fx-timedialog"
      />

      {/* SnackbarHost: the controlled-queue demo, anchored like the snackbar
          above. fx-snackhost-toggle flips the WHOLE subtree off (host
          unmount test) — while off, a visible entry's timer must produce no
          further callbacks. maxVisible is the default 1, spelled out so the
          FIFO/timing tests' single-visible-entry assumption is local. */}
      <If when={hostMounted()}>
        <SnackbarHost
          queue={hostQueue()}
          onDismiss={hostDismiss}
          onAction={hostAction}
          maxVisible={1}
          testID="fx-snackhost"
        />
      </If>

      <View class="absolute left-2 top-2 z-[60]">
        <Text testID="fx-datedialog-caption">{captionD()}</Text>
        <Text testID="fx-dateinput-caption">{`Committed: ${committedI() ?? 'none'}`}</Text>
      </View>
      <View class="absolute right-2 top-2 z-[60]">
        <Button
          variant="outlined"
          size="sm"
          label="Open with changing limit"
          testID="fx-datedialog-tighten"
          onPress={() => {
            dialogOpenD.set(true)
            setTimeout(() => minD.set('2025-08-01'), 3000)
          }}
        />
      </View>
      {/* The time dialog's while-open caption and knobs: the clock flip re-seeds the
          inner input mid-edit; the seed knob changes the COMMITTED value
          behind a closed dialog (the open draft must not follow it). Both
          are raw pressable Views with focusable={false} — Button has no
          focusable prop, and these must stay out of Tab's stop cycle (the
          keyboard tests calibrate on the stops behind them). */}
      <View class="absolute left-2 top-12 z-[60]">
        <Text testID="fx-timedialog-caption">Time committed: {committedT() ?? 'none'}</Text>
      </View>
      <View class="absolute right-2 top-12 z-[60] flex-col items-end gap-2">
        <View
          role="button"
          focusable={false}
          testID="fx-timedialog-variant"
          onPress={() => tdialogVariant.update(v => (v === 12
            ? 24
            : 12))}
          class="border px-3 py-2"
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outline(),
            backgroundColor: md.sys.color.surface(),
          }}
        >
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            {tdialogVariant() === 12
              ? 'Dialog 24h'
              : 'Dialog 12h'}
          </Text>
        </View>
        <View
          role="button"
          focusable={false}
          testID="fx-timedialog-seed"
          onPress={() => committedT.set('09:05')}
          class="border px-3 py-2"
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outline(),
            backgroundColor: md.sys.color.surface(),
          }}
        >
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            Seed 09:05
          </Text>
        </View>
      </View>

      {/* Tabs, both variants, with caption echoes. Deliberately the LAST
          pressable subtree in the fixture: every enabled tab is a Tab stop
          (the tablist is a pure container, not a stop), so Shift+Tab from no
          focus lands on the inert stop after the tabs, then the last tab
          (the secondary row's Photos), and walks the rows backward — 4
          presses to the secondary Overview, 7 to the primary Albums (the
          keyboard suite's counts). */}
      <View class="flex-col gap-2 p-2">
        <Tabs
          items={[
            { id: 'albums', label: 'Albums' },
            {
              id: 'tracks',
              label: 'Tracks',
              icon: testIcon('play'),
            },
            { id: 'artists', label: 'Artists' },
          ]}
          value={tab()}
          onChange={id => tab.set(id)}
          testID="fx-tabs"
        />
        <Text testID="fx-tabs-caption">Tab: {tab()}</Text>
        <Tabs
          variant="secondary"
          items={[
            { id: 'overview', label: 'Overview' },
            { id: 'reviews', label: 'Reviews' },
            {
              id: 'photos',
              label: 'Photos',
              icon: testIcon('image'),
            },
          ]}
          value={secTab()}
          onChange={id => secTab.set(id)}
          testID="fx-tabs-sec"
        />
        <Text testID="fx-tabs-sec-caption">Section: {secTab()}</Text>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <FixtureApp />
  </BaselineTheme>
))
