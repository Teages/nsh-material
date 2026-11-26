/**
 * The FAB family's pure value math: the web press host's 48dp frame and the host-relative pointer
 * inset.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import { SYS_A11Y } from '../../foundation/theme/tokens/sys'

/** The press host's frame when the visual container is under the 48dp target (web only). */
export function fabTouchFrame(
  width: number,
  height: number,
  minTarget: number = SYS_A11Y.minTouchTarget,
): {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
} | undefined {
  if (width >= minTarget && height >= minTarget)
    return undefined
  const targetWidth = Math.max(width, minTarget)
  const targetHeight = Math.max(height, minTarget)
  return {
    width: targetWidth,
    height: targetHeight,
    marginTop: (height - targetHeight) / 2,
    marginRight: (width - targetWidth) / 2,
    marginBottom: (height - targetHeight) / 2,
    marginLeft: (width - targetWidth) / 2,
  }
}

/** The drawn container's box; `width` `null` = the labeled form hugs its content. */
export interface FabVisualBox {
  height: number
  width: number | null
}

/** The web host's box, margins included (the margins keep the visual where it was drawn). */
export interface FabHostFrame {
  width: number | undefined
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
}

/** Web host box: the 48dp target when the visual is smaller, otherwise the visual. */
export function fabHostFrame(visual: FabVisualBox): FabHostFrame {
  const height = visual.height
  const width = visual.width
  if (width == null) {
    return {
      width: undefined,
      height,
      marginTop: 0,
      marginRight: 0,
      marginBottom: 0,
      marginLeft: 0,
    }
  }
  const frame = fabTouchFrame(width, height)
  if (frame == null) {
    return {
      width,
      height,
      marginTop: 0,
      marginRight: 0,
      marginBottom: 0,
      marginLeft: 0,
    }
  }
  return frame
}

/** Host-relative pointer → visual-container coordinates (0 when they match). */
export function fabTouchInset(host: FabHostFrame, visual: FabVisualBox): { x: number, y: number } {
  const visualW = visual.width ?? host.width ?? 0
  const hostW = host.width ?? visualW
  return {
    x: (hostW - visualW) / 2,
    y: (host.height - visual.height) / 2,
  }
}
