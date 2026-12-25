import { requireStaff } from '../../guards.js'
import { json } from '../../http.js'
import { last4 } from '../../phone.js'

// GET /api/owner/events?before=<id>  — newest first, 50 per page.
export async function onRequestGet(context) {
  await requireStaff(context, { owner: true })
  const before = Number(new URL(context.request.url).searchParams.get('before')) || Number.MAX_SAFE_INTEGER
  const { results } = await context.env.DB.prepare(
    `SELECT e.id, e.type, e.amount, e.undone, e.undoes_event_id, e.created_at,
            c.name AS customer_name, c.phone AS customer_phone, st.name AS staff_name
     FROM events e
     LEFT JOIN customers c ON c.id = e.customer_id
     LEFT JOIN staff st ON st.id = e.staff_id
     WHERE e.id < ? ORDER BY e.id DESC LIMIT 50`,
  )
    .bind(before)
    .all()
  const events = results.map(({ customer_phone, ...e }) => ({ ...e, customer_last4: last4(customer_phone) }))
  return json({ events, nextBefore: events.length === 50 ? events.at(-1).id : null })
}
