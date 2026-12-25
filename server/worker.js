// Worker entry: /api/* is handled here (wrangler.jsonc assets.run_worker_first); everything else is static.
import { RuleError } from '../shared/card-rules.js'
import { HttpError, isSameOrigin, json } from './http.js'
import { matchRoute } from './router.js'

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

async function handleApi(request, env, ctx) {
  const requestId = crypto.randomUUID()
  const { pathname } = new URL(request.url)
  try {
    if (!SAFE.has(request.method) && !isSameOrigin(request)) throw new HttpError(403, 'bad_origin')
    const route = matchRoute(request.method, pathname)
    if (!route.handler) throw new HttpError(route.status, route.status === 405 ? 'method_not_allowed' : 'not_found')
    return await route.handler({
      request,
      env,
      params: route.params,
      data: { requestId },
      waitUntil: (promise) => ctx.waitUntil(promise),
    })
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.code }, { status: err.status })
    if (err instanceof RuleError) return json({ error: err.code }, { status: 409 })
    console.error(JSON.stringify({ evt: 'unhandled', requestId, path: pathname, message: err?.message }))
    return json({ error: 'server_error' }, { status: 500 })
  }
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api' || pathname.startsWith('/api/')) return handleApi(request, env, ctx)
    return env.ASSETS.fetch(request)
  },
}
