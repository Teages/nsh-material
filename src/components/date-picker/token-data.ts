/**
 * DatePicker design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * Date-picker family — applied by src/components/date-picker/index.tsx (DatePicker = the DOCKED set; DatePickerDialog = the MODAL set; DatePickerInputDialog = the date-input set). EVERY applied row is a COMPONENT TOKEN now: colors, geometry, shapes, elevations and typescale columns are live leaves in src/components/date-picker/tokens.ts under the hub paths `comp.datePicker.docked.*` / `comp.datePicker.modal.*` / `comp.dateInput.modal.*` (plus the documented ENGINEERING rows `comp.datePicker.scrim`, `comp.datePicker.<docked|modal>.date.disabled.labelText.color` ). This file is the PROVENANCE + GAP LEDGER: it names each applied row's md.comp token path, keeps the ENGINEERING constants the hub does not publish (the 12dp grid inset, the docked menu-button pill, the modal header insets/nav row), and transcribes the NOT-applied rows (deprecated / notExposed / androidxDelta / prior-build delta) with evidence. Values repeated here are provenance quotations of the token defaults, never a second source of truth — the token path is the applied value. Row counts per the hub token tables: md.comp.date-picker.docked 96, md.comp.date-picker.modal 111, md.comp.date-input.modal 22 — applied rows are transcribed row-level; whole NOT-applied views (menus, year selection, range selection) are captured as counted groups below, not silently dropped.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, ElevationLevel, RoleName, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface DatePickerTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    docked: string
    modal: string
    dateInput: string
  }
  container: {
    $comment: string
    elevation: ElevationLevel
    elevationSource: string
    horizontalPadding: number
    horizontalPaddingSource: string
  }
  docked: {
    source: string
    shape: CornerToken | 'full'
    shapeSource: string
    width: number
    widthSource: string
    height: number
    heightSource: string
    header: {
      height: number
      heightSource: string
    }
    menuButton: {
      $comment: string
      applied: string
      labelType: TypeRole
      labelTypeSource: string
      containerHeight: number
      containerHeightSource: string
      containerShape: CornerToken | 'full'
      containerShapeSource: string
      stateLayers: {
        color: RoleName
        source: string
      }
      disabled: {
        label: string
        icon: string
        source: string
      }
      icon: string
    }
    menu: {
      $comment: string
      applied: boolean
      whyNotExposed: string
      source: string
    }
    appliedIn: string
  }
  modal: {
    source: string
    shape: CornerToken | 'full'
    shapeSource: string
    width: number
    widthSource: string
    height: number
    heightSource: string
    header: {
      containerHeight: number
      containerHeightSource: string
      headlineType: TypeRole
      headlineTypeSource: string
      supportingType: TypeRole
      supportingTypeSource: string
      titlePadding: {
        start: number
        end: number
        top: number
      }
      headlinePadding: {
        start: number
        end: number
        bottom: number
      }
      paddingsSource: string
      navRowHeight: number
      navRowHeightSource: string
    }
    actions: {
      $comment: string
      host: string
    }
    appliedIn: string
  }
  day: {
    $comment: string
    containerShape: CornerToken | 'full'
    containerShapeSource: string
    stateLayerShape: CornerToken | 'full'
    stateLayerShapeSource: string
    stateLayerSize: number
    stateLayerSizeSource: string
    stateLayerRenderingNote: string
    labelType: TypeRole
    labelTypeSource: string
    appliedColors: string
    today: {
      outlineWidth: number
      outlineWidthSource: string
    }
    stateLayers: {
      opacities: string
    }
    dateSize: {
      docked: {
        width: number
        height: number
      }
      modal: {
        width: number
        height: number
      }
      source: string
    }
    dateStates: string
  }
  weekdays: {
    type: TypeRole
    source: string
    a11y: string
  }
  scrim: {
    $comment: string
  }
  grid: {
    weeks: number
    weeksSource: string
    navigation: string
  }
  behavior: {
    pressFeedback: string
    selection: string
    draft: string
    dismissal: string
    a11y: string
    keyboard: string
    targets: string
  }
  motion: {
    $comment: string
    modalEnter: string
    modalExit: string
    scaleNote: string
  }
  dateInput: {
    $comment: string
    applied: boolean
    exposedNote: string
    source: string
    container: {
      elevation: ElevationLevel
      shape: CornerToken | 'full'
      width: number
      height: number
    }
    header: {
      height: number
      headlineType: TypeRole
      supportingType: TypeRole
    }
    appliedIn: string
  }
  notExposed: {
    $comment: string
    monthYearMenus: string
    yearSelection: string
    rangeSelection: string
    inputModeToggle: string
    closeIcon: string
    swipeNavigation: string
    keyboardNavigation: string
    responsiveScaling: string
  }
  androidxDelta: {
    $comment: string
    containerHeight: string
    tonalElevation: string
    dockedTokens: string
    outsideMonth: string
    headerPaddings: string
  }
}

/** `date-picker` design data — values transcribed with their sources in the records below. */
export const DATE_PICKER_TOKEN_DATA = {
  $comment: 'Date-picker family — applied by src/components/date-picker/index.tsx (DatePicker = the DOCKED set; DatePickerDialog = the MODAL set; DatePickerInputDialog = the date-input set). EVERY applied row is a COMPONENT TOKEN now: colors, geometry, shapes, elevations and typescale columns are live leaves in src/components/date-picker/tokens.ts under the hub paths `comp.datePicker.docked.*` / `comp.datePicker.modal.*` / `comp.dateInput.modal.*` (plus the documented ENGINEERING rows `comp.datePicker.scrim`, `comp.datePicker.<docked|modal>.date.disabled.labelText.color` ). This file is the PROVENANCE + GAP LEDGER: it names each applied row\'s md.comp token path, keeps the ENGINEERING constants the hub does not publish (the 12dp grid inset, the docked menu-button pill, the modal header insets/nav row), and transcribes the NOT-applied rows (deprecated / notExposed / androidxDelta / prior-build delta) with evidence. Values repeated here are provenance quotations of the token defaults, never a second source of truth — the token path is the applied value. Row counts per the hub token tables: md.comp.date-picker.docked 96, md.comp.date-picker.modal 111, md.comp.date-input.modal 22 — applied rows are transcribed row-level; whole NOT-applied views (menus, year selection, range selection) are captured as counted groups below, not silently dropped.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/date-pickers/specs.md (2026-05-18 snapshot) — token sets md.comp.date-picker.docked (96 rows) + md.comp.date-picker.modal (111 rows) + md.comp.date-input.modal (22 rows); the docked/modal/date-input measurement tables; guidelines.md (usage, month/year selection, appearing-disappearing, responsive layout); accessibility.md (48dp targets, keyboard table, labeling, verbalizations); overview.md',
    androidx: 'androidx-material3 DatePicker.kt + DatePickerDialog.kt + tokens/DatePickerModalTokens.kt (per-file VERSION header v0_210) + Scrim.kt/ScrimTokens.kt — DatePickerDefaults (TonalElevation, shape), the internal layout constants (DatePickerHorizontalPadding 12dp, DatePickerTitlePadding/DatePickerHeadlinePadding, MaxCalendarRows 6), DatePickerColors\' token wiring',
  },
  naming: {
    $comment: 'The hub names three date-picker variants. The API carries the docked picker (DatePicker) and the modal calendar picker (DatePickerDialog); the modal INPUT picker is applied 2026-10-30 (DatePickerInputDialog). Range selection is a separate component (date-range-picker.tsx — its own rebuild); the modal set\'s range rows are captured under notExposed.rangeSelection.',
    docked: 'md.comp.date-picker.docked — the embedded 360×456 surface (day grid + header), applied by DatePicker',
    modal: 'md.comp.date-picker.modal — the modal calendar surface over a scrim (360×524, header with the selected-date headline), applied by DatePickerDialog',
    dateInput: 'md.comp.date-input.modal — its OWN component namespace `comp.dateInput.modal.*` (the modal text-entry surface, applied by DatePickerInputDialog); it is NOT a child of comp.datePicker, exactly as the hub publishes it as its own set',
  },
  container: {
    $comment: 'The container rows the docked and modal sets SHARE; mode-specific shape/width/height live in the docked/modal blocks. Both surfaces rest at level 3 on surface-container-high.',
    elevation: 'level3',
    elevationSource: 'md.comp.date-picker.docked.container.elevation = md.comp.date-picker.modal.container.elevation = md.sys.elevation.level3 — applied as comp.datePicker.<docked|modal>.container.elevation (the whole ElevationRow, consumed through its boxShadow channel); androidx ContainerElevation = ElevationTokens.Level3 agrees. The deprecated surface-tint row is never applied (the old ledger (git history)); androidx TonalElevation = 0 (androidxDelta.tonalElevation).',
    horizontalPadding: 12,
    horizontalPaddingSource: 'ENGINEERING CONSTANT grounded in androidx (the hub publishes only the container/table rows): DatePicker.kt DatePickerHorizontalPadding = 12.dp — the grid\'s side inset inside both containers. Geometry here is data-pinned only; headless layout is unreadable (CONVENTIONS engine ruling 3).',
  },
  docked: {
    source: 'md.comp.date-picker.docked.* rows + the \'Docked date picker measurements\' table; androidx has NO docked-token file in the snapshot (DatePickerModalTokens covers the modal) — docked geometry is hub-only',
    shape: 'large',
    shapeSource: 'md.comp.date-picker.docked.container.shape = md.sys.shape.corner.large (16) → comp.datePicker.docked.container.shape; the modal set differs (extraLarge)',
    width: 360,
    widthSource: 'md.comp.date-picker.docked.container.width = 360dp → comp.datePicker.docked.container.width',
    height: 456,
    heightSource: 'md.comp.date-picker.docked.container.height = 456dp → comp.datePicker.docked.container.height (fixed surface height); the inner layout (12dp paddings + 64 header + 48 weekday row + 6×48 week rows = 424) centers in the leftover 32dp (engineering, see container.horizontalPaddingSource)',
    header: {
      height: 64,
      heightSource: 'md.comp.date-picker.docked.header.height = 64dp → comp.datePicker.docked.header.height — the row holding the month label and the prev/next icon buttons',
    },
    menuButton: {
      $comment: 'The month (and year) DROPDOWN buttons of the hub anatomy. The API has no dropdown menus (notExposed.monthYearMenus), so the renderer applies the menu-button LABEL rows to the month label (it visually IS the menu button) and captures the container/icon/menu rows.',
      applied: 'label rows only',
      labelType: 'labelLarge',
      labelTypeSource: 'md.comp.date-picker.docked.menu-button.label-text.type = md.sys.typescale.label-large → comp.datePicker.docked.menuButton.labelText.* (five columns + derived `type`; color row: comp.datePicker.docked.menuButton.labelText.color = on-surface-variant)',
      containerHeight: 40,
      containerHeightSource: 'md.comp.date-picker.docked.menu-button.container.height = 40dp — the label rides a 40dp-high pill row (shape full); ENGINEERING: the menu-button container rows are NOT modeled as component tokens (only the label is rendered; the dropdown is notExposed), so this stays JSON data',
      containerShape: 'full',
      containerShapeSource: 'md.comp.date-picker.docked.menu-button.container.shape = md.sys.shape.corner.full — ENGINEERING data here (see containerHeightSource)',
      stateLayers: {
        color: 'onSurfaceVariant',
        source: 'md.comp.date-picker.docked.menu-button.(hover|focus|pressed).state-layer.color = md.sys.color.on-surface-variant at the sys state-layer opacities — captured NOT applied (the label is non-interactive in this API; see notExposed.monthYearMenus)',
      },
      disabled: {
        label: 'onSurface @0.38',
        icon: 'onSurface @0.38',
        source: 'md.comp.date-picker.docked.menu-button.disabled.label-text.color/.opacity and .disabled.icon.color/.opacity — captured NOT applied (no menu button to disable; the prev/next icon buttons are IconButtons riding ../button/icon-button.json)',
      },
      icon: 'md.comp.date-picker.docked.menu-button.icon.color = on-surface-variant, .size = 18dp — captured NOT applied (the dropdown chevron of a menu button this API does not expose)',
    },
    menu: {
      $comment: 'md.comp.date-picker.docked.menu.* — the month/year dropdown list (list-item 48dp, body-large labels on-surface, selected container surface-variant with on-surface leading check icon 24dp, on-surface state layers, container surface-container-high) — 14 rows captured as a group, NOT applied: no dropdown API (notExposed.monthYearMenus).',
      applied: false,
      whyNotExposed: 'the backward-compatible API navigates months with prev/next icon buttons only; the dropdown needs a Menu host + relative anchor composition (menu.tsx) — a separate API decision to expose',
      source: 'md.comp.date-picker.docked.menu.list-item.* + menu-button.container.shape rows (14 rows; the selected container color row reads md.sys.color.surface-variant, matching the menu rebuild\'s selected rule)',
    },
    appliedIn: 'comp.datePicker.docked.* (tokens.ts) — the values quoted below are that definition\'s provenance',
  },
  modal: {
    source: 'md.comp.date-picker.modal.* rows + the \'Modal date picker measurements\' table; androidx DatePickerModalTokens.kt + DatePicker.kt header paddings',
    shape: 'extraLarge',
    shapeSource: 'md.comp.date-picker.modal.container.shape = md.sys.shape.corner.extra-large (28) → comp.datePicker.modal.container.shape; androidx ContainerShape = CornerExtraLarge',
    width: 360,
    widthSource: 'md.comp.date-picker.modal.container.width = 360dp → comp.datePicker.modal.container.width; androidx ContainerWidth = 360.dp — the prior-build change records the legacy fixed-328 card',
    height: 524,
    heightSource: 'md.comp.date-picker.modal.container.height = 524dp → comp.datePicker.modal.container.height (HUB WINS — androidx ContainerHeight = 568dp, recorded in androidxDelta.containerHeight); fixed surface height; the inner layout (12dp paddings + 120 header + 40 weekday row + 6×40 week rows + divider + 40 actions ≈ 477) centers in the leftover space (engineering, see container.horizontalPaddingSource)',
    header: {
      containerHeight: 120,
      containerHeightSource: 'md.comp.date-picker.modal.header.container.height = 120dp → comp.datePicker.modal.header.container.height (width row 360dp → .container.width); androidx HeaderContainerHeight = 120.dp — the supporting text + headline block above the grid',
      headlineType: 'headlineLarge',
      headlineTypeSource: 'md.comp.date-picker.modal.header.headline.type = md.sys.typescale.headline-large → comp.datePicker.modal.header.headline.* (five columns + derived type; color on-surface-variant); androidx HeaderHeadlineFont = HeadlineLarge',
      supportingType: 'labelLarge',
      supportingTypeSource: 'md.comp.date-picker.modal.header.supporting-text.type = md.sys.typescale.label-large → comp.datePicker.modal.header.supportingText.* (five columns + derived type; color on-surface-variant); androidx HeaderSupportingTextFont = LabelLarge',
      titlePadding: {
        start: 24,
        end: 12,
        top: 16,
      },
      headlinePadding: {
        start: 24,
        end: 12,
        bottom: 12,
      },
      paddingsSource: 'ENGINEERING grounding, not hub rows: androidx DatePicker.kt DatePickerTitlePadding = PaddingValues(start 24, end 12, top 16) / DatePickerHeadlinePadding = PaddingValues(start 24, end 12, bottom 12) — the header\'s insets; the header block itself is 120dp high (token row)',
      navRowHeight: 56,
      navRowHeightSource: 'ENGINEERING grounding, not a hub row: androidx DatePicker.kt MonthYearHeight = 56.dp — the month/year navigation row above the modal grid (the docked header\'s 64dp token covers the docked mode; the modal anatomy\'s menu-button + prev/next icon buttons ride the same docked menu-button label rows)',
    },
    actions: {
      $comment: 'The modal anatomy\'s bottom \'Text buttons\' + \'Divider\'. The md.comp.date-picker.modal token table defines NO rows for either (the anatomy lists them; the measurements images carry no token rows) — the Dialog rule applies: the actions are text buttons hosted as Button variant \'text\' size \'sm\' (their own md.comp.button token machinery), and the divider is the standalone Divider component (md.comp.divider.*) with the family\'s inset margins.',
      host: 'Button variant \'text\' size \'sm\' — apiMapping for the anatomy\'s Text buttons (legacy confirm slot, rightmost per the dialog guidelines)',
    },
    appliedIn: 'comp.datePicker.modal.* (tokens.ts) — the values quoted below are that definition\'s provenance',
  },
  day: {
    $comment: 'The day-cell rows — the DOCKED and MODAL sets are SEPARATE children now (`comp.datePicker.docked.date.*` / `comp.datePicker.modal.date.*`); they happen to agree on every color/type/state-layer row, but each set keeps its own independently overridable leaves (the hub publishes both tables). Sizes: docked date.container 48×48, modal 40×40.',
    containerShape: 'full',
    containerShapeSource: 'md.comp.date-picker.docked.date.container.shape = md.comp.date-picker.modal.date.container.shape = md.sys.shape.corner.full → comp.datePicker.<docked|modal>.date.container.shape; androidx DateContainerShape = CornerFull',
    stateLayerShape: 'full',
    stateLayerShapeSource: 'md.comp.date-picker.docked.date.state-layer.shape = md.comp.date-picker.modal.date.state-layer.shape = md.sys.shape.corner.full — ENGINEERING: the state-layer element geometry is not a component row (the renderer paints the cell\'s own state styles; see stateLayerRenderingNote)',
    stateLayerSize: 40,
    stateLayerSizeSource: 'md.comp.date-picker.docked.date.state-layer.width/.height = 40dp = md.comp.date-picker.modal.date.state-layer.width/.height; androidx DateStateLayerWidth/Height = 40.dp — ENGINEERING data: the engine ban on state-layer overlay children means the element\'s own state styles cover the full cell',
    stateLayerRenderingNote: 'DEVIATION (framework ban, not a choice): the spec draws the state layer as a 40dp circle inside the 48dp docked cell; the architecture bans state-layer OVERLAY CHILDREN (CONVENTIONS L3; the button-group lag bug), so hover/focus ride the element\'s own background at the full cell size and the pressed indication is the ink ripple clipped by the cell\'s own rounded frame. The 40dp token row is pinned, not applied at its face value. The modal cell is 40×40 so layer and container coincide there anyway. sys.state.stateLayerRule itself documents the 40-in-48 relationship.',
    labelType: 'bodyLarge',
    labelTypeSource: 'md.comp.date-picker.docked.date.label-text.type = md.comp.date-picker.modal.date.label-text.type = md.sys.typescale.body-large → comp.datePicker.<docked|modal>.date.labelText.* (five columns + derived type); androidx DateLabelTextFont = BodyLarge',
    appliedColors: 'the day colors are component tokens now, PER SET: comp.datePicker.<docked|modal>.date.unselected.labelText.color (on-surface); .date.today.labelText.color (primary) + .date.today.container.outline.color (primary); .date.selected.container.color (primary) + .date.selected.labelText.color (on-primary); .date.{unselected,today,selected}.{hover,focus,pressed}.stateLayer.color (on-surface-variant / primary / on-primary); .date.{hover,focus,pressed}.stateLayer.opacity (the sys state rows). The DOCKED set alone carries .date.unselected.outsideMonth.labelText.{color (on-surface @0.38), opacity (0.38)} — the modal set publishes no such row. ENGINEERING (not a hub row): .date.disabled.labelText.color = on-surface @0.38 (androidx DisabledAlpha) — neither set publishes disabled day rows.',
    today: {
      outlineWidth: 1,
      outlineWidthSource: 'md.comp.date-picker.docked.date.today.container.outline.width = md.comp.date-picker.modal.date.today.container.outline.width = 1dp → comp.datePicker.<docked|modal>.date.today.container.outline.width (color row .outline.color = primary)',
    },
    stateLayers: {
      opacities: 'md.sys.state.(hover|focus|pressed).state-layer-opacity (0.08/0.1/0.1) → comp.datePicker.<docked|modal>.date.{hover,focus,pressed}.stateLayer.opacity; the pressed layer renders as the ink ripple (Android native, ported ink elsewhere) at the same alpha',
    },
    dateSize: {
      docked: {
        width: 48,
        height: 48,
      },
      modal: {
        width: 40,
        height: 40,
      },
      source: 'md.comp.date-picker.docked.date.container.width/.height = 48dp → comp.datePicker.docked.date.container.{width,height}; md.comp.date-picker.modal.date.container.width/.height = 40dp → comp.datePicker.modal.date.container.{width,height}; androidx DateContainerWidth/Height = 40.dp (modal) — the sub-48 modal cell lifts to the 48dp a11y target through hitSlop (hub accessibility.md: \'Interactive targets for all elements meet Material\'s 48x48dp minimum touch target requirement\')',
    },
    dateStates: 'selected wins over today and over disabled on a visible cell (a selected day keeps its primary fill even if constraints turn to disallow it — constraints gate PRESSES, never committed state; the legacy priority kept)',
  },
  weekdays: {
    type: 'bodyLarge',
    source: 'md.comp.date-picker.docked.weekdays.label-text.* = md.comp.date-picker.modal.weekdays.label-text.* (body-large, on-surface) → comp.datePicker.<docked|modal>.weekdays.labelText.* (five columns + derived type + color); androidx WeekdaysLabelTextFont = BodyLarge',
    a11y: 'hub labeling: days of the week are \'Column header\' in a \'Grid\'; the full weekday name labels the header cell (accessibility.md verbalizations: the full date context, \'Monday, August 17\')',
  },
  scrim: {
    $comment: 'NEITHER date-picker set defines scrim rows (both cover container/header/day/weekday rows only) — the modal scrim rides androidx ScrimDefaults, exactly the navigation-drawer and Dialog rules. The applied value (scrim @0.32) is the ENGINEERING derivation comp.datePicker.scrim in tokens.ts (documented there as NOT a hub row): androidx Scrim.kt ScrimDefaults.color = ScrimTokens.ContainerColor.copy(alpha = ScrimTokens.ContainerOpacity); ScrimTokens.ContainerColor = md.sys.color.scrim / ContainerOpacity = 0.32f (the legacy build\'s value too).',
  },
  grid: {
    weeks: 6,
    weeksSource: 'the fixed 6-week grid: androidx DatePicker.kt MaxCalendarRows = 6 (private const); the hub table publishes no row-count row. The grid always renders 42 slots so its height never jumps (legacy behavior kept).',
    navigation: 'prev/next icon buttons page months; min/max clamp the navigable months (a chevron disables at the boundary month) AND disable out-of-range days; disabledDates days are inert — the legacy contract, kept byte-for-byte (the library picker suites pin the boundaries)',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): every pressable day cell carries the Material ink — Android\'s native android.ripple (the cell\'s state-layer color at the pressed alpha), the ported ink elsewhere, clipped by the cell\'s own rounded frame (overflow:hidden). Hover/focus are the cell\'s own flat state layers (stateLayerBackground). No state-layer overlay children anywhere.',
    selection: 'controlled: value in, onChange out; navigating months never touches the selection (legacy contract, boundary-tested).',
    draft: 'DatePickerDialog keeps the legacy draft semantics: day presses update the local draft only; confirm commits via onChange (an undefined draft commits a clear); reopening re-seeds from value (normalized — garbage seeds no draft); confirm re-validates the draft against the CURRENT min/max/disabledDates and disables+refuses when the constraints forbid it (the CONFIRM POLICY, boundary-tested).',
    dismissal: 'scrim tap, Escape (additive — a keymap \'escape\' binding with when:\'always\' while open, the Dialog\'s Escape rule) and the confirm action all Keyboard.dismiss() first; the card swallows presses so they never reach the scrim. The legacy API has no dismiss action button and no close icon — closing is the caller\'s job via onDismiss/confirm.',
    a11y: 'the grids are role \'grid\' of row/cell views with columnheader weekday labels (hub labeling table); enabled days are role \'button\' targets labeled with the full local date (accessibility.md verbalizations) reporting accessibilityState.selected/disabled; the modal overlay carries role \'alert\' labeled with the headline (the Dialog ruling). The 40dp modal cell lifts to 48dp via hitSlop (hub accessibility 48dp targets); docked cells are 48dp already.',
    keyboard: 'hub keyboard table (Page up/down month steps, Home/End, Shift+Page up/down year steps, Shift+M/Y menus) — not re-implemented: nsh runs tab focus + the framework\'s key machinery; Escape-while-open is the one binding the component owns (behavior.dismissal). Recorded notExposed.keyboardNavigation.',
    targets: 'docked day 48×48 (meets the minimum); modal day 40×40 + hitSlop 8 → 48; prev/next ride IconButton\'s own hitSlop.',
  },
  motion: {
    $comment: 'Neither source tokenizes date-picker motion (the hub motion system directs the overlay pairing; androidx has no date-picker transition tokens in the snapshot). The Dialog overlay pairing applies to the modal surface — documented engineering, not token rows. The DOCKED picker is static (no enter/exit rows, no motion).',
    modalEnter: 'scrim fadeIn + card opacity 0→1 with scale 0.8→1 on ENTER_OVERLAY (emphasized decelerate, 400ms — ./motion); hub guidelines: \'modal date pickers use an enter and exit transition pattern\'',
    modalExit: 'scrim fadeOut + card opacity 1→0 with scale 1→0.9 on EXIT_OVERLAY (emphasized accelerate, 200ms); the overlay unmounts only when both finish (the Dialog exit bookkeeping: only the LATEST exit may unmount)',
    scaleNote: 'the 0.8 enter / 0.9 exit scale factors are the Dialog approximation carried over (no numeric spec in either snapshot)',
  },
  dateInput: {
    $comment: 'md.comp.date-input.modal — the hub\'s THIRD date set and its OWN component namespace (`comp.dateInput.modal.*`, NOT a child of comp.datePicker): 22 rows — container surface-container-high @L3 @extra-large 328×512, header 328×120, headline-large/on-surface-variant headline, label-large/on-surface-variant supporting text. APPLIED by DatePickerInputDialog.',
    applied: true,
    exposedNote: 'APPLIED — rendered by DatePickerInputDialog (the Dialog overlay around this 328×512 surface-container-high card with the 120dp header slots); androidx ships the input as a display MODE of one dialog and the calendar↔input toggle needs mode-state, so nsh keeps the input mode its own component (the toggle gap stays under notExposed.inputModeToggle)',
    source: 'md.comp.date-input.modal.* rows → comp.dateInput.modal.* (container 328×512 @extra-large @L3; header 328×120; headline headline-large on-surface-variant; supporting label-large on-surface-variant); androidx DateInputModalTokens.kt agrees on every row',
    container: {
      elevation: 'level3',
      shape: 'extraLarge',
      width: 328,
      height: 512,
    },
    header: {
      height: 120,
      headlineType: 'headlineLarge',
      supportingType: 'labelLarge',
    },
    appliedIn: 'comp.dateInput.modal.* (tokens.ts, DATE_INPUT_TOKENS / DATE_INPUT_TOKEN_NAME = "dateInput") — the values quoted below are that definition\'s provenance',
  },
  notExposed: {
    $comment: 'official data or behaviors transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    monthYearMenus: 'the docked month/year dropdown buttons + menus (see docked.menuButton/docked.menu) — the API navigates with prev/next only; no Menu host in the API',
    yearSelection: 'md.comp.date-picker.modal.year-selection.* (the year picker view: 72×36 rows, body-large labels, selected primary/on-primary, unselected on-surface-variant, on-surface-variant/on-primary state layers, full shape — 24 rows captured as a group): the API has no year-picker view; navigation stays month-grained',
    rangeSelection: 'md.comp.date-picker.modal.range-selection.* (active indicator secondary-container @full @40, in-range label on-secondary-container, month subhead title-small on-surface-variant, range header 128dp/title-large, range container @L0 @none — 30 rows incl. the three \'.opcaity\'-typo rows the hub itself annotates \'Fixed spelling\'): belongs to date-range-picker.tsx\'s own rebuild — captured here once because the rows live in THIS hub set',
    inputModeToggle: 'the edit/calendar icon switching modal calendar ↔ modal input (hub guidelines Behavior + accessibility.md use cases) — neither variant toggle exists in the API',
    closeIcon: 'the modal header\'s nav icon button (anatomy \'Icon button\') — the legacy dialog has no close affordance; scrim/Escape/confirm close (additive Escape recorded in prior-build delta)',
    swipeNavigation: 'hub guidelines: \'To navigate across months, swipe horizontally\' (modal) — no pan handler in the API; chevrons only',
    keyboardNavigation: 'the hub keyboard table\'s picker keys (Page up/down, Home/End, Shift+Page up/down, Shift+M/Y) — the framework\'s focus machinery, not re-implemented (behavior.keyboard)',
    responsiveScaling: 'hub guidelines Responsive layout: \'The sizing of the docked and modal date picker components don\'t scale responsively\' — honored trivially (fixed 360 widths); recorded because it is a published requirement, not an accident',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence recorded.',
    containerHeight: 'modal container height: hub 524dp vs androidx DatePickerModalTokens.ContainerHeight = 568dp — hub applied (524), the androidx value recorded here',
    tonalElevation: 'androidx DatePickerDefaults.TonalElevation = ElevationTokens.Level0 (DatePickerDialog tonalElevation param; DatePicker.kt line ~790) — the Surface adds no tint of its own; the tonal color row (surface-container-high) carries the tint and elevation is the level-3 shadow. Matches the applied rendering; nothing to reconcile.',
    dockedTokens: 'androidx ships NO docked date-picker token file in the snapshot (only DatePickerModalTokens/DateInputModalTokens) — docked geometry/typography is hub-only evidence',
    outsideMonth: 'androidx DatePicker.kt renders out-of-month days with in-composite content (no token file distinction); the hub docked set\'s on-surface@0.38 row wins — no live conflict',
    headerPaddings: 'androidx DatePickerTitlePadding/DatePickerHeadlinePadding (24/12/16 and 24/12/12) are internal (private) values grounding the modal header insets — recorded as engineering grounding, not a conflict (the hub publishes no header padding rows)',
  },
} satisfies DatePickerTokenData
