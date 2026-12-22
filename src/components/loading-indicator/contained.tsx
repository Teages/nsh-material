/**
 * The contained indicator: a shaped container (`primaryContainer`, its corner from the container
 * shape row) with the indicator centered inside it.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { LoadingIndicatorTokenContract } from './tokens'
import type { ContainedLoadingIndicatorProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { clamp01 } from '../progress'
import { LoadingIndicator } from './loading-indicator'
import { createLoadingIndicatorModel } from './model'
import { LOADING_INDICATOR_TOKENS } from './tokens'

/**
 * NOTE: the container is a background, not a smaller stage (the inner canvas takes
 * the whole footprint and shrinks its draw to 38/48); no track ring exists.
 */
export function ContainedLoadingIndicator(props: ContainedLoadingIndicatorProps) {
  const tokens = useCompTokens<LoadingIndicatorTokenContract>('loadingIndicator', LOADING_INDICATOR_TOKENS)
  const md = useMaterialTheme()
  const model = createLoadingIndicatorModel(props, tokens)
  const footprint = () => Math.min(model.width(), model.height())
  return (
    <View
      role="progressbar"
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? 'Loading'}
      accessibilityValue={
        typeof props.progress === 'number'
          ? {
              min: 0,
              max: 100,
              now: Math.round(clamp01(props.progress) * 100),
            }
          : undefined
      }
      accessibilityState={props.progress === undefined
        ? { busy: true }
        : undefined}
      class={`shrink-0 items-center justify-center ${props.class ?? ''}`}
      style={{
        width: model.width(),
        height: model.height(),
        borderRadius: cornerRadiusFrom(md, tokens.container.shape(), footprint()),
        backgroundColor:
          props.containerColor ?? tokens.contained.container.color(),
        ...props.style,
      }}
    >
      <LoadingIndicator
        size={footprint()}
        color={props.color ?? tokens.contained.activeIndicator.color()}
        progress={props.progress}
        accessibilityElementsHidden
      />
    </View>
  )
}
