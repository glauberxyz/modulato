#!/usr/bin/env node
// create-modulato — scaffold a Modulato site.
//
//   npm create modulato@latest my-site
//   npx create-modulato my-site [--json]
//
// Non-interactive by design (agents are first-class users): one positional
// argument, no prompts, no side effects beyond writing the directory — no
// git init, no install. Conflicting targets fail before anything is written.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATE = path.join(HERE, 'templates/default')

/** Template files that are dotfiles in a real site (see the copy loop below). */
const DOTFILES = { gitignore: '.gitignore', nvmrc: '.nvmrc' }

const rest = process.argv.slice(2)
const json = rest.includes('--json')
const target = rest.find((a) => !a.startsWith('-'))

function fail(message) {
  if (json) console.log(JSON.stringify({ ok: false, error: message }))
  else console.error(`✖ ${message}`)
  process.exit(1)
}

if (!target) fail('usage: npm create modulato@latest <directory>')
// Allow relative/absolute Windows paths (backslashes, drive prefix) alongside
// POSIX paths, while rejecting shell metacharacters and control bytes.
if (!/^(?:[a-z]:[\\/])?[a-z0-9-_.@/\\]+$/i.test(target))
  fail(`invalid directory name "${target}"`)

const dest = path.resolve(process.cwd(), target)
const name = path
  .basename(dest)
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, '-')
  .replace(/^-+|-+$/g, '') || 'modulato-site'

let destStat = null
try {
  destStat = fs.lstatSync(dest)
} catch (err) {
  if (err?.code !== 'ENOENT') fail(`cannot access ${target}: ${err?.message ?? err}`)
}
if (destStat) {
  if (destStat.isSymbolicLink() || !destStat.isDirectory())
    fail(`${target} exists and is not a directory — nothing was created`)
  if (fs.readdirSync(dest).length > 0)
    fail(`${target} exists and is not empty — nothing was created`)
}

// Copy the template. Dotfiles ship dotless and are renamed on the way out —
// npm rewrites a published `.gitignore` to `.npmignore`, and shipping the
// rest of them the same way keeps one rule instead of a per-file gamble.
const created = []
const walk = (from, to) => {
  fs.mkdirSync(to, { recursive: true })
  for (const dirent of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, dirent.name)
    const outName = DOTFILES[dirent.name] ?? dirent.name
    const out = path.join(to, outName)
    if (dirent.isDirectory()) {
      walk(src, out)
    } else if (dirent.name === 'package.json') {
      const content = fs.readFileSync(src, 'utf8').replace('__NAME__', name)
      fs.writeFileSync(out, content)
      created.push(path.relative(dest, out))
    } else {
      // copyFileSync, not read-as-utf8: templates ship binaries (favicon.ico).
      fs.copyFileSync(src, out)
      created.push(path.relative(dest, out))
    }
  }
}
walk(TEMPLATE, dest)

// Pin the dev domain: portless resolves <name>.localhost from this file,
// independent of later package.json renames or scoped names.
fs.writeFileSync(path.join(dest, 'portless.json'), JSON.stringify({ name }, null, 2) + '\n')
created.push('portless.json')

// The scaffolded project carries the full framework reference.
const reference = path.join(HERE, 'MODULATO.md')
if (fs.existsSync(reference)) {
  fs.copyFileSync(reference, path.join(dest, 'MODULATO.md'))
  created.push('MODULATO.md')
}

const next = [
  `cd ${target}`,
  'npm install',
  `npm run dev        # https://${name}.localhost (portless; Node >= 24 — else: npm run dev:plain)`,
  'npx modulato check # validate after every structural edit',
]

if (json) {
  console.log(JSON.stringify({ ok: true, dir: target, name, files: created.length, next }))
} else {
  console.log(`✓ scaffolded ${target} (${created.length} files)\n`)
  for (const step of next) console.log(`  ${step}`)
  console.log(
    '\nMODULATO.md is the complete reference; CLAUDE.md points agents at it.\nTweak animations live: open the ✦ motion button in dev.',
  )
}
