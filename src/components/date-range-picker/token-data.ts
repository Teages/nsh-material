/**
 * DateRangePicker design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * Date RANGE picker — the hub ships range-selection token rows ONLY inside the modal set (md.comp.date-picker.modal.range-selection.*); the docked set (md.comp.date-picker.docked) has no range rows. APPLIED here: the modal set's shared date-grid rows (day cells, labels, today outline, weekdays, state layers) + every range-selection override (band/active-indicator, in-range label + layers, month subhead) — they govern the embedded bare grid this component renders. NOT applied: the modal SURFACE chrome (container/header/headline/supporting/divider/text-buttons — the callers own the surface; a full DateRangePickerDialog is a separate API decision, see modalSurface), the docked set, the modal year-selection and month-menu rows (no year view / dropdown in the API). The APPLIED COLOR rows are component TOKENS now: they live as references and derivations in src/components/date-range-picker/tokens.ts (comp.dateRangePicker.*; the family's own registration — the hub has no md.comp.date-range-picker namespace); this file keeps the provenance/behavior records, the non-hub engineering spacing, and the transcribed-not-applied records; the APPLIED geometry and typescale columns are component tokens now (comp.dateRangePicker.date.container / *.labelText / rangeSelection.month.subhead / weekdays.labelText). Sources resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta with evidence; deprecated rows are transcribed, never applied.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, RoleName, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface DateRangePickerTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  grid: {
    source: string
    width: number
    widthSource: string
    columns: number
    columnsSource: string
    weeks: number
    weeksSource: string
  }
  day: {
    source: string
    size: number
    sizeSource: string
    shape: CornerToken | 'full'
    shapeSource: string
    stateLayerSize: number
    stateLayerSizeSource: string
    selectedContainerNote: string
  }
  header: {
    source: string
    gap: number
    spaceBelow: number
  }
  label: {
    source: string
    typeRole: TypeRole
    typeRoleSource: string
    precedence: string
    colors: string
  }
  band: {
    $comment: string
    height: number
    heightSource: string
    shape: CornerToken | 'full'
    shapeSource: string
    shapeNote: string
    containerNote: string
  }
  todayOutline: {
    source: string
    width: number
    widthSource: string
    appliesWhen: string
  }
  stateLayers: {
    $comment: string
    precedence: string
    opacity: string
    colors: string
  }
  disabled: {
    $comment: string
    presses: string
  }
  weekdays: {
    source: string
    typeRole: TypeRole
    typeRoleSource: string
    cellSize: number
    cellSizeSource: string
  }
  subhead: {
    $comment: string
    typeRole: TypeRole
    typeRoleSource: string
    layout: string
    colorNote: string
  }
  navigation: {
    $comment: string
    prevLabel: string
    nextLabel: string
    labelSource: string
    icon: string
    bounds: string
  }
  a11y: {
    $comment: string
    roles: string
    dayLabels: string
    targets: string
    state: string
  }
  behavior: {
    rangeMachine: string
    controlled: string
    spanDecision: string
    dateMath: string
    pressFeedback: string
    motion: string
  }
  modalSurface: {
    $comment: string
    applied: boolean
    whyNotExposed: string
    rows: {
      containerColor: RoleName
      containerColorSource: string
      containerElevation: string
      containerShape: string
      containerWidth: number
      containerWidthSource: string
      containerHeight: number
      containerHeightSource: string
      headerHeight: string
      headline: string
      supportingText: string
    }
  }
  dockedSet: {
    $comment: string
    applied: boolean
    whyNotExposed: string
    keyDifferences: string
  }
  yearSelection: {
    applied: boolean
    whyNotExposed: string
    rows: string
  }
  menuRows: {
    applied: boolean
    whyNotExposed: string
    rows: string
  }
  notExposed: {
    $comment: string
    modalInputSet: string
    fullScreenPicker: string
    modeToggle: string
    swipeNavigation: string
    headlineRangeText: string
    keyboardGrid: string
  }
  androidxDelta: {
    $comment: string
    containerHeight: string
    disabledDateRows: string
    inRangeStateLayers: string
    colorAnimation: string
    setSelection: string
  }
  apiMapping: {
    none: string
  }
}

/** `date-range-picker` design data — values transcribed with their sources in the records below. */
export const DATE_RANGE_PICKER_TOKEN_DATA = {
  $comment: 'Date RANGE picker — the hub ships range-selection token rows ONLY inside the modal set (md.comp.date-picker.modal.range-selection.*); the docked set (md.comp.date-picker.docked) has no range rows. APPLIED here: the modal set\'s shared date-grid rows (day cells, labels, today outline, weekdays, state layers) + every range-selection override (band/active-indicator, in-range label + layers, month subhead) — they govern the embedded bare grid this component renders. NOT applied: the modal SURFACE chrome (container/header/headline/supporting/divider/text-buttons — the callers own the surface; a full DateRangePickerDialog is a separate API decision, see modalSurface), the docked set, the modal year-selection and month-menu rows (no year view / dropdown in the API). The APPLIED COLOR rows are component TOKENS now: they live as references and derivations in src/components/date-range-picker/tokens.ts (comp.dateRangePicker.*; the family\'s own registration — the hub has no md.comp.date-range-picker namespace); this file keeps the provenance/behavior records, the non-hub engineering spacing, and the transcribed-not-applied records; the APPLIED geometry and typescale columns are component tokens now (comp.dateRangePicker.date.container / *.labelText / rangeSelection.month.subhead / weekdays.labelText). Sources resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta with evidence; deprecated rows are transcribed, never applied.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/date-pickers/specs.md (2026-05-18 snapshot) — token sets md.comp.date-picker.docked (96 rows), md.comp.date-picker.modal (111 rows incl. the range-selection overrides), md.comp.date-input.modal (22 rows, not a range surface); guidelines.md (Date range selection: \'tap the start and end dates on the calendar\'; Selection: \'start and end dates are selected, while dates in-between appear connected with a subtle highlight\'); accessibility.md (48x48dp targets, the labeling table: prev/next = Button, weekdays = Column header, month grid = Grid; screen-reader verbalization of the complete date); overview.md (variant taxonomy)',
    androidx: 'androidx-material3 tokens/DatePickerModalTokens.kt (per-file VERSION header v0_210; the range rows: RangeSelectionActiveIndicator*, RangeSelectionContainer*, SelectionDateInRange*, RangeSelectionHeader*, RangeSelectionMonthSubhead*) + DatePicker.kt (defaultDatePickerColors: day/disabled/selected/today/in-range color defaults; dayContentColor precedence selected > inRange > today > enabled; the Day Surface: corner-full shape, border only when today && !selected, Role.Button; dayContentDescription: start/end/in-range + \', today\') + DateRangePicker.kt (DateRangePickerState.setSelection: start <= end enforced, an end without a start clears both)',
  },
  grid: {
    source: 'DERIVED from md.comp.date-picker.modal.date.container.* + the fixed 6-week layout house convention',
    width: 280,
    widthSource: 'DERIVATION: 7 columns x date.container.width 40dp = 280 — the bare grid carries no modal container of its own (the 360dp modal container belongs to the not-applied surface chrome, see modalSurface); the legacy 280px grid equals the same 7x40 content width',
    columns: 7,
    columnsSource: 'house convention (the legacy grid; a calendar week) — neither source tokenizes the column count',
    weeks: 6,
    weeksSource: 'house convention kept from the legacy grid (a constant 42-slot grid so the height never jumps between months); neither source tokenizes the shown-week count',
  },
  day: {
    source: 'md.comp.date-picker.modal.date.* rows; androidx DatePickerModalTokens DateContainer*/DateStateLayer* + DatePicker.kt Day',
    size: 40,
    sizeSource: 'md.comp.date-picker.modal.date.container.width = date.container.height = 40dp; androidx DateContainerWidth/Height = 40.0.dp — the legacy 40pt cell agrees; (the docked set\'s 48dp cell belongs to the not-applied docked surface)',
    shape: 'full',
    shapeSource: 'md.comp.date-picker.modal.date.container.shape = md.sys.shape.corner.full; androidx DateContainerShape = CornerFull — the endpoint day is a 40dp circle; band (in-range) cells render the band as their FULL-BLEED SQUARE cell instead (see band.shapeNote)',
    stateLayerSize: 40,
    stateLayerSizeSource: 'md.comp.date-picker.modal.date.state-layer.width = height = 40dp, state-layer.shape = corner-full; androidx DateStateLayerWidth/Height/Shape — the press host is the 40dp cell itself (corner-full clipping except on band cells, band.shapeNote)',
    selectedContainerNote: 'the endpoint circle\'s fill (its label is onPrimary) is the comp.dateRangePicker.date.selected.container.color token — androidx DateSelectedContainerColor = Primary',
  },
  header: {
    source: 'HOUSE CONTINUITY, not a token row: the embedded header\'s spacing rides the legacy gap-1/pb-1 (the hub\'s 128dp range header belongs to the not-applied modalSurface chrome); kept numeric here so the renderer stays data-driven',
    gap: 4,
    spaceBelow: 4,
  },
  label: {
    source: 'md.comp.date-picker.modal.date.label-text.* + the in-range override; androidx DatePicker.kt dayContentColor/dayContainerColor precedence',
    typeRole: 'bodyLarge',
    typeRoleSource: 'md.comp.date-picker.modal.date.label-text.type = md.sys.typescale.body-large; androidx DateLabelTextFont = BodyLarge — the prior-build change records the legacy body-medium day numbers',
    precedence: 'androidx dayContentColor order applied: selected > inRange > today > enabled > disabled — a day that is today AND in-range takes the in-range label; a selected day never shows the today outline (androidx Day: border only when today && !selected)',
    colors: 'the per-state labels are the comp.dateRangePicker.date.<unselected|selected|today|inRange>.labelText.color tokens (androidx dayContentColor order: selected > inRange > today > enabled; the prior-build change records the legacy on-primary-container band text)',
  },
  band: {
    $comment: 'The hub\'s range-selection \'active indicator\': the subtle highlight connecting the dates between the endpoints (guidelines Selection). It is ONE band spanning the range; this component renders it PER-CELL (each in-range day paints its own full-bleed cell) — the documented approximation.',
    height: 40,
    heightSource: 'md.comp.date-picker.modal.range-selection.active-indicator.container.height = 40dp; androidx RangeSelectionActiveIndicatorContainerHeight = 40.0.dp (= the day cell height)',
    shape: 'full',
    shapeSource: 'md.comp.date-picker.modal.range-selection.active-indicator.container.shape = md.sys.shape.corner.full; androidx RangeSelectionActiveIndicatorContainerShape = CornerFull',
    shapeNote: 'APPROXIMATION: the corner-full band shape rounds the band\'s ENDS (radius 20 at 40dp height) — under per-cell rendering those ends sit exactly under the endpoint circles (a band exists only when both endpoints are set), so the applied per-cell band is the cells\' full-bleed SQUARE (androidx draws the same rectangle between the endpoints and lets the selected circles cover the ends); band cells clip square (borderRadius 0), so their ink/state layer is square too — the only place a day cell\'s press host is not corner-full',
    containerNote: 'the band fill is the comp.dateRangePicker.rangeSelection.activeIndicator.container.color token (secondary-container; androidx RangeSelectionActiveIndicatorContainerColor agrees — the prior-build change records the legacy primaryContainer band)',
  },
  todayOutline: {
    source: 'md.comp.date-picker.modal.date.today.container.outline.*; androidx DatePicker.kt Day border — the outline COLOR is the comp.dateRangePicker.date.today.container.outline.color token (androidx DateTodayContainerOutlineColor = Primary)',
    width: 1,
    widthSource: 'md.comp.date-picker.modal.date.today.container.outline.width = 1dp; androidx DateTodayContainerOutlineWidth = 1.0.dp',
    appliesWhen: 'androidx Day verbatim: border drawn when today && !selected — REGARDLESS of enabled or in-range, so a band cell that is today keeps the primary ring (the prior-build change records the legacy enabled-plain-days-only ring)',
  },
  stateLayers: {
    $comment: 'Pressed feedback is the Material ink ripple (single strategy, ./ripple header): Android draws the native android.ripple, every other platform the ported ink — the color below at the pressed alpha. Hover/focus are flat state layers ON the cell element (stateLayerBackground): a pre-blended composite on the opaque containers (selected/band), the layer color at alpha on the transparent ones. The legacy build\'s absolute OVERLAY CHILDREN for hover/focus/active are gone (banned mechanism, CONVENTIONS L3).',
    precedence: 'the label precedence drives the layer: selected > inRange > today > unselected (androidx dayContentColor order — the layers follow each cell\'s content role)',
    opacity: 'md.sys.state.(hover|focus|pressed).state-layer-opacity = 0.08/0.1/0.1 (sys.json state) — the prior-build change records the legacy 8/12/12 rates',
    colors: 'the per-state layers are the comp.dateRangePicker.date.<state>.<state>.stateLayer.color tokens — unselected on-surface-variant, selected on-primary, today primary, in-range on-primary-container (the hub\'s range-selection in-range rows; the \'.opcaity\' duplicates are quoted in the old ledger (git history); androidx tokenizes no per-state in-range layers — androidxDelta.inRangeStateLayers). the prior-build change records the legacy on-surface layers',
  },
  disabled: {
    $comment: 'Neither date set defines disabled DATE rows (the docked set\'s disabled rows belong to its menu button). The applied treatment is androidx\'s concrete fallback (DatePicker.kt defaultDatePickerColors) — the checkbox/radio/fab-menu precedent of applying androidx where the hub is silent. The applied colors are the comp.dateRangePicker.date.disabled.<labelText.color|selectedContainer|selectedContent> derivations (on-surface @0.38 / primary @0.38 / on-primary @0.38): androidx disabledDayContentColor = DateUnselectedLabelTextColor.copy(alpha = DisabledAlpha 0.38f) with the in-source note \'TODO: Using DisabledAlpha as there are no token values for the disabled states\'; a committed endpoint that constraints later disable keeps its primary circle at 38% (legacy kept selected cells at full alpha — the prior-build change); disabled in-range BAND cells keep the full-alpha band (androidx draws the band outside the Day surface, no disabled row exists in either source — recorded, not merged).',
    presses: 'a disabled day cannot become an endpoint: disabled + onPress undefined (the fixture-datedialog machine); constraints gate NEW presses, never committed state (the range may still span disabled/out-of-range days — house DECISION, pinned by the root components.test boundary suite)',
  },
  weekdays: {
    source: 'md.comp.date-picker.modal.weekdays.label-text.*; androidx WeekdaysLabel* — the label COLOR is the comp.dateRangePicker.weekdays.labelText.color token (androidx WeekdaysLabelTextColor = OnSurface)',
    typeRole: 'bodyLarge',
    typeRoleSource: 'md.comp.date-picker.modal.weekdays.label-text.type = md.sys.typescale.body-large; androidx WeekdaysLabelTextFont = BodyLarge — the prior-build change records the legacy label-medium letters',
    cellSize: 40,
    cellSizeSource: 'house convention: the header cells square up to the day grid (7 x 40 = the grid width); neither source tokenizes a weekday row height',
  },
  subhead: {
    $comment: 'The month label row of the range grid — the hub\'s range-selection \'month subhead\' (the \'Month label\' anatomy element).',
    typeRole: 'titleSmall',
    typeRoleSource: 'md.comp.date-picker.modal.range-selection.month.subhead.type = md.sys.typescale.title-small; androidx RangeSelectionMonthSubheadFont = TitleSmall',
    layout: 'the subhead flexes full-width with the two chevron IconButtons to its right (header.gap/spaceBelow carry the numeric house values); neither source tokenizes the embedded header\'s spacing',
    colorNote: 'the label color is the comp.dateRangePicker.rangeSelection.month.subhead.color token (on-surface-variant; androidx RangeSelectionMonthSubheadColor = OnSurfaceVariant — the prior-build change records the legacy title-medium/on-surface)',
  },
  navigation: {
    $comment: 'The previous/next month chevrons — the anatomy\'s Icon buttons (\'Previous/next month buttons\'). Hosted as IconButton variant \'standard\' so the press machinery/ink is the icon-button token set\'s own (hub labeling table: role Button, labeled).',
    prevLabel: 'Previous month',
    nextLabel: 'Next month',
    labelSource: 'legacy accessibilityLabel kept (the hub labeling table requires the \'{label}\' Button pattern but publishes no string)',
    icon: 'an arrow-back / arrow-forward Icon ELEMENT at 20 (the legacy size kept — the icon-button small token would render 24; no chevron-size row exists in either date set)',
    bounds: 'min/max clamp the navigable months: prev/next disable at the boundary months (house contract — androidx clamps displayedMonthMillis into yearRange instead of disabling)',
  },
  a11y: {
    $comment: 'hub accessibility.md + androidx dayContentDescription/Day semantics.',
    roles: 'the grid carries role \'grid\', week rows \'row\', weekday cells \'columnheader\' labeled with the full weekday name, enabled days \'button\' (hub labeling table: \'Days of the week | Column header\', \'Month grid | Grid\', \'Previous / next month | Button\'); blank slots are role \'none\'',
    dayLabels: 'the complete date (\'June 15, 2025\' — hub: \'screen readers will state the full day, month, date, and year\') + the range role hint (\'start of selected range\' / \'end of selected range\' / \'in selected range\'; both endpoints on one day: \'selected range start and end\' — the legacy wording kept; androidx picks only the first of its start/end/in-range branches) + \', today\' appended after any hint (androidx dayContentDescription appends DatePickerTodayDescription to every description; an unselected today labels as the date + \', today\')',
    targets: '48dp minimum (hub accessibility: \'Interactive targets for all elements meet Material\'s 48x48dp minimum touch target requirement\'): the 40dp day cells lift VERTICALLY only (hitSlop top/bottom 4 — hitSlopForTarget(40,40)); a symmetric slop would push a cell\'s target into its flush left/right neighbors — the connected-segmented-button vertical-only ruling',
    state: 'each day reports accessibilityState {selected, disabled} unconditionally (the legacy contract kept; the root boundary suite rides it)',
  },
  behavior: {
    rangeMachine: 'house contract, pinned by the root components.test boundary suite (not re-pinned here): no start -> press = start; start without end -> earlier press restarts, later press completes, same day clears; complete -> press = fresh start. androidx DateRangePickerState.setSelection agrees at the STATE level (start <= end enforced; an end without a start clears both) — the machine can never emit start > end or an end without a start',
    controlled: 'start/end in, onChange out; navigating months never touches the selection; external updates re-anchor the shown month on the range end (else start, else today), clamped into [min, max]',
    spanDecision: 'a committed range MAY SPAN disabled or out-of-range days — the band is geometric and does not re-validate the days it covers; endpoints are validated at press time (the legacy DECISION, unchanged)',
    dateMath: 'the strict date layer (parse/normalize/leap/month-index/selection checks, en-US names, the March 14, 2024 long format, startWeekday 0|1 convention) lives in ./calendar and is IMPORTED — the DATE SEMANTICS header of ./calendar applies verbatim',
    pressFeedback: 'single ripple strategy (stateLayers.$comment): per-cell ink (Android native android.ripple at the pressed alpha of the cell\'s layer color; ported ink elsewhere, clipped by the cell\'s own frame); no state-layer overlay children anywhere',
    motion: 'cell container/label colors transition on the defaultEffects spring approximation (androidx animates day content colors on MotionSchemeKeyTokens.DefaultEffects — delta recorded in androidxDelta.colorAnimation; the band cell skips the animation exactly as androidx\'s dayContentColor does for in-range days) — CSS transitionProperty backgroundColor over springTransition(defaultEffects); no enter/exit or month-page motion exists in either source (none in the legacy build either)',
  },
  modalSurface: {
    $comment: 'The modal date-picker SURFACE chrome around the grid (md.comp.date-picker.modal container/header rows + the range-selection container/header overrides) — transcribed for the record, NOT applied: this component is the EMBEDDED bare grid (callers own the surface — the showcase and the root fixture wrap it in their own card); a full DateRangePickerDialog surface is a separate API decision.',
    applied: false,
    whyNotExposed: 'no dialog/chrome in the backward-compatible API (the legacy component renders a transparent 280px grid); the range container overrides (level0 elevation, none shape) and the 128dp range header with a title-large headline only make sense on a self-drawn surface',
    rows: {
      containerColor: 'surfaceContainerHigh',
      containerColorSource: 'md.comp.date-picker.modal.container.color; androidx ContainerColor',
      containerElevation: 'level3 base -> level0 under range-selection (md.comp.date-picker.modal.container.elevation / range-selection.container.elevation; androidx ContainerElevation Level3 / RangeSelectionContainerElevation Level0)',
      containerShape: 'extraLarge base -> none under range-selection (modal.container.shape / range-selection.container.shape; androidx CornerExtraLarge / CornerNone)',
      containerWidth: 360,
      containerWidthSource: 'md.comp.date-picker.modal.container.width = 360dp; androidx ContainerWidth = 360.0.dp',
      containerHeight: 524,
      containerHeightSource: 'md.comp.date-picker.modal.container.height = 524dp — CONFLICT with androidx ContainerHeight = 568.0.dp resolved for the HUB (androidxDelta.containerHeight); recorded-not-applied either way',
      headerHeight: '120dp base -> 128dp under range-selection (modal.header.container.height / range-selection.header.container.height; androidx HeaderContainerHeight 120 / RangeSelectionHeaderContainerHeight 128)',
      headline: 'headline-large on-surface-variant base -> title-large under range-selection (modal.header.headline.*; androidx HeaderHeadline* / RangeSelectionHeaderHeadlineFont TitleLarge)',
      supportingText: 'label-large on-surface-variant (modal.header.supporting-text.*; androidx HeaderSupportingText*)',
    },
  },
  dockedSet: {
    $comment: 'md.comp.date-picker.docked (96 rows) — the docked SINGLE-date surface (360x456 container, 64dp header, month/year menu buttons, 48dp date cells). Transcribed-not-applied as a set: it defines NO range rows, and this component is not the docked surface (a docked range entry point would be a text-field dropdown hosting this grid — notExposed).',
    applied: false,
    whyNotExposed: 'no docked surface in the API; where the docked set overlaps the grid (48dp cells, docked weekday rows) the modal range data wins because it is the only set that defines the range appearance',
    keyDifferences: 'date.container 48x48 (vs modal 40); container 360x456 shape large elevation level3; header 64dp with menu buttons (18dp icons, label-large on-surface-variant); menu.list-item rows (surface-variant selected fill) for the month/year dropdowns',
  },
  yearSelection: {
    applied: false,
    whyNotExposed: 'no year view in the API (the grid navigates by chevrons only); the modal year rows (72x36 year cells, primary selected fill, on-surface-variant unselected labels, body-large) are recorded for a future year-picker wave',
    rows: 'md.comp.date-picker.modal.year-selection.*; androidx SelectionYear* (SelectedContainer Primary, SelectedLabel OnPrimary, UnselectedLabel OnSurfaceVariant, 72x36, state layer 72x36 corner-full)',
  },
  menuRows: {
    applied: false,
    whyNotExposed: 'the docked set\'s month/year dropdown menu rows (md.comp.date-picker.docked.menu.*) belong to the not-applied docked surface; the dropdown itself would ride the rebuilt ./menu tokens',
    rows: 'list-item 48dp, label body-large on-surface, selected container surface-variant + leading icon 24 on-surface, state layers on-surface',
  },
  notExposed: {
    $comment: 'official data or behaviors with no slot in the backward-compatible API — exposing them is a separate API decision.',
    modalInputSet: 'md.comp.date-input.modal (22 rows, 328x512, headline/supporting label rows) — the manual-entry modal surface; the range INPUT twin (androidx DateRangeInput.kt) is out of scope for this component',
    fullScreenPicker: 'the guidelines\' \'Full-screen date picker\' anatomy (compact-window recommendation, save/close affordances, 14 elements incl. \'Selected date range start date\' and \'Month label\') — NO token set exists for it in the snapshot (the specs page publishes only docked/modal/modal-input); nothing to transcribe',
    modeToggle: 'androidx DateRangePicker showModeToggle (the calendar<->input edit-icon switch, DatePickerModeTogglePadding) — no input mode in the API',
    swipeNavigation: 'guidelines: \'To navigate across months, swipe horizontally\' (modal) / \'scroll vertically\' — the embedded grid navigates by chevrons only (the legacy contract; no pager primitive)',
    headlineRangeText: 'the modal range header shows the selected range as its headline (androidx DateRangePicker headline: \'$startHeadlineDescription, $endHeadlineDescription\') — belongs to the not-applied surface chrome',
    keyboardGrid: 'hub keyboard table (Enter commits, Page up/down month, Home/End first day, Shift+Page year) — the framework\'s focus machinery, recorded like the dialog/menu notExposed keyboard rows',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence recorded. The two sources AGREE on every applied grid row (40dp corner-full cells, body-large labels, the selected/in-range/today/unselected color rows, today outline 1dp primary, secondary-container band, title-small on-surface-variant subhead) — the entries below are the differences found.',
    containerHeight: 'androidx DatePickerModalTokens.ContainerHeight = 568dp vs the hub\'s modal.container.height = 524dp — hub applied (the row is recorded-not-applied with the modal chrome either way)',
    disabledDateRows: 'hub defines NO disabled date rows; androidx derives them from DateUnselectedLabelTextColor/DateSelectedContainerColor at DisabledAlpha with the in-source TODO \'no token values for the disabled states\' — applied as the concrete evidence (the comp.dateRangePicker.date.disabled.* derivations in src/components/date-range-picker/tokens.ts)',
    inRangeStateLayers: 'androidx tokenizes no per-state in-range state layers (its Day Surface rides the default ripple); the hub\'s range-selection.date.in-range.(hover|focus|pressed).state-layer rows are applied verbatim',
    colorAnimation: 'androidx animates day content colors on MotionSchemeKeyTokens.DefaultEffects and SKIPS the animation for in-range days (dayContentColor); the CSS transition cannot branch per cell the same way — every cell carries the same defaultEffects transition (the band cell\'s colors do not change while banded, so the skip is immaterial in practice)',
    setSelection: 'androidx setSelection THROWS on start > end / end-without-start at the state API; the controlled prop contract here normalizes instead (the machine never emits such pairs; garbage strings parse to undefined) — no behavioral difference reachable through onChange',
  },
  apiMapping: {
    none: 'no spec-forced API change: the hub/androidx range anatomy is fully expressible through the existing props (start/end/onChange/min/max/disabledDates/startWeekday/testID/class/style); everything the sources publish beyond it (surface chrome, year view, dropdown menus, input mode, swipe/keyboard navigation) is transcribed-not-applied above',
  },
} satisfies DateRangePickerTokenData
