/**
 * The search bar's trailing group: the auto-clear affordance, the caller's `trailingIcon` and the
 * extra `trailingActions`, each a 48dp target with its own gap.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchBarModel } from './model'
import type { SearchBarIcon } from './types'

import { View } from 'nsh'
import { isIconSource } from '../../foundation/icon'
import { SearchBarTrailingAction } from './trailing-action'

export function SearchBarTrailing(props: { model: SearchBarModel }) {
  const m = props.model
  const p = m.props
  return (
    <>
      <If when={m.clearActive()}>
        <SearchBarTrailingAction
          icon="close"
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
          onPress={isIconSource(p.trailingIcon)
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
