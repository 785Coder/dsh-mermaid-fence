/**
 * Host half of the Mermaid fence bundle.
 *
 * Serves the pre-bundled Mermaid engine as one immutable, content-revisioned
 * route. The browser half loads it lazily the first time a ```mermaid or
 * ```mmd fence settles, so a page with no diagrams never downloads it.
 *
 * @module dsh-mermaid-fence
 */

import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Route the browser half loads the engine from, relative to the app root. */
export const ENGINE_ROUTE = '/api/mermaid-fence/engine.js'

const ENGINE_GZIP = fileURLToPath(new URL('./vendor/mermaid.js.gz', import.meta.url))
const ENGINE_RAW = fileURLToPath(new URL('./vendor/mermaid.js', import.meta.url))

/** Immutable: the URL names one content, and a rebuild ships a new package version. */
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

/**
 * @typedef {object} MermaidFenceContext
 * @property {object} connection - authenticated fetch registry.
 * @property {(effect: () => () => Promise<void>, label?: string) => void} effect - scoped disposer.
 */

/**
 * Serve the engine bytes, preferring the pre-compressed copy.
 * @param {Request} request - the browser request.
 * @param {() => Uint8Array} gzip - pre-compressed engine bytes.
 * @param {() => Uint8Array} raw - uncompressed engine bytes.
 * @returns {Response} a JavaScript module response for the requested representation.
 */
function serveEngine(request, gzip, raw) {
  const head = request.method === 'HEAD'
  const acceptsGzip = /\bgzip\b/u.test(request.headers.get('accept-encoding') ?? '')

  if (acceptsGzip) {
    const bytes = gzip()
    return new Response(head ? null : bytes, {
      headers: {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Content-Encoding': 'gzip',
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': CACHE_CONTROL,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  const bytes = raw()
  return new Response(head ? null : bytes, {
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': CACHE_CONTROL,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

/**
 * Read one engine artifact, reusing bytes until the file changes.
 *
 * The bundle is rebuilt in place while the Host keeps running, so keying the
 * cache on the modification time lets a rebuild reach the browser without a
 * process restart. The stat is cheap next to the read it usually skips.
 * @param {string} path - absolute artifact path.
 * @param {{ bytes?: Uint8Array, mtimeMs?: number }} cache - per-path cache slot.
 * @returns {Uint8Array} the current artifact bytes.
 */
function readCached(path, cache) {
  const { mtimeMs } = statSync(path)
  if (cache.bytes === undefined || cache.mtimeMs !== mtimeMs) {
    cache.bytes = readFileSync(path)
    cache.mtimeMs = mtimeMs
  }
  return cache.bytes
}

/** Plugin name, matching the bundle row id. */
export const name = 'dsh-mermaid-fence'

/** The authenticated fetch registry that owns the route. */
export const inject = ['connection']

/**
 * Register the engine route; it follows the plugin's lifetime.
 * @param {MermaidFenceContext} ctx - the host plugin context.
 */
export function apply(ctx) {
  /** @type {{ bytes?: Uint8Array, mtimeMs?: number }} */
  const gzipCache = {}
  /** @type {{ bytes?: Uint8Array, mtimeMs?: number }} */
  const rawCache = {}

  /** @returns {Uint8Array} */
  const gzip = () => readCached(ENGINE_GZIP, gzipCache)
  /** @returns {Uint8Array} */
  const raw = () => readCached(ENGINE_RAW, rawCache)

  ctx.effect(
    () => ctx.connection.fetch.register({
      path: ENGINE_ROUTE,
      methods: ['GET', 'HEAD'],
      requestBody: 'buffered',
      fetch: async (request) => serveEngine(request, gzip, raw),
    }),
    'dsh-mermaid-fence: engine route',
  )
}
