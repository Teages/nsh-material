/**
 * Divider design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * divider: Split out of src/components/card/tokens.json in the 2026-10 layout pass so the component owns its rows; the block keeps its own source citation.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface DividerTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
    splitFrom: string
  }
  divider: {
    source: string
    thickness: number
    thicknessSource: string
    inset: {
      source: string
      fullWidth: string
      start: number
      startSource: string
      middle: number
      middleSource: string
      mirrorEnd: string
    }
  }
  geometry: {
    dividerThickness: {
      source: string
      dp: number
    }
  }
  notExposed: {
    dividerPageMargins: {
      source: string
      whyNotExposed: string
    }
    dividerVertical: {
      source: string
      status: string
    }
  }
  apiMapping: {
    'divider.inset': string
    'divider.orientation': string
  }
}

/** `divider` design data — values transcribed with their sources in the records below. */
export const DIVIDER_TOKEN_DATA = {
  $comment: 'divider: Split out of src/components/card/tokens.json in the 2026-10 layout pass so the component owns its rows; the block keeps its own source citation.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/divider/specs.md (2026-02-11) — md.comp.divider (2 tokens) + measurements; androidx Divider.kt + tokens/DividerTokens.kt (VERSION v0_117)',
    androidx: 'androidx-material3 Card.kt (defaultCardColors/defaultElevatedCardColors/defaultOutlinedCardColors composites, outlinedCardBorder, CardElevation.shadowElevation disabled snap) + tokens/FilledCardTokens.kt (v0_210) + tokens/ElevatedCardTokens.kt (v0_210) + tokens/OutlinedCardTokens.kt (v0_192) + Divider.kt (HorizontalDivider/VerticalDivider/DividerDefaults) + tokens/DividerTokens.kt (v0_117)',
    splitFrom: 'src/components/card/tokens.json',
  },
  divider: {
    source: 'md3-reference-hub docs/components/divider/specs.md (2026-02-11) — md.comp.divider (2 tokens) + measurements; androidx Divider.kt + tokens/DividerTokens.kt (VERSION v0_117)',
    thickness: 1,
    thicknessSource: 'md.comp.divider.thickness = 1dp; DividerTokens.Thickness = 1.dp — agree (see geometry.dividerThickness for the hairline note)',
    inset: {
      source: 'hub divider measurements table',
      fullWidth: 'Divider full-width = 100%',
      start: 16,
      startSource: 'Divider inset left margin 16dp, inset right margin 0dp — the API\'s "start" mode',
      middle: 16,
      middleSource: 'Divider middle-inset left margin 16dp, middle-inset right margin 16dp — the API\'s "both" mode',
      mirrorEnd: 'the API\'s "end" mode mirrors the inset left margin to the right side (0/16) — no hub row names a right-only inset; recorded as the symmetric case',
    },
  },
  geometry: {
    dividerThickness: {
      source: 'md.comp.divider.thickness = 1dp; androidx DividerTokens.Thickness = 1.dp — agree. androidx draws a Canvas stroke and supports Dp.Hairline (1 physical pixel); nsh has no hairline unit, so the 1dp renders as 1 logical point (recorded deviation)',
      dp: 1,
    },
  },
  notExposed: {
    dividerPageMargins: {
      source: 'hub divider measurements: divider right margin 8dp, divider bottom margin 8dp, space between divider & supporting-text 4dp',
      whyNotExposed: 'parent-layout guidance rows, not component props',
    },
    dividerVertical: {
      source: 'androidx VerticalDivider — same DividerTokens, width = thickness, fillMaxHeight',
      status: 'RETIRED 2026-10-30 — implemented and exposed as the `orientation` prop ("horizontal" | "vertical"; apiMapping.divider.orientation), superseding the earlier \'the API has no orientation slot\' reading; kept here for the review trail',
    },
  },
  apiMapping: {
    'divider.inset': '"none" (default, full width) | "start" (hub \'inset\': left 16 / right 0) | "end" (mirror: left 0 / right 16 — no explicit hub row) | "both" (hub \'middle-inset\': 16/16). The union API is kept; the geometry moves 72pt → the hub\'s 16dp',
    'divider.orientation': 'androidx VerticalDivider (same DividerTokens, width = thickness) — EXPOSED 2026-10-30 as the `orientation` prop ("horizontal" | "vertical"): the hub overview\'s configuration list \'Ability to have vertical dividers\' + the guidelines\' Vertical divider section name the variant (the token set itself stays orientation-free — the same two tokens draw both rules); vertical renders as a fixed 1pt-width rule with alignSelf "stretch" (nsh\'s spelling of androidx\'s fillMaxHeight().width(thickness)) and the inset union stays horizontal-rule geometry (androidx VerticalDivider has no inset parameter; the hub margins are left/right) — retiring notExposed.dividerVertical',
  },
} satisfies DividerTokenData
