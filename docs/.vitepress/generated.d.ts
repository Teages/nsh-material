/**
 * The theme and the route module read what `play.mjs` built (`pnpm
 * play:build`): the ids of the playgrounds that have a bundle. That file is
 * gitignored, so a fresh checkout does not carry it; this ambient module keeps
 * `tsc -p docs/.vitepress` working before the first build. Once the JSON
 * exists, the compiler reads it instead (`resolveJsonModule`).
 */
declare module '*/generated/apps.json' {
  /** The playgrounds that have a bundle under `public/play`. */
  const apps: string[]
  export default { apps }
}
