// Builds what the docs embed: one bundle per playground and the shared nsh
// runtime the player page loads them with.
//
//   node docs/.vitepress/play.mjs        (pnpm -C docs play:build)
//
// The runtime is linked for every playground (`nsh package --target web` of a
// generated entry that imports them all), so it holds each native export a
// bundle imports; the script checks that against the bundles before copying.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const playgrounds = join(root, 'playgrounds')
const out = join(root, 'docs/public/play')

function nsh(args, cwd = root) {
  const run = spawnSync('nsh', args, { cwd, encoding: 'utf8' })
  if (run.status !== 0)
    throw new Error(`nsh ${args.join(' ')} failed:\n${run.stderr}${run.stdout}`)
  return run.stdout
}

/** The directories under `playgrounds/` that have an entry. */
const ids = readdirSync(playgrounds, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(playgrounds, entry.name, 'App.tsx')))
  .map(entry => entry.name)
  .sort()
if (ids.length === 0)
  throw new Error('no playground has an App.tsx')

const tmp = join(tmpdir(), `nsh-play-${process.pid}`)
rmSync(tmp, { recursive: true, force: true })
mkdirSync(tmp, { recursive: true })

try {
  // VitePress imports `playgrounds/registry`, whose tsconfig extends the
  // nsh-generated `playgrounds/.nsh/tsconfig.json`; generate it on fresh checkouts.
  if (!existsSync(join(playgrounds, '.nsh', 'tsconfig.json')))
    nsh(['check', playgrounds])

  // The link root: an entry that imports every playground's entry module, so
  // the packaged runtime holds every native export their bundles import.
  const linkRoot = join(playgrounds, 'kit', 'link-root.tsx')
  // Each entry mounts at import, so every module a playground reaches stays
  // reachable and is not shaken out of the link root's bundle.
  writeFileSync(linkRoot, `${ids.map(id => `import '../${id}/App'`).join('\n')}\n`)
  let site
  try {
    // The link root is no app of its own: the flags give the package its identity.
    nsh([
      'package',
      linkRoot,
      '--target',
      'web',
      '--id',
      'com.example.nshmaterial.runtime',
      '--name',
      'nsh-material-runtime',
      '-o',
      join(tmp, 'site'),
    ])
    site = join(tmp, 'site', readdirSync(join(tmp, 'site'))[0])
  }
  finally {
    rmSync(linkRoot, { force: true })
  }

  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  // The DOM runtime (one ES module and the modules it imports by relative URL)
  // and the engine; the page's own files stay behind.
  const files = readdirSync(site)
  const runtimeJs = files.find(file => /^nsh\.[\da-f]{10}\.js$/.test(file))
  const runtimeWasm = files.find(file => /^nsh\.[\da-f]{10}\.wasm$/.test(file))
  if (!runtimeJs || !runtimeWasm)
    throw new Error(`no linked runtime in ${site}`)
  cpSync(join(site, runtimeJs), join(out, 'nsh.js'))
  cpSync(join(site, runtimeWasm), join(out, 'nsh.wasm'))
  for (const file of files.filter(file => /^(?:browser\.[\da-f]{10}|facades)$/.test(file)))
    cpSync(join(site, file), join(out, file), { recursive: true })
  cpSync(new URL('./player.html', import.meta.url), join(out, 'index.html'))

  const page = readFileSync(join(site, 'index.html'), 'utf8')
  const nativeExports = JSON.parse(/id="nsh-app">([^<]+)</.exec(page)[1]).nativeExports
  for (const id of ids) {
    const built = join(tmp, id)
    nsh([
      'build',
      '--release',
      '-o',
      built,
      join(playgrounds, id, 'App.tsx'),
    ])
    const bundle = readFileSync(join(built, 'bundle.js'), 'utf8')
    for (const match of bundle.matchAll(/import\{([^}]*)\}from"(nsh[^"]*)"/g)) {
      const names = match[1]
      const module = match[2]
      // The `nsh:` modules (`nsh:rt`, `nsh:hot`) are the runtime's own, mapped by
      // its loader rather than listed among the package's native exports.
      if (module.startsWith('nsh:'))
        continue
      const missing = names.split(',').map(name => name.trim().split(/\s+as\s+/)[0]).filter(name => !nativeExports[module]?.includes(name))
      if (missing.length > 0)
        throw new Error(`${id}: the runtime lacks ${module} exports ${missing.join(', ')}`)
    }
    writeFileSync(join(out, `${id}.js`), bundle)
    // What the playgrounds grant (`nsh.json` `capabilities`): the player runs each bundle under it.
    cpSync(join(built, 'capabilities.json'), join(out, 'capabilities.json'))
  }
  // What the docs embed: a page lists an entry's playground only once it is built.
  const generated = join(root, 'docs/.vitepress/generated')
  mkdirSync(generated, { recursive: true })
  writeFileSync(join(generated, 'apps.json'), `${JSON.stringify({ apps: ids }, null, 2)}\n`)
  process.stdout.write(`play: ${ids.length} playgrounds and their runtime in docs/public/play\n`)
}
finally {
  rmSync(tmp, { recursive: true, force: true })
}
