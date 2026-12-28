import fs from 'node:fs'
import path from 'node:path'

/**
 * Local JSON content: every `<dir>/*.json` becomes a top-level snapshot key
 * named after the file — content/projects.json → content.projects. The
 * simplest adapter, and the reference for writing new ones: an adapter is
 * just `{ name, pull({ root }) => snapshot object }`.
 *
 *   // modulato.config.ts
 *   export default defineConfig({ content: localJson({ dir: 'content' }) })
 */
export function localJson({ dir = 'content' } = {}) {
  return {
    name: 'local-json',
    async pull({ root }) {
      const normRoot = path.resolve(root)
      const base = path.resolve(normRoot, dir)
      if (base !== normRoot && !base.startsWith(normRoot + path.sep))
        throw new Error(`content directory escapes project root: ${dir}`)
      if (!fs.existsSync(base) || !fs.statSync(base).isDirectory())
        throw new Error(`content directory not found: ${dir}/ (looked in ${base})`)
      const realRoot = fs.realpathSync(normRoot)
      const realBase = fs.realpathSync(base)
      if (realBase !== realRoot && !realBase.startsWith(realRoot + path.sep))
        throw new Error(`content directory escapes project root: ${dir}`)

      const snapshot = Object.create(null)
      const entries = fs
        .readdirSync(realBase, { withFileTypes: true })
        .sort((a, b) => a.name.localeCompare(b.name))
      for (const entry of entries) {
        const file = entry.name
        if (file.startsWith('.') || !file.endsWith('.json')) continue
        if (entry.isSymbolicLink() || !entry.isFile()) continue
        const full = path.join(realBase, file)
        const realFile = fs.realpathSync(full)
        if (!realFile.startsWith(realBase + path.sep)) continue
        const key = file.slice(0, -5)
        if (!key) continue
        try {
          snapshot[key] = JSON.parse(fs.readFileSync(realFile, 'utf8'))
        } catch (error) {
          throw new Error(`invalid JSON in ${dir}/${file}: ${error.message}`)
        }
      }
      return snapshot
    },
  }
}
