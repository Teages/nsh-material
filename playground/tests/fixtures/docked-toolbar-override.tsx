/**
 * Theme-override fixture for the toolbar family suites
 * (tests/components/docked-toolbar/docked-toolbar.test.tsx): the shared
 * `comp.toolbar` tree under an app theme that overrides ONE column of the
 * (house-extension) label TYPOGRAPHY row (`item.labelText.size`), one geometry
 * row (`docked.container.height`) and interaction rows
 * (`standard.hovered.stateLayer.opacity`, the per-state icon/label-text
 * content rows of both selection groups).
 *
 * The point is that the derived aggregate and the geometry are live:
 * `item.labelText.type` is DERIVED from the five column rows, so the column
 * override must reach the exact TextStyle the real expanded label receives; the
 * docked height override must reach the real measured frame; the state-row
 * opacity must compose at that row's alpha; and each per-state content row
 * must reach the REAL icon/label of the item (their hub values equal the
 * resting role, so the override is the only proof). A dead aggregate / a data
 * literal would keep 12 / 64 / 0.08 and the resting color here.
 */

import type { ToolbarTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, DockedToolbar, FloatingToolbar, lightSys, materialRef, resolveToolbarItemColors, TOOLBAR_TOKENS, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ toolbar: ToolbarTokenContract }>({
  comp: { toolbar: TOOLBAR_TOKENS },
})

/**
 * Distinctive values so no assertion can coincide with the defaults
 * (12pt / 64dp / 0.08).
 */
const OVERRIDDEN_LABEL_SIZE = 15
const OVERRIDDEN_DOCKED_HEIGHT = 72
const OVERRIDDEN_HOVER_OPACITY = 0.2
/**
 * The per-interaction CONTENT rows. In the hub table they equal the resting
 * content role, so only a distinctive override can prove the live row is
 * read; the real expanded label's span carries each while its state is on.
 */
const OVERRIDDEN_HOVER_LABEL = '#ff0000ff'
const OVERRIDDEN_FOCUS_LABEL = '#00ff00ff'
const OVERRIDDEN_PRESSED_LABEL = '#0000ffff'

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<ToolbarTokenContract>('toolbar', TOOLBAR_TOKENS)
  return (
    <View>
      {/* The derived aggregate. */}
      <Text testID="override-label-size">{`${tokens.item.labelText.type().fontSize}`}</Text>
      {/* The state-layer opacity has no span channel of its own: print the
          composed layer color at that alpha, which is exactly the row's
          channel composition. */}
      <Text testID="override-hover">
        {withAlpha(
          tokens.standard.hovered.stateLayer.color(),
          tokens.standard.hovered.stateLayer.opacity(),
        )}
      </Text>
      {/* The geometry row the docked bar reads. */}
      <Text testID="override-docked-height">{`${tokens.docked.container.height()}`}</Text>
      {/* The pressed content row has no stable real-span moment in the
          headless press (down+up is atomic), so its resolved colour is
          probed through the SAME resolver the rows paint with; hover and
          focus are read from the real label span in the test. */}
      <Text testID="override-pressed-label">
        {resolveToolbarItemColors(tokens.standard, {
          selected: true,
          interaction: 'pressed',
        }).label}
      </Text>
    </View>
  )
}

function Demo() {
  const frame = signal('')
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        toolbar: {
          item: {
            labelText: { size: OVERRIDDEN_LABEL_SIZE },
          },
          docked: {
            container: { height: OVERRIDDEN_DOCKED_HEIGHT },
          },
          standard: {
            hovered: {
              stateLayer: { opacity: OVERRIDDEN_HOVER_OPACITY },
              labelText: { color: OVERRIDDEN_HOVER_LABEL },
            },
            focused: {
              labelText: { color: OVERRIDDEN_FOCUS_LABEL },
            },
            pressed: {
              labelText: { color: OVERRIDDEN_PRESSED_LABEL },
            },
            // The same overrides on the SELECTED group (the demo's value
            // selects "home"; the hub prints both groups' rows).
            selected: {
              hovered: {
                labelText: { color: OVERRIDDEN_HOVER_LABEL },
              },
              focused: {
                labelText: { color: OVERRIDDEN_FOCUS_LABEL },
              },
              pressed: {
                labelText: { color: OVERRIDDEN_PRESSED_LABEL },
              },
            },
          },
        },
      }}
    >
      <View>
        <Probes />
        <View style={{ width: 320 }} testID="dto-host">
          <DockedToolbar
            testID="dto"
            items={[
              { id: 'home', label: 'Home', icon: 'home' },
            ]}
            value="home"
            onLayout={bounds => frame.set(`${bounds.size.width}x${bounds.size.height}`)}
          />
        </View>
        <Text testID="dto-frame">{frame()}</Text>
        {/* Expanded so the label span is real (the floating family consumes the
            label typography row the docked family does not render). */}
        <FloatingToolbar
          testID="fto"
          expanded
          items={[
            { id: 'home', label: 'Home', icon: 'home' },
          ]}
          value="home"
        />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
