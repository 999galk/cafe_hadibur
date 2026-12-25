// sms4free client (https://www.sms4free.co.il/docs/otp-api.html).
// Every send attempt is recorded in sms_log + one JSON log line (purpose, outcome, latency, cost).
import { last4, normalizeIsraeliMobile } from './phone.js'
import { DAY } from './time.js'

const SEND_URL = 'https://api.sms4free.co.il/ApiSMS/v2/SendSMS'
const BALANCE_URL = 'https://api.sms4free.co.il/ApiSMS/AvailableSMS'
const TIMEOUT_MS = 10_000

const timeoutSignal = () =>
  typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(TIMEOUT_MS)
    : undefined

const credentials = (env) => ({ key: env.SMS4FREE_KEY, user: env.SMS4FREE_USER, pass: env.SMS4FREE_PASS })
const isDryRun = (env) => env.SMS_DRY_RUN === '1'

// sms4free billing: up to 134 chars = 1 message, each further 67 chars = 1 more.
export function countSegments(msg) {
  const len = [...msg].length
  return len <= 134 ? 1 : 1 + Math.ceil((len - 134) / 67)
}

export async function sendSms(env, { to, msg, purpose, requestId, waitUntil }) {
  const started = Date.now()
  let ok = false
  let status = null
  let error = null

  if (isDryRun(env)) {
    console.log(JSON.stringify({ evt: 'sms_dry_run', purpose, to_last4: last4(to), msg }))
    ok = true
    status = 0
  } else {
    try {
      const res = await fetch(SEND_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...credentials(env), sender: env.SMS_SENDER || '', recipient: to, msg }),
        signal: timeoutSignal(),
      })
      const data = await res.json().catch(() => null)
      status = typeof data?.status === 'number' ? data.status : null
      ok = res.ok && status !== null && status > 0
      if (!ok) error = data?.message || `http_${res.status}`
    } catch (e) {
      error = e?.name || 'fetch_failed'
    }
  }

  const segments = countSegments(msg)
  const costPer = Number(env.SMS_COST_ILS) || 0.04
  const record = {
    purpose,
    phone_last4: last4(to),
    ok: ok ? 1 : 0,
    provider_status: status,
    latency_ms: Date.now() - started,
    segments,
    est_cost_ils: ok && !isDryRun(env) ? +(segments * costPer).toFixed(4) : 0,
    request_id: requestId || null,
  }
  console.log(JSON.stringify({ evt: 'sms', ...record, dry_run: isDryRun(env), error }))

  const res = await env.DB.prepare(
    `INSERT INTO sms_log (purpose, phone_last4, ok, provider_status, latency_ms, segments, est_cost_ils, request_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(record.purpose, record.phone_last4, record.ok, record.provider_status, record.latency_ms,
      record.segments, record.est_cost_ils, record.request_id, started)
    .run()

  // Check the prepaid balance every 10th successful send.
  if (ok && purpose !== 'low_balance' && waitUntil && res.meta?.last_row_id % 10 === 0) {
    waitUntil(checkLowBalance(env, requestId).catch((e) => console.error(JSON.stringify({ evt: 'low_balance_check_failed', message: e?.message }))))
  }
  return { ok, status }
}

// Remaining prepaid messages, or null when unknown (dry run / error).
export async function getBalance(env) {
  if (isDryRun(env) || !env.SMS4FREE_KEY) return null
  try {
    const res = await fetch(BALANCE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(credentials(env)),
      signal: timeoutSignal(),
    })
    const n = Number((await res.text()).trim())
    return Number.isFinite(n) && n >= 0 ? n : null
  } catch {
    return null
  }
}

async function checkLowBalance(env, requestId) {
  const threshold = Number(env.SMS_LOW_BALANCE) || 30
  const balance = await getBalance(env)
  if (balance === null || balance >= threshold) return
  const row = await env.DB.prepare("SELECT value FROM kv WHERE key = 'low_balance_alerted_at'").first()
  if (row && Date.now() - Number(row.value) < DAY) return
  await env.DB.prepare(
    "INSERT INTO kv (key, value) VALUES ('low_balance_alerted_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  )
    .bind(String(Date.now()))
    .run()
  await notifyOwner(env, messages.lowBalance(balance), { purpose: 'low_balance', requestId })
}

export async function notifyOwner(env, msg, { purpose = 'alert', requestId, waitUntil } = {}) {
  const to = normalizeIsraeliMobile(env.ALERT_PHONE || '')
  if (!to) {
    console.warn(JSON.stringify({ evt: 'alert_skipped', reason: 'ALERT_PHONE missing or invalid', purpose }))
    return { ok: false }
  }
  return sendSms(env, { to, msg, purpose, requestId, waitUntil })
}

// Keep every alert within one billed SMS (134 chars): names are clipped to 20 characters.
const clip = (s, n = 20) => ([...s].length > n ? [...s].slice(0, n - 1).join('') + '…' : s)

export const messages = {
  otp: (code) => `קוד האימות שלך לכרטיסיית קפה הדיבור: ${code}\nהקוד תקף ל-10 דקות.`,
  redeemed: ({ name, phoneLast4, staffName, when }) =>
    `קפה הדיבור – מימוש קפה חינם: ${clip(name)} (${phoneLast4}), ע"י ${clip(staffName)}, ${when}`,
  redeemUndone: ({ name, phoneLast4, staffName, when }) =>
    `קפה הדיבור – בוטל מימוש: ${clip(name)} (${phoneLast4}), ע"י ${clip(staffName)}, ${when}`,
  lowBalance: (n) => `קפה הדיבור – נשארו ${n} הודעות SMS בחשבון sms4free. כדאי לרכוש חבילה.`,
}
