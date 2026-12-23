/**
 * Inline SVG icons for the site chrome: Material Symbols paths for navigation,
 * appearance toggle and pager arrows, the site search's glyph, the playground
 * bar's outbound links, plus the site monogram and GitHub mark.
 * The material package ships only internal control glyphs, so chrome icons
 * live here with no icon font or external asset dependency.
 */

function svgString(path: string, viewBox = '0 -960 960 960'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`
}

export const MENU_ICON = svgString(
  'M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z',
)

export const MENU_OPEN_ICON = svgString(
  'M120-240v-80h520v80H120Zm664-40L584-480l200-200 56 56-144 144 144 144-56 56ZM120-440v-80h400v80H120Zm0-200v-80h520v80H120Z',
)

export const SUN_ICON = svgString(
  'M480-360q50 0 85-35t35-85q0-50-35-85t-85-35q-50 0-85 35t-35 85q0 50 35 85t85 35Zm0 80q-83 0-141.5-58.5T280-480q0-83 58.5-141.5T480-680q83 0 141.5 58.5T680-480q0 83-58.5 141.5T480-280ZM200-440H40v-80h160v80Zm720 0H760v-80h160v80ZM440-760v-160h80v160h-80Zm0 720v-160h80v160h-80ZM256-650l-101-97 57-59 96 100-52 56Zm492 496-97-101 53-55 101 97-57 59Zm-98-550 97-101 59 57-100 96-56-52ZM154-212l101-97 55 53-97 101-59-57Z',
)

export const MOON_ICON = svgString(
  'M480-120q-150 0-255-105T120-480q0-150 105-255t255-105q14 0 27.5 1t26.5 3q-41 29-65.5 75.5T444-660q0 90 63 153t153 63q55 0 101-24.5t75-65.5q2 13 3 26.5t1 27.5q0 150-105 255T480-120Z',
)

// Material Symbols `home`: the compact navigation bar's first destination.
export const HOME_ICON = svgString(
  'M240-200h120v-240h240v240h120v-360L480-740 240-560v360Zm-80 80v-480l320-240 320 240v480H520v-240h-80v240H160Z',
)

export const HOME_SELECTED_ICON = svgString(
  'M160-120v-480l320-240 320 240v480H520v-240h-80v240H160Z',
)

const SECTION_ICONS: Record<string, { icon: string, selectedIcon: string }> = {
  // Material Symbols `menu_book` / `book_2`: the written guide, open once selected.
  '/guide': {
    icon: svgString('M560-564v-68q33-14 67.5-21t72.5-7q26 0 51 4t49 10v64q-24-9-48.5-13.5T700-600q-38 0-73 9.5T560-564Zm0 220v-68q33-14 67.5-21t72.5-7q26 0 51 4t49 10v64q-24-9-48.5-13.5T700-380q-38 0-73 9t-67 27Zm0-110v-68q33-14 67.5-21t72.5-7q26 0 51 4t49 10v64q-24-9-48.5-13.5T700-490q-38 0-73 9.5T560-454ZM260-320q47 0 91.5 10.5T440-278v-394q-41-24-87-36t-93-12q-36 0-71.5 7T120-692v396q35-12 69.5-18t70.5-6Zm260 42q44-21 88.5-31.5T700-320q36 0 70.5 6t69.5 18v-396q-33-14-68.5-21t-71.5-7q-47 0-93 12t-87 36v394Zm-40 118q-48-38-104-59t-116-21q-42 0-82.5 11T100-198q-21 11-40.5-1T40-234v-482q0-11 5.5-21T62-752q46-24 96-36t102-12q58 0 113.5 15T480-740q51-30 106.5-45T700-800q52 0 102 12t96 36q11 5 16.5 15t5.5 21v482q0 23-19.5 35t-40.5 1q-37-20-77.5-31T700-240q-60 0-116 21t-104 59ZM280-494Z'),
    selectedIcon: svgString('M300-80q-58 0-99-41t-41-99v-520q0-58 41-99t99-41h420q33 0 56.5 23.5T800-800v501q0 8-6.5 14.5T770-270q-14 7-22 20t-8 30q0 17 8 30.5t22 19.5q14 6 22 16.5t8 22.5v10q0 17-11.5 29T760-80H300Zm60-280q17 0 28.5-11.5T400-400v-360q0-17-11.5-28.5T360-800q-17 0-28.5 11.5T320-760v360q0 17 11.5 28.5T360-360Zm-60 200h373q-6-14-9.5-28.5T660-220q0-16 3-31t10-29H300q-26 0-43 17.5T240-220q0 26 17 43t43 17Z'),
  },
  // Material Symbols `layers`: structural foundations and layout primitives.
  '/foundations': {
    icon: svgString('M480-118 120-398l66-50 294 228 294-228 66 50-360 280Zm0-202L120-600l360-280 360 280-360 280Zm0-280Zm0 178 230-178-230-178-230 178 230 178Z'),
    selectedIcon: svgString('M480-118 120-398l66-50 294 228 294-228 66 50-360 280Zm0-202L120-600l360-280 360 280-360 280Z'),
  },
  // Material Symbols `palette`: color, typography, shape, elevation and motion.
  '/styles': {
    icon: svgString('M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 32.5-156t88-127Q256-817 330-848.5T488-880q80 0 151 27.5t124.5 76q53.5 48.5 85 115T880-518q0 115-70 176.5T640-280h-74q-9 0-12.5 5t-3.5 11q0 12 15 34.5t15 51.5q0 50-27.5 74T480-80Zm0-400Zm-220 40q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120-160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm200 0q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120 160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17ZM480-160q9 0 14.5-5t5.5-13q0-14-15-33t-15-57q0-42 29-67t71-25h70q66 0 113-38.5T800-518q0-121-92.5-201.5T488-800q-136 0-232 93t-96 227q0 133 93.5 226.5T480-160Z'),
    selectedIcon: svgString('M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 32.5-156t88-127Q256-817 330-848.5T488-880q80 0 151 27.5t124.5 76q53.5 48.5 85 115T880-518q0 115-70 176.5T640-280h-74q-9 0-12.5 5t-3.5 11q0 12 15 34.5t15 51.5q0 50-27.5 74T480-80ZM260-440q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120-160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm200 0q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120 160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Z'),
  },
  // Material Symbols `widgets`: interactive UI components.
  '/components': {
    icon: svgString('M666-440 440-666l226-226 226 226-226 226Zm-546-80v-320h320v320H120Zm400 400v-320h320v320H520Zm-400 0v-320h320v320H120Zm80-480h160v-160H200v160Zm467 48 113-113-113-113-113 113 113 113Zm-67 352h160v-160H600v160Zm-400 0h160v-160H200v160Zm160-400Zm194-65ZM360-360Zm240 0Z'),
    selectedIcon: svgString('M666-440 440-666l226-226 226 226-226 226Zm-546-80v-320h320v320H120Zm400 400v-320h320v320H520Zm-400 0v-320h320v320H120Z'),
  },
}

/** The Material `search` glyph: the site search's buttons (rail, app bar). */
export const SEARCH_ICON = svgString(
  'M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z',
)

/** The Material `open_in_new` glyph: a link that leaves the site (the standalone playground). */
export const OPEN_IN_NEW_ICON = svgString(
  'M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h280v80H200v560h560v-280h80v280q0 33-23.5 56.5T760-120H200Zm188-212-56-56 372-372H560v-80h280v280h-80v-144L388-332Z',
)

/** The Material `code` glyph: a link to a playground's source. */
export const CODE_ICON = svgString(
  'M320-240 80-480l240-240 57 57-184 184 183 183-56 56Zm320 0-57-57 184-184-183-183 56-56 240 240-240 240Z',
)

const FALLBACK_SECTION_ICON = SECTION_ICONS['/components']

/** The outlined and filled icons for a top-level section path. */
export function sectionIconsFor(normalizedLink: string): { icon: string, selectedIcon: string } {
  return SECTION_ICONS[normalizedLink] ?? FALLBACK_SECTION_ICON
}

// Authentic MD3 Expressive `cookie4Sided` outline (from src/foundation/shape.ts)
// with the folded-material `M` monogram carved out via `fill-rule="evenodd"`,
// matching docs/public/favicon.svg in `currentColor`.
const BRAND_MARK_PATH = 'M60.68 40.31 C66.25 53.18 53.22 66.23 40.35 60.68 L37.55 59.47 C34.01 57.94 29.99 57.95 26.45 59.48 L23.69 60.68 C10.82 66.25 -2.23 53.22 3.32 40.35 L4.53 37.55 C6.06 34.01 6.05 29.99 4.52 26.45 L3.32 23.69 C-2.25 10.82 10.78 -2.23 23.65 3.32 L26.45 4.53 C29.99 6.06 34.01 6.05 37.55 4.52 L40.31 3.32 C53.18 -2.25 66.23 10.78 60.68 23.65 L59.47 26.45 C57.94 29.99 57.95 34.01 59.48 37.55 Z M16 43.5V20.7C16 19.48 16.98 18.5 18.2 18.5H21.7C22.42 18.5 23.1 18.84 23.54 19.41L32 30.2L40.46 19.41C40.9 18.84 41.58 18.5 42.3 18.5H45.8C47.02 18.5 48 19.48 48 20.7V43.5C48 44.6 47.1 45.5 46 45.5H42.8C41.7 45.5 40.8 44.6 40.8 43.5V29.9L33.58 39.25C32.78 40.28 31.22 40.28 30.42 39.25L23.2 29.9V43.5C23.2 44.6 22.3 45.5 21.2 45.5H18C16.9 45.5 16 44.6 16 43.5Z'

export function BrandMark() {
  return (
    <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true">
      <path fill="currentColor" fill-rule="evenodd" d={BRAND_MARK_PATH} />
    </svg>
  )
}

export function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"
      />
    </svg>
  )
}

export function ArrowBackIcon() {
  return (
    <svg viewBox="0 -960 960 960" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="m313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z" />
    </svg>
  )
}

export function ArrowForwardIcon() {
  return (
    <svg viewBox="0 -960 960 960" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M647-440H160v-80h487L423-744l57-56 320 320-320 320-57-56 224-224Z" />
    </svg>
  )
}
