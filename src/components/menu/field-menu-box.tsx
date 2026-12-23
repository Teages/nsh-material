/**
 * Low-level composable anchor/scope container for field-anchored menus.
 *
 * Owns host layout width measurement (`fieldMenuWidth`), controlled/uncontrolled
 * open state, optional MD3 select/autocomplete token projection and the anchored
 * `<Menu>`, while letting callers compose any trigger and menu content.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/ExposedDropdownMenu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 */

import type { JSX, ViewRef } from 'nsh'
import type { TextFieldAppearance, TextFieldVariant } from '../text-field'
import type {
  FilledAutocompleteTokenContract,
  FilledSelectTokenContract,
  OutlinedAutocompleteTokenContract,
  OutlinedSelectTokenContract,
} from './tokens-autocomplete'
import type {
  FieldMenuBoxProps,
  FieldMenuBoxScope,
  FieldMenuContent,
} from './types'

import { signal, View } from 'nsh'
import { extendComponents } from '../../foundation/theme/extend'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MaterialThemeProvider, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { fieldMenuWidth } from './geometry'
import { Menu } from './menu'
import {
  autocompleteFieldOverrides,
  autocompleteMenuOverrides,
  FILLED_AUTOCOMPLETE_TOKEN_NAME,
  FILLED_AUTOCOMPLETE_TOKENS,
  FILLED_SELECT_TOKEN_NAME,
  FILLED_SELECT_TOKENS,
  OUTLINED_AUTOCOMPLETE_TOKEN_NAME,
  OUTLINED_AUTOCOMPLETE_TOKENS,
  OUTLINED_SELECT_TOKEN_NAME,
  OUTLINED_SELECT_TOKENS,
} from './tokens-autocomplete'

/**
 * Resolves a dual-mode JSX / render-callback slot from a SINGLE read of `content`.
 *
 * NSH compiles dynamic JSX children (`<If>`, `<Each>`, ternary expressions) as
 * 0-arg reactive functions, whereas a render callback `(scope) => JSX.Element`
 * declares a parameter (`length > 0`). Only invoking functions with `length > 0`
 * keeps 0-arg reactive thunks reactive while invoking scoped callbacks once.
 */
export function renderFieldSlot<Scope>(
  content: FieldMenuContent<Scope> | undefined,
  scope: Scope,
): JSX.Element {
  if (typeof content === 'function' && content.length > 0)
    return (content as (s: Scope) => JSX.Element)(scope)
  return content as JSX.Element
}

function FieldMenuTokenProvider(props: {
  scope: 'select' | 'autocomplete'
  variant: TextFieldVariant
  appearance: TextFieldAppearance
  children?: JSX.Element
}) {
  // All four option-field sets are bound unconditionally; variant/scope pick in expressions.
  const filledSelect = useCompTokens<FilledSelectTokenContract>(
    FILLED_SELECT_TOKEN_NAME,
    FILLED_SELECT_TOKENS,
  )
  const outlinedSelect = useCompTokens<OutlinedSelectTokenContract>(
    OUTLINED_SELECT_TOKEN_NAME,
    OUTLINED_SELECT_TOKENS,
  )
  const filledAutocomplete = useCompTokens<FilledAutocompleteTokenContract>(
    FILLED_AUTOCOMPLETE_TOKEN_NAME,
    FILLED_AUTOCOMPLETE_TOKENS,
  )
  const outlinedAutocomplete = useCompTokens<OutlinedAutocompleteTokenContract>(
    OUTLINED_AUTOCOMPLETE_TOKEN_NAME,
    OUTLINED_AUTOCOMPLETE_TOKENS,
  )
  const source = useMaterialThemeSource()
  const tokens = () => {
    if (props.scope === 'select') {
      return props.variant === 'filled'
        ? filledSelect
        : outlinedSelect
    }
    return props.variant === 'filled'
      ? filledAutocomplete
      : outlinedAutocomplete
  }
  const overrides = () => ({
    ...autocompleteMenuOverrides(tokens()),
    ...(props.appearance === 'baseline'
      ? autocompleteFieldOverrides(tokens(), props.variant)
      : {}),
  })
  return (
    <MaterialThemeProvider
      reference={source.reference()}
      system={source.system()}
      components={extendComponents(source.components(), overrides())}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}

/** Composable anchor/scope primitive for field-anchored menus. */
export function FieldMenuBox(props: FieldMenuBoxProps) {
  const internalOpen = signal(Boolean(props.defaultOpen))
  const anchorWidth = signal(0)
  /** The wrapper view: the anchored menu's overlay host. */
  let host: ViewRef | undefined

  const isOpen = () => (props.open !== undefined
    ? props.open
    : internalOpen())
  const expanded = () => !props.disabled && isOpen() && (props.panelOpen ?? true)
  const setOpen = (next: boolean) => {
    if (next && props.disabled)
      return
    const prev = isOpen()
    if (props.open === undefined)
      internalOpen.set(next)
    if (next !== prev)
      props.onOpenChange?.(next)
  }

  const scope: FieldMenuBoxScope = {
    open: isOpen,
    expanded,
    setOpen,
    openMenu: () => setOpen(true),
    close: () => setOpen(false),
    anchorWidth: () => anchorWidth(),
  }

  const matchAnchorWidth = () => props.matchAnchorWidth ?? true
  const menuStyle = () => {
    const width = matchAnchorWidth()
      ? fieldMenuWidth(anchorWidth())
      : undefined
    const extra = props.menu?.style
    if (width == null)
      return extra
    if (extra == null)
      return { width }
    return Array.isArray(extra)
      ? [
          { width },
          ...extra,
        ]
      : [
          { width },
          extra,
        ]
  }

  const renderHost = () => (
    <View
      ref={node => (host = node)}
      onLayout={({ bounds }) => anchorWidth.set(bounds.size.width)}
      class={`relative self-stretch ${props.class ?? ''}`}
      style={props.style}
    >
      {renderFieldSlot(props.trigger, scope)}
      <Menu
        anchor={host}
        open={expanded()}
        onDismiss={() => setOpen(false)}
        variant={props.menu?.variant}
        color={props.menu?.color}
        align={props.menu?.align}
        gap={props.menu?.gap}
        scrollable={props.menu?.scrollable ?? true}
        maxHeight={props.menu?.maxHeight}
        panelRole={props.menu?.panelRole}
        panelLabel={props.menu?.panelLabel}
        dismissOnTab={props.menu?.dismissOnTab}
        returnFocus={props.menu?.returnFocus}
        focusOnOpen={props.menu?.focusOnOpen ?? props.focusOnOpen}
        onLayout={props.menu?.onLayout}
        class={props.menu?.class}
        style={menuStyle()}
        testID={props.menuTestID}
      >
        {renderFieldSlot(props.children, scope)}
      </Menu>
    </View>
  )

  if (props.tokenScope === 'select' || props.tokenScope === 'autocomplete') {
    return (
      <FieldMenuTokenProvider
        scope={props.tokenScope}
        variant={props.fieldVariant ?? 'outlined'}
        appearance={props.fieldAppearance ?? 'expressive'}
      >
        {renderHost()}
      </FieldMenuTokenProvider>
    )
  }

  return renderHost()
}
