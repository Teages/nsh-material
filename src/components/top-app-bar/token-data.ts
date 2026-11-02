/**
 * TopAppBar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.app-bar.* — the PROVENANCE, androidx deltas, behaviors and retired rows of the Expressive app bar. Every hub ROW (colors, elevations, shapes, spacing, sizes and the title/subtitle TYPOGRAPHY rows of all four sets) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub's own row names (namespace comp.appBar.*, see that file's header for the row map). This file keeps: where the tables come from, the source deltas, the api mapping onto the legacy prop names, the measurements that are NOT token rows (androidx-derived layout geometry and projections), the scroll/adaptive/a11y behaviors, and the rows the hub publishes that are transcribed-not-applied (the search app bar rows, the avatar row, the baseline medium/large sets and the deprecated top-app-bar sets). Transcribed from the hub components/app-bars/(specs|guidelines|overview|accessibility).md snapshot (2026-05-18) and cross-checked against androidx material3 AppBar.kt + tokens/AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt (VERSION 14_0_0). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts, never silently merged. NOTE ON NAMING: the hub renamed the component from 'top app bar' to 'app bar' in M3 Expressive; the file keeps the legacy src filename/API (top-app-bar.tsx / TopAppBar) — the data uses the ACTIVE hub sets. The hub deprecates the baseline medium/large bars ('no longer recommended — use medium flexible / large flexible'), so the API maps size=medium/large onto the FLEXIBLE sets (apiMapping below).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface TopAppBarTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'size.small': string
    'size.medium': string
    'size.large': string
    'centerAligned': string
    'leading': string
    'actions': string
    'subtitle': string
    'scrollValue/collapseOnScroll': string
    'class/style/testID': string
    'adaptiveActions/actionLabels/onActionPress/maxVisibleActions': string
    'scrollBehavior/scrollOffset': string
    'secondRow/secondRowHeight': string
  }
  provenance: {
    $comment: string
    container: string
    onScroll: string
    contentColors: string
    spacing: string
    iconSize: string
    sizes: string
    typography: string
    searchRows: string
  }
  layout: {
    $comment: string
    source: string
    titleHorizontalPadding: number
    titleInset: number
    titleBottomPadding: {
      medium: number
      large: number
      source: string
    }
    titleBottomPaddingProjection: string
  }
  scroll: {
    $comment: string
    source: string
    elevateThreshold: number
    elevateThresholdSource: string
    collapseThresholds: string
    collapsePhase: string
  }
  motion: {
    $comment: string
    shadowFlip: {
      source: string
      mechanism: string
      whyNotSpring: string
    }
    tintInterpolation: {
      mechanism: string
      whyNotTransition: string
    }
    collapseSpring: {
      mechanism: string
    }
  }
  adaptive: {
    $comment: string
    source: string
    overflowIndicatorWidth: number
    overflowIndicatorWidthSource: string
    actionWidthEstimate: number
    actionWidthEstimateSource: string
    measurePolicy: string
    menuActionContract: string
    overflowIndicator: string
    adaptation: string
  }
  scrollBehaviors: {
    $comment: string
    source: string
    pinned: string
    enterAlways: string
    offsetContract: string
    snapNotExposed: string
    exitUntilCollapsedNotExposed: string
  }
  customRows: {
    $comment: string
    source: string
    secondRow: string
    columnNotExposed: string
  }
  a11y: {
    $comment: string
    role: string
    roleSource: string
    title: string
    slots: string
    collapsedSemantics: string
  }
  notExposed: {
    $comment: string
    searchAppBar: {
      source: string
      whyNotExposed: string
    }
    avatar: {
      source: string
      whyNotExposed: string
    }
    scrollBehavior: {
      androidx: string
      whyNotExposed: string
    }
    titleHorizontalAlignment: {
      source: string
      whyNotExposed: string
    }
  }
  deviations: {
    $comment: string
    mountSampledTint: string
    smallTitleSingleLine: string
    centeredSpanAlignment: string
    bottomPaddingProjection: string
    noPressHost: string
  }
}

/** `top-app-bar` design data — values transcribed with their sources in the records below. */
export const TOP_APP_BAR_TOKEN_DATA = {
  $comment: 'md.comp.app-bar.* — the PROVENANCE, androidx deltas, behaviors and retired rows of the Expressive app bar. Every hub ROW (colors, elevations, shapes, spacing, sizes and the title/subtitle TYPOGRAPHY rows of all four sets) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub\'s own row names (namespace comp.appBar.*, see that file\'s header for the row map). This file keeps: where the tables come from, the source deltas, the api mapping onto the legacy prop names, the measurements that are NOT token rows (androidx-derived layout geometry and projections), the scroll/adaptive/a11y behaviors, and the rows the hub publishes that are transcribed-not-applied (the search app bar rows, the avatar row, the baseline medium/large sets and the deprecated top-app-bar sets). Transcribed from the hub components/app-bars/(specs|guidelines|overview|accessibility).md snapshot (2026-05-18) and cross-checked against androidx material3 AppBar.kt + tokens/AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt (VERSION 14_0_0). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded here and in ./tokens.ts, never silently merged. NOTE ON NAMING: the hub renamed the component from \'top app bar\' to \'app bar\' in M3 Expressive; the file keeps the legacy src filename/API (top-app-bar.tsx / TopAppBar) — the data uses the ACTIVE hub sets. The hub deprecates the baseline medium/large bars (\'no longer recommended — use medium flexible / large flexible\'), so the API maps size=medium/large onto the FLEXIBLE sets (apiMapping below).',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/app-bars/(specs|guidelines|overview|accessibility).md — md.comp.app-bar (19 tokens) + md.comp.app-bar.small (7) + md.comp.app-bar.medium-flexible (4) + md.comp.app-bar.large-flexible (4); guidelines Behavior/Scrolling + \'wrap to a second line\' + measurements; accessibility touch/cursor/keyboard + labeling',
    androidx: 'androidx-material3 AppBar.kt (TopAppBar/CenterAlignedTopAppBar/MediumTopAppBar/LargeTopAppBar/MediumFlexibleTopAppBar/LargeFlexibleTopAppBar + TwoRowsTopAppBar + TopAppBarLayout + TopAppBarColors + TopAppBarDefaults) + tokens/AppBarTokens.kt, AppBarSmallTokens.kt, AppBarMediumTokens.kt, AppBarLargeTokens.kt, AppBarMediumFlexibleTokens.kt, AppBarLargeFlexibleTokens.kt (all VERSION 14_0_0)',
  },
  apiMapping: {
    '$comment': 'the legacy API (kept backward-compatibly: title/leading/actions/size/centerAligned/scrollValue/collapseOnScroll/class/style/testID) predates the hub\'s flexible bars; these entries pin what each API value means in hub terms. New capabilities follow the Button precedents (icon name|element slots, additive subtitle).',
    'size.small': 'md.comp.app-bar.small — 64dp, title-large (UNCHANGED from legacy: 64 + text-titleLarge)',
    'size.medium': 'md.comp.app-bar.medium-flexible — 112dp headline-medium (legacy 112 + text-headlineMedium = the SAME headline-medium role; height and type unchanged); with a subtitle 136dp (legacy had no subtitle slot)',
    'size.large': 'md.comp.app-bar.large-flexible — 120dp display-small; with a subtitle 152dp. LEGACY DELTA (spec-forced): the legacy bar was 152dp headline-large = the BASELINE large visuals the hub deprecates (\'Not recommended. Use large flexible\'); both the hub set and androidx AppBarLargeFlexibleTokens (120dp/DisplaySmall) agree, so the API large bar\'s no-subtitle height is now 120 and the title is display-small; the legacy 152 survives as the with-subtitle height',
    'centerAligned': 'hub: the center-aligned TOP APP BAR variant is \'Merged into small. Use centered-text configuration\' and guidelines \'Headlines can be aligned to the leading edge or centered\'; androidx expressive accepts titleHorizontalAlignment on EVERY bar (small + flexible). The legacy API applied centering under size=small only; the rebuild applies it to ALL sizes (additive extension — a small-only caller sees no change)',
    'leading': 'the navigation-icon slot upgrades to the Button precedent: an icon NAME (rendered at the chrome row\'s icon size in leading-icon.color on-surface — the spec-true path) or a caller element (typically an IconButton, which owns its colors — escape hatch). Legacy JSX.Element is a subset — backward compatible',
    'actions': 'each action is an icon NAME (rendered at the chrome row\'s icon size in trailing-icon.color on-surface-variant; decorative, non-interactive) or a caller element (typically an IconButton — the interactive case per hub accessibility \'Label icon buttons\'). Legacy JSX.Element[] is a subset',
    'subtitle': 'NEW additive prop: hub subtitles exist on all four active variants (anatomy \'Headline; Subtitle\'), colors on-surface-variant, per-size fonts; on medium/large it drives the with-subtitle container heights (136/152)',
    'scrollValue/collapseOnScroll': 'caller-controlled approximation of androidx TopAppBarScrollBehavior (see scrollBehaviors in notExposed) — unchanged legacy API',
    'class/style/testID': 'layout-only passthrough + structured-style override, per the L4 conventions (CONVENTIONS.md); role \'header\' landmark kept',
    'adaptiveActions/actionLabels/onActionPress/maxVisibleActions': 'NEW additive props: the androidx AppBarRow overflow row applied to the trailing actions (see adaptive below). Legacy bars render every action until a caller opts in — no change for existing callers',
    'scrollBehavior/scrollOffset': 'NEW additive props: the androidx TopAppBarScrollBehavior family, rebuilt on nsh\'s caller-owned scroll offset (see scrollBehaviors below). Default \'none\' keeps the legacy caller-controlled tint + collapse',
    'secondRow/secondRowHeight': 'NEW additive props: the custom two-row composition (androidx TwoRowsTopAppBar + the hub\'s \'another bar of controls, like a row of chips\') — see customRows below',
  },
  provenance: {
    $comment: 'where each applied token row\'s VALUE comes from; the row values themselves live in ./tokens.ts. androidx AppBarTokens v14 agrees with the hub on every common row except where noted.',
    container: 'md.comp.app-bar.container.{color,shape,elevation} — surface / corner.none / level0. androidx AppBarTokens v14 agrees (ContainerColor Surface, ContainerShape CornerNone, ContainerElevation Level0).',
    onScroll: 'md.comp.app-bar.on-scroll.container.{color,elevation} — surface-container / level2. androidx agrees. The M2→M3 change is \'no shadow at rest\' (level0); the ACTIVE set still carries the level-2 on-scroll row, applied as the scrolled box-shadow alongside the surface-container tint.',
    contentColors: 'md.comp.app-bar.{title.color,subtitle.color,leading-icon.color,trailing-icon.color} — on-surface / on-surface-variant / on-surface / on-surface-variant. androidx agrees on all four.',
    spacing: 'md.comp.app-bar.{leading-space 4dp, trailing-space 4dp, icon-button-space 0dp} — androidx AppBarTokens agrees (LeadingSpace 4, TrailingSpace 4, IconButtonSpace 0).',
    iconSize: 'md.comp.app-bar.icon.size = 24dp — androidx AppBarTokens.IconSize. The small set repeats it as `small.icon.size` with the note \'Please use icon size token in the common app bar set\'; the set row is a token whose default derives from this common row (see ./tokens.ts), so an override at either level stays live.',
    sizes: 'md.comp.app-bar.small.container.height = 64dp; md.comp.app-bar.medium-flexible.container.height = 112dp and .with-subtitle.container.height = 136dp; md.comp.app-bar.large-flexible.container.height = 120dp and .with-subtitle.container.height = 152dp. androidx AppBarSmallTokens (64), AppBarMediumFlexibleTokens (112/136), AppBarLargeFlexibleTokens (120/152) agree. The small set publishes no with-subtitle row (the small bar stays 64 with a subtitle).',
    typography: 'md.comp.app-bar.small.title.font = title-large, .subtitle.font = label-medium; md.comp.app-bar.medium-flexible.title.font = headline-medium, .subtitle.font = label-large; md.comp.app-bar.large-flexible.title.font = display-small, .subtitle.font = title-medium. Each TYPOGRAPHY row is published as its five sys column rows plus the derived `type` aggregate (./tokens.ts).',
    searchRows: 'md.comp.app-bar.search.* and md.comp.app-bar.small.search.* belong to the SEARCH app bar surface (this library\'s SearchBar/SearchView); the legacy TopAppBar API has no search variant, so these rows are transcribed-not-applied in notExposed.searchAppBar.',
  },
  layout: {
    $comment: 'row geometry the hub leaves to the implementations (its leading/trailing/icon-button spaces are the only spacing rows — they are tokens now). These numbers are androidx-derived NON-token measurements; every one cited.',
    source: 'androidx TopAppBarLayout/TopAppBarMeasurePolicy (AppBar.kt ~2962-3260): TopAppBarHorizontalPadding 4dp on the title column; TopAppBarTitleInset = 16dp − 4dp = 12dp as the title start inset when no navigation icon; actions in a plain Row (Arrangement.End, no gap — the common set\'s icon-button-space 0dp TOKEN); single row: title vertically centered; two rows: row 1 = the small set\'s container height with the SMALL title styles, row 2 = expandedHeight − that chrome row with the expanded styles bottom-arranged',
    titleHorizontalPadding: 4,
    titleInset: 12,
    titleBottomPadding: {
      medium: 24,
      large: 28,
      source: 'androidx MediumTitleBottomPadding 24dp / LargeTitleBottomPadding 28dp (hub-silent private constants)',
    },
    titleBottomPaddingProjection: 'androidx applies titleBottomPadding (24/28) from the title\'s BASELINE and clamps it down when the row cannot fit the title (adjustedBottomPadding math). nsh has no baseline metric, so the renderer applies min(token, row2 − title line height − subtitle line height, floored at 0) — the fit-clamped projection: medium 12 (no subtitle) / 16 (with subtitle), large 12 / 20 for our line boxes (androidx baseline math lands ≈14.4/16/12.8/19.6dp — within ~2.4dp of the projection, and it can never overflow the bar). Recorded as an engineering projection, not a token value. The line heights it reads are the token TYPOGRAPHY rows\' lineHeight columns.',
  },
  scroll: {
    $comment: 'on-scroll behavior: the hub pins the TARGETS (the on-scroll color + elevation token rows) but no scroll distances; the mechanism is the legacy caller-controlled one, now data-driven.',
    source: 'md.comp.app-bar.on-scroll.* (color surface-container, elevation level2); guidelines Behavior/Scrolling: \'App bars should initially be the same color as the background, then fill with a contrasting color on scroll\'; the app bar \'can remain on a page at all times, or can hide and reappear when scrolling\'; \'When scrolled, medium flexible and large flexible app bars can transform into small app bars. They should remain small until the page is scrolled back to the top\'',
    elevateThreshold: 8,
    elevateThresholdSource: 'ENGINEERING CONSTANT kept from the legacy build (its header: \'the catalog gives no distance\') — neither the hub nor androidx publishes a scroll distance for the tint/elevation switch. Recorded so tests pin it.',
    collapseThresholds: 'derived, not transcribed: the scroll offset past which a flexible bar flips to its small phase = expandedHeight − the small set\'s container.height (medium 48, medium+subtitle 72, large 56, large+subtitle 88) — the bar yields exactly the room the collapse frees (legacy rule, now computed from the size TOKEN rows instead of hardcoded 48/88). Hub/androidx specify no threshold (androidx collapses continuously via heightOffset).',
    collapsePhase: 'the flexible→small morph is a PHASE FLIP (height + title/subtitle types swap in one commit; CSS cannot morph between layout phases) announced with LayoutAnimation.spring() before the flip — legacy mechanism preserved; the collapsed phase renders the SMALL set\'s title (title-large) and subtitle (label-medium) TYPOGRAPHY rows, matching androidx TwoRowsTopAppBar\'s top row (smallTitle/smallSubtitleTextStyle). guidelines: the bar \'should remain small until the page is scrolled back to the top\' — the threshold rule satisfies this (release exactly at the threshold on scroll-back).',
  },
  motion: {
    $comment: 'motion projection for the scroll behaviors (the tint itself is scroll-LINKED, not a transition).',
    shadowFlip: {
      source: 'md.comp.app-bar.on-scroll.container.elevation level2 crossing the elevate threshold; duration + easing are house continuity (the legacy build\'s short3 + standard-easing flip)',
      mechanism: 'boxShadow cannot be bound to an AnimatedValue and AnimatedValue has no change event, so the scroll value is POLLED every md.sys.motion.duration.short2 (100ms, sys.json) and the shadow flips with a CSS transition: duration short3 (150ms), easing standard (bezier 0.2 0 0 1).',
      whyNotSpring: 'no spring token exists for a scroll-threshold flip in either source; short3+standard is the legacy working value kept for continuity.',
    },
    tintInterpolation: {
      mechanism: 'the container color is SCROLL-LINKED: the caller\'s scrollValue diffClamp(0, 8) interpolates surface → surface-container across 0..8dp on the UI thread (nsh animation.md Interpolation/diffClamp). DEVIATION (legacy-documented, kept): the interpolated color pair (read from the container.color / onScroll.container.color TOKEN rows) is sampled at MOUNT, so an appearance switch mid-scroll keeps the mounted pair until remount.',
      whyNotTransition: 'a scroll-linked property must bind to the scroll value; CSS transitions cannot follow a continuous offset.',
    },
    collapseSpring: {
      mechanism: 'LayoutAnimation.spring() announced before the collapsed-phase signal flip (nsh LayoutAnimation leads the commit) — the bar resizes in the update phase while the two title phases cross-fade in create/delete. The hub defines no motion tokens for app bars (androidx uses snap/fling specs of the scroll behavior, notExposed).',
    },
  },
  adaptive: {
    $comment: 'AppBarRow overflow (androidx AppBarRow.kt/AppBarDsl.kt + the hub\'s Resizing rule): the actions row measures the available width and moves trailing actions that do not fit into the overflow Menu, and shows them again when the window grows.',
    source: 'hub docs/components/app-bars/guidelines.md \'Adaptive design > Resizing\' (lines ~311-327): \'Resizing may cause actions at the trailing edge of the app bar to collapse into an overflow menu at smaller window sizes. These actions become visible again at larger sizes.\' + preview line \'Increased horizontal space on larger screens allows for up to four trailing icons.\' The row, the measure loop and the indicator come from androidx AppBarRow.kt (OverflowMeasurePolicy) + AppBarDsl.kt (AppBarOverflowIndicator).',
    overflowIndicatorWidth: 48,
    overflowIndicatorWidthSource: 'ENGINEERING PROJECTION: neither source publishes an overflow-indicator width. The androidx indicator is a standard IconButton (AppBarDsl.kt AppBarOverflowIndicator), and hub accessibility requires a 48x48dp target area; the RESERVE-BEFORE-MEASURE rule is androidx (OverflowMeasurePolicy first reserves the indicator\'s space), the 48dp number is the projection.',
    actionWidthEstimate: 48,
    actionWidthEstimateSource: 'ENGINEERING PROJECTION for an action whose real width is not measured yet (first layout pass, or an action never rendered at the current width): 48dp, the same minimum target. A real onLayout width replaces it as soon as that action renders.',
    measurePolicy: 'androidx OverflowMeasurePolicy transcribed: reserve the overflow indicator\'s space, then measure actions in order; an action fits when its width <= remaining, and the LAST action may consume the reserved space (it then needs no indicator); maxVisibleActions breaks at i == max - 1, so at most max - 1 actions stay in the row when the list is longer. The overflow indicator (and its menu) appears exactly when visible < total.',
    menuActionContract: 'DEVIATION (documented, not silent): androidx items are (slot, menu content) pairs created by its DSL, so an overflow row re-invokes the same item with a label. nsh actions are caller JSX elements the library cannot introspect, so the overflow path needs caller data: `actionLabels` for the row text and `onActionPress(index)` for the action. Label fallback: exported label -> the icon NAME humanized -> \'Action <n>\'. Inline presses still flow through the caller\'s own element handlers.',
    overflowIndicator: 'androidx AppBarOverflowIndicator: an IconButton (standard, default shape/colors) with Icons.Filled.MoreVert and contentDescription = Strings.FloatingToolbarMoreOptions (\'More options\'), wrapped in the hub\'s Menu for the rows (hub: \'Tapping outside of the menu\' dismisses).',
    adaptation: 'The bar\'s own width and each rendered action\'s width are read through onLayout — the only geometry channel nsh exposes to a component (layout.md \'Measuring\'); nsh has no MultiContentMeasurePolicy, so the androidx loop runs over the reported widths instead of the measured placeables.',
  },
  scrollBehaviors: {
    $comment: 'androidx TopAppBarScrollBehavior\'s pinned/enterAlways rebuilt on the caller-owned scroll offset nsh exposes. nsh DOES have a scroll-position channel (Scroll.onScroll / scrollValue) but no nested-scroll connection and no velocity, so the library takes a scalar offset and derives direction from its deltas.',
    source: 'androidx AppBar.kt: PinnedScrollBehavior (~3267: isPinned = true, snap/fling null, only contentOffset for the color transition) and LegacyEnterAlwaysScrollBehavior/EnterAlwaysScrollBehavior (~3325/~3400: heightOffset += scroll delta in onPreScroll/onPostScroll — \'immediately collapse when the nested content is pulled up, and will immediately appear when the content is pulled down\'), the height application `placeable.height + heightOffset` coerceAtLeast(0) (~1370 BottomAppBar layout; the same rule drives top bars), adjustHeightOffsetLimit over the second row (~2922: limit = -(expandedHeight - collapsedHeight)), and settleAppBar/snapAnimationSpec (~3542) for the snap that is not exposed. Hub app-bars guidelines Behavior/Scrolling: \'The app bar can remain on a page at all times, or can hide and reappear when scrolling.\'',
    pinned: 'the bar keeps its height and place (content scrolls under it); the offset drives the existing on-scroll fill + level-2 elevation threshold (8dp). androidx: \'A pinned app bar will stay fixed in place when content is scrolled and will not react to any drag gestures.\'',
    enterAlways: 'offset-LINKED: each offset change moves the bar\'s height by the delta (androidx heightOffset += delta), clamped between fully expanded (0) and the bar\'s limit. Scrolling the content down collapses it; the first upward scroll re-enters immediately, proportional to the scrollback (androidx: \'immediately appear when the content is pulled down\'). Limits: a small bar\'s whole height (TopAppBar layout), a two-row bar\'s expanded section only — the small chrome row never leaves (TwoRowsTopAppBar heightOffsetLimit = expandedHeight - collapsedHeight). The bar renders its small (single-row) phase whenever the expanded section has yielded.',
    offsetContract: 'nsh\'s scroll channel: `Scroll`\'s onScroll (ScrollEvent.offset.y, at most once per frame; scrolling.md \'onScroll\') or `scrollValue` (an AnimatedValue). The caller feeds `scrollOffset`: onScroll={(e) => offset.set(e.offset.y)}. A scalar offset has NO direction, so the bar stores the previous offset and derives the delta. `scrollValue` stays supported for the tint/collapse path (legacy); enterAlways needs `scrollOffset`. No nested-scroll connection exists, so the pairing is caller-driven (the caller places the bar above the Scroll).',
    snapNotExposed: 'androidx settles to fully collapsed/expanded after a fling (settleAppBar + snapAnimationSpec/flingAnimationSpec, AppBar.kt ~3542); nsh has no scroll velocity channel, so the bar follows the offset exactly and does not snap. Recorded notExposed, not approximated.',
    exitUntilCollapsedNotExposed: 'ExitUntilCollapsedScrollBehavior (continuous collapse with fling settle + overlappedFraction) is not a separate behavior: the existing `collapseOnScroll` threshold flip covers the hub\'s \'medium/large flexible transform into small\' requirement, and enterAlways covers hide/reappear for the small bar.',
  },
  customRows: {
    $comment: 'The custom two-row composition: a caller-composed row under the app bar\'s own chrome row.',
    source: 'hub app-bars overview.md line ~28: \'Can animate on and off screen with another bar of controls, like a row of chips\'; the catalog example \'Custom two rows — A bar of controls, like a row of chips, sharing the top with the app bar.\' androidx TwoRowsTopAppBar (public: chrome row at collapsedHeight + a second row, smallTitle/smallSubtitle styles) and the AppBarRow/AppBarColumn overflow rows.',
    secondRow: 'a JSX slot below the small chrome row. The bar measures it with onLayout and adds its height (secondRowHeight overrides the measurement); the chrome row uses the SMALL set\'s height and title/subtitle styles (androidx TwoRowsTopAppBar composes the chrome row at collapsedHeight with smallTitle/smallSubtitle).',
    columnNotExposed: 'AppBarColumn\'s VERTICAL item overflow is not exposed: the second row is caller-composed (chips/buttons own their own layout and overflow), so the library has no item list to measure vertically. Recorded notExposed rather than guessed.',
  },
  a11y: {
    $comment: 'hub accessibility.md — semantics of the bar and its slots.',
    role: 'header',
    roleSource: 'the bar is the page\'s header landmark; hub \'Understand what page they\'re currently visiting\' — screen readers read \'the UI text followed by the component\'s role\'.',
    title: 'hub: \'The accessibility label for a title should be the same as the content within the title\' — the title renders as a plain labeled Text (no override).',
    slots: 'leading/actions are CALLER elements (typically IconButtons) and own their roles/labels (hub: \'Label icon buttons according to their accessibility guidelines\'); name-rendered slot icons are decorative (not actionable) and ride the header\'s traversal. Focus order: hub \'Focus should initially land on the leading button, since it\'s the first interactive element\' — DOM order (leading → title → actions) satisfies it.',
    collapsedSemantics: 'androidx hides the duplicated top-row title semantics while the expanded title is active (hideTitleSemantics <0.5 alpha) so services see ONE title; the nsh phase flip REPLACES the phase\'s nodes (no duplication window exists) — equivalent outcome, no mechanism needed.',
  },
  notExposed: {
    $comment: 'hub rows with no channel in this renderer, transcribed for completeness, never invented.',
    searchAppBar: {
      source: 'the active common/small sets\' SEARCH rows: md.comp.app-bar.search.container.color (surface-container), md.comp.app-bar.search.label.color (on-surface-variant), md.comp.app-bar.search.on-scroll.container.color (surface-container-highest), md.comp.app-bar.search.leading-space 8dp, md.comp.app-bar.search.trailing-space 8dp, md.comp.app-bar.small.search.container.height 56dp, md.comp.app-bar.small.search.container.shape corner-full, md.comp.app-bar.small.search.label-text.font body-large; plus the md.comp.search-bar (49 rows) / md.comp.search-view (36 rows) sets',
      whyNotExposed: 'the search app bar is its own component surface — the library\'s SearchBar/SearchView (rebuilt on the token stack) implement it; the legacy TopAppBar API has no search variant, and the brief keeps the API compatible. Hub: \'Selecting the search bar should open the search view component\' — compose TopAppBar with SearchBar instead. The md.comp.search-bar / md.comp.search-view sets belong to those other families.',
    },
    avatar: {
      source: 'md.comp.app-bar.avatar.size 32dp (+ deprecated small.centered.avatar 30dp/corner-full — the search-bar set pins 30dp)',
      whyNotExposed: 'the API has no avatar slot (hub anatomy allows \'A filled icon button\' and images in the trailing slots — compose elements into `actions`).',
    },
    scrollBehavior: {
      androidx: 'TopAppBarScrollBehavior family: PinnedScrollBehavior (colors only), EnterAlwaysScrollBehavior (bar hides/reappears with the scroll, snap + fling specs), ExitUntilCollapsedScrollBehavior (flexible bars collapse to 64dp continuously via heightOffset, settle on fling) + TopAppBarState.contentOffset/collapsedFraction/overlappedFraction + TopAppBarColors.containerColor(colorTransitionFraction) lerp with FastOutLinearInEasing',
      whyNotExposed: 'PARTIALLY CLOSED (2026-10-31): pinned and enterAlways are now library props (`scrollBehavior` + `scrollOffset`, see scrollBehaviors above) — the caller supplies the offset because nsh has no nested-scroll connection. STILL notExposed: the snap/fling settle (no velocity channel), exitUntilCollapsed as a distinct behavior (collapseOnScroll\'s threshold flip covers the hub requirement), and the overlappedFraction color lerp (the bar tints by the 8dp threshold, not by overlap).',
    },
    titleHorizontalAlignment: {
      source: 'androidx titleHorizontalAlignment (Alignment.Start default) on every expressive bar; the androidx measure policy centers the title \'relative to the entire app bar width, and not just centered between the navigation icon and the actions\'',
      whyNotExposed: 'the API\'s boolean centerAligned covers the hub\'s two configurations (leading edge / centered); a separate alignment enum adds nothing. DEVIATION: without measuring, the centered title centers within the leading↔actions SPAN (legacy approximation) — androidx centers across the full bar width; the delta is visible only with unequal leading/action widths.',
    },
  },
  deviations: {
    $comment: 'framework limits and engineering projections, documented per the token provenance notes (none are silent).',
    mountSampledTint: 'the scroll-linked tint\'s color pair is sampled at mount (AnimatedValue interpolation output ranges are fixed); an appearance switch mid-scroll keeps the mounted pair until remount — legacy-documented, unchanged.',
    smallTitleSingleLine: 'the small/collapsed title clamps to 1 line (guidelines: \'Don\'t wrap text in a small app bar\'); flexible titles are UNCLAMPED (guidelines: \'the headline can wrap to a second line… Don\'t truncate the headline text\') — the engine cannot cap at exactly 2 lines without measuring; a longer headline wraps freely instead of ellipsizing.',
    centeredSpanAlignment: 'see notExposed.titleHorizontalAlignment — the centered title centers within the leading↔actions span, not the full bar width (androidx\'s exact behavior needs side-width measurement).',
    bottomPaddingProjection: 'see layout.titleBottomPaddingProjection — baseline-measured padding projected to a fit-clamped line-box padding.',
    noPressHost: 'the bar itself is a header LANDMARK, not a control: hub accessibility pins the touch ripple to the icon BUTTONS inside the slots, which are caller elements carrying their own ripple per the single ripple strategy (Android native android.ripple / ported ink elsewhere). The bar adds no ripple host and no interaction-state overlay children — there is no press state in any app-bar token set (state-layer rows appear only in the search-bar/search-view sets, owned by those components).',
  },
} satisfies TopAppBarTokenData
