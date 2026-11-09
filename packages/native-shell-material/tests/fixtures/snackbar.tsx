/**
 * Test fixture for the tests/components/snackbar/ suites — mirrors
 * tests/fixtures/navigation-drawer.tsx: a screen exercising the rebuilt Snackbar
 * across its dismissal paths (action, timer, Escape, close affordance), the
 * duration semantics (numeric / "short" / "indefinite" presets; "long" is pinned
 * at the resolver level — 10 s won't fit a test), and the SnackbarHost's
 * controlled queue (two entries through a maxVisible-1 window, an action entry
 * that auto-completes, a close-affordance entry), plus probe Texts bound to
 * snackbarColors.
 *
 * EVIDENCE BOUNDARY (same approach as tests/fixtures/checkbox.tsx): the
 * headless API reads TEXT spans only — the pill (View), the message (a themed
 * span) and the close icon (Canvas) expose no container colors — so every color
 * assertion runs through resolver probes bound to snackbarColors() over the
 * fixture's own useCompTokens("snackbar", SNACKBAR_TOKENS) binding. Probes are
 * queried as `id:<probeID> >> text:<probeID>` and carry each resolved value as
 * the probe text's COLOR (span backgroundColor is a dead mechanism headlessly).
 * Behavior (presses, timers, callbacks) runs on the REAL components below.
 *
 * ROOT-HOSTED SURFACES (the search-view/navigation-drawer demo approach
 * precedent): the Snackbar pills and the SnackbarHost mount as SIBLINGS of the
 * Scroll, directly under the app root — press-open mounts of deep-in-Scroll
 * overlay subtrees have blown the engine's JS budget before; the trigger buttons
 * live in the Scroll, the surfaces live at the root. A 200dp top spacer keeps
 * the scroll content clear of the headless clip band (the SCROLL-CLIP ruling,
 * fab-menu precedent).
 */

import type { SnackbarEntry, SnackbarTokenContract } from '../../src/index'

import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { Button, darkSys, defineMaterialTheme, lightSys, materialRef, Snackbar, SNACKBAR_TOKENS, SnackbarHost } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * The provider-registered snackbar namespace for the per-state content
 * override below.
 */
const snackbarApp = defineMaterialTheme<{ snackbar: SnackbarTokenContract }>({
  comp: { snackbar: SNACKBAR_TOKENS },
})

const ACTION_HOVER_COLOR = '#ff0000ff'
const ACTION_FOCUS_COLOR = '#00ff00ff'
const ACTION_PRESSED_COLOR = '#0000ffff'
const ICON_FOCUS_COLOR = '#00ffffff'

/**
 * Resolver probes bound INSIDE the overriding provider: the same tree the
 * real pill binds, read for each interaction row.
 */
function OverrideProbes() {
  return (
    <View style={{ flexDirection: 'row', columnGap: 8 }}>
    </View>
  )
}

/** A labelled trigger button (its own testID + a stable label). */
function Trigger(props: { id: string, label: string, onPress: () => void }) {
  return (
    <Button variant="outlined" size="sm" label={props.label} testID={props.id} onPress={props.onPress} />
  )
}

function SnackbarDemoApp() {
  // ── Standalone: shared event counters (the pills only REPORT — the
  //    caller owns `open`, the snackbar contract).
  const actionCount = signal(0)
  const dismissCount = signal(0)
  const basicOpen = signal(false)
  const timedOpen = signal(false)
  const indefOpen = signal(false)
  const dismissOpen = signal(false)
  const escOpen = signal(false)
  const overrideOpen = signal(false)
  const customOpen = signal(false)
  const newlineOpen = signal(false)

  // ── Host: the parent owns the queue (the host only reports); onDismiss
  //    removes, onAction counts. Mirrors library.tsx's fx-snackhost block.
  const queue = signal<SnackbarEntry[]>([])
  const hostActions = signal(0)
  const hostDismissals = signal(0)
  const hostLast = signal('none')
  const hostDismiss = (id: string) => {
    hostDismissals.update(n => n + 1)
    hostLast.set(id)
    queue.update(q => q.filter(e => e.id !== id))
  }
  const hostAction = (id: string) => {
    hostActions.update(n => n + 1)
    hostLast.set(id)
  }

  // The pill's component token tree (md.comp.snackbar.*) bound once in the
  // body, then the resolver accessor for the probes (body runs once — the
  // computed keeps the reads reactive for the theme-switch test).

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 20, padding: 16 }}>
          {/* Headless clip clearance (SCROLL-CLIP ruling; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* ── Standalone snackbars ── */}
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <Text testID="sb-caption" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`action:${actionCount()} dismiss:${dismissCount()}`}
            </Text>
            <View style={{ flexDirection: 'row', columnGap: 8, flexWrap: 'wrap' }}>
              <Trigger
                id="sb-open-basic"
                label="Action snackbar"
                onPress={() => basicOpen.set(true)}
              />
              <Trigger
                id="sb-open-timed"
                label="Timed snackbar (300ms)"
                onPress={() => timedOpen.set(true)}
              />
              <Trigger
                id="sb-open-indef"
                label="Indefinite snackbar"
                onPress={() => indefOpen.set(true)}
              />
              <Trigger
                id="sb-open-dismiss"
                label="Close-affordance snackbar"
                onPress={() => dismissOpen.set(true)}
              />
              <Trigger
                id="sb-open-esc"
                label="Escape snackbar"
                onPress={() => escOpen.set(true)}
              />
              <Trigger
                id="sb-open-override"
                label="Per-state override snackbar"
                onPress={() => overrideOpen.set(true)}
              />
              <Trigger
                id="sb-open-custom"
                label="Custom content snackbar"
                onPress={() => customOpen.set(true)}
              />
              <Trigger
                id="sb-open-newline"
                label="Long-action snackbar"
                onPress={() => newlineOpen.set(true)}
              />
            </View>
          </View>

          {/* ── SnackbarHost (the queue lives HERE — the parent owns it) ── */}
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <Text testID="sh-caption" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`A:${hostActions()} D:${hostDismissals()} last:${hostLast()}`}
            </Text>
            <View style={{ flexDirection: 'row', columnGap: 8, flexWrap: 'wrap' }}>
              <Trigger
                id="sh-two"
                label="Queue A+B"
                onPress={() =>
                  queue.set([
                    {
                      id: 'a',
                      message: 'First host toast',
                      actionLabel: 'OK',
                      duration: 60000,
                    },
                    { id: 'b', message: 'Second host toast', duration: 'long' },
                  ])}
              />
              <Trigger
                id="sh-action"
                label="Queue action entry"
                onPress={() =>
                  queue.set([
                    {
                      id: 'act',
                      message: 'Host uploaded',
                      actionLabel: 'Undo',
                      withDismissAction: true,
                      duration: 60000,
                    },
                  ])}
              />
              <Trigger
                id="sh-clearable"
                label="Queue clearable (1.2s)"
                onPress={() =>
                  queue.set([
                    { id: 'clr', message: 'Clearable toast', duration: 1200 },
                  ])}
              />
              <Trigger
                id="sh-newline"
                label="Queue long-action entry"
                onPress={() =>
                  queue.set([
                    {
                      id: 'nl',
                      message: 'Host archived nine photos',
                      actionLabel: 'Restore all archived photos',
                      actionOnNewLine: true,
                      withDismissAction: true,
                      duration: 60000,
                    },
                  ])}
              />
              <Trigger id="sh-clear" label="Clear queue" onPress={() => queue.set([])} />
            </View>
          </View>

          {/* ── Resolver probes (evidence boundary — see the header): the
              container/message/action/icon rows and the action/icon
              state-layer colors at full alpha. */}
          <View style={{ flexDirection: 'column', rowGap: 4 }}>
          </View>

          <View style={{ height: 40 }} />
        </View>
      </Scroll>

      {/* The snackbar surfaces, root-hosted (header note): absolute bottom
          anchoring against the app root. */}
      <Snackbar
        open={basicOpen()}
        message="Photo archived"
        actionLabel="Undo"
        duration="short"
        onAction={() => actionCount.update(n => n + 1)}
        onDismiss={() => {
          dismissCount.update(n => n + 1)
          basicOpen.set(false)
        }}
        testID="sb-basic"
      />
      <Snackbar
        open={timedOpen()}
        message="Saved in Vacation album"
        duration={300}
        onDismiss={() => {
          dismissCount.update(n => n + 1)
          timedOpen.set(false)
        }}
        testID="sb-timed"
      />
      <Snackbar
        open={indefOpen()}
        message="Draft saved"
        actionLabel="Keep"
        duration="indefinite"
        onAction={() => actionCount.update(n => n + 1)}
        onDismiss={() => indefOpen.set(false)}
        testID="sb-indef"
      />
      <Snackbar
        open={dismissOpen()}
        message="Dismiss me with the close button"
        withDismissAction
        duration="indefinite"
        onDismiss={() => {
          dismissCount.update(n => n + 1)
          dismissOpen.set(false)
        }}
        testID="sb-dismiss"
      />
      <Snackbar
        open={escOpen()}
        message="Press Escape"
        duration="indefinite"
        onDismiss={() => {
          dismissCount.update(n => n + 1)
          escOpen.set(false)
        }}
        testID="sb-esc"
      />

      <snackbarApp.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          snackbar: {
            action: {
              hover: {
                labelText: { color: ACTION_HOVER_COLOR },
              },
              focus: {
                labelText: { color: ACTION_FOCUS_COLOR },
              },
              pressed: {
                labelText: { color: ACTION_PRESSED_COLOR },
              },
            },
            icon: {
              focus: {
                icon: { color: ICON_FOCUS_COLOR },
              },
            },
          },
        }}
      >
        <Snackbar
          open={overrideOpen()}
          message="Per-state action rows"
          actionLabel="Override"
          withDismissAction
          duration="indefinite"
          onAction={() => actionCount.update(n => n + 1)}
          onDismiss={() => overrideOpen.set(false)}
          testID="sb-override"
        />
        <OverrideProbes />
      </snackbarApp.Provider>

      {/* Custom content: the caller's children REPLACE the default body
          inside the spec surface (androidx SnackbarHost's `snackbar` slot). */}
      <Snackbar
        open={newlineOpen()}
        message="Photo archived"
        actionLabel="Restore all archived photos"
        actionOnNewLine
        withDismissAction
        duration="indefinite"
        onAction={() => actionCount.update(n => n + 1)}
        onDismiss={() => {
          dismissCount.update(n => n + 1)
          newlineOpen.set(false)
        }}
        testID="sb-newline"
      />

      <Snackbar
        open={customOpen()}
        duration="indefinite"
        onDismiss={() => customOpen.set(false)}
        testID="sb-custom"
      >
        <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            Upload complete
          </Text>
          <View
            role="button"
            testID="sb-custom-undo"
            onPress={() => customOpen.set(false)}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              Undo
            </Text>
          </View>
        </View>
      </Snackbar>

      <SnackbarHost
        queue={queue()}
        onDismiss={hostDismiss}
        onAction={hostAction}
        testID="sh-host"
      />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SnackbarDemoApp />
  </BaselineTheme>
))
