/**
 * One host row: the pill in its lane box, with the swipe that lifts it off-screen and reports the
 * dismissal. Born either LIVE (it enters) or DEPARTING (it only exits).
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import type { Bounds } from 'nsh'
import type { SnackbarTokenContract } from '../snackbar/tokens'
import type { SnackbarHostEntryProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { snackbarContainerStyle, SnackbarPillBody } from '../snackbar'
import { SNACKBAR_TOKENS } from '../snackbar/tokens'
import { createSnackbarHostEntryGesture } from './entry-gesture'
import { createSnackbarHostEntryModel } from './entry-model'
import { snackbarHostEntryBoxStyle } from './layout'

/** One row: the pill plus its per-mount timer, born either LIVE or DEPARTING. */
export function SnackbarHostEntry(props: SnackbarHostEntryProps) {
  // nsh looks a context up once: bind the theme and tokens in the body, then pass them in.
  const md = useMaterialTheme()
  const tokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
  const model = createSnackbarHostEntryModel(props, { md, tokens })
  const gesture = createSnackbarHostEntryGesture(model, md)

  return (
    <View
      testID={props.testID}
      // Swipe only on LIVE rows; presses coexist with the pan natively.
      {...(props.departing
        ? {}
        : {
            pan: { x: model.x },
            onPanEnd: gesture.panEnd,
            onLayout: ({ bounds }: { bounds: Bounds }) => model.setRowWidth(bounds.size.width),
          })}
      // A swiped departing row is already off-screen: invisible, no motion style,
      // so even a pre-effect frame cannot flash it at its resting spot.
      style={[
        props.swiped
          ? { opacity: 0 }
          : model.motion.style,
        snackbarContainerStyle(md, tokens, model.colors, model.twoLines()),
        snackbarHostEntryBoxStyle(props.fillLane === true),
      ]}
    >
      <SnackbarPillBody
        message={props.entry.message}
        actionLabel={props.entry.actionLabel}
        onActionPress={model.pressAction}
        withDismissAction={props.entry.withDismissAction}
        onDismissPress={model.pressDismiss}
        actionOnNewLine={props.entry.actionOnNewLine}
        actionRef={model.setActionRef}
        colors={model.colors}
        tokens={tokens}
        onLines={model.setLines}
        fillWidth={props.fillLane === true}
        departing={props.departing}
        testID={props.testID}
      />
    </View>
  )
}
