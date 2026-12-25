import { customerSelfView } from '../customers.js'
import { requireCustomer } from '../guards.js'
import { HttpError, json, readJson } from '../http.js'
import { clearCookie, destroySubjectSessions } from '../session.js'

const MAX_NAME = 40

export async function onRequestGet(context) {
  const customer = await requireCustomer(context)
  return json(customerSelfView(customer))
}

export async function onRequestPatch(context) {
  const customer = await requireCustomer(context)
  const body = await readJson(context.request)
  const name = String(body.name || '').replace(/\s+/g, ' ').trim()
  if (!name || [...name].length > MAX_NAME) throw new HttpError(400, 'bad_name')
  await context.env.DB.prepare('UPDATE customers SET name = ?, updated_at = ? WHERE id = ?')
    .bind(name, Date.now(), customer.id)
    .run()
  return json(customerSelfView({ ...customer, name }))
}

// Self-service deletion: removes the customer's personal data; the anonymous punch log is kept.
export async function onRequestDelete(context) {
  const customer = await requireCustomer(context)
  const { DB } = context.env
  await DB.batch([
    DB.prepare('UPDATE events SET customer_id = NULL WHERE customer_id = ?').bind(customer.id),
    DB.prepare('DELETE FROM otp_codes WHERE phone = ?').bind(customer.phone),
    DB.prepare('DELETE FROM customers WHERE id = ?').bind(customer.id),
  ])
  await destroySubjectSessions(context.env, 'customer', customer.id)
  return json({ ok: true }, { headers: { 'set-cookie': clearCookie('customer') } })
}
