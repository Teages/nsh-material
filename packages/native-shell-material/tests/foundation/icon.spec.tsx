/**
 * Icon tests: built-in names go through `name`, Iconify content (an SVG
 * document or an Iconify JSON icon object) through `icon`, and component icon
 * slots route either with `iconName()` / `iconData()`.
 *
 * Evidence boundary: headless runs load no images, so these tests see the
 * routing, the generated SVG documents, the mounted sized views and the
 * reactive swap, not the drawn pixels or the tint;
 * `nsh test packages/native-shell-material/tests/fixtures/icon.tsx --target macos` with a screenshot
 * step is the visual check.
 */

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import { iconData, iconifySvg, iconName, isIconifyIcon, isIconSource, isIconSvg } from '../../src'

const HOME_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M4 21V9l8-6l8 6v12h-6v-7h-4v7z"/></svg>'
const HOME_BODY = '<path fill="currentColor" d="M4 21V9l8-6l8 6v12h-6v-7h-4v7z"/>'
const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox='

describe('slot routing', () => {
  test('an SVG document is content, leading whitespace included', () => {
    expect(isIconSvg(HOME_SVG)).toBe(true)
    expect(isIconSvg(`\n  ${HOME_SVG}`)).toBe(true)
    expect(iconData(HOME_SVG)).toBe(HOME_SVG)
    expect(iconName(HOME_SVG)).toBe(undefined)
  })

  test('an Iconify icon object is content', () => {
    const icon = { body: HOME_BODY, width: 24, height: 24 }
    expect(isIconifyIcon(icon)).toBe(true)
    expect(isIconSource(icon)).toBe(true)
    expect(iconData(icon)).toBe(icon)
    expect(iconName(icon)).toBe(undefined)
  })

  test('a built-in name is a name', () => {
    expect(iconName('home')).toBe('home')
    expect(iconData('home')).toBe(undefined)
    expect(isIconSvg('<path d="M0 0"/>')).toBe(false)
  })

  test('elements and other objects stay the caller\'s', () => {
    expect(isIconSource({ width: 24 })).toBe(false)
    expect(isIconSource(null)).toBe(false)
    expect(isIconSource(() => null)).toBe(false)
    expect(iconData({ body: 3 })).toBe(undefined)
  })
})

describe('iconifySvg', () => {
  test('uses the icon box as the viewBox', () => {
    expect(iconifySvg({ body: HOME_BODY, width: 24, height: 24 }))
      .toBe(`${SVG_OPEN}"0 0 24 24">${HOME_BODY}</svg>`)
  })

  test('falls back to Iconify\'s 16×16 box at 0,0', () => {
    expect(iconifySvg({ body: HOME_BODY }))
      .toBe(`${SVG_OPEN}"0 0 16 16">${HOME_BODY}</svg>`)
  })

  test('keeps an offset box', () => {
    expect(iconifySvg({
      body: HOME_BODY,
      left: -2,
      top: 1,
      width: 20,
      height: 22,
    }))
      .toBe(`${SVG_OPEN}"-2 1 20 22">${HOME_BODY}</svg>`)
  })

  test('mirrors with a flip', () => {
    expect(iconifySvg({
      body: HOME_BODY,
      width: 24,
      height: 24,
      hFlip: true,
    }))
      .toBe(`${SVG_OPEN}"0 0 24 24"><g transform="translate(24 0) scale(-1 1)">${HOME_BODY}</g></svg>`)
    expect(iconifySvg({
      body: HOME_BODY,
      width: 24,
      height: 24,
      vFlip: true,
    }))
      .toBe(`${SVG_OPEN}"0 0 24 24"><g transform="translate(0 24) scale(1 -1)">${HOME_BODY}</g></svg>`)
  })

  test('turns by quarters, swapping a non-square box', () => {
    expect(iconifySvg({
      body: HOME_BODY,
      width: 20,
      height: 10,
      rotate: 1,
    }))
      .toBe(`${SVG_OPEN}"0 0 10 20"><g transform="rotate(90 5 5)">${HOME_BODY}</g></svg>`)
    expect(iconifySvg({
      body: HOME_BODY,
      width: 24,
      height: 24,
      rotate: 2,
    }))
      .toBe(`${SVG_OPEN}"0 0 24 24"><g transform="rotate(180 12 12)">${HOME_BODY}</g></svg>`)
    expect(iconifySvg({
      body: HOME_BODY,
      width: 24,
      height: 24,
      rotate: -1,
    }))
      .toBe(`${SVG_OPEN}"0 0 24 24"><g transform="rotate(-90 12 12)">${HOME_BODY}</g></svg>`)
  })

  test('both flips are a half turn', () => {
    expect(iconifySvg({
      body: HOME_BODY,
      width: 24,
      height: 24,
      hFlip: true,
      vFlip: true,
    }))
      .toBe(`${SVG_OPEN}"0 0 24 24"><g transform="rotate(180 12 12)">${HOME_BODY}</g></svg>`)
  })

  // Expected strings are @iconify/utils' iconToSVG output for the same input.
  test('turns after flipping, as Iconify composes them', () => {
    expect(iconifySvg({
      body: HOME_BODY,
      width: 24,
      height: 24,
      rotate: 1,
      hFlip: true,
    }))
      .toBe(`${SVG_OPEN}"0 0 24 24"><g transform="rotate(90 12 12) translate(24 0) scale(-1 1)">${HOME_BODY}</g></svg>`)
    expect(iconifySvg({
      body: HOME_BODY,
      left: 2,
      top: 4,
      width: 20,
      height: 10,
      rotate: 3,
      vFlip: true,
    }))
      .toBe(`${SVG_OPEN}"0 0 10 20"><g transform="rotate(-90 10 10) translate(-2 14) scale(1 -1)">${HOME_BODY}</g></svg>`)
  })
})

test('built-in and content icons mount side by side', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/icon.tsx', { clock: {} })
  for (const id of [
    'icon-builtin',
    'icon-svg',
    'icon-svg-colored',
    'icon-svg-multicolor',
    'icon-object',
    'icon-object-turned',
    'icon-swap',
  ]) {
    expect(app.shows(`id:${id}`)).toBe(true)
  }
})

test('one slot swaps between a built-in name and content', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/icon.tsx', { clock: {} })
  expect(app.texts()).toContain('builtin')
  await app.press('role:button[Swap]')
  expect(app.texts()).toContain('content')
  expect(app.shows('id:icon-swap')).toBe(true)
  await app.press('role:button[Swap]')
  expect(app.texts()).toContain('builtin')
  expect(app.shows('id:icon-swap')).toBe(true)
})

test('component icon slots take both content forms', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/icon.tsx', { clock: {} })
  expect(app.shows('role:button[Home]')).toBe(true)
  expect(app.shows('role:button[Object]')).toBe(true)
})

test('a content icon never becomes the accessible name', async () => {
  const app = await open('./packages/native-shell-material/tests/fixtures/icon.tsx', { clock: {} })
  expect(app.shows('label:action')).toBe(true)
  expect(app.shows('label:edit')).toBe(true)
  expect(app.shows('label:/<svg/')).toBe(false)
})
