import { PUNCHES_FOR_FREE, applyRedeem } from '../../../shared/card-rules.js'
import { customerStaffView, getCustomer } from '../../customers.js'
import { requireStaff } from '../../guards.js'
import { HttpError, json, readJson } from '../../http.js'
import { last4 } from '../../phone.js'
import { messages, notifyOwner } from '../../sms4free.js'
import { formatIL } from '../../time.js'

export async function onRequestPost(context) {
  const staff = await requireStaff(context)
  const { customerId } = await readJson(context.request)
  const { DB } = context.env
  const customer = await getCustomer(context.env, String(customerId || ''))
  if (!customer) throw new HttpError(404, 'not_found')

  const next = applyRedeem(customer.punches)
  const now = Date.now()
  const [upd] = await DB.batch([
    DB.prepare(
      'UPDATE customers SET punches = ?, redeemed_total = redeemed_total + 1, updated_at = ? WHERE id = ? AND punches = ?',
    ).bind(next, now, customer.id, customer.punches),
    DB.prepare(
      `INSERT INTO events (customer_id, staff_id, type, amount, created_at)
       SELECT ?, ?, 'redeem', ?, ? WHERE changes() > 0`,
    ).bind(customer.id, staff.id, PUNCHES_FOR_FREE, now),
  ])
  if (!upd.meta?.changes) throw new HttpError(409, 'concurrent_update')

  const msg = messages.redeemed({ name: customer.name || '-', phoneLast4: last4(customer.phone), staffName: staff.name, when: formatIL(now) })
  context.waitUntil(
    notifyOwner(context.env, msg, { requestId: context.data.requestId, waitUntil: context.waitUntil }).catch((e) =>
      console.error(JSON.stringify({ evt: 'alert_failed', message: e?.message })),
    ),
  )
  return json(await customerStaffView(context.env, { ...customer, punches: next, redeemed_total: customer.redeemed_total + 1 }, staff))
}
