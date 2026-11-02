/**
 * Carousel design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.carousel-item.* + the carousel layouts' measurement tables — transcribed from the hub components/carousel/{overview,specs,guidelines,accessibility}.md snapshot (2026-05-18), cross-checked against androidx material3 carousel/{Carousel.kt,Keylines.kt,KeylineList.kt,Strategy.kt,Arrangement.kt,CarouselParallaxScrollEffect.kt} (androidx-main commit fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: the hub measurement tables set the requirements; androidx deltas are recorded, never silently merged. Geometry math is PORTED from the androidx keyline providers (see src/components/carousel/index.tsx) — this file only holds the numeric constants those providers take. The TOKEN rows (container color/elevation/shape, with-outline rows, hover/focus/pressed state layers + elevations + focus indicator, disabled rows) are component TOKENS now: they live as references and literals in ./tokens.ts, transcribed from the same sources. This file keeps the non-token measurement tables (padding/spacing, small-item clamp, dynamic width rules, multi-aspect band, Show all padding) and the behavior/layout notes.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface CarouselTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  geometry: {
    itemSpacing: {
      dp: number
      source: string
    }
    fullScreenItemSpacing: {
      dp: number
      source: string
    }
    leadingPadding: {
      dp: number
      source: string
    }
    trailingPaddingContained: {
      dp: number
      source: string
    }
    trailingPaddingUncontained: {
      dp: number
      source: string
    }
    verticalPadding: {
      dp: number
      source: string
    }
    minSmallItemWidth: {
      dp: number
      source: string
    }
    maxSmallItemWidth: {
      dp: number
      source: string
    }
    anchorSize: {
      dp: number
      source: string
    }
    mediumLargeItemDiffThreshold: {
      value: number
      source: string
    }
    preferredLargeRatio: {
      value: number
      source: string
    }
    uncontainedItemRatio: {
      value: number
      source: string
    }
    defaultItemHeight: {
      dp: number
      source: string
    }
    multiAspect: {
      minAspect: number
      maxAspect: number
      minSource: string
      maxSource: string
    }
    showAllPadding: {
      dp: number
      source: string
    }
  }
  stateAndElevation: string
  behavior: {
    scroll: string
    heroAdvance: string
    parallax: string
    sizeMorph: string
    fading: string
    showAll: string
    labels: string
    reducedMotion: {
      source: string
      implementation: string
    }
  }
  notExposed: {
    shadowColor: string
    surfaceTintLayer: string
    focusIndicator: string
    fullScreenLayout: string
  }
}

/** `carousel` design data — values transcribed with their sources in the records below. */
export const CAROUSEL_TOKEN_DATA = {
  $comment: 'md.comp.carousel-item.* + the carousel layouts\' measurement tables — transcribed from the hub components/carousel/{overview,specs,guidelines,accessibility}.md snapshot (2026-05-18), cross-checked against androidx material3 carousel/{Carousel.kt,Keylines.kt,KeylineList.kt,Strategy.kt,Arrangement.kt,CarouselParallaxScrollEffect.kt} (androidx-main commit fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: the hub measurement tables set the requirements; androidx deltas are recorded, never silently merged. Geometry math is PORTED from the androidx keyline providers (see src/components/carousel/index.tsx) — this file only holds the numeric constants those providers take. The TOKEN rows (container color/elevation/shape, with-outline rows, hover/focus/pressed state layers + elevations + focus indicator, disabled rows) are component TOKENS now: they live as references and literals in ./tokens.ts, transcribed from the same sources. This file keeps the non-token measurement tables (padding/spacing, small-item clamp, dynamic width rules, multi-aspect band, Show all padding) and the behavior/layout notes.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/carousel/specs.md — md.comp.carousel-item (27 tokens) + the Multi-browse / Uncontained / Uncontained multi-aspect ratio / Hero / Center-aligned hero / Full-screen measurement tables; guidelines.md (snap vs default scrolling, Show all requirement); accessibility.md (\'The Show all button should have a padding of 4dp\', the 48dp arrow alternative, labels, reduced motion)',
    androidx: 'androidx-material3 carousel/Carousel.kt (CarouselDefaults.MinSmallItemSize 40.dp / MaxSmallItemSize 56.dp / AnchorSize 10.dp / MediumLargeItemDiffThreshold 0.85f), Keylines.kt (multiBrowseKeylineList, uncontainedKeylineList, heroKeylineList, createLeftAligned/CenterAlignedKeylineList, calculateMediumChildSize), KeylineList.kt (keylineListOf pivot math, lerp), Arrangement.kt (findLowestCostArrangement/fit), CarouselParallaxScrollEffect.kt (getMaskIntensity + calculateItemInfo, the multi-aspect parallax ported for ctx.parallax)',
  },
  geometry: {
    itemSpacing: {
      dp: 8,
      source: 'specs.md measurement tables (every layout): \'Padding between elements | 8dp\'. DELTA: androidx CarouselDefaults.ItemSpacing is 0.dp in the pinned snapshot; the hub table is the requirement (the token provenance notes: the hub sets requirements, androidx deltas are recorded). The FULL-SCREEN table instead lists 16dp (fullScreenItemSpacing below).',
    },
    fullScreenItemSpacing: {
      dp: 16,
      source: 'specs.md Full-screen table: \'Padding between elements | 16dp\'',
    },
    leadingPadding: {
      dp: 16,
      source: 'specs.md: Multi-browse / Hero / Center-aligned hero \'Leading/trailing padding 16dp\'; Uncontained / Uncontained multi-aspect ratio \'Leading padding 16dp\' (leading only). Full-screen: 0dp.',
    },
    trailingPaddingContained: {
      dp: 16,
      source: 'specs.md Multi-browse / Hero / Center-aligned hero \'Leading/trailing padding 16dp\'',
    },
    trailingPaddingUncontained: {
      dp: 0,
      source: 'specs.md Uncontained and Uncontained multi-aspect ratio tables list a LEADING padding only — items \'bleed over the padding on each side when scrolling\' (specs.md caption), so there is no trailing content padding.',
    },
    verticalPadding: {
      dp: 8,
      source: 'specs.md measurement tables: \'Top/bottom padding | 8dp\' (the container\'s padding around the items)',
    },
    minSmallItemWidth: {
      dp: 40,
      source: 'specs.md \'Small carousel items have a minimum width of 40dp and a maximum width of 56dp\'; androidx CarouselDefaults.MinSmallItemSize = 40.dp — agree',
    },
    maxSmallItemWidth: {
      dp: 56,
      source: 'specs.md small item max 56dp; androidx CarouselDefaults.MaxSmallItemSize = 56.dp — agree',
    },
    anchorSize: {
      dp: 10,
      source: 'androidx CarouselDefaults.AnchorSize = 10.dp (internal; the off-screen filler keylines the providers add at each end) — the hub has no anchor concept',
    },
    mediumLargeItemDiffThreshold: {
      value: 0.85,
      source: 'androidx CarouselDefaults.MediumLargeItemDiffThreshold = 0.85f (calculateMediumChildSize\'s \'too similar to the large item\' bound in uncontainedKeylineList)',
    },
    preferredLargeRatio: {
      value: 0.6,
      source: 'NOT a token in either source: androidx requires preferredItemWidth from the caller (CarouselDefaults has no default) and the hub says \'Large item width | Dynamic, or user-set\'. The library default is 60% of the inner carousel width, chosen so a compact window resolves to the official one-large/one-medium/one-small multi-browse arrangement (see tests/components/carousel/carousel.test.tsx\'s hand-computed 390dp pin). Recorded approximation; prefer the preferredItemWidth prop.',
    },
    uncontainedItemRatio: {
      value: 0.75,
      source: 'NOT a token: uncontainedKeylineList/HorizontalUncontainedCarousel require an itemWidth from the caller. The default is 75% of the inner width, sized so the next item is cut off (\'lays out as many items as it can in the given item size without getting cut off\' — Keylines.kt). Prefer the itemWidth prop.',
    },
    defaultItemHeight: {
      dp: 180,
      source: 'NOT a token: the hub fixes no item height (\'no fixed width; it changes width depending on the window size\' — guidelines.md) and the height is the app\'s container size in androidx (the cross axis of the carousel). 180dp is the library\'s default so the demo/catalog surfaces render without a caller-supplied height; pass itemHeight for a different visual block.',
    },
    multiAspect: {
      minAspect: 0.5625,
      maxAspect: 1.7777777777777777,
      minSource: 'specs.md + guidelines.md: \'Item widths can range anywhere between 9:16 for min width size to 16:9 for max width\' (9/16 = 0.5625)',
      maxSource: '16/9 = 1.7778 (the same sentence). Parallax mask intensity from CarouselParallaxScrollEffect.getMaskIntensity uses the same 9/16..16/9 band.',
    },
    showAllPadding: {
      dp: 4,
      source: 'accessibility.md: \'The Show all button should have a padding of 4dp\' (the dedicated vertically-scrolling page of all items is the requirement; full-screen carousels are exempt)',
    },
  },
  stateAndElevation: 'The state-layer colors/opacities and the container elevations are COMPONENT TOKENS now (./tokens.ts): container.elevation = level0, hover.container.elevation = level1, focus/pressed/disabled = level0, and hover/focus/pressed.state-layer.{color,opacity} reference md.sys.color.on-surface / md.sys.state.<state>.state-layer-opacity. The item\'s 28dp corner is the container.shape TOKEN row (md.sys.shape.corner.extraLarge = 28) — no numeric corner is duplicated here. The hub\'s two non-modelled rows are recorded under notExposed below.',
  behavior: {
    scroll: 'guidelines.md: \'Default: Standard scrolling. Recommended for uncontained layouts.\' / \'Snap-scrolling: Scrolled items snap to the carousel\'s layout. Recommended for multi-browse, hero, and full-screen layouts.\' — the component sets snapToOffsets for multi-browse/hero/fading/full-screen, none for uncontained/multi-aspect.',
    heroAdvance: 'overview.md: \'Hero carousels swipe through one item at a time\' + CarouselDefaults.singleAdvanceFlingBehavior (PagerSnapDistance.atMost(1)) → disableIntervalMomentum on hero/full-screen.',
    parallax: 'overview.md: \'Item visuals have a parallax effect when scrolled\'; specs/guidelines + CarouselParallaxScrollEffect. The library computes the official per-item parallax distance (maskIntensity by aspect ratio) and publishes it as ctx.parallax (a natively bound translateX) — the caller applies it to visual content that is allowed to move; nsh\'s native Scroll cannot per-frame re-layout/mask item frames (see src/components/carousel/index.tsx header).',
    sizeMorph: 'AndroidX masks each Pager page to an interpolated keyline while scrolling (\'Items change size as they move through the carousel\' — overview.md). nsh\'s native Scroll has no per-item mask/clip rect and no per-frame width binding, so this library keeps the OFFICIAL KEYLINE WIDTHS and re-assigns them around the selected item when a scroll settles (widths rotate through the provider\'s focal sequence). Recorded approximation.',
    fading: 'NOT a hub layout: the hub\'s six layouts are multi-browse, uncontained, uncontained multi-aspect, hero, center-aligned hero and full-screen — there is no \'fading\' carousel in either source. The catalog\'s \'fading\' example is a library extension: the same official keyline arrangement with scroll-linked alpha as items leave the viewport (opacity is one of nsh\'s natively bindable channels). Labelled as an extension in the entry/demo.',
    showAll: 'accessibility.md / guidelines.md: on vertically-scrolling pages a carousel requires an accessible way to view all items; Material recommends a Show all button below the carousel that opens a dedicated vertically-scrolling page of all items; the button has 4dp padding. The component renders the button (the caller owns the page it opens — see playground/entries/components/carousel.tsx).',
    labels: 'accessibility.md: \'The carousel container is labelled appropriately and has the container role\'; each item\'s label \'reads out the total amount of items and the current item in focus\'. nsh\'s AccessibilityRole has no \'container\' (types.d.ts), so the Scroll carries role="list" and every item carries role="button" with an accessibilityLabel that includes its 1-based position and the total count; the container\'s label follows the same pattern.',
    reducedMotion: {
      source: 'accessibility.md \'Reduced motion\': \'the parallax effect should be removed and carousel items should no longer expand as they come into view. All items are the same size.\'',
      implementation: 'reduceMotion() (nsh reactive) flattens every multi-browse/hero/fading item to the provider\'s focal size, removes the ctx.parallax binding and removes the fading alpha; the layout still snaps to the uniform row\'s keyline offsets. Verified with open(..., { reducedMotion: true }) in tests/components/carousel/carousel.test.tsx.',
    },
  },
  notExposed: {
    shadowColor: 'md.comp.carousel-item.container.shadow-color = md.sys.color.shadow — the role now exists in the 35-role baseline scheme (neutral tone 0, #000000) and the md.sys.elevation rows follow it, so the item\'s level1 boxShadow follows a themed shadow. The component-level shadow-color row is still not exposed as a separate leaf (nothing renders a per-item override); level0 draws no shadow.',
    surfaceTintLayer: 'md.comp.carousel-item.container.surface-tint-layer.color = md.sys.color.surface-tint — the hub marks it DEPRECATED (\'surfaces no longer use surface-tint layers for tinting, please use the desired surface role directly\'); transcribed here, never applied.',
    focusIndicator: 'md.comp.carousel-item.focus.indicator.* is WIRED through the native outline channel (outlineWidth/outlineColor/outlineOffset, the Switch/SegmentedButton precedent): ./tokens.ts exposes the three leaves and ./index.tsx spreads them into the item\'s focusStyle. The numeric values are absent from both snapshots (sys.json focusIndicator note), so the sys rows read null and no ring is drawn until a theme assigns them; the focus state layer remains the cue.',
    fullScreenLayout: 'the spec\'s Full-screen layout (vertically scrolling, portrait only, 0 padding, 16dp between items) is implemented in the geometry resolver and exported as fullScreenKeylineList, but the catalog examples required this round do not include a full-screen demo (the entry\'s six examples are the brief\'s).',
  },
} satisfies CarouselTokenData
