// Serve the Vercel Build Output (.vercel/output) locally, the way Vercel
// would: static files first, then the __ssr function as catch-all.
// Build first: VERCEL=1 npm run build
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { pipeline } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(root, '.vercel/output')
const staticDir = path.join(out, 'static')
const { default: handler } = await import(
  pathToFileURL(path.join(out, 'functions/__ssr.func/index.mjs'))
)

const MIME = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

const port = Number(process.env.PORT ?? 4173)
const host = process.env.HOST ?? '127.0.0.1'
const realStaticDir = fs.existsSync(staticDir) ? fs.realpathSync(staticDir) : staticDir
http
  .createServer(async (req, res) => {
    let url
    try {
      const raw = req.url ?? '/'
      const safe = `/${raw.replace(/^[/\\]+/, '')}`
      url = new URL(safe, 'http://localhost')
      if (url.origin !== 'http://localhost') throw new Error('invalid url')
    } catch {
      if (!res.headersSent) res.statusCode = 400
      if (!res.writableEnded) res.end('Bad Request')
      return
    }
    try {
      if (req.method === 'GET' || req.method === 'HEAD') {
        let file = ''
        try {
          file = path.join(staticDir, decodeURIComponent(url.pathname))
        } catch {} // a malformed % escape is the handler's 404, not a crash
        if (file.startsWith(staticDir + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          const realFile = fs.realpathSync(file)
          if (realFile.startsWith(realStaticDir + path.sep)) {
            res.setHeader(
              'content-type',
              MIME[path.extname(realFile).toLowerCase()] ?? 'application/octet-stream',
            )
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            const stream = fs.createReadStream(realFile)
            pipeline(stream, res, (err) => {
              if (!err) return
              if (!res.headersSent) res.statusCode = 500
              if (!res.writableEnded) res.end()
            })
            return
          }
        }
      }
      await handler(req, res)
    } catch (error) {
      console.error('[modulato] preview handler failed', error)
      if (!res.headersSent) res.statusCode = 500
      if (!res.writableEnded) res.end('Internal Server Error')
    }
  })
  .listen(port, host, () => {
    console.log(`vercel-output preview on http://${host}:${port}`)
  })
