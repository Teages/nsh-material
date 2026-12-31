/**
 * Dialog's read model: the mount latch, the one dismissal path and the surfaces' state — the
 * props, the token trees, the theme source and the motion handles — plus the ref registry the open
 * focus pass and the focus-trap sentinels write. Every member is a closure over the SAME props
 * object, so a style expression is where a read becomes a dependency (a component body runs once).
 * Placement math stays out: each render layer builds its own boxes from these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 */

import type { Motion, ViewRef } from 'nsh'
import type { createSpringFade } from '../../foundation/motion'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme, ThemeSource } from '../../foundation/token/material-theme'
import type { DialogTokenContract, FullScreenDialogTokenContract } from './tokens'
import type { DialogOverlayProps, FullScreenSurfaceProps } from './types'

import { Keyboard } from 'nsh'
import { createMountLatch as createMountedLatch } from '../../foundation/motion'

/**
 * The overlay mounts on open and STAYS mounted until its exit finishes, so a close always animates
 * out (the native modal layer is held open too). Exposed as a callable signal-like accessor so the
 * family's render layers keep their `mounted()` / `mounted.set(false)` API.
 */
export function createMountLatch(open: () => boolean) {
  const latch = createMountedLatch(open)
  return Object.assign(
    () => latch.mounted(),
    {
      set(value: boolean) {
        if (!value)
          latch.markExited()
      },
    },
  )
}

/** One dismissal path for the native attempts (nsh's Dialog `onCancel`) and the family's scrim press. Omitted `onDismiss` refuses the attempt. */
export function createDismiss(props: { onDismiss?: () => void }): () => void {
  return () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
}

/** The card and its action views, for the open focus pass. */
export interface DialogNodes {
  card?: ViewRef
  dismiss?: ViewRef
  confirm?: ViewRef
}

/** The full-screen surface and its header controls, for the open focus pass. */
export interface FullScreenDialogNodes {
  surface?: ViewRef
  close?: ViewRef
  confirm?: ViewRef
}

export function createDialogModel(
  props: DialogOverlayProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<DialogTokenContract>
    themeSource: ThemeSource
    card: Motion
    /** The scrim's fade (`./motion` builds it on the default-effects spring). */
    scrim: ReturnType<typeof createSpringFade>
  },
) {
  const { md, tokens, themeSource, card, scrim } = input
  const nodes: DialogNodes = {}

  return {
    props,
    md,
    tokens,
    themeSource,
    card,
    scrim,
    nodes,
    /** The family's testID sub-addresses (`-scrim`, `-headline`, …); absent without a caller testID. */
    id: (suffix: string) => props.testID
      ? `${props.testID}-${suffix}`
      : undefined,
    dismiss: createDismiss(props),
  }
}

export type DialogModel = ReturnType<typeof createDialogModel>

export function createFullScreenDialogModel(
  props: FullScreenSurfaceProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<FullScreenDialogTokenContract>
    themeSource: ThemeSource
    surface: Motion
  },
) {
  const { md, tokens, themeSource, surface } = input
  const nodes: FullScreenDialogNodes = {}

  return {
    props,
    md,
    tokens,
    themeSource,
    surface,
    nodes,
    /** The family's testID sub-addresses (`-header`, `-close`, …); absent without a caller testID. */
    id: (suffix: string) => props.testID
      ? `${props.testID}-${suffix}`
      : undefined,
    dismiss: createDismiss(props),
  }
}

export type FullScreenDialogModel = ReturnType<typeof createFullScreenDialogModel>
