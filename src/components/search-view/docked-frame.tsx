/**
 * SearchView's docked popup frame: the shadow-bearing outer box and the inner clip that keeps the
 * result rows off the shadow.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { SearchViewModel } from './model'

import { View, windowSize } from 'nsh'
import { searchViewPanelShadow } from './data'
import { searchDockedMaxHeight, searchDockedMinHeight } from './geometry'
import { searchDockedClipBox, searchDockedFrameBox } from './layout'

export function SearchDockedFrame(props: {
  model: SearchViewModel
  radius: number
  children?: JSX.Element
}) {
  const m = props.model
  const { tokens } = m
  const maxHeight = () => searchDockedMaxHeight(windowSize().height)
  const minHeight = () => searchDockedMinHeight(maxHeight())
  return (
    <View
      style={searchDockedFrameBox({
        radius: props.radius,
        color: tokens.container.color(),
        shadow: searchViewPanelShadow(tokens),
        minHeight: minHeight(),
        maxHeight: maxHeight(),
      })}
    >
      {/* NOTE: Clipping the outer frame would cut the shadow. Clip the result rows in a separate inner frame. */}
      <View style={searchDockedClipBox(props.radius)}>
        {props.children}
      </View>
    </View>
  )
}
