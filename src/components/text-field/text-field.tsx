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
 * - .agents/skills/material-design/tokens/data/text-fields.json (the Expressive set, the default)
 */

import type { TextFieldProps } from './types'

import { announce, effect, View } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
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
            // The baseline hub table applies per side: 12dp beside an icon, else 16dp; the
            // Expressive set pads 16dp throughout (`padding.horizontal`).
            paddingLeft: model.hPaddingLeading(),
            paddingRight: model.hPaddingTrailing(),
            paddingTop: model.verticalPadding(),
            paddingBottom: model.verticalPadding(),
            // android aligns a single-line field's text components centred and a multi-line
            // field's at its top padding (TextFieldImpl.kt `calculateVerticalPosition`); with a
            // label the slot flows at the top padding and the row under it, and `./layout` moves
            // the parts from there, so the stack starts at the top.
            justifyContent: props.label != null || props.multiline === true
              ? 'flex-start'
              : 'center',
            // KNOWN_ISSUES: androidx `defaultMinSize(minWidth = 280dp)` clamps to the parent's
            // constraints; a CSS `minWidth` does not (it overflows a narrower parent — the kit's
            // 256pt text knob, a 320pt stage), so the field takes its parent's width instead.
            ...model.corners(),
            // The fill with the active state layer (hover or focus) pre-blended: the resolver
            // tracks `hovered`/`focused`, so the resting style follows the interaction and
            // `transitionProperty` animates it.
            backgroundColor: model.containerBackground(),
            transitionProperty: 'backgroundColor',
            ...model.transition(),
            // The field box is no focus stop (the <Input> inside is), so the Expressive focus
            // indicator follows the `focused` signal here rather than `focusVisibleStyle`.
            ...model.focusIndicatorStyle(),
          },
        ]}
      >
        {model.outlined()
          ? <TextFieldOutline model={model} />
          : model.expressive()
            // overview.md §M3 Expressive update: "Removed active indicator".
            ? null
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
