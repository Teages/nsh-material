/**
 * Layout-tree lookups for views that are attached but not on screen.
 *
 * `nsh test` 0.12 resolves `shows`, `count`, `texts` and `layout` where a view
 * is DRAWN (transforms applied and clips intersected). A view that is clipped
 * away at rest or scaled to zero is still mounted, and `layoutTree()` lists it
 * with its layout frame, hidden and clipped flags. Use these helpers for
 * structural presence and untransformed layout assertions.
 */

import type { App, LayoutTreeNode } from 'nsh/test'

/** The first node named `testID` in `nodes`, depth first. */
export function findLayoutNode(nodes: LayoutTreeNode[], testID: string): LayoutTreeNode | undefined {
  for (const node of nodes) {
    if (node.testID === testID)
      return node
    const hit = findLayoutNode(node.children, testID)
    if (hit !== undefined)
      return hit
  }
  return undefined
}

/** The attached node named `testID` (even when clipped or transformed away), if any. */
export function layoutNode(app: App, testID: string): LayoutTreeNode | undefined {
  return findLayoutNode(app.layoutTree(), testID)
}

/** Whether a view named `testID` is attached (even when clipped or transformed away). */
export function hasView(app: App, testID: string): boolean {
  return layoutNode(app, testID) !== undefined
}

/** Whether `descendantID` is attached inside the view named `ancestorID`. */
export function hasViewInside(app: App, ancestorID: string, descendantID: string): boolean {
  const ancestor = layoutNode(app, ancestorID)
  return ancestor !== undefined
    && findLayoutNode(ancestor.children, descendantID) !== undefined
}
