/**
 * SearchBar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.search-bar — PROVENANCE plus the NON-token rows. Every hub ROW (container color/elevation/shape/height, the hover/pressed state layers, the focus indicator, leading/trailing icon, icon.size, avatar, supporting/input text type columns, the baseline and contained spacing rows, motion.spring) is a component TOKEN in src/components/search-bar/tokens.ts. What stays here is: the source/provenance notes, the guidelines' focus margin pair (the FOCUSED number is owned by the search-view set, so it is not duplicated into the bar namespace), the a11y action-target measurement (hub-silent), the deprecated surface-tint row, and the behavior/legacy/notExposed notes. The set is the official M3 search-bar token set (49 rows, 'For baseline search bar and expressive search'), transcribed from the hub components/search/(specs|guidelines|overview|accessibility).md snapshots (lastmod 2026-05-18, snapshot 2026-05-21) and cross-checked against androidx material3 SearchBar.kt + tokens/SearchBarTokens.kt (VERSION v0_210). The searched surface itself (docked/full-screen layouts) belongs to md.comp.search-view: src/components/search-view/tokens.ts + tokens.json.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface SearchBarTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'value/onChange': string
    'placeholder': string
    'variant.contained': string
    'variant.divided': string
    'leadingIcon': string
    'trailingIcon': string
    'avatar': string
    'onSubmit': string
    'onFocusChange': string
    'accessibilityLabel': string
    'class/style': string
  }
  focus: {
    $comment: string
    marginMorph: {
      unfocused: number
      focused: number
      source: string
      status: string
    }
  }
  baseline: {
    $comment: string
    actionTarget: {
      size: number
      source: string
      status: string
    }
  }
  motion: {
    $comment: string
    springRow: string
    appliedNote: string
  }
  focusedSurface: {
    $comment: string
    source: string
    owner: string
  }
  behavior: {
    anatomy: string
    labelAlignment: string
    adaptive: string
    scroll: string
    clearKeepsFocus: string
    predictiveBack: string
    containerPersistence: string
    a11yRole: string
    keyboardNavigation: string
  }
  notExposed: {
    $comment: string
    secondTrailingIcon: {
      source: string
      status: string
    }
    collapsedBarPress: {
      source: string
      status: string
    }
    pressedSupportingText: {
      source: string
      status: string
      hoverSibling: string
    }
    containedTrailingActionsTrailingSpace: {
      source: string
      status: string
    }
    supportingTextType: {
      source: string
      status: string
    }
    searchViewSet: {
      source: string
      status: string
    }
    androidxInputField: {
      source: string
      status: string
    }
    windowInsets: {
      source: string
      status: string
    }
    tonalElevationShadowElevation: {
      source: string
      status: string
    }
  }
}

/** `search-bar` design data — values transcribed with their sources in the records below. */
export const SEARCH_BAR_TOKEN_DATA = {
  $comment: 'md.comp.search-bar — PROVENANCE plus the NON-token rows. Every hub ROW (container color/elevation/shape/height, the hover/pressed state layers, the focus indicator, leading/trailing icon, icon.size, avatar, supporting/input text type columns, the baseline and contained spacing rows, motion.spring) is a component TOKEN in src/components/search-bar/tokens.ts. What stays here is: the source/provenance notes, the guidelines\' focus margin pair (the FOCUSED number is owned by the search-view set, so it is not duplicated into the bar namespace), the a11y action-target measurement (hub-silent), the deprecated surface-tint row, and the behavior/legacy/notExposed notes. The set is the official M3 search-bar token set (49 rows, \'For baseline search bar and expressive search\'), transcribed from the hub components/search/(specs|guidelines|overview|accessibility).md snapshots (lastmod 2026-05-18, snapshot 2026-05-21) and cross-checked against androidx material3 SearchBar.kt + tokens/SearchBarTokens.kt (VERSION v0_210). The searched surface itself (docked/full-screen layouts) belongs to md.comp.search-view: src/components/search-view/tokens.ts + tokens.json.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/search/specs.md — md.comp.search-bar (49 tokens: Color Enabled/Hovered/Pressed/Focused, Layout and Text Baseline + Contained (expressive) + Common groups) + guidelines.md (Anatomy container margins 24→12, Measurements tables, leading/trailing icon rules, clear-icon note) + overview.md (\'The search bar grows wider when focused\', Expressive naming/configurations) + accessibility.md (hinted text as label, roles, clear affordance)',
    androidx: 'androidx-material3 SearchBar.kt + tokens/SearchBarTokens.kt (v0_210)',
  },
  apiMapping: {
    '$comment': 'the public API predates the transcription; these entries pin what each prop means in hub terms.',
    'value/onChange': 'the controlled query text (inputText.color + the inputText type columns); onChange(\'\') is the clear affordance\'s report',
    'placeholder': 'the hinted search text = the set\'s SUPPORTING TEXT rows (supportingText.color on-surface-variant, the body-large type columns): guidelines \'Provide a short description of the information people can search\'; rendered through the platform input\'s placeholder (placeholderColor), which is the only hint slot a live text field has',
    'variant.contained': 'the M3 Expressive \'Contained\' style (recommended): filled surface-container-high pill at level3, 24dp container margins that shrink to 12dp focused (the \'search bar grows wider when focused\' motion, spring fast.spatial), 4dp action-space rows with 48dp targets',
    'variant.divided': 'the baseline \'Divided\' style (\'Not recommended. Use contained.\'): the shared Common-token look (same container color/elevation/shape per the set — the bar rows carry no per-style color split) with the baseline 16dp spacing rows and NO margins/morph/motion (\'Doesn\'t have the latest visual style, motion, or flexibility\')',
    'leadingIcon': 'the anatomy LEADING ICON (leadingIcon.color on-surface, icon.size 24): guidelines — the leading side holds \'either a navigational icon button, such as a menu or arrow, or a non-functional search icon\'. UNDEFINED (default) renders the non-functional \'search\' icon; NULL removes the slot (a11y.md: \'If there\'s no leading icon, focus lands on the text field\' — and the side drops to the no-actions padding); an icon NAME renders at the token size/color; an ELEMENT is the escape hatch and owns size/color/handlers (the navigational-button case)',
    'trailingIcon': 'the anatomy TRAILING ICON slot (trailingIcon.color on-surface-variant): guidelines — \'A search bar should have one or two trailing icons or icon buttons\' (voice search, location, overflow, decorative; \'Use a maximum of two trailing icons\' — compose a pair inside the slot element). UNDEFINED keeps the legacy auto-clear (a close icon that reports onChange(\'\') while the query is non-empty — accessibility.md \'Clear the input text\'; guidelines \'Focused search can show an optional clear icon to remove input text\'); an explicit icon/name REPLACES the auto-clear (the caller composes their own trailing set then); NULL removes every trailing action (the side drops to the no-actions padding). A NAME presses report onTrailingIconPress; an ELEMENT owns its press handling and accessibility label',
    'avatar': 'the anatomy \'Trailing icon and avatar (optional)\' avatar: avatar.size 30, avatar.shape corner full, contained.avatar.target-size 48. An element (an image or initials — icon names do not fit a 30dp photo); the component stages it in the 30dp round clip inside the 48dp target',
    'onSubmit': 'the keyboard return affordance (return key \'search\'): reports the query. The default submitBehavior (blur-and-submit) matches guidelines Search results — \'When search results are queried, the input text should remain visible, but not in focus\'',
    'onFocusChange': 'the focused-search trigger (a11y/behavior \'Focused search\': selecting the entry point opens focused search) — the caller opens its suggestions/results surface (SearchView) here; the component itself consumes the same signal for the contained style\'s 24→12dp margin morph',
    'accessibilityLabel': 'accessibility.md labeling: \'The hinted search text should be used as the accessibility label describing the search bar\' — default is the placeholder; the container carries role search',
    'class/style': 'layout-only classes + structured-style override per the L4 conventions (CONVENTIONS.md). The component\'s own OUTER margins (contained leading/trailing-margin) ride `style` and are overridden the same way (style merges after the component\'s own)',
  },
  focus: {
    $comment: 'the bar\'s FOCUSED response per the hub: a secondary focus INDICATOR on the focused element plus the Expressive margin morph. The indicator rows are TOKENS (focus.indicator.{color,thickness,outline.offset}, the colors/values in src/components/search-bar/tokens.ts); the thickness/offset VALUES are absent from both snapshots (sys.json state.focusIndicator), so `null` there means no ring is drawn unless a theme assigns them (searchBarFocusIndicator). The platform input carries the focus expression.',
    marginMorph: {
      unfocused: 24,
      focused: 12,
      source: 'guidelines Anatomy/Search bar container: \'In the contained style, the search bar container remains the same shape in both the unfocused and focused states... The container\'s margins should be: Unfocused: 24dp, Focused: 12dp\' + Measurements (leading/trailing padding unfocused 24dp focused 12dp) + overview M3 Expressive update: \'The search bar grows wider when focused\'. The unfocused 24dp IS the set\'s contained.leading-margin row (token). The focused 12dp is numerically the md.comp.search-view.contained.leading-margin row (the view set owns the activated surface) — recorded here, not duplicated into the bar namespace (reading the view token here would create a family cycle: search-view embeds this bar).',
      status: 'applied (contained style) — the margins are component-owned OUTER margins so the expansion is real; divided applies none (baseline has no motion)',
    },
  },
  baseline: {
    $comment: 'NON-token engineering measurement for the divided style\'s action targets (the flat 16dp spacing rows themselves are tokens).',
    actionTarget: {
      size: 48,
      source: 'hub-silent for the divided style — the sys a11y minimum applies: md.sys.state minimum touch target 48dp (sys.json a11y.minTouchTarget; androidx InteractiveComponentSize enforces the same 48dp); the action target is 48 with no extra chrome',
      status: 'applied — pressability implies the 48dp floor; a non-interactive decorative icon stays bare at the token icon.size (24dp)',
    },
  },
  motion: {
    $comment: 'md.comp.search-bar.contained.motion.spring is a TOKEN (the sys fast-spatial spring row). This block records only the nsh PROJECTION, which is engineering.',
    springRow: 'md.comp.search-bar.contained.motion.spring = md.sys.motion.spring.fast.spatial (sys.json expressive fastSpatial: stiffness 800, damping fraction 0.6)',
    appliedNote: 'nsh projection (the floating-toolbar expandMorph appliedNote pattern): margins are LAYOUT, and layout does not transition (nsh styling.md) — AnimatedValue cannot bind margins either, so the token spring is projected at focus time onto ONE LayoutAnimation config (springDamping = the row\'s damping fraction; duration = springTransition\'s ±2% settle envelope, 243.7 ms rounded to 240). The focus flip announces the config in an effect BEFORE the commit lands (layout-animation commands lead the batch); ONE config serves both directions. prior-build delta: the pre-rebuild build had no focus response at all — the morph is new (the hub\'s Expressive update)',
  },
  focusedSurface: {
    $comment: 'the DOCKED vs FULL-SCREEN (\'floating\' expanded surface) configuration rows are md.comp.search-view territory: transcribed and applied there (src/components/search-view/tokens.ts + tokens.json, owned by search-view.tsx). Recorded here only to name the ownership handoff — no values are duplicated into the bar namespace.',
    source: 'md.comp.search-view.(docked|full-screen|contained.docked|contained.full-screen).* + guidelines Focused search layouts (\'Docked opens a list below the search bar, with a scrim covering main content; Full-screen expands to fill the screen\')',
    owner: 'search-view (md.comp.search-view, namespace comp.searchView)',
  },
  behavior: {
    anatomy: 'specs Anatomy: \'Search bar container; Leading icon; Supporting text; Trailing icon and avatar (optional); Input text; Container for search suggestions or results\' — the suggestions/results CONTAINER is the focused surface (focusedSurface), not the bar',
    labelAlignment: 'guidelines/measurements: \'Label alignment: Start-aligned\' — the input text starts at the leading-icon gap',
    adaptive: 'guidelines Adaptive design: the bar \'stays in its pane and scales in width accordingly; internal elements anchor to the left and right as the parent container scales\' — width is the HOST\'s layout decision (the component fills its given width minus the margins); measurements pin the container width 360–720dp as guidance for docked placements',
    scroll: 'guidelines Behavior/Scroll: the bar can scroll away and reappear on scroll-up or stay fixed — a HOST concern (androidx SearchBarScrollBehavior); recorded, not exposed',
    clearKeepsFocus: 'CLEAR KEEPS INPUT FOCUS — hub + androidx SILENT (guidelines.md:247-249 define the affordance as a focused-state element — \'Focused search can show an optional clear icon to remove input text\' — with no focus-after-clear statement; androidx ships no built-in clear: it is a caller slot, SearchBar.kt:2387 InputField(trailingIcon) → :2488-2490 wiring; the file\'s only focus logic is expansion-focus-request and collapse-driven clearFocus); decided from affordance placement + text-field clear precedents (iOS search field, Android SearchView, Compose samples — the user continues typing after clearing). Applied: the clear handler reports onChange(\'\') then re-focuses the input imperatively (the ref node\'s focus(), the time-picker move-focus precedent) — some platforms blur on sibling-button press, so the re-focus is explicit',
    predictiveBack: 'guidelines: Android predictive back detaches the focused full-screen search — a focused-surface (search-view) concern',
    containerPersistence: 'guidelines: \'In the contained style, the search bar container remains the same shape in both the unfocused and focused states. Avoid changing the container behavior\' — the shape/color/elevation never change on focus; ONLY the margins animate',
    a11yRole: 'accessibility.md: initial focus \'lands on the first interactive element... If there\'s no leading icon, focus lands on the text field\'; the role for the input is \'Android: Text field, iOS: Search field\' (the platform input\'s native role); the container carries role search; use cases include \'Clear the input text\' (the default clear affordance)',
    keyboardNavigation: 'accessibility.md keyboard table: Tab/Shift+Tab between interactive elements, Space/Enter activates the text field, Arrows navigate results (results live in the focused surface\'s list)',
  },
  notExposed: {
    $comment: 'official rows/configurations transcribed for completeness with no slot in the API (or with no independent render channel) — exposing them is a separate API decision.',
    secondTrailingIcon: {
      source: 'guidelines: \'A search bar should have one or two trailing icons or icon buttons\' — the expressive style adds \'more flexibility for trailing icons\' (overview)',
      status: 'notExposed — ONE trailingIcon slot; a second icon joins via the slot ELEMENT (which may itself contain both)',
    },
    collapsedBarPress: {
      source: 'androidx SearchBar is clickable (pressing the collapsed bar expands it — the press/ripple state at bar granularity); the hub states image shows \'Pressed (ripple)\' on the bar',
      status: 'notExposed — this component hosts a LIVE input (always expanded-in-place); the collapsed→focused press flow belongs to the SearchView pair (search-view.tsx), so the bar root stays non-pressable. Consequence: pressed.state-layer.COLOR has no bar-level consumer; its OPACITY row feeds the interactive children\'s pressed layers, whose layer color follows the sys state-layer rule (the content color on-surface-variant), not this row',
    },
    pressedSupportingText: {
      source: 'md.comp.search-bar.pressed.supporting-text.color (= md.sys.color.on-surface-variant)',
      status: 'unconsumed, and it is the PRESS state that has no channel — not the placeholder. The bar root is not pressable (it hosts a live input, see notExposed.collapsedBarPress), so no bar-level press can pick this row; presses belong to the input/actions. Its value equals supportingText.color by spec, so nothing changes by default',
      hoverSibling: 'the HOVER row LEFT this list: hover.supporting-text.color IS consumed — the bar tracks the framework\'s hover edges and the placeholder\'s style key follows it (searchBarPlaceholderColor; the hint is the input\'s placeholder, a native slot, so the pure read is the evidence channel). Both rows carry on-surface-variant, so the default renders identically and a theme override now paints',
    },
    containedTrailingActionsTrailingSpace: {
      source: 'md.comp.search-bar.contained.trailing-actions.trailing-space = 4dp',
      status: 'unconsumed (duplicate edge row) — the renderer\'s trailing edge padding is the container-level contained.trailing-space row (also 4dp); applying both would double the edge. The row is published so the group\'s spacing rows stay complete (gap + leading-space are applied)',
    },
    supportingTextType: {
      source: 'md.comp.search-bar.supporting-text.{font,size,line-height,weight,tracking,type} = md.sys.typescale.body-large.*',
      status: 'unconsumed — verified recheck: nsh\'s Input exposes placeholderColor only, and its placeholder inherits the input\'s own text style, so these columns have no independent render channel (setting them on the Input would restyle the QUERY text too). The pinned androidx SearchBar also styles its placeholder from the input text style (SearchBar.kt: textStyle = mergedTextStyle; SupportingTextColor is used for the placeholder COLOR), so applying inputText\'s body-large type is upstream-consistent; both hub rows are body-large, so the default renders identically. A placeholder font/typography slot is a framework gap, not faked by restyling the query text.',
    },
    searchViewSet: {
      source: 'md.comp.search-view (36 tokens) — the activated-search token set incl. the docked/full-screen layout rows',
      status: 'owned and applied by search-view (namespace comp.searchView); this set records only the ownership handoff (focusedSurface)',
    },
    androidxInputField: {
      source: 'androidx SearchBarDefaults.InputField(query, onQueryChange, onSearch, expanded, onExpandedChange, leadingIcon, trailingIcon, placeholder, ...) — the composable slot machinery + SearchBarState/rememberSearchState',
      status: 'notExposed — nsh composes the platform Input directly; state machinery is caller-owned (controlled value prop), the pre-rebuild contract kept',
    },
    windowInsets: {
      source: 'androidx SearchBarDefaults.windowInsets / fullScreenWindowInsets (top app bar placement insets)',
      status: 'notExposed — nsh placement uses safe-area env() classes at the host level (search-view.tsx precedent)',
    },
    tonalElevationShadowElevation: {
      source: 'androidx SearchBar(tonalElevation, shadowElevation) overrides (ShadowElevation = ContainerElevation level3); the tonal layer exists for transparent-container cases',
      status: 'notExposed — the token set pins one opaque container color + level3; no override knobs (hub wins; androidx\'s override params are implementation convenience)',
    },
  },
} satisfies SearchBarTokenData
