/**
 * Fixture for the "typography aggregate = its columns" contract
 * (tests/components/badge, tests/components/snackbar,
 * tests/foundation/component-tokens).
 *
 * The hub publishes a TYPOGRAPHY row (`*.label-text.type`) whose VALUE is its
 * five columns (font / weight / size / tracking / line-height). This fixture
 * renders a Badge and a Snackbar twice — once on the baseline theme, once under
 * a provider that overrides COLUMN leaves — and prints the resolved `type`
 * aggregate as a real caption span. The rendered label span's fontSize /
 * fontWeight therefore prove the component's Text consumes the override, and
 * the caption proves the aggregate (the object handed to that Text) carries the
 * line-height / tracking that `spanStyle` does not expose.
 *
 * A third section overrides the AGGREGATE row directly: an explicit assignment
 * at `…labelText.type` replaces the derived leaf and wins over the columns.
 */

import type {
  BadgeTokenContract,
  SnackbarTokenContract,
  SwitchTokenContract,
} from '@teages/native-shell-material'
import type { TextStyle } from 'nsh'

import { Badge, BADGE_TOKENS, darkSys, defineMaterialTheme, lightSys, materialRef, Snackbar, SNACKBAR_TOKENS, SWITCH_TOKENS, switchFocusIndicator } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  badge: BadgeTokenContract
  snackbar: SnackbarTokenContract
  switch: SwitchTokenContract
}>({
  comp: { badge: BADGE_TOKENS, snackbar: SNACKBAR_TOKENS, switch: SWITCH_TOKENS },
})

/** The aggregate values `spanStyle` cannot read, printed as one caption. */
function typeCaption(style: TextStyle): string {
  return `${style.fontSize}/${style.lineHeight}/${style.fontWeight}/${style.letterSpacing}`
}

function Section(props: { id: string }) {
  const md = app.useTheme()
  const badge = md.comp.badge.large.labelText.type()
  const action = md.comp.snackbar.action.labelText.type()
  const supporting = md.comp.snackbar.supportingText.type()
  // The switch ring is an nsh OUTLINE; its resolved style is surfaced so the
  // null-default (no value in the pinned snapshots) and a themed ring are both
  // observable without a platform.
  const ring = switchFocusIndicator(md.comp.switch)
  return (
    <View testID={`tc-${props.id}`} style={{ flexDirection: 'column', rowGap: 4 }}>
      <Badge count={7} testID={`tc-badge-${props.id}`} />
      <View style={{ height: 110 }}>
        <Snackbar
          open
          message="hello"
          actionLabel="Undo"
          testID={`tc-snack-${props.id}`}
        />
      </View>
      <Text
        testID={`tc-badge-type-${props.id}`}
        style={{ fontSize: 9, lineHeight: 11, color: '#000000' }}
      >
        {`badge ${typeCaption(badge)}`}
      </Text>
      <Text
        testID={`tc-action-type-${props.id}`}
        style={{ fontSize: 9, lineHeight: 11, color: '#000000' }}
      >
        {`action ${typeCaption(action)}`}
      </Text>
      <Text
        testID={`tc-supporting-type-${props.id}`}
        style={{ fontSize: 9, lineHeight: 11, color: '#000000' }}
      >
        {`supporting ${typeCaption(supporting)}`}
      </Text>
      <Text
        testID={`tc-ring-${props.id}`}
        style={{ fontSize: 9, lineHeight: 11, color: '#000000' }}
      >
        {`ring ${ring.outlineWidth ?? 'none'}/${ring.outlineOffset ?? 'none'}`}
      </Text>
    </View>
  )
}

function TokenColumnsApp() {
  return (
    <View style={{
      flex: 1,
      flexDirection: 'column',
      padding: 12,
      rowGap: 12,
      backgroundColor: '#ffffff',
    }}
    >
      <Section id="base" />
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          badge: {
            large: {
              labelText: {
                size: 19,
                lineHeight: 24,
                weight: 700,
                tracking: 1.5,
              },
            },
          },
          snackbar: {
            action: {
              labelText: {
                size: 18,
                lineHeight: 26,
                weight: 700,
                tracking: 0.5,
              },
            },
            supportingText: {
              size: 17,
              lineHeight: 25,
              weight: 600,
              tracking: 0.25,
            },
          },
          switch: {
            focus: {
              indicator: { thickness: 3, offset: 2 },
            },
          },
        }}
      >
        <Section id="ov" />
      </app.Provider>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          badge: {
            large: {
              labelText: {
                type: {
                  fontSize: 13,
                  lineHeight: 14,
                  fontWeight: 300,
                  letterSpacing: 0,
                },
              },
            },
          },
        }}
      >
        <Section id="agg" />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TokenColumnsApp />
  </BaselineTheme>
))
