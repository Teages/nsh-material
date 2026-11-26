/**
 * Snackbar's pill layer: the anchored bar, its container style and the content it wraps.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { SnackbarTokenContract } from './tokens'
import type { SnackbarPillProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SnackbarPillBody } from './body'
import {
  snackbarContainerStyle,
  snackbarCustomContentStyle,
  snackbarPillBoxStyle,
  snackbarPillRootStyle,
} from './layout'
import { createSnackbarPillModel } from './model'
import { bindSnackbarPillExit, createSnackbarMotion } from './motion'
import { SNACKBAR_TOKENS } from './tokens'

/** The pill; mounted fresh per open, so every appearance animates. */
export function SnackbarPill(props: SnackbarPillProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
  const motion = createSnackbarMotion({ md })
  const model = createSnackbarPillModel(props, { tokens, motion })

  bindSnackbarPillExit(props, motion)

  return (
    <View
      onLayout={({ bounds }) => model.setLaneWidth(bounds.size.width)}
      class={props.class}
      style={[
        snackbarPillRootStyle(model.fill()),
        props.style,
      ]}
    >
      <View
        testID={props.testID}
        style={[
          motion.style,
          snackbarContainerStyle(md, tokens, model.colors, model.twoLines()),
          snackbarPillBoxStyle(model.fill()),
        ]}
      >
        {props.children
          ? (
              <View style={snackbarCustomContentStyle()}>
                {props.children}
              </View>
            )
          : (
              <SnackbarPillBody
                message={props.message ?? ''}
                actionLabel={props.actionLabel}
                onActionPress={() => props.onAction?.()}
                withDismissAction={props.withDismissAction}
                onDismissPress={() => props.onDismiss?.()}
                actionOnNewLine={props.actionOnNewLine}
                actionRef={model.actionRef}
                colors={model.colors}
                tokens={tokens}
                onLines={model.setLines}
                fillWidth={model.fill()}
                testID={props.testID}
              />
            )}
      </View>
    </View>
  )
}
