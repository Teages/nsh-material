/**
 * SearchView design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.search-view — PROVENANCE plus the NON-token rows. Every hub ROW (container color/elevation, contained background, the header color + type columns, divider color, the full-screen/docked shapes and header heights, the common/contained spacing rows, the contained docked geometry) is a component TOKEN in src/components/search-view/tokens.ts. What stays here is: the source/provenance notes, the docked size budget and the borrowed divider thickness (design measurements), the overlay motion projection (no hub motion rows exist), the a11y action target, the deprecated surface-tint row, and the consumed-by-reference / behavior / notExposed notes. The set is the official M3 search-view token set (36 rows, 'For baseline search view and expressive search when activated'), transcribed from the hub components/search/(specs|guidelines|overview|accessibility).md snapshots (lastmod 2026-05-18, snapshot 2026-05-21) and cross-checked against androidx material3 SearchViewTokens.kt + SearchBar.kt (VERSION v0_210 — the ExpandedFullScreen/Docked search bar surfaces live there). This set OWNS the focused surface that search-bar.json's focusedSurface records as an ownership handoff: the docked / full-screen layouts, the focused 12dp stage margins, the divider and the results container. Rows the embedded SearchBar owns are CONSUMED BY REFERENCE (see consumed), not duplicated.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface SearchViewTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'open/onOpenChange': string
    'query/onChange': string
    'placeholder': string
    'results': string
    'trailing': string
    'onSubmit': string
    'onFocusChange': string
    'variant': string
    'layout': string
    'accessibilityLabel': string
    'class/style': string
  }
  docked: {
    $comment: string
    widthMin: number
    widthMax: number
    heightMin: number
    heightMaxFraction: number
    sizeSource: string
    window: string
    stage: string
  }
  divider: {
    $comment: string
    thickness: number
    thicknessSource: string
    applied: string
  }
  scrim: {
    $comment: string
    hubRequirement: string
    androidxDelta: string
    status: string
  }
  motion: {
    $comment: string
    enter: {
      projection: string
      springs: string
      rise: number
      riseSource: string
    }
    exit: string
    status: string
  }
  consumed: {
    $comment: string
    iconSize: string
    actionTarget: string
    barHeight: string
    containerRows: string
    containedIconLabelGap: string
    slotMachinery: string
    focusMarginMorph: string
    surfaceTintDeprecation: string
  }
  behavior: {
    focusedSearchFlow: string
    submitBehavior: string
    individualStates: string
    scroll: string
    adaptive: string
    predictiveBack: string
  }
  notExposed: {
    $comment: string
    searchBarState: {
      source: string
      status: string
    }
    collapsedBarPress: {
      source: string
      status: string
    }
    inputFieldSlot: {
      source: string
      status: string
    }
    windowInsets: {
      source: string
      status: string
    }
    headerSupportingTextType: {
      source: string
      status: string
    }
    resultsGrouping: {
      source: string
      status: string
    }
    resultsStatusIndicator: {
      source: string
      status: string
    }
    appBarWithSearch: {
      source: string
      status: string
    }
    keyboardFocusOnOpen: {
      source: string
      status: string
    }
  }
}

/** `search-view` design data — values transcribed with their sources in the records below. */
export const SEARCH_VIEW_TOKEN_DATA = {
  $comment: 'md.comp.search-view — PROVENANCE plus the NON-token rows. Every hub ROW (container color/elevation, contained background, the header color + type columns, divider color, the full-screen/docked shapes and header heights, the common/contained spacing rows, the contained docked geometry) is a component TOKEN in src/components/search-view/tokens.ts. What stays here is: the source/provenance notes, the docked size budget and the borrowed divider thickness (design measurements), the overlay motion projection (no hub motion rows exist), the a11y action target, the deprecated surface-tint row, and the consumed-by-reference / behavior / notExposed notes. The set is the official M3 search-view token set (36 rows, \'For baseline search view and expressive search when activated\'), transcribed from the hub components/search/(specs|guidelines|overview|accessibility).md snapshots (lastmod 2026-05-18, snapshot 2026-05-21) and cross-checked against androidx material3 SearchViewTokens.kt + SearchBar.kt (VERSION v0_210 — the ExpandedFullScreen/Docked search bar surfaces live there). This set OWNS the focused surface that search-bar.json\'s focusedSurface records as an ownership handoff: the docked / full-screen layouts, the focused 12dp stage margins, the divider and the results container. Rows the embedded SearchBar owns are CONSUMED BY REFERENCE (see consumed), not duplicated.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/search/specs.md — md.comp.search-view (36 tokens: Color / Layout and Text Baseline + Contained (expressive) groups; \'For baseline search view and expressive search when activated\') + specs Anatomy (\'Search includes a search bar and a container for suggestions and results. The container is empty by default. Use the list component to add content. In the divided (baseline) style, a divider separates the search bar and results.\') + specs Measurements §Focused search (full-screen container full width/full height; docked container min 360dp max 720dp wide, min 240dp max 2/3 of screen height; search bar container height 56dp; leading/trailing padding 16dp; icon-label 4dp) + specs Color (full-screen roles \'Surface container low; …; Surface container high; …\'; docked roles all container-high) + guidelines Focused search layouts (\'Docked opens a list below the search bar, with a scrim covering main content; Full-screen expands to fill the screen\') + guidelines Adaptive (\'Docked layout: Best for medium and expanded windows; Full-screen layout: Default for compact window sizes\'; \'Search suggestions or results should swap from full-screen in compact windows to docked in larger window sizes\') + guidelines Behavior (\'The back icon releases focus, dismisses any suggestions or results, and returns the search bar to its original state\'; \'When search results are queried, the input text should remain visible, but not in focus\') + overview M3 Expressive update (search bar + search view \'collectively named search\')',
    androidx: 'androidx-material3 tokens/SearchViewTokens.kt (v0_210: ContainerColor/ContainerElevation/DividerColor/DockedContainerShape/DockedHeaderContainerHeight/FullScreenContainerShape/FullScreenHeaderContainerHeight/Header*Color/Header*Font) + SearchBar.kt (ExpandedFullScreenSearchBarImpl / ExpandedDockedSearchBarWithGap + SearchBarDefaults.dockedShape/dockedDropdownShape/dockedDropdownGapSize/dockedDropdownScrimColor/InputFieldHeight) + tokens/ScrimTokens.kt (v0_117)',
  },
  apiMapping: {
    '$comment': 'the public API predates the transcription; these entries pin what each prop means in hub terms.',
    'open/onOpenChange': 'the controlled focused-search state — androidx SearchBarState\'s expanded + animateToCollapsed (ExpandedFullScreenSearchBarImpl shows \'if (!state.isExpanded) return\'; onDismissRequest animates to collapsed). FALSE RENDERS NOTHING (the pre-rebuild contract, kept): the caller owns the entry point and flips open from its SearchBar onFocusChange (the hub\'s focused-search flow — \'selecting the entry point opens focused search\'), a navigation action, or a button',
    'query/onChange': 'the controlled query text, rendered by the header\'s input (header.inputText.* rows)',
    'placeholder': 'the header\'s hinted search text (header.supportingText rows, on-surface-variant body-large); doubles as the input\'s accessibility label (the bar set\'s labeling rule, consumed)',
    'results': 'the \'container for search suggestions or results\' (specs Anatomy) — caller-rendered, hosted in the view\'s Scroll (\'The container is empty by default. Use the list component to add content\'); search results \'appear in a list below the bar, and scroll beneath the bar\' (guidelines Search results)',
    'trailing': 'the header\'s trailing-icon slot (header.trailingIcon.color on-surface-variant): an element REPLACES the default clear affordance (the bar set\'s slot contract, consumed); guidelines \'Focused search can show an optional clear icon to remove input text\'',
    'onSubmit': 'the keyboard return affordance. The header input keeps the platform DEFAULT submitBehavior (blur-and-submit) per guidelines Search results: \'When search results are queried, the input text should remain visible, but not in focus\' — submitting releases the focus and the view STAYS OPEN (prior-build delta: the pre-rebuild build forced submitBehavior \'submit\', which kept the caret; the hub\'s wording pins the blur)',
    'onFocusChange': 'the header input\'s focus report, forwarded to the caller (the paired entry-point bar mirrors the focused-search state from it). The view NEVER closes on a plain blur: the submit guideline above REQUIRES the input to lose focus while results stay visible, so focus loss is not a close signal — the close paths are the back affordance (\'releases focus, dismisses any suggestions or results, and returns the search bar to its original state\'), the docked scrim press and Escape',
    'variant': 'the search family\'s style axis (overview: \'Styles: Search can be contained (recommended) or divided\'), shared with SearchBar. Contained: the header is the EMBEDDED SearchBar (the stage pins the focused 12dp margins — contained.* rows; the pill keeps corner full, surface-container-high, level3). Divided (baseline): the header is a flat region of the surface (56/72dp corner-none/extra-large panels) with the outline divider separating it from the results (\'Doesn\'t have the latest visual style, motion, or flexibility\' — specs)',
    'layout': 'the focused-search layout (guidelines Focused search layouts): \'fullScreen\' (default — \'expands to fill the screen\'; \'Default for compact window sizes\') or \'docked\' (\'opens a list below the search bar, with a scrim covering main content\'; \'Best for medium and expanded windows\'; container min 360 max 720 wide, min 240 max 2/3 screen tall). The hub swaps layouts by window size (\'should swap from full-screen in compact windows to docked in larger window sizes\') — a HOST decision the caller wires to its breakpoints (prior-build delta: the pre-rebuild build rendered one full-width surface for all sizes, a documented approximation now given its real axis)',
    'accessibilityLabel': 'the header input\'s label; default the placeholder (the bar set\'s labeling rule, consumed)',
    'class/style': 'layout-only classes + structured-style override per the L4 conventions (CONVENTIONS.md); the surface\'s own styles merge first',
  },
  docked: {
    $comment: 'NON-token design measurements of the docked popup. The docked container SHAPE is a token (docked.container.shape = corner extra-large); so is the header height and the contained docked geometry.',
    widthMin: 360,
    widthMax: 720,
    heightMin: 240,
    heightMaxFraction: 0.6667,
    sizeSource: 'specs Measurements §Focused search: \'Docked container: Width min 360dp, max 720dp; Height min 240dp, max 2/3 of screen height\' (androidx\'s popup adds no size rows; the geometry is hub-only)',
    window: 'Best for medium and expanded windows (guidelines Adaptive)',
    stage: 'the docked popup column IS the docked stage: the contained bar fills it at margin 0 (the view\'s contained.leading/trailing-margin rows are the FULL-SCREEN stage pin — see the definition header)',
  },
  divider: {
    $comment: 'md.comp.search-view.divider.color is a TOKEN. Only its THICKNESS is a measurement.',
    thickness: 1,
    thicknessSource: 'the divider module\'s shared 1dp row (md.comp.divider.thickness; androidx DividerTokens.Thickness 1.dp); nsh has no hairline unit — 1 logical point (the divider.tsx recorded deviation)',
    applied: 'the DIVIDED (baseline) style only, between the header region and the results — specs Anatomy: \'In the divided (baseline) style, a divider separates the search bar and results\'. The contained style separates with geometry instead (the pill + the 2dp docked gap; full-screen\'s surface-container-low field)',
  },
  scrim: {
    $comment: 'the docked layout\'s scrim. The hub token set (36 rows) carries NO scrim token; the requirement is behavioral. The color+opacity are published as an ANDROIDX EXTENSION token (see src/components/search-view/tokens.ts); this block records the requirement and the delta.',
    hubRequirement: 'guidelines Focused search layouts: \'Docked opens a list below the search bar, with a scrim covering main content\'',
    androidxDelta: 'hub-silent numerically; androidx ExpandedDockedSearchBarWithGap\'s dockedDropdownScrimColor = ScrimTokens.ContainerColor.value.copy(alpha = ScrimTokens.ContainerOpacity) = scrim @ 0.32 (ScrimTokens.kt v0_117 — the same scrim the dialog overlay uses). Applied to the docked layout at those values; the full-screen layout needs no scrim (it fills the screen). Scrim presses dismiss the popup (androidx onDismissRequest → animateToCollapsed)',
    status: 'applied (docked only)',
  },
  motion: {
    $comment: 'the show/hide motion. The hub search-view set carries NO motion token rows — the only search motion row is the bar margin-morph spring (md.comp.search-bar.contained.motion.spring, consumed by the embedded bar). The view\'s entrance/exit therefore follows the library\'s overlay precedents (recorded approximations, not token data).',
    enter: {
      projection: 'the overlay enter pairing (motion.ts ENTER_OVERLAY: Emphasized Decelerate over medium4 / 400 ms) as ONE keyframed MotionSpec — opacity 0→1 with the settle translateY −8→0',
      springs: 'RECORDED, not applied — an earlier draft entered with the fab-menu/floating-toolbar FastEffects+FastSpatial spring pair (motion.ts the scoped fastEffects spring (md.sys.motion.spring.fast.effects) / the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial)) started inside the press batch\'s mount; a verification round hung EVERY press-open mount there (10 tests: the engine\'s 2s budget interrupt landed mid-render and the whole commit was discarded — a prior verification record). Routed fix: the keyframed overlay pairing — the press-open projection with the longest green headless record (dialog.tsx). The spring DATA stays for the bar stage (the embedded SearchBar\'s margin morph consumes its own row)',
      rise: -8,
      riseSource: 'engineering approximation — the pre-rebuild entrance settled 8pt down from the spawning bar (dialog.tsx\'s fade+slide overlay precedent); nsh motions animate one view\'s opacity/transform channels only (no shared-element or measured-frame morph, animation.md), so the official collapsed→expanded container transform (androidx SearchBarState progress-driven) renders as this fade + settle',
    },
    exit: 'the mirror at the overlay exit pairing (Emphasized Accelerate over short4 / 200 ms, motion.ts EXIT_OVERLAY); the unmount waits for it (dialog.tsx\'s mounted/seq discipline — only the latest exit reports the unmount, a re-open replays the entrance)',
    status: 'applied, documented approximation (no hub rows exist to transcribe)',
  },
  consumed: {
    $comment: 'rows OWNED by the search-bar family that this component reads by reference (single source of data).',
    iconSize: 'md.comp.search-bar.icon.size = 24dp (comp.searchBar.icon.size, read through useCompTokens) — the view set has no icon-size row',
    actionTarget: 'md.comp.search-bar.baseline.actionTarget.size = 48dp + the sys 48dp touch floor (search-bar.json baseline.actionTarget) — the back affordance and the default clear render as 48dp ink-ripple targets in BOTH styles',
    barHeight: 'md.comp.search-bar.container.height = 56dp (comp.searchBar.container.height) — the docked pill\'s corner-full radius is resolved against it',
    containerRows: 'md.comp.search-bar.container.{color, elevation, shape, height} — the bar stage\'s own rows (surface-container-high / level3 / corner full / 56dp); the embedded SearchBar applies them, this file does not re-apply them. The view\'s own container rows are the DOCKED PANEL rows (same values, distinct set rows).',
    containedIconLabelGap: 'md.comp.search-view.contained.icon-label.gap = 4dp is REALIZED by the embedded bar\'s own icon-label gap (the contained header IS the bar); the view does not re-apply it and the bar owns the channel',
    slotMachinery: 'the bar\'s slot contract (leading/trailing element escape hatches, the default clear affordance \'Clear the input text\', the placeholder-as-label rule, state layers on the interactive children at the content color) — consumed wholesale by embedding SearchBar in the contained header',
    focusMarginMorph: 'md.comp.search-bar.focus.marginMorph.focused = 12 (search-bar.json) — the value this set\'s contained.leading/trailing-margin rows pin on the surface; the entry bar animates TO it (the \'search bar grows wider when focused\' motion), the surface HOLDS it',
    surfaceTintDeprecation: 'the deprecated container.surface-tint-layer.color row is transcribed-not-applied (see deprecated)',
  },
  behavior: {
    focusedSearchFlow: 'guidelines/behavior Focused search: \'When a search entry point is selected, it opens focused search\'; \'The back icon releases focus, dismisses any suggestions or results, and returns the search bar to its original state\'; accessibility.md: \'selecting the entry point opens focused search\'. Wiring: the caller\'s entry SearchBar reports onFocusChange(true) → the caller opens the view; the view\'s back/scrim/Escape close paths report onOpenChange(false)',
    submitBehavior: 'guidelines Search results: \'When search results are queried, the input text should remain visible, but not in focus\' — the return key submits, releases the focus, the view stays open (collapsing after search is the caller\'s call)',
    individualStates: 'guidelines: \'Individual elements maintain their own interaction states when search is focused\' — the header\'s interactive children keep their own state layers/ripples (the bar machinery, consumed); the surface takes no presses itself (full-screen) or only via the scrim (docked)',
    scroll: 'guidelines Search results: results \'appear in a list below the bar, and scroll beneath the bar\' — the results Scroll fills the surface below the header (the bar\'s own scroll-away behavior is a HOST concern, search-bar.json behavior.scroll)',
    adaptive: 'guidelines: layouts \'swap from full-screen in compact windows to docked in larger window sizes\' — the caller maps its breakpoints to the layout prop (the component does not measure the window)',
    predictiveBack: 'guidelines: Android predictive back detaches the focused full-screen search — a platform gesture API outside nsh\'s surface; Escape covers the keyboard path (notExposed)',
  },
  notExposed: {
    $comment: 'official rows/configurations transcribed for completeness with no slot in the API (or with no independent render channel) — exposing them is a separate API decision.',
    searchBarState: {
      source: 'androidx SearchBarState / rememberSearchState (expanded, targetValue, animateTo{Expanded,Collapsed}) + the shared-state pairing of the collapsed bar and the expanded surfaces',
      status: 'notExposed — the caller owns the state through the controlled open/onOpenChange and the entry bar\'s onFocusChange (the pre-rebuild contract kept); no internal state machinery',
    },
    collapsedBarPress: {
      source: 'androidx: pressing the collapsed SearchBar expands it (the bar\'s ripple/press state at bar granularity)',
      status: 'notExposed — the entry bar stays the caller\'s component; the pairing runs through its onFocusChange (search-bar.json notExposed.collapsedBarPress already records the bar side)',
    },
    inputFieldSlot: {
      source: 'androidx SearchBarDefaults.InputField(query, onQueryChange, onSearch, expanded, onExpandedChange, leadingIcon, trailingIcon, placeholder, …) — the composable slot machinery',
      status: 'notExposed — nsh composes the platform Input directly inside the header (the bar\'s slot contract covers the icon slots)',
    },
    windowInsets: {
      source: 'androidx SearchBarDefaults.windowInsets / fullScreenWindowInsets',
      status: 'notExposed — safe-area env() classes on the full-screen surface (the pre-rebuild pattern); the docked popup hangs below the host\'s own chrome',
    },
    headerSupportingTextType: {
      source: 'md.comp.search-view.header.supporting-text.{font,size,line-height,weight,tracking,type} = md.sys.typescale.body-large.*',
      status: 'unconsumed — nsh\'s Input exposes placeholderColor only; the placeholder inherits the input\'s text style, so these columns are addressable but have no independent render channel (the header.inputText type row is the placeholder\'s effective type). Published because the hub row exists',
    },
    resultsGrouping: {
      source: 'overview M3 Expressive: \'Gaps can separate results into groups\' + guidelines Search suggestions & results (category labels \'Recent\', \'Contacts\', \'Suggestions\'; filter chips)',
      status: 'notExposed — the results slot is caller-rendered; grouping composes from List/ListItems in the slot',
    },
    resultsStatusIndicator: {
      source: 'accessibility guidance: \'focused search needs a clear status indicator that it\'s searching content, like a search icon or Results label\'',
      status: 'notExposed — caller content in the results slot (the component adds no automatic label)',
    },
    appBarWithSearch: {
      source: 'androidx I/O 2026 surfaces TopSearchBar / AppBarWithSearch (the app-bar-integrated search modes)',
      status: 'notExposed — no nsh API; the full-screen/docked pair covers the hub\'s two layouts',
    },
    keyboardFocusOnOpen: {
      source: 'androidx ExpandedFullScreenSearchBarImpl: \'Focus the input field on the first expansion\' (FocusRequester.requestFocus) + \'Manually dismiss keyboard when search bar is collapsed\'',
      status: 'notExposed — a nsh ENGINE GAP: the embedded SearchBar exposes no autoFocus/input-ref escape (search-bar.tsx owns the input component), so the view cannot focus the header input on open; the user\'s first tap focuses it (Keyboard.dismiss on close keeps the dismiss-keyboard half). Escalated for a SearchBar API follow-up',
    },
  },
} satisfies SearchViewTokenData
