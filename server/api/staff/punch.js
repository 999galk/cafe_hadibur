import { applyPunch } from '../../../shared/card-rules.js'
import { customerStaffView, getCustomer } from '../../customers.js'
import { requireStaff } from '../../guards.js'
import { HttpError, json, readJson } from '../../http.js'

export async function onRequestPost(context) {
  const staff = await requireStaff(context)
  const { customerId, amount } = await readJson(context.request)
  const { DB } = context.env
  const customer = await getCustomer(context.env, String(customerId || ''))
  if (!customer) throw new HttpError(404, 'not_found')

  const next = applyPunch(customer.punches, amount)
  const now = Date.now()
  const [upd] = await DB.batch([
    DB.prepare('UPDATE customers SET punches = ?, updated_at = ? WHERE id = ? AND punches = ?').bind(next, now, customer.id, customer.punches),
    DB.prepare(
      `INSERT INTO events (customer_id, staff_id, type, amount, created_at)
       SELECT ?, ?, 'punch', ?, ? WHERE changes() > 0`,
    ).bind(customer.id, staff.id, amount, now),
  ])
  if (!upd.meta?.changes) throw new HttpError(409, 'concurrent_update')
  return json(await customerStaffView(context.env, { ...customer, punches: next }, staff))
}
