import { cardView } from '../shared/card-rules.js'
import { randomShortCode, randomToken } from './crypto.js'
import { formatLocal, last4 } from './phone.js'
import { MINUTE } from './time.js'

export const STAFF_UNDO_WINDOW_MS = 15 * MINUTE
const isUnique = (e, column) => String(e?.message || '').includes(`UNIQUE constraint failed: customers.${column}`)

export async function findOrCreateCustomer(env, phone) {
  const existing = await env.DB.prepare('SELECT * FROM customers WHERE phone = ?').bind(phone).first()
  if (existing) return existing
  for (let attempt = 0; attempt < 5; attempt++) {
    const now = Date.now()
    const row = { id: crypto.randomUUID(), qr: randomToken(16), code: randomShortCode() }
    try {
      await env.DB.prepare(
        `INSERT INTO customers (id, phone, name, punches, redeemed_total, qr_token, short_code, created_at, updated_at)
         VALUES (?, ?, NULL, 0, 0, ?, ?, ?, ?)`,
      )
        .bind(row.id, phone, row.qr, row.code, now, now)
        .run()
      return env.DB.prepare('SELECT * FROM customers WHERE id = ?').bind(row.id).first()
    } catch (e) {
      if (isUnique(e, 'phone')) return env.DB.prepare('SELECT * FROM customers WHERE phone = ?').bind(phone).first()
      if (!isUnique(e, 'short_code') && !isUnique(e, 'qr_token')) throw e
    }
  }
  throw new Error('could not allocate a unique short code')
}

export const customerSelfView = (c) => ({
  name: c.name,
  phone: formatLocal(c.phone),
  card: cardView(c.punches),
  redeemedTotal: c.redeemed_total,
  qrToken: c.qr_token,
  shortCode: c.short_code,
})

export async function latestLiveEvent(env, customerId) {
  return env.DB.prepare(
    `SELECT e.id, e.type, e.amount, e.created_at, e.staff_id, st.name AS staff_name
     FROM events e LEFT JOIN staff st ON st.id = e.staff_id
     WHERE e.customer_id = ? AND e.type IN ('punch', 'redeem') AND e.undone = 0
     ORDER BY e.id DESC LIMIT 1`,
  )
    .bind(customerId)
    .first()
}

export function canUndo(event, staff, now = Date.now()) {
  if (!event) return false
  return staff.role === 'owner' || now - event.created_at <= STAFF_UNDO_WINDOW_MS
}

export async function customerStaffView(env, c, staff) {
  const ev = await latestLiveEvent(env, c.id)
  return {
    id: c.id,
    name: c.name || '(ללא שם)',
    phoneLast4: last4(c.phone),
    shortCode: c.short_code,
    card: cardView(c.punches),
    redeemedTotal: c.redeemed_total,
    lastEvent: ev && {
      id: ev.id,
      type: ev.type,
      amount: ev.amount,
      createdAt: ev.created_at,
      staffName: ev.staff_name,
      undoable: canUndo(ev, staff),
    },
  }
}

export async function getCustomer(env, id) {
  return env.DB.prepare('SELECT * FROM customers WHERE id = ?').bind(id).first()
}
