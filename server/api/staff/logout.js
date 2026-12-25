import { json } from '../../http.js'
import { clearCookie, destroySession } from '../../session.js'

export async function onRequestPost({ request, env }) {
  await destroySession(env, request, 'staff')
  return json({ ok: true }, { headers: { 'set-cookie': clearCookie('staff') } })
}
