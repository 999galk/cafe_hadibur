export class HttpError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
  }
}

export function json(data, init = {}) {
  const headers = new Headers(init.headers)
  headers.set('content-type', 'application/json; charset=utf-8')
  headers.set('cache-control', 'no-store')
  return new Response(JSON.stringify(data), { ...init, headers })
}

export async function readJson(request) {
  try {
    const body = await request.json()
    if (body && typeof body === 'object') return body
  } catch {
    /* fall through */
  }
  throw new HttpError(400, 'bad_json')
}

export const clientIp = (request) => request.headers.get('CF-Connecting-IP') || '0.0.0.0'

// Same-origin check for state-changing requests (CSRF defence on top of SameSite=Lax cookies).
export function isSameOrigin(request) {
  const origin = request.headers.get('Origin')
  const host = request.headers.get('Host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}
