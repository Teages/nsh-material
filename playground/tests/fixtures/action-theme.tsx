/**
 * Host-action projection fixture for the dialog and side-sheet suites
 * (`tests/components/dialog/dialog-interactions.test.tsx`,
 * `tests/components/side-sheet/side-sheet.test.tsx`).
 *
 * WHAT IT PROVES: the hosts publish their OWN action rows
 * (`md.comp.dialog.action.*`, `md.comp.full-screen-dialog.header.action.*`,
 * `md.comp.sheet.side.docked.action.*`) while rendering their actions with the
 * library's text Button. The Button resolves its per-state label colors, its
 * state-layer colors/opacities and its label typography from `comp.button.*`
 * in the scope it sits under, so each host nests ONE `MaterialThemeProvider`
 * around its action row and hands it the host's own rows
 * (../src/components/button/action-theme.ts). The app theme below OVERRIDES
 * those host rows with unmistakable colors: if the projection were missing,
 * the real label spans would keep the Button's own primary/onSurface values.
 *
 * The override object is built from a signal, so `at-flip` proves the
 * projection is LIVE (a second override reaches the same mounted Button — the
 * host row is read in a JSX expression, not frozen in a body).
 *
 * The typography leg is overridden too (`action.labelText.size/weight`): the
 * dialog publishes that row, so the projection carries its aggregate into the
 * hosted Button's size row; the side sheet's docked set publishes NO typography
 * row, so its actions keep the Button's own label-large.
 */

import type {
  DialogTokenContract,
  FullScreenDialogTokenContract,
  SideSheetTokenContract,
} from '@teages/native-shell-material'

import { Button, darkSys, defineMaterialTheme, Dialog, DIALOG_TOKENS, FULL_SCREEN_DIALOG_TOKENS, FullScreenDialog, lightSys, materialRef, SIDE_SHEET_TOKENS, SideSheet } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The three host families registered, so the app can override their rows.
 *
 * NOTE the side-sheet registration key: the family's token NAME is the hub's
 * nested namespace `sheet.side` (`comp.sheet.side.*`), not a camelCase word —
 * registering `sideSheet` would silently create an address no component reads
 * (the exact trap this fixture guards by overriding real rows only).
 */
const app = defineMaterialTheme<{
  'dialog': DialogTokenContract
  'fullScreenDialog': FullScreenDialogTokenContract
  'sheet.side': SideSheetTokenContract
}>({
  comp: {
    'dialog': DIALOG_TOKENS,
    'fullScreenDialog': FULL_SCREEN_DIALOG_TOKENS,
    'sheet.side': SIDE_SHEET_TOKENS,
  },
})

/**
 * The distinct host-action colors. The second set is what `at-flip` swaps in:
 * a red-derived palette would collide with the baseline primary, so the values
 * are deliberately unrelated to either scheme.
 */
const SETS = {
  a: {
    rest: '#102030',
    hover: '#ff0000',
    focus: '#00ff00',
    pressed: '#0000ff',
  },
  b: {
    rest: '#304050',
    hover: '#ff00ff',
    focus: '#00ffff',
    pressed: '#ffff00',
  },
} as const

const set = signal<'a' | 'b'>('a')

const dialogOpen = signal(false)
const fullOpen = signal(false)
const sheetOpen = signal(false)
const pressed = signal('')

function Screen() {
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        dialog: {
          action: {
            labelText: { color: SETS[set()].rest, size: 21, weight: '700' },
            hover: {
              labelText: { color: SETS[set()].hover },
              stateLayer: { color: SETS[set()].hover, opacity: 0.5 },
            },
            focus: {
              labelText: { color: SETS[set()].focus },
              stateLayer: { color: SETS[set()].focus, opacity: 0.6 },
            },
            pressed: {
              labelText: { color: SETS[set()].pressed },
              stateLayer: { color: SETS[set()].pressed, opacity: 0.7 },
            },
          },
        },
        fullScreenDialog: {
          header: {
            action: {
              labelText: { color: '#556677' },
              hover: {
                labelText: { color: '#ff8800' },
                stateLayer: { color: '#ff8800', opacity: 0.5 },
              },
              focus: {
                labelText: { color: '#88ff00' },
                stateLayer: { color: '#88ff00', opacity: 0.6 },
              },
              pressed: {
                labelText: { color: '#0088ff' },
                stateLayer: { color: '#0088ff', opacity: 0.7 },
              },
            },
          },
        },
        // Overrides nest by PATH SEGMENT (`comp.sheet.side.*`), which is not
        // the same spelling as the registration KEY ("sheet.side").
        sheet: {
          side: {
            docked: {
              action: {
                hover: {
                  labelText: { color: SETS[set()].hover },
                  stateLayer: { color: SETS[set()].hover, opacity: 0.5 },
                },
                focus: {
                  labelText: { color: SETS[set()].focus },
                  stateLayer: { color: SETS[set()].focus, opacity: 0.6 },
                },
                pressed: {
                  labelText: { color: SETS[set()].pressed },
                  stateLayer: { color: SETS[set()].pressed, opacity: 0.7 },
                },
              },
            },
          },
        },
      }}
    >
      <Scroll>
        <View style={{ padding: 24, rowGap: 12 }}>
          {/* The only pre-overlay focus stop: keeps the Tab count short. */}
          <Button
            variant="filled"
            label="Open dialog"
            testID="at-open"
            onPress={() => dialogOpen.set(true)}
          />
          <Button
            variant="outlined"
            label="Open sheet"
            testID="at-sheet-open"
            onPress={() => sheetOpen.set(true)}
          />
          <Button
            variant="outlined"
            label="Open full-screen"
            testID="at-full-open"
            onPress={() => fullOpen.set(true)}
          />
          <Button
            variant="tonal"
            label="Flip"
            testID="at-flip"
            onPress={() => set.set(set() === 'a'
              ? 'b'
              : 'a')}
          />
          <Text testID="at-pressed" style={{ fontSize: 12, lineHeight: 16 }}>
            {pressed()}
          </Text>
        </View>
      </Scroll>

      <Dialog
        open={dialogOpen()}
        onDismiss={() => dialogOpen.set(false)}
        headline="Projected actions"
        dismiss={{
          label: 'Cancel',
          onPress: () => {
            pressed.set('cancel')
            dialogOpen.set(false)
          },
        }}
        confirm={{
          label: 'Save',
          onPress: () => {
            pressed.set('save')
            dialogOpen.set(false)
          },
        }}
        testID="at"
      >
        Both actions resolve in the dialog's own action rows.
      </Dialog>

      <FullScreenDialog
        open={fullOpen()}
        onDismiss={() => fullOpen.set(false)}
        headline="Projected header action"
        confirm={{
          label: 'Done',
          onPress: () => {
            pressed.set('done')
            fullOpen.set(false)
          },
        }}
        testID="at-full"
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Full-screen body</Text>
      </FullScreenDialog>

      <SideSheet
        open={sheetOpen()}
        variant="modal"
        onDismiss={() => sheetOpen.set(false)}
        headline="Projected sheet actions"
        actions={[
          {
            label: 'Reset',
            onPress: () => pressed.set('reset'),
          },
          {
            label: 'Apply',
            onPress: () => pressed.set('apply'),
          },
        ]}
        testID="at-sheet"
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Sheet body</Text>
      </SideSheet>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Screen />
  </BaselineTheme>
))
