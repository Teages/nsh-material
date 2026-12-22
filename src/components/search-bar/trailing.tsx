/**
 * The search bar's trailing group: the auto-clear affordance, the caller's `trailingIcon` and the
 * extra `trailingActions`, each a 48dp target with its own gap.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { JSX } from 'nsh'
import type { IconProps } from '../../foundation/icon-slot'
import type { SearchBarModel } from './model'
import type { SearchBarIcon } from './types'

import { View } from 'nsh'
import { isIconConstructor } from '../../foundation/icon-slot'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { SearchBarTrailingAction } from './trailing-action'

/** The auto-clear affordance: the house close glyph, as an icon constructor. */
function CLEAR_ICON(p: IconProps): JSX.Element {
  return <InternalGlyph name="close" size={p.size} color={p.color} />
}

export function SearchBarTrailing(props: { model: SearchBarModel }) {
  const m = props.model
  const p = m.props
  return (
    <>
      <If when={m.clearActive()}>
        <SearchBarTrailingAction
          icon={CLEAR_ICON}
          iconSize={m.iconSize()}
          target={m.actionTarget()}
          color={() => m.trailingIconColor()}
          hoverOpacity={m.hoverOpacity()}
          pressedOpacity={m.pressedOpacity()}
          accessibilityLabel="Clear search"
          disabled={p.disabled}
          onPress={() => {
            p.onChange?.({ value: '' })
            // NOTE: Clear returns focus to the input so typing can continue after the button press,
            // unless the caller keeps the keyboard down (`focusOnClear={false}`).
            if (p.focusOnClear !== false)
              m.focusInput()
          }}
          testID={p.testID != null
            ? `${p.testID}-clear`
            : undefined}
        />
      </If>
      <If when={p.trailingIcon != null && m.clearActive()}>
        <View style={{
          width: m.trailingActionsGap(),
        }}
        />
      </If>
      <If when={p.trailingIcon != null}>
        <SearchBarTrailingAction
          icon={p.trailingIcon as Exclude<SearchBarIcon, null>}
          iconSize={m.iconSize()}
          target={m.actionTarget()}
          color={() => m.trailingIconColor()}
          hoverOpacity={m.hoverOpacity()}
          pressedOpacity={m.pressedOpacity()}
          accessibilityLabel={p.trailingIconLabel ?? 'Search action'}
          disabled={p.disabled}
          // A constructor is the bar's own button content, so the bar reports its press; a
          // caller element keeps its own.
          onPress={isIconConstructor(p.trailingIcon)
            ? p.onTrailingIconPress
            : undefined}
          testID={p.testID != null
            ? `${p.testID}-action`
            : undefined}
        />
      </If>
      {(p.trailingActions ?? []).map((action, index) => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <If when={index > 0 || p.trailingIcon != null}>
            <View style={{
              width: m.trailingActionsGap(),
            }}
            />
          </If>
          <SearchBarTrailingAction
            icon={action.icon}
            iconSize={m.iconSize()}
            target={m.actionTarget()}
            color={() => m.trailingIconColor(action.disabled)}
            hoverOpacity={m.hoverOpacity()}
            pressedOpacity={m.pressedOpacity()}
            accessibilityLabel={action.accessibilityLabel}
            disabled={p.disabled || action.disabled}
            onPress={action.onPress}
            testID={action.testID
              ?? (p.testID != null
                ? `${p.testID}-action-${index}`
                : undefined)}
          />
        </View>
      ))}
    </>
  )
}
