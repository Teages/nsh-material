/**
 * MD3 snackbar host: a controlled queueing container over the ./snackbar pill.
 *
 * The family is split by layer: `types` (the entry, the host props and the exiting overlay's
 * snapshot), `geometry` (the swipe's commit test), `layout` (the lane's box and a row's width
 * rule), `model` (the visible slice, the lane width and the exiting overlay), `entry-model` (a
 * row's motion, colors, latch, effects and reporters), `entry-gesture` (the swipe) and one file
 * per rendered layer (`entry`, and this lane). This file composes those layers and preserves the
 * public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 *
 * NOTE: the host REPORTS, it never mutates `queue` — the parent removes the id
 * in `onDismiss` (androidx's SnackbarHostState owns that removal itself). An
 * action press calls `onAction(id)` then `onDismiss(id)`, the id captured first
 * so a synchronous queue change cannot retarget them. A departed row plays its
 * exit in an EXITING OVERLAY before unmounting; a swipe latches first so its
 * timer/press cannot double-report. No `role="alert"`: a labelled non-container
 * view is an iOS accessibility LEAF that would hide the controls.
 */

import type { SnackbarHostProps } from './types'

import { View } from 'nsh'
import { SnackbarHostEntry } from './entry'
import { snackbarHostLaneStyle } from './layout'
import { createSnackbarHostModel } from './model'

export type { SnackbarEntry, SnackbarHostProps } from './types'

export function SnackbarHost(props: SnackbarHostProps) {
  const model = createSnackbarHostModel(props)

  return (
    <If when={model.live().length > 0 || model.exitingRows().length > 0}>
      <View
        testID={props.testID}
        class={props.class}
        onLayout={({ bounds }) => model.setLaneWidth(bounds.size.width)}
        style={[
          snackbarHostLaneStyle(model.fill()),
          props.style,
        ]}
      >
        <Each of={model.live()} key={entry => entry.id}>
          {entry => (
            <SnackbarHostEntry
              entry={entry()}
              departing={false}
              fillLane={model.fill()}
              onDepart={model.depart}
              onDismiss={props.onDismiss}
              onAction={props.onAction}
              testID={props.testID
                ? `${props.testID}-item-${entry().id}`
                : undefined}
            />
          )}
        </Each>
        <Each of={model.exitingRows()} key={de => de.entry.id}>
          {de => (
            <SnackbarHostEntry
              entry={de().entry}
              swiped={de().swiped}
              departing={true}
              fillLane={model.fill()}
              onExited={model.dropExited}
              testID={props.testID
                ? `${props.testID}-item-${de().entry.id}`
                : undefined}
            />
          )}
        </Each>
      </View>
    </If>
  )
}
