import { randomDigits, hmacHex } from '../../../crypto.js'
import { HttpError, clientIp, json, readJson } from '../../../http.js'
import { normalizeIsraeliMobile } from '../../../phone.js'
import { cleanup, decideOtpSend, otpCounts, otpLimits } from '../../../ratelimit.js'
import { messages, sendSms } from '../../../sms4free.js'
import { MINUTE } from '../../../time.js'

const OTP_TTL_MS = 10 * MINUTE

// Same response whether or not the phone is registered (no account enumeration).
export async function onRequestPost({ request, env, data, waitUntil }) {
  const body = await readJson(request)
  const phone = normalizeIsraeliMobile(body.phone)
  if (!phone) throw new HttpError(400, 'bad_phone')

  const ip = clientIp(request)
  const now = Date.now()
  const denied = decideOtpSend(await otpCounts(env, phone, ip, now), otpLimits(env))
  if (denied) throw new HttpError(429, denied)

  const code = randomDigits(6)
  const inserted = await env.DB.prepare('INSERT INTO otp_codes (phone, code_hash, ip, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(phone, await hmacHex(env.OTP_PEPPER, `${phone}:${code}`), ip, now + OTP_TTL_MS, now)
    .run()

  const { ok } = await sendSms(env, { to: phone, msg: messages.otp(code), purpose: 'otp', requestId: data.requestId, waitUntil })
  if (!ok) {
    // A failed send is not billed and should not use up the customer's per-hour quota.
    await env.DB.prepare('DELETE FROM otp_codes WHERE id = ?').bind(inserted.meta.last_row_id).run()
    throw new HttpError(502, 'sms_failed')
  }

  if (Math.random() < 0.05) waitUntil(cleanup(env, now).catch(() => {}))
  return json({ ok: true })
}
