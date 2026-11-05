// Ambient declarations for the modules that exist only inside nsh's runtime:
// everything under `src/worker/` is bundled into the app a boot opens, where
// `nsh/test` is the framework's own module. The real declarations are the
// toolchain's generated `.nsh/types` (which this package's bare tsc cannot
// see); keep this surface in sync with what `src/worker/` imports.
declare module 'nsh/test' {
  export function test(name: string, fn: () => void | Promise<void>): void
}
