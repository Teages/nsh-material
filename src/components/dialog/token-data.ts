/**
 * Dialog design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.dialog + md.comp.full-screen-dialog — the DIALOG family's NON-token design data. Every hub TOKEN row (color, elevation, shape, LENGTH, TYPOGRAPHY) is a component token now: ./tokens.ts defines md.comp.dialog.* (container, with-icon icon, headline, supporting text, action label + three interaction states, with-divider rule, the androidx scrim extension) and md.comp.fullScreenDialog.* (container, header container, header on-scroll container, header icon, header headline, header action + states, with-divider rule) with the source citations, the row inventory and the hub-vs-androidx deltas in its header. THIS file carries the hub §Measurements values that are NOT token rows (the 280/560dp width bounds, the 24dp padding, the alignment rows, the action/row gaps, the full-screen header inset and content padding), the behavior/motion records, and the transcribed-not-applied notes (deprecated rows, the full-screen action-bar bug rows, not-exposed guidance). Sources resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta with evidence; deprecated rows are transcribed, never applied.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface DialogTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    basic: string
    fullScreen: string
  }
  measurement: {
    $comment: string
    container: {
      source: string
      minWidth: number
      minWidthSource: string
      maxWidth: number
      maxWidthSource: string
      padding: number
      paddingSource: string
      sideInset: number
      sideInsetSource: string
      rowGap: number
      rowGapSource: string
    }
    headline: {
      source: string
      alignWithIcon: 'center' | 'start'
      alignWithIconSource: string
      alignWithoutIcon: 'center' | 'start'
      alignWithoutIconSource: string
    }
    action: {
      source: string
      spaceBetween: number
      spaceBetweenSource: string
      bodyToActions: number
      bodyToActionsSource: string
      extraSpaceAbove: number
      extraSpaceAboveSource: string
    }
    fullScreen: {
      source: string
      headerInset: number
      headerInsetSource: string
      contentPadding: number
      contentPaddingSource: string
    }
  }
  fullScreen: {
    $comment: string
    applied: boolean
    exposedNote: string
    source: string
    actionBarBugRows: string
    dividerDeprecated: string
    containerWidth: string
  }
  behavior: {
    pressFeedback: string
    actions: string
    dismissal: string
    escape: string
    a11y: string
    width: string
    spacingModel: string
    scrolling: string
    targets: string
  }
  motion: {
    $comment: string
    enter: string
    exit: string
    scaleNote: string
  }
  notExposed: {
    $comment: string
    focusIndicator: {
      source: string
      status: string
    }
    stackedActions: {
      source: string
      whyNotExposed: string
    }
    fullScreenOnScrollHeader: {
      source: string
      whyNotExposed: string
    }
    autoScrollDivider: {
      source: string
      whyNotExposed: string
    }
    customPosition: {
      source: string
      whyNotExposed: string
    }
    precisionPointerPaddings: string
  }
  androidxDelta: {
    $comment: string
    precisionPointerPaddings: string
    tonalElevation: string
    buttonContentColor: string
    scrim: string
    fullScreenDialogCompose: string
    focusIndicator: string
  }
}

/** `dialog` design data — values transcribed with their sources in the records below. */
export const DIALOG_TOKEN_DATA = {
  $comment: 'md.comp.dialog + md.comp.full-screen-dialog — the DIALOG family\'s NON-token design data. Every hub TOKEN row (color, elevation, shape, LENGTH, TYPOGRAPHY) is a component token now: ./tokens.ts defines md.comp.dialog.* (container, with-icon icon, headline, supporting text, action label + three interaction states, with-divider rule, the androidx scrim extension) and md.comp.fullScreenDialog.* (container, header container, header on-scroll container, header icon, header headline, header action + states, with-divider rule) with the source citations, the row inventory and the hub-vs-androidx deltas in its header. THIS file carries the hub §Measurements values that are NOT token rows (the 280/560dp width bounds, the 24dp padding, the alignment rows, the action/row gaps, the full-screen header inset and content padding), the behavior/motion records, and the transcribed-not-applied notes (deprecated rows, the full-screen action-bar bug rows, not-exposed guidance). Sources resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta with evidence; deprecated rows are transcribed, never applied.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/dialogs/specs.md (2026-05-18 snapshot) — token sets md.comp.dialog (45 rows) + md.comp.full-screen-dialog (56 rows); the \'Basic dialog measurements\' and \'Full-screen dialog measurements\' tables; guidelines.md (two variants, the two-action rules, dismissal, scrolling, adaptive/window-size guidance); accessibility.md (alert-dialog role on web, initial focus, keyboard table, labeling); overview.md',
    androidx: 'androidx-material3 AlertDialog.kt + tokens/DialogTokens.kt (per-file VERSION header v0_210) + Scrim.kt + tokens/ScrimTokens.kt — AlertDialogDefaults (dialogPadding, textPadding, DialogMinWidth/DialogMaxWidth, ButtonsMainAxisSpacing/ButtonsCrossAxisSpacing, IconPadding/TitlePadding, icon centering, title center-when-icon), the AlertDialogFlowRow ordering note',
  },
  naming: {
    $comment: 'The hub names TWO dialog token SETS, and the family owns one registration name per set (the Tabs precedent) — the legacy nested comp.dialog.fullScreen.* block is gone.',
    basic: 'md.comp.dialog → comp.dialog.* (DIALOG_TOKEN_NAME) — the modal card over a scrim: icon?/headline/supporting text/divider?/actions (the applied set)',
    fullScreen: 'md.comp.full-screen-dialog → comp.fullScreenDialog.* (FULL_SCREEN_DIALOG_TOKEN_NAME) — the whole-screen form surface with a pinned header (applied 2026-10-30 by FullScreenDialog)',
  },
  measurement: {
    $comment: 'hub §Measurements / androidx constants that are NOT component token rows — the geometry the renderer applies AROUND the token rows in ./tokens.ts. CONVENTIONS engine ruling 3: headless layout is unreadable, so these are data pins here and CDP-computed-styles evidence on the packaged build.',
    container: {
      source: 'md.comp.dialog \'Basic dialog measurements\' + the full-screen table; androidx AlertDialogDefaults',
      minWidth: 280,
      minWidthSource: 'measurements \'Minimum width | 280dp\' / \'Container width | Min 280dp; Max 560dp\'; androidx DialogMinWidth = 280.dp',
      maxWidth: 560,
      maxWidthSource: 'measurements \'Maximum width | 560dp\'; androidx DialogMaxWidth = 560.dp — the card sizes to its content between the bounds (the prior-build change records the legacy fixed-280 card)',
      padding: 24,
      paddingSource: 'measurements \'Top/Left/right/bottom padding | 24dp\'; androidx dialogPadding = PaddingValues(all = 24.dp) (the precision-pointer flag\'s 20dp variant is flag-gated off — androidxDelta.precisionPointerPaddings)',
      sideInset: 24,
      sideInsetSource: 'ENGINEERING CONSTANT, not a token: the overlay insets the card horizontally so a content-wide (up to 560dp) card never touches a narrow screen\'s edges; the value mirrors the container padding. androidx reaches the same effect through the platform default window width (DialogProperties.usePlatformDefaultWidth) whose margins are not tokenized.',
      rowGap: 16,
      rowGapSource: 'measurements \'Padding between icon and title | 16dp\' + \'Padding between title and body | 16dp\' — ONE base gap serves both rows because both measure 16dp; the body→actions 24dp row is the base gap plus action.extraSpaceAbove (see measurement.action)',
    },
    headline: {
      source: 'md.comp.dialog measurements alignment rows; androidx\'s title Box alignment',
      alignWithIcon: 'center',
      alignWithIconSource: 'measurements \'Alignment with icon | Center-aligned\'; androidx aligns the title CenterHorizontally when an icon is present',
      alignWithoutIcon: 'start',
      alignWithoutIconSource: 'measurements \'Alignment without icon | Start-aligned\'; androidx aligns the title Start without an icon — the prior-build change records the legacy always-start',
    },
    action: {
      source: 'md.comp.dialog measurements button rows; androidx AlertDialogDefaults',
      spaceBetween: 8,
      spaceBetweenSource: 'measurements \'Padding between buttons | 8dp\'; androidx ButtonsMainAxisSpacing = 8.dp (ButtonsCrossAxisSpacing = 8.dp too — the stacked case is notExposed.stackedActions)',
      bodyToActions: 24,
      bodyToActionsSource: 'measurements \'Padding between body and actions | 24dp\'; androidx textPadding = PaddingValues(bottom = 24.dp) (the precision-pointer 16dp variant is flag-gated off)',
      extraSpaceAbove: 8,
      extraSpaceAboveSource: 'DERIVATION, not an independent token: the card column\'s base row gap is measurement.container.rowGap (16dp, the icon→title / title→body measurements), so the actions row adds 24 − 16 = 8dp of top padding when a body/form sits directly above it (without the divider). Composed from the two published rows, asserted in the suite.',
    },
    fullScreen: {
      source: 'md.comp.full-screen-dialog \'Full-screen dialog measurements\' table',
      headerInset: 16,
      headerInsetSource: 'ENGINEERING CONSTANT, not a hub row: the header row\'s own horizontal inset (the measurements\' \'Top/left/right padding 24dp\' row governs the CONTENT block; the leading 48dp IconButton target supplies the rest of the header\'s visual lead). Recorded so the renderer holds no literal.',
      contentPadding: 24,
      contentPaddingSource: 'measurements \'Top/left/right padding | 24dp\' — applied to the content block below the header (no bottom row is published: content runs to the bottom edge; a caller-pinned footer is the caller\'s layout)',
    },
  },
  fullScreen: {
    $comment: 'The hub\'s SECOND dialog set (md.comp.full-screen-dialog, 56 rows) — transcribed in full, APPLIED 2026-10-30 by FullScreenDialog; the token rows live in ./tokens.ts (comp.fullScreenDialog.*).',
    applied: true,
    exposedNote: 'APPLIED 2026-10-30 — rendered by FullScreenDialog (full-bleed surface + pinned 56dp header with the close icon); the hub\'s compact-window-only guidance and the discard-confirmation on dismiss are caller-gated. The action-bar rows stay unrendered (the bug annotation below); the header carries the action.',
    source: 'md.comp.full-screen-dialog.* rows + the \'Full-screen dialog measurements\' table (container shape 0dp, container width max 560dp, header 56dp high × container width, bottom action bar 56dp × container width, top/left/right padding 24dp, between elements 8dp, divider 1dp, close icon 24dp, headline start-aligned)',
    actionBarBugRows: 'action-bar.container.height = 56dp / container.color = surface / container.elevation = level0 / on-scroll.container.elevation = level2, the whole action-bar.label-text.* group (label-large set, primary) and action-bar.{hover,focus,pressed}.{label-text.color, state-layer.color, state-layer.opacity} — every one annotated \'Bug: should not have been created. If needed, copy to your own tokens.\' Recorded, never tokenized (20 of the set\'s 56 rows).',
    dividerDeprecated: 'with-divider.divider.color = md.sys.color.surface-variant / divider.height = 1dp — deprecated with the md.comp.divider.{color,thickness} redirect. The nested leaves are DELETED from the component contract; Dialog and FullScreenDialog render the standalone ../divider component, so comp.divider.* is the live override path. The old values remain here only as history.',
    containerWidth: 'measurements \'Container width | Container width; Max 560dp\' — recorded-not-applied: the width cap matters only on non-compact windows, where the hub says to use the basic dialog instead; this API exposes no window size class, so the surface fills its host.',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): the dialog\'s OWN surfaces draw no ripple — the scrim is a plain dismiss tapper (androidx Scrim.kt dismisses through detectTapGestures: no indication) and the card is a non-interactive container (it swallows presses so they never reach the scrim); the ACTION buttons carry the Material ink — Android\'s native android.ripple, the ported ink elsewhere — via their Button token machinery. No state-layer overlay children anywhere.',
    actions: 'hub guidelines: max two actions; two = one confirming + one dismissing; a single action must be an acknowledgement; the confirmation button sits closest to the trailing edge (the dismiss action to its left); text buttons render next to one another (stacked = notExposed.stackedActions); confirming actions may be disabled until a choice is made, dismissive actions never — DialogAction.disabled.',
    dismissal: 'the scrim tap and Escape walk onDismiss (Keyboard.dismiss() first); an action press calls the action\'s own handler — the caller closes by flipping `open` (the legacy contract unchanged)',
    escape: 'while open — a keymap \'escape\' binding with when:\'always\' (the DEFAULT would drop Escape while a focused input holds the keyboard focus — keymap.rs edits_text treats every non-typing key as one the input may use, and Escape-while-editing is exactly when the dialog must close); unbound by the effect\'s cleanup. Multiple simultaneous bindings: nsh runs only the NEWEST per Escape (library.tsx nested-dialogs precedent) — the topmost dialog closes first.',
    a11y: 'the overlay carries role \'alert\' labeled with the headline (hub accessibility.md: \'On web, basic dialogs should have the alert dialog role\'; \'The accessibility label for a dialog is typically the same as the dialog\'s title or headline\'). Initial focus on the first interactive element and Tab/Shift+Tab cycling are the framework\'s focus machinery (hub keyboard table), not re-implemented here.',
    width: 'basic card minWidth 280 / maxWidth 560, content-driven between the bounds (measurements \'Container width | Min 280dp; Max 560dp\'), centered over the scrim with measurement.container.sideInset',
    spacingModel: 'the card column spaces its anatomy rows at measurement.container.rowGap (16dp — the icon→title and title→body measurements); the actions row adds measurement.action.extraSpaceAbove (8dp) over that gap when a body/form sits directly above it, so body→actions = 24dp (measurement.action.bodyToActions); the optional divider rides the same 16dp gap on both sides (engineering — the deprecated rows publish only color/height).',
    scrolling: 'hub guidelines Scrolling: \'Most dialog content should avoid scrolling. Even when scrolling is required, the dialog title is pinned at the top, with buttons pinned at the bottom\' — the basic card keeps its natural height (no inner Scroll in the API); long bodies wrap',
    targets: 'the 40dp action text buttons lift to the 48dp minimum through Button\'s own hitSlop (button.tsx hitSlopForTarget); the scrim covers the whole screen',
  },
  motion: {
    $comment: 'Neither source tokenizes dialog motion (the hub motion system directs the overlay pairing instead; androidx has no dialog transition tokens in the snapshot). The legacy build\'s values are kept — documented approximations, not token rows.',
    enter: 'scrim fadeIn + card opacity 0→1 with scale 0.8→1 on ENTER_OVERLAY (emphasized decelerate, 400ms — ./motion)',
    exit: 'scrim fadeOut + card opacity 1→0 with scale 1→0.9 on EXIT_OVERLAY (emphasized accelerate, 200ms); the overlay unmounts only when both finish (exit bookkeeping: only the LATEST exit may unmount — an interrupted exit can never tear down a newer one)',
    scaleNote: 'the 0.8 enter / 0.9 exit scale factors are the M3 dialog scale-in approximation carried from the legacy build (no numeric spec in either snapshot)',
  },
  notExposed: {
    $comment: 'official data or behaviors transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    focusIndicator: {
      source: 'NEITHER dialog set publishes a focus.indicator.* row (the md.comp.dialog and md.comp.full-screen-dialog tables carry none), and the dialogs own no focusable surface element: their focusable children are the hosted Buttons (./button), which draw their own focus styles.',
      status: 'No component row is invented. The sys md.sys.state.focusIndicator.{thickness,outerOffset} addresses exist for a theme (both null by default — the pinned snapshots publish no numeric values), but no dialog leaf reads them: there is no dialog-owned keyboard focus stop to carry a ring. Recorded, not applied.',
    },
    stackedActions: {
      source: 'androidx AlertDialogFlowRow kdoc: \'The confirm button comes BEFORE the dismiss button when stacked vertically, but AFTER the dismiss button when stacked horizontally\' (cross-axis spacing 8dp — hub guidelines: \'Stacked buttons accommodate longer button text... Confirming actions appear above dismissive actions\')',
      whyNotExposed: 'the renderer lays the actions out in one non-wrapping row (the horizontal arrangement the hub diagrams show); stacking needs a wrap primitive and a width signal',
    },
    fullScreenOnScrollHeader: {
      source: 'md.comp.full-screen-dialog.header.on-scroll.container.{color,elevation} = surface-container / md.sys.elevation.level2',
      whyNotExposed: 'no scroll signal in the API — the header renders the resting rows only; the token leaves are transcribed (comp.fullScreenDialog.header.onScroll.container.*) and listed unconsumed',
    },
    autoScrollDivider: {
      source: 'the hub anatomy \'Divider (optional)\' + guidelines Scrolling (pinned title/buttons); MDC-Android shows the divider above the buttons while the text scrolls',
      whyNotExposed: 'the divider is caller-gated (additive `divider` prop); auto-showing on overflow needs content measurement the basic API doesn\'t do',
    },
    customPosition: {
      source: 'hub guidelines (adaptive design): basic dialogs \'can be custom-positioned\' on medium windows and on expanded windows \'respecting a 56dp margin from the edges of the screen\'',
      whyNotExposed: 'no positioning API — the dialog is centered over the scrim (the legacy build had none)',
    },
    precisionPointerPaddings: 'see androidxDelta.precisionPointerPaddings — androidx\'s flag-gated 20/16 paddings',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence recorded. The two sources AGREE on every core row here (container color/elevation/shape, headline/supporting/action colors + typescales, icon color/size, 280/560 width, the 24/16/16/24/8 spacing ladder) — the entries are behavioral notes, not value conflicts.',
    precisionPointerPaddings: 'androidx AlertDialogDefaults.dialogPaddingValue = 20dp and textPaddingValue = 16dp under the shouldUsePrecisionPointerComponentSizing flag (default off → 24/24 = the hub values) — the flag variant is recorded-not-applied',
    tonalElevation: 'androidx AlertDialogDefaults.TonalElevation = 0.dp — the Surface adds no tint of its own; the tonal color row (surface-container-high) carries the tint and elevation is the level-3 shadow. Matches the applied rendering; nothing to reconcile.',
    buttonContentColor: 'androidx provides DialogTokens.ActionLabelTextColor (primary) as the button CONTENT color, but notes TextButtons ignore it (they use their own variant colors) — the renderer hosts actions as text Buttons (ONE renderer) and passes comp.dialog.action.* (label typography + color + the three interaction rows) INTO that renderer through one nested theme scope around the action row (`comp.button.text.*` and `comp.button.small.labelText`, ../button/action-theme.ts). So the values androidx says TextButtons ignore are the values the Button paints here: the hosted Button\'s own set is the fallback the projection replaces, not a reason to leave the rows unread. An app override of comp.dialog.action.* reaches the real label; the disabled action deliberately keeps the Button\'s disabled contract (neither set publishes an action disabled row).',
    scrim: 'neither hub set has a scrim row; androidx ScrimTokens.ContainerColor/ContainerOpacity (scrim @ 0.32) is the applied extension — the dialog/bottom-sheet/side-sheet/drawer ruling',
    fullScreenDialogCompose: 'androidx ships NO full-screen dialog composable (the pinned snapshot has only AlertDialog.kt / DatePickerDialog.kt / TimePickerDialog.kt) — the hub guidance is the authority for comp.fullScreenDialog.*; there is no Compose counterpart to trace',
    focusIndicator: 'no focus-indicator rows exist in either source for dialogs — see notExposed.focusIndicator',
  },
} satisfies DialogTokenData
