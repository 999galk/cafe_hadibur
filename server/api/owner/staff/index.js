import { requireStaff } from '../../../guards.js'
import { HttpError, json, readJson } from '../../../http.js'
import { assignNewPin } from '../../../staff.js'

export async function onRequestGet(context) {
  await requireStaff(context, { owner: true })
  const { results } = await context.env.DB.prepare(
    'SELECT id, name, role, active, created_at FROM staff ORDER BY active DESC, created_at',
  ).all()
  return json({ staff: results })
}

// Returns the new employee's PIN once; only its HMAC is stored.
export async function onRequestPost(context) {
  await requireStaff(context, { owner: true })
  const body = await readJson(context.request)
  const name = String(body.name || '').replace(/\s+/g, ' ').trim()
  const role = body.role === 'owner' ? 'owner' : 'staff'
  if (!name || [...name].length > 40) throw new HttpError(400, 'bad_name')
  const id = crypto.randomUUID()
  const pin = await assignNewPin(context.env, (hash) =>
    context.env.DB.prepare('INSERT INTO staff (id, name, role, pin_hash, active, created_at) VALUES (?, ?, ?, ?, 1, ?)')
      .bind(id, name, role, hash, Date.now())
      .run(),
  )
  return json({ id, name, role, pin })
}
