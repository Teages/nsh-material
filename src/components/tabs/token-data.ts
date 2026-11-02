/**
 * Tabs design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.primary-navigation-tab.* + md.comp.secondary-navigation-tab.* — the M3 tabs sets. Every hub TOKEN row is a component token now: ./tokens.ts defines md.comp.primaryNavigationTab.* / md.comp.secondaryNavigationTab.* (container color/shape/height/elevation, the with-icon-and-label-text height, the five label-text columns + their derived type row, the with-icon size and per-state icon rows, active-indicator color/height/shape, every per-state label/icon/state-layer color, the state-layer opacities and the focus-indicator rows), with the source citations and the hub-vs-androidx deltas in its header. THIS file carries the hub §Measurements values that are NOT token rows (indicator inset/minimum length, paddings/gaps, scrollable constants, badge gaps), the indicator motion, behavior, the disabled projection's opacity and the not-exposed records. Transcribed from the hub components/tabs/specs.md snapshot (2026-05-18) + guidelines.md §Anatomy/§Measurements and cross-checked against androidx material3 Tab.kt / TabRow.kt / TabRowDefaults.kt (v0_162) + tokens/PrimaryNavigationTabTokens.kt / SecondaryNavigationTabTokens.kt (v0_162). Source conflicts resolve per the token provenance notes: the hub wins, androidx deltas are recorded in androidxDelta fields, never silently merged.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface TabsTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'variant': string
    'containerHeight': string
    'secondaryLabels': string
    'secondaryActiveColor': string
    'secondaryIcons': string
    'indicator': string
    'additive.divider': string
    'additive.iconPosition': string
    'additive.badge': string
    'additive.disabled': string
  }
  measurement: {
    $comment: string
    source: string
    activeIndicatorInset: number
    activeIndicatorInsetSource: string
    activeIndicatorMinLength: number
    activeIndicatorMinLengthSource: string
    horizontalTextPadding: number
    horizontalTextPaddingSource: string
    stackedIconLabelSpace: number
    stackedIconLabelSpaceSource: string
    inlineIconLabelSpace: number
    inlineIconLabelSpaceSource: string
    scrollableMinTabWidth: number
    scrollableMinTabWidthSource: string
    scrollableEdgePadding: number
    scrollableEdgePaddingSource: string
    badgeInlineGap: number
    badgeInlineGapSource: string
    badgeStackedOverlap: number
    badgeStackedOverlapSource: string
    minTouchTarget: number
    minTouchTargetSource: string
  }
  divider: {
    placement: string
    hubRow: string
    heightSource: string
  }
  indicator: {
    source: string
    motion: {
      source: string
      slide: string
      widthSnap: string
      inlineFallback: string
    }
  }
  container: {
    shadowColorRuling: string
  }
  disabled: {
    contentOpacity: number
    source: string
    indicator: string
  }
  behavior: {
    pressFeedback: string
    a11y: string
    ariaControls: string
    scrollable: string
    equalWidth: string
  }
  notExposed: {
    $comment: string
    focusIndicator: {
      source: string
      status: string
    }
    autoCenter: {
      source: string
      whyNotExposed: string
    }
    density: {
      source: string
      whyNotExposed: string
    }
    deprecatedAndroidxApi: {
      source: string
      whyNotApplied: string
    }
    badgeGeometry: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `tabs` design data — values transcribed with their sources in the records below. */
export const TABS_TOKEN_DATA = {
  $comment: 'md.comp.primary-navigation-tab.* + md.comp.secondary-navigation-tab.* — the M3 tabs sets. Every hub TOKEN row is a component token now: ./tokens.ts defines md.comp.primaryNavigationTab.* / md.comp.secondaryNavigationTab.* (container color/shape/height/elevation, the with-icon-and-label-text height, the five label-text columns + their derived type row, the with-icon size and per-state icon rows, active-indicator color/height/shape, every per-state label/icon/state-layer color, the state-layer opacities and the focus-indicator rows), with the source citations and the hub-vs-androidx deltas in its header. THIS file carries the hub §Measurements values that are NOT token rows (indicator inset/minimum length, paddings/gaps, scrollable constants, badge gaps), the indicator motion, behavior, the disabled projection\'s opacity and the not-exposed records. Transcribed from the hub components/tabs/specs.md snapshot (2026-05-18) + guidelines.md §Anatomy/§Measurements and cross-checked against androidx material3 Tab.kt / TabRow.kt / TabRowDefaults.kt (v0_162) + tokens/PrimaryNavigationTabTokens.kt / SecondaryNavigationTabTokens.kt (v0_162). Source conflicts resolve per the token provenance notes: the hub wins, androidx deltas are recorded in androidxDelta fields, never silently merged.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/tabs/specs.md — md.comp.primary-navigation-tab (48 tokens), md.comp.secondary-navigation-tab (35 tokens), §Measurements (indicator inset/min-length/shape, badge gaps); guidelines.md §Anatomy (Divider element, scrollable 52dp offset) + accessibility.md (touch ripple, keyboard, density warning)',
    androidx: 'androidx-material3 Tab.kt + TabRow.kt + TabRowDefaults.kt (v0_162), tokens/PrimaryNavigationTabTokens.kt + SecondaryNavigationTabTokens.kt (v0_162)',
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API (items/value/onChange/variant/scrollable/panelId) is unchanged; each surface is pinned to the set it now renders.',
    'variant': '"primary" → md.comp.primaryNavigationTab (default), "secondary" → md.comp.secondaryNavigationTab (both hub ACTIVE sets; androidx split the same way into PrimaryTabRow/SecondaryTabRow after deprecating the merged TabRow)',
    'containerHeight': 'primary: 48dp label-only, 64dp with a stacked icon+label tab (the comp.primaryNavigationTab.withIconAndLabelText.container.height row); secondary: 48dp always — the secondary set defines no icon-and-label height row. The legacy build rendered fixed 64 (primary) / 48 (secondary) regardless of content; prior-build delta',
    'secondaryLabels': 'title-small on BOTH variants (comp.secondaryNavigationTab.labelText.type = md.sys.typescale.title-small, the same row the primary set\'s with-label-text carries). The legacy build used label-large for secondary; prior-build delta (identical metrics in sys.json today, so no visual break — the semantic row is what changes)',
    'secondaryActiveColor': 'on-surface (comp.secondaryNavigationTab.active.labelText.color). The legacy build rendered the secondary active tab in primary; prior-build delta — spec-forced visual change',
    'secondaryIcons': 'secondary tabs render their item icon (the secondary set carries with-icon rows: 24dp, active on-surface / inactive on-surface-variant). The legacy build dropped icons on secondary; prior-build delta',
    'indicator': 'primary: a 3dp bar under the WHOLE tab inset 2dp on each side (hub §Measurements), min length 24dp, top corners rounded 3 (shape 3,3,0,0); secondary: a 2dp bar spanning the full tab width (no shape row). The legacy build rendered a fixed 64dp-wide rounded-full bar in both variants; prior-build delta',
    'additive.divider': 'a 1dp bottom rule on the row (a non-optional hub anatomy element; androidx draws HorizontalDivider by default). The legacy build drew none',
    'additive.iconPosition': 'per-item "leading" composition = androidx LeadingIconTab (row layout: icon 24dp + 8dp gap + label, 16dp horizontal padding, SmallTabHeight 48); default "top" (stacked). Hub-silent; androidx addition',
    'additive.badge': 'per-item badge element slot (hub anatomy lists Badge on primary and secondary tabs; §Measurements: 4dp inline label→badge gap, 6dp stacked-icon overlap). Rendered via caller <Badge/> elements — the navigation-bar slot precedent',
    'additive.disabled': 'per-item disabled (androidx Tab.enabled param). No disabled rows exist in either hub set — treatment projected from md.sys generic disabled (content colors at the md.sys disabled content opacity recorded below, indicator undimmed); see disabled.source',
  },
  measurement: {
    $comment: 'hub §Measurements / androidx constants that are NOT component token rows — geometry the renderer applies around the token rows in ./tokens.ts.',
    source: 'hub components/tabs/specs.md §Measurements + guidelines.md; androidx Tab.kt / TabRowDefaults.kt (v0_162)',
    activeIndicatorInset: 2,
    activeIndicatorInsetSource: 'hub §Measurements \'Primary tab active indicators are inset 2dp on each side\' — applied to the tab\'s width in BOTH fixed and scrollable rows',
    activeIndicatorMinLength: 24,
    activeIndicatorMinLengthSource: 'hub §Measurements \'a minimum length of 24dp\'; androidx clamps the same 24dp floor in TabRowImpl (indicatorWidth = maxOf(contentWidth, 24.dp))',
    horizontalTextPadding: 16,
    horizontalTextPaddingSource: 'androidx Tab.kt HorizontalTextPadding = 16dp (pads the TEXT box in stacked/label-only tabs; pads the whole row in LeadingIconTab); hub-silent',
    stackedIconLabelSpace: 4,
    stackedIconLabelSpaceSource: 'NO hub row exists for the stacked icon→label gap (androidx derives it from baseline math); 4dp kept from the pre-rebuild build as a recorded house value',
    inlineIconLabelSpace: 8,
    inlineIconLabelSpaceSource: 'hub §Measurements \'Padding between inline icon and text | 8dp\' = androidx TextDistanceFromLeadingIcon 8dp (agree)',
    scrollableMinTabWidth: 90,
    scrollableMinTabWidthSource: 'androidx TabRowDefaults.ScrollableTabRowMinTabWidth = 90dp; hub-silent (guidelines: scrollable tab width \'is defined by the length of its text label\' — 90 is the floor)',
    scrollableEdgePadding: 52,
    scrollableEdgePaddingSource: 'hub guidelines: \'the first visible tab should be offset by 52dp from the left side of the device for both web and mobile\' = androidx ScrollableTabRowEdgeStartPadding 52dp (agree); rendered as a leading spacer inside the scroll content',
    badgeInlineGap: 4,
    badgeInlineGapSource: 'hub §Measurements \'Padding between inline text and badge | 4dp\' (leading composition)',
    badgeStackedOverlap: 6,
    badgeStackedOverlapSource: 'hub §Measurements \'Overlap of badge on stacked icon | 6dp\' — the badge protrudes 6dp past the icon\'s top-trailing corner per edge (see notExposed.badgeGeometry)',
    minTouchTarget: 48,
    minTouchTargetSource: 'hub accessibility: targets stay ≥48dp — the row height (48) already meets it; no hitSlop (edge-to-edge slots must not steal neighbor touches, segmented-button precedent)',
  },
  divider: {
    placement: 'absolute along the row\'s bottom edge, UNDER the active indicator (androidx TabRowImpl places the divider at the bottom and the indicator \'on top of the divider\' — TabRowDefaults kdoc)',
    hubRow: 'both sets: divider.color = md.sys.color.surface-variant, height 1dp, each annotated \'use the standalone divider component instead of nested tokens\' — the redirect to the standalone Divider component (md.comp.divider.color = outline-variant, .thickness = 1dp; androidx DividerTokens agrees) is applied, so no tabs-local divider token is published',
    heightSource: 'both sets: divider.height = 1dp = androidx DividerTokens.Thickness; hub §Measurements \'The divider is included in the height, placed inside the container\'',
  },
  indicator: {
    source: 'androidx TabRowDefaults.PrimaryIndicator/SecondaryIndicator + TabIndicatorModifier; the color/height/shape token rows now live in ./tokens.ts',
    motion: {
      source: 'androidx TabRowImpl: \'val tabIndicatorAnimationSpec = MotionSchemeKeyTokens.DefaultSpatial.value<Dp>()\' — the indicator\'s offset AND width animate on the default spatial spring',
      slide: 'ONE absolute bar per row, position animated on spring defaultSpatial (motion.ts SPRING_DEFAULT_SPATIAL; the legacy build used fastSpatial — androidxDelta recorded)',
      widthSnap: 'AnimatedValue cannot bind width and native transitions have no width (style.rs — navigation-rail engine finding): the bar\'s width follows each selected tab by SNAP, the slide by spring; in fixed rows every slot is equal so the width never changes. androidx animates both on defaultSpatial — delta recorded',
      inlineFallback: 'before the first layout of the selected tab (headless tests never lay out) the bar renders INSIDE the active tab (left/right = the inset rows), remounting with a spring LayoutAnimation (the legacy fallback, kept)',
    },
  },
  container: {
    shadowColorRuling: 'the secondary set lists container.shadow-color = md.sys.color.shadow; the role now exists (neutral tone 0) but the tab\'s level0 draws no shadow, so the row stays recorded-not-applied (nav-bar shadowColorBug precedent)',
  },
  disabled: {
    contentOpacity: 0.38,
    source: 'md.sys generic disabled content opacity (sys.json state.disabled.contentOpacity); NEITHER hub set nor androidx Tab defines a disabled row, so the treatment is a PROJECTION onto the state\'s REST content colors — the active indicator keeps its full color (navigation-bar projection precedent). Not a component token row: no spec row exists to name.',
    indicator: 'undimmed (the indicator keeps its full token color on a selected disabled tab)',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): the press host is the TAB CELL (androidx makes the whole Tab selectable); Android draws the native android.ripple at the pressed state-layer alpha — primary tabs ripple PRIMARY in BOTH states (the swapped pressed rows), secondary tabs ripple on-surface; other platforms render the ported ink from the press point, clipped by the cell frame (overflow:hidden). Hover/focus are flat state-layer blends over the surface container on every platform. NO state-layer overlay children',
    a11y: 'row role tablist, cells role tab reporting accessibilityState.selected (androidx Role.Tab + selectable(selected)); cell accessibilityLabel = the item label (hub labeling guidance); the tablist is the single keyboard focus stop (a no-op press host per types.d.ts \'views that take presses\'), cells focusable={false}; arrow/home/end move the selection while the tablist holds focus (nsh keymap, automatic activation — selection follows focus), SKIPPING disabled tabs (androidx enabled=false is unselectable) and clamping at the ends (no wrap — the hub discourages looping tab sets)',
    ariaControls: 'nsh exposes no aria-relationship attribute: `panelId` is recorded in the tablist\'s accessibilityLabel (\'Tabs, controls: …\') — the legacy approximation, kept',
    scrollable: 'scrollable rows ride a horizontal Scroll: tabs shrink-wrap their content (min 90dp, 52dp leading edge padding) and may run past the edges; the divider and the sliding indicator live INSIDE the scroll content so they travel with the tabs. androidx animate-scrolls a newly selected off-screen tab toward the center (ScrollableTabData.onLaidOut) — nsh\'s Scroll exposes only mount-time contentOffset (no programmatic scroll-to), recorded under notExposed.autoCenter',
    equalWidth: 'fixed rows divide the container into equal slots (hub: \'Tabs are divided into equal sections\'; androidx TabRowImpl tabWidth = rowWidth / count)',
  },
  notExposed: {
    $comment: 'official rows recorded for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    focusIndicator: {
      source: 'both sets: focus.indicator.color = md.sys.color.secondary; focus.indicator.thickness = md.sys.state.focus-indicator.thickness; focus.indicator.outline.offset = md.sys.state.focus-indicator.inner-offset',
      status: 'WIRED through the native outline channel (outlineWidth/outlineColor/outlineOffset, the Switch/SegmentedButton precedent): ./tokens.ts exposes the three leaves. The pinned snapshots publish NO numeric thickness/offset (sys.json focusIndicator note), so both read the sys null defaults and no ring is drawn — the hover/focus state layers remain the cue. A theme that assigns the sys rows gets a real ring. Naming delta: the hub\'s tabs rows name inner-offset, the vendored sys tree models outerOffset (the only published address).',
    },
    autoCenter: {
      source: 'androidx ScrollableTabData: a newly selected scrollable tab animate-scrolls toward the viewport center on defaultSpatial',
      whyNotExposed: 'nsh Scroll offers mount-time contentOffset only — no programmatic scroll-to API; revisit when the framework grows one',
    },
    density: {
      source: 'hub accessibility: \'Avoid applying density by default — this lowers their targets below our best practice of 48x48\'',
      whyNotExposed: 'the hub advises against it entirely; no density prop',
    },
    deprecatedAndroidxApi: {
      source: 'androidx TabRow / ScrollableTabRow / TabRowDefaults.Indicator / tabIndicatorOffset(currentTabPosition) are @Deprecated (WARNING) in favor of Primary/Secondary(TabRow|ScrollableTabRow) + the scope-based indicators',
      whyNotApplied: 'our variant prop already maps onto the replacement API; the deprecated merged-TabRow defaults (SecondaryIndicator on a primary set, 3dp via the primary token) are transcribed-not-applied',
    },
    badgeGeometry: {
      source: 'hub §Measurements: \'Padding between inline text and badge 4dp\', \'Overlap of badge on stacked icon 6dp\'',
      whyNotExposed: 'the anchor is exposed (additive badge slot): stacked badges pin overlapping the icon\'s top-trailing corner with a 6dp protrusion per edge; inline (leading-composition) badges sit 4dp after the label. The badge\'s own size/offsets ride ./badge (md.comp.badge.*)',
    },
  },
} satisfies TabsTokenData
