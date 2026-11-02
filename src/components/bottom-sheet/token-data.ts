/**
 * BottomSheet design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.sheet.bottom — the NON-COLOR columns (shape, elevation, max width, content padding, the drag-handle geometry, behavior/motion/notExposed notes). The COLOR rows (container surface-container-low, drag handle on-surface-variant, scrim @ 0.32) are component TOKENS now: they live as references plus the scrim-opacity literal in src/components/bottom-sheet/tokens.ts. The hub ships ONE set covering both variants ('Besides this [the scrim], both variants of bottom sheets have the same specs'): the container/drag-handle/elevation/shape rows apply to modal AND standard alike; the modal-specific behavior (scrim, blocking, initial-position cap) lives in the guidelines, not token rows. Active rows are applied; the deprecated rows (surface-tint layer, drag-handle opacity 0.4) are transcribed under `deprecated`, never applied. Source conflicts resolve per the token provenance notes: hub wins over androidx; divergences live in androidxDelta with evidence. The hub set has NO scrim rows — the scrim rides androidx ScrimDefaults (androidxDelta.scrim).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface BottomSheetTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    modal: string
    standard: string
  }
  container: {
    source: string
    shapeTopSource: string
    modalElevationSource: string
    standardElevationSource: string
    maxWidth: number
    maxWidthSource: string
    maxHeight: string
    maxHeightSource: string
    contentPaddingHorizontal: number
    contentPaddingSource: string
  }
  dragHandle: {
    source: string
    widthSource: string
    heightSource: string
    verticalPadding: number
    verticalPaddingSource: string
    shapeRadius: number
    shapeRadiusSource: string
    alignment: string
    alignmentSource: string
  }
  motion: {
    $comment: string
    enter: string
    exit: string
    drag: string
    reducedMotion: string
  }
  behavior: {
    pressFeedback: string
    dismissal: string
    escape: string
    handle: string
    detents: string
    content: string
  }
  androidxDelta: {
    $comment: string
    scrim: string
    hideMotion: string
    showMotion: string
    dragThresholds: string
    handleInteractivity: string
    windowInsets: string
  }
  notExposed: {
    $comment: string
    detents: {
      source: string
      whyNotExposed: string
    }
    minimizedShape: {
      source: string
      whyNotExposed: string
    }
    focusIndicator: {
      source: string
      whyNotExposed: string
    }
    floatingAdaptation: {
      source: string
      whyNotExposed: string
    }
    predictiveBack: {
      source: string
      whyNotExposed: string
    }
    dragHandleElementSlot: {
      source: string
      whyNotExposed: string
    }
    scrimA11yLabel: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `bottom-sheet` design data — values transcribed with their sources in the records below. */
export const BOTTOM_SHEET_TOKEN_DATA = {
  $comment: 'md.comp.sheet.bottom — the NON-COLOR columns (shape, elevation, max width, content padding, the drag-handle geometry, behavior/motion/notExposed notes). The COLOR rows (container surface-container-low, drag handle on-surface-variant, scrim @ 0.32) are component TOKENS now: they live as references plus the scrim-opacity literal in src/components/bottom-sheet/tokens.ts. The hub ships ONE set covering both variants (\'Besides this [the scrim], both variants of bottom sheets have the same specs\'): the container/drag-handle/elevation/shape rows apply to modal AND standard alike; the modal-specific behavior (scrim, blocking, initial-position cap) lives in the guidelines, not token rows. Active rows are applied; the deprecated rows (surface-tint layer, drag-handle opacity 0.4) are transcribed under `deprecated`, never applied. Source conflicts resolve per the token provenance notes: hub wins over androidx; divergences live in androidxDelta with evidence. The hub set has NO scrim rows — the scrim rides androidx ScrimDefaults (androidxDelta.scrim).',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/bottom-sheets/specs.md (2026-05-18 snapshot) — token set md.comp.sheet.bottom (13 rows); measurements table (drag handle alignment/padding, top margin, width 640 max, height variable); guidelines.md (two variants, modal visibility cap 50%, dismissal paths, detents/preset heights, drag-handle selecting, scrolling); accessibility.md (48dp interactive top area, focusable labeled handle, Space/Enter toggles heights); overview.md (\'Differences from M2\': 28dp top corner, 640dp max width, optional handle with 48dp hit target). The set was previously transcribed in the audit mapping table (§276 \'modal bottom sheet\' row)',
    androidx: 'androidx-material3 (v0_11_0) ModalBottomSheet.kt + BottomSheet.kt (standard) + SheetDefaults.kt (BottomSheetDefaults: ExpandedShape/HiddenShape/ContainerColor/Elevation/ScrimColor/SheetMaxWidth 640/DragHandle with 22dp vertical padding/PositionalThreshold 56dp/VelocityThreshold 125dp) + tokens/SheetBottomTokens.kt (v0_210) + tokens/ScrimTokens.kt (ContainerOpacity 0.32f)',
  },
  naming: {
    $comment: 'The hub names two variants: standard and modal; \'Besides this [the scrim], both variants have the same specs\'. androidx implements the modal side as ModalBottomSheet (scrim + dialog window) and the standard side as BottomSheet (anchored in-layout, SheetValue Hidden/PartiallyExpanded/Expanded). The API maps: variant \'modal\' (default — the pre-rebuild component exactly) / \'standard\' (permanently visible inline dock; `open` ignored, matching the navigation-drawer standard-dock rule). STANDARD HAS NO DISMISSAL MACHINERY: no scrim, no Escape binding, no drag-to-dismiss (its collapse/expand anchors are the detents gap, notExposed.detents); the caller gates it by rendering. onDismiss is modal-only.',
    modal: 'md.comp.sheet.bottom modal behavior over the shared rows — scrim overlay + docked sheet (surface-container-low @ level1), scrim tap / Escape / drag-down / handle press dismiss via onDismiss',
    standard: 'the same container rows docked inline (surface-container-low @ level1 per the set\'s standard.container.elevation row — both variants rest at level1); androidx BottomSheet/BottomSheetScaffold styling at BottomSheetDefaults',
  },
  container: {
    source: 'md.comp.sheet.bottom.docked.container.* rows + the measurements table; androidx BottomSheetDefaults + SheetBottomTokens. The container COLOR row (surface-container-low) is a component token: src/components/bottom-sheet/tokens.ts md.comp.bottom-sheet.container.',
    shapeTopSource: 'md.comp.sheet.bottom.docked.container.shape — now the token comp.sheet.bottom.docked.container.shape (corner extraLarge, 28dp top corners, 0 bottom); applied as per-corner radii (borderTopLeftRadius/borderTopRightRadius per the CONVENTIONS engine ruling 4)',
    modalElevationSource: 'md.comp.sheet.bottom.docked.modal.container.elevation — now the token comp.sheet.bottom.docked.modal.container.elevation (md.sys.elevation.level1; androidx DockedModalContainerElevation = Level1)',
    standardElevationSource: 'md.comp.sheet.bottom.docked.standard.container.elevation — now the token comp.sheet.bottom.docked.standard.container.elevation (level1; androidx DockedStandardContainerElevation = Level1)',
    maxWidth: 640,
    maxWidthSource: 'measurements table \'Width: Full width, up to max-width 640dp\'; androidx SheetMaxWidth = 640.dp — agree. Applied as maxWidth + horizontal centering on the modal card (see the prior-build change)',
    maxHeight: '80%',
    maxHeightSource: 'HOUSE cap (prior-build delta): the pre-rebuild max-h-[80%] content cap is kept — the hub caps only the INITIAL POSITION at 50% of screen height (guidelines Visibility) with expansion beyond it as a detent (notExposed.detents); with no detent machinery an 80% cap + the caller\'s own internal Scroll keeps tall content reachable, while a 50% cap would hide it',
    contentPaddingHorizontal: 16,
    contentPaddingSource: 'HOUSE continuity, NOT tokens: the hub/androidx pad nothing around the sheet content (androidx passes contentWindowInsets = safeDrawing bottom+top only — safe-area padding, which the nsh host applies per the root-view convention). The legacy build\'s px-4 (16) around caller content is kept so existing content keeps its insets; callers opt out via style overrides',
  },
  dragHandle: {
    source: 'md.comp.sheet.bottom.docked.drag-handle.* rows + the measurements table; androidx BottomSheetDefaults.DragHandle + SheetBottomTokens.DockedDragHandle*. The handle COLOR row (on-surface-variant, full alpha) is a component token: src/components/bottom-sheet/tokens.ts md.comp.bottom-sheet.dragHandle. The set\'s drag-handle.opacity = 0.4 row is DEPRECATED (see the old ledger (git history)).',
    widthSource: 'md.comp.sheet.bottom.docked.drag-handle.width — now the token comp.sheet.bottom.docked.dragHandle.width (32dp)',
    heightSource: 'md.comp.sheet.bottom.docked.drag-handle.height — now the token comp.sheet.bottom.docked.dragHandle.height (4dp)',
    verticalPadding: 22,
    verticalPaddingSource: 'measurements table \'Drag handle padding top/bottom 22dp\'; androidx DragHandleVerticalPadding = 22.dp (the DragHandle composable\'s Modifier.padding(vertical = 22.dp)) — agree. Applied as the handle wrapper\'s paddingTop/paddingBottom (the host press area becomes 32×48 — the 48dp interactive top strip the a11y page reserves)',
    shapeRadius: 2,
    shapeRadiusSource: 'androidx DragHandle shape = MaterialTheme.shapes.extraLarge (28dp) on a 32×4 handle — the radius clamps to half the 4dp height → a full pill (2). Applied as cornerRadius(\'full\', height) = 2, the exact clamped value',
    alignment: 'center',
    alignmentSource: 'measurements table \'Drag handle alignment (horizontal): Center\'; androidx centers the DragHandle in the sheet column — agree',
  },
  motion: {
    $comment: 'The hub sheet set defines NO motion tokens. androidx BottomSheet.kt pins the scheme: showMotion = defaultSpatialSpec, hideMotion = fastEffectsSpec, anchoredDraggableMotion = defaultSpatialSpec; the modal scrim alpha animates on DefaultEffects (animateFloatAsState). The legacy machinery is kept: the sheet enters on the default-SPATIAL spring from the off-screen park, the exit pairs the y timing with the scrim fade at the motion.ts overlay pairing, the unmount awaits both.',
    enter: 'sheet translateY spring SPRING_DEFAULT_SPATIAL (./motion — the documented approximation of androidx\'s defaultSpatialSpec scheme spring) from the 400pt park below the bottom edge (OFFSCREEN — the legacy engineering park; androidx springs from the Hidden anchor = the sheet\'s own height); scrim fadeIn on the ENTER_OVERLAY pairing (drawer/dialog family precedent; androidxDelta.scrimMotion records androidx\'s DefaultEffects fade)',
    exit: 'y timing to the park + scrim fadeOut, both at the EXIT_OVERLAY pairing (emphasized accelerate 200ms; androidxDelta.hideMotion records androidx\'s fastEffectsSpec); the unmount waits for both (seq-guarded — only the latest exit reports); a re-open mid-exit re-parks, re-springs and replays the scrim fade',
    drag: 'pan y bound on the card (the same value the enter spring and exit timing drive, so a grab mid-animation takes over where the animation is); thresholds are ./motion engineering constants (SWIPE_DISMISS_VELOCITY 500pt/s, SWIPE_DISMISS_DISTANCE 0.4× the measured height) — androidxDelta.dragThresholds records androidx\'s PositionalThreshold 56dp / VelocityThreshold 125dp between ANCHORS; our single-anchor gesture only decides dismiss-vs-settle-back',
    reducedMotion: 'motions follow the system reduced-motion setting natively (nsh animation.md)',
  },
  behavior: {
    pressFeedback: 'NO ripple or state layer on the sheet chrome: md.comp.sheet.bottom defines no hover/focus/pressed rows (the only state rows are the focus indicator — notExposed.focusIndicator), so the scrim and the drag handle are plain press hosts with no pressed visuals. Content children (menu items, buttons) carry their own components\' ripple strategy. This matches androidx: its Scrim clicks with indication = null and its DragHandle is a non-interactive Surface',
    dismissal: 'MODAL (hub guidelines): dismissed by tapping the scrim, swiping the sheet down, using a close affordance, or selecting an action — the COMPONENT keeps dismissal caller-owned: content presses call their own handlers only (androidx parity; the caller closes in the handler), while the scrim tap, Escape, the drag past the threshold and the DEFAULT handle press all walk one path: Keyboard.dismiss() (an open software keyboard never lingers over the dismissed sheet) then onDismiss. STANDARD: no dismissal paths (the caller unmounts it)',
    escape: 'modal only, while open — a keymap \'escape\' binding with when:\'always\' (the framework\'s default would drop Escape while a focused input holds the keyboard focus — keymap.rs edits_text\'s catch-all); walks the scrim-tap path; scoped to modal && open by an effect + cleanup so the standard dock never binds',
    handle: 'the hub a11y table makes the drag handle a labeled BUTTON toggling the sheet through its preset heights (or closing it), and \'Differences from M2\' gives it an accessible 48dp hit target. Applied: role button + accessibilityLabel (default \'Drag handle\' — androidx\'s contentDescription string), press area 32×48 (22+4+22), Space/Enter activation via the nsh button machinery. Default press: modal → the dismissal path (with one content height there are no presets to cycle — the guideline\'s \'or close the sheet\' arm); standard → no-op. onHandlePress overrides both. androidxDelta.handleInteractivity records androidx\'s non-interactive handle',
    detents: 'recorded honestly in notExposed.detents — nothing in the hub set tokenizes heights/detents; see there for what nsh CAN and CANNOT express vs androidx\'s anchored-drag physics',
    content: 'children render directly below the handle; give them your own <Scroll> when content may exceed the 80% cap (hub Scrolling: \'Bottom sheets should be scrollable when their content exceeds the initial viewable height\')',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence or androidx addition recorded.',
    scrim: 'the hub set has NO scrim rows. androidx ScrimDefaults (md.sys.color.scrim @ 0.32) applied. The drawer JSON\'s androidxDelta.scrim records the hub DRAWER annotation \'Use Neutral-Variant10 at 50% for scrims instead\' — that annotation belongs to the drawer set, is absent from md.comp.sheet.bottom, and stays unadopted here (scrim @ 32% keeps the overlay family — dialog/drawer/sheet — uniform)',
    hideMotion: 'androidx hideMotion = fastEffectsSpec (and the scrim alpha rides DefaultEffects); the exit runs on the motion.ts overlay exit pairing (emphasized accelerate 200ms) — the drawer/dialog family pairing; end states equal',
    showMotion: 'androidx showMotion = defaultSpatialSpec — SPRING_DEFAULT_SPATIAL is motion.ts\'s documented approximation of that same scheme spring (constant sources in its header), not a divergence in kind',
    dragThresholds: 'androidx settles between anchors with PositionalThreshold = 56.dp and VelocityThreshold = 125.dp (BottomSheetDefaults internals); our gesture is single-anchor (dismiss vs settle-back) and uses the ./motion SWIPE_DISMISS_* constants — the spec sets no numbers and no anchor set exists to settle between',
    handleInteractivity: 'androidx DragHandle is a Surface with contentDescription only — NOT focusable, NOT clickable. The hub a11y table (role button, Tab focus, Space/Enter toggles heights) wins: ours is a labeled button; the default modal press closes the sheet',
    windowInsets: 'androidx pads content by safeDrawing insets (modalWindowInsets/standardWindowInsets); nsh applies safe areas at the app root (the framework convention) and the component adds none',
  },
  notExposed: {
    $comment: 'official data or behaviors transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    detents: {
      source: 'hub guidelines: \'Bottom sheets can offer an expansion option where the sheet is fully raised and toggled between a collapsed and expanded state\'; \'the initial vertical position of modal bottom sheets is capped at 50% of the screen height\'; contents beyond the cap \'can then be pulled across the full screen\'; measurements \'Top margin 72dp\' (the standard sheet\'s fully-raised top margin) + \'Height: Variable\'. androidx: SheetValue Hidden/PartiallyExpanded/Expanded anchors, PositionalThreshold 56dp / VelocityThreshold 125dp settles, and the ConsumeSwipeWithinBottomSheetBoundsNestedScrollConnection handing overscroll between inner scrollers and the sheet drag',
      whyNotExposed: 'framework limits, recorded here: (1) no window-height signal reaches a component, so the 50%-of-screen initial anchor (and the 72dp raised margin) cannot be computed; (2) no nested-scroll coordination — the pan binds the whole card, and an inner Scroll and the sheet drag cannot hand off overscroll the way androidx\'s nested scroll connection does; (3) no multi-anchor settle machinery. EXPRESSIBLE and applied instead: ONE content-driven height (\'Height: Variable\') with the caller\'s own internal Scroll, drag-to-dismiss with settle-back (motion.drag), and the handle press as the close arm of the cycle. Caller-controlled state machinery is the navigation-drawer pattern. The 80% house cap stands in for the cap (container.maxHeight)',
    },
    minimizedShape: {
      source: 'md.comp.sheet.bottom.docked.minimized.container.shape = md.sys.shape.corner.none; androidx HiddenShape = CornerNone — androidx morphs the shape to square as the sheet drags to its hidden anchor',
      whyNotExposed: 'verified recheck: the row\'s only published value is `corner.none` (0), and androidx reaches it at the Hidden anchor while the drag approaches that anchor. nsh can bind a pan to `y` and can hear onPanStart/onPanEnd, but (a) borderRadius is not in AnimatedValue\'s bindable channels (animation.md: opacity, background/border/text color, shadow, transforms — no radius) and there is no synchronous per-frame JS read of the drag (AnimatedValue.getValue is an async UI-thread read), so the continuous radius morph cannot be expressed; (b) a discrete \'square for the whole drag\' switch would apply the Hidden shape at every drag distance, not the spec\'s minimize-on-approach; (c) the modal surface unmounts after the exit completes, so the square anchor frame is never a resting visible state. Recorded as a framework/shape-channel limit, not a silent token drop.',
    },
    focusIndicator: {
      source: 'md.comp.sheet.bottom.focus.indicator.color = md.sys.color.secondary, thickness = md.sys.state.focus-indicator.thickness, outline.offset = md.sys.state.focus-indicator.outer-offset (androidx FocusIndicatorColor = Secondary)',
      whyNotExposed: 'the sys focus-indicator thickness/offset values are UNPUBLISHED by the hub (search-bar / navigation-drawer precedent: transcribed-not-applied); focus visuals ride the framework focus state. The handle\'s keyboard focus is the focusable surface here',
    },
    floatingAdaptation: {
      source: 'measurements table: \'Top margin (window width > 640dp) 56dp\', \'Start/end margin (window width > 640dp) 56dp\'; the guidelines\' medium/expanded window section (max-width prevents awkward layouts)',
      whyNotExposed: 'needs a window-size signal (no component-visible viewport query — the same framework gap as RTL mirroring). maxWidth 640 + centering IS applied; the 56dp floating margins are not',
    },
    predictiveBack: {
      source: 'androidx ModalBottomSheet/BottomSheet predictive-back scale/dim transformations + settle-to-dismiss (PredictiveBackHandler)',
      whyNotExposed: 'a platform gesture outside the component (navigation-drawer notExposed.predictiveBack precedent). Escape + drag-down cover dismissal',
    },
    dragHandleElementSlot: {
      source: 'androidx dragHandle: (@Composable () -> Unit)? — a caller-replaceable handle slot (pass null to remove it)',
      whyNotExposed: 'the handle is component-drawn anatomy here (dragHandle?: boolean shows/hides it — the hub \'Drag handle (optional)\'); an element slot would bypass the token geometry/color rows, so the boolean shows/hides the component-drawn handle instead of accepting caller geometry',
    },
    scrimA11yLabel: {
      source: 'androidx Scrim(contentDescription = getString(Strings.CloseSheet), onClick) — the scrim announces \'Close sheet\'',
      whyNotExposed: 'no dialog/alert role exists in nsh\'s AccessibilityRole set for an overlay scrim, and the navigation-drawer pattern keeps scrims unlabeled plain press hosts (role/label on a bare View announces nothing meaningful); revisit once nsh exposes an overlay a11y role',
    },
  },
} satisfies BottomSheetTokenData
