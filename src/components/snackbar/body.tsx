/**
 * Snackbar's content layer: the message, then the optional action and close affordance in
 * androidx's order, stacked onto a trailing row under `actionOnNewLine`.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SnackbarColors } from './data'
import type { SnackbarTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { SnackbarAction } from './action'
import { SnackbarDismissAction } from './dismiss-action'
import { CONTENT_GAP, snackbarMessageStyle } from './layout'

/** The pill content: message, then optional action and dismiss (androidx order). */
export function SnackbarPillBody(props: {
  message: string
  actionLabel?: string
  onActionPress?: () => void
  withDismissAction?: boolean
  onDismissPress?: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  /** Put the action (and dismiss) on a trailing third line. */
  actionOnNewLine?: boolean
  actionRef?: (node: ViewRef) => void
  /** The laid-out line count, so the pill can swap to the two-line height row. */
  onLines?: (lines: number) => void
  /** Compact lane: the message grows to a full-width bar; wider lanes hug the text. */
  fillWidth?: boolean
  /**
   * A departing row's pill: the action and close keep drawing, out of the Tab order — the exit
   * plays under the live pill, which owns the keyboard (their handlers no-op anyway).
   */
  departing?: boolean
  testID?: string
}) {
  const newLine = props.actionOnNewLine === true && props.actionLabel != null
  const fill = props.fillWidth !== false
  const message = (
    <Text
      onTextLayout={e => props.onLines?.(e.lines.length)}
      style={[
        props.tokens.supportingText.type(),
        snackbarMessageStyle({
          color: props.colors().message,
          stacked: newLine,
          fill,
        }),
      ]}
    >
      {props.message}
    </Text>
  )
  const action = props.actionLabel != null
    ? (
        <SnackbarAction
          label={props.actionLabel}
          onPress={() => props.onActionPress?.()}
          colors={props.colors}
          tokens={props.tokens}
          nodeRef={props.actionRef}
          focusable={props.departing === true
            ? false
            : undefined}
          testID={props.testID
            ? `${props.testID}-action`
            : undefined}
        />
      )
    : null
  const dismiss = props.withDismissAction
    ? (
        <SnackbarDismissAction
          onPress={() => props.onDismissPress?.()}
          colors={props.colors}
          tokens={props.tokens}
          focusable={props.departing === true
            ? false
            : undefined}
          testID={props.testID
            ? `${props.testID}-dismiss`
            : undefined}
        />
      )
    : null
  // androidx Snackbar.kt:124/286-333: with an action the new-line branch becomes
  // a full-width Column — message, then an end-aligned action/dismiss row.
  if (newLine) {
    return (
      <View
        testID={props.testID
          ? `${props.testID}-action-row`
          : undefined}
        style={{
          flexDirection: 'column',
          flexGrow: 1,
          flexBasis: 0,
          alignSelf: 'stretch',
          rowGap: CONTENT_GAP,
        }}
      >
        {message}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            columnGap: CONTENT_GAP,
          }}
        >
          {action}
          {dismiss}
        </View>
      </View>
    )
  }
  return (
    <>
      {message}
      {action}
      {dismiss}
    </>
  )
}
