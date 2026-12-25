import { hmacHex } from '../../crypto.js'
import { HttpError, clientIp, json, readJson } from '../../http.js'
import { LOGIN_MAX_FAILS, loginFailures, recordLogin } from '../../ratelimit.js'
import { STAFF_SESSION_MS, createSession } from '../../session.js'

export async function onRequestPost({ request, env }) {
  const ip = clientIp(request)
  if ((await loginFailures(env, ip)) >= LOGIN_MAX_FAILS) throw new HttpError(429, 'too_many_attempts')

  const { pin } = await readJson(request)
  const staff = /^\d{6}$/.test(String(pin || ''))
    ? await env.DB.prepare('SELECT id, name, role FROM staff WHERE pin_hash = ? AND active = 1')
        .bind(await hmacHex(env.PIN_PEPPER, String(pin)))
        .first()
    : null
  await recordLogin(env, ip, !!staff)
  if (!staff) throw new HttpError(401, 'bad_pin')

  const setCookie = await createSession(env, 'staff', staff.id, { persistent: true, ttlMs: STAFF_SESSION_MS })
  return json({ name: staff.name, role: staff.role }, { headers: { 'set-cookie': setCookie } })
}
