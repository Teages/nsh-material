/**
 * Pull-to-refresh's scroll host: the native `<Scroll>` carrying the caller's surface props, the
 * refresh wiring and the accessibility path (the "refresh" action, its hint and the busy state).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/pulltorefresh/PullToRefresh.kt
 */

import type { ScrollEvent } from 'nsh'
import type { PullToRefreshModel } from './model'

import { cleanup, effect, keymap, Scroll, signal, View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { pullToRefreshFocusRing } from './layout'

export function PullToRefreshScroll(props: { model: PullToRefreshModel }) {
  const m = props.model
  const md = useMaterialTheme()
  const focused = signal(false)
  const keyboardRefresh = () => m.props.focusable !== false && m.canRefresh()
  effect(() => {
    if (focused() && keyboardRefresh())
      cleanup(keymap.bind('enter', m.handleRefresh))
  })
  return (
    <Scroll
      testID={m.props.testID !== undefined
        ? `${m.props.testID}-scroll`
        : undefined}
      horizontal={m.props.horizontal}
      focusable={m.props.focusable ?? (m.props.onRefresh !== undefined && !m.props.disabled)}
      role={m.props.role ?? 'group'}
      accessibilityLabel={m.props.accessibilityLabel ?? 'Scrollable content'}
      focusVisibleStyle={pullToRefreshFocusRing(md)}
      onFocus={() => {
        focused.set(true)
        m.props.onFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        m.props.onBlur?.()
      }}
      scrollable={m.props.disabled === true
        ? false
        : m.props.scrollable}
      bounces={m.props.bounces}
      scrollbar={m.props.scrollbar}
      contentInset={m.props.contentInset}
      contentOffset={m.props.contentOffset}
      decelerationRate={m.props.decelerationRate}
      pagingEnabled={m.props.pagingEnabled}
      snapToInterval={m.props.snapToInterval}
      snapToOffsets={m.props.snapToOffsets}
      snapToAlignment={m.props.snapToAlignment}
      disableIntervalMomentum={m.props.disableIntervalMomentum}
      keyboardShouldPersistTaps={m.props.keyboardShouldPersistTaps}
      keyboardDismissMode={m.props.keyboardDismissMode}
      scrollEventThrottle={m.props.scrollEventThrottle}
      refreshing={m.props.refreshing}
      onRefresh={m.handleRefresh}
      refreshIndicator={{
        height: m.threshold(),
      }}
      pullValue={m.pull}
      scrollValue={m.props.scrollValue}
      // The gesture is the primary path; AT users get the same trigger through the actions rotor.
      accessibilityHint={m.canRefresh()
        ? (keyboardRefresh()
            ? 'Pull down or press Enter to refresh'
            : 'Pull down to refresh')
        : undefined}
      accessibilityState={m.props.refreshing
        ? { busy: true }
        : undefined}
      accessibilityActions={m.canRefresh()
        ? [
            {
              name: 'refresh',
              label: m.refreshActionLabel(),
            },
          ]
        : undefined}
      onAccessibilityAction={(e) => {
        if (e.actionName === 'refresh')
          m.handleRefresh()
      }}
      onScroll={(e: ScrollEvent) => m.props.onScroll?.(e)}
      onScrollEnd={m.props.onScrollEnd}
      onScrollDragStart={m.props.onScrollDragStart}
      onScrollDragEnd={m.props.onScrollDragEnd}
      onMomentumStart={m.props.onMomentumStart}
      onMomentumEnd={m.props.onMomentumEnd}
      style={{ flex: 1 }}
    >
      <View style={m.props.contentStyle} class={m.props.contentClass}>
        {m.props.children}
      </View>
    </Scroll>
  )
}
