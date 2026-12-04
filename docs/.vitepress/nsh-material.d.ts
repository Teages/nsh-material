/**
 * The docs theme reads one type from the library's public entry, through the
 * catalog registry (`IconName`). The nsh toolchain generates that module's
 * declarations into `.nsh/types`, which a plain checkout does not carry, so
 * this ambient module keeps `tsc -p docs/.vitepress` working without it.
 */
declare module 'nsh-material' {
  export type IconName = string
}
