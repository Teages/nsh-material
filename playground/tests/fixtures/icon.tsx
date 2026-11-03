/**
 * Icon fixture: the built-in Canvas set beside Iconify content.
 *
 * `HOME_SVG` is Iconify's `material-symbols:home` exactly as its API serves
 * it (`/material-symbols/home.svg`: `1em` size, `currentColor` fill);
 * `HOME_ICON` is the same icon as an Iconify JSON icon object, and
 * `ARROW_TURNED` an object exercising `rotate` + `hFlip`. `TWO_TONE_SVG` has
 * fixed fills and no `currentColor`, the shape of a multicolor set's icon.
 * "Swap" flips one slot between a built-in name and content; Buttons and a
 * DockedToolbar take content through their icon slots.
 */

import type { IconifyIcon, IconSource } from '@teages/native-shell-material'

import { Button, DockedToolbar, Icon, iconData, iconName } from '@teages/native-shell-material'
import { mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const HOME_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M4 21V9l8-6l8 6v12h-6v-7h-4v7z"/></svg>'

const HOME_ICON: IconifyIcon = {
  body: '<path fill="currentColor" d="M4 21V9l8-6l8 6v12h-6v-7h-4v7z"/>',
  width: 24,
  height: 24,
}

/** material-symbols:arrow-forward, turned a quarter and mirrored: points up. */
const ARROW_TURNED: IconifyIcon = {
  body: '<path fill="currentColor" d="M16.175 13H4v-2h12.175l-5.6-5.6L12 4l8 8l-8 8l-1.425-1.4z"/>',
  width: 24,
  height: 24,
  rotate: 1,
  hFlip: true,
}

const TWO_TONE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#4285f4"/><circle cx="12" cy="12" r="5" fill="#fbbc05"/></svg>'

function Demo() {
  const swapped = signal(false)
  const swapIcon = (): IconSource => swapped()
    ? HOME_ICON
    : 'star'
  return (
    <View class="flex-row flex-wrap items-center gap-4 p-4 pt-[env(safe-area-inset-top)]">
      <Icon name="home" testID="icon-builtin" />
      <Icon icon={HOME_SVG} size={32} testID="icon-svg" />
      <Icon icon={HOME_SVG} color="#b3261e" testID="icon-svg-colored" />
      <Icon icon={TWO_TONE_SVG} testID="icon-svg-multicolor" />
      <Icon icon={HOME_ICON} size={32} testID="icon-object" />
      <Icon icon={ARROW_TURNED} testID="icon-object-turned" />
      <Icon name={iconName(swapIcon())} icon={iconData(swapIcon())} testID="icon-swap" />
      <Text testID="icon-swap-state">
        {swapped()
          ? 'content'
          : 'builtin'}
      </Text>
      <Button label="Swap" onPress={() => swapped.update(v => !v)} />
      <Button label="Home" icon={HOME_SVG} />
      <Button label="Object" icon={HOME_ICON} />
      <DockedToolbar
        items={[
          { id: 'svg', icon: HOME_SVG },
          { id: 'named', icon: 'edit' },
        ]}
      />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
