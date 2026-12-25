import { customerStaffView, getCustomer } from '../../customers.js'
import { randomToken } from '../../crypto.js'
import { requireStaff } from '../../guards.js'
import { HttpError, json, readJson } from '../../http.js'

// Invalidates a customer's personal QR (e.g. a screenshot of it is being passed around).
export async function onRequestPost(context) {
  const owner = await requireStaff(context, { owner: true })
  const { customerId } = await readJson(context.request)
  const customer = await getCustomer(context.env, String(customerId || ''))
  if (!customer) throw new HttpError(404, 'not_found')
  const qr = randomToken(16)
  await context.env.DB.prepare('UPDATE customers SET qr_token = ?, updated_at = ? WHERE id = ?').bind(qr, Date.now(), customer.id).run()
  return json(await customerStaffView(context.env, { ...customer, qr_token: qr }, owner))
}
