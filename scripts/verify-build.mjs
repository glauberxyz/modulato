#!/usr/bin/env node
// Build the demo with a probe page and check what each side of the build got.
//
// Exists for the platform matrix in check.yml. On Windows, Vite hands the
// plugin forward-slash ids while `path.resolve` answers with backslashes, and
// every `id.startsWith(pagesDir)` silently failed: a page's server.ts shipped
// to the BROWSER as written, and its styles.scss was never injected. The build
// still succeeded, which is why it needs a check that reads the output.
//
// Adds pages/ci-probe/ to the demo, builds, asserts, and removes the probe
// again whatever happened. Run from the repo root: node scripts/verify-build.mjs
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const demo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../examples/demo')
const probe = path.join(demo, 'pages', 'ci-probe')
const SECRET = 'MODULATO_PROBE_SERVER_ONLY_7f3a'
const STYLE = 'modulato-probe-style-7f3a'

if (fs.existsSync(probe)) {
  console.error(`${probe} already exists — remove it first`)
  process.exit(1)
}

const failures = []
try {
  fs.mkdirSync(probe, { recursive: true })
  fs.writeFileSync(
    path.join(probe, 'server.ts'),
    `import { action } from 'modulato'\n\nexport const probe = action(async () => ({ secret: '${SECRET}' }))\n`,
  )
  // The page imports the action, so the client build has to resolve server.ts
  // — the stub when the plugin recognises it, the real module when it doesn't.
  fs.writeFileSync(
    path.join(probe, 'page.tsx'),
    `import { probe } from './server'\n\nexport default function CiProbe() {\n  return (\n    <main className="${STYLE}">\n      <form action={probe.url} method="post"><button>probe</button></form>\n    </main>\n  )\n}\n`,
  )
  fs.writeFileSync(path.join(probe, 'styles.scss'), `.${STYLE} {\n  outline: 1px solid red;\n}\n`)

  const build = spawnSync('npx modulato build', { cwd: demo, shell: true, stdio: 'inherit' })
  if (build.status !== 0) throw new Error(`modulato build exited ${build.status}`)

  const read = (dir) => {
    let out = ''
    for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
      if (!entry.isFile() || !/\.(js|mjs|css)$/.test(entry.name)) continue
      out += fs.readFileSync(path.join(entry.parentPath ?? entry.path, entry.name), 'utf8')
    }
    return out
  }
  const client = read(path.join(demo, 'dist', 'client'))
  const server = read(path.join(demo, 'dist', 'server'))

  const expect = (ok, message) => {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`)
    if (!ok) failures.push(message)
  }
  expect(server.includes(SECRET), 'server build contains the action handler')
  expect(!client.includes(SECRET), 'client build does NOT contain the action handler (server.ts stubbed)')
  expect(client.includes('/__modulato/action/ci-probe__probe'), 'client build carries the action URL stub')
  expect(client.includes(STYLE) && /outline:\s*1px solid red/.test(client), "the page's styles.scss is injected into the client CSS")
} catch (error) {
  failures.push(String(error?.message ?? error))
  console.error(error)
} finally {
  fs.rmSync(probe, { recursive: true, force: true })
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed on ${process.platform}`)
  process.exit(1)
}
console.log(`\nbuild output verified on ${process.platform}`)
