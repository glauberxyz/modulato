// Shared token-file operations: the writeback middleware and @modulato/mcp
// both go through here, so a human in the overlay and an agent over MCP are
// editing files with identical semantics.
import fs from 'node:fs'
import path from 'node:path'
import { generateCode, parseModule } from 'magicast'

/**
 * Where a site-wide token module lives: `tokens/<name>.ts`, or the legacy
 * `<name>.ts` at the root, or nowhere. Returns a root-relative id — the same
 * string the registry keys the live object under and this file writes back to.
 */
function singleton(root, name) {
  if (fs.existsSync(path.join(root, 'tokens', `${name}.ts`))) return `/tokens/${name}.ts`
  if (fs.existsSync(path.join(root, `${name}.ts`))) return `/${name}.ts`
  return null
}

/**
 * Root-relative ids of every token module in the project (registry keys).
 *
 * A token module is a file whose default export is plain data: `motion.ts`
 * and `*.motion.ts` (motion tokens, per page and per transition), and the
 * site-wide `tokens/type.ts` (the type system), `tokens/color.ts` (the
 * palette) and `tokens/motion.ts` (the shell). Same shape, same AST-preserving
 * writeback — the only difference is which registry the running page keeps
 * them in.
 */
export function scanMotionFiles(root) {
  const files = []
  for (const name of ['motion', 'type', 'color']) {
    const file = singleton(root, name)
    if (file) files.push(file)
  }
  const walk = (dir, prefix) => {
    if (!fs.existsSync(dir)) return
    for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (dirent.isDirectory()) {
        walk(path.join(dir, dirent.name), `${prefix}/${dirent.name}`)
      } else if (dirent.name === 'motion.ts' || dirent.name.endsWith('.motion.ts')) {
        files.push(`${prefix}/${dirent.name}`)
      }
    }
  }
  walk(path.join(root, 'pages'), '/pages')
  walk(path.join(root, 'transitions'), '/transitions')
  return files
}

function validateTokenPath(normRoot, abs, file) {
  const base = path.basename(abs)
  if (!abs.startsWith(normRoot + path.sep))
    throw new Error(`not a token module in this project: ${file}`)
  const rel = path.relative(normRoot, abs).split(path.sep)
  if (rel.some((seg) => seg.toLowerCase() === 'node_modules' || seg.startsWith('.')))
    throw new Error(`not a token module in this project: ${file}`)
  // type.ts and color.ts are the SITE-WIDE ones only: a stray pages/x/type.ts
  // is not a token module, and writing to it would be writing to a file
  // nothing reads. Both spellings count — `tokens/` and the legacy root.
  const isSiteSingleton =
    (base === 'type.ts' || base === 'color.ts') &&
    (abs === path.join(normRoot, 'tokens', base) || abs === path.join(normRoot, base))
  // motion.ts / *.motion.ts live only at the site root/tokens or under pages/ / transitions/.
  const isMotionFile =
    (base === 'motion.ts' || base.endsWith('.motion.ts')) &&
    (abs === path.join(normRoot, 'tokens', 'motion.ts') ||
      abs === path.join(normRoot, 'motion.ts') ||
      rel[0] === 'pages' ||
      rel[0] === 'transitions')
  if (!(isMotionFile || isSiteSingleton))
    throw new Error(`not a token module in this project: ${file}`)
}

/** Validate a root-relative token-module id and return its real absolute path. */
export function resolveMotionFile(root, file) {
  if (typeof file !== 'string') throw new Error('file must be a string')
  const normRoot = path.resolve(root)
  const abs = path.resolve(normRoot, `.${path.sep}${file.replace(/^[/\\]+/, '')}`)
  validateTokenPath(normRoot, abs, file)
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile())
    throw new Error(`not a token module in this project: ${file}`)
  const realRoot = fs.realpathSync(normRoot)
  const realAbs = fs.realpathSync(abs)
  // Re-validate after symlink resolution so a symlink at a valid token path
  // pointing to `.env`, `node_modules/`, or another file cannot bypass checks.
  validateTokenPath(realRoot, realAbs, file)
  return realAbs
}

/** Write `content` to `filePath` atomically via a temp file in the same dir. */
function writeFileAtomic(filePath, content) {
  const tmp = `${filePath}.modulato-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`
  try {
    fs.writeFileSync(tmp, content)
    fs.renameSync(tmp, filePath)
  } catch (error) {
    try {
      fs.rmSync(tmp, { force: true })
    } catch {}
    throw error
  }
}


/**
 * The file's own indentation, for recast's printer.
 *
 * Not cosmetic. Recast patches the source surgically only while a node prints
 * back to what it read; when it has to REPRINT one — which adding a key to an
 * object forces — it uses the printer's own `tabWidth`, and that defaults to
 * 4. Against a 2-space file the result is every line of the enclosing object
 * reindented, so one saved slider arrives as a 150-line diff and a review that
 * cannot see what changed. Handing recast the file's real width keeps the
 * write to the lines that actually moved.
 *
 * The smallest indent used by at least two lines: a lone 1- or 3-space
 * continuation should not be mistaken for the step. JSDoc continuation lines
 * (` * …`) are skipped for the same reason — they sit one space in by
 * convention and have nothing to do with the code's indentation.
 */
function detectFormat(source) {
  const counts = new Map()
  let tabbed = 0
  let indented = 0
  for (const line of source.split('\n')) {
    const match = /^([ \t]+)\S/.exec(line)
    if (!match) continue
    indented += 1
    if (match[1].includes('\t')) {
      tabbed += 1
      continue
    }
    if (/^\s*\*/.test(line)) continue
    counts.set(match[1].length, (counts.get(match[1].length) ?? 0) + 1)
  }
  if (tabbed > indented / 2) return { useTabs: true, tabWidth: 2 }
  const width = [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .map(([w]) => w)
    .sort((a, b) => a - b)[0]
  return { useTabs: false, tabWidth: width ?? 2 }
}

function unwrap(mod) {
  let target = mod.exports.default
  if (target && target.$type === 'function-call') target = target.$args[0]
  if (!target)
    throw new Error(
      'no default-exported motion({...}), typography({...}) or colors({...}) found',
    )
  return target
}

/**
 * Evaluate a literal token AST to plain data. Handles what tokens-are-data
 * allows: objects, arrays, strings, numbers (incl. negative), booleans.
 * Anything computed evaluates to undefined and is dropped.
 */
function evalLiteral(node) {
  if (!node) return undefined
  switch (node.type) {
    case 'ObjectExpression': {
      const out = {}
      for (const prop of node.properties) {
        if (prop.type !== 'ObjectProperty' && prop.type !== 'Property') continue
        if (prop.computed) continue
        const key =
          prop.key.type === 'Identifier' ? prop.key.name : String(prop.key.value)
        const value = evalLiteral(prop.value)
        if (value !== undefined) out[key] = value
      }
      return out
    }
    case 'ArrayExpression':
      return node.elements.map((el) => evalLiteral(el))
    case 'StringLiteral':
    case 'NumericLiteral':
    case 'BooleanLiteral':
    case 'Literal':
      return node.value
    case 'UnaryExpression': {
      const inner = evalLiteral(node.argument)
      if (typeof inner !== 'number') return undefined
      return node.operator === '-' ? -inner : node.operator === '+' ? inner : undefined
    }
    default:
      return undefined
  }
}


/** A CSS custom-property name, without the leading dashes. */
const VALID_NAME = /^[a-zA-Z_][a-zA-Z0-9_-]*$/
// A token path walks a magicast proxy: `__proto__` reaches Object.prototype,
// and `$ast`/`$type`/`__magicast_proxy`/`toJSON` expose raw Recast AST nodes
// whose mutation would emit arbitrary code into token modules.
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toJSON'])
const isSafeTokenKey = (key) =>
  typeof key === 'string' &&
  key.length > 0 &&
  !UNSAFE_KEYS.has(key) &&
  !(key in Object.prototype) &&
  !key.startsWith('$') &&
  !key.startsWith('__magicast')

/** `text` with comment contents blanked to spaces, so offsets still line up. */
function blankComments(text) {
  let out = ''
  for (let i = 0; i < text.length; ) {
    const c = text[i]
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1
      while (j < text.length && text[j] !== c) j += text[j] === '\\' ? 2 : 1
      out += text.slice(i, j + 1)
      i = j + 1
    } else if (c === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i)
      const j = end === -1 ? text.length : end
      out += ' '.repeat(j - i)
      i = j
    } else if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      const j = end === -1 ? text.length : end + 2
      out += text.slice(i, j).replace(/[^\n]/g, ' ')
      i = j
    } else {
      out += c
      i += 1
    }
  }
  return out
}

/** Files a `var(--name)` could plausibly appear in. */
const STYLESHEETS = new Set(['.scss', '.css', '.sass'])
const REFERENCING = new Set(['.scss', '.css', '.sass', '.ts', '.tsx', '.js', '.jsx'])

function walkProject(dir, realRoot, out = []) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name.toLowerCase() === 'node_modules') continue
    if (entry.isSymbolicLink()) continue
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'dist' || entry.name === 'build') continue
      walkProject(abs, realRoot, out)
    } else if (entry.isFile() && REFERENCING.has(path.extname(entry.name))) {
      try {
        const real = fs.realpathSync(abs)
        if (real.startsWith(realRoot + path.sep)) out.push(real)
      } catch {
        /* unreadable or broken path — skip */
      }
    }
  }
  return out
}

/**
 * Rename a color token — the key in color.ts AND every reference to it.
 *
 * This is the largest-blast-radius thing the overlay does, and it exists
 * because the alternative is worse. Renaming only the declaration leaves every
 * `var(--old)` in the project pointing at a property nobody declares any more:
 * `var()` on an undeclared name is not an error, it is a silent fallback, so
 * the color simply stops applying with nothing to say why. In the demo,
 * `--muted` is referenced 26 times.
 *
 * Two rewrites per file, because a custom property appears two ways: as a
 * READ (`var(--old)`) and as a DECLARATION (`--old:`, e.g. a `.is-dark` block
 * overriding it). Missing the second would leave a dead override behind.
 *
 * `(?![\w-])` rather than `\b` for the boundary: `\b` sits happily between
 * `d` and `-`, so renaming `muted` would also rewrite `--muted-strong`.
 *
 * Returns what it touched, so the overlay can show the blast radius rather
 * than claim a quiet success.
 */
export function renameColor(root, from, to) {
  if (typeof from !== 'string' || typeof to !== 'string')
    throw new Error('from and to must be strings')
  const oldName = from.replace(/^--/, '')
  const newName = to.replace(/^--/, '')
  if (
    !VALID_NAME.test(oldName) ||
    !VALID_NAME.test(newName) ||
    !isSafeTokenKey(oldName) ||
    !isSafeTokenKey(newName)
  )
    throw new Error(
      `not a usable custom-property name: "${to}" — letters, digits, _ and - only, starting with a letter`,
    )
  if (oldName === newName) return { renamed: 0, files: [] }

  const normRoot = path.resolve(root)
  const colorFile = singleton(normRoot, 'color')
  if (!colorFile) throw new Error('no color.ts in this project')
  const abs = resolveMotionFile(normRoot, colorFile)
  const source = fs.readFileSync(abs, 'utf8')

  // Locate the key span via the Babel AST (through magicast) rather than regex
  // slicing, so comments between key and `:` or string values containing
  // `name:` can never corrupt or silently skip the rename.
  const mod = parseModule(source)
  const target = unwrap(mod)
  const ast = target?.$ast
  if (!ast || ast.type !== 'ObjectExpression')
    throw new Error('no colors({...}) object literal in color.ts')

  let targetKeyNode = null
  for (const prop of ast.properties) {
    if (prop.type !== 'ObjectProperty' && prop.type !== 'Property') continue
    if (prop.computed) continue
    const keyName =
      prop.key.type === 'Identifier'
        ? prop.key.name
        : prop.key.type === 'StringLiteral' || prop.key.type === 'Literal'
          ? String(prop.key.value)
          : null
    if (keyName === newName)
      throw new Error(`color.ts already has a color named "${newName}"`)
    if (keyName === oldName && !targetKeyNode) targetKeyNode = prop.key
  }
  if (
    !targetKeyNode ||
    typeof targetKeyNode.start !== 'number' ||
    typeof targetKeyNode.end !== 'number'
  )
    throw new Error(`no color named "${oldName}" in color.ts`)

  // Quote the new key only when it needs it — a dashed name is not an
  // identifier, and an unquoted one would be a syntax error.
  const canBeBare = VALID_NAME.test(newName) && !newName.includes('-')
  const keyText = canBeBare ? newName : `'${newName}'`
  const colorSourceWithKey =
    source.slice(0, targetKeyNode.start) + keyText + source.slice(targetKeyNode.end)

  const readRe = new RegExp(`(var\\(\\s*--)${oldName}(?![\\w-])`, 'g')
  // Require a declaration-start boundary before `--` and reject `::`
  // pseudo-elements so BEM selectors like `.btn--muted:hover` or
  // `.card--muted::after` are never corrupted.
  const cssDeclRe = new RegExp(`(^|[\\s{;(])(--)${oldName}(?![\\w-])(\\s*:(?!:))`, 'gm')
  // In JS/TS, only quoted custom-property keys (`'--ink': ...`) are CSS
  // declarations — bare `--ink :` could be a decrement inside a ternary.
  const jsDeclRe = new RegExp(`((['"])--)${oldName}(\\2\\s*:)`, 'g')
  const realRoot = fs.realpathSync(normRoot)

  // Compute every rewrite in memory before mutating disk so a read error
  // partway through never leaves color.ts and referencing files out of sync.
  const pendingWrites = new Map()
  const files = []
  let renamed = 0
  // color.ts itself is walked too (starting from its renamed-key text): an
  // alias like `rule: 'var(--muted)'` is a read like any other.
  for (const file of walkProject(normRoot, realRoot)) {
    const text = file === abs ? colorSourceWithKey : fs.readFileSync(file, 'utf8')
    let hits = 0
    const isStyle = STYLESHEETS.has(path.extname(file))
    const next = text
      .replace(readRe, (...m) => ((hits += 1), `${m[1]}${newName}`))
      .replace(isStyle ? cssDeclRe : jsDeclRe, (...m) =>
        isStyle
          ? ((hits += 1), `${m[1]}${m[2]}${newName}${m[3]}`)
          : ((hits += 1), `${m[1]}${newName}${m[3]}`),
      )
    if (file === abs) pendingWrites.set(abs, next)
    if (!hits) continue
    pendingWrites.set(file, next)
    files.push({ file: `/${path.relative(realRoot, file).split(path.sep).join('/')}`, hits })
    renamed += hits
  }
  if (!pendingWrites.has(abs)) pendingWrites.set(abs, colorSourceWithKey)

  for (const [file, content] of pendingWrites) writeFileAtomic(file, content)
  return { renamed, files }
}

/** Read a motion.ts's token object from source (no execution). */
export function readTokens(root, file) {
  const abs = resolveMotionFile(root, file)
  const mod = parseModule(fs.readFileSync(abs, 'utf8'))
  const target = unwrap(mod)
  return evalLiteral(target.$ast ?? target)
}

/**
 * Apply `changes` ([{ path: string[], value }]) into a motion.ts with an
 * AST-preserving edit. Returns the dotted paths that were applied. The dev
 * server's HMR merge propagates the new values into the running page.
 */
export function writeTokens(root, file, changes) {
  if (!Array.isArray(changes)) throw new Error('changes must be an array')
  const abs = resolveMotionFile(root, file)
  const source = fs.readFileSync(abs, 'utf8')
  const mod = parseModule(source)
  const target = unwrap(mod)

  const applied = []
  for (const change of changes) {
    const { path: tokenPath, value } = change ?? {}
    if (
      !Array.isArray(tokenPath) ||
      !tokenPath.length ||
      !tokenPath.every(isSafeTokenKey) ||
      !['number', 'string', 'boolean'].includes(typeof value) ||
      (typeof value === 'number' && !Number.isFinite(value))
    )
      continue
    // Missing intermediate objects are CREATED. The one caller that needs it
    // is a per-selector typography override — `overrides['.home__headline']`
    // is a key nobody wrote yet, and refusing it would mean Tweak could only
    // ever edit values somebody had already typed by hand. The path is fully
    // specified by the request, so nothing is invented here that the caller
    // did not name.
    let node = target
    let ok = Boolean(node && typeof node === 'object' && node.$type === 'object')
    for (const key of tokenPath.slice(0, -1)) {
      if (!ok) break
      if (node[key] === undefined) node[key] = {}
      node = node[key]
      // Every hop must stay on a magicast object proxy — never a raw AST node,
      // array, or primitive value.
      if (!node || typeof node !== 'object' || node.$type !== 'object') {
        ok = false
        break
      }
    }
    if (!ok) continue
    node[tokenPath[tokenPath.length - 1]] = value
    applied.push(tokenPath.join('.'))
  }

  if (!applied.length) return applied
  const { code } = generateCode(mod, { format: detectFormat(source) })
  // Recast drops a trailing newline when it reprints; a file that had one
  // keeps it, so a save never shows up as a spurious no-newline-at-EOF.
  writeFileAtomic(abs, source.endsWith('\n') && !code.endsWith('\n') ? `${code}\n` : code)
  return applied
}
