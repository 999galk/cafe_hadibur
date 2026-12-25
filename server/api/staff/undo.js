import { reverseEvent } from '../../../shared/card-rules.js'
import { canUndo, customerStaffView, getCustomer, latestLiveEvent } from '../../customers.js'
import { requireStaff } from '../../guards.js'
import { HttpError, json, readJson } from '../../http.js'
import { last4 } from '../../phone.js'
import { messages, notifyOwner } from '../../sms4free.js'
import { formatIL } from '../../time.js'

// Reverses the card's latest live punch/redeem. Staff: within 15 minutes. Owner: any time.
export async function onRequestPost(context) {
  const staff = await requireStaff(context)
  const { customerId } = await readJson(context.request)
  const { DB } = context.env
  const customer = await getCustomer(context.env, String(customerId || ''))
  if (!customer) throw new HttpError(404, 'not_found')

  const ev = await latestLiveEvent(context.env, customer.id)
  if (!ev) throw new HttpError(409, 'nothing_to_undo')
  if (!canUndo(ev, staff)) throw new HttpError(403, 'undo_window_passed')

  const next = reverseEvent(customer.punches, ev)
  const redeemedDelta = ev.type === 'redeem' ? -1 : 0
  const now = Date.now()
  const [upd] = await DB.batch([
    DB.prepare(
      'UPDATE customers SET punches = ?, redeemed_total = redeemed_total + ?, updated_at = ? WHERE id = ? AND punches = ?',
    ).bind(next, redeemedDelta, now, customer.id, customer.punches),
    DB.prepare('UPDATE events SET undone = 1 WHERE id = ? AND undone = 0 AND changes() > 0').bind(ev.id),
    DB.prepare(
      `INSERT INTO events (customer_id, staff_id, type, amount, undoes_event_id, created_at)
       SELECT ?, ?, 'undo', ?, ?, ? WHERE changes() > 0`,
    ).bind(customer.id, staff.id, ev.amount, ev.id, now),
  ])
  if (!upd.meta?.changes) throw new HttpError(409, 'concurrent_update')

  if (ev.type === 'redeem') {
    const msg = messages.redeemUndone({ name: customer.name || '-', phoneLast4: last4(customer.phone), staffName: staff.name, when: formatIL(now) })
    context.waitUntil(
      notifyOwner(context.env, msg, { requestId: context.data.requestId, waitUntil: context.waitUntil }).catch((e) =>
        console.error(JSON.stringify({ evt: 'alert_failed', message: e?.message })),
      ),
    )
  }
  const updated = { ...customer, punches: next, redeemed_total: customer.redeemed_total + redeemedDelta }
  return json(await customerStaffView(context.env, updated, staff))
}
