/**
 * MD3 docked toolbar: a bottom bar of icon actions with an optional attached
 * FAB, a MoreVert overflow and a scroll exit behavior.
 *
 * The family is split by layer: `types` (the props and unions), `geometry`/`layout` (pure value and
 * placement math), `data` (the resolver over the token tree), `model`/`scroll` (the signals, their
 * reads and the scroll-exit behaviour), `item`/`overflow`/`run`/`fab` (one file per rendered layer)
 * and the `tokens-*` groups behind `./tokens`. This file binds the context, composes those layers and
 * preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 *
 * NOTE: the run also takes custom SLOTS and decorative DIVIDERS (./item-model.ts);
 * only ACTIONS overflow, so a slot is never silently dropped. Compact spreads
 * the run evenly (guidelines.md:269) instead of using the `max-spacing` gap,
 * and the actions share ONE Tab stop while a slot's own control keeps its own
 * (the page names Tab/Arrows and says nothing about wrapping).
 */

import type { ToolbarTokenContract } from './tokens'
import type { DockedToolbarProps } from './types'

import { View } from 'nsh'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { DockedToolbarFab } from './fab'
import { dockedToolbarContainerBox, ITEM_CELL } from './layout'
import { createDockedToolbarModel } from './model'
import { DockedToolbarOverflow } from './overflow'
import { DockedToolbarRun } from './run'
import { bindDockedToolbarScrollExit, EXIT_HIDE_DISTANCE } from './scroll'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS } from './tokens'

export type {
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
} from '../toolbar/action-model'
export { dockedToolbarColors } from './data'
export {
  DOCKED_TOOLBAR_COMPACT_MAX_WIDTH,
  dockedToolbarBetweenSpace,
  dockedToolbarOverflowCapacity,
  dockedToolbarResolvedDensity,
} from './geometry'
export {
  isDockedToolbarActionItem,
  isDockedToolbarDividerItem,
  isDockedToolbarSlotItem,
} from './item-model'
export type {
  DockedToolbarActionItem,
  DockedToolbarDividerItem,
  DockedToolbarItem,
  DockedToolbarSlotItem,
  ToolbarActionEmphasis,
  ToolbarActionWidth,
} from './item-model'
export { dockedToolbarJustifyContent } from './layout'
export * from './tokens'
export type {
  DockedToolbarArrangement,
  DockedToolbarDensity,
  DockedToolbarProps,
  DockedToolbarScrollBehavior,
  DockedToolbarVariant,
} from './types'

/** The docked toolbar: a full-width 64dp bar for global page actions. */
export function DockedToolbar(props: DockedToolbarProps) {
  // nsh looks a context up once: bind the tokens in the body (the defaults keep it rendering).
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const model = createDockedToolbarModel(props, tokens)
  /**
   * The ACTIONS are ONE Tab stop (foundation/roving-focus): horizontal arrows, no
   * wrap, disabled actions skipped, the overflow trigger last.
   */
  const roving = rovingFocus({
    count: () => model.rows().rovingCount + (model.overflowing()
      ? 1
      : 0),
    orientation: 'horizontal',
    wrap: false,
    disabled: (index) => {
      const member = model.rows().rows.find(row => row.kind === 'action' && row.rovingIndex === index)
      if (member === undefined || member.kind !== 'action')
        return false
      return props.disabledIds?.includes(member.item.id) ?? false
    },
  })
  const handoff = rovingWebHandoff(roving)

  bindDockedToolbarScrollExit(model)

  return (
    <View
      role="toolbar"
      accessibilityLabel="Docked toolbar"
      testID={props.testID}
      class={props.class}
      onLayout={({ bounds }) => {
        model.measuredWidth.set(bounds.size.width)
        props.onLayout?.({ bounds })
      }}
      style={[
        {
          width: '100%',
          height: tokens.docked.container.height(),
          ...dockedToolbarContainerBox({
            height: tokens.docked.container.height(),
            itemCell: ITEM_CELL,
            leadingSpace: tokens.docked.container.leadingSpace(),
            trailingSpace: tokens.docked.container.trailingSpace(),
          }),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: model.justify(),
          // Spacing is a trailing margin on each cell (0 after the last), so the
          // FAB's gap is exact and each onLayout origin stays bar-relative.
          backgroundColor: tokens[model.variant()].container.color(),
          borderRadius: cornerRadiusFrom(
            md,
            tokens.docked.container.shape(),
            tokens.docked.container.height(),
          ),
          transform: [
            {
              translateY: model.hidden()
                ? EXIT_HIDE_DISTANCE
                : 0,
            },
          ],
          transitionProperty: 'transform',
          ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
          ...noTransitionWhenReduced(),
        },
        props.style,
      ]}
    >
      <If when={props.fabPosition === 'start' && props.fab != null}>
        <DockedToolbarFab
          side="start"
          betweenSpace={() => tokens.floating.fab.betweenSpace()}
          onLayout={model.handleFabLayout}
        >
          {props.fab}
        </DockedToolbarFab>
      </If>
      <DockedToolbarRun
        model={model}
        roving={roving}
        itemProps={handoff.itemProps}
      />
      {model.overflowing()
        ? (
            <DockedToolbarOverflow
              hiddenItems={model.hiddenActions}
              variant={model.variant}
              selected={id => model.selectable()
                ? props.value === id
                : undefined}
              disabled={id => props.disabledIds?.includes(id) ?? false}
              onPress={model.press}
              testID={`${props.testID ?? 'docked-toolbar'}-overflow`}
              tabStop={() => roving.isStop(model.rows().rovingCount)}
              triggerRef={handoff.itemProps(model.rows().rovingCount).ref}
              triggerOnFocus={handoff.itemProps(model.rows().rovingCount).onFocus}
              triggerOnBlur={handoff.itemProps(model.rows().rovingCount).onBlur}
            />
          )
        : null}
      <If when={props.fabPosition !== 'start' && props.fab != null}>
        <DockedToolbarFab
          side="end"
          betweenSpace={() => tokens.floating.fab.betweenSpace()}
          onLayout={model.handleFabLayout}
        >
          {props.fab}
        </DockedToolbarFab>
      </If>
    </View>
  )
}
