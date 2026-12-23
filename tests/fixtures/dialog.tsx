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
 * Lives in tests/fixtures/.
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
 * ROOT-HOSTED OVERLAYS (the tests/fixtures/navigation-drawer.tsx
 * precedent): the overlays mount as SIBLINGS of the Scroll, directly under the
 * app root — press-open mounts of deep-in-Scroll overlay subtrees have blown the
 * engine's JS budget before; the trigger buttons live in the Scroll, the
 * surfaces live at the root. The basic dialog lifts its card off the window's
 * center (`marginBottom: 384`, the library.tsx fx-dialog precedent) so a press
 * at the scrim testID's middle lands on the scrim, not on the card.
 */

import type { InputRef, ViewRef } from 'nsh'

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  Button,
  Dialog,
  FullScreenDialog,

  TextField,
} from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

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

function DialogDemoApp() {
  const open = signal(false)
  const anatomyOpen = signal(false)
  const longOpen = signal(false)
  const gateOpen = signal(false)
  const fullOpen = signal(false)
  const bgFocused = signal(false)
  const counts = signal<Record<string, number>>({})
  const events = signal<string[]>([])
  const name = signal('')
  // The anatomy form's field: the dialog's FIRST interactive element (the
  // initial focus), read when the dialog opens.
  let anatomyField: InputRef | undefined
  // What the header action committed (the Escape/close paths never set it).
  const saved = signal('')
  // The triggers each dialog returns keyboard focus to after closing.
  let basicTrigger: ViewRef | undefined
  let anatomyTrigger: ViewRef | undefined
  let fullTrigger: ViewRef | undefined
  let longTrigger: ViewRef | undefined
  let gateTrigger: ViewRef | undefined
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
              ref={node => (basicTrigger = node)}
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
            ref={node => (anatomyTrigger = node)}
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
            ref={node => (fullTrigger = node)}
            testID="dx-full-open"
            label="Open full-screen dialog"
            onPress={() => {
              fullOpen.set(true)
              log('full-open')
            }}
          />

          {/* 4 — long content: the card bounds and scrolls its form. */}
          <Caption>Long dialog (scrolling content)</Caption>
          <Button
            ref={node => (longTrigger = node)}
            testID="dx-long-open"
            label="Open long dialog"
            onPress={() => {
              longOpen.set(true)
              log('long-open')
            }}
          />

          {/* 5 — a dismiss-gated dialog: no onDismiss, so scrim/Escape/back
              attempts are refused (the actions still close it themselves). */}
          <Caption>Gated dialog (no onDismiss)</Caption>
          <Button
            ref={node => (gateTrigger = node)}
            testID="dx-gate-open"
            label="Open gated dialog"
            onPress={() => {
              gateOpen.set(true)
              log('gate-open')
            }}
          />

          {/* The modal focus scope probe: a background Tab stop whose focus
              must never happen while a dialog is open. */}
          <View
            role="button"
            focusable
            accessibilityLabel="Background probe"
            testID="bg-probe"
            onFocus={() => bgFocused.set(true)}
            onBlur={() => bgFocused.set(false)}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              Background probe
            </Text>
          </View>
          <Text testID="bg-focus" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`bg-focus:${bgFocused()
              ? 'yes'
              : 'no'}`}
          </Text>

          {/* Token probes — md.comp.dialog.* + md.comp.full-screen-dialog.*
              (see the header's evidence boundary). */}
          <Caption>Dialog colors</Caption>
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>

      {/* What the full-screen header action committed (the close and Escape
          paths never set it) — page-level, so it survives the surface. */}
      <Text testID="fx-result" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {saved() === ''
          ? 'Saved: none'
          : `Saved: ${saved()}`}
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
        returnFocus={() => basicTrigger?.focus()}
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
        returnFocus={() => anatomyTrigger?.focus()}
        icon={testIcon('warning')}
        headline="Delete project?"
        divider
        form={(
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <TextField
              variant="outlined"
              label="Project name"
              value={name()}
              inputRef={node => (anatomyField = node)}
              onChange={({ value }) => name.set(value)}
              testID="ax-field"
            />
            {/* An inside-card press target: pressing it must not reach the
                scrim (the backdrop is a sibling, not an ancestor). */}
            <View testID="ax-press-probe" role="button" onPress={() => {}} style={{ height: 24 }} />
          </View>
        )}
        initialFocus={() => anatomyField}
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

      {/* The long dialog: a body and a form taller than the bounded card.
          The title and the action row stay pinned; the body/form scroll
          (guidelines §Scrolling). The final form action needs the scroll. */}
      <Dialog
        open={longOpen()}
        onDismiss={() => {
          longOpen.set(false)
          log('long-dismiss')
        }}
        returnFocus={() => longTrigger?.focus()}
        headline="Long dialog"
        form={(
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            {Array.from({ length: 24 }, (_, index) => (
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                {`Long row ${index + 1}`}
              </Text>
            ))}
            <Button
              label="Last action"
              testID="lx-last"
              onPress={() => log('long-last')}
            />
          </View>
        )}
        confirm={{
          label: 'Close',
          onPress: () => {
            longOpen.set(false)
            log('long-confirm')
          },
        }}
        testID="lx"
      >
        A long dialog body.
      </Dialog>

      {/* The dismiss-gated dialog: no onDismiss, so the scrim, Escape and
          the native back/swipe attempts are refused; its own action closes. */}
      <Dialog
        open={gateOpen()}
        returnFocus={() => gateTrigger?.focus()}
        headline="Gated dialog"
        confirm={{
          label: 'Close',
          onPress: () => {
            gateOpen.set(false)
            log('gate-confirm')
          },
        }}
        testID="gx"
      >
        Only the action closes this dialog.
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
        returnFocus={() => fullTrigger?.focus()}
        headline="Edit profile"
        divider
        confirm={{
          label: 'Save',
          onPress: () => {
            saved.set(name())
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
          onChange={({ value }) => name.set(value)}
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
