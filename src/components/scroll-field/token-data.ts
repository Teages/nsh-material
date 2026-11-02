/**
 * ScrollField design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.scroll-field — the generic wheel picker. m3.material.io has NO scroll-field page (catalog-only; the AndroidX Material3 source is the only specification), so the values here are transcribed from androidx Material3 ScrollField.kt and its ScrollFieldDefaults (2026), cited row by row. TimeScroll (../time-picker/tokens.json timeScroll) composes this component with the vibrant time-picker colors/metrics. The COLOR, geometry and disabled rows are component TOKENS now: src/components/scroll-field/tokens.ts (comp.scrollField.*) carries container color/height/shape, item.height and the disabled rows. This file keeps the typography roles and behavior/provenance records; its height/itemHeight/shape values are the fallbacks the PURE exported helpers use (they run outside a component scope) and must stay in sync with the token defaults.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface ScrollFieldTokenData {
  $comment: string
  version: number
  source: {
    androidx: string
    hub: string
  }
  height: number
  itemHeight: number
  shape: CornerToken | 'full'
  typography: {
    item: TypeRole
    selected: TypeRole
  }
  behavior: {
    source: string
    approximation: string
  }
}

/** `scroll-field` design data — values transcribed with their sources in the records below. */
export const SCROLL_FIELD_TOKEN_DATA = {
  $comment: 'md.comp.scroll-field — the generic wheel picker. m3.material.io has NO scroll-field page (catalog-only; the AndroidX Material3 source is the only specification), so the values here are transcribed from androidx Material3 ScrollField.kt and its ScrollFieldDefaults (2026), cited row by row. TimeScroll (../time-picker/tokens.json timeScroll) composes this component with the vibrant time-picker colors/metrics. The COLOR, geometry and disabled rows are component TOKENS now: src/components/scroll-field/tokens.ts (comp.scrollField.*) carries container color/height/shape, item.height and the disabled rows. This file keeps the typography roles and behavior/provenance records; its height/itemHeight/shape values are the fallbacks the PURE exported helpers use (they run outside a component scope) and must stay in sync with the token defaults.',
  version: 1,
  source: {
    androidx: 'androidx-material3/ScrollField.kt — ScrollFieldDefaults.ScrollFieldHeight 120.dp; ItemHeight 52.dp (internal); shape ShapeDefaults.Large (16dp); defaultScrollFieldColors: containerColor surfaceContainerLowest, contentColor outline, selectedContentColor onSurface; disabled colors are onSurface at DisabledAlpha 0.38 (except the container, surfaceContainerLowest at the same alpha); ScrollFieldDefaults.Item text lerps displayMedium → displayLargeEmphasized by selection; generic ScrollField state uses an infinite wrapping pager (InfinitePageCount 100000) with the selected item centered, tap selects, drag one row at a time, keyboard Up/Down moves one option, and the semantics carry a contentDescription + stateDescription + progress range.',
    hub: 'no m3.material.io page exists for this component (the catalog entry records catalogOnly true); no hub values are invented.',
  },
  height: 120,
  itemHeight: 52,
  shape: 'large',
  typography: {
    item: 'displayMedium',
    selected: 'displayLarge',
  },
  behavior: {
    source: 'ScrollField.kt ScrollFieldImpl: VerticalPager(pageSize = PageSize.Fixed(itemHeight), snapPosition = SnapPosition.Center, horizontalAlignment = CenterHorizontally); each page is clickable to animateScrollToOption(index) and reports semantics { selected = isSelected }; onKeyEvent DirectionUp/DirectionDown animates one page; clearAndSetSemantics sets contentDescription, stateDescription = fieldAccessibilityDescription(targetOption), progressBarRangeInfo over the infinite pager and setProgress. Wrapping comes from page % itemCount over the infinite pager.',
    approximation: 'No pager fling inertia: the drag gesture moves one row at a time and snaps to the row nearest the finger release, like the pre-extraction TimeScroll gesture; androidx gets inertia from the native pager. Recorded for the report.',
  },
} satisfies ScrollFieldTokenData
