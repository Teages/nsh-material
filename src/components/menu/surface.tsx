/**
 * Menu's surface layer: the outside-press catcher plus the panel, mounted fresh per open,
 * in the anchored (native Overlay) or the in-place (absolute, against the caller's
 * `relative` parent) mode.
 *
 * References:
 * - .agents/skills/material-design/references/components/menus/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Menu.kt
 * - .agents/skills/material-implementation/source/androidx-material3/MenuDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/MenuTokens.kt
 */

import type { MenuSurfaceProps } from './model'
import type { MenusTokenContract, MenuTokenContract } from './tokens'

import { Overlay, platform, View } from 'nsh'
import { OutsideCatcher } from '../../foundation/outside-catcher'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { menuAnchorGap } from './geometry'
import { bindMenuKeys } from './keys'
import { menuOutsideCatcherBox } from './layout'
import { createMenuModel } from './model'
import { bindMenuPanelExit, createMenuPanelMotion } from './motion'
import { MenuPanel } from './panel'
import { MENU_TOKEN_NAME, MENU_TOKENS, MENUS_TOKEN_NAME, MENUS_TOKENS } from './tokens'

/** The menu surface: the outside-press catcher plus the panel, mounted fresh per open. */
export function MenuSurface(props: MenuSurfaceProps) {
  const tokens = useCompTokens<MenuTokenContract>(MENU_TOKEN_NAME, MENU_TOKENS)
  const menus = useCompTokens<MenusTokenContract>(MENUS_TOKEN_NAME, MENUS_TOKENS)
  const md = useMaterialTheme()
  const panel = createMenuPanelMotion(md)
  const model = createMenuModel(props, { md, tokens, menus, panel })

  bindMenuKeys(model)
  bindMenuPanelExit(model)

  const { cancel, dismiss, placed } = model

  // The anchored mode: the panel joins the root view above every sibling subtree,
  // flipped to the side with room. Touch screens get the anchor-exempting outside
  // catcher; desktops use `onPressOutside`. Gated on `open`, not the mount window: a
  // catcher riding the exit would swallow the trigger's next press.
  //
  // Reactive `<If when={props.anchor}>` (not a body `if`) ensures an anchor ref
  // populated after mount (e.g. from a sibling `<View ref={anchor} />`) still enters
  // the native Overlay path instead of freezing in-place.
  return (
    <If
      when={props.anchor}
      else={(
        <>
          {/* The in-place mode: the outside-press catcher is an invisible press host 64pt beyond
              the anchor. nsh orders `zIndex` among SIBLINGS only, so the caller's `relative`
              parent needs a zIndex when the panel must float above later content. */}
          {props.open && (
            <View
              testID={props.testID
                ? `${props.testID}-catch`
                : undefined}
              focusable={false}
              onPress={dismiss}
              style={menuOutsideCatcherBox()}
            />
          )}
          <MenuPanel model={model} />
        </>
      )}
    >
      {anchor => (
        <>
          {!platform.desktop && props.open && (
            <OutsideCatcher
              anchor={anchor()}
              placed={() => placed()}
              onDismiss={dismiss}
              testID={props.testID}
            />
          )}
          <Overlay
            anchor={anchor()}
            placement={props.align === 'top'
              ? 'top'
              : 'bottom'}
            align="start"
            offset={menuAnchorGap(props.gap)}
            onPosition={(e) => {
              placed.set(e.placement)
              model.availableHeight.set(e.available.height)
            }}
            // A menu whose entries overflow is held to the room on its side: the core still
            // picks the side at the panel's uncapped height, and tells the new room through
            // `onPosition`. One that fits takes no cap, and nothing of the overlay's clips it.
            style={model.scrolling()
              ? {
                  maxHeight: model.capHeight(),
                }
              : undefined}
            onPressOutside={() => {
              if (props.open)
                dismiss()
            }}
            // Escape and the Android back button, topmost overlay first.
            onCancel={() => {
              if (props.open)
                cancel()
            }}
          >
            <MenuPanel model={model} />
          </Overlay>
        </>
      )}
    </If>
  )
}
