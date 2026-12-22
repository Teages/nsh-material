/**
 * The secure text field: a masked TextField whose trailing slot is a visibility toggle.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SecureTextField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/TextFieldImpl.kt
 */

import type { SecureTextFieldProps, TextFieldVariant } from './types'

import { signal, View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { textFieldColorsFor } from './colors'
import { useTextFieldTokens } from './data'
import { EyeIcon } from './eye-icon'
import { textFieldFocusRing } from './layout'
import { TextField } from './text-field'

/**
 * Password visibility press box: the glyph stays the trailing-icon 24dp, guidelines Density keeps
 * an operable icon at least 48×48.
 */
const VISIBILITY_TARGET = 48

/**
 * The MD3 password field: a single-line TextField on the `masked` channel whose trailing slot is a
 * visibility toggle named by function ("Show password" / "Hide password").
 * TODO(nsh): no password keyboard type and no context-menu gating — androidx also disables
 * cut/copy/drag and asks for KeyboardType.Password; remove when the engine exposes both.
 */
export function SecureTextField(props: SecureTextFieldProps) {
  const tokens = useTextFieldTokens()
  const md = useMaterialTheme()
  const internalVisible = signal(false)
  const visible = () => props.visible ?? internalVisible()
  const toggle = () => {
    const next = !visible()
    internalVisible.set(next)
    props.onVisibleChange?.(next)
  }
  // Focus/hover tracking so the toggle rides the trailing-icon rows instead of a fixed colour.
  const focused = signal(false)
  const hovered = signal(false)
  const variant = () => (props.variant ?? 'outlined') as TextFieldVariant
  const iconColor = () =>
    textFieldColorsFor(
      props.appearance ?? 'expressive',
      variant(),
      {
        focused: focused(),
        hovered: hovered(),
        error: props.error,
        disabled: props.disabled,
      },
      tokens,
    ).trailingIcon
  const iconSize = () =>
    variant() === 'outlined'
      ? tokens.outlined.trailingIcon.size()
      : tokens.filled.trailingIcon.size()

  return (
    <TextField
      {...props}
      // The toggle owns masking: hidden text rides the Input `masked` channel.
      masked={!visible()}
      trailingIcon={(
        <View
          role="button"
          disabled={props.disabled}
          onPress={props.disabled ? undefined : toggle}
          accessibilityLabel={
            visible()
              ? (props.hideLabel ?? 'Hide password')
              : (props.showLabel ?? 'Show password')
          }
          testID={props.testID != null
            ? `${props.testID}-visibility`
            : undefined}
          onMouseEnter={() => {
            if (!props.disabled)
              hovered.set(true)
          }}
          onMouseLeave={() => hovered.set(false)}
          // The keyboard ring follows `focus-visible:` (the toggle is a role=button stop); its
          // pointer focus leaves no ring, matching the rest of the library.
          focusVisibleStyle={textFieldFocusRing(md)}
          style={{
            // The 48dp target is the border box; the negative margin keeps the 24dp slot so the
            // field's 56dp row does not grow.
            width: VISIBILITY_TARGET,
            height: VISIBILITY_TARGET,
            margin: (iconSize() - VISIBILITY_TARGET) / 2,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: VISIBILITY_TARGET / 2,
          }}
        >
          <EyeIcon off={visible()} size={iconSize()} color={iconColor()} />
        </View>
      )}
      multiline={undefined}
      onFocusChange={(next) => {
        focused.set(next)
        props.onFocusChange?.(next)
      }}
    />
  )
}
