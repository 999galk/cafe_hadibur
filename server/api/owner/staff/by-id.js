import { requireStaff } from '../../../guards.js'
import { HttpError, json, readJson } from '../../../http.js'
import { destroySubjectSessions } from '../../../session.js'
import { assignNewPin } from '../../../staff.js'

// PATCH { active: boolean } | { resetPin: true }
export async function onRequestPatch(context) {
  const owner = await requireStaff(context, { owner: true })
  const id = String(context.params.id)
  const body = await readJson(context.request)
  const { DB } = context.env
  const target = await DB.prepare('SELECT id, name, role, active FROM staff WHERE id = ?').bind(id).first()
  if (!target) throw new HttpError(404, 'not_found')

  if (typeof body.active === 'boolean') {
    if (id === owner.id && !body.active) throw new HttpError(400, 'cannot_disable_self')
    await DB.prepare('UPDATE staff SET active = ? WHERE id = ?').bind(body.active ? 1 : 0, id).run()
    if (!body.active) await destroySubjectSessions(context.env, 'staff', id)
    return json({ ...target, active: body.active ? 1 : 0 })
  }
  if (body.resetPin === true) {
    const pin = await assignNewPin(context.env, (hash) => DB.prepare('UPDATE staff SET pin_hash = ? WHERE id = ?').bind(hash, id).run())
    if (id !== owner.id) await destroySubjectSessions(context.env, 'staff', id)
    return json({ ...target, pin })
  }
  throw new HttpError(400, 'nothing_to_update')
}
