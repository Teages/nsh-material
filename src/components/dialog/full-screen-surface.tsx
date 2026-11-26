/**
 * The full-screen dialog's mounted surface: the full-bleed (or capped, centered) container, its
 * header, the optional divider and the caller's content, with a focus-trap sentinel at each end.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { FullScreenDialogTokenContract } from './tokens'
import type { FullScreenSurfaceProps } from './types'

import { View, windowSize } from 'nsh'
import { FocusTrapSentinel } from '../../foundation/focus-sentinel'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Divider } from '../divider'
import { bindFullScreenOpenFocus, fullScreenFocusFirst, fullScreenFocusLast } from './focus'
import { FullScreenHeader } from './full-screen-header'
import { createFullScreenDialogModel } from './model'
import { bindFullScreenExit, createFullScreenSurfaceMotion } from './motion'
import { FULL_SCREEN_DIALOG_TOKEN_NAME, FULL_SCREEN_DIALOG_TOKENS } from './tokens'

const CONTENT_PADDING = 24
// Full-screen dialogs are compact-only; wider windows cap and center the surface.
const COMPACT_BREAKPOINT = 600
const FULL_SCREEN_MAX_WIDTH = 560

/** The full-bleed surface; mounted fresh per open, so the enter fade plays every time. */
export function FullScreenSurface(props: FullScreenSurfaceProps) {
  // The hub's second set, registered under its own name (not a `dialog` sub-tree).
  const tokens = useCompTokens<FullScreenDialogTokenContract>(
    FULL_SCREEN_DIALOG_TOKEN_NAME,
    FULL_SCREEN_DIALOG_TOKENS,
  )
  const themeSource = useMaterialThemeSource()
  const md = useMaterialTheme()
  const surface = createFullScreenSurfaceMotion(md)
  const model = createFullScreenDialogModel(props, { md, tokens, themeSource, surface })

  bindFullScreenExit(model)
  bindFullScreenOpenFocus(model)

  const fullBleed = () => windowSize().width < COMPACT_BREAKPOINT

  return (
    <View
      ref={node => (model.nodes.surface = node)}
      // Basic dialogs use alertdialog; a full-screen task is a `dialog`.
      role="dialog"
      accessibilityLabel={props.headline}
      /* Surface @ level0 @ corner-none: no radius, no scrim. Compact windows
         fill the host; wider ones cap at the measurements' 560dp, centered. */
      testID={props.testID}
      class={props.class}
      style={[
        fullBleed()
          ? {
              position: 'absolute',
              left: 0,
              top: 0,
              right: 0,
              bottom: 0,
            }
          : {
              width: FULL_SCREEN_MAX_WIDTH,
              maxWidth: '100%',
              alignSelf: 'center',
              height: '100%',
            },
        {
          flexDirection: 'column',
          backgroundColor: tokens.container.color(),
          borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 0),
          boxShadow: tokens.container.elevation().boxShadow ?? undefined,
        },
        surface.style,
        props.style,
      ]}
    >
      <FocusTrapSentinel onFocus={() => fullScreenFocusLast(model)} />
      <FullScreenHeader model={model} />
      {props.divider
        ? (
            <Divider
              testID={model.id('divider')}
              onLayout={props.onDividerLayout}
            />
          )
        : null}
      {/* The content fills below the header with the measurements' 24dp
          top/left/right padding (no bottom row is published — content
          runs to the bottom edge; a caller-pinned footer is the caller's
          layout). */}
      <View
        style={{
          flex: 1,
          flexDirection: 'column',
          paddingTop: CONTENT_PADDING,
          paddingLeft: CONTENT_PADDING,
          paddingRight: CONTENT_PADDING,
        }}
      >
        {props.children}
      </View>
      <FocusTrapSentinel onFocus={() => fullScreenFocusFirst(model)} />
    </View>
  )
}
