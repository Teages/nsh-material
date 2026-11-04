/**
 * Test fixture for the dialog behavior suites
 * (tests/components/dialog/dialog-interactions.test.tsx + dialog-fullscreen.test.tsx)
 * — a screen exercising the token-stack
 * dialog rebuild: the basic card (headline/supporting text/confirm + dismiss),
 * the dismiss+confirm press paths with counters, the dismissal paths (scrim
 * tap, Escape, the card's press-swallow), the anatomy dialog (icon NAME slot,
 * divider, form TextField, a DISABLED confirming action), the full-screen
 * surface (header icon/headline/action, divider, content) and probe Texts bound
 * to BOTH hub token sets.
 * Lives in playground/.
 *
 * TOKEN BINDING: the basic probes bind `DIALOG_TOKENS` as
 * `useCompTokens("dialog", …)` (md.comp.dialog.*) and the full-screen probes
 * bind `FULL_SCREEN_DIALOG_TOKENS` as
 * `useCompTokens("fullScreenDialog", …)` (md.comp.full-screen-dialog.*) — the
 * SAME trees the two renderers read, so a probe cannot observe a different
 * value than the painted one.
 *
 * EVIDENCE BOUNDARY: `spanStyle` reads TEXT spans. The card, scrim, divider,
 * header and icon draw on Views/Canvas (unreadable headlessly), so those colors
 * are COLOR-ENCODED on probe Texts (the fixture-wide precedent), and the real
 * component's own spans cover typography + the content colors.
 *
 * ROOT-HOSTED OVERLAYS (the playground/fixtures/navigation-drawer.tsx
 * precedent): the overlays mount as SIBLINGS of the Scroll, directly under the
 * app root — press-open mounts of deep-in-Scroll overlay subtrees have blown the
 * engine's JS budget before; the trigger buttons live in the Scroll, the
 * surfaces live at the root. The basic dialog lifts its card off the window's
 * center (`marginBottom: 384`, the library.tsx fx-dialog precedent) so a press
 * at the scrim testID's middle lands on the scrim, not on the card.
 */

import type { DialogTokenContract, FullScreenDialogTokenContract } from '@teages/native-shell-material'

import type { TextStyle } from 'nsh'
import {
  Button,
  Dialog,
  DIALOG_TOKEN_NAME,
  DIALOG_TOKENS,

  FULL_SCREEN_DIALOG_TOKEN_NAME,
  FULL_SCREEN_DIALOG_TOKENS,
  FullScreenDialog,

  TextField,
  useCompTokens,
  withAlpha,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/** Press counter Text for one action (the positive control). */
function Count(props: { id: string, counts: () => Record<string, number> }) {
  return (
    <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.counts()[props.id] ?? 0}
    </Text>
  )
}

/**
 * A color-encoded probe: the resolved color rides the Text's own `color`
 * (spanStyle reads it as `id:<id> >> text:<id>`).
 */
function Probe(props: { id: string, color: NonNullable<TextStyle['color']> }) {
  return (
    <View testID={`p-${props.id}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: props.color }}>{`p-${props.id}`}</Text>
    </View>
  )
}

/**
 * Basic-set probes (md.comp.dialog.*) + full-screen-set probes
 * (md.comp.full-screen-dialog.*), both bound to the trees the renderers read.
 */
function ProbeRows() {
  const dialog = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const full = useCompTokens<FullScreenDialogTokenContract>(
    FULL_SCREEN_DIALOG_TOKEN_NAME,
    FULL_SCREEN_DIALOG_TOKENS,
  )
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      {/* Basic card rows. */}
      <Probe id="container" color={dialog.container.color()} />
      {/* The scrim is composed at read time (color × opacity), the same
          withAlpha composition the overlay View paints. */}
      <Probe
        id="scrim"
        color={withAlpha(dialog.scrim.color(), dialog.scrim.opacity())}
      />
      <Probe id="icon" color={dialog.withIcon.icon.color()} />
      <Probe id="headline" color={dialog.headline.color()} />
      <Probe id="supporting" color={dialog.supportingText.color()} />
      <Probe id="action" color={dialog.action.labelText.color()} />
      {/* Full-screen rows. */}
      <Probe id="fs-container" color={full.container.color()} />
      <Probe id="fs-header" color={full.header.container.color()} />
      <Probe id="fs-icon" color={full.header.icon.color()} />
      <Probe id="fs-headline" color={full.header.headline.color()} />
      <Probe id="fs-action" color={full.header.action.labelText.color()} />
      <Probe id="fs-on-scroll" color={full.header.onScroll.container.color()} />
    </View>
  )
}

function DialogDemoApp() {
  const open = signal(false)
  const anatomyOpen = signal(false)
  const fullOpen = signal(false)
  const counts = signal<Record<string, number>>({})
  const events = signal<string[]>([])
  const name = signal('')
  const bump = (id: string) => counts.update(c => ({ ...c, [id]: (c[id] ?? 0) + 1 }))
  const log = (msg: string) => events.update(e => [...e, msg])

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 24, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* 1 — basic dialog: triggers + action counters (the surface is
              root-hosted below) */}
          <Caption>Basic dialog (root-hosted overlay)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <Button
              testID="dx-open"
              label="Open dialog"
              onPress={() => {
                open.set(true)
                log('open')
              }}
            />
            <View style={{ flexDirection: 'row', columnGap: 8 }}>
              <Count id="confirm" counts={() => counts()} />
              <Count id="dismiss-action" counts={() => counts()} />
            </View>
          </View>

          {/* 2 — anatomy: icon NAME slot, divider, form, disabled confirm */}
          <Caption>Anatomy (icon, divider, form, disabled confirm)</Caption>
          <Button
            testID="dx-anatomy-open"
            label="Open anatomy dialog"
            onPress={() => {
              name.set('')
              anatomyOpen.set(true)
              log('anatomy-open')
            }}
          />

          {/* 3 — full-screen: the hub's second set (header + content). */}
          <Caption>Full-screen dialog</Caption>
          <Button
            testID="dx-full-open"
            label="Open full-screen dialog"
            onPress={() => {
              fullOpen.set(true)
              log('full-open')
            }}
          />

          {/* Token probes — md.comp.dialog.* + md.comp.full-screen-dialog.*
              (see the header's evidence boundary). */}
          <Caption>Dialog colors</Caption>
          <ProbeRows />
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* The basic dialog, root-hosted as a SIBLING of the Scroll: the
          overlay positions itself against the app root; the later sibling
          stacks over the Scroll while open. The card lifts off the center
          (marginBottom 384 — library.tsx fx-dialog) so the scrim press at
          the overlay's middle lands on the scrim. */}
      <Dialog
        open={open()}
        onDismiss={() => {
          open.set(false)
          log('dismiss')
        }}
        headline="Reset settings?"
        style={{ marginBottom: 384 }}
        confirm={{
          label: 'Reset',
          onPress: () => {
            bump('confirm')
            open.set(false)
            log('confirm')
          },
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => {
            bump('dismiss-action')
            open.set(false)
            log('dismiss-action')
          },
        }}
        testID="mx"
      >
        This will reset all settings to their defaults. This cannot be undone.
      </Dialog>

      {/* The anatomy dialog: an icon NAME (rendered at the token size in the
          token color), the divider above the actions, a TextField in the form
          slot and a DISABLED confirming action (the hub's "disable confirming
          actions until a choice is made"; the dismissive action stays
          enabled). */}
      <Dialog
        open={anatomyOpen()}
        onDismiss={() => {
          anatomyOpen.set(false)
          log('anatomy-dismiss')
        }}
        icon="warning"
        headline="Delete project?"
        divider
        form={(
          <TextField
            variant="outlined"
            label="Project name"
            value={name()}
            onChange={next => name.set(next)}
            testID="ax-field"
          />
        )}
        confirm={{
          label: 'Delete',
          disabled: true,
          onPress: () => {
            bump('anatomy-confirm')
            anatomyOpen.set(false)
            log('anatomy-confirm')
          },
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => {
            anatomyOpen.set(false)
            log('anatomy-dismiss-action')
          },
        }}
        testID="ax"
      >
        Deleting removes all of the project's files.
      </Dialog>

      {/* The full-screen surface (md.comp.full-screen-dialog applied): the
          56dp header with the close icon, the title-large headline, a divider
          and the Save action, over the content block. */}
      <FullScreenDialog
        open={fullOpen()}
        onDismiss={() => {
          fullOpen.set(false)
          log('full-dismiss')
        }}
        headline="Edit profile"
        divider
        confirm={{
          label: 'Save',
          onPress: () => {
            fullOpen.set(false)
            log('full-save')
          },
        }}
        testID="fx"
      >
        <TextField
          variant="outlined"
          label="Display name"
          value={name()}
          onChange={next => name.set(next)}
          testID="fx-field"
        />
        <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          Full-screen content
        </Text>
      </FullScreenDialog>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DialogDemoApp />
  </BaselineTheme>
))
