import { HOUR, DAY, MINUTE } from './time.js'

export function otpLimits(env = {}) {
  return {
    perPhoneHour: 3,
    perPhoneDay: 5,
    perIpHour: 10,
    globalDay: Number(env.SMS_DAILY_CAP) || 100,
  }
}

// Pure decision: returns an error code, or null when sending is allowed.
export function decideOtpSend(counts, limits) {
  if (counts.globalDay >= limits.globalDay) return 'sms_daily_cap'
  if (counts.phoneHour >= limits.perPhoneHour || counts.phoneDay >= limits.perPhoneDay) return 'too_many_codes'
  if (counts.ipHour >= limits.perIpHour) return 'too_many_codes'
  return null
}

export async function otpCounts(env, phone, ip, now = Date.now()) {
  const hourAgo = now - HOUR
  const dayAgo = now - DAY
  const r = await env.DB.prepare(
    `SELECT
       COALESCE(SUM(CASE WHEN phone = ?1 AND created_at > ?2 THEN 1 ELSE 0 END), 0) AS phoneHour,
       COALESCE(SUM(CASE WHEN phone = ?1 THEN 1 ELSE 0 END), 0) AS phoneDay,
       COALESCE(SUM(CASE WHEN ip = ?3 AND created_at > ?2 THEN 1 ELSE 0 END), 0) AS ipHour
     FROM otp_codes WHERE created_at > ?4 AND (phone = ?1 OR ip = ?3)`,
  )
    .bind(phone, hourAgo, ip, dayAgo)
    .first()
  const g = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM sms_log WHERE purpose = 'otp' AND created_at > ?",
  )
    .bind(dayAgo)
    .first()
  return { phoneHour: r.phoneHour, phoneDay: r.phoneDay, ipHour: r.ipHour, globalDay: g.n }
}

export const LOGIN_MAX_FAILS = 5
export const LOGIN_WINDOW_MS = 15 * MINUTE

export async function loginFailures(env, ip, now = Date.now()) {
  const r = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ok = 0 AND created_at > ?',
  )
    .bind(ip, now - LOGIN_WINDOW_MS)
    .first()
  return r.n
}

export async function recordLogin(env, ip, ok) {
  await env.DB.prepare('INSERT INTO login_attempts (ip, ok, created_at) VALUES (?, ?, ?)')
    .bind(ip, ok ? 1 : 0, Date.now())
    .run()
}

// Opportunistic housekeeping on OTP requests (no cron trigger configured).
export async function cleanup(env, now = Date.now()) {
  const weekAgo = now - 7 * DAY
  await env.DB.batch([
    env.DB.prepare('DELETE FROM otp_codes WHERE created_at < ?').bind(weekAgo),
    env.DB.prepare('DELETE FROM login_attempts WHERE created_at < ?').bind(weekAgo),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
  ])
}
