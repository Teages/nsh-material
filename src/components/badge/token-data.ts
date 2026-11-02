/**
 * Badge design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * badge: md.comp.badge.* — this file keeps the NON-TOKEN source records for the badge block (measurements, placement offsets, legacy cap/api notes). The hub's 13 rows are component TOKENS now in ./tokens.ts under the spec's names: color, shape, size, large.{color,shape,size}, large.labelText.{color,font,lineHeight,size,tracking,weight,type}. Badges are non-interactive: neither source defines state/disabled rows. `naming` records the TS path ← hub row mapping and the one missing leaf value.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface BadgeTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
    splitFrom: string
  }
  badge: {
    $comment: string
    source: string
    apiMapping: {
      count: string
      showZero: string
      dot: string
      children: string
      noInteractionProps: string
    }
    type: {
      role: TypeRole
      source: string
    }
    geometry: {
      dot: {
        source: string
        size: number
        shape: CornerToken | 'full'
        cornerResolved: number
      }
      large: {
        source: string
        size: number
        shape: CornerToken | 'full'
        cornerResolved: number
        horizontalPadding: number
        oneDigitMinWidth: number
        maxCount: {
          width: number
          height: number
          source: string
        }
      }
      offset: {
        dot: {
          top: number
          right: number
        }
        large: {
          top: number
          right: number
        }
        source: string
        androidxDelta: string
      }
    }
    naming: {
      $comment: string
      namespace: string
      segments: {
        'label-text': string
      }
      normalized: Record<string, never>
      extensions: Record<string, never>
      fallbacks: {
        'large.labelText.font': string
      }
    }
  }
}

/** `badge` design data — values transcribed with their sources in the records below. */
export const BADGE_TOKEN_DATA = {
  $comment: 'badge: md.comp.badge.* — this file keeps the NON-TOKEN source records for the badge block (measurements, placement offsets, legacy cap/api notes). The hub\'s 13 rows are component TOKENS now in ./tokens.ts under the spec\'s names: color, shape, size, large.{color,shape,size}, large.labelText.{color,font,lineHeight,size,tracking,weight,type}. Badges are non-interactive: neither source defines state/disabled rows. `naming` records the TS path ← hub row mapping and the one missing leaf value.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/badges/specs.md — md.comp.badge (13 tokens) + Measurements + guidelines.md (\'placed on the ending edge of icons\'; \'anchored inside the icon bounding box. As the number count increases for large badges, their width expands, but keeps the same placement\'); androidx tokens/BadgeTokens.kt (VERSION 0_103) + Badge.kt (Badge min-size + BadgeWithContentHorizontalPadding 4dp + BadgedBox offsets 6/6 and 12/14)',
    androidx: 'androidx-material3 tokens/AssistChipTokens.kt + FilterChipTokens.kt + InputChipTokens.kt + SuggestionChipTokens.kt (VERSION 7_0_1) + tokens/ChipsTokens.kt (VERSION 37.2.1) + Chip.kt (ChipContent padding + arrangement, AnimatingChipContent fade/expand specs, Role.Button/Role.Checkbox semantics, ContentPadding 8dp + HorizontalElementsPadding 8dp) + tokens/BadgeTokens.kt (VERSION 0_103) + Badge.kt (Badge min-size/padding, BadgedBox 6/6 and 12/14 offsets)',
    splitFrom: 'src/components/chip/tokens.json',
  },
  badge: {
    $comment: 'md.comp.badge.* — the badge shares this file per the wave plan (one chip.json carrying the badge rows). Badges are non-interactive: neither source defines state/disabled rows, so the component takes no press handling. The color rows (error container / on-error content) now live in ./tokens.ts (md.comp.badge.*); this block keeps the type, geometry and legacy notes.',
    source: 'md3-reference-hub docs/components/badges/specs.md — md.comp.badge (13 tokens) + Measurements + guidelines.md (\'placed on the ending edge of icons\'; \'anchored inside the icon bounding box. As the number count increases for large badges, their width expands, but keeps the same placement\'); androidx tokens/BadgeTokens.kt (VERSION 0_103) + Badge.kt (Badge min-size + BadgeWithContentHorizontalPadding 4dp + BadgedBox offsets 6/6 and 12/14)',
    apiMapping: {
      count: 'the large badge\'s label text (counts); the legacy cap renders \'99+\' above 99 — the hub overview shows a 4-digit max-count anatomy (16x34 container), recorded in geometry.large.maxCount and kept as the recorded (not applied) form',
      showZero: 'legacy visibility rule (a count of 0 hides the badge unless showZero) — app state, no hub token rows',
      dot: 'forces the small badge regardless of count (legacy)',
      children: 'the anchor element: legacy wraps an optional child and pins the badge to its top-trailing corner (hub guidelines: \'placed on the ending edge of icons\'); without a child the badge stands alone',
      noInteractionProps: 'badges are never pressable in either source — no onPress/ripple exists',
    },
    type: {
      role: 'labelSmall',
      source: 'md.comp.badge.large.label-text.* = md.sys.typescale.label-small; androidx LargeLabelTextFont = LabelSmall (11/16, w500, tracking 0.5 in sys.json)',
    },
    geometry: {
      dot: {
        source: 'md.comp.badge.size = 6dp + md.comp.badge.shape = md.sys.shape.corner.full (both published as token leaves in ./tokens.ts from this block); androidx BadgeTokens.Size 6dp / Shape CornerFull; hub Measurements \'Small badge size 6dp, shape 3dp corner radius\' (corner.full of a 6dp box = 3dp — the token and measurement tables agree)',
        size: 6,
        shape: 'full',
        cornerResolved: 3,
      },
      large: {
        source: 'md.comp.badge.large.size = 16dp + large.shape = corner.full (both published as token leaves); androidx BadgeTokens.LargeSize 16dp / LargeShape CornerFull + Badge defaultMinSize(minWidth 16, minHeight 16) + BadgeWithContentHorizontalPadding 4dp; hub Measurements \'Large badge one digit size 16dp, shape 8dp corner radius, padding between badge and text container 4dp\'',
        size: 16,
        shape: 'full',
        cornerResolved: 8,
        horizontalPadding: 4,
        oneDigitMinWidth: 16,
        maxCount: {
          width: 34,
          height: 16,
          source: 'hub Measurements \'Large badge max character count size 16x34dp\' — the 4-digit max-count anatomy; the legacy \'99+\' cap renders narrower under label-small, recorded not enforced',
        },
      },
      offset: {
        dot: {
          top: 0,
          right: 0,
        },
        large: {
          top: -2,
          right: -4,
        },
        source: 'hub Measurements \'Small badge: distance from top trailing icon corner to bottom leading badge corner 6x6dp / Large badge: 14x12dp\': the 6dp dot\'s bottom-leading corner sits 6 down / 6 in from the anchor\'s top-trailing corner, which pins the dot\'s bounding box exactly AT the corner (top 6-6=0, right 6-6=0); the 16dp large badge\'s bottom-leading corner sits 14 down / 12 in → top 14-16=-2, right 12-16=-4 for the one-digit 16-wide box',
        androidxDelta: 'BadgedBox pins the badge\'s LEADING edge 12dp in from the anchor\'s trailing edge (BadgeWithContentHorizontalOffset; dot BadgeOffset 6), so wider badges grow RIGHTWARD off the anchor; the nsh wrapper pins the TRAILING edge (right -4) so wider caps grow over the anchor — the legacy look is kept, delta recorded',
      },
    },
    naming: {
      $comment: 'Multi-word hub ids are camelCased (`label-text` → `labelText`).',
      namespace: 'md.comp.badge.*  →  comp.badge.*',
      segments: {
        'label-text': 'labelText',
      },
      normalized: {},
      extensions: {},
      fallbacks: {
        'large.labelText.font': 'null — the hub references md.sys.typescale.label-small.font, but this repo\'s sys.type rows carry size/lineHeight/weight/tracking only (no font family; the host default font is used). Recorded, not invented.',
      },
    },
  },
} satisfies BadgeTokenData
