/**
 * The TextField family's token-tree binding: both hub namespaces, looked up once per component body.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 */

import type { TextFieldTokenSet } from './colors'
import type { FilledTextFieldTokenContract, OutlinedTextFieldTokenContract } from './tokens'
import { useCompTokens } from '../../foundation/token/component-tokens'
import {
  FILLED_TEXT_FIELD_TOKEN_NAME,
  FILLED_TEXT_FIELD_TOKENS,
  OUTLINED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,
} from './tokens'

/** Binds both hub namespaces to the nearest theme. */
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
  }
}
