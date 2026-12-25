import { HttpError } from './http.js'
import { sessionTokenHash } from './session.js'

export async function requireCustomer({ request, env }) {
  const hash = await sessionTokenHash(request, 'customer')
  if (!hash) throw new HttpError(401, 'not_logged_in')
  const row = await env.DB.prepare(
    `SELECT c.* FROM sessions s JOIN customers c ON c.id = s.subject_id
     WHERE s.token_hash = ? AND s.kind = 'customer' AND s.expires_at > ?`,
  )
    .bind(hash, Date.now())
    .first()
  if (!row) throw new HttpError(401, 'not_logged_in')
  return row
}

export async function requireStaff({ request, env }, { owner = false } = {}) {
  const hash = await sessionTokenHash(request, 'staff')
  if (!hash) throw new HttpError(401, 'not_logged_in')
  const row = await env.DB.prepare(
    `SELECT st.id, st.name, st.role FROM sessions s JOIN staff st ON st.id = s.subject_id
     WHERE s.token_hash = ? AND s.kind = 'staff' AND s.expires_at > ? AND st.active = 1`,
  )
    .bind(hash, Date.now())
    .first()
  if (!row) throw new HttpError(401, 'not_logged_in')
  if (owner && row.role !== 'owner') throw new HttpError(403, 'owner_only')
  return row
}
