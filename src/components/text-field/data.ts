/**
 * The TextField family's token-tree binding: both baseline hub namespaces and the M3 Expressive
 * set, looked up once per component body.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-design/tokens/data/text-fields.json
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 */

import type { TextFieldTokenSet } from './colors'
import type {
  ExpressiveTextFieldTokenContract,
  FilledTextFieldTokenContract,
  OutlinedTextFieldTokenContract,
} from './tokens'
import { useCompTokens } from '../../foundation/token/component-tokens'
import {
  EXPRESSIVE_TEXT_FIELD_TOKEN_NAME,
  EXPRESSIVE_TEXT_FIELD_TOKENS,
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,
  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,
} from './tokens'

/** Binds the two baseline hub namespaces and the Expressive set to the nearest theme. */
export function useTextFieldTokens(): TextFieldTokenSet {
  return {
    filled: useCompTokens<FilledTextFieldTokenContract>(
      FILLED_TEXT_FIELD_TOKEN_NAME,
      FILLED_TEXT_FIELD_TOKENS,
    ),
    outlined: useCompTokens<OutlinedTextFieldTokenContract>(
      OUTLINED_TEXT_FIELD_TOKEN_NAME,
      OUTLINED_TEXT_FIELD_TOKENS,
    ),
    expressive: useCompTokens<ExpressiveTextFieldTokenContract>(
      EXPRESSIVE_TEXT_FIELD_TOKEN_NAME,
      EXPRESSIVE_TEXT_FIELD_TOKENS,
    ),
  }
}
