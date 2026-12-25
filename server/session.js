import { randomToken, sha256Hex } from './crypto.js'
import { DAY, HOUR } from './time.js'

export const COOKIES = { customer: 'hd_c', staff: 'hd_s' }
export const CUSTOMER_REMEMBER_MS = 180 * DAY
export const CUSTOMER_SESSION_MS = 12 * HOUR // browser-session cookie; server-side cap
export const STAFF_SESSION_MS = 30 * DAY

function cookie(name, value, maxAgeSec) {
  let c = `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax`
  if (maxAgeSec != null) c += `; Max-Age=${maxAgeSec}`
  return c
}

export const clearCookie = (kind) => cookie(COOKIES[kind], '', 0)

export function readCookie(request, name) {
  const header = request.headers.get('Cookie') || ''
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return v.join('=')
  }
  return null
}

// Returns the Set-Cookie header value. `persistent` false => cookie dies with the browser session.
export async function createSession(env, kind, subjectId, { persistent, ttlMs }) {
  const token = randomToken(32)
  const now = Date.now()
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, kind, subject_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(await sha256Hex(token), kind, subjectId, now + ttlMs, now)
    .run()
  return cookie(COOKIES[kind], token, persistent ? Math.floor(ttlMs / 1000) : null)
}

export async function sessionTokenHash(request, kind) {
  const token = readCookie(request, COOKIES[kind])
  return token ? sha256Hex(token) : null
}

export async function destroySession(env, request, kind) {
  const hash = await sessionTokenHash(request, kind)
  if (hash) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run()
}

export async function destroySubjectSessions(env, kind, subjectId) {
  await env.DB.prepare('DELETE FROM sessions WHERE kind = ? AND subject_id = ?').bind(kind, subjectId).run()
}
