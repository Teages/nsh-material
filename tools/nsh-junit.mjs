// Runs one nsh test file through the real nsh engine and returns its results.
// `nsh test` is the only supported way to host the native engine, so Vitest
// workers shell out to it; the JUnit report is the machine-readable contract.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': '\'',
  '&#10;': '\n',
  '&#9;': '\t',
  '&#13;': '\r',
}

function decode(text) {
  return text.replace(/&(?:amp|lt|gt|quot|apos|#10|#9|#13);/g, m => ENTITIES[m] ?? m)
}

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}="([^"]*)"`))
  return m
    ? decode(m[1])
    : undefined
}

/** Parses `nsh test --junit` output into one plain record per test. */
export function parseJUnit(xml) {
  const tests = []
  const fileErrors = []
  const testcase = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g
  for (const [, attrs, body = ''] of xml.matchAll(testcase)) {
    const name = attr(attrs, 'name') ?? '(unnamed)'
    const time = Number(attr(attrs, 'time') ?? 0) * 1000
    const failure = body.match(/<failure\b([^>]*)>([\s\S]*?)<\/failure>/)
    const error = body.match(/<error\b([^>]*)>([\s\S]*?)<\/error>/)
    const skipped = /<skipped\b[^>]*\/>/.exec(body)
    if (failure) {
      tests.push({
        name,
        status: 'failed',
        time,
        message: attr(failure[1], 'message') ?? 'nsh test failed',
        detail: decode(failure[2] ?? '').trim(),
      })
    }
    else if (error) {
      const detail = decode(error[2] ?? '').trim()
      tests.push({
        name,
        status: 'failed',
        time,
        message: attr(error[1], 'message') ?? detail,
        detail,
      })
      fileErrors.push({ name, message: attr(error[1], 'message') ?? detail })
    }
    else if (skipped) {
      const todo = /message="todo"/.test(skipped[0])
      tests.push({
        name,
        status: todo ? 'todo' : 'skipped',
        time,
      })
    }
    else {
      tests.push({ name, status: 'passed', time })
    }
  }
  return { tests, fileErrors }
}

function run(command, args, cwd, timeout) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    const guard = setTimeout(() => {
      stderr += `\nnsh test exceeded ${timeout}ms; killed`
      child.kill('SIGKILL')
    }, timeout)
    child.stdout.on('data', d => (stdout += d))
    child.stderr.on('data', d => (stderr += d))
    child.on('error', (error) => {
      clearTimeout(guard)
      resolve({ code: -1, stdout, stderr: `${stderr}${error.message}` })
    })
    child.on('close', (code) => {
      clearTimeout(guard)
      resolve({ code, stdout, stderr })
    })
  })
}

/**
 * @param {string} file Absolute path of the `*.test.tsx` / `*.test.ts` file.
 * @param {{ cwd?: string, nsh?: string }} [options]
 */
export async function runNshFile(file, options = {}) {
  const cwd = options.cwd ?? process.cwd()
  const nsh = options.nsh ?? process.env.NSH_BIN ?? 'nsh'
  const timeout = options.timeout ?? 600_000
  const dir = await mkdtemp(join(tmpdir(), 'nsh-vitest-'))
  const junit = join(dir, 'report.xml')
  try {
    const started = Date.now()
    const { code, stdout, stderr } = await run(nsh, ['test', '--junit', junit, file], cwd, timeout)
    const elapsed = Date.now() - started
    let xml = ''
    try {
      xml = await readFile(junit, 'utf8')
    }
    catch {}
    if (!xml) {
      return {
        tests: [
          {
            name: file,
            status: 'failed',
            time: elapsed,
            message: `\`nsh test\` exited ${code} without a JUnit report`,
            detail: [stdout, stderr].filter(Boolean).join('\n').trim(),
          },
        ],
        fileErrors: [
          { name: file, message: `nsh test exited ${code}` },
        ],
        exitCode: code,
      }
    }
    const parsed = parseJUnit(xml)
    return {
      ...parsed,
      exitCode: code,
      stdout,
      stderr,
    }
  }
  finally {
    await rm(dir, { recursive: true, force: true })
  }
}
