/**
 * MD3 Expressive floating toolbar: a contextual action pill whose item labels
 * appear while the caller-controlled `expanded` is on.
 *
 * The family is split by layer: `types` (props + the colour-configuration union), `geometry`/`layout`
 * (pure value and placement math), `data` (the resolvers over the token tree), `model` (the signals
 * and the reads they combine with), `behaviour` (the morphs, the overflow report and the scroll state
 * machines) and one file per rendered layer (`item`, `run`, `segments`, `scroller`, `fab`,
 * `overflow`). This file binds the context, composes those layers and preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 *
 * NOTE: an action is named in both expansion states (`accessibilityLabel` >
 * label > humanized icon); the overflow trigger reports
 * `accessibilityState.expanded` because nsh has no hasPopup channel.
 */

import type { ToolbarTokenContract } from './tokens'
import type { FloatingToolbarProps } from './types'

import { View } from 'nsh'
import { rovingFocus } from '../../foundation/roving-focus'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bindFloatingToolbarBehaviour, EXIT_HIDE_DISTANCE } from './behaviour'
import { floatingToolbarMorphTransition } from './data'
import { FloatingToolbarFab } from './fab'
import { floatingToolbarGroupBox, floatingToolbarPillBox } from './layout'
import { createFloatingToolbarModel } from './model'
import { FloatingToolbarOverflowTrigger } from './overflow'
import { FloatingToolbarScroller } from './scroller'
import { FloatingToolbarSegments } from './segments'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS } from './tokens'

export type {
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
} from '../toolbar/action-model'
export { floatingToolbarColors } from './data'
export { floatingToolbarOverflowCapacity, floatingToolbarScrollEndInset } from './geometry'
export { floatingToolbarEffectiveExpanded } from './model'
export * from './tokens'
export { ToolbarFab } from './toolbar-fab'
export type { ToolbarFabProps } from './toolbar-fab'
export type { FloatingToolbarProps, FloatingToolbarVariant } from './types'

/** A contextual action pill that collapses and expands. */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it
  // rendering).
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const model = createFloatingToolbarModel(props, tokens, md)
  bindFloatingToolbarBehaviour(model, md)

  /**
   * Arrows move between the actions (accessibility.md "Tab or Arrows"), but every
   * enabled item stays its own Tab stop, so this is not the roving single-stop.
   */
  const roving = rovingFocus({
    count: () => model.shownItems().length + ((!model.collapseActive() && model.overflowing())
      ? 1
      : 0),
    orientation: model.horiz()
      ? 'horizontal'
      : 'vertical',
    wrap: false,
    disabled: (index) => {
      const item = model.shownItems()[index]
      if (item === undefined)
        return false
      return model.disabled(item.id)
    },
  })

  /**
   * The paired FAB, a sibling of the pill at `floating.fab.betweenSpace` in both
   * expansion states; the element sizes itself (androidx constrains the slot).
   */
  const fabSegment = () =>
    props.fab === undefined
      ? null
      : (
          <FloatingToolbarFab
            testID={props.testID
              ? `${props.testID}-fab`
              : undefined}
            horizontal={model.horiz}
            betweenSpace={() => tokens.floating.fab.betweenSpace()}
            onMeasure={main => model.fabMain.set(main)}
          >
            {props.fab}
          </FloatingToolbarFab>
        )

  return (
    // The FAB is a SIBLING of the `role="toolbar"` element (a separate
    // high-priority action, not a toolbar item); the hide travels the whole group.
    <View
      testID={props.testID
        ? `${props.testID}-group`
        : undefined}
      style={floatingToolbarGroupBox({
        horizontal: model.horiz(),
        fabGap: props.fab === undefined
          ? 0
          : tokens.floating.fab.betweenSpace(),
        hidden: model.hidden(),
        hideDistance: EXIT_HIDE_DISTANCE,
      })}
    >
      {props.fab !== undefined && props.fabPosition !== 'end'
        ? fabSegment()
        : null}
      <View
        role="toolbar"
        accessibilityLabel="Toolbar"
        testID={props.testID}
        class={props.class}
        onLayout={({ bounds }) => {
          model.measureMain(model.horiz()
            ? bounds.size.width
            : bounds.size.height)
          props.onLayout?.({ bounds })
        }}
        style={[
          floatingToolbarPillBox({
            horizontal: model.horiz(),
            capped: model.mode() !== 'none',
            scroll: model.mode() === 'scroll' && !model.collapseActive(),
            maxSize: props.maxSize,
            cross: model.crossSize(),
            radius: model.containerRadius(),
            leadingSpace: tokens.floating.container.leadingSpace(),
            trailingSpace: tokens.floating.container.trailingSpace(),
            betweenSpace: model.betweenSpace(),
          }),
          {
            backgroundColor: tokens[model.variant()].container.color(),
            // floating.container.elevation through nsh's boxShadow channel (the hub's level3).
            boxShadow: tokens.floating.container.elevation().boxShadow ?? undefined,
            // Read HERE, in the JSX expression: a body-level const would freeze the
            // mount theme's spring for the whole instance.
            ...floatingToolbarMorphTransition(md),
            transform: [
              {
                translateX: model.hidden() && !model.horiz()
                  ? EXIT_HIDE_DISTANCE
                  : 0,
                translateY: model.hidden() && model.horiz()
                  ? EXIT_HIDE_DISTANCE
                  : 0,
              },
            ],
            transitionProperty: 'transform',
          },
          props.style,
        ]}
      >
        {model.mode() === 'scroll' && !model.collapseActive()
          ? (
              <FloatingToolbarScroller
                model={model}
                roving={roving}
                items={() => props.items}
              />
            )
          : <FloatingToolbarSegments model={model} roving={roving} items={model.shownItems} />}
        {!model.collapseActive() && model.overflowing()
          ? (
              <FloatingToolbarOverflowTrigger
                variant={model.variant}
                hiddenItems={model.hiddenItems}
                selected={id => props.value === id}
                disabled={model.disabled}
                onPress={model.press}
                testID={`${props.testID ?? 'toolbar'}-overflow`}
                triggerRef={roving.itemProps(model.shownItems().length).ref}
                triggerOnFocus={roving.itemProps(model.shownItems().length).onFocus}
                triggerOnBlur={roving.itemProps(model.shownItems().length).onBlur}
              />
            )
          : null}
      </View>
      {props.fab !== undefined && props.fabPosition !== 'end'
        ? null
        : fabSegment()}
    </View>
  )
}
