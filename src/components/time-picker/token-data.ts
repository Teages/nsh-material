/**
 * TimePicker design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * The time-picker PROVENANCE + non-hub engineering records. The hub rows (colors, TYPOGRAPHY rows, SHAPE/ELEVATION rows and the rendered geometry) are component tokens in src/components/time-picker/tokens.ts under TWO independent registration namespaces — timePicker (md.comp.time-picker, the DIAL set, 99 rows) and timeInput (md.comp.time-input, the text-entry set, 75 rows) — matching the text-field precedent. The renderer reads those trees; this file keeps the rows neither hub set publishes (24dp card padding, androidx layout gaps/radii/ring split/minute-tick ratios, the vibrant/uncontained/TimeScroll AndroidX extensions) and every provenance/delta/notExposed record. Sources resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta with evidence; deprecated rows are transcribed, never applied.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, ElevationLevel, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface TimePickerTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    input: string
    dial: string
  }
  apiMapping: {
    '$comment': string
    'TimeInput': string
    'variant': string
    'label': string
    'supportingText': string
    'minuteStep+steppers': string
    'TimePickerDialog': string
    'TimePicker': string
    'SwitchableTimePicker': string
    'TimeScroll': string
  }
  container: {
    $comment: string
    realizedBy: string
    elevation: ElevationLevel
    elevationSource: string
    shape: CornerToken | 'full'
    shapeSource: string
    padding: number
    paddingSource: string
  }
  headline: {
    $comment: string
    typeRole: TypeRole
    typeRoleSource: string
  }
  field: {
    source: string
    container: {
      width: number
      widthSource: string
      height: number
      heightSource: string
      shape: CornerToken | 'full'
      shapeSource: string
    }
    label: {
      typeRole: TypeRole
      typeRoleSource: string
    }
    focus: {
      outlineWidth: number
      outlineWidthSource: string
      rendering: string
    }
    pressedNote: string
  }
  separator: {
    $comment: string
    width: number
    widthSource: string
    typeRole: TypeRole
    typeRoleSource: string
    a11y: string
  }
  periodSelector: {
    $comment: string
    container: {
      width: number
      widthSource: string
      height: number
      heightSource: string
      shape: CornerToken | 'full'
      shapeSource: string
    }
    outline: {
      width: number
      widthSource: string
    }
    label: {
      typeRole: TypeRole
      typeRoleSource: string
    }
    startGap: number
    startGapSource: string
    a11y: string
  }
  supportingText: {
    $comment: string
    typeRole: TypeRole
    typeRoleSource: string
    topGap: number
    topGapSource: string
  }
  dialog: {
    $comment: string
    title: {
      typeRole: TypeRole
      source: string
    }
    contentPadding: number
    contentPaddingSource: string
    titleTop: number
    titleTopSource: string
    actionsBottom: number
    actionsBottomSource: string
    actionsGap: number
    actionsGapSource: string
  }
  disabled: {
    $comment: string
    source: string
    contentOpacity: number
    outlineOpacity: number
  }
  behavior: {
    pressFeedback: string
    focusModel: string
    editingPolicy: string
    steppers: string
    quickPicks: string
    draftAndConfirm: string
    motion: string
    targets: string
    dialGestures: string
    dialPhase: string
    scrollGesture: string
  }
  dial: {
    $comment: string
    applied: boolean
    container: {
      elevation: ElevationLevel
      elevationSource: string
      shape: CornerToken | 'full'
      shapeSource: string
      padding: number
      paddingSource: string
    }
    clockDial: {
      shape: CornerToken | 'full'
      shapeSource: string
      size: number
      sizeSource: string
      labelTypeRole: TypeRole
      labelTypeRoleSource: string
      outerRadius: number
      outerRadiusSource: string
      innerRadius: number
      innerRadiusSource: string
      ringSplit: number
      ringSplitSource: string
      selector: {
        handle: {
          shape: CornerToken | 'full'
          size: number
        }
        handleSource: string
        center: {
          shape: CornerToken | 'full'
          size: number
        }
        centerSource: string
        track: {
          width: number
        }
        trackSource: string
        geometrySource: string
      }
      minuteTick: {
        count: number
        size: number
        minorRadius: number
        majorRadius: number
        majorEvery: number
        source: string
      }
    }
    timeSelector: {
      $comment: string
      shape: CornerToken | 'full'
      shapeSource: string
      width: number
      widthSource: string
      width24hVertical: number
      width24hVerticalSource: string
      height: number
      heightSource: string
      labelTypeRole: TypeRole
      labelTypeRoleSource: string
      separator: {
        typeRole: TypeRole
        width: number
      }
      separatorSource: string
    }
    periodSelector: {
      $comment: string
      shape: CornerToken | 'full'
      outline: {
        width: number
      }
      outlineSource: string
      verticalWidth: number
      verticalWidthSource: string
      verticalHeight: number
      verticalHeightSource: string
      horizontalWidth: number
      horizontalHeight: number
      horizontalSource: string
      labelTypeRole: TypeRole
      labelTypeRoleSource: string
      startGap: number
      startGapSource: string
    }
    headline: {
      typeRole: TypeRole
      typeRoleSource: string
    }
    vertical: {
      $comment: string
      displayToDial: number
      displayToDialSource: string
      bottomMargin: number
      bottomMarginSource: string
    }
    periodAnatomy: {
      decision: string
      hourRingSplit: string
    }
    a11yNote: string
  }
  vibrant: {
    $comment: string
    geometry: {
      fieldWidth: number
      fieldWidthPortrait24h: number
      fieldHeight: number
      separatorWidth: number
      periodSelectorWidth: number
      periodSelectorHeight: number
      periodSelectorHorizontalHeight: number
      periodTogglePadding: number
      periodToggleLargePadding: number
      verticalGap: number
      horizontalGap: number
      uncontainedFieldHeight: number
      uncontainedToggleHeight: number
      scrollItemHeight: number
      dialBottomMargin: number
      shape: CornerToken | 'full'
      periodSelectorShape: CornerToken | 'full'
      source: string
    }
  }
  uncontained: {
    $comment: string
    deltas: {
      containerColor: null
      containerElevation: null
      containerShape: null
      containerPadding: number
      fieldHeight: number
      toggleHeight: number
      scrollItemHeight: number
      note: string
    }
    source: string
  }
  timeScroll: {
    $comment: string
    fieldWidth: number
    fieldHeight: number
    fieldHeightUncontained: number
    itemHeight: number
    itemHeightUncontained: number
    separatorWidth: number
    labelTypeRole: TypeRole
    source: string
  }
  notExposed: {
    $comment: string
    horizontalPeriodSelector: string
    horizontalLayout: string
    vibrantDialog: string
    inlineDialInput: string
    scrollFieldMomentum: string
    seconds: string
    focusIndicator: string
    liveRegion: string
    sideInset: string
  }
  androidxDelta: {
    $comment: string
    dialogWrapperTokens: string
    supportingTextError: string
    separatorOffsetY: string
    togglePaddingFlag: string
    fieldHeightVariants: string
    textColorSource: string
    dialHourZero: string
    dialRingLabels: string
    hourToMinuteAdvance: string
    tapVsDragQuantization: string
    dialPeriodSelector: string
  }
}

/** `time-picker` design data — values transcribed with their sources in the records below. */
export const TIME_PICKER_TOKEN_DATA = {
  $comment: 'The time-picker PROVENANCE + non-hub engineering records. The hub rows (colors, TYPOGRAPHY rows, SHAPE/ELEVATION rows and the rendered geometry) are component tokens in src/components/time-picker/tokens.ts under TWO independent registration namespaces — timePicker (md.comp.time-picker, the DIAL set, 99 rows) and timeInput (md.comp.time-input, the text-entry set, 75 rows) — matching the text-field precedent. The renderer reads those trees; this file keeps the rows neither hub set publishes (24dp card padding, androidx layout gaps/radii/ring split/minute-tick ratios, the vibrant/uncontained/TimeScroll AndroidX extensions) and every provenance/delta/notExposed record. Sources resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta with evidence; deprecated rows are transcribed, never applied.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/time-pickers/specs.md (2026-02-05, snapshot 2026-05-21) — token sets md.comp.time-picker (dial, 99 rows) + md.comp.time-input (75 rows); the \'Time picker input\' measurements table; the dial vertical/horizontal measurement tables; guidelines.md (input picker usage, dial↔input toggle, container/scrim placement, appearing & disappearing, scrolling, adaptive/density); accessibility.md (input-selector labeling table, targets, keyboard); overview.md',
    androidx: 'androidx-material3 TimePicker.kt + TimePickerDialog.kt + tokens/TimePickerTokens.kt + tokens/TimeInputTokens.kt (per-file VERSION header v0_210) — TimeInputImpl (field row layout, DisplaySeparator, VerticalPeriodToggle placement), SupportingText (error color + live region), the private layout constants (DisplaySeparatorWidth 24dp, SupportLabelTop 7dp, PeriodTogglePaddingOld 12dp), TimePickerDialogLayout/TimePickerCustomLayout (title top 24, actions bottom 24, actions spaced 8, content padding 24), TimePickerDialogDefaults (dialog shape/color = DialogTokens)',
  },
  naming: {
    $comment: 'The hub names two time-picker variants: \'Time picker - Dial\' (md.comp.time-picker) and \'Time picker - Input\' (md.comp.time-input). They are TWO independent component-token namespaces: TIME_PICKER_TOKEN_NAME = \'timePicker\' (the DIAL set) and TIME_INPUT_TOKEN_NAME = \'timeInput\' (the text-entry set). The component API maps to them as follows: TimeInput = the input field group (timeInput), TimePicker/SwitchableTimePicker/TimeScroll = the dial surfaces (timePicker), TimePickerDialog = the input set\'s card wrapper (timeInput.dialog.*) around either surface.',
    input: 'md.comp.time-input — the text-entry picker: container / headline / time-input-field pair with separator / period selector / supporting text (the applied set)',
    dial: 'md.comp.time-picker — the clock-dial picker: clock dial, dial selector (handle/center/track), time selector display cards + the vertical period toggle in the display row (see the applied `dial` block)',
  },
  apiMapping: {
    '$comment': 'How the legacy public API maps onto the hub anatomy (the API stays a backward-compatible superset — library.tsx, the library suites, inputs.tsx and index.ts keep compiling and behaving).',
    'TimeInput': 'the md.comp.time-input FIELD GROUP: the hh/mm field pair + separator + the 12h period selector. The set\'s own container rows (surface-container-high @ level3 @ extra-large) are the MODAL card\'s rows — the hub\'s input picker is always the dialog context (guidelines: \'displayed in dialogs\'; the anatomy includes the scrim) — so they are realized by TimePickerDialog\'s card; the standalone field group stays chromeless exactly as the legacy build rendered it (a card chrome around a bare page field has no hub anatomy). See container.realizedBy.',
    'variant': '24 = the 24-hour input (no period selector — hub guidelines: \'For people using a 24-hour clock, the AM/PM selector shouldn\'t appear\'); 12 = the 12-hour input + the period selector',
    'label': 'the headline row (label-medium on-surface-variant) — the official input\'s optional caption above the fields; no visible label by default per the legacy contract',
    'supportingText': 'the supporting-text row (body-small on-surface-variant); while the visible buffers are invalid it is replaced by the range hint in the androidx error color',
    'minuteStep+steppers': 'LEGACY ADDITIONS, not official rows: the +/- minute steppers (androidx has no stepper in the input mode). Kept for compatibility; recorded in behavior.steppers.',
    'TimePickerDialog': 'the modal input picker: the md.comp.dialog wrapper token set (see ../dialog/tokens.json — androidx\'s TimePickerDialogDefaults resolves the SAME DialogTokens) around the draft + the md.comp.time-input field group. The draft line, quick-pick chips and the steppers are legacy additions inside the official anatomy. mode=\'dial\' hosts the TimePicker dial in the same card; mode=\'input\' stays the default, so every existing call site and test id is unchanged.',
    'TimePicker': 'the md.comp.time-picker DIAL picker: container card (surface-container-high @ level3 @ extra-large, 24dp padding) holding the display row (hour/minute time selectors + the 12h vertical period toggle), the 256dp clock face and the selector handle. contained={false} drops the card rows (the `uncontained` block); vibrant applies the Expressive color/metric set (the `vibrant` block).',
    'SwitchableTimePicker': 'androidx\'s TimePicker + display-mode toggle: one component hosting EITHER the dial or the time input with a keyboard/clock IconButton swapping them (hub guidelines \'Toggle between dial & input\'; accessibility \'The input selector should be accessible from the dial selector via the keyboard icon\'). The value and the dial phase survive the swap.',
    'TimeScroll': 'androidx TimeScroll: two drag-scrolling hour/minute fields (the `timeScroll` block). Always the vibrant style; contained={false} by default (the uncontained overload is the one that takes a toggle).',
  },
  container: {
    $comment: 'The md.comp.time-input container rows. realizedBy: the dialog card (apiMapping.TimeInput) — the standalone TimeInput does not paint them.',
    realizedBy: 'TimePickerDialog card. The hub \'Time picker input\' measurements give the container \'Width/Height | Dynamic\' + 24dp paddings — the modal card sizes to its content between the dialog width bounds and pads 24dp; androidx realizes the modal chrome through DialogTokens (TimePickerDialogDefaults.shape/containerColor = DialogTokens.ContainerShape/ContainerColor) with the custom layout\'s 24dp content padding (androidxDelta.dialogWrapperTokens).',
    elevation: 'level3',
    elevationSource: 'md.comp.time-input.container.elevation = md.sys.elevation.level3; androidx TimeInputTokens.ContainerElevation = ElevationTokens.Level3 — applied as the elevationStyle box-shadow on the dialog card (the tonal color row carries the tint; the deprecated surface-tint row stays unapplied)',
    shape: 'extraLarge',
    shapeSource: 'md.comp.time-input.container.shape = md.sys.shape.corner.extra-large; androidx TimeInputTokens.ContainerShape = CornerExtraLarge (= the dialog set\'s 28dp card)',
    padding: 24,
    paddingSource: 'measurements \'Top/bottom padding | 24dp\' / \'Left/right padding | 24dp\'; androidx TimePickerCustomLayout contentPadding = 24.dp',
  },
  headline: {
    $comment: 'The input\'s optional caption above the fields (the official input renders \'Enter time\' here) — the API\'s `label` slot.',
    typeRole: 'labelMedium',
    typeRoleSource: 'md.comp.time-input.headline.type = md.sys.typescale.label-medium; androidx TimeInputTokens.HeadlineFont = LabelMedium',
  },
  field: {
    source: 'md.comp.time-input.time-input-field.* rows + the \'Time input field container\' measurement rows; androidx TimeInputTokens.TimeField*',
    container: {
      width: 96,
      widthSource: 'md.comp.time-input.time-input-field.container.width = 96dp; androidx TimeInputTokens.TimeFieldContainerWidth = 96.0.dp',
      height: 72,
      heightSource: 'md.comp.time-input.time-input-field.container.height = 72dp; androidx TimeInputTokens.TimeFieldContainerHeight = 72.0.dp',
      shape: 'small',
      shapeSource: 'md.comp.time-input.time-input-field.container.shape = md.sys.shape.corner.small (8dp); androidx TimeInputTokens.TimeFieldContainerShape = CornerSmall',
    },
    label: {
      typeRole: 'displayMedium',
      typeRoleSource: 'md.comp.time-input.time-input-field.label-text.type = md.sys.typescale.display-medium; androidx TimeInputTokens.TimeFieldLabelTextFont = DisplayMedium',
    },
    focus: {
      outlineWidth: 2,
      outlineWidthSource: 'md.comp.time-input.time-input-field.focus.outline.width = 2dp; androidx TimeInputTokens.TimeFieldFocusOutlineWidth = 2.0.dp',
      rendering: 'the 2dp outline renders ALWAYS (transparent at rest) so the 1→2dp width swap can never shift the 96×72 frame; at rest the set defines NO outline row (a filled box only), so the resting border is transparent',
    },
    pressedNote: 'the set defines NO pressed rows for the time-input-field — the field is a text INPUT, not a button: it takes the hover/focus state layers and the focus outline only, and draws no ripple (behavior.pressFeedback)',
  },
  separator: {
    $comment: 'The \':\' between the hour and minute fields (the input anatomy\'s \'Time input field separator\').',
    width: 24,
    widthSource: 'androidx DisplaySeparatorWidth = 24.dp (TimePicker.kt private constant; the hub set publishes no width row — androidx concrete evidence applied)',
    typeRole: 'displayLarge',
    typeRoleSource: 'md.comp.time-input.time-input-field.separator.type = md.sys.typescale.display-large; androidx TimeInputTokens.TimeFieldSeparatorFont = DisplayLarge; androidx draws it center-aligned with a −4dp y offset (LineHeightStyle trim — engine typography detail, not applied)',
    a11y: 'androidx clears the separator\'s semantics (clearAndSetSemantics) — decorative; rendered here as an unlabeled Text',
  },
  periodSelector: {
    $comment: 'The 12h AM/PM selector (the input anatomy\'s \'Period selector container/label text\'; rendered only on the 12h clock). The hub\'s 52×72 container is the VERTICAL form (horizontal 216×38 belongs to the dial\'s landscape layout — notExposed.horizontalPeriodSelector); the two halves split the 72dp height (androidx VerticalPeriodToggle stacks the two segments — half = height/2 = 36dp, derivation recorded). Rendered natively (not via SegmentedButton — the legacy host tinted secondary-container; the set\'s own selected row is tertiary-container).',
    container: {
      width: 52,
      widthSource: 'md.comp.time-input.period-selector.container.width = 52dp; androidx TimeInputTokens.PeriodSelectorContainerWidth = 52.0.dp',
      height: 72,
      heightSource: 'md.comp.time-input.period-selector.container.height = 72dp; androidx TimeInputTokens.PeriodSelectorContainerHeight = 72.0.dp',
      shape: 'small',
      shapeSource: 'md.comp.time-input.period-selector.container.shape = md.sys.shape.corner.small (8dp); androidx TimeInputTokens.PeriodSelectorContainerShape = CornerSmall — the container carries the 8dp corners; the halves share the inner edge as a 1dp outline divider',
    },
    outline: {
      width: 1,
      widthSource: 'md.comp.time-input.period-selector.outline.width = 1dp; androidx TimeInputTokens.PeriodSelectorOutlineWidth = 1.0.dp',
    },
    label: {
      typeRole: 'titleMedium',
      typeRoleSource: 'md.comp.time-input.period-selector.label-text.type = md.sys.typescale.title-medium; androidx TimeInputTokens.PeriodSelectorLabelTextFont = TitleMedium',
    },
    startGap: 12,
    startGapSource: 'androidx PeriodTogglePaddingOld = 12.dp — the gap between the minute field and the period toggle (TimeInputImpl; the flag-gated PeriodTogglePaddingSmall = 4dp is off — androidxDelta.togglePaddingFlag). The hub set publishes no gap row.',
    a11y: 'hub accessibility.md input-selector table: \'AM/PM selection | AM or PM | Radio button (in list)\' — each half is a role=\'radio\' pressable reporting accessibilityState.checked; the halves report the legacy \'AM\'/\'PM\' text labels',
  },
  supportingText: {
    $comment: 'Under the field row (the input anatomy\'s \'Time input field supporting text\').',
    typeRole: 'bodySmall',
    typeRoleSource: 'md.comp.time-input.time-input-field.supporting-text.type = md.sys.typescale.body-small; androidx TimeInputTokens.TimeFieldSupportingTextFont = BodySmall',
    topGap: 7,
    topGapSource: 'androidx SupportLabelTop = 7.dp (SupportingText modifier padding; the hub publishes no gap row — androidx concrete evidence applied)',
  },
  dialog: {
    $comment: 'TimePickerDialog\'s wrapper — the md.comp.dialog set applies (see ../dialog/tokens.json for its full transcription; androidx\'s TimePickerDialogDefaults resolves the same DialogTokens). Only the rows that differ from the legacy time dialog are listed here.',
    title: {
      typeRole: 'headlineSmall',
      source: 'md.comp.dialog.headline.* via ../dialog/tokens.json; androidx dialog title slot defaults — the legacy time dialog already rendered headline-small/on-surface; unchanged',
    },
    contentPadding: 24,
    contentPaddingSource: 'TimePickerCustomLayout contentPadding = 24.dp',
    titleTop: 24,
    titleTopSource: 'TimePickerCustomLayout portTitleTopPadding = 24.dp',
    actionsBottom: 24,
    actionsBottomSource: 'TimePickerCustomLayout portActionsBottomPadding = 24.dp',
    actionsGap: 8,
    actionsGapSource: 'TimePickerDialogLayout actions Row spacedBy(8.dp) (mode toggle left, spacer, dismiss, confirm — the single-action contract keeps only the confirm rightmost)',
  },
  disabled: {
    $comment: 'NO disabled rows exist in md.comp.time-input or androidx TimeInputTokens — projected, not transcribed.',
    source: 'PROJECTION (no official rows in either source): md.sys.state.disabled contentOpacity 0.38 (sys.json) applied to the field labels, the separator, the period labels and the outline dims to 0.12 (the segmented-button projection precedent for a border of the same family); the field/period containers keep their fills (the text-field convention: a disabled input dims its content, not its container); the focus treatment and state layers cannot fire (the engine skips hover/focus/active while disabled).',
    contentOpacity: 0.38,
    outlineOpacity: 0.12,
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): the ink lives ONLY on interactive cells — the period-selector halves (the set\'s own pressed state-layer rows) and, inside the dialog, the quick-pick chips / confirm / steppers through their own token machinery. The FIELD BOXES draw no ripple (the set defines no field pressed rows — a text input\'s indication is the focus outline) and the dialog surfaces draw none (the dialog.json ruling). No state-layer overlay children anywhere.',
    focusModel: 'the focus rows key off the REAL input focus (the field\'s <Input> onFocus/onBlur), not a JS hover proxy: the focused field swaps its fill to primary-container, shows the 2dp primary outline and turns its label on-primary-container. Keyboard Tab order rides the framework\'s focus machinery (hub keyboard table: Tab lands on the time slot, Space/Enter activates); the hour field\'s return key advances to the minute field (androidx ImeAction.Next — the legacy chain, kept).',
    editingPolicy: 'UNCHANGED legacy contract (time-picker.tsx header): digits-only two-char buffers, blur normalizes (clamps + zero-pads; the 12h hour keeps its face form), onChange fires only with a fully valid normalized time or a clear, onValidityChange reports visible-buffer validity flips, confirm gating in the dialog tracks the same predicate. These are behavior, not token data — the rebuild does not touch them.',
    steppers: 'LEGACY ADDITION (no official rows): +/- minute IconButtons (default step 1, wrapping across midnight; clampStepMinutes input policy). Inside the dialog the fields row is allowed to wrap, so the steppers flow under the fields when the official 96dp fields + separator + 52dp selector + steppers exceed the card\'s content width — the legacy inline arrangement cannot fit the official geometry.',
    quickPicks: 'LEGACY ADDITION: the dialog\'s Now/09:00/12:00/18:00 suggestion chips + the \'HH:MM · h:MM AM\' draft line — no official rows; kept (the library suites depend on the draft format and quick-pick ids).',
    draftAndConfirm: 'UNCHANGED legacy contract: the draft seeds from `value` on open, edits touch only the draft, confirm commits it (an undefined draft commits a clear) and is disabled+refused while the visible buffers are invalid; every close path dismisses the keyboard first; Escape is bound while open with when:\'always\' (the dialog.json escape ruling).',
    motion: 'the dialog overlay rides the dialog.json motion ruling (enter: scrim fadeIn + card scale 0.8→1 on ENTER_OVERLAY; exit: fadeOut + 1→0.9 on EXIT_OVERLAY; only the latest exit unmounts — same documented approximations). The legacy time dialog had no motion; the rebuild adopts the Dialog precedent for family consistency (the prior-build change).',
    targets: 'the 52×36 period halves lift to the 48dp minimum through hitSlop (sys a11y.minTouchTarget); the field boxes are 72dp high and need none; the dialog covers the whole screen with its scrim. The dial\'s numbers are 48×48 boxes (hub Targets: \'Targets for dial selectors should be 48x48dp\') and the 24h inner ring reuses the same 48dp box on the 69dp radius, so neighbouring targets overlap by 0dp on the ring the way androidx\'s MinimumInteractiveComponentSize does',
    dialGestures: 'tap and drag are both implemented on the dial surface. A TAP (the dial\'s own responder grant/release, plus every number\'s own press) quantizes to the hour / 5-minute mark; a DRAG re-projects the finger onto the dial centre each move and takes the nearest hour / nearest minute (tapVsDragQuantization). The drag does NOT need to start on a number: the responder is claimed on the dial surface at touch-down (`onStartShouldSetResponder`), which also keeps a surrounding scroll view from taking the gesture (touch-and-gestures.md: a responder blocks native scroll views for the duration)',
    dialPhase: 'the dial has two phases (hour, minute) — androidx\'s TimePickerSelectionMode. The active phase is the display field tinted with the time-selector.selected rows; pressing the other display field switches to it; an HOUR selection auto-advances to the minute phase when autoSwitchToMinute (default true) — see androidxDelta.hourToMinuteAdvance',
    scrollGesture: 'TimeScroll\'s field is a drag wheel: the row under the finger is derived from the drag distance divided by the item height, and the wheel snaps to the nearest row on release (no fling inertia — scrollFieldMomentum). The value follows the wheel continuously through onChange, exactly like androidx\'s LaunchedEffect(state.selectedOption) → state.hour/minute',
  },
  dial: {
    $comment: 'md.comp.time-picker — the hub\'s DIAL set (99 rows), APPLIED by src/components/time-picker/index.tsx TimePicker. The hub\'s measurement rows (clock dial 256, handle 48, center 8, track 2, time selectors 96/114×80, period selector 52×80) are transcribed with sources, together with the three androidx-only ratios the interaction needs (the two label-ring radii and the 24h ring split), each cited.',
    applied: true,
    container: {
      elevation: 'level3',
      elevationSource: 'md.comp.time-picker.container.elevation = md.sys.elevation.level3 (the dial card\'s shadow)',
      shape: 'extraLarge',
      shapeSource: 'md.comp.time-picker.container.shape = md.sys.shape.corner.extra-large',
      padding: 24,
      paddingSource: 'hub \'Time picker dial\' measurements table: Top/bottom padding 24dp / Left/right padding 24dp',
    },
    clockDial: {
      shape: 'full',
      shapeSource: 'md.comp.time-picker.clock-dial.shape = md.sys.shape.corner.full',
      size: 256,
      sizeSource: 'md.comp.time-picker.clock-dial.container.size = 256dp; androidx ClockDialContainerSize = 256.dp',
      labelTypeRole: 'bodyLarge',
      labelTypeRoleSource: 'md.comp.time-picker.clock-dial.label-text.type = md.sys.typescale.body-large',
      outerRadius: 101,
      outerRadiusSource: 'androidx OuterCircleToSizeRatio = 101.dp / ClockDialContainerSize (TimePicker.kt:4096) — where the outer label ring sits; published by neither the hub token table nor its measurement table',
      innerRadius: 69,
      innerRadiusSource: 'androidx InnerCircleToSizeRatio = 69.dp / ClockDialContainerSize (TimePicker.kt:4098) — the 24h inner label ring',
      ringSplit: 74,
      ringSplitSource: 'androidx MaxDistance = 74.dp (TimePicker.kt:4110) — a tap/drag whose distance from the dial centre is >= this selects the INNER ring (hours 12-23), below it the outer ring (hours 0-11); the label radii 101/69 straddle it, so a label press is never ambiguous',
      selector: {
        handle: {
          shape: 'full',
          size: 48,
        },
        handleSource: 'md.comp.time-picker.clock-dial.selector.handle.container.color = md.sys.color.primary, .shape = full, .size = 48dp',
        center: {
          shape: 'full',
          size: 8,
        },
        centerSource: 'md.comp.time-picker.clock-dial.selector.center.container.color = md.sys.color.primary, .size = 8dp',
        track: {
          width: 2,
        },
        trackSource: 'md.comp.time-picker.clock-dial.selector.track.container.color = md.sys.color.primary, .width = 2dp',
        geometrySource: 'the handle centre rides the value\'s label ring — androidx selectorPos: currentDiameter x ringRatio, i.e. exactly the ring radius (TimePicker.kt:1959-1976); the track runs from the dial centre to the handle\'s edge (handle radius subtracted, TimePicker.kt:3502-3521)',
      },
      minuteTick: {
        count: 60,
        size: 124,
        minorRadius: 1.5,
        majorRadius: 2.5,
        majorEvery: 5,
        source: 'RENDERER DECISION - the hub publishes no tick rows and androidx draws none. The hub\'s Dial selector rule (\'dial selectors always mimic a round watch face\') plus this wave\'s brief (\'minute ticks every 5\') fix the anatomy: a 60-mark rim at 124dp (= clock-dial 256/2 - 4), every 5th mark enlarged, drawn in the unselected label color at the theme\'s 0.38 content opacity. No token row is claimed.',
      },
    },
    timeSelector: {
      $comment: 'The two DISPLAY fields above the dial (hour left, minute right) - the hub\'s \'Input field (selected)\' / \'Input field\' rows; the active phase carries the selected rows.',
      shape: 'small',
      shapeSource: 'md.comp.time-picker.time-selector.container.shape = md.sys.shape.corner.small',
      width: 96,
      widthSource: 'md.comp.time-picker.time-selector.container.width = 96dp',
      width24hVertical: 114,
      width24hVerticalSource: 'md.comp.time-picker.time-selector.24h-vertical.container.width = 114dp (24h labels are two digits wide) - applied on the 24h face',
      height: 80,
      heightSource: 'md.comp.time-picker.time-selector.container.height = 80dp',
      labelTypeRole: 'displayLarge',
      labelTypeRoleSource: 'md.comp.time-picker.time-selector.label-text.type = md.sys.typescale.display-large',
      separator: {
        typeRole: 'displayLarge',
        width: 24,
      },
      separatorSource: 'md.comp.time-picker.time-selector.separator.color = md.sys.color.on-surface, .type = md.sys.typescale.display-large; width from androidx DisplaySeparatorWidth = 24.dp',
    },
    periodSelector: {
      $comment: 'The 12h AM/PM toggle BESIDE the display fields (androidx VerticalClockDisplay composes the display row + a vertical period toggle; the hub dial anatomy lists a period selector for the dial picker too). The dial set\'s own vertical form is 52x80 - taller than the input\'s 52x72 because it sits beside the 80dp display fields.',
      shape: 'small',
      outline: {
        width: 1,
      },
      outlineSource: 'md.comp.time-picker.period-selector.outline.color = md.sys.color.outline, .width = 1dp',
      verticalWidth: 52,
      verticalWidthSource: 'md.comp.time-picker.period-selector.vertical.container.width = 52dp',
      verticalHeight: 80,
      verticalHeightSource: 'md.comp.time-picker.period-selector.vertical.container.height = 80dp',
      horizontalWidth: 216,
      horizontalHeight: 38,
      horizontalSource: 'md.comp.time-picker.period-selector.horizontal.container = 216x38 - the landscape layout\'s form, not applied (notExposed.horizontalPeriodSelector)',
      labelTypeRole: 'titleMedium',
      labelTypeRoleSource: 'md.comp.time-picker.period-selector.label-text.type = md.sys.typescale.title-medium',
      startGap: 12,
      startGapSource: 'androidx PeriodTogglePaddingOld = 12.dp (VerticalClockDisplay, flag off); the vibrant style uses VibrantPeriodToggleLargePadding = 16.dp (TimePicker.kt:2457-2462)',
    },
    headline: {
      typeRole: 'labelMedium',
      typeRoleSource: 'md.comp.time-picker.headline.type = md.sys.typescale.label-medium (the same row the input set carries)',
    },
    vertical: {
      $comment: 'androidx VerticalTimePicker\'s own layout constants (the hub publishes no layout rows): the gaps between the pieces.',
      displayToDial: 36,
      displayToDialSource: 'androidx ClockDisplayBottomMargin = 36.dp (the gap under the display row)',
      bottomMargin: 24,
      bottomMarginSource: 'androidx ClockFaceBottomMargin = 24.dp below the clock face',
    },
    periodAnatomy: {
      decision: 'The dial picker shows ONE period selector, in the display row beside the minute field (52x80 vertical, 12h clocks only). androidx has no period column around the dial: VerticalClockDisplay wraps ClockDisplayNumbers + VerticalPeriodToggle (TimePicker.kt:2444-2490) and the clock face itself carries no AM/PM marks; the hub\'s dial anatomy lists the period selector as a member of the dial picker, not of the face. So no column exists inside the 256dp face - the toggle is a sibling of the display fields, exactly androidx\'s vertical layout. Recorded because the brief asked for the decision.',
      hourRingSplit: '24h pockets: an OUTER ring of hours 0-11 (labels 12,1,...,11 - the 12 o\'clock slot is midnight) and an INNER ring of hours 12-23 (labels 12,13,...,23 - the 12 o\'clock slot is noon); androidx ExtraHours + state.moveSelector (TimePicker.kt:1915-1960, 4115-4117). Hour 0 highlights the outer \'12\' (the slot its handle occupies); see androidxDelta.dialHourZero.',
    },
    a11yNote: 'hub accessibility.md: dial targets 48x48dp; each clock-dial number is a Button labeled \'{Value} Hours or minutes of {Total}\'. Applied: every number is a 48x48 role=\'button\' labeled \'Hour <n> of <12|24>\' / \'Minute <n> of 60\', the dial surface carries the live selection label, and the 12h period halves stay role=\'radio\' with checked state.',
  },
  vibrant: {
    $comment: 'The Expressive VIBRANT time picker / input / scroll style. HUB-SILENT: the pinned hub set has no vibrant rows and the word does not appear in overview.md, guidelines.md, specs.md or accessibility.md - every value below is androidx material3 Expressive, cited per row (TimePicker.kt TimePickerDefaults.vibrantColors / TimeInputDefaults.vibrantColors / ScrollFieldDefaults, v0_210).',
    geometry: {
      fieldWidth: 100,
      fieldWidthPortrait24h: 132,
      fieldHeight: 120,
      separatorWidth: 16,
      periodSelectorWidth: 56,
      periodSelectorHeight: 120,
      periodSelectorHorizontalHeight: 40,
      periodTogglePadding: 8,
      periodToggleLargePadding: 16,
      verticalGap: 12,
      horizontalGap: 52,
      uncontainedFieldHeight: 136,
      uncontainedToggleHeight: 140,
      scrollItemHeight: 60,
      dialBottomMargin: 0,
      shape: 'large',
      periodSelectorShape: 'full',
      source: 'androidx TimePicker.kt private constants (TimePicker.kt:1461-1489): VibrantTimeFieldWidth 100.dp, VibrantTimeFieldWidthPortrait 132.dp, VibrantTimeFieldHeight 120.dp, VibrantSeparatorWidth 16.dp, VibrantPeriodToggleWidth 56.dp, VibrantPeriodToggleHeight 120.dp, VibrantPeriodToggleHorizontalHeight 40.dp, VibrantPeriodTogglePadding 8.dp, VibrantPeriodToggleLargePadding 16.dp, VibrantHorizontalTimePickerGap 52.dp, VibrantVerticalTimePickerGap 12.dp, UncontainedTimeFieldHeight 136.dp, UncontainedToggleHeight 140.dp, UncontainedScrollFieldItemHeight 60.dp; shapes from TimePickerDefaults.shapes() = TimePickerShapes(timeFieldShape = CornerLarge (16dp), periodSelectorShape = CornerFull).',
    },
  },
  uncontained: {
    $comment: 'The container-less form (the catalog\'s \'Uncontained\' example: a picker without its container fill or surface). Delta-only: the anatomy, the interaction and the colors are the contained picker\'s, minus the card.',
    deltas: {
      containerColor: null,
      containerElevation: null,
      containerShape: null,
      containerPadding: 0,
      fieldHeight: 136,
      toggleHeight: 140,
      scrollItemHeight: 60,
      note: 'the container rows (md.comp.time-picker.container / md.comp.time-input.container) are DROPPED rather than recolored: no surface-container-high fill, no level-3 shadow, no extra-large shape, no 24dp padding - the picker renders inline on the caller\'s surface. The field / toggle heights follow androidx\'s uncontained overloads (UncontainedTimeFieldHeight 136, UncontainedToggleHeight 140, UncontainedScrollFieldItemHeight 60) because the container is no longer providing the vertical space.',
    },
    source: 'androidx TimePicker.kt: the TimeInput(state, shapes, toggle, ...) and TimeScroll(state, shapes, toggle, ...) overloads are the ones that take a caller-supplied toggle (KDoc: \'Use this variant to implement time input with an input mode toggle\'); their metrics are the Uncontained* constants (TimePicker.kt:1479-1483). The hub publishes no uncontained rows.',
  },
  timeScroll: {
    $comment: 'The TimeScroll field (the catalog\'s \'Vibrant scroll\' example): two vertically scrolling hour / minute fields. androidx ScrollField.kt is the authority; the gesture is re-implemented as a drag wheel (behavior.scrollGesture).',
    fieldWidth: 100,
    fieldHeight: 120,
    fieldHeightUncontained: 136,
    itemHeight: 52,
    itemHeightUncontained: 60,
    separatorWidth: 16,
    labelTypeRole: 'displayLarge',
    source: 'androidx ScrollField.kt ScrollFieldDefaults: ScrollFieldHeight 120.dp, ItemHeight 52.dp (internal), containerColor surfaceContainerLowest, contentColor outline, selectedContentColor onSurface; TimePicker.kt TimeScrollImpl (TimePicker.kt:2253-2410): two ScrollFields 100dp wide, VibrantSeparatorWidth 16dp between them, itemHeight = UncontainedScrollFieldItemHeight 60.dp when the side control column (the mode toggle) is present, 60 minute items 0-59, 12h hours 12 items labeled 1-12 (index = hour%12 - 1, 0 -> 11), 24h hours 24 items labeled 0-23, text style display-large in timeSelectorContentColor(true)',
  },
  notExposed: {
    $comment: 'official data or behaviors transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    horizontalPeriodSelector: 'the dial set\'s 216×38 horizontal period selector (the landscape/adaptive layout row) — the vertical selector is the only applied form; the horizontal form belongs to the dial\'s landscape layout (guidelines: input fields stack side-by-side in landscape — a window-orientation signal the API does not take)',
    horizontalLayout: 'androidx HorizontalTimePicker / TimePickerLayoutType.Horizontal (display left, dial right, the 216×38 horizontal period toggle below the display) — the adaptive breakpoint is a window-size signal this port does not take; the vertical layout is the only one rendered (hub guidelines \'Landscape orientation\' / \'Adaptive design\')',
    vibrantDialog: 'androidx VibrantTimePickerDialog(...) as a DIALOG wrapper (vibrantContainerColor = surfaceContainer, vibrantShape = extra-large) — the vibrant COLORS/metrics are applied by TimePicker / TimeInput / TimeScroll through `vibrant`, but TimePickerDialog itself keeps the dialog token set (../dialog/tokens.json); a vibrant dialog card is a separate API decision, not a silent change',
    inlineDialInput: 'androidx swaps the SELECTED display field for an inline BasicTextField (TimePickerTextField) so typing edits the dial\'s value in place; this port keeps both dial display fields as pressables that switch the active phase and leaves typing to the input mode (hub: \'The input selector should be accessible from the dial selector via the keyboard icon\'). Recorded as an approximation, not a token',
    scrollFieldMomentum: 'androidx ScrollField\'s native fling + snap physics (and its auto-sizing item text) — the port\'s TimeScroll is a drag wheel that snaps to the nearest row on release (behavior.scrollGesture); no fling inertia, no accessibility-service side channel',
    seconds: 'hub a11y \'Select or enter hours/minutes, and in some cases, seconds/milliseconds\' — no second granularity in either token set or the API',
    focusIndicator: 'md.comp.time-input.focus.indicator.color = md.sys.color.secondary (+ thickness/outer-offset = md.sys.state.focus-indicator.*) — sys.json carries no values for the focus-indicator thickness/offset, so the defaults draw no ring; the rows are consumed through the native outline channel (timeInputFocusIndicator on the focused field) when a theme assigns both, and the field\'s own focus rows (primary outline) remain the default keyboard focus treatment. Not a notExposed gap anymore (2026-11-02).',
    liveRegion: 'androidx SupportingText marks the invalid hint liveRegion = Polite — nsh has no live-region primitive (the framework gap recorded in snackbar.json); the role=\'alert\' scrim label carries the dialog\'s announcement',
    sideInset: 'the dialog.json 24dp overlay side inset is NOT applied to the time card: the legacy fixed-328 card had none and the official card is content-sized (328 minimum = the 12h row\'s exact content width), so an inset would overflow narrow phone containers (inputs.tsx wraps the demo in a padded section)',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence recorded. TimeInputTokens.kt agrees with the hub input set on every shared row (container color/elevation/shape, field color/geometry/shape/focus rows, separator color/type, period selector colors/geometry/outline/typescale, headline, supporting text) — the entries below are behavioral notes, not value conflicts.',
    dialogWrapperTokens: 'androidx\'s TimePickerDialog surface carries DialogTokens (TimePickerDialogDefaults.shape/containerColor → surface-container-high + extra-large; tonalElevation = DialogTokens.ContainerElevation = level0, the shadow riding the platform dialog) while the hub\'s time-input container.elevation row is level3 — the hub wins: the card applies the level-3 shadow (the dialog.json ruling verbatim: the tonal row carries the tint). The wrapper\'s color/shape rows agree.',
    supportingTextError: 'androidx SupportingText switches the hint to colorScheme.error while invalid and marks it liveRegion Polite; the hub set publishes only the resting on-surface-variant row — the error color is adopted (the range-hint path), the live region is a framework gap (notExposed.liveRegion)',
    separatorOffsetY: 'androidx offsets the separator Text −4dp with line-height trim both — an engine typography detail (LineHeightStyle) with no nsh equivalent; not applied',
    togglePaddingFlag: 'androidx gates PeriodTogglePaddingSmall = 4dp behind ComposeMaterial3Flags.isUpdatedTimepickerToggleEnabled (default off → PeriodTogglePaddingOld = 12dp applied, matching the legacy spacing scale)',
    fieldHeightVariants: 'androidx\'s Expressive branches shrink the fields when a side control column exists (UncontainedTimeFieldHeight/VibrantTimeFieldHeight) — flag/experimental geometry beyond the hub\'s single 96×72; recorded-not-applied',
    textColorSource: 'androidx drives the field text color through colors.timeSelectorContentColor(true) (= on-primary-container, the SELECTED time-selector row) rather than TimeFieldLabelTextColor — the hub\'s explicit time-input-field.label-text.color row (on-surface, focus row on-primary-container) wins',
    dialHourZero: 'androidx marks the selected dial number by comparing the label VALUE with state.hour (ClockText.isTheSelectedValue) while the 24h outer labels are [12,1,…,11] — so hour 0 (midnight) matches NO outer label, even though selectorPos draws the handle at the outer 12-o\'clock slot. The port highlights the outer \'12\' for hour 0 (the slot the handle occupies) and the inner \'12\' for hour 12; every other hour matches androidx',
    dialRingLabels: 'hub guidelines prose: \'When representing a 24-hour dial, even numbers appear in an inner ring, and odd numbers appear in an outer ring\'. androidx v0_210 does not do that: it renders 12 outer labels (12,1,…,11) and 12 inner labels (12,13,…,23) — one label per hour, all twelve sectors on both rings. The port follows androidx (ExtraHours + the 74dp ring split, TimePicker.kt:3424-3470, 4097-4117), because the ring-split interaction only makes sense with that arrangement; the hub\'s prose is the newer design language and is recorded here rather than silently dropped',
    hourToMinuteAdvance: 'the automatic hour→minute advance is androidx\'s, not the hub\'s: onTap(autoSwitchToMinute) delays 100 ms then sets selection = MINUTE (TimePicker.kt:1938-1946) and ClockDialNode.onDragEnd does the same (TimePicker.kt:3296-3304). The port advances after an HOUR tap (autoSwitchToMinute defaults true) and at the end of an hour-phase drag',
    tapVsDragQuantization: 'androidx quantizes TAPS to the hour / 5-minute marks (onTap: round(angle / RadiansPerHour) and round(angle / RadiansPerMinute / 5) * 5, TimePicker.kt:1930-1938) but a DRAG lands on the nearest hour / nearest MINUTE (rotateTo → toHour/toMinute, TimePicker.kt:1893-1910). Both are ported: dialValueFromPoint\'s granularity is \'tick\' for a tap and \'precise\' for a drag',
    dialPeriodSelector: 'the dial set\'s period-selector vertical rows are 52×80 (not the input\'s 52×72) because the toggle sits beside the 80dp display fields; androidx VerticalClockDisplay composes exactly that (TimePicker.kt:2444-2490). The hub table publishes both sizes for the dial set, so no conflict — recorded so the two 52×80/52×72 forms are not mistaken for a typo',
  },
} satisfies TimePickerTokenData
