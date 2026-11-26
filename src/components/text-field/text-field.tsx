/**
 * The MD3 text field: a labeled text input in the outlined and filled variants. This file binds the
 * context hooks, drives the label's spring and the error announcement, and composes the layers —
 * `./outline`, `./indicator`, `./label`, `./row` and `./supporting`.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField,SecureTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
 */

import type { TextFieldProps } from './types'

import { announce, effect, View } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { stateLayerBackground } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { useTextFieldTokens } from './data'
import { TextFieldIndicator } from './indicator'
import { TextFieldLabel } from './label'
import { createTextFieldModel } from './model'
import { TextFieldOutline } from './outline'
import { TextFieldRow } from './row'
import { TextFieldSupporting } from './supporting'

/** The MD3 text field: a labeled text input in the outlined and filled variants. */
export function TextField(props: TextFieldProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body, so the defaults keep it
  // rendering and the model reads them through closures.
  const tokens = useTextFieldTokens()
  // The reading scope for the label's spring (sys.motion.spring overrides).
  const md = useMaterialTheme()
  const model = createTextFieldModel(props, tokens, md)

  // TODO(nsh): AccessibilityState has no `invalid` member, so the error cannot be a state —
  // accessibility.md's alert rule is carried by the message's `alert` role plus an announce on a NEW
  // message (the channel a screen reader hears while the field is not focused). The first pass only
  // records the mount state: a field mounted in error already has its message in the reading order.
  let lastErrorText: string | undefined
  effect(() => {
    const text = props.error === true
      ? (props.supportingText ?? '')
      : ''
    const previous = lastErrorText
    lastErrorText = text
    if (previous === undefined || text === '' || text === previous)
      return
    announce(text)
  })

  // The label's float progress: 0 idle, 1 floating. A spring, not a fixed-duration timing, so rapid
  // focus/blur taps reverse mid-flight. Skipped without a label: t stays 0 and every binding rests.
  effect(() => {
    if (props.label == null)
      return
    void springTo(
      model.t,
      model.floating()
        ? 1
        : 0,
      springPresetFrom(md, 'fastEffects'),
    )
  })

  return (
    <View testID={props.testID} class={`self-stretch ${props.class ?? ''}`} style={props.style}>
      <View
        disabled={props.disabled}
        testID={props.testID != null
          ? `${props.testID}-field`
          : undefined}
        onMouseEnter={() => {
          if (!props.disabled)
            model.hovered.set(true)
        }}
        onMouseLeave={() => model.hovered.set(false)}
        style={[
          {
            position: 'relative',
            minHeight: model.containerHeight(),
            paddingLeft: model.hPadding(),
            paddingRight: model.hPadding(),
            paddingTop: model.verticalPadding(),
            paddingBottom: model.verticalPadding(),
            justifyContent: 'center',
            ...model.corners(),
            backgroundColor: model.colors().container ?? undefined,
            transitionProperty: 'backgroundColor',
            ...model.transition(),
          },
        ]}
        hoverStyle={
          // The filled hover layer is a flat pre-blend on the container; outlined has no such rows.
          !model.outlined() && model.colors().container != null && model.colors().stateLayer != null
            ? {
                backgroundColor: stateLayerBackground(
                  model.colors().container!,
                  model.colors().stateLayer!,
                  model.colors().stateLayerOpacity,
                ),
              }
            : undefined
        }
      >
        {model.outlined()
          ? <TextFieldOutline model={model} />
          : <TextFieldIndicator model={model} />}
        {props.label != null
          ? <TextFieldLabel model={model} />
          : null}
        <TextFieldRow model={model} />
      </View>
      {model.hasSupportingRow()
        ? <TextFieldSupporting model={model} />
        : null}
    </View>
  )
}
