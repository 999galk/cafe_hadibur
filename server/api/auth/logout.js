import { json } from '../../http.js'
import { clearCookie, destroySession } from '../../session.js'

export async function onRequestPost({ request, env }) {
  await destroySession(env, request, 'customer')
  return json({ ok: true }, { headers: { 'set-cookie': clearCookie('customer') } })
}
