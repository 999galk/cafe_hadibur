import { findOrCreateCustomer } from '../../../customers.js'
import { hmacHex, safeEqual } from '../../../crypto.js'
import { HttpError, json, readJson } from '../../../http.js'
import { normalizeIsraeliMobile } from '../../../phone.js'
import { CUSTOMER_REMEMBER_MS, CUSTOMER_SESSION_MS, createSession } from '../../../session.js'

const MAX_ATTEMPTS = 5

export async function onRequestPost({ request, env }) {
  const body = await readJson(request)
  const phone = normalizeIsraeliMobile(body.phone)
  const code = String(body.code || '').trim()
  if (!phone) throw new HttpError(400, 'bad_phone')
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'bad_code')

  const now = Date.now()
  const otp = await env.DB.prepare(
    'SELECT id, code_hash, attempts FROM otp_codes WHERE phone = ? AND used_at IS NULL AND expires_at > ? ORDER BY id DESC LIMIT 1',
  )
    .bind(phone, now)
    .first()
  if (!otp) throw new HttpError(400, 'code_expired')
  if (otp.attempts >= MAX_ATTEMPTS) throw new HttpError(429, 'too_many_attempts')

  if (!safeEqual(await hmacHex(env.OTP_PEPPER, `${phone}:${code}`), otp.code_hash)) {
    await env.DB.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').bind(otp.id).run()
    throw new HttpError(400, 'bad_code')
  }
  const used = await env.DB.prepare('UPDATE otp_codes SET used_at = ? WHERE id = ? AND used_at IS NULL').bind(now, otp.id).run()
  if (!used.meta?.changes) throw new HttpError(400, 'code_expired')

  const customer = await findOrCreateCustomer(env, phone)
  const remember = body.remember === true
  const setCookie = await createSession(env, 'customer', customer.id, {
    persistent: remember,
    ttlMs: remember ? CUSTOMER_REMEMBER_MS : CUSTOMER_SESSION_MS,
  })
  return json({ needsName: !customer.name }, { headers: { 'set-cookie': setCookie } })
}
